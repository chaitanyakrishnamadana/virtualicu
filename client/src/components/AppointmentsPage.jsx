import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Clock, ChevronRight, Calendar, AlertCircle, FileText, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const AppointmentsPage = () => {
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const res = await fetch(`${API_URL}/api/appointments`, { headers: getAuthHeaders() });
                if (res.ok) {
                    const data = await res.json();
                    setAppointments(data);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchAppointments();
    }, [API_URL]);

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 relative z-10 bg-[#f6f8fb] min-h-[calc(100vh-80px)]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-slate-800 uppercase tracking-tight">My Consultations</h1>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Upcoming and Past Clinical Visits</p>
                </div>
                <button 
                    onClick={() => navigate('/book-appointment')}
                    className="px-6 py-4 bg-[#2563eb] text-white rounded-2xl font-bold uppercase tracking-widest text-xs shadow-md hover:bg-blue-700 hover:-translate-y-1 transition-all flex items-center gap-2"
                >
                    <Plus size={18} /> Schedule New Visit
                </button>
            </div>

            {loading ? (
                <div className="py-20 flex justify-center"><div className="w-12 h-12 border-4 border-[#2563eb] border-t-transparent rounded-full animate-spin" /></div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {appointments.length === 0 ? (
                        <div className="bg-white p-12 rounded-2xl border border-slate-200 border-dashed text-center space-y-4 shadow-sm">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-[#2563eb]/30 border border-slate-100 mb-4">
                                <Calendar size={40} />
                            </div>
                            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No Scheduled Appointments</p>
                            <button onClick={() => navigate('/book-appointment')} className="text-[#2563eb] font-bold text-xs uppercase hover:underline">Book Your First Session</button>
                        </div>
                    ) : (
                        appointments.map((apt, idx) => (
                            <motion.div 
                                key={apt._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-[#2563eb]/50 hover:shadow-md transition-all group hover:-translate-y-1 cursor-pointer"
                            >
                                <div className="flex items-center gap-6">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl border ${apt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                                        {new Date(apt.date).getDate()}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest border ${apt.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                                                {apt.status}
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-400">• {new Date(apt.date).toLocaleDateString([], { month: 'short' })} @ {apt.time}</span>
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight group-hover:text-[#2563eb] transition-colors">Visit with Dr. {apt.doctorId?.name}</h3>
                                        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest truncate max-w-md mt-1">"{apt.purpose || 'Routine Checkup'}"</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    {apt.status === 'confirmed' && (
                                        <button className="px-6 py-3 bg-blue-50 border border-blue-200 text-[#2563eb] rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-blue-100 transition-all">
                                            Prepare Uplink
                                        </button>
                                    )}
                                    <button className="p-3 text-slate-300 hover:text-slate-600 transition-colors">
                                        <ChevronRight size={20} />
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            )}

            {/* Past Visits Section */}
            <div className="pt-8 space-y-6">
                <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    <Clock size={20} className="text-[#2563eb]" /> Past Consultations
                </h2>
                <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 text-slate-500 text-[10px] uppercase font-bold text-center tracking-widest border-dashed">
                    Audit logs and past clinical notes can be found in your <button onClick={() => navigate('/medical-history')} className="text-[#2563eb] hover:text-blue-700 transition-colors ml-1 border-b border-blue-200">Health History portal</button>.
                </div>
            </div>
        </div>
    );
};

export default AppointmentsPage;
