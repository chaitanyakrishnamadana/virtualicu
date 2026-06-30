import { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { Heart, Activity, Thermometer, Wind, MonitorDot, Users } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';
import ECGWaveform from './ECGWaveform';
import VitalsChart from './charts/VitalsChart';

const VitalCard = ({ icon: Icon, label, value, unit, color, status, chart, fullWidth = false }) => (
    <div className={`bg-white p-8 border border-slate-100 rounded-[2rem] transition-all group relative overflow-hidden shadow-sm
        ${fullWidth ? 'md:col-span-2' : ''}
        ${status === 'critical' ? 'border-red-200 bg-red-50/10 shadow-lg shadow-red-100' : 
          status === 'warning' ? 'border-amber-200' : 'hover:border-[#2563eb]/30 hover:shadow-md'}`}>
        
        <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-5">
                <div className={`p-4 rounded-2xl ${color.replace('text-', 'bg-').replace('400', '400/10')} ${color} border border-current/20 shadow-inner`}>
                    <Icon size={28} />
                </div>
                <div>
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">{label}</p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-bold text-slate-800 tabular-nums tracking-tight">{value}</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{unit}</span>
                    </div>
                </div>
            </div>
            {status && (
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest animate-pulse shadow-sm
                    ${status === 'critical' ? 'bg-red-500 text-white border-2 border-red-600' : 'bg-amber-500 text-white border-2 border-amber-600'}`}>
                    {status}
                </div>
            )}
        </div>

        {/* Chart Area */}
        <div className="rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
            {chart}
        </div>
        
        <div className="absolute bottom-4 right-4 text-[8px] font-bold text-slate-200 uppercase tracking-widest pointer-events-none">Live Telemetry</div>
    </div>
);

const VitalsMonitor = ({ patientId }) => {
    const socket = useSocket();
    const [vitals, setVitals] = useState(null);
    const [patients, setPatients] = useState([]);
    const [selectedPatientId, setSelectedPatientId] = useState(patientId || '');
    const [loading, setLoading] = useState(!patientId);
    
    // History buffers for charts
    const [history, setHistory] = useState({
        heartRate: [],
        spo2: [],
        bp: []
    });

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        if (!patientId) {
            fetchPatients();
        }
    }, [patientId]);

    const fetchPatients = async () => {
        try {
            const res = await fetch(`${API_URL}/api/patients`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            setPatients(Array.isArray(data) ? data : []);
            if (Array.isArray(data) && data.length > 0 && !selectedPatientId) {
                setSelectedPatientId(data[0]._id);
            }
            setLoading(false);
        } catch (err) {
            console.error("Failed to load patients for monitor", err);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!socket || !selectedPatientId) return;

        socket.emit('join_patient_room', { patientId: selectedPatientId, user: { name: 'Doctor Monitor' } });

        const handleVitalsUpdate = (data) => {
            if (data.patientId === selectedPatientId) {
                setVitals(data);
                
                setHistory(prev => {
                    const timestamp = new Date().toISOString();
                    return {
                        heartRate: [...prev.heartRate, { timestamp, heartRate: data.heartRate }].slice(-30),
                        spo2: [...prev.spo2, { timestamp, spo2: data.spo2 }].slice(-30),
                        bp: [...prev.bp, { 
                            timestamp, 
                            systolic: data.systolic, 
                            diastolic: data.diastolic 
                        }].slice(-30)
                    };
                });
            }
        };

        socket.on('vitals_update', handleVitalsUpdate);

        return () => {
            socket.off('vitals_update', handleVitalsUpdate);
        };
    }, [socket, selectedPatientId]);

    if (loading) return (
        <div className="h-64 flex flex-col items-center justify-center gap-4 text-[#2563eb]">
            <MonitorDot size={40} className="animate-pulse" />
            <p className="font-bold text-[10px] uppercase tracking-widest text-slate-400">Syncing patient telemetry...</p>
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Patient Selector (Dark Theme) */}
            {/* Patient Selector */}
            {!patientId && (
                <div className="flex items-center gap-6 bg-white p-6 border border-slate-100 rounded-2xl shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#2563eb]" />
                    <div className="bg-blue-50 w-14 h-14 rounded-2xl flex items-center justify-center text-[#2563eb] border border-blue-100 group-hover:scale-110 transition-transform">
                        <Users size={28} />
                    </div>
                    <div className="flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Clinical Segment</p>
                        <select
                            value={selectedPatientId}
                            onChange={(e) => {
                                setSelectedPatientId(e.target.value);
                                setHistory({ heartRate: [], spo2: [], bp: [] });
                                setVitals(null);
                            }}
                            className="w-full bg-transparent font-bold text-slate-800 text-xl outline-none cursor-pointer appearance-none uppercase tracking-tight"
                        >
                            {patients.length === 0 ? <option className="bg-white">No active patients</option> : null}
                            {patients.map(p => (
                                <option key={p._id} value={p._id} className="bg-white text-slate-800 font-bold border-none py-4">
                                    {p.name} — BED {p.bedNumber}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="text-[#2563eb]/20 animate-pulse">
                        <Activity size={20} />
                    </div>
                </div>
            )}

            {/* Vitals Grid */}
            {!vitals ? (
                <div className="h-[500px] flex flex-col items-center justify-center bg-white border border-slate-100 border-dashed rounded-[2rem] relative group overflow-hidden shadow-sm">
                    <div className="relative mb-8 group-hover:scale-110 transition-transform duration-1000">
                        <MonitorDot size={80} className="text-slate-100" />
                        <div className="absolute inset-0 bg-blue-50 blur-3xl rounded-full opacity-50 animate-pulse" />
                    </div>
                    <p className="font-bold text-[10px] uppercase tracking-widest text-slate-300 animate-pulse">Awaiting Clinical Data Stream...</p>
                    <div className="absolute bottom-8 text-[8px] font-bold text-slate-100 uppercase tracking-widest">Protocol Sync Nominal</div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 relative">
                    
                    {/* Simulated Data Fallback Indicator */}
                    <div className="absolute -top-10 right-4 flex items-center gap-2 bg-slate-800/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/50 shadow-sm z-10">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
                        <span className="text-[10px] font-bold text-blue-300 uppercase tracking-widest">Simulated Data Mode</span>
                    </div>

                    {/* ECG Lead II - Full Width High Priority */}
                    <div className="md:col-span-2">
                        <ECGWaveform heartRate={vitals.heartRate} color="#2563eb" />
                    </div>

                    <VitalCard
                        icon={Wind}
                        label="Oxygen Saturation"
                        value={vitals.spo2}
                        unit="%"
                        color="text-blue-500"
                        status={vitals.spo2 < 92 ? 'critical' : vitals.spo2 < 95 ? 'warning' : null}
                        chart={<VitalsChart data={history.spo2} type="spo2" />}
                    />
                    <VitalCard
                        icon={Activity}
                        label="Blood Pressure"
                        value={`${vitals.systolic}/${vitals.diastolic}`}
                        unit="mmHg"
                        color="text-violet-500"
                        status={vitals.systolic > 150 ? 'critical' : vitals.systolic > 135 ? 'warning' : null}
                        chart={<VitalsChart data={history.bp} type="bp" />}
                    />
                    <div className="md:col-span-2 grid grid-cols-1">
                        <VitalCard
                            icon={Thermometer}
                            label="Core Temperature"
                            value={vitals.temperature}
                            unit="°F"
                            color="text-orange-400"
                            status={vitals.temperature > 101 ? 'critical' : vitals.temperature > 99.5 ? 'warning' : null}
                            chart={<div className="h-[100px] flex items-center justify-center text-[10px] font-black text-slate-700 uppercase tracking-[0.3em]">Stable Telemetry</div>}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default VitalsMonitor;
