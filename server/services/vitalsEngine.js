import socketManager from '../sockets/socketManager.js';
import VitalRecord from '../models/vitalRecordModel.js';
import Patient from '../models/patientModel.js';
import Doctor from '../models/userModel.js'; 
import Alert from '../models/alertModel.js';
import logger from '../utils/logger.js';

export const SYSTEM_STATE = {
    NORMAL: 'NORMAL',
    WARNING: 'WARNING',
    CRITICAL: 'CRITICAL',
    EMERGENCY: 'EMERGENCY'
};

class VitalsEngine {
    constructor() {
        this.activePatients = new Map();
        this.intervalId = null;
    }

    start() {
        if(this.intervalId) return;
        logger.info('🫀 Vitals Engine telemetry started: broadcasting every 3s');
        this.intervalId = setInterval(() => this.tick(), 3000);
    }
    
    stop() {
        if(this.intervalId) {
             clearInterval(this.intervalId);
             this.intervalId = null;
        }
    }

    async tick() {
        const io = socketManager.getIO();
        if(!io) return;

        try {
            // Simulate active vital tracking for all patients.
            // In a real hospital, only "admitted" patients generate data, but for demo we simulate all.
            const patients = await Patient.find({});
            const doctors = await Doctor.find({ role: 'Doctor' }); // for alerts
            
            // Use bulkWrite for performance
            const vitalInserts = [];
            
            patients.forEach(patient => {
                const pId = patient._id.toString();
                let v = this.activePatients.get(pId) || this.generateBaseVitals();

                // Medical Realism Simulation
                v = this.simulateVitals(v);

                this.activePatients.set(pId, v);
                const currentVitals = { ...v, patientId: pId, timestamp: Date.now() };

                // Emit to the patient's standardized telemetry room (prefixed with "patient:")
                io.to(`patient:${pId}`).emit('vitals_update', currentVitals);

                // Check critical thresholds against doctor preferences
                this.analyzeRiskAndAlert(patient, currentVitals, doctors, io);

                vitalInserts.push({
                    insertOne: {
                        document: {
                            patientId: pId,
                            ...v
                        }
                    }
                });
            });

            if (vitalInserts.length > 0) {
                await VitalRecord.bulkWrite(vitalInserts);
            }
            
        } catch (error) {
            logger.error('Vitals Engine Error:', error);
        }
    }

    generateBaseVitals() {
        return {
            heartRate: 75,
            spo2: 98,
            systolic: 120,
            diastolic: 80,
            temperature: 98.6
        };
    }

    simulateVitals(v) {
        // Random walk
        v.spo2 += (Math.random() > 0.5 ? 1 : -1) * (Math.random() > 0.8 ? 1 : 0);
        if(v.spo2 > 100) v.spo2 = 100;
        
        // Biological correlation: SpO2 drop causes HR to rise
        if (v.spo2 < 92) {
            v.heartRate += Math.floor(Math.random() * 5); // HR spike
            if(v.heartRate > 150) v.heartRate = 150;
        } else {
            // Normal HR drift
            v.heartRate += Math.floor(Math.random() * 5) - 2;
            if(v.heartRate < 60) v.heartRate = 60;
            if(v.heartRate > 100) v.heartRate -= 2; // Trend back normal
        }

        // BP drift
        v.systolic += Math.floor(Math.random() * 5) - 2;
        if(v.systolic < 90) v.systolic = 90;
        if(v.systolic > 180) v.systolic = 180;

        v.diastolic += Math.floor(Math.random() * 3) - 1;
        if(v.diastolic < 60) v.diastolic = 60;
        if(v.diastolic > 110) v.diastolic = 110;

        v.temperature += (Math.random() * 0.2 - 0.1);
        v.temperature = parseFloat(v.temperature.toFixed(1));

        return v;
    }

    async analyzeRiskAndAlert(patient, vitals, doctors, io) {
        const pId = patient._id.toString();
        let issues = [];
        let globalState = SYSTEM_STATE.NORMAL;
        let priority = 'LOW';

        if (vitals.temperature > 101) { issues.push('Fever'); priority = 'MODERATE'; globalState = SYSTEM_STATE.WARNING; }
        if (vitals.heartRate > 120) { issues.push('Tachycardia'); priority = 'HIGH'; globalState = SYSTEM_STATE.CRITICAL; }
        if (vitals.systolic > 150) { issues.push('Hypertension'); priority = 'HIGH'; globalState = SYSTEM_STATE.CRITICAL; }
        if (vitals.spo2 < 90) { issues.push('Hypoxia'); priority = 'CRITICAL'; globalState = SYSTEM_STATE.EMERGENCY; }

        vitals.systemState = globalState;

        if (issues.length > 0) {
            const now = Date.now();
            const lastAlert = this.activePatients.get(`${pId}_alert_time`) || 0;
            
            // Duplicate Prevention: 30s debounce
            if (now - lastAlert > 30000) {
                this.activePatients.set(`${pId}_alert_time`, now);
                
                // 1. Storage Tier (LOW +)
                try {
                    await Alert.create({
                        patientId: pId,
                        type: 'vital_anomaly',
                        severity: priority,
                        message: `Detected: ${issues.join(', ')}`
                    });
                } catch(e) { logger.error('Failed saving alert', e); }

                const payload = {
                    patientId: pId,
                    patientName: patient.name,
                    bedNumber: patient.bedNumber,
                    type: 'vital_anomaly',
                    priority,
                    globalState,
                    message: `Detected: ${issues.join(', ')}`
                };

                // 2. Emission Tier
                if (priority === 'CRITICAL' || priority === 'HIGH') {
                    // Send to standard role rooms globally
                    io.to('role:admin').to('role:doctor').emit('vital_alert', payload);
                } else if (priority === 'MODERATE') {
                    // Passive UI Only - send only to the specific patient's assigned doctor
                    const assignedId = patient.assignedDoctorId || patient.primaryDoctor;
                    if (assignedId) {
                        io.to(`user:${assignedId.toString()}`).emit('vital_alert_passive', payload);
                    }
                }
            }
        }
    }
}

export default new VitalsEngine();
