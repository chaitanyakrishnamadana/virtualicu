import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    Clock, 
    ChevronRight,
    BrainCircuit,
    Terminal,
    MessageSquare,
    Video,
    Activity
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import ChatWindow from './ChatWindow';
import { useNavigate } from 'react-router-dom';
import EmergencyPopup from './EmergencyPopup';

// Dashboard Components
import ICUBedGrid from './ICUBedGrid';
import ICU3DWard from './ICU3DWard';
import ECGWaveform from './ECGWaveform';
import AIInsightsPanel from './AIInsightsPanel';
import ActivityFeed from './ActivityFeed';
import HealthProgressChart from './HealthProgressChart';
import MedicalAssistant from './MedicalAssistant';
import DoctorAvailabilityBoard from './DoctorAvailabilityBoard';

const DoctorCommandPanel = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [activePatients, setActivePatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [triageResult, setTriageResult] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [riskScores, setRiskScores] = useState({}); // patientId -> { score, level, explanation }
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [adminUser, setAdminUser] = useState(null);
    const [viewMode, setViewMode] = useState('grid');
    const [selectedMonitorPatientId, setSelectedMonitorPatientId] = useState(null);
    const [sosAlert, setSosAlert] = useState(null);

    useEffect(() => {
        if (activePatients.length > 0 && !selectedMonitorPatientId) {
            setSelectedMonitorPatientId(activePatients[0]._id);
        }
    }, [activePatients, selectedMonitorPatientId]);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const headers = getAuthHeaders();
                const [apptsRes, patientsRes] = await Promise.all([
                    fetch(`${API_URL}/api/appointments?date=${new Date().toISOString().split('T')[0]}`, { headers }),
                    fetch(`${API_URL}/api/doctor/my-patients`, { headers })
                ]);
                
                const [apptsData, patientsData] = await Promise.all([
                    apptsRes.json(),
                    patientsRes.json()
                ]);

                // Find a system admin
                const adminsRes = await fetch(`${API_URL}/api/chat/admins`, { headers });
                const adminsData = await adminsRes.json();
                const admin = Array.isArray(adminsData) ? adminsData.find(d => d.role === 'Admin') : null;
                setAdminUser(admin);

                setAppointments(Array.isArray(apptsData) ? apptsData : []);
                setActivePatients(Array.isArray(patientsData) ? patientsData.filter(p => p.isActive === true) : []);
                setLoading(false);
            } catch (error) {
                console.error('Error fetching command panel data:', error);
                setLoading(false);
            }
        };

        fetchData();

        if (socket) {
            socket.on('risk_prediction', (data) => {
                setRiskScores(prev => ({
                    ...prev,
                    [data.patientId]: { 
                        score: data.riskScore, 
                        level: data.riskLevel, 
                        explanation: data.explanation,
                        timestamp: data.timestamp
                    }
                }));
            });
            socket.on('appointment_notification', () => fetchData());
            
            socket.on('vitals_update', (data) => {
                setActivePatients(prev => 
                    prev.map(p => p._id === data.patientId 
                        ? { ...p, vitals: { 
                            heartRate: data.heartRate, 
                            spo2: data.spo2, 
                            bpSystolic: data.systolic, 
                            bpDiastolic: data.diastolic,
                            temperature: data.temperature,
                            systemState: data.systemState
                          }} 
                        : p
                    )
                );
            });

            socket.on('sos_emergency_triggered', (data) => {
                setSosAlert(data);
            });
        }

        return () => {
            if (socket) {
                socket.off('risk_prediction');
                socket.off('appointment_notification');
                socket.off('vitals_update');
                socket.off('sos_emergency_triggered');
            }
        };
    }, [socket, API_URL]);

    // Join rooms for all active patients to receive telemetry
    useEffect(() => {
        if (!socket || activePatients.length === 0) return;
        activePatients.forEach(p => {
             socket.emit('join_patient_room', { patientId: p._id, user: { name: 'Doctor Panel' } });
        });
    }, [socket, activePatients]);

    const runTriage = async (patient) => {
        setIsAnalyzing(true);
        setTriageResult(null);
        try {
            const res = await fetch(`${API_URL}/api/ai/triage`, {
                method: 'POST',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    vitals: { heartRate: 125, spo2: 89, bp: { systolic: 165, diastolic: 95 } } 
                })
            });
            const data = await res.json();
            setTriageResult({ ...data, patientName: patient.name });
        } catch (err) {
            console.error("Triage failed:", err);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handlePatientAction = (type, patient) => {
        if (type === 'consult') {
            navigate(`/patients/${patient._id}?tab=visit`);
        } else if (type === 'analyze') {
            runTriage(patient);
        } else if (type === 'message') {
            setActiveChatUser(patient);
        }
    };

    const mostCriticalPatient = activePatients.find(p => riskScores[p._id]?.level === 'Critical') || activePatients[0];
    const currentRiskData = mostCriticalPatient ? riskScores[mostCriticalPatient._id] : null;

    const selectedPatient = activePatients.find(p => p._id === selectedMonitorPatientId) || activePatients[0];

    if (loading) return (
        <div className="h-[600px] flex flex-col items-center justify-center bg-slate-50 rounded-3xl text-[#2563eb] gap-4 border border-slate-200">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                <Terminal size={64} />
            </motion.div>
            <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-500">Initializing Command Hub</p>
        </div>
    );

    return (
        <div className="bg-[#f6f8fb] min-h-screen p-4 rounded-[40px] relative space-y-6">
            {/* Header / Top Bar */}
            <div className="flex justify-between items-center px-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-[#2563eb] border border-blue-100 shadow-sm hover:-translate-y-1 transition-transform cursor-pointer">
                        <Terminal size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 tracking-tight leading-none">Global Command</h2>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Status: Fully Operational • Link Secure</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => adminUser && setActiveChatUser(adminUser)}
                        className="p-3 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-all flex items-center gap-2 hover:-translate-y-1 shadow-sm"
                        title="Chat with Admin"
                    >
                        <MessageSquare size={20} className="text-[#2563eb]" />
                        <span className="text-[10px] font-bold uppercase tracking-widest hidden md:block">System Desk</span>
                    </button>
                    <div className="h-10 w-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[#2563eb] font-bold hover:scale-110 cursor-pointer transition-transform shadow-sm">D</div>
                </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex justify-end px-4 -mt-4 mb-2 relative z-10">
                <div className="bg-white border border-slate-200 p-1 rounded-xl flex gap-1 shadow-sm">
                    <button 
                        onClick={() => setViewMode('grid')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-blue-50 text-[#2563eb] shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    >
                        <Activity size={14} /> Standard Grid
                    </button>
                    <button 
                        onClick={() => setViewMode('3d')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${viewMode === '3d' ? 'bg-purple-50 text-purple-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
                    >
                        <Users size={14} /> 3D Digital Twin
                    </button>
                </div>
            </div>

            {/* Strict Grid Command Center Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-2 gap-6 pb-20">
                
                {/* TOP LEFT: ICU Monitor (ECG Span 2 Columns) */}
                <div className="lg:col-span-2 bg-white rounded-[16px] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col h-[550px]">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-[#2563eb]/10 text-[#2563eb] rounded-xl">
                                <Activity size={24} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-slate-800 tracking-tight">Telemetry Monitor</h3>
                                <p className="text-sm font-medium text-slate-500">Real-time vital signs</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-slate-600">Select Patient:</span>
                            <select 
                                className="bg-slate-50 border border-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl outline-none focus:border-[#2563eb] transition-colors cursor-pointer min-w-[200px]"
                                value={selectedMonitorPatientId || ''}
                                onChange={(e) => setSelectedMonitorPatientId(e.target.value)}
                            >
                                {activePatients.length === 0 ? (
                                    <option value="" disabled>No patients connected</option>
                                ) : (
                                    activePatients.map(p => (
                                        <option key={p._id} value={p._id}>{p.name} (Bed {p.bedNumber})</option>
                                    ))
                                )}
                            </select>
                            <div className="px-3 py-1.5 bg-[#ef4444]/10 rounded-full text-xs font-bold text-[#ef4444] animate-pulse flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" /> LIVE
                            </div>
                        </div>
                    </div>

                    {selectedPatient && (
                        <div className="grid grid-cols-4 gap-4 mb-4">
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col">
                                <span className="text-xs font-semibold text-slate-500 mb-1">Heart Rate</span>
                                <div className="text-2xl font-black text-[#ef4444]">{selectedPatient.vitals?.heartRate || '--'} <span className="text-sm font-medium text-slate-400">bpm</span></div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col">
                                <span className="text-xs font-semibold text-slate-500 mb-1">SpO2</span>
                                <div className="text-2xl font-black text-[#06b6d4]">{selectedPatient.vitals?.spo2 || '--'} <span className="text-sm font-medium text-slate-400">%</span></div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col">
                                <span className="text-xs font-semibold text-slate-500 mb-1">Blood Pressure</span>
                                <div className="text-2xl font-black text-[#7c3aed]">{selectedPatient.vitals?.bpSystolic || '--'}/{selectedPatient.vitals?.bpDiastolic || '--'} <span className="text-sm font-medium text-slate-400">mmHg</span></div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col">
                                <span className="text-xs font-semibold text-slate-500 mb-1">Temperature</span>
                                <div className="text-2xl font-black text-[#f59e0b]">{selectedPatient.vitals?.temperature || '--'} <span className="text-sm font-medium text-slate-400">°F</span></div>
                            </div>
                        </div>
                    )}

                    <div className="flex-1 w-full relative bg-slate-900 rounded-[16px] overflow-hidden shadow-inner border border-slate-800">
                        <ECGWaveform color="#2ef2a1" speed={3} />
                        <div className="absolute top-4 right-4 z-20 text-right pointer-events-none">
                            <span className="block text-xs font-mono text-[#2ef2a1]">LEAD II</span>
                            <span className="block text-xs font-mono text-[#2ef2a1]">25 mm/s</span>
                        </div>
                    </div>
                </div>

                {/* TOP RIGHT: AI Insights (Span 1 Column) */}
                <div className="bg-white rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 p-4 flex flex-col h-[550px]">
                    <h3 className="text-lg font-bold text-slate-800 tracking-tight mb-4 flex items-center gap-2">
                        <BrainCircuit size={20} className="text-[#2563eb]" /> 
                        AI Insights
                    </h3>
                    {isAnalyzing ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-[#2563eb] gap-6">
                            <BrainCircuit size={64} className="animate-pulse drop-shadow-md" />
                            <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400">AI Triage In Progress</p>
                        </div>
                    ) : triageResult ? (
                        <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar pr-2">
                             <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 mb-4 shadow-sm">
                                <p className="text-[10px] font-bold text-[#2563eb] uppercase tracking-[0.2em] mb-2">Observation - {triageResult.patientName}</p>
                                <p className="text-xs text-slate-700 font-semibold">{triageResult.analysis}</p>
                            </div>
                            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 mb-4">
                                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-[0.2em] mb-2">Recommended Action</p>
                                <p className="text-xs text-indigo-800 font-semibold">{triageResult.suggestion}</p>
                            </div>
                            <button onClick={() => setTriageResult(null)} className="mt-auto py-3 bg-slate-100 text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl text-[10px] font-bold uppercase transition-all">Dismiss</button>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto custom-scrollbar -m-4 p-4">
                            <AIInsightsPanel patientId={selectedPatient?._id} patientName={selectedPatient?.name} />
                        </div>
                    )}
                </div>

                {/* BOTTOM LEFT: Patient Bed Grid (Span 2 Columns) */}
                <div className="lg:col-span-2 bg-white rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col h-[600px] overflow-hidden">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={viewMode}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.3 }}
                            className="h-full"
                        >
                            {viewMode === 'grid' ? (
                                <ICUBedGrid patients={activePatients} riskScores={riskScores} onAction={handlePatientAction} />
                            ) : (
                                <ICU3DWard patients={activePatients} riskScores={riskScores} onAction={handlePatientAction} />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* BOTTOM RIGHT: Activity Feed / Log (Span 1 Column) */}
                <div className="bg-white rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 p-4 flex flex-col h-[600px] overflow-y-auto custom-scrollbar">
                     <ActivityFeed />
                </div>
                
            </div>

            <AnimatePresence>
                {activeChatUser && (
                    <div className="fixed bottom-8 right-8 w-96 h-[600px] z-[2000] shadow-2xl border border-slate-700 overflow-hidden rounded-[20px]">
                        <ChatWindow 
                            receiverId={activeChatUser._id} 
                            receiverName={activeChatUser.name} 
                            onClose={() => setActiveChatUser(null)} 
                        />
                    </div>
                )}
            </AnimatePresence>

            {/* HIGH-PRIORITY EMERGENCY OVERLAY */}
            <AnimatePresence>
                {sosAlert && (
                    <EmergencyPopup 
                        sosData={sosAlert} 
                        onClose={() => setSosAlert(null)} 
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default DoctorCommandPanel;
