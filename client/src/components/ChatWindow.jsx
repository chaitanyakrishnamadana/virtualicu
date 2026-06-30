import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, User, MessageCircle, Clock, Check, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import { getConversationId } from '../utils/chatUtils';

const ChatWindow = ({ receiverId, receiverName, onClose }) => {
    const { user } = useAuth();
    const socket = useSocket();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);

    const API_URL = import.meta.env.VITE_API_URL || `https://${window.location.hostname}:5002`;
    const activeConversationId = getConversationId(user?._id, receiverId);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await fetch(`${API_URL}/api/chat/${activeConversationId}`, {
                    headers: getAuthHeaders()
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    setMessages(data);
                }
                setLoading(false);
                setTimeout(scrollToBottom, 100);

                // Mark as read
                fetch(`${API_URL}/api/chat/${activeConversationId}/read`, {
                    method: 'PUT',
                    headers: getAuthHeaders()
                }).catch(e => console.error(e));

            } catch (err) {
                console.error("Failed to fetch chat history", err);
                setLoading(false);
            }
        };

        fetchHistory();

        if (socket) {
            const handleReceive = (msg) => {
                if (msg.conversationId === activeConversationId) {
                    setMessages(prev => [...prev, msg]);
                    setTimeout(scrollToBottom, 50);
                }
            };
            socket.on('receive_message', handleReceive);
            return () => socket.off('receive_message', handleReceive);
        }
    }, [activeConversationId, socket, API_URL]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !socket || !user) return;

        const messageData = {
            conversationId: activeConversationId,
            senderId: user._id,
            senderModel: user.role === 'Patient' ? 'Patient' : 'User',
            receiverId,
            receiverModel: 'User', // Usually chatting with a User (Doctor/Admin) in this window
            content: newMessage
        };

        try {
            const res = await fetch(`${API_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify(messageData)
            });

            if (res.ok) {
                const savedMsg = await res.json();
                socket.emit('send_message', savedMsg);
                setMessages(prev => [...prev, savedMsg]);
                setNewMessage('');
                setTimeout(scrollToBottom, 50);
            }
        } catch (err) {
            console.error("Failed to send message", err);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col h-full bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden"
        >
            {/* Header */}
            <div className="p-6 bg-slate-900 text-white flex justify-between items-center shadow-lg">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#2563eb] rounded-xl flex items-center justify-center font-black text-lg">
                        {receiverName?.[0] || 'U'}
                    </div>
                    <div>
                        <h3 className="font-black uppercase tracking-tighter text-sm">{receiverName || 'Support'}</h3>
                        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                            {receiverName?.toLowerCase().includes('admin') ? 'System Authority' : 'Clinical Professional'}
                        </p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <X size={20} />
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50 custom-scrollbar">
                {loading ? (
                    <div className="h-full flex items-center justify-center text-slate-400 font-black text-[10px] uppercase tracking-widest">
                        Initializing Chat...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-4">
                        <MessageCircle size={48} className="opacity-10" />
                        <p className="text-[10px] font-black uppercase tracking-widest">No messages yet. Start the conversation.</p>
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        const isMe = msg.senderId === user._id;
                        const status = msg.status || (msg.read ? 'read' : 'sent');
                        return (
                            <div key={msg._id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm relative group
                                    ${isMe ? 'bg-[#2563eb] text-white rounded-br-none' : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none'}`}>
                                    <p className="text-sm font-medium leading-relaxed">{msg.content || msg.message}</p>
                                    <div className={`mt-1 flex items-center gap-1.5 opacity-60 text-[8px] font-black uppercase
                                        ${isMe ? 'justify-end text-white' : 'justify-start text-slate-400'}`}>
                                        <span>{new Date(msg.createdAt || msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        {isMe && (
                                            <div className="flex items-center">
                                                {status === 'read' ? <CheckCheck size={10} className="text-emerald-300" /> : <Check size={10} />}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                <input 
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-[#2563eb] transition-all font-bold text-slate-700 text-sm"
                />
                <button 
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="p-3 bg-teal-600 text-white rounded-2xl hover:bg-teal-500 disabled:opacity-50 transition-all shadow-lg shadow-teal-500/20 active:scale-95"
                >
                    <Send size={20} />
                </button>
            </form>
        </motion.div>
    );
};

export default ChatWindow;
