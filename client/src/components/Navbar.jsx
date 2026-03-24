import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    Users,
    Calendar,
    Settings,
    LogOut,
    Menu,
    X,
    HeartPulse
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const NavItem = ({ to, icon: Icon, children }) => (
        <NavLink
            to={to}
            className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 font-medium ${isActive
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`
            }
            onClick={() => setIsMobileMenuOpen(false)}
        >
            <Icon size={18} />
            <span>{children}</span>
        </NavLink>
    );

    return (
        <>
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">

                        {/* Logo */}
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-500 p-2 rounded-lg text-white">
                                <HeartPulse size={20} />
                            </div>
                            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                                Virtual ICU
                            </span>
                        </div>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center gap-2">
                            <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                            {user?.role !== 'Patient' && (
                                <>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                        </div>

                        {/* User Profile / Mobile Toggle */}
                        <div className="flex items-center gap-4">
                            <div className="hidden md:flex items-center gap-3 pl-4 border-l border-slate-200">
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-slate-700">{user?.name || 'Doctor'}</p>
                                    <p className="text-xs text-slate-500">{user?.role || 'Specialist'}</p>
                                </div>
                                <div className="h-9 w-9 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 font-semibold border border-teal-200">
                                    {user?.name?.[0]?.toUpperCase() || 'D'}
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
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
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="md:hidden bg-white border-b border-slate-100 shadow-md overflow-hidden relative z-40"
                    >
                        <div className="px-4 py-4 space-y-2">
                            <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                            {user?.role !== 'Patient' && (
                                <>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                            <div className="border-t border-slate-100 my-2 pt-2">
                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg font-medium"
                                >
                                    <LogOut size={18} />
                                    Logout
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
