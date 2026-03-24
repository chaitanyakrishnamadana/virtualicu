import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Shield, CheckCircle } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const AdminDashboard = () => {
    const { user } = useAuth();
    const [formData, setFormData] = useState({ name: '', email: '', password: '', specialization: '' });
    const [msg, setMsg] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    const handleCreateDoctor = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMsg({ type: '', text: '' });

        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/auth/doctors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify(formData)
            });

            const data = await res.json();

            if (res.ok) {
                setMsg({ type: 'success', text: `Doctor ${data.name} created successfully!` });
                setFormData({ name: '', email: '', password: '', specialization: '' });
            } else {
                setMsg({ type: 'error', text: data.message || 'Failed to create doctor' });
            }
        } catch (error) {
            setMsg({ type: 'error', text: 'Network Error' });
        }
        setLoading(false);
    };

    return (
        <div className="p-6 md:p-12 max-w-4xl mx-auto space-y-8">
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <Shield className="text-teal-400" /> Admin Portal
                    </h1>
                    <p className="text-slate-300 mt-2">Manage system access and medical staff.</p>
                </div>
                <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
                    <p className="text-xs text-slate-400 uppercase tracking-wider">Logged in as</p>
                    <p className="font-mono font-bold">{user?.email}</p>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Create Doctor Form */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                    <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <UserPlus className="text-teal-600" /> Register New Doctor
                    </h2>

                    {msg.text && (
                        <div className={`p-4 rounded-lg mb-6 flex items-center gap-2 ${msg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            {msg.type === 'success' && <CheckCircle size={18} />}
                            {msg.text}
                        </div>
                    )}

                    <form onSubmit={handleCreateDoctor} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Full Name</label>
                            <input
                                type="text"
                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Email Address</label>
                            <input
                                type="email"
                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Specialization</label>
                            <input
                                type="text"
                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                                placeholder="e.g. Cardiologist"
                                value={formData.specialization}
                                onChange={e => setFormData({ ...formData, specialization: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Initial Password</label>
                            <input
                                type="text"
                                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none bg-slate-50"
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-teal-600 text-white font-bold py-3 rounded-xl hover:bg-teal-700 transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Creating Account...' : 'Create Doctor Account'}
                        </button>
                    </form>
                </div>

                {/* Info Card */}
                <div className="space-y-6">
                    <div className="bg-teal-50 p-6 rounded-2xl border border-teal-100">
                        <h3 className="font-bold text-teal-800 mb-2">Access Control Rules</h3>
                        <ul className="space-y-2 text-sm text-teal-700">
                            <li>• Doctors cannot self-register; only you can create them.</li>
                            <li>• Patients can sign up publicly.</li>
                            <li>• You have full oversight of the medical staff directory.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
