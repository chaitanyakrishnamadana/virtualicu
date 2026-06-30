import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
    LayoutDashboard,
    Users,
    Calendar,
    Settings,
    LogOut,
    Menu,
    X,
    HeartPulse,
    Bell,
    ShieldCheck,
    Stethoscope,
    Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationCenter from './NotificationCenter';

const Navbar = () => {
    const { user, logout } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    useEffect(() => {
        if (!socket) return;
        
        // Removed custom notification state since NotificationCenter handles it

    }, [socket]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const NavItem = ({ to, icon: Icon, children }) => (
        <NavLink
            to={to}
            className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 font-bold text-sm ${isActive
                    ? 'bg-blue-50 text-[#2563eb] shadow-sm'
                    : 'text-slate-500 hover:text-[#2563eb] hover:bg-slate-50'
                }`
            }
            onClick={() => setIsMobileMenuOpen(false)}
        >
            <Icon size={18} />
            <span>{children}</span>
        </NavLink>
    );

    // Completely hide the generic Navbar on the custom Admin Portal dashboard
    if (location.pathname.startsWith('/admin')) {
        return null;
    }

    return (
        <>
            <nav className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">

                        {/* Logo */}
                        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
                            <div className="bg-[#2563eb] p-2 rounded-xl text-white shadow-md">
                                <HeartPulse size={20} />
                            </div>
                            <span className="text-xl font-black italic tracking-tighter text-slate-800 hidden sm:block">
                                Virtual <span className="text-[#2563eb]">ICU</span>
                            </span>
                        </div>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center gap-1">
                            {user?.role === 'Admin' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Overview</NavItem>
                                    <NavItem to="/doctors" icon={Stethoscope}>Doctors</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/audit-logs" icon={ShieldCheck}>Audit Logs</NavItem>
                                </>
                            ) : user?.role === 'Doctor' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                    <NavItem to="/alerts" icon={Activity}>Alerts</NavItem>
                                </>
                            ) : (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/appointments" icon={Calendar}>My Visits</NavItem>
                                    <NavItem to="/medical-history" icon={Activity}>Health History</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                        </div>

                        {/* Right Actions */}
                        <div className="flex items-center gap-3">
                            {/* Notification Bell handled by Component */}
                            <NotificationCenter />

                            {/* User Profile */}
                            <div className="hidden md:flex items-center gap-3 pl-3 border-l border-slate-200">
                                {(user?.role === 'Admin' || user?.role === 'Doctor') && (
                                    <Link to="/icu-command" className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-emerald-400 rounded-xl hover:bg-black font-bold text-[10px] uppercase tracking-widest transition-all border border-slate-700 shadow-md">
                                        <Activity size={16} /> Live ICU
                                    </Link>
                                )}
                                <div className="text-right">
                                    <p className="text-sm font-bold text-slate-800 leading-tight">{user?.name || 'User'}</p>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{user?.role || 'Guest'}</p>
                                </div>
                                <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center text-[#2563eb] font-bold border border-slate-200 shadow-sm">
                                    {user?.name?.[0]?.toUpperCase() || 'U'}
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all ml-1"
                                    title="Logout"
                                >
                                    <LogOut size={20} />
                                </button>
                            </div>

                            {/* Mobile Menu Button */}
                            <button
                                className="md:hidden p-2 text-slate-600"
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            >
                                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                            </button>
                        </div>
                    </div>
                </div>
            </nav>


            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="md:hidden bg-white border-b border-slate-200 shadow-lg overflow-hidden fixed top-16 inset-x-0 z-40"
                    >
                        <div className="px-4 py-4 space-y-2">
                            {/* Same role-based links for mobile */}
                            {user?.role === 'Admin' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Overview</NavItem>
                                    <NavItem to="/doctors" icon={Stethoscope}>Doctors</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/audit-logs" icon={ShieldCheck}>Audit Logs</NavItem>
                                </>
                            ) : user?.role === 'Doctor' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                    <NavItem to="/alerts" icon={Activity}>Alerts</NavItem>
                                </>
                            ) : (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/appointments" icon={Calendar}>My Visits</NavItem>
                                    <NavItem to="/medical-history" icon={Activity}>Health History</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                            
                            <div className="border-t border-slate-100 mt-4 pt-4">
                                <div className="flex items-center gap-3 px-4 mb-4">
                                    <div className="h-10 w-10 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center text-[#2563eb] font-bold">
                                        {user?.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-800">{user?.name}</p>
                                        <p className="text-xs font-semibold text-slate-500">{user?.email}</p>
                                    </div>
                                </div>
                                {(user?.role === 'Admin' || user?.role === 'Doctor') && (
                                    <Link to="/icu-command" className="flex items-center gap-3 px-4 py-3 bg-slate-900 text-emerald-400 rounded-xl hover:bg-black font-bold text-[11px] uppercase tracking-widest transition-all shadow-md" onClick={() => setIsMobileMenuOpen(false)}>
                                        <Activity size={18} /> ICU Command
                                    </Link>
                                )}
                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-2 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl font-bold transition-colors"
                                >
                                    <LogOut size={18} />
                                    Disconnect
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default Navbar;
