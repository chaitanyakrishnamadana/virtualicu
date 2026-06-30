import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import { Activity, BellRing, Heart, Wind, ShieldAlert, Video, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSoundEngine } from '../hooks/useSoundEngine';
import ECGWaveform from './ECGWaveform';
import ICURadarView from './ICURadarView';

const DigitalTwinCard = ({ patient, vitals, riskData, onEmergency, onCall }) => {
    
    // Fallback heuristic if AI risk data isn't loaded yet
    const getFallbackScore = () => {
        if (!vitals) return 0;
        let score = 0;
        if (vitals.heartRate > 120 || vitals.heartRate < 50) score += 40;
        else if (vitals.heartRate > 100 || vitals.heartRate < 60) score += 15;
        if (vitals.spo2 < 90) score += 50;
        else if (vitals.spo2 < 94) score += 20;
        if (vitals.systolic > 160 || vitals.diastolic > 100) score += 30;
        else if (vitals.systolic > 140) score += 15;
        return Math.min(100, score);
    };

    const riskScore = riskData?.score ?? getFallbackScore();
    const riskLevel = riskData?.level ?? (riskScore >= 80 ? 'CRITICAL' : riskScore >= 60 ? 'HIGH' : riskScore >= 30 ? 'MODERATE' : 'LOW');
    
    const isCritical = riskLevel === 'CRITICAL' || riskLevel === 'Critical';
    const isWarning = riskLevel === 'HIGH' || riskLevel === 'Elevated' || riskLevel === 'MODERATE';

    return (
        <div className={`bg-white rounded-[2rem] p-6 border transition-all duration-300 flex flex-col gap-6 shadow-sm hover:shadow-xl
            ${isCritical ? 'border-red-500 shadow-red-200' : isWarning ? 'border-amber-400' : 'border-slate-100 hover:border-[#2563eb]/30'}`}>
            
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl
                        ${isCritical ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-blue-50 text-[#2563eb]'}`}>
                        {patient.name[0]}
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg">{patient.name}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                            Ward {patient.ward || 'A'} • Bed {patient.bedNumber}
                        </p>
                    </div>
                </div>
                <div className={`px-4 py-2 flex flex-col items-center rounded-xl border
                    ${isCritical ? 'bg-red-50 border-red-200 text-red-600' : isWarning ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                    <span className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap mb-1">Risk Score</span>
                    <span className="text-2xl font-black tabular-nums leading-none tracking-tighter">{riskScore}</span>
                </div>
            </div>

            <div className="h-24 bg-slate-900 rounded-xl overflow-hidden relative">
                <div className="absolute top-2 left-2 z-10 px-2 py-0.5 bg-black/50 text-emerald-400 text-[8px] font-bold uppercase tracking-widest rounded">Lead II Express</div>
                {vitals ? (
                    <ECGWaveform heartRate={vitals.heartRate} color={isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#22c55e'} speed={2} amplitude={30} />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 font-bold uppercase tracking-widest text-[10px]">
                        <Activity className="opacity-50 mb-1" size={16} /> Awaiting Sync
                    </div>
                )}
            </div>

            <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1"><Heart size={10}/> HR</p>
                    <p className={`text-lg font-black tracking-tight ${vitals?.heartRate > 100 ? 'text-red-500' : 'text-slate-800'}`}>{vitals?.heartRate || '--'} <span className="text-[9px] text-slate-400 font-bold uppercase relative -top-1">bpm</span></p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1"><Wind size={10}/> SpO2</p>
                    <p className={`text-lg font-black tracking-tight ${vitals?.spo2 < 95 ? 'text-red-500' : 'text-slate-800'}`}>{vitals?.spo2 || '--'} <span className="text-[9px] text-slate-400 font-bold uppercase relative -top-1">%</span></p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1"><Activity size={10}/> NIBP</p>
                    <p className={`text-sm font-black tracking-tighter mt-1 ${(vitals?.systolic || 0) > 135 ? 'text-amber-500' : 'text-slate-800'}`}>
                        {vitals ? `${vitals.systolic}/${vitals.diastolic}` : '--/--'}
                    </p>
                </div>
            </div>

            <div className="flex gap-3 pt-2">
                <button 
                    onClick={() => onCall(patient._id)}
                    className="flex-1 py-3 bg-[#2563eb]/10 text-[#2563eb] border border-[#2563eb]/20 hover:bg-[#2563eb]/20 rounded-xl font-bold uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 transition-colors">
                    <Video size={14} /> Contact
                </button>
                <button 
                    onClick={() => onEmergency(patient._id)}
                    className="flex-1 py-3 bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 hover:border-red-300 rounded-xl font-bold uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 transition-colors">
                    <ShieldAlert size={14} /> Detail
                </button>
            </div>
        </div>
    );
};

const LiveICUCommandCenter = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const { triggerAlarm } = useSoundEngine();
    const [patients, setPatients] = useState([]);
    const [liveVitals, setLiveVitals] = useState({});
    const [riskScores, setRiskScores] = useState({});
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const res = await fetch(`${API_URL}/api/patients`, {
                    headers: getAuthHeaders()
                });
                if(res.ok){
                    const data = await res.json();
                    setPatients(data.filter(p => p.isActive));
                }
            } catch (err) {
                console.error("Failed to load generic patient list");
            } finally {
                setLoading(false);
            }
        };

        fetchPatients();
    }, []);

    useEffect(() => {
        if (!socket || patients.length === 0) return;

        // Automatically join rooms for all listed patients to subscribe to broadcast telemetry
        patients.forEach(p => {
            socket.emit('join_patient_room', { patientId: p._id, user: { name: 'Command Center' } });
        });

        const handleVitals = (data) => {
            setLiveVitals(prev => ({ ...prev, [data.patientId]: data }));
        };

        const handleRisk = (data) => {
            setRiskScores(prev => ({
                ...prev,
                [data.patientId]: { score: data.riskScore, level: data.riskLevel }
            }));
        };

        const handleVitalAlert = (data) => {
            triggerAlarm(data.priority || data.type); // 'MODERATE', 'HIGH', 'CRITICAL'
        };

        const handleEmergency = (data) => {
            triggerAlarm('EMERGENCY');
            const isVoice = data.source === 'voice';
            const transcriptLine = isVoice && data.transcript ? `\nTranscript: "${data.transcript}"` : '';
            const sourceLabel = isVoice ? '🎙️ VOICE COMMAND' : '🔴 MANUAL BUTTON';
            alert(
                `🚨 SOS EMERGENCY ALERT 🚨\n` +
                `Patient: ${data.patientName || 'Unknown'}\n` +
                `Bed: ${data.bedNumber || '—'}\n` +
                `Trigger: ${sourceLabel}` +
                transcriptLine +
                `\n\nCheck Dashboard Immediately.`
            );
        };

        socket.on('vitals_update', handleVitals);
        socket.on('risk_prediction', handleRisk);
        socket.on('vital_alert', handleVitalAlert);
        socket.on('sos_emergency_triggered', handleEmergency);

        return () => {
            socket.off('vitals_update', handleVitals);
            socket.off('risk_prediction', handleRisk);
            socket.off('vital_alert', handleVitalAlert);
            socket.off('sos_emergency_triggered', handleEmergency);
        };
    }, [socket, patients]);

    if (loading) return (
        <div className="h-[80vh] flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Activity className="text-[#2563eb] animate-pulse" size={64} />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Initializing ICU Command Grid...</p>
        </div>
    );

    return (
        <div className="max-w-[1600px] mx-auto p-4 md:p-8 space-y-8 bg-slate-50 min-h-[90vh]">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-slate-900 border border-slate-800 p-8 rounded-[2rem] shadow-2xl">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-widest flex items-center gap-4">
                        <Activity className="text-emerald-400" size={32} /> LIVE ICU COMMAND
                    </h1>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Telemetry Stream Active
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="px-6 py-3 bg-slate-800 rounded-xl border border-slate-700 flex flex-col items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Monitored</span>
                        <span className="text-xl font-black text-white">{patients.length}</span>
                    </div>
                    <div className="px-6 py-3 bg-slate-800 rounded-xl border border-slate-700 flex flex-col items-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Critical</span>
                        <span className="text-xl font-black text-red-500">
                            {Object.values(liveVitals).filter(v => v.heartRate > 120 || v.spo2 < 90).length}
                        </span>
                    </div>
                </div>
            </div>

            {/* Smart Radar View Feature */}
            {patients.length > 0 && (
                <div className="w-full bg-slate-900/5 p-2 rounded-[2.5rem]">
                    <ICURadarView patients={patients} />
                </div>
            )}

            {/* Digital Twin Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {patients.length === 0 && (
                    <div className="col-span-full py-20 bg-white border border-slate-200 border-dashed rounded-[3rem] flex flex-col items-center justify-center text-slate-400 mt-8">
                        <Users size={64} className="opacity-20 mb-6" />
                        <h2 className="text-2xl font-bold text-slate-600 mb-2">No Active Patients</h2>
                        <p className="text-sm font-semibold uppercase tracking-widest text-slate-500">The ICU grid is currently empty.</p>
                    </div>
                )}
                {patients.map(p => (
                    <DigitalTwinCard 
                        key={p._id}
                        patient={p}
                        vitals={liveVitals[p._id]}
                        riskData={riskScores[p._id]}
                        onEmergency={() => navigate(`/patients/${p._id}`)}
                        onCall={() => navigate(`/patients/${p._id}?tab=visit`)}
                    />
                ))}
            </div>
        </div>
    );
};

export default LiveICUCommandCenter;
