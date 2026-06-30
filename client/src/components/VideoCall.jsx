import React, { useEffect, useRef, useState, useCallback } from "react";
import Peer from "simple-peer/simplepeer.min.js";
import { 
    Phone, 
    PhoneOff, 
    Mic, 
    MicOff, 
    Video as VideoIcon, 
    VideoOff, 
    User,
    ShieldAlert,
    MonitorDot,
    ScreenShare,
    Maximize2,
    Minimize2,
    Settings,
    MoreVertical,
    X,
    RefreshCw,
    Terminal,
    Timer
} from "lucide-react";
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const CALL_STATES = {
    IDLE: 'IDLE',
    CALLING: 'CALLING',
    INCOMING: 'INCOMING',
    CONNECTING: 'CONNECTING',
    CONNECTED: 'CONNECTED',
    ENDED: 'ENDED'
};

const VideoCall = ({ patientId, targetId, incomingCall, onClose }) => {
    const { user } = useAuth();
    const socket = useSocket();
    
    const [callState, setCallState] = useState(CALL_STATES.IDLE);
    const [incomingCallData, setIncomingCallData] = useState(null);
    const [stream, setStream] = useState(null);
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [remoteName, setRemoteName] = useState("Patient");
    const [mediaError, setMediaError] = useState(null);
    const [debugLogs, setDebugLogs] = useState([]);
    const [remoteStream, setRemoteStream] = useState(null);
    const [facingMode, setFacingMode] = useState("user");
    const [callDuration, setCallDuration] = useState(0);
    const [showDebug, setShowDebug] = useState(true);

    const addLog = useCallback((msg, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString();
        setDebugLogs(prev => [...prev.slice(-10), `[${timestamp}] ${type.toUpperCase()}: ${msg}`]);
        console[type === 'error' ? 'error' : 'log'](msg);
    }, []);
    
    // UI states
    const [pipMode, setPipMode] = useState(false);
    
    const myVideo = useRef();
    const userVideo = useRef();
    const connectionRef = useRef();
    const callTimeoutRef = useRef();
    const timerRef = useRef();
    const streamRef = useRef(null);

    useEffect(() => {
        streamRef.current = stream;
    }, [stream]);

    // Consultation Timer Logic
    useEffect(() => {
        if (callState === CALL_STATES.CONNECTED) {
            timerRef.current = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
            if (callState === CALL_STATES.IDLE || callState === CALL_STATES.ENDED) {
                setCallDuration(0);
            }
        }
        return () => clearInterval(timerRef.current);
    }, [callState]);

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Robust STUN/TURN Config (Google + Twilio Fallbacks)
    const iceServers = [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' }
    ];

    const cleanupMedia = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                track.stop();
            });
            streamRef.current = null;
            setStream(null);
        }
        if (connectionRef.current) {
            connectionRef.current.destroy();
            connectionRef.current = null;
        }
        if (myVideo.current) myVideo.current.srcObject = null;
        if (userVideo.current) userVideo.current.srcObject = null;
    }, []);

    useEffect(() => {
        const getMedia = async () => {
            try {
                addLog("Requesting Camera/Mic...");
                const currentStream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });
                setStream(currentStream);
                addLog("Media acquired successfully", "info");
            } catch (err) {
                addLog(`Media Error: ${err.message}`, "error");
                setMediaError(`Camera/Mic Error: ${err.message}. Please check permissions.`);
            }
        };
        getMedia();

        return () => {
            console.log("Cleaning up media tracks on unmount");
            cleanupMedia();
        };
    }, [cleanupMedia, addLog]);

    const scrollRef = useRef(null);
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [debugLogs]);

    // Debug Panel (Rendered at the end of the JSX)
    const renderDebugPanel = () => {
        if (!showDebug) return null;
        return (
            <div 
                ref={scrollRef}
                className="absolute top-24 left-6 z-[2000] w-72 max-h-56 glass-panel border-white/5 bg-black/60 backdrop-blur-xl text-[9px] text-medical-cyan font-mono p-5 rounded-3xl overflow-y-auto shadow-2xl"
            >
                <div className="flex justify-between items-center mb-3 border-b border-white/5 pb-2 sticky top-0 bg-black/20 backdrop-blur-md">
                    <p className="font-black uppercase tracking-widest text-white/50">Telemetry Stream</p>
                    <button onClick={() => setShowDebug(false)} className="hover:text-white transition-colors"><X size={10} /></button>
                </div>
                {debugLogs.map((log, i) => (
                    <div key={i} className={`mb-1.5 ${log.includes('ERROR') ? 'text-medical-critical' : ''}`}>
                        {log}
                    </div>
                ))}
            </div>
        );
    };

    // Reliably attach local stream
    useEffect(() => {
        if (stream && myVideo.current) {
            const videoTrack = stream.getVideoTracks()[0];
            addLog(`Local Video: ${videoTrack?.label || 'none'} (${videoTrack?.readyState || 'unknown'})`);
            addLog("Attaching local stream to UI");
            myVideo.current.srcObject = stream;
            myVideo.current.play().catch(e => addLog(`Local play failed: ${e.message}`, "error"));
        }
    }, [stream, callState]); // Re-run when callState changes to ensure PiP mounting is handled

    // Reliably attach remote stream
    useEffect(() => {
        if (remoteStream && userVideo.current) {
            addLog("Attaching remote stream to UI");
            userVideo.current.srcObject = remoteStream;
            userVideo.current.play()
                .then(() => addLog("Remote playback started"))
                .catch(e => addLog(`Remote play failed: ${e.message}`, "error"));
        }
    }, [remoteStream, callState]);

    useEffect(() => {
        if (incomingCall) {
            addLog(`Received incomingCall via props from: ${incomingCall.from}`);
            if (callState === CALL_STATES.IDLE) {
                addLog("Transitioning to INCOMING state from props");
                setCallState(CALL_STATES.INCOMING);
                setIncomingCallData(incomingCall);
                setRemoteName(incomingCall.name || "Remote Patient");
            } else {
                addLog(`Warning: Ignoring incomingCall prop because state is ${callState}`, "error");
            }
        }
    }, [incomingCall]);

    useEffect(() => {
        if (!socket) {
            addLog("Socket not initialized", "error");
            return;
        }

        const onConnect = () => addLog("Socket connected", "info");
        const onDisconnect = () => addLog("Socket disconnected", "error");

        if (socket.connected) onConnect();
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);

        socket.on("callUser", (data) => {
            addLog(`Direct socket event: callUser from ${data.from}`);
            if (callState === CALL_STATES.IDLE) {
                setCallState(CALL_STATES.INCOMING);
                setIncomingCallData(data);
                setRemoteName(data.name || "Remote Patient");
            }
        });

        socket.on("callAccepted", (signal) => {
            setCallState(CALL_STATES.CONNECTING);
            if (connectionRef.current) {
                connectionRef.current.signal(signal);
            }
        });

        socket.on("callRejected", () => {
            addLog("Call was rejected by the remote user", "error");
            setMediaError("The remote user declined the consultation.");
            setTimeout(() => endCallLocally(), 3000);
        });

        socket.on("callEnded", () => {
            endCallLocally();
        });

        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("callUser");
            socket.off("callAccepted");
            socket.off("callRejected");
            socket.off("callEnded");
        };
    }, [socket, callState]);

    const initiateCall = useCallback(() => {
        if (!stream) return;
        
        const finalTargetId = targetId;
        if (!finalTargetId) {
            addLog("Error: No target user ID provided for call", "error");
            return;
        }

        setCallState(CALL_STATES.CALLING);
        addLog(`Initiating peer connection to ${finalTargetId}...`);
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream: stream,
            config: { iceServers }
        });

        peer.on("signal", (data) => {
            addLog("Signal generated, emitting callUser");
            socket.emit("callUser", {
                userToCall: finalTargetId,
                signalData: data,
                from: user?._id,
                name: user?.name,
                patientModelId: patientId
            });
        });

        peer.on("stream", (newRemoteStream) => {
            addLog("Remote stream received (initiator)", "info");
            setRemoteStream(newRemoteStream);
            setCallState(CALL_STATES.CONNECTED);
        });

        peer.on("error", (err) => {
            addLog(`Peer Error: ${err.message}`, "error");
            setMediaError(`Connection Error: ${err.message}`);
            setTimeout(() => endCallLocally(), 5000);
        });

        connectionRef.current = peer;

        callTimeoutRef.current = setTimeout(() => {
            if (callState === CALL_STATES.CALLING) {
                endCallLocally();
            }
        }, 45000);
    }, [stream, patientId, socket, user, iceServers]);

    const answerCall = useCallback(() => {
        if (!stream || !incomingCallData) return;

        addLog("Answering incoming call...");
        setCallState(CALL_STATES.CONNECTING);
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream: stream,
            config: { iceServers }
        });

        peer.on("signal", (data) => {
            addLog("Signal generated, emitting answerCall");
            socket.emit("answerCall", { signal: data, to: incomingCallData.from });
        });

        peer.on("stream", (newRemoteStream) => {
            addLog("Remote stream received (answerer)", "info");
            setRemoteStream(newRemoteStream);
            setCallState(CALL_STATES.CONNECTED);
        });

        peer.signal(incomingCallData.signal);
        connectionRef.current = peer;

        peer.on("error", (err) => {
            addLog(`Peer Error: ${err.message}`, "error");
            setMediaError(`Connection Error: ${err.message}`);
            setTimeout(() => endCallLocally(), 5000);
        });
    }, [stream, incomingCallData, socket, iceServers]);

    const endCallLocally = () => {
        const targetId = patientId || incomingCallData?.from;
        if (targetId && socket) {
            socket.emit("callEnded", { to: targetId });
        }
        setCallState(CALL_STATES.ENDED);
        cleanupMedia();
        setTimeout(() => onClose(), 2000);
    };

    const toggleMic = () => {
        if (stream) {
            const track = stream.getAudioTracks()[0];
            track.enabled = !track.enabled;
            setMicOn(track.enabled);
        }
    };

    const toggleCamera = () => {
        if (stream) {
            const track = stream.getVideoTracks()[0];
            track.enabled = !track.enabled;
            setCameraOn(track.enabled);
        }
    };

    const switchCamera = async () => {
        if (!stream) return;
        try {
            const nextMode = facingMode === 'user' ? 'environment' : 'user';
            addLog(`Switching to ${nextMode} camera...`);
            
            const newStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { exact: nextMode } },
                audio: true
            });

            const newVideoTrack = newStream.getVideoTracks()[0];
            const oldVideoTrack = stream.getVideoTracks()[0];

            if (connectionRef.current) {
                connectionRef.current.replaceTrack(oldVideoTrack, newVideoTrack, stream);
            }

            oldVideoTrack.stop();
            const newStreamCombined = new MediaStream([newVideoTrack, stream.getAudioTracks()[0]]);
            setStream(newStreamCombined);
            setFacingMode(nextMode);
            addLog("Camera switched successfully");
        } catch (err) {
            addLog(`Camera Switch Error: ${err.message}. Falling back to standard toggle.`, "warning");
            // If explicit switch fails (e.g. desktop), try just getting any secondary camera
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(d => d.kind === 'videoinput');
                if (videoDevices.length > 1) {
                    // Primitive cycling
                    addLog("Cycling to next available video device...");
                }
            } catch (innerErr) {
                console.error(innerErr);
            }
        }
    };

    const shareScreen = async () => {
        try {
            if (!isSharing) {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ cursor: true });
                const screenTrack = screenStream.getVideoTracks()[0];
                
                if (connectionRef.current) {
                    connectionRef.current.replaceTrack(
                        stream.getVideoTracks()[0],
                        screenTrack,
                        stream
                    );
                }
                
                screenTrack.onended = () => {
                    setIsSharing(false);
                    if (connectionRef.current) {
                        connectionRef.current.replaceTrack(screenTrack, stream.getVideoTracks()[0], stream);
                    }
                };
                
                setIsSharing(true);
            } else {
                // Logic to switch back handled by onended or manual trigger
                setIsSharing(false);
            }
        } catch (err) {
            console.error("Screen share error:", err);
        }
    };

    const togglePip = () => setPipMode(!pipMode);

    return (
        <div className={`fixed inset-0 bg-slate-100 z-[1000] flex flex-col items-center justify-center overflow-hidden transition-all duration-500
            ${pipMode ? 'right-10 bottom-10 left-auto top-auto w-[400px] h-[250px] shadow-[0_20px_40px_rgba(0,0,0,0.2)] rounded-[24px] border-4 border-white' : ''}`}>
            
            {/* Top Bar */}
            <AnimatePresence>
                {!pipMode && (
                    <motion.div 
                        initial={{ y: -100 }} animate={{ y: 0 }} exit={{ y: -100 }}
                        className="absolute top-0 inset-x-0 h-20 bg-white/90 backdrop-blur-md border-b border-slate-200 z-[1100] flex items-center justify-between px-8 shadow-sm"
                    >
                        <div className="flex items-center gap-6">
                            <div className="bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Live
                            </div>
                            <div className="flex flex-col">
                                <h2 className="text-slate-800 font-bold text-lg leading-tight">Consultation: {remoteName}</h2>
                                <p className="text-xs font-medium text-slate-500">Secure Encrypted Connection</p>
                            </div>
                            {callState === CALL_STATES.CONNECTED && (
                                <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                                    <Timer size={14} className="text-[#2563eb]" />
                                    <span className="text-slate-700 font-mono text-sm font-bold">{formatDuration(callDuration)}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <button onClick={togglePip} title="Picture in Picture" className="p-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-all"><Maximize2 size={18} /></button>
                            <button onClick={() => setShowDebug(!showDebug)} title="System Diagnostics" className={`p-2.5 rounded-xl transition-all border ${showDebug ? 'bg-[#2563eb] text-white border-[#2563eb] shadow-md' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}><Terminal size={18} /></button>
                            <button className="p-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-100 transition-all"><Settings size={18} /></button>
                            <button 
                                onClick={onClose} 
                                className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all border border-red-100 ml-2"
                                title="Exit Consultation"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Stage */}
            <div className={`relative w-full h-full bg-slate-900 flex items-center justify-center`}>
                
                {/* Remote Stream */}
                <div className="absolute inset-0 z-0">
                    {/* Remote Video */}
                    {callState === CALL_STATES.CONNECTED && (
                        <video 
                            playsInline 
                            ref={userVideo} 
                            autoPlay 
                            className="w-full h-full bg-slate-900" 
                            style={{ objectFit: 'contain' }}
                        />
                    )}
                    {/* Placeholder UI */}
                    {callState !== CALL_STATES.CONNECTED && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-slate-100 gap-8">
                            <div className="relative">
                                <div className="w-40 h-40 bg-white rounded-full flex items-center justify-center text-slate-300 shadow-sm border border-slate-200">
                                    <User size={80} />
                                </div>
                                {callState === CALL_STATES.CALLING && (
                                    <>
                                        <div className="absolute inset-0 border-4 border-[#2563eb] rounded-full animate-ping opacity-30" />
                                    </>
                                )}
                            </div>
                            <div className="text-center">
                                <p className="font-bold text-slate-700 text-lg">
                                    {callState === CALL_STATES.CALLING ? 'Calling Patient...' : 
                                     callState === CALL_STATES.INCOMING ? 'Incoming Call' : 
                                     mediaError ? 'Connection Interrupted' : 'Secure Call Inactive'}
                                </p>
                                {mediaError && (
                                    <p className="text-red-500 text-sm font-semibold max-w-sm mx-auto text-center mt-4 leading-relaxed bg-red-50 p-4 rounded-xl border border-red-100">
                                        Hardware Alert: {mediaError}
                                    </p>
                                )}
                            </div>
                            {callState === CALL_STATES.CALLING && (
                                <button 
                                    onClick={endCallLocally} 
                                    className="px-8 py-3 bg-red-50 text-red-600 rounded-xl font-bold border border-red-100 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                >
                                    Cancel Call
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Local PiP (Always visible when calling/connected) */}
                {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CALLING) && (
                    <motion.div 
                        drag={!pipMode}
                        dragConstraints={{ left: -500, right: 500, top: -500, bottom: 500 }}
                        className={`absolute z-40 bg-slate-900 rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all
                            ${pipMode ? 'top-4 right-4 w-32 h-24 border border-slate-700' : 'bottom-32 right-8 w-64 h-48 border-4 border-white'}`}
                    >
                        <video 
                            playsInline 
                            muted 
                            ref={myVideo} 
                            autoPlay 
                            className={`w-full h-full bg-slate-800 ${facingMode === 'user' ? 'transform scale-x-[-1]' : ''}`} 
                            style={{ objectFit: 'cover' }}
                        />
                        {!cameraOn && <div className="absolute inset-0 bg-slate-800 flex items-center justify-center"><VideoOff className="text-slate-500" size={32} /></div>}
                    </motion.div>
                )}

                {/* Incoming Call UI */}
                <AnimatePresence>
                    {callState === CALL_STATES.INCOMING && (
                        <motion.div 
                            initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 200, opacity: 0 }}
                            className="absolute bottom-16 inset-x-8 z-[1200]"
                        >
                            <div className="max-w-md mx-auto bg-white p-8 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-slate-100 flex flex-col gap-8">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-[#2563eb]">
                                        <Phone size={36} className="animate-bounce" />
                                    </div>
                                    <div className="text-left">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 bg-[#2563eb] rounded-full animate-ping" />
                                            <p className="text-[#2563eb] font-bold text-xs">Incoming Call</p>
                                        </div>
                                        <h3 className="text-2xl font-bold text-slate-800">{remoteName}</h3>
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <button onClick={endCallLocally} className="flex-1 py-4 bg-slate-50 text-slate-600 font-bold rounded-xl hover:bg-slate-100 transition-all border border-slate-200">Decline</button>
                                    <button onClick={answerCall} className="flex-1 py-4 bg-[#2563eb] text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-[0_10px_20px_rgba(37,99,235,0.2)]">Accept</button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Idle UI */}
                {callState === CALL_STATES.IDLE && (
                    <div className="absolute inset-0 bg-slate-50 z-50 flex flex-col items-center justify-center gap-10">
                        <div className="w-40 h-40 bg-white border border-slate-200 shadow-sm rounded-full flex items-center justify-center text-slate-300 relative z-10 transition-transform hover:scale-105 duration-500">
                            <ShieldAlert size={80} />
                        </div>
                        <div className="text-center space-y-4">
                            <h2 className="text-4xl font-bold text-slate-800">Start Consultation</h2>
                            <p className="text-slate-500 font-medium">Connect securely with your patient.</p>
                        </div>
                        <div className="flex flex-col gap-4 items-center mt-4">
                            <button onClick={initiateCall} className="px-12 py-5 bg-[#2563eb] text-white rounded-2xl font-bold hover:bg-blue-700 shadow-[0_10px_30px_rgba(37,99,235,0.2)] hover:-translate-y-1 transition-all flex items-center gap-3">
                                <Phone size={24} />
                                <span>Start Video Call</span>
                            </button>
                            <button onClick={onClose} className="px-8 py-3 text-slate-500 font-semibold rounded-xl hover:bg-slate-100 transition-all">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Controls */}
            <AnimatePresence>
                {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CONNECTING) && (
                    <motion.div 
                        initial={{ y: 150 }} animate={{ y: 0 }} exit={{ y: 150 }}
                        className={`absolute bottom-8 inset-x-0 mx-auto w-fit z-[1100] transition-all
                            ${pipMode ? 'scale-75 -bottom-4' : ''}`}
                    >
                        <div className="bg-white/90 backdrop-blur-md border border-slate-200 px-8 py-5 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.1)] flex items-center gap-6">
                            <button onClick={toggleMic} className={`p-4 rounded-full transition-all border ${micOn ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                            </button>
                            <button onClick={toggleCamera} className={`p-4 rounded-full transition-all border ${cameraOn ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                {cameraOn ? <VideoIcon size={24} /> : <VideoOff size={24} />}
                            </button>

                            {/* Camera Switcher */}
                            {(callState === CALL_STATES.CONNECTED || callState === CALL_STATES.CONNECTING) && (
                                <button 
                                    onClick={switchCamera}
                                    title="Switch Camera"
                                    className="p-4 bg-slate-100 text-[#2563eb] rounded-full hover:bg-slate-200 transition-all flex items-center justify-center border border-transparent"
                                >
                                    <RefreshCw size={24} className={`${facingMode === 'environment' ? 'rotate-180 transition-transform' : ''}`} />
                                </button>
                            )}
                            <div className="w-[1px] h-8 bg-slate-200" />
                            <button onClick={shareScreen} className={`p-4 rounded-full transition-all border ${isSharing ? 'bg-[#2563eb] text-white shadow-md border-transparent' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-transparent'}`}>
                                <ScreenShare size={24} />
                            </button>
                            {!pipMode && <button onClick={togglePip} className="p-4 bg-slate-100 text-slate-700 rounded-full hover:bg-slate-200 border border-transparent"><Minimize2 size={24} /></button>}
                            
                            <div className="w-[1px] h-8 bg-slate-200" />
                            <button 
                                onClick={endCallLocally} 
                                className="p-4 bg-red-500 text-white rounded-[2rem] px-8 hover:bg-red-600 hover:-translate-y-1 active:translate-y-0 transition-all shadow-[0_10px_20px_rgba(239,68,68,0.3)] font-bold flex items-center gap-2"
                            >
                                <PhoneOff size={24} /> End Call
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Ending Call Overlay */}
            {callState === CALL_STATES.ENDED && (
                <div className="absolute inset-0 bg-slate-50 z-[2000] flex flex-col items-center justify-center gap-8">
                    <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center text-red-500 border border-red-100 shadow-sm">
                        <PhoneOff size={48} />
                    </div>
                    <div className="text-center space-y-2">
                        <h2 className="text-3xl font-bold text-slate-800">Call Ended</h2>
                        <p className="text-slate-500 font-medium">Consultation completed successfully.</p>
                    </div>
                </div>
            )}
            {renderDebugPanel()}
        </div>
    );
};

export default VideoCall;
