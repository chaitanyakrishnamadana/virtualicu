import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { Phone, X, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const IncomingCallListener = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const [incomingCall, setIncomingCall] = useState(null);

    useEffect(() => {
        if (!socket) return;

        const handleIncomingCall = (data) => {
            console.log("☎️ Global Incoming Call:", data);
            // Show notification if we're not already in a call (logic can be expanded)
            setIncomingCall(data);
            
            // Auto-dismiss after 30 seconds if not answered
            setTimeout(() => {
                setIncomingCall(null);
            }, 30000);
        };

        socket.on('callUser', handleIncomingCall);
        socket.on('callEnded', () => setIncomingCall(null));

        return () => {
            socket.off('callUser', handleIncomingCall);
            socket.off('callEnded');
        };
    }, [socket]);

    const handleAccept = () => {
        const targetPatientId = incomingCall.patientModelId || incomingCall.from;
        setIncomingCall(null);
        navigate(`/patients/${targetPatientId}?tab=visit`, { state: { incomingCall } });
    };

    const handleDecline = () => {
        if (socket && incomingCall) {
            socket.emit('callEnded', { to: incomingCall.from });
        }
        setIncomingCall(null);
    };

    return (
        <AnimatePresence>
            {incomingCall && (
                <motion.div 
                    initial={{ y: -100, opacity: 0 }}
                    animate={{ y: 20, opacity: 1 }}
                    exit={{ y: -100, opacity: 0 }}
                    className="fixed top-0 left-0 right-0 z-[9999] px-4 pointer-events-none"
                >
                    <div className="max-w-md mx-auto bg-white border-2 border-blue-500 shadow-2xl rounded-3xl p-6 flex items-center gap-6 pointer-events-auto overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-1 h-full bg-blue-500" />
                        
                        <div className="bg-blue-50 p-4 rounded-2xl text-blue-600 animate-pulse">
                            <Phone size={32} />
                        </div>
                        
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Incoming Consult</span>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800">Dr. {incomingCall.name}</h3>
                            <p className="text-xs text-slate-500 font-medium">Uplink Requested</p>
                        </div>

                        <div className="flex flex-col gap-2">
                            <button 
                                onClick={handleAccept}
                                className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md flex items-center justify-center"
                                title="Accept Call"
                            >
                                <Video size={20} />
                            </button>
                            <button 
                                onClick={handleDecline}
                                className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all border border-red-100"
                                title="Decline"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default IncomingCallListener;
