import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, HeartPulse, Activity, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { login, register } = useAuth();
    const navigate = useNavigate();


    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        let result;
        if (isLogin) {
            result = await login({ email: formData.email, password: formData.password });
        } else {
            result = await register({ name: formData.name, email: formData.email, password: formData.password });
        }

        if (result.success) {
            navigate('/');
        } else {
            setError(result.message || "Authentication failed");
        }
    };

    const toggleMode = () => setIsLogin(!isLogin);

    const variants = {
        enter: (direction) => ({
            x: direction > 0 ? 1000 : -1000,
            opacity: 0,
        }),
        center: {
            zIndex: 1,
            x: 0,
            opacity: 1,
        },
        exit: (direction) => ({
            zIndex: 0,
            x: direction < 0 ? 1000 : -1000,
            opacity: 0,
        }),
    };

    return (
        <div className="bg-[#f6f8fb] min-h-screen flex items-center justify-center relative overflow-hidden font-sans p-4">
            {/* Background Decorative Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[800px] h-[800px] bg-[#2563eb]/5 rounded-full blur-[150px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[800px] h-[800px] bg-[#3be8ff]/10 rounded-full blur-[150px] pointer-events-none" />

            <div className="bg-white w-full max-w-5xl h-auto md:h-[650px] flex flex-col md:flex-row overflow-hidden relative z-10 rounded-[2.5rem] shadow-[0_20px_70px_rgba(0,0,0,0.08)] border border-slate-100">

                {/* Left Side - Form Area */}
                <div className="w-full md:w-1/2 p-8 md:p-16 flex flex-col justify-center bg-white">
                    <div className="mb-10 text-center md:text-left">
                        <div className="flex justify-center md:justify-start mb-6">
                            <div className="bg-[#2563eb] p-3.5 rounded-2xl text-white shadow-lg shadow-blue-200">
                                <HeartPulse size={32} />
                            </div>
                        </div>
                        <h1 className="text-3xl font-bold text-slate-800 tracking-tight mb-2">
                            Virtual <span className="text-[#2563eb]">ICU</span> PORTAL
                        </h1>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{isLogin ? "System Authorization Required" : "Provision New Identity"}</p>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                        <motion.form
                            key={isLogin ? "login" : "signup"}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                            className="space-y-5"
                            onSubmit={handleSubmit}
                        >
                            {error && <div className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center bg-red-50 border border-red-100 p-3 rounded-xl">{error}</div>}
                            {!isLogin && (
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-[#2563eb] transition-colors" size={20} />
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Full Name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        className="w-full pl-12 pr-4 py-4 border border-slate-100 rounded-2xl focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50 transition-all bg-slate-50 text-slate-700 font-medium text-sm"
                                    />
                                </div>
                            )}

                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-[#2563eb] transition-colors" size={20} />
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Medical ID / Email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full pl-12 pr-4 py-4 border border-slate-100 rounded-2xl focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50 transition-all bg-slate-50 text-slate-700 font-medium text-sm"
                                />
                            </div>

                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-[#2563eb] transition-colors" size={20} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Secure Passkey"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="w-full pl-12 pr-12 py-4 border border-slate-100 rounded-2xl focus:outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50 transition-all bg-slate-50 text-slate-700 font-medium text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-[#2563eb] focus:outline-none transition-colors"
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>

                            <div className="flex items-center justify-between mt-2">
                                <span />
                                {isLogin && (
                                    <button type="button" className="text-[10px] font-bold uppercase tracking-widest text-[#2563eb] hover:text-blue-700 transition-colors">Forgot Passkey?</button>
                                )}
                            </div>

                            <button className="mt-4 w-full bg-[#2563eb] hover:bg-blue-700 active:scale-[0.98] text-white font-bold uppercase tracking-widest text-xs py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 group">
                                {isLogin ? "Initialize Session" : "Request Authorization"}
                                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                            </button>
                        </motion.form>
                    </AnimatePresence>

                    <div className="mt-10 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">
                        <p>
                            {isLogin ? "Unregistered ID? " : "Already have access? "}
                            <button
                                onClick={toggleMode}
                                className="text-[#2563eb] hover:underline transition-colors focus:outline-none ml-1 font-bold"
                            >
                                {isLogin ? "Deploy New Node" : "Authenticate"}
                            </button>
                        </p>
                    </div>
                </div>

                {/* Right Side - Decorative/Info Area */}
                <div className="hidden md:flex w-1/2 bg-gradient-to-br from-[#2563eb] to-[#3be8ff] p-16 text-white flex-col justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-white/5 backdrop-blur-[2px]"></div>

                    {/* Animated Background Shapes */}
                    <div className="absolute top-[-20%] right-[-20%] w-[500px] h-[500px] bg-white/10 rounded-full blur-[100px] animate-pulse"></div>
                    <div className="absolute bottom-[-20%] left-[-20%] w-[500px] h-[500px] bg-white/5 rounded-full blur-[100px] animate-pulse delay-1000"></div>

                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="mb-12 relative">
                            {/* Central Pulsing Hub */}
                            <div className="w-40 h-40 bg-white/10 backdrop-blur-xl rounded-[2.5rem] flex items-center justify-center border border-white/20 shadow-2xl relative z-10">
                                <motion.div
                                    animate={{ scale: [1, 1.05, 1], rotate: [0, 5, -5, 0] }}
                                    transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                                    className="bg-white p-6 rounded-3xl shadow-xl"
                                >
                                    <Activity size={56} className="text-[#2563eb]" />
                                </motion.div>
                            </div>

                            {/* Orbiting Elements */}
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 -m-16 border border-white/20 rounded-full w-72 h-72 opacity-50"
                            >
                                <div className="absolute top-0 left-1/2 -m-4 bg-white/20 p-2.5 rounded-full backdrop-blur-md border border-white/30">
                                    <HeartPulse size={24} className="text-white" />
                                </div>
                            </motion.div>

                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 -m-32 border border-white/10 rounded-full w-[10rem] h-[10rem] opacity-30"
                            />
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={isLogin ? "login-text" : "signup-text"}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.5 }}
                            >
                                <h2 className="text-4xl font-bold tracking-tight mb-6 text-white drop-shadow-md">
                                    {isLogin ? "Global Clinical Intelligence" : "Secure Command Link"}
                                </h2>
                                <p className="text-blue-50 text-base font-medium max-w-sm mx-auto leading-relaxed opacity-90">
                                    {isLogin
                                        ? "Access real-time patient telemetry and AI-driven clinical predictions across the entire hospital network."
                                        : "Join the elite network of healthcare providers using next-generation ICU monitoring technology."}
                                </p>
                                
                                <div className="mt-12 flex items-center justify-center gap-8">
                                    <div className="text-center">
                                        <p className="text-2xl font-bold text-white tracking-tight">99.9%</p>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100 opacity-70">Uptime</p>
                                    </div>
                                    <div className="w-px h-8 bg-white/20" />
                                    <div className="text-center">
                                        <p className="text-2xl font-bold text-white tracking-tight">256-bit</p>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100 opacity-70">Encryption</p>
                                    </div>
                                    <div className="w-px h-8 bg-white/20" />
                                    <div className="text-center">
                                        <p className="text-2xl font-bold text-white tracking-tight">AI</p>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100 opacity-70">Powered</p>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
