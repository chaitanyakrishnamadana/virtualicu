import React, { useState, useEffect } from 'react';
import { BrainCircuit, Activity, HeartPulse, Wind, ShieldAlert, Loader } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const RiskBar = ({ label, percentage, icon: Icon }) => {
    let colorClass = 'bg-emerald-500';
    let wrapperClass = 'bg-emerald-50 text-emerald-600 border-emerald-100';
    
    if (percentage >= 80) { colorClass = 'bg-red-500'; wrapperClass = 'bg-red-50 text-red-600 border-red-100'; }
    else if (percentage >= 60) { colorClass = 'bg-orange-500'; wrapperClass = 'bg-orange-50 text-orange-600 border-orange-100'; }
    else if (percentage >= 30) { colorClass = 'bg-yellow-500'; wrapperClass = 'bg-yellow-50 text-yellow-600 border-yellow-100'; }

    return (
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg border ${wrapperClass}`}><Icon size={14} /></div>
                    <span className="text-xs font-bold text-slate-700">{label}</span>
                </div>
                <span className={`text-sm font-black ${wrapperClass.split(' ')[1]}`}>{percentage}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className={`h-full rounded-full ${colorClass}`}
                />
            </div>
        </div>
    );
};

const AIInsightsPanel = ({ patientId, patientName }) => {
    const [riskData, setRiskData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!patientId) return;
        
        const fetchRisk = async () => {
            setLoading(true);
            try {
                const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;
                const res = await fetch(`${API_URL}/api/ai/patient-risk/${patientId}`, {
                    headers: getAuthHeaders()
                });
                
                if (res.ok) {
                    const data = await res.json();
                    setRiskData(data);
                }
            } catch (err) {
                console.error("Failed to fetch AI Insights:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchRisk();
        const interval = setInterval(fetchRisk, 15000); // 15s refresh
        return () => clearInterval(interval);
    }, [patientId]);

    if (!patientId) {
        return (
            <div className="bg-slate-50 rounded-[40px] p-8 border border-slate-200 flex flex-col h-full shadow-sm items-center justify-center text-slate-400">
                <BrainCircuit size={48} className="mb-4 opacity-50" />
                <p className="text-xs font-bold uppercase tracking-widest text-center">No AI Insights Available<br/>for selected patient</p>
            </div>
        );
    }

    if (loading && !riskData) {
        return (
            <div className="bg-slate-50 rounded-[40px] p-8 border border-slate-200 flex flex-col h-full shadow-sm items-center justify-center text-[#2563eb]">
                <Loader size={32} className="animate-spin mb-4" />
                <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Computing Matrix...</p>
            </div>
        );
    }

    const level = riskData?.riskLevel || 'LOW';
    let badgeClass = 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (level === 'CRITICAL') badgeClass = 'bg-red-50 text-red-600 border-red-200';
    if (level === 'HIGH') badgeClass = 'bg-orange-50 text-orange-600 border-orange-200';
    if (level === 'MODERATE') badgeClass = 'bg-yellow-50 text-yellow-600 border-yellow-200';

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col h-full relative overflow-hidden"
        >
            <div className="flex items-center justify-between mb-6 z-10">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 text-[#2563eb] rounded-xl border border-blue-100">
                        <BrainCircuit size={20} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 tracking-tight leading-none">AI Diagnostics</h3>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">{patientName || 'Patient'}</p>
                    </div>
                </div>
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm ${badgeClass}`}>
                    {level} RISK
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-1 custom-scrollbar z-10 space-y-4">
                <RiskBar label="Heart Attack Risk" percentage={riskData?.heartAttackRisk || 0} icon={HeartPulse} />
                <RiskBar label="Respiratory Risk" percentage={riskData?.respiratoryFailureRisk || 0} icon={Wind} />
                <RiskBar label="Sepsis Risk" percentage={riskData?.sepsisRisk || 0} icon={ShieldAlert} />
                
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 mt-4">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1"><Activity size={12}/> AI Confidence</span>
                        <span className="text-xs font-black text-slate-700">{(riskData?.confidence || 0) * 100}%</span>
                    </div>
                </div>
            </div>
            
            {/* Background glowing blur based on risk level */}
            <div className={`absolute -top-32 -right-32 w-64 h-64 rounded-full blur-[80px] opacity-20 pointer-events-none 
                ${level === 'CRITICAL' ? 'bg-red-500' : level === 'HIGH' ? 'bg-orange-500' : level === 'MODERATE' ? 'bg-yellow-500' : 'bg-emerald-500'}`} 
            />
        </motion.div>
    );
};

export default AIInsightsPanel;
