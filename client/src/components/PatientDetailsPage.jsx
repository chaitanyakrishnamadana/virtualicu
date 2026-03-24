import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Activity, FileText, Clock, Plus, User, Video } from 'lucide-react';
import VitalsMonitor from './VitalsMonitor'; // Reuse for Live Vitals
import VideoCall from './VideoCall';
import { useAuth } from '../context/AuthContext';

const PatientDetailsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [patient, setPatient] = useState(null);
    const [records, setRecords] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);

    // Form State for new Record
    const [note, setNote] = useState('');
    const [recordType, setRecordType] = useState('Note');

    useEffect(() => {
        const fetchPatientData = async () => {
            try {
                const API_URL = `https://${window.location.hostname}:5002`;
                const patRes = await fetch(`${API_URL}/api/patients/${id}`);
                const patData = await patRes.json();
                setPatient(patData);

                const recRes = await fetch(`${API_URL}/api/records/${id}`);
                const recData = await recRes.json();
                setRecords(recData);

                setLoading(false);
            } catch (error) {
                console.error("Error fetching patient details", error);
            }
        };
        fetchPatientData();
    }, [id]);

    const handleAddRecord = async (e) => {
        e.preventDefault();
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/records`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patientId: id,
                    doctorId: user?.name || 'Doctor',
                    type: recordType,
                    description: note,
                    vitalsSnapshot: { heartRate: 80, bp: '120/80', spo2: 98 } // Mock snapshot
                })
            });
            if (res.ok) {
                const newRecord = await res.json();
                setRecords([newRecord, ...records]);
                setNote('');
                alert('Record added!');
            }
        } catch (error) {
            console.error("Error adding record", error);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-500">Loading patient data...</div>;
    if (!patient) return <div className="p-12 text-center text-red-500">Patient not found</div>;

    return (
        <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => navigate('/patients')}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                    <ArrowLeft size={24} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">{patient.name}</h1>
                    <p className="text-slate-500 flex items-center gap-2">
                        <User size={14} /> Bed: {patient.bedNumber} | Status: <span className="font-semibold">{patient.status}</span>
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 border-b border-slate-200">
                {['overview', 'history', 'notes', 'visit'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`pb-4 px-4 font-medium capitalize transition-colors ${activeTab === tab
                            ? 'text-teal-600 border-b-2 border-teal-600'
                            : 'text-slate-400 hover:text-slate-600'
                            }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
                {activeTab === 'overview' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                    >
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                                <Activity className="text-teal-500" /> Real-Time Vitals
                            </h3>
                            <VitalsMonitor />
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="font-semibold text-slate-700 mb-2">Diagnosis</h3>
                            <p className="text-slate-600">{patient.diagnosis}</p>
                        </div>
                    </motion.div>
                )}

                {activeTab === 'history' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="space-y-4"
                    >
                        {records.map((rec) => (
                            <div key={rec._id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex gap-4">
                                <div className={`p-3 rounded-full h-fit ${rec.type === 'Prescription' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                                    <FileText size={20} />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-slate-800">{rec.type}</h4>
                                    <p className="text-slate-600 text-sm mb-2">{rec.description}</p>
                                    <div className="text-xs text-slate-400 flex items-center gap-2">
                                        <User size={12} /> {rec.doctorId}
                                        <Clock size={12} /> {new Date(rec.date).toLocaleString()}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {records.length === 0 && <p className="text-slate-400 text-center py-8">No medical records found.</p>}
                    </motion.div>
                )}

                {activeTab === 'notes' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100"
                    >
                        <h3 className="font-semibold text-slate-700 mb-4">Add Clinical Note</h3>
                        <form onSubmit={handleAddRecord} className="space-y-4">
                            <select
                                value={recordType}
                                onChange={(e) => setRecordType(e.target.value)}
                                className="w-full p-3 border border-slate-200 rounded-lg"
                            >
                                <option value="Note">Clinical Note</option>
                                <option value="Prescription">Prescription</option>
                                <option value="LabReport">Lab Report</option>
                            </select>
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Enter details..."
                                className="w-full p-3 border border-slate-200 rounded-lg h-32"
                                required
                            />
                            <button
                                type="submit"
                                className="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition flex items-center gap-2"
                            >
                                <Plus size={18} /> Add Record
                            </button>
                        </form>
                    </motion.div>
                )}

                {activeTab === 'visit' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                    >
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                                <Video className="text-teal-500" /> Virtual Visit Room
                            </h3>
                            <p className="text-slate-500 mb-6">
                                Join the secure video room to consult with the patient. Ensure your camera and microphone are enabled.
                            </p>
                            <VideoCall patientId={id} />
                        </div>
                    </motion.div>
                )}
            </div>
        </div >
    );
};

export default PatientDetailsPage;
