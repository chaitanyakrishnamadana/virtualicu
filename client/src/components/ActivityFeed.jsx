import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Clock, ShieldAlert, BrainCircuit, HeartPulse } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

const ActivityFeed = ({ externalActivities = [] }) => {
    const socket = useSocket();
    const [liveLogs, setLiveLogs] = useState([]);

    useEffect(() => {
        if (!socket) return;
        
        const handleVitalAlert = (data) => {
            setLiveLogs(prev => [{
                id: Date.now() + Math.random(),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                text: `${data.message} | ${data.patientName}`,
                icon: <HeartPulse size={16}/>,
                color: 'text-red-500', 
                bg: 'bg-red-500/10'
            }, ...prev].slice(0, 50));
        };

        const handleSos = (data) => {
            setLiveLogs(prev => [{
                id: Date.now() + Math.random(),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                text: `CRITICAL OVERRIDE: SOS Triggered for ${data.patientName}`,
                icon: <ShieldAlert size={16}/>,
                color: 'text-rose-600', 
                bg: 'bg-rose-500/20'
            }, ...prev].slice(0, 50));
        };

        const handleRisk = (data) => {
            if(data.riskLevel === 'CRITICAL' || data.riskLevel === 'HIGH' || data.riskLevel === 'Critical' || data.riskLevel === 'Elevated') {
                setLiveLogs(prev => [{
                    id: Date.now() + Math.random(),
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    text: `AI Risk Alert: ${data.patientName || data.patientId} is ${data.riskLevel}`,
                    icon: <BrainCircuit size={16}/>,
                    color: 'text-amber-500', 
                    bg: 'bg-amber-500/10'
                }, ...prev].slice(0, 50));
            }
        };

        socket.on('vital_alert', handleVitalAlert);
        socket.on('sos_emergency_triggered', handleSos);
        socket.on('risk_prediction', handleRisk);

        return () => {
             socket.off('vital_alert', handleVitalAlert);
             socket.off('sos_emergency_triggered', handleSos);
             socket.off('risk_prediction', handleRisk);
        };
    }, [socket]);

    const displayActivities = liveLogs.length > 0 ? liveLogs : [
        { id: 'init', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), type: 'system', text: 'System Initialized. Awaiting Telemetry...', icon: <Activity size={16}/>, color: 'text-emerald-500', bg: 'bg-emerald-500/10' }
    ];

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col h-full relative"
        >
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl border border-purple-100">
                        <Activity size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 tracking-tight">Activity Feed</h3>
                </div>
                <div className="px-3 py-1 bg-slate-50 rounded-full border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Live Updates
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-3 custom-scrollbar relative">
                <div className="absolute left-[27px] top-4 bottom-4 w-px bg-slate-200" />
                
                <div className="space-y-6">
                    <AnimatePresence>
                        {displayActivities.map((act, index) => (
                            <motion.div 
                                key={act.id} 
                                initial={{ opacity: 0, x: -20, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: 'auto' }}
                                exit={{ opacity: 0, scale: 0.9, height: 0 }}
                                transition={{ duration: 0.3 }}
                                className="flex gap-4 relative z-10"
                            >
                                <div className="w-14 items-center flex flex-col shrink-0">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border border-white shadow-sm ${act.bg} ${act.color}`}>
                                        {act.icon}
                                    </div>
                                </div>
                                <div className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-colors">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{act.time}</div>
                                    <p className="text-sm font-semibold text-slate-700">{act.text}</p>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>
            {/* Ambient light */}
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-purple-500/5 blur-3xl rounded-full pointer-events-none" />
        </motion.div>
    );
};

export default ActivityFeed;
