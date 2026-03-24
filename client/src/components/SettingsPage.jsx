import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, Calendar, Clock, User, Bell, Moon, Shield } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const SettingsPage = () => {
    const { user } = useAuth();
    const [schedule, setSchedule] = useState({
        days: [],
        shiftStart: '09:00',
        shiftEnd: '17:00',
        isAvailable: true
    });
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [profilePic, setProfilePic] = useState(user?.profilePicture || '');

    const daysOfWeek = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const displayDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    useEffect(() => {
        fetchSchedule();
    }, []);

    const fetchSchedule = async () => {
        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/schedule/my`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (res.ok) {
                setSchedule(data);
            }
            setLoading(false);
        } catch (error) {
            console.error("Error fetching schedule", error);
            setLoading(false);
        }
    };

    const handleDayToggle = (day) => {
        setSchedule(prev => {
            const upperDay = day.toUpperCase();
            const newDays = prev.days.includes(upperDay)
                ? prev.days.filter(d => d !== upperDay)
                : [...prev.days, upperDay];
            return { ...prev, days: newDays };
        });
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setStatus({ type: 'loading', msg: 'Saving changes...' });

        try {
            const API_URL = `https://${window.location.hostname}:5002`;
            const token = JSON.parse(localStorage.getItem('virtual_icu_user')).token;

            // 1. Update Profile (Image)
            if (profilePic !== user.profilePicture) {
                await fetch(`${API_URL}/api/auth/profile`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                    body: JSON.stringify({ profilePicture: profilePic })
                });
                // Optimistically update user in local storage NOT NEEDED with cookies/Context logic
            }

            // 2. Update Schedule
            const res = await fetch(`${API_URL}/api/schedule/my`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify(schedule)
            });

            const data = await res.json();

            if (res.ok) {
                setSchedule(data); // Update state with validated data from server
                setStatus({ type: 'success', msg: 'Settings updated successfully!' });
                setTimeout(() => setStatus({ type: '', msg: '' }), 3000);
                setTimeout(() => window.location.reload(), 1000); // Reload to reflect user context changes
            } else {
                setStatus({ type: 'error', msg: data.message || 'Failed to save settings.' });
            }
        } catch (error) {
            console.error(error);
            setStatus({ type: 'error', msg: 'Network error occurred.' });
        }
    };

    if (loading) return <div className="p-10 text-center text-slate-500">Loading settings...</div>;

    return (
        <div className="p-6 md:p-12 max-w-5xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
                <User size={32} className="text-teal-600" /> Account & Settings
            </h1>

            <div className="grid md:grid-cols-3 gap-8">
                {/* Left Column: Profile & General Settings */}
                <div className="space-y-6 md:col-span-1">
                    {/* Profile Card */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-teal-500 to-blue-500" />

                        <div className="flex justify-between items-start mb-4">
                            <h2 className="text-lg font-semibold text-slate-800">Profile</h2>
                            <div className="w-16 h-16 rounded-full bg-slate-100 overflow-hidden border-2 border-white shadow-md">
                                {profilePic ? (
                                    <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                        <User size={32} />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Profile Picture URL</label>
                                <input
                                    type="text"
                                    value={profilePic}
                                    onChange={(e) => setProfilePic(e.target.value)}
                                    placeholder="https://example.com/image.jpg"
                                    className="w-full p-2 mt-1 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                                <p className="text-slate-700 font-medium">{user?.name}</p>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email</label>
                                <p className="text-slate-700 font-medium break-words">{user?.email}</p>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Role</label>
                                <span className="inline-block mt-1 px-2 py-1 bg-teal-50 text-teal-700 text-xs font-bold rounded-md border border-teal-100">
                                    {user?.role?.toUpperCase()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Preferences Mock (Doctors/Admin Only) */}
                    {user?.role !== 'Patient' && (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                                <Shield size={18} /> Preferences
                            </h2>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between opacity-60 cursor-not-allowed">
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Bell size={16} /> <span>Email Notifications</span>
                                    </div>
                                    <div className="w-10 h-5 bg-slate-200 rounded-full relative">
                                        <div className="w-5 h-5 bg-white rounded-full shadow-sm absolute left-0" />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between opacity-60 cursor-not-allowed">
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Moon size={16} /> <span>Dark Mode</span>
                                    </div>
                                    <div className="w-10 h-5 bg-slate-200 rounded-full relative">
                                        <div className="w-5 h-5 bg-white rounded-full shadow-sm absolute left-0" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column: Schedule Management (Doctors Only) */}
                {user?.role === 'Doctor' && (
                    <div className="md:col-span-2 space-y-6">
                        <form onSubmit={handleSave} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                    <Calendar className="text-teal-600" /> Weekly Schedule
                                </h2>
                                {status.msg && (
                                    <span className={`text-sm font-medium px-3 py-1 rounded-full ${status.type === 'success' ? 'bg-green-100 text-green-700' :
                                        status.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                                        }`}>
                                        {status.msg}
                                    </span>
                                )}
                            </div>

                            {/* Day Selector */}
                            <div className="mb-8">
                                <label className="block text-sm font-medium text-slate-600 mb-3">Working Days</label>
                                <div className="flex flex-wrap gap-2">
                                    {daysOfWeek.map((day, idx) => (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => handleDayToggle(displayDays[idx])}
                                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm border ${schedule.days.includes(day)
                                                ? 'bg-teal-600 text-white border-teal-600 shadow-teal-200'
                                                : 'bg-white text-slate-500 border-slate-200 hover:border-teal-300 hover:text-teal-600'
                                                }`}
                                        >
                                            {displayDays[idx]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Shift Times */}
                            <div className="grid md:grid-cols-2 gap-8 mb-8">
                                <div>
                                    <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                                        <Clock size={16} className="text-slate-400" /> Shift Start
                                    </label>
                                    <input
                                        type="time"
                                        value={schedule.shiftStart}
                                        onChange={(e) => setSchedule({ ...schedule, shiftStart: e.target.value })}
                                        className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                                        <Clock size={16} className="text-slate-400" /> Shift End
                                    </label>
                                    <input
                                        type="time"
                                        value={schedule.shiftEnd}
                                        onChange={(e) => setSchedule({ ...schedule, shiftEnd: e.target.value })}
                                        className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            {/* Visual Preview */}
                            <div className="mb-8 bg-slate-50 p-4 rounded-xl border border-slate-200">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Live Preview</h3>
                                <div className="space-y-2">
                                    {daysOfWeek.map((day, idx) => {
                                        const isActive = schedule.days.includes(day);
                                        return (
                                            <div key={day} className="flex items-center justify-between text-sm">
                                                <span className={`w-24 font-medium ${isActive ? 'text-slate-700' : 'text-slate-400'}`}>
                                                    {displayDays[idx]}
                                                </span>
                                                <div className="flex-1 flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500' : 'bg-red-300'}`} />
                                                    <span className={isActive ? 'text-green-700 font-medium' : 'text-slate-400 italic'}>
                                                        {isActive ? `${schedule.shiftStart} - ${schedule.shiftEnd}` : 'Off Duty'}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                                <div className="flex items-center gap-2">
                                    <div className={`w-3 h-3 rounded-full ${schedule.isAvailable ? 'bg-green-500' : 'bg-slate-300'}`} />
                                    <span className="text-sm text-slate-600">
                                        Status: <strong>{schedule.isAvailable ? 'Available' : 'Unavailable'}</strong>
                                    </span>
                                </div>
                                <button
                                    type="submit"
                                    disabled={status.type === 'loading'}
                                    className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-70 shadow-lg shadow-teal-200"
                                >
                                    <Save size={18} />
                                    {status.type === 'loading' ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SettingsPage;
