import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, ChevronRight, Stethoscope, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const BookAppointmentPage = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Date, 2: Slot, 3: Purpose/Confirm
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [slots, setSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [purpose, setPurpose] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchDoctors = async () => {
            const res = await fetch(`${API_URL}/api/auth/doctors`, { headers: getAuthHeaders() });
            if (res.ok) {
                const data = await res.json();
                setDoctors(data);
                // Auto-select primary doctor if possible (future enhancement)
            }
        };
        fetchDoctors();
    }, [API_URL]);

    const fetchSlots = async (date, doctorId) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/appointments/slots?doctorId=${doctorId}&date=${date}`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setSlots(data.slots || []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDateSelect = (e) => {
        const date = e.target.value;
        setSelectedDate(date);
        if (selectedDoctor) {
            fetchSlots(date, selectedDoctor._id);
            setStep(2);
        }
    };

    const handleConfirm = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/appointments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({
                    doctorId: selectedDoctor._id,
                    date: selectedDate,
                    time: selectedSlot.time,
                    purpose: purpose || 'General Consultation',
                    type: 'Virtual'
                })
            });
            if (res.ok) {
                setSuccess(true);
                setTimeout(() => navigate('/'), 3000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (success) return (
        <div className="h-[80vh] flex flex-col items-center justify-center text-center p-8 relative z-10 bg-[#f6f8fb]">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 size={48} />
            </motion.div>
            <h2 className="text-3xl font-bold text-slate-800 tracking-tight mb-2">Consultation Scheduled</h2>
            <p className="text-slate-500 font-medium text-sm max-w-sm mx-auto leading-relaxed">
                Your appointment has been successfully booked. You can join the secure video call directly from your dashboard at the scheduled time.
            </p>
            <button onClick={() => navigate('/')} className="mt-8 px-8 py-3 bg-[#2563eb] text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all">Return to Dashboard</button>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8 relative z-10">
            <button onClick={() => navigate('/')} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold text-[10px] uppercase tracking-widest transition-colors py-2.5 px-5 bg-white border border-slate-100 rounded-xl shadow-sm w-fit group">
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
            </button>

            <div className="space-y-2">
                <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Schedule <span className="text-[#2563eb]">Consultation</span></h1>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Secure Clinical Slot Management</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Steps Sidebar */}
                <div className="lg:col-span-3 space-y-4">
                    {[
                        { n: 1, text: 'Personnel & Date' },
                        { n: 2, text: 'Clinical Slot' },
                        { n: 3, text: 'Confirmation' }
                    ].map(s => (
                        <div key={s.n} className={`p-4 rounded-2xl flex items-center gap-4 border transition-all ${step >= s.n ? 'border-blue-100 bg-blue-50 text-[#2563eb] shadow-sm' : 'border-slate-100 bg-white text-slate-400'}`}>
                            <span className="text-xs font-bold">{s.n}.</span>
                            <span className="text-[10px] font-bold uppercase tracking-widest">{s.text}</span>
                        </div>
                    ))}
                </div>

                {/* Main Interaction Area */}
                <div className="lg:col-span-9 bg-white p-8 border border-slate-100 rounded-[2.5rem] shadow-sm min-h-[400px]">
                    <AnimatePresence mode="wait">
                        {step === 1 && (
                            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block ml-1">Choose Specialist</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {doctors.map(dr => (
                                            <button 
                                                key={dr._id}
                                                onClick={() => setSelectedDoctor(dr)}
                                                className={`p-5 rounded-2xl border text-left flex items-center gap-4 transition-all ${selectedDoctor?._id === dr._id ? 'border-[#2563eb] bg-blue-50 shadow-md shadow-blue-50' : 'border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md'}`}
                                            >
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${selectedDoctor?._id === dr._id ? 'bg-[#2563eb] text-white border-[#2563eb]' : 'bg-white text-slate-400 border-slate-200'}`}>
                                                    <Stethoscope size={22} />
                                                </div>
                                                <div>
                                                    <p className={`font-bold tracking-tight text-sm ${selectedDoctor?._id === dr._id ? 'text-[#2563eb]' : 'text-slate-700'}`}>Dr. {dr.name}</p>
                                                    <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${selectedDoctor?._id === dr._id ? 'text-blue-400' : 'text-slate-400'}`}>{dr.specialization || 'Intensivist'}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {selectedDoctor && (
                                    <div className="animate-in fade-in slide-in-from-bottom-4">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block ml-1">Consultation Date</label>
                                        <input 
                                            type="date" 
                                            min={new Date().toISOString().split('T')[0]}
                                            onChange={handleDateSelect}
                                            className="w-full p-5 bg-slate-50 border border-slate-200 outline-none focus:border-[#2563eb] text-slate-800 font-bold rounded-2xl transition-all uppercase tracking-widest text-xs" 
                                        />
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                                <div>
                                    <h3 className="font-bold text-slate-800 tracking-tight text-2xl mb-1">Available Time Slots</h3>
                                    <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-8">Selected date: {new Date(selectedDate).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                                    
                                    {loading ? (
                                        <div className="py-12 flex justify-center text-[#2563eb] animate-pulse tracking-widest uppercase font-bold text-[10px]">Scanning available slots...</div>
                                    ) : (
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {slots.filter(s => s.isAvailable).map((s, idx) => (
                                                <button 
                                                    key={idx}
                                                    onClick={() => { setSelectedSlot(s); setStep(3); }}
                                                    className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-center gap-2 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb] transition-all font-bold text-xs text-slate-600 uppercase group"
                                                >
                                                    <Clock size={16} className="text-slate-400 group-hover:text-[#2563eb]" /> {s.time}
                                                </button>
                                            ))}
                                            {slots.filter(s => s.isAvailable).length === 0 && (
                                                <div className="col-span-full py-12 text-center text-red-500 font-bold uppercase tracking-widest border border-red-100 bg-red-50 rounded-2xl border-dashed text-[10px]">No slots available for this date.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <button onClick={() => setStep(1)} className="text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-[#2563eb] transition-colors flex items-center gap-2">← Change Personnel</button>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                                <div className="p-8 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between shadow-sm">
                                    <div className="flex items-center gap-5">
                                        <div className="w-14 h-14 bg-white border border-blue-100 text-[#2563eb] rounded-xl flex items-center justify-center font-bold text-xl shadow-sm">
                                            {selectedDoctor.name[0]}
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">Consultation Summary</p>
                                            <h4 className="font-bold text-slate-800 text-base">Dr. {selectedDoctor.name} • <span className="text-[#2563eb]">{new Date(selectedDate).toLocaleDateString()} @ {selectedSlot.time}</span></h4>
                                        </div>
                                    </div>
                                    <button onClick={() => setStep(2)} className="text-[10px] font-bold text-[#2563eb] uppercase tracking-widest hover:text-blue-700 transition-colors border-b border-[#2563eb]/30 pb-0.5">Edit Slot</button>
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 block ml-1">Reason for Consultation</label>
                                    <textarea 
                                        rows="4"
                                        placeholder="Briefly describe your symptoms or reason for the visit..."
                                        value={purpose}
                                        onChange={e => setPurpose(e.target.value)}
                                        className="w-full p-6 bg-slate-50 border border-slate-200 outline-none focus:border-[#2563eb] text-slate-800 font-semibold rounded-2xl resize-none transition-all placeholder:text-slate-300 text-sm"
                                    />
                                </div>

                                <button 
                                    onClick={handleConfirm}
                                    disabled={loading}
                                    className="w-full py-5 bg-[#2563eb] text-white rounded-2xl font-bold uppercase tracking-widest text-xs shadow-lg shadow-blue-100 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                >
                                    {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Confirm Appointment'}
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

            </div>
        </div>
    );
};

export default BookAppointmentPage;
