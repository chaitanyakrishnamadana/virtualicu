import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Users, Calendar, Clock, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import VitalsMonitor from './VitalsMonitor';
import AdminDashboard from './AdminDashboard';
import PatientDashboard from './PatientDashboard';
import { getAuthHeaders } from '../utils/authToken';

const StatCard = ({ icon: Icon, title, value, trend, color, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.5 }}
        className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
    >
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-opacity-100`}>
                <Icon size={24} className={color.replace('bg-', 'text-')} />
            </div>
            {trend && (
                <span className="flex items-center text-green-500 text-sm font-medium bg-green-50 px-2 py-1 rounded-lg">
                    +{trend}% <ArrowUpRight size={14} className="ml-1" />
                </span>
            )}
        </div>
        <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
    </motion.div>
);

const HomePage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [schedule, setSchedule] = useState(null);
    const [isOnShift, setIsOnShift] = useState(false);
    const [appointments, setAppointments] = useState([]);
    const [showPatientForm, setShowPatientForm] = useState(false);
    const [newPatient, setNewPatient] = useState({ name: '', email: '', password: 'patient123' });
    const [msg, setMsg] = useState('');

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';

    useEffect(() => {

        if (user?.role === 'Doctor') {
            const fetchSchedule = async () => {
                try {
                    const API_URL = `https://${window.location.hostname}:5002`;
                    const res = await fetch(`${API_URL}/api/schedule/my`, {
                        headers: getAuthHeaders()
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setSchedule(data);
                        checkShiftStatus(data);
                    }
                } catch (err) {
                    console.error("Failed to load schedule", err);
                }
            };

            const fetchAppointments = async () => {
                try {
                    const API_URL = `https://${window.location.hostname}:5002`;
                    const res = await fetch(`${API_URL}/api/appointments`, {
                        headers: getAuthHeaders()
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setAppointments(data);
                    }
                } catch (err) { console.error(err); }
            };

            fetchSchedule();
            fetchAppointments();
        }
    }, [user]);

    const handleUpdateStatus = async (id, status) => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            await fetch(`${API_URL}/api/appointments/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({ status })
            });
            // Refresh local state
            setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
        } catch (e) {
            console.error(e);
        }
    };

    const handleStartVisit = async (apt) => {
        await handleUpdateStatus(apt._id, 'In Progress');
        navigate(`/patients/${apt.patient._id}`);
    };

    const checkShiftStatus = (sch) => {
        if (!sch || !sch.isAvailable) {
            setIsOnShift(false);
            return;
        }
        // Simple check: is today a working day? (Improving this needs full time check)
        const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
        const today = days[new Date().getDay()];

        if (sch.days.includes(today)) {
            // Optional: Check time range too
            setIsOnShift(true);
        } else {
            setIsOnShift(false);
        }
    };

    const handleRegisterPatient = async (e) => {
        e.preventDefault();
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/auth/patients`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify(newPatient)
            });
            if (res.ok) {
                setMsg('Patient Registered Successfully!');
                setShowPatientForm(false);
                setNewPatient({ name: '', email: '', password: 'patient123' });
                setTimeout(() => setMsg(''), 3000);
            } else {
                setMsg('Failed to register patient');
            }
        } catch (e) {
            console.error(e);
            setMsg('Network Error');
        }
    };

    // --- ROLE-BASED RENDERING ---

    if (user?.role === 'Admin') {
        return <AdminDashboard />;
    }

    if (user?.role === 'Patient') {
        return <PatientDashboard />;
    }

    // Default: DOCTOR DASHBOARD (The existing layout)
    return (
        <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">{greeting}, Dr. {user?.name || "User"}</h1>
                    <div className="flex items-center gap-2 mt-1">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${isOnShift
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                            {isOnShift ? '🟢 ON DUTY' : '⚪ OFF DUTY'}
                        </span>
                        <p className="text-slate-500">Here's what's happening in your ICU ward today.</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => navigate('/settings')}
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors font-medium text-sm">
                        Manage Schedule
                    </button>
                    <button
                        onClick={() => setShowPatientForm(true)}
                        className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium text-sm shadow-sm hover:shadow-md flex items-center gap-2">
                        <Users size={16} /> Add Patient
                    </button>
                </div>
            </motion.div>

            {/* Add Patient Modal */}
            {showPatientForm && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
                        <h2 className="text-xl font-bold text-slate-800 mb-4">Register New Patient</h2>
                        <form onSubmit={handleRegisterPatient} className="space-y-4">
                            <input
                                type="text" placeholder="Patient Name" required
                                className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
                                value={newPatient.name} onChange={e => setNewPatient({ ...newPatient, name: e.target.value })}
                            />
                            <input
                                type="email" placeholder="Patient Email" required
                                className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
                                value={newPatient.email} onChange={e => setNewPatient({ ...newPatient, email: e.target.value })}
                            />
                            <div className="text-xs text-slate-500">Default Password: <b>patient123</b></div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowPatientForm(false)} className="flex-1 py-2 border border-slate-200 rounded-xl hover:bg-slate-50">Cancel</button>
                                <button type="submit" className="flex-1 py-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 font-bold">Register</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    icon={Users}
                    title="Total Patients"
                    value="12"
                    trend="8"
                    color="bg-blue-500"
                    delay={0.1}
                />
                <StatCard
                    icon={Activity}
                    title="Critical Status"
                    value="3"
                    color="bg-red-500"
                    delay={0.2}
                />
                <StatCard
                    icon={Calendar}
                    title="Your Shift"
                    value={schedule ? `${schedule.shiftStart} - ${schedule.shiftEnd}` : '--:--'}
                    color="bg-purple-500"
                    delay={0.3}
                />
                <StatCard
                    icon={Clock}
                    title="Avg. Visit Duration"
                    value="14 min"
                    trend="12"
                    color="bg-teal-500"
                    delay={0.4}
                />
            </div>

            {/* Content Placeholder */}
            <div className="grid lg:grid-cols-3 gap-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="lg:col-span-2 space-y-6"
                >
                    {/* Live Vitals */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-4">
                        <h3 className="font-semibold text-slate-700">Live Patient Monitoring (Demo)</h3>
                        <VitalsMonitor />
                    </div>

                    {/* Appointment Requests Section */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h3 className="font-semibold text-slate-700 mb-4">Patient Appointments</h3>
                        {appointments.length === 0 ? (
                            <p className="text-slate-400 text-sm">No appointments found.</p>
                        ) : (
                            <div className="space-y-3">
                                {appointments.map(apt => (
                                    <div key={apt._id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-teal-100 p-2 rounded-full text-teal-600 font-bold">
                                                {apt.patient?.name?.[0]}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800 text-sm">{apt.patient?.name}</p>
                                                <p className="text-xs text-slate-500">{apt.title} • {apt.date} @ {apt.time}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {apt.status === 'Requested' && (
                                                <>
                                                    <button
                                                        onClick={() => handleUpdateStatus(apt._id, 'Approved')}
                                                        className="px-3 py-1 bg-green-500 text-white text-xs rounded-lg hover:bg-green-600 transition"
                                                    >
                                                        Accept
                                                    </button>
                                                    <button
                                                        onClick={() => handleUpdateStatus(apt._id, 'Cancelled')}
                                                        className="px-3 py-1 bg-red-100 text-red-600 text-xs rounded-lg hover:bg-red-200 transition"
                                                    >
                                                        Decline
                                                    </button>
                                                </>
                                            )}
                                            {(apt.status === 'Approved' || apt.status === 'In Progress') && (
                                                <button
                                                    className={`px-3 py-1 ${apt.status === 'In Progress' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-teal-600 hover:bg-teal-700'} text-white text-xs rounded-lg transition flex items-center gap-1`}
                                                    onClick={() => handleStartVisit(apt)}
                                                >
                                                    {apt.status === 'In Progress' ? 'Resume Visit' : 'Start Visit'}
                                                </button>
                                            )}
                                            {apt.status === 'Cancelled' && <span className="text-xs text-red-400 font-medium">Cancelled</span>}
                                            {apt.status === 'Completed' && <span className="text-xs text-blue-400 font-medium">Completed</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-96 flex items-center justify-center text-slate-400 bg-slate-50/50"
                >
                    Upcoming Tasks / Notifications
                </motion.div>
            </div>
        </div>
    );
};

export default HomePage;