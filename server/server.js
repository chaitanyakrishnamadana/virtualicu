import os from 'os';

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer } from 'https';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import fs from 'fs';
import Patient from './models/patientModel.js';
import Vital from './models/vitalModel.js';

dotenv.config();

const app = express();
const options = {
    key: fs.readFileSync('key.pem'),
    cert: fs.readFileSync('cert.pem')
};
const httpServer = createServer(options, app);

// Helper to find local IP
const getLocalIp = () => {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
};

const localIp = getLocalIp();
const allowedOrigins = [
    "https://localhost:5173",
    "https://localhost:5174",
    `https://${localIp}:5173`,
    `https://${localIp}:5174`
];

console.log(`🔧 CORS Allowed Origins: ${allowedOrigins.join(', ')}`);
console.log(`🔌 Attempting to bind to PORT: ${process.env.PORT || 5000}`);

const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors({
    origin: allowedOrigins
}));
app.use(express.json());

// Database Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu')
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Routes
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import recordRoutes from './routes/recordRoutes.js';
import vitalRoutes from './routes/vitalRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { apiLimiter, authLimiter } from './middleware/rateLimitMiddleware.js';

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/patients', apiLimiter, patientRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/vitals', vitalRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/appointments', appointmentRoutes);

app.get('/', (req, res) => {
    res.send('Virtual ICU API is running...');
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

// Socket.io Connection
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Simulate monitoring a specific patient
    socket.on('join_patient_room', ({ patientId, user }) => {
        if (!patientId) return;

        socket.join(patientId);
        // Store user info in socket for disconnect handling
        socket.data.user = user;
        socket.data.patientId = patientId;

        console.log(`User ${user?.name || socket.id} joined patient room: ${patientId}`);
    });

    // WebRTC Signaling
    socket.on("callUser", (data) => {
        // Broadcast to the specific patient room (excludes sender)
        // data.userToCall is the patientId (Room ID)
        socket.to(data.userToCall).emit("callUser", {
            signal: data.signalData,
            from: data.from,
            name: data.name
        });
    });

    socket.on("answerCall", (data) => {
        io.to(data.to).emit("callAccepted", data.signal);
    });

    socket.on('disconnect', () => {
        const { user, patientId } = socket.data;
        console.log('User disconnected:', socket.id);

        if (patientId) {
            socket.to(patientId).emit("callEnded"); // Or specific user-disconnected event
            socket.to(patientId).emit("user-disconnected", socket.id);
        }

        socket.broadcast.emit("callEnded"); // Fallback for now
    });
});

// Simulation Engine: Broadcast random vitals for a demo patient
// Simulation Engine: Generate and persist vitals for active patients
setInterval(async () => {
    try {
        const activePatients = await Patient.find({ isActive: true, status: { $ne: 'Recovering' } }); // Skip recovering for intensity? Or just all active.

        activePatients.forEach(async (patient) => {
            const vitals = {
                patientId: patient._id, // Broadcast ID
                heartRate: 60 + Math.floor(Math.random() * 40), // 60-100
                spo2: 95 + Math.floor(Math.random() * 5),      // 95-100
                bp: {
                    systolic: 110 + Math.floor(Math.random() * 30), // 110-140
                    diastolic: 70 + Math.floor(Math.random() * 20)  // 70-90
                },
                timestamp: new Date()
            };

            // Broadcast
            io.to(patient._id.toString()).emit('vitals_update', vitals); // specific room
            io.emit('vitals_update', vitals); // general broadcast (for dashboard overview)

            // Persist to DB (sampled freq or every time? every 3s is okay for demo)
            // Flatten BP structure for model
            await Vital.create({
                patient: patient._id,
                heartRate: vitals.heartRate,
                spo2: vitals.spo2,
                bpSystolic: vitals.bp.systolic,
                bpDiastolic: vitals.bp.diastolic,
                timestamp: vitals.timestamp
            });
        });
    } catch (error) {
        console.error('Error in vitals simulation:', error.message);
    }
}, 3000);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
