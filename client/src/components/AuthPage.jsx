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
        <div className="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden font-sans">
            {/* Background Decorative Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-teal-100 rounded-full blur-3xl opacity-50 animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-50 animate-pulse delay-700" />

            <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl h-[600px] flex overflow-hidden relative z-10">

                {/* Left Side - Form Area */}
                <div className={`w-full md:w-1/2 p-12 flex flex-col justify-center transition-all duration-700 ease-in-out order-2 md:order-1`}>
                    <div className="mb-8 text-center">
                        <div className="flex justify-center mb-4">
                            <div className="bg-teal-500 p-3 rounded-xl text-white">
                                <HeartPulse size={32} />
                            </div>
                        </div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">Virtual ICU Visit</h1>
                        <p className="text-slate-500">{isLogin ? "Welcome back, Doctor." : "Join our medical network."}</p>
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
                            {error && <div className="text-red-500 text-sm text-center">{error}</div>}
                            {!isLogin && (
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Full Name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-slate-50 hover:bg-white"
                                    />
                                </div>
                            )}

                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Email Address"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-slate-50 hover:bg-white"
                                />
                            </div>

                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Password"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="w-full pl-10 pr-12 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-slate-50 hover:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-teal-600 focus:outline-none"
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                {/* <label className="flex items-center text-slate-600 cursor-pointer">
                                    <input type="checkbox" className="mr-2 rounded text-teal-500 focus:ring-teal-500" />
                                    Remember me
                                </label> */}
                                {isLogin && (
                                    <a href="#" className="text-teal-600 hover:text-teal-700 font-medium">Forgot Password?</a>
                                )}
                            </div>

                            <button className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-lg shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2">
                                {isLogin ? "Sign In" : "Create Account"}
                                <ArrowRight size={18} />
                            </button>
                        </motion.form>
                    </AnimatePresence>

                    <div className="mt-8 text-center text-slate-600">
                        <p>
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button
                                onClick={toggleMode}
                                className="text-teal-600 font-semibold hover:underline focus:outline-none"
                            >
                                {isLogin ? "Sign Up" : "Log In"}
                            </button>
                        </p>
                    </div>
                </div>

                {/* Right Side - Decorative/Info Area */}
                <div className="hidden md:flex w-1/2 bg-gradient-to-br from-slate-900 to-teal-900 p-12 text-white flex-col justify-center relative overflow-hidden order-1 md:order-2">
                    <div className="absolute inset-0 bg-[#065cfb] opacity-20 mix-blend-overlay"></div>

                    {/* Animated Background Shapes */}
                    <div className="absolute top-[-20%] right-[-20%] w-[500px] h-[500px] bg-teal-500/20 rounded-full blur-[100px] animate-pulse"></div>
                    <div className="absolute bottom-[-20%] left-[-20%] w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[100px] animate-pulse delay-1000"></div>

                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="mb-12 relative">
                            {/* Central Pulsing Hub */}
                            <div className="w-32 h-32 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 shadow-2xl relative z-10">
                                <motion.div
                                    animate={{ scale: [1, 1.1, 1] }}
                                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                                    className="bg-gradient-to-tr from-teal-400 to-blue-500 p-6 rounded-full shadow-lg"
                                >
                                    <Activity size={48} className="text-white" />
                                </motion.div>
                            </div>

                            {/* Orbiting Elements */}
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 -m-12 border border-white/10 rounded-full w-56 h-56"
                            >
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/20 p-2 rounded-full backdrop-blur-md">
                                    <HeartPulse size={20} className="text-teal-200" />
                                </div>
                            </motion.div>

                            <motion.div
                                animate={{ rotate: -360 }}
                                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                                className="absolute inset-0 -m-24 border border-white/5 rounded-full w-80 h-80"
                            >
                                <div className="absolute bottom-1/4 right-0 translate-x-1/2 bg-white/20 p-2 rounded-full backdrop-blur-md">
                                    <Mail size={20} className="text-blue-200" />
                                </div>
                            </motion.div>
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={isLogin ? "login-text" : "signup-text"}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.5 }}
                            >
                                <h2 className="text-3xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-teal-200 to-white">
                                    {isLogin ? "Next Gen Care" : "Join The Network"}
                                </h2>
                                <p className="text-slate-300 text-lg leading-relaxed max-w-sm mx-auto">
                                    {isLogin
                                        ? "Where advanced telemetry meets human compassion. Log in to access your dashboard."
                                        : "Empower your medical practice with real-time analytics and seamless virtual rounds."}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
