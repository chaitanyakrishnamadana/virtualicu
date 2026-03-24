import React, { useEffect, useRef, useState } from "react";
import Peer from "simple-peer/simplepeer.min.js";
import io from "socket.io-client";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { useAuth } from '../context/AuthContext';

// Re-use the existing socket connection if possible, or create new one.
// Ideally should be in a context. Read socket URL from env with a fallback.
const SOCKET_URL = `https://${window.location.hostname}:5002`;
const socket = io(SOCKET_URL);

const VideoCall = ({ patientId, onClose }) => {
    // State
    const [stream, setStream] = useState(null);
    const [receivingCall, setReceivingCall] = useState(false);
    const [caller, setCaller] = useState("");
    const [callerSignal, setCallerSignal] = useState();
    const [callAccepted, setCallAccepted] = useState(false);
    const [callEnded, setCallEnded] = useState(false);
    const [name, setName] = useState("");
    const [me, setMe] = useState("");
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [connectionStatus, setConnectionStatus] = useState("connecting"); // connecting, connected, disconnected
    const [calling, setCalling] = useState(false);
    const [debugInfo, setDebugInfo] = useState({});

    const { user } = useAuth();

    // Refs
    const myVideo = useRef();
    const userVideo = useRef();
    const connectionRef = useRef();

    // Effect: Join Room
    useEffect(() => {
        if (patientId) {
            socket.emit('join_patient_room', { patientId, user: { name: user?.name, id: user?._id } });
        }
    }, [patientId, user]);

    // Effect: Main WebRTC & Socket Events
    useEffect(() => {
        setName(user?.name || "Doctor");

        // Get Camera with optimized constraints for Local Network
        const getMedia = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: 15 },
                    audio: true
                });
                setStream(stream);
                if (myVideo.current) {
                    myVideo.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Error accessing media devices:", err);
                alert("Camera/Mic permission required. Please allow access and refresh.");
            }
        };
        getMedia();

        socket.on("me", (id) => {
            setMe(id);
            setConnectionStatus("connected");
        });

        socket.on("callUser", (data) => {
            setReceivingCall(true);
            setCaller(data.from);
            setName(data.name);
            setCallerSignal(data.signal);
        });

        socket.on("user-disconnected", () => {
            // Handle peer disconnect
            setCallEnded(true);
            if (connectionRef.current) connectionRef.current.destroy();
            alert("The other user has disconnected.");
        });

        socket.on("connect", () => setConnectionStatus("connected"));
        socket.on("disconnect", () => setConnectionStatus("disconnected"));

        return () => {
            socket.off("callUser");
            socket.off("me");
            socket.off("user-disconnected");
            socket.off("connect");
            socket.off("disconnect");
            // Stop tracks
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        }
    }, []);

    const callUser = (id) => {
        if (!stream) {
            console.error("No stream available for call");
            return;
        }

        setCalling(true);
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream: stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:global.stun.twilio.com:3478' }
                ]
            }
        });

        peer.on("signal", (data) => {
            socket.emit("callUser", {
                userToCall: id,
                signalData: data,
                from: socket.id,
                name: name,
            });
        });

        peer.on("stream", (remoteStream) => {
            if (userVideo.current) {
                userVideo.current.srcObject = remoteStream;
            }
        });

        peer.on("error", (err) => {
            console.error("Peer connection error (caller):", err);
            setCalling(false);
        });

        socket.on("callAccepted", (signal) => {
            setCallAccepted(true);
            setCalling(false);
            peer.signal(signal);
        });

        connectionRef.current = peer;
    };

    const answerCall = () => {
        if (!stream) {
            console.error("No stream available to answer");
            return;
        }

        setCallAccepted(true);
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream: stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:global.stun.twilio.com:3478' }
                ]
            }
        });

        peer.on("signal", (data) => {
            socket.emit("answerCall", { signal: data, to: caller });
        });

        peer.on("stream", (remoteStream) => {
            if (userVideo.current) {
                userVideo.current.srcObject = remoteStream;
            }
        });

        peer.on("error", (err) => {
            console.error("Peer connection error (answerer):", err);
        });

        peer.signal(callerSignal);
        connectionRef.current = peer;
    };

    const leaveCall = () => {
        setCallEnded(true);
        if (connectionRef.current) {
            connectionRef.current.destroy();
        }
        if (onClose) onClose();
    };

    const toggleMic = () => {
        if (stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setMicOn(audioTrack.enabled);
            }
        }
    };

    const toggleCamera = () => {
        if (stream) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setCameraOn(videoTrack.enabled);
            }
        }
    };

    return (
        <div className="flex flex-col items-center justify-center p-4 bg-slate-900 rounded-2xl w-full h-[500px] relative overflow-hidden">



            <div className={`absolute top-4 right-4 z-10 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 ${connectionStatus === 'connected' ? 'bg-green-500/20 text-green-400' :
                connectionStatus === 'connecting' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'
                }`}>
                {connectionStatus === 'connected' ? '●' :
                    connectionStatus === 'connecting' ? '...' : '○'}
                {connectionStatus.toUpperCase()}
            </div>

            {/* Video Container */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full h-full">
                {/* My Video */}
                <div className="relative bg-black rounded-xl overflow-hidden shadow-lg border border-slate-700">
                    <video playsInline muted ref={myVideo} autoPlay className="w-full h-full object-cover transform scale-x-[-1]" />
                    <div className="absolute bottom-4 left-4 text-white text-sm bg-black/50 px-2 py-1 rounded">
                        Me {micOn ? '' : '(Muted)'}
                    </div>
                </div>

                {/* User Video */}
                {callAccepted && !callEnded ? (
                    <div className="relative bg-black rounded-xl overflow-hidden shadow-lg border border-slate-700">
                        <video playsInline ref={userVideo} autoPlay className="w-full h-full object-cover" />
                        <div className="absolute bottom-4 left-4 text-white text-sm bg-black/50 px-2 py-1 rounded">
                            Remote User
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-center bg-slate-800 rounded-xl text-slate-500 flex-col gap-2">
                        <VideoOff size={48} />
                        <p>Waiting for connection...</p>
                    </div>
                )}
            </div>

            {/* Controls */}
            <div className="absolute bottom-6 flex gap-4 bg-slate-800/80 p-4 rounded-full backdrop-blur-md">
                <button
                    onClick={toggleMic}
                    className={`p-4 rounded-full shadow-lg transition-colors ${micOn ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-red-500 text-white'}`}
                >
                    {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                </button>

                <button
                    onClick={toggleCamera}
                    className={`p-4 rounded-full shadow-lg transition-colors ${cameraOn ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-red-500 text-white'}`}
                >
                    {cameraOn ? <Video size={24} /> : <VideoOff size={24} />}
                </button>

                {receivingCall && !callAccepted ? (
                    <button
                        onClick={answerCall}
                        className="bg-green-500 hover:bg-green-600 text-white p-4 rounded-full shadow-lg animate-pulse"
                        title="Answer Call"
                    >
                        <Phone size={24} />
                    </button>
                ) : (
                    !callAccepted && !calling ? (
                        <button
                            onClick={() => callUser(patientId)}
                            className="bg-blue-500 hover:bg-blue-600 text-white p-4 rounded-full shadow-lg"
                            title="Call Room (Click only once)"
                        >
                            <Phone size={24} />
                        </button>
                    ) : null
                )}

                {calling && !callAccepted && (
                    <div className="text-white animate-pulse flex items-center">Calling...</div>
                )}

                <button
                    onClick={leaveCall}
                    className="bg-red-500 hover:bg-red-600 text-white p-4 rounded-full shadow-lg"
                >
                    <PhoneOff size={24} />
                </button>
            </div>

            {/* Incoming Call Notification */}
            {receivingCall && !callAccepted && (
                <div className="absolute top-6 bg-white p-4 rounded-xl shadow-xl flex items-center gap-4 animate-bounce">
                    <div className="bg-green-100 text-green-600 p-2 rounded-full"><Phone size={20} /></div>
                    <div>
                        <h3 className="font-bold text-slate-800">{name} is calling...</h3>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoCall;
