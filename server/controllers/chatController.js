import Message from '../models/messageModel.js';
import AuditLog from '../models/auditLogModel.js';
import User from '../models/userModel.js';
import logger from '../utils/logger.js';

export const getAdmins = async (req, res) => {
    try {
        const admins = await User.find({ role: 'Admin' }).select('name role _id');
        res.status(200).json(admins);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching admins' });
    }
};

export const getConversationHistory = async (req, res) => {
    try {
        const { conversationId } = req.params;
        
        // Basic presence check
        if (!conversationId) {
            return res.status(400).json({ message: "Conversation ID required" });
        }

        const messages = await Message.find({ conversationId })
            .sort({ createdAt: 1 })
            .limit(200);

        res.status(200).json(messages);
    } catch (error) {
        logger.error(`Error fetching messages: ${error.message}`);
        res.status(500).json({ message: 'Failed to fetch messages' });
    }
};

export const markAsRead = async (req, res) => {
    try {
        const { conversationId } = req.params;
        await Message.updateMany(
            { conversationId, receiverId: req.user.id, read: false },
            { $set: { read: true, delivered: true } }
        );
        res.status(200).json({ success: true });
    } catch (error) {
        res.status(500).json({ message: 'Error updating read status' });
    }
};

export const sendMessageAPI = async (req, res) => {
    try {
        const { senderId, senderModel, receiverId, receiverModel, content } = req.body;
        
        const newMessage = await Message.create({
            senderId,
            senderModel,
            receiverId,
            receiverModel,
            content
        });

        // Audit Logging Chat Send
        await AuditLog.create({
            userId: senderId,
            action: 'chat_sent',
            targetId: receiverId,
            details: `Sent 1on1 message to ${receiverModel}`
        });

        res.status(201).json(newMessage);
    } catch (error) {
        logger.error(`Error sending message: ${error.message}`);
        res.status(500).json({ message: 'Failed to send message' });
    }
};
