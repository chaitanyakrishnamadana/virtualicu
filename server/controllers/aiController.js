import { analyzeSymptoms, generateMedicalResponse } from '../services/aiTriageService.js';
import aiRiskAnalyzer from '../services/aiRiskAnalyzer.js';
import VitalRecord from '../models/vitalRecordModel.js';

export const getTriageAnalysis = async (req, res) => {
    try {
        const { symptoms, vitals } = req.body;
        const userId = req.user._id;
        const role = req.user.role;

        let historyContext = '';
        let triageSymptoms = symptoms;

        if (role === 'Doctor' || role === 'Admin') {
            if (!vitals) return res.status(400).json({ message: 'Vitals data required for clinical analysis' });
            triageSymptoms = "Patient is under active ICU observation. No subjective symptoms provided by patient.";
            historyContext = `Live Telemetry Data: HR ${vitals.heartRate}, SpO2 ${vitals.spo2}%, BP ${vitals.bp?.systolic}/${vitals.bp?.diastolic}.`;
        } else {
            if (!symptoms) return res.status(400).json({ message: 'Symptoms required' });
            const recentVitals = await VitalRecord.findOne({ patientId: userId }).sort({ createdAt: -1 });
            if (recentVitals) {
                historyContext = `Recent Vitals: HR ${recentVitals.heartRate}, SpO2 ${recentVitals.spo2}%, BP ${recentVitals.systolic}/${recentVitals.diastolic}.`;
            }
        }

        const analysis = await analyzeSymptoms(triageSymptoms, historyContext);
        
        res.status(200).json(analysis);
    } catch (error) {
        if (error.message === 'AI Service Busy') {
            res.status(503).json({ message: 'Server is exceptionally busy. Please try again later or contact the clinic directly.' });
        } else {
            res.status(500).json({ message: 'Failed to process triage.' });
        }
    }
};

export const getPatientRisk = async (req, res) => {
    try {
        const { patientId } = req.params;

        // Fetch last 20 vital records for this patient
        const vitalHistory = await VitalRecord.find({ patientId })
            .sort({ createdAt: -1 })
            .limit(20)
            .lean();

        const riskAnalysis = aiRiskAnalyzer.analyze(patientId, vitalHistory);
        
        res.status(200).json(riskAnalysis);
    } catch (error) {
        console.error('Error fetching patient risk:', error);
        res.status(500).json({ message: 'Server error computing risk.' });
    }
};

export const getAIChatResponse = async (req, res) => {
    try {
        const { message, context } = req.body;
        if (!message) return res.status(400).json({ message: 'Message required' });

        const responseText = await generateMedicalResponse(message, context);
        res.status(200).json({ response: responseText });
    } catch (error) {
        logger.error(`AI Assistant Error: ${error.message}`);
        res.status(500).json({ message: 'AI Assistant currently unavailable.' });
    }
};
