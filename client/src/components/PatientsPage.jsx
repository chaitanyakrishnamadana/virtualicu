import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, User, Activity, AlertCircle, Video, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import VideoCall from './VideoCall';
import ErrorBoundary from './ErrorBoundary';
import { getAuthHeaders } from '../utils/authToken';

const PatientsPage = () => {
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCallPatient, setActiveCallPatient] = useState(null);
    const { user } = useAuth();
    const navigate = useNavigate(); // Add hook for redirection

    const handleStartVisit = async (patient) => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            await fetch(`${API_URL}/api/appointments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify({
                    patientId: patient.user?._id || patient.user,
                    title: 'Immediate Consultation',
                    status: 'In Progress'
                })
            });
            setActiveCallPatient(patient);
        } catch (err) {
            console.error(err);
            setActiveCallPatient(patient);
        }
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            // Updated to use local IP for network access
            const API_URL = `https://${window.location.hostname}:5002`;
            const response = await fetch(searchTerm
                ? `${API_URL}/api/patients?search=${searchTerm}`
                : `${API_URL}/api/patients`, {
                headers: getAuthHeaders()
            });

            if (response.status === 403 || response.status === 401) {
                // If unauthorized (e.g. Patient trying to view all users), redirect to dashboard
                console.warn("Unauthorized access to Patients list. Redirecting...");
                navigate('/');
                return;
            }

            const data = await response.json();

            if (Array.isArray(data)) {
                setPatients(data);
            } else {
                console.error("Expected array of patients but got:", data);
                setPatients([]);
            }
            setLoading(false);
        } catch (error) {
            console.error("Error fetching patients:", error);
            setLoading(false);
            setPatients([]);
        }
    };

    const filteredPatients = patients.filter(patient =>
        patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.bedNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusColor = (status) => {
        switch (status) {
            case 'Critical': return 'bg-red-100 text-red-600 border-red-200';
            case 'Recovering': return 'bg-blue-100 text-blue-600 border-blue-200';
            default: return 'bg-green-100 text-green-600 border-green-200';
        }
    };

    return (
        <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">Patients</h1>
                    <p className="text-slate-500">Manage admissions and view status.</p>
                </div>
                <Link
                    to="/patients/new"
                    className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition flex items-center gap-2"
                >
                    <Plus size={20} />
                    Admit Patient
                </Link>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                    type="text"
                    placeholder="Search by name or bed number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
            </div>

            {/* Patient Grid */}
            {loading ? (
                <div className="text-center py-12 text-slate-400">Loading patients...</div>
            ) : filteredPatients.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <User size={48} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-slate-500">No patients found. Admit a new patient to get started.</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPatients.map((patient) => (
                        <motion.div
                            key={patient._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer group"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
                                        {patient.name.charAt(0)}
                                    </div>
                                    <Link to={`/patients/${patient._id}`} className="hover:underline">
                                        <div>
                                            <h3 className="font-bold text-slate-800 group-hover:text-teal-600 transition-colors">{patient.name}</h3>
                                            <p className="text-xs text-slate-500">Bed: {patient.bedNumber}</p>
                                        </div>
                                    </Link>
                                </div>
                                <span className={`px-2 py-1 rounded-lg text-xs font-semibold border ${getStatusColor(patient.status)}`}>
                                    {patient.status}
                                </span>
                            </div>

                            <div className="space-y-2 text-sm text-slate-600">
                                <div className="flex items-center gap-2">
                                    <Activity size={16} className="text-slate-400" />
                                    <span>Diagnosis: <span className="font-medium text-slate-800">{patient.diagnosis}</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <User size={16} className="text-slate-400" />
                                    <span>Dr. {patient.primaryDoctor?.name || 'Assigned'}</span>
                                </div>
                            </div>


                            {patient.status === 'Critical' && (
                                <div className="mt-4 flex items-center gap-2 text-red-500 text-xs bg-red-50 p-2 rounded-lg">
                                    <AlertCircle size={14} />
                                    <span>Requires immediate attention</span>
                                </div>
                            )}

                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartVisit(patient);
                                }}
                                className="mt-4 w-full flex items-center justify-center gap-2 bg-slate-800 text-white py-2 rounded-lg hover:bg-slate-900 transition-colors"
                            >
                                <Video size={16} />
                                Start Virtual Visit
                            </button>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Video Call Modal */}
            {activeCallPatient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-slate-900 rounded-2xl w-full max-w-4xl relative overflow-hidden shadow-2xl border border-slate-700">
                        <div className="absolute top-4 right-4 z-10">
                            <button
                                onClick={() => setActiveCallPatient(null)}
                                className="p-2 bg-slate-700 hover:bg-slate-600 rounded-full text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="absolute top-4 left-4 z-10 text-white">
                            <h2 className="font-bold text-lg flex items-center gap-2">
                                <span className="bg-green-500 w-2 h-2 rounded-full animate-pulse"></span>
                                Visiting: {activeCallPatient.name}
                            </h2>
                        </div>
                        <ErrorBoundary>
                            <VideoCall
                                patientId={activeCallPatient._id}
                                onClose={() => setActiveCallPatient(null)}
                            />
                        </ErrorBoundary>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientsPage;
