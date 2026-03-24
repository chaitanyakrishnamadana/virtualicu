import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { Heart, Activity, Thermometer, Wind } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const SOCKET_URL = `https://${window.location.hostname}:5002`;
const socket = io(SOCKET_URL); // Ensure this matches backend port

const VitalCard = ({ icon: Icon, label, value, unit, color, status }) => (
    <div className={`bg-white p-4 rounded-xl shadow-sm border ${status === 'warning' ? 'border-amber-200 bg-amber-50/30' : status === 'critical' ? 'border-red-200 bg-red-50/30' : 'border-slate-100'} flex items-center justify-between transition-colors`}>
        <div>
            <div className="flex items-center gap-2">
                <p className="text-slate-500 text-sm font-medium">{label}</p>
                {status && (
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${status === 'critical' ? 'bg-red-500' : 'bg-amber-500'}`} />
                )}
            </div>
            <div className="flex items-baseline gap-1">
                <span className={`text-2xl font-bold ${color || 'text-slate-800'}`}>{value}</span>
                <span className="text-xs text-slate-400">{unit}</span>
            </div>
        </div>
        <div className={`p-3 rounded-full ${color ? color.replace('text-', 'bg-').replace('500', '50').replace('600', '50') : 'bg-slate-50'}`}>
            <Icon size={24} className={color} />
        </div>
    </div>
);

const VitalsMonitor = () => {
    const [vitals, setVitals] = useState(null);
    const [patients, setPatients] = useState([]);
    const [selectedPatientId, setSelectedPatientId] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            // Fetch patients for this doctor
            const res = await fetch(`${API_URL}/api/patients`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setPatients(data);
                if (data.length > 0) {
                    setSelectedPatientId(data[0]._id); // Select first by default
                }
            }
            setLoading(false);
        } catch (err) {
            console.error("Failed to load patients for monitor", err);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!selectedPatientId) {
            setVitals(null);
            return;
        }

        // Simulate random vitals generator
        const generateVitals = () => {
            setVitals({
                heartRate: Math.floor(Math.random() * (100 - 60) + 60),
                bp: {
                    systolic: Math.floor(Math.random() * (130 - 110) + 110),
                    diastolic: Math.floor(Math.random() * (85 - 70) + 70)
                },
                spo2: Math.floor(Math.random() * (100 - 95) + 95),
                temperature: (Math.random() * (99 - 97) + 97).toFixed(1)
            });
        };

        generateVitals(); // Initial call
        const interval = setInterval(generateVitals, 2000); // Update every 2s

        return () => clearInterval(interval);
    }, [selectedPatientId]);

    if (loading) return <div className="p-4 text-center text-slate-400">Loading patients...</div>;

    return (
        <div className="space-y-4">
            {/* Patient Selector */}
            <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <label className="text-sm font-semibold text-slate-600">Monitor Patient:</label>
                <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="flex-1 bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-teal-500 focus:border-teal-500 block p-2 outline-none"
                >
                    {patients.length === 0 ? <option>No patients assigned</option> : null}
                    {patients.map(p => (
                        <option key={p._id} value={p._id}>{p.name} (Bed: {p.bedNumber})</option>
                    ))}
                </select>
            </div>

            {/* Vitals Grid */}
            {!vitals ? (
                <div className="text-center py-8 text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    Select a patient to view live vitals
                </div>
            ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <VitalCard
                        icon={Heart}
                        label="Heart Rate"
                        value={vitals.heartRate}
                        unit="bpm"
                        color="text-red-500"
                        status={vitals.heartRate > 100 || vitals.heartRate < 60 ? 'critical' : vitals.heartRate > 90 ? 'warning' : 'normal'}
                    />
                    <VitalCard
                        icon={Activity}
                        label="Blood Pressure"
                        value={`${vitals.bp.systolic}/${vitals.bp.diastolic}`}
                        unit="mmHg"
                        color="text-blue-500"
                        status={vitals.bp.systolic > 140 ? 'critical' : vitals.bp.systolic > 120 ? 'warning' : 'normal'}
                    />
                    <VitalCard
                        icon={Wind}
                        label="SpO2"
                        value={vitals.spo2}
                        unit="%"
                        color="text-teal-500"
                        status={vitals.spo2 < 95 ? 'critical' : vitals.spo2 < 98 ? 'warning' : 'normal'}
                    />
                    <VitalCard
                        icon={Thermometer}
                        label="Temperature"
                        value={vitals.temperature}
                        unit="°F"
                        color="text-orange-500"
                        status={vitals.temperature > 100.4 ? 'critical' : vitals.temperature > 99 ? 'warning' : 'normal'}
                    />
                </div>
            )}
        </div>
    );
};

export default VitalsMonitor;
