import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Plus, Clock, Video, Stethoscope, X, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const PatientDashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [patientRecord, setPatientRecord] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [showRequestForm, setShowRequestForm] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [activeVisit, setActiveVisit] = useState(null);
    const [loading, setLoading] = useState(true);
    const [requestMsg, setRequestMsg] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchMyRecord();
        fetchAppointments();

        // Poll for appointment status updates (active visits) every 5 seconds
        const intervalId = setInterval(fetchAppointments, 5000);
        return () => clearInterval(intervalId);
    }, []);

    const fetchAppointments = async () => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/appointments`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setAppointments(data);

                // Check for active visit
                const ongoing = data.find(a => a.status === 'In Progress');
                if (ongoing) {
                    setActiveVisit(ongoing);
                }
            }
        } catch (err) {
            console.error("Failed to fetch appointments", err);
        }
    };

    const fetchMyRecord = async () => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            // This will return an array containing only this patient's record thanks to our controller update
            // This will return an array containing only this patient's record thanks to our controller update
            // Use the correct endpoint for self-fetching
            const res = await fetch(`${API_URL}/api/patients/me`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (res.ok) {
                setPatientRecord(data);
            }
            setLoading(false);
        } catch (err) {
            console.error("Failed to load your record", err);
            setLoading(false);
        }
    };


    const handleConnect = () => {
        if (patientRecord) {
            navigate(`/patients/${patientRecord._id}`);
        } else {
            alert("Patient record not found. Please contact support.");
        }
    };

    const handleJoinVisit = () => {
        if (activeVisit) {
            navigate(`/patients/${patientRecord._id}`);
        }
    };

    const handleRequestAppointment = async (e) => {
        e.preventDefault();
        // Placeholder for request logic
        const date = e.target.date.value;
        const time = e.target.time.value;
        const reason = e.target.reason.value;

        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/appointments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify({
                    doctorId: patientRecord.primaryDoctor._id,
                    date,
                    time,
                    purpose: reason,
                    type: 'Virtual' // Default
                })
            });

            if (res.ok) {
                const newAppt = await res.json();
                setAppointments([...appointments, newAppt]);
                setShowRequestForm(false);
                setRequestMsg({ type: 'success', text: 'Appointment requested successfully!' });
                setTimeout(() => setRequestMsg({ type: '', text: '' }), 3000);
            } else {
                setRequestMsg({ type: 'error', text: 'Failed to request appointment' });
            }
        } catch (err) {
            console.error(err);
            setRequestMsg({ type: 'error', text: 'Failed to connect to server' });
        }
    };

    if (loading) return <div className="p-10 text-center text-slate-500">Loading your profile...</div>;

    return (
        <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center space-y-8 max-w-2xl mx-auto">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white p-12 rounded-3xl shadow-xl border border-slate-100 w-full"
            >
                <div className="w-24 h-24 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-6 text-teal-600">
                    <Stethoscope size={48} />
                </div>

                <h1 className="text-3xl font-bold text-slate-800 mb-2">Hello, {user?.name}</h1>

                {!patientRecord ? (
                    <div className="bg-amber-50 text-amber-800 p-4 rounded-xl border border-amber-100 my-6">
                        <p className="font-semibold">Account Setup Pending</p>
                        <p className="text-sm mt-1">Your patient profile is being created. Please contact the hospital administration if this persists.</p>
                    </div>
                ) : (
                    <>
                        <p className="text-slate-500 mb-8 max-w-md mx-auto">
                            Welcome to your patient portal. You can connect directly with your assigned doctor for your scheduled visits.
                        </p>

                        <button
                            onClick={handleConnect}
                            disabled={!patientRecord?.primaryDoctor}
                            className={`w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all ${patientRecord?.primaryDoctor
                                ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-teal-200 hover:shadow-xl hover:scale-105'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                                }`}
                        >
                            <Video size={24} />
                            {patientRecord?.primaryDoctor ? 'Visit My Doctor' : 'No Doctor Assigned'}
                        </button>
                    </>
                )}

                <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-2 gap-4 text-left">
                    <div className="p-4 bg-slate-50 rounded-xl">
                        <h3 className="font-bold text-slate-700 mb-1">My Status</h3>
                        <p className={`font-medium text-sm flex items-center gap-1 ${patientRecord?.status === 'Critical' ? 'text-red-500' : 'text-green-600'}`}>
                            <span className={`w-2 h-2 rounded-full ${patientRecord?.status === 'Critical' ? 'bg-red-500' : 'bg-green-500'}`}></span>
                            {patientRecord?.status || 'Stable'}
                        </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl">
                        <h3 className="font-bold text-slate-700 mb-1">Primary Doctor</h3>
                        <p className="text-slate-500 text-sm">Dr. {patientRecord?.primaryDoctor?.name || 'Assigned'}</p>
                    </div>
                </div>

                {/* Appointment Section */}
                <div className="bg-slate-50 rounded-2xl p-6 mt-8 border border-slate-100 text-left">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <Calendar className="text-teal-600" size={24} />
                            My Appointments
                        </h2>
                        <button
                            onClick={() => setShowRequestForm(true)}
                            disabled={!patientRecord?.primaryDoctor}
                            className="bg-white text-teal-600 border border-teal-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-teal-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            + Request New
                        </button>
                    </div>

                    {activeVisit && (
                        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white shadow-lg mb-6 flex justify-between items-center animate-pulse">
                            <div>
                                <h3 className="font-bold text-lg mb-1">Your Doctor is Waiting</h3>
                                <p className="text-blue-100 text-sm">Virtual Visit in progress</p>
                            </div>
                            <button
                                onClick={() => setShowJoinModal(true)}
                                className="bg-white text-blue-600 px-6 py-3 rounded-xl font-bold shadow-md hover:scale-105 transition-transform flex items-center gap-2"
                            >
                                <Video size={20} />
                                Join Now
                            </button>
                        </div>
                    )}

                    <div className="space-y-3">
                        {appointments.length === 0 ? (
                            <p className="text-center text-slate-400 py-4">No appointments scheduled.</p>
                        ) : (
                            appointments.map(appt => (
                                <div key={appt._id} className="bg-white p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                                    <div className="flex items-center gap-4">
                                        <div className="bg-slate-100 p-3 rounded-lg text-slate-500">
                                            <Calendar size={20} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-700">{new Date(appt.date).toLocaleDateString()}</p>
                                            <p className="text-sm text-slate-400 flex items-center gap-1">
                                                <Clock size={12} /> {appt.time} - {appt.purpose}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize 
                                        ${appt.status === 'Predicted' || appt.status === 'Approved' ? 'bg-green-100 text-green-600' :
                                            appt.status === 'In Progress' ? 'bg-blue-100 text-blue-600' :
                                                appt.status === 'Cancelled' ? 'bg-red-100 text-red-600' :
                                                    'bg-amber-100 text-amber-600'}`}>
                                        {appt.status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Request Modal */}
                <AnimatePresence>
                    {showRequestForm && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                                className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl"
                            >
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-xl font-bold">Request Appointment</h3>
                                    <button onClick={() => setShowRequestForm(false)} className="p-2 hover:bg-slate-100 rounded-full"><X size={20} /></button>
                                </div>

                                {requestMsg.text && (
                                    <div className={`p-3 rounded-lg mb-4 text-sm ${requestMsg.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                        {requestMsg.text}
                                    </div>
                                )}

                                <form onSubmit={handleRequestAppointment} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                                        <input type="date" name="date" required className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
                                        <input type="time" name="time" required className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                                        <textarea name="reason" rows="3" required placeholder="Description of symptoms..." className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                                    </div>
                                    <button type="submit" className="w-full bg-teal-600 text-white py-3 rounded-xl font-bold hover:bg-teal-700 transition-colors">
                                        Send Request
                                    </button>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Join Confirmation Modal */}
                <AnimatePresence>
                    {showJoinModal && (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                                className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl text-center"
                            >
                                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Video size={32} />
                                </div>
                                <h3 className="text-xl font-bold mb-2">Join Video Visit?</h3>
                                <p className="text-slate-500 mb-6">You are about to join a live video consultation with your doctor.</p>

                                <div className="flex gap-3">
                                    <button onClick={() => setShowJoinModal(false)} className="flex-1 py-3 rounded-xl font-bold border border-slate-200 hover:bg-slate-50">Cancel</button>
                                    <button onClick={handleJoinVisit} className="flex-1 py-3 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700">Join Now</button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div >
        </div >
    );
};

export default PatientDashboard;
