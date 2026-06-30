import { useState, useEffect } from 'react'; // Refined for HMR
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
    Calendar, 
    Plus, 
    Clock, 
    Video, 
    Stethoscope, 
    X, 
    Play, 
    Heart, 
    Activity, 
    Wind, 
    Thermometer,
    ChevronRight,
    Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';
import ECGChart from './charts/ECGChart';
import SpO2Chart from './charts/SpO2Chart';
import ChatWindow from './ChatWindow';
import AITriageModal from './AITriageModal';
import VoiceAssistant from './VoiceAssistant';

const CompactVitalCard = ({ icon: Icon, label, value, unit, color, status, chart }) => (
    <div className={`bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3 transition-all hover:shadow-md
        ${status === 'critical' ? 'border-red-200 bg-red-50/5' : ''}`}>
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${color.replace('text-', 'bg-').replace('500', '50')} ${color}`}>
                    <Icon size={16} />
                </div>
                <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{label}</p>
                    <div className="flex items-baseline gap-1">
                        <span className={`text-xl font-black ${color}`}>{value}</span>
                        <span className="text-[10px] text-slate-400 font-bold">{unit}</span>
                    </div>
                </div>
            </div>
            {status === 'critical' && <span className="w-2 h-2 bg-red-500 rounded-full animate-ping" />}
        </div>
        <div className="h-10 opacity-50 overflow-hidden">
            {chart}
        </div>
    </div>
);

const PatientDashboard = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    const [patientRecord, setPatientRecord] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [vitals, setVitals] = useState(null);
    const [history, setHistory] = useState({ heartRate: [], spo2: [] });
    const [loading, setLoading] = useState(true);
    const [showChat, setShowChat] = useState(false);
    const [showTriage, setShowTriage] = useState(false);
    const [adminId, setAdminId] = useState(null);
    const [activeChatUser, setActiveChatUser] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchAppointments, 15000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        try {
            const headers = getAuthHeaders();
            const [recordRes, apptsRes, adminsRes] = await Promise.all([
                fetch(`${API_URL}/api/patients/me`, { headers }),
                fetch(`${API_URL}/api/appointments`, { headers }),
                fetch(`${API_URL}/api/chat/admins`, { headers })
            ]);
            
            const [recordData, apptsData, adminsData] = await Promise.all([
                recordRes.json(),
                apptsRes.json(),
                adminsRes.json()
            ]);

            setPatientRecord(recordData);
            setAppointments(apptsData);
            
            // Find a system admin to talk to
            const admin = Array.isArray(adminsData) ? adminsData.find(a => a.role === 'Admin') : null;
            if (admin) setAdminId(admin._id);

            setLoading(false);
        } catch (err) {
            console.error("Failed to load dashboard data", err);
            setLoading(false);
        }
    };

    const fetchAppointments = async () => {
        try {
            const res = await fetch(`${API_URL}/api/appointments`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            setAppointments(data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        if (!socket || !patientRecord?._id) return;

        socket.emit('join_patient_room', { patientId: patientRecord._id, user: { name: user?.name, role: 'Patient' } });

        const handleVitals = (data) => {
            if (data.patientId === patientRecord._id) {
                setVitals(data);
                setHistory(prev => {
                    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    return {
                        heartRate: [...prev.heartRate, { time, value: data.heartRate }].slice(-20),
                        spo2: [...prev.spo2, { time, value: data.spo2 }].slice(-20)
                    };
                });
            }
        };

        socket.on('vitals_update', handleVitals);
        return () => {
            socket.off('vitals_update');
            // We don't have a specific leave event in socketManager, but disconnecting from specific callbacks is enough
        };
    }, [socket, patientRecord]);

    const activeVisit = appointments.find(a => a.status === 'In Progress');

    if (loading) return (
        <div className="h-[80vh] flex flex-col items-center justify-center gap-4 text-slate-400">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}>
                <Activity size={48} />
            </motion.div>
            <p className="font-black uppercase tracking-widest text-xs">Syncing Medical Data...</p>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
            
            {/* 1. Welcome & Primary Care Header */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6"
                >
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center text-[#2563eb] font-bold text-2xl shadow-sm border border-blue-100">
                            {user?.name?.[0]}
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800 leading-tight">Welcome back, {user?.name.split(' ')[0]}</h1>
                            <p className="text-slate-400 font-bold text-sm uppercase tracking-tight mt-1">
                                Patient ID: {patientRecord?._id.slice(-8).toUpperCase()} • Ward 4 • Bed {patientRecord?.bedNumber || '01'}
                            </p>
                        </div>
                    </div>
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white p-8 rounded-[2.5rem] border border-blue-100 shadow-sm flex flex-col justify-center relative overflow-hidden group"
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-16 -mt-16 opacity-50 group-hover:opacity-100 transition-opacity" />
                    <p className="text-[#2563eb] text-[10px] font-bold uppercase tracking-widest mb-2 relative z-10">Primary Care Physician</p>
                    <h3 className="text-slate-800 font-bold text-xl mb-1 relative z-10">Dr. {patientRecord?.primaryDoctor?.name || 'Assigned Specialist'}</h3>
                    <div className="flex items-center gap-2 relative z-10">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        <p className="text-slate-500 text-xs font-bold uppercase">Available for Consultation</p>
                    </div>
                </motion.div>
            </div>

            {/* 2. Real-time Telemetry Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <CompactVitalCard 
                    icon={Heart} label="Pulse Rate" value={vitals?.heartRate || '--'} unit="bpm" color="text-red-500"
                    status={vitals?.heartRate > 120 ? 'critical' : null}
                    chart={<ECGChart data={history.heartRate} height={60} />}
                />
                <CompactVitalCard 
                    icon={Wind} label="SpO2 Level" value={vitals?.spo2 || '--'} unit="%" color="text-blue-500"
                    status={vitals?.spo2 < 90 ? 'critical' : null}
                    chart={<SpO2Chart data={history.spo2} height={60} />}
                />
                <CompactVitalCard 
                    icon={Activity} label="Blood Pressure" value={vitals ? `${vitals.systolic}/${vitals.diastolic}` : '--'} unit="mmHg" color="text-blue-500"
                    chart={<div className="flex items-center h-full text-[8px] font-black text-slate-300 uppercase tracking-widest pl-2">Real-time Stream</div>}
                />
                <CompactVitalCard 
                    icon={Thermometer} label="Core Temp" value={vitals?.temperature || '--'} unit="°F" color="text-orange-500"
                    chart={<div className="flex items-center h-full text-[8px] font-black text-slate-300 uppercase tracking-widest pl-2">Sensor Active</div>}
                />
            </div>

            {/* 3. Main Actions & Appointments */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Appointment Hub */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Clinical <span className="text-[#2563eb]">Events</span></h2>
                        <button 
                            onClick={() => navigate('/book-appointment')}
                            className="flex items-center gap-2 text-[#2563eb] font-bold text-xs uppercase tracking-widest hover:text-blue-700 transition-colors"
                        >
                            <Plus size={16} /> Request Consultation
                        </button>
                    </div>

                    <div className="grid gap-4">
                        <AnimatePresence>
                            {activeVisit && (
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="bg-[#2563eb] p-6 rounded-[2rem] text-white flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl shadow-blue-100"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                                            <Video size={28} />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold leading-tight">Virtual Consultation Active</h3>
                                            <p className="text-blue-100 text-xs font-bold uppercase tracking-widest">Your specialist is ready</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => navigate(`/patients/${patientRecord._id}`)}
                                        className="w-full md:w-auto px-10 py-4 bg-white text-[#2563eb] rounded-2xl font-bold uppercase tracking-widest text-xs shadow-lg hover:scale-105 transition-all"
                                    >
                                        Join Video Call
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {appointments.length === 0 ? (
                            <div className="bg-slate-50 p-12 rounded-[2rem] border border-dashed border-slate-200 text-center text-slate-400">
                                <Calendar size={40} className="mx-auto mb-3 opacity-20" />
                                <p className="font-bold">No consultations scheduled.</p>
                            </div>
                        ) : (
                            appointments.map(apt => (
                                <div key={apt._id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group hover:border-blue-100 transition-all hover:shadow-md">
                                    <div className="flex items-center gap-6">
                                        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex flex-col items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-[#2563eb] transition-colors">
                                            <span className="text-[10px] font-bold uppercase">{new Date(apt.date).toLocaleDateString([], { month: 'short' })}</span>
                                            <span className="text-lg font-bold">{new Date(apt.date).getDate()}</span>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 tracking-tight">{apt.purpose || 'Follow-up Consultation'}</h4>
                                            <div className="flex items-center gap-3 mt-1">
                                                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                    <Clock size={10} /> {apt.time}
                                                </div>
                                                <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest
                                                    ${apt.status === 'Approved' ? 'bg-green-100 text-green-700' : 
                                                      apt.status === 'Requested' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'}`}>
                                                    {apt.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button className="p-3 text-slate-200 group-hover:text-teal-500 transition-colors">
                                        <ChevronRight size={24} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Patient Sidebar */}
                <div className="space-y-6">
                    <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Actions</h2>

                    {/* Voice-Assisted SOS */}
                    <VoiceAssistant
                        patientId={patientRecord?._id}
                        patientName={user?.name}
                        bedNumber={patientRecord?.bedNumber}
                    />

                    {/* Manual SOS fallback button */}
                    <button 
                        onClick={() => {
                            if(window.confirm("Are you sure you want to trigger an Emergency Alert? This will notify all available medical staff immediately.")) {
                                socket.emit('patient_sos', { patientId: patientRecord?._id, patientName: user?.name, bedNumber: patientRecord?.bedNumber, source: 'manual' });
                            }
                        }}
                        className="w-full p-5 bg-red-500 rounded-3xl flex items-center justify-between group hover:bg-red-600 transition-all text-white font-bold uppercase tracking-widest text-sm shadow-xl shadow-red-200 border-4 border-white"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:scale-110 transition-transform">
                                <Bell size={24} className="animate-pulse" />
                            </div>
                            Emergency SOS
                        </div>
                    </button>

                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                        <button 
                            onClick={() => navigate('/medical-history')}
                            className="w-full p-4 bg-slate-50 rounded-2xl flex items-center justify-between group hover:bg-[#2563eb] transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Activity size={20} className="text-[#2563eb] group-hover:text-white" />
                                <span className="text-xs font-bold text-slate-800 uppercase tracking-widest group-hover:text-white">Full History</span>
                            </div>
                            <ChevronRight size={18} className="text-slate-300 group-hover:text-white" />
                        </button>
                        
                        <button 
                            onClick={() => navigate('/upload-report')}
                            className="w-full p-4 bg-slate-50 rounded-2xl flex items-center justify-between group hover:bg-[#2563eb] transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Plus size={20} className="text-[#2563eb] group-hover:text-white" />
                                <span className="text-xs font-bold text-slate-800 uppercase tracking-widest group-hover:text-white">Upload Report</span>
                            </div>
                            <ChevronRight size={18} className="text-slate-300 group-hover:text-white" />
                        </button>

                        <button 
                            onClick={() => setShowTriage(true)}
                            className="w-full p-4 bg-emerald-50 rounded-2xl flex items-center justify-between group hover:bg-emerald-500 transition-all border border-emerald-100"
                        >
                            <div className="flex items-center gap-3">
                                <Stethoscope size={20} className="text-emerald-500 group-hover:text-white" />
                                <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest group-hover:text-white">AI Symptom Check</span>
                            </div>
                            <ChevronRight size={18} className="text-emerald-300 group-hover:text-white" />
                        </button>
                    </div>

                    <div className="bg-[#2563eb] p-8 rounded-[2rem] text-white shadow-xl shadow-blue-100 relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-xl font-bold tracking-tight mb-2">Help Desk</h3>
                            <p className="text-blue-100 text-xs font-bold leading-relaxed mb-6">Need assistance with your portal or have a non-emergency question?</p>
                            <div className="flex flex-col gap-3">
                                <button 
                                    onClick={() => {
                                        setActiveChatUser({ _id: adminId || 'admin', name: 'System Support' });
                                        setShowChat(true);
                                    }}
                                    className="px-6 py-3 bg-white text-blue-600 rounded-xl font-black uppercase tracking-widest text-[10px] hover:bg-blue-50 transition-all"
                                >
                                    Chat with support
                                </button>
                                {user.primaryDoctor && (
                                    <button 
                                        onClick={() => {
                                            setActiveChatUser(user.primaryDoctor);
                                            setShowChat(true);
                                        }}
                                        className="px-6 py-3 bg-blue-700 text-white rounded-xl font-black uppercase tracking-widest text-[10px] border border-blue-400/30 hover:bg-blue-800 transition-all"
                                    >
                                        Message Dr. {user.primaryDoctor.name}
                                    </button>
                                )}
                            </div>
                        </div>
                        <Stethoscope size={100} className="absolute -bottom-10 -right-10 text-white/10 rotate-12" />
                    </div>
                </div>

            </div>

            {/* Floating Chat Overlay */}
            <AnimatePresence>
                {showChat && activeChatUser && (
                    <div className="fixed bottom-8 right-8 w-96 h-[600px] z-[100] shadow-2xl">
                        <ChatWindow 
                            receiverId={activeChatUser._id} 
                            receiverName={activeChatUser.name} 
                            onClose={() => setShowChat(false)} 
                        />
                    </div>
                )}
            </AnimatePresence>

            {/* AI Triage Modal Wrapper - to be implemented next */}
            {showTriage && <AITriageModal onClose={() => setShowTriage(false)} />}
        </div>
    );
};

export default PatientDashboard;
