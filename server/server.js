import os from 'os';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer as createHttpsServer } from 'https';
import { createServer as createHttpServer } from 'http';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

// Models
import Patient from './models/patientModel.js';
import Vital from './models/vitalModel.js';

// Services
import socketService from './services/socketService.js';
import { handleSignaling } from './services/webrtcService.js';
import { analyzeVitalsTrend } from './services/aiRiskService.js';

// Constants
import SOCKET_EVENTS from './constants/socketEvents.js';
import socketManager from './sockets/socketManager.js';
import vitalsEngine from './services/vitalsEngine.js';
// Utils
import logger from './utils/logger.js';

dotenv.config();

const app = express();

// Helper to find all local IPs for CORS
const getAllLocalIps = () => {
    const ips = ['localhost'];
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }
    return ips;
};

const localIps = getAllLocalIps();
const allowedOrigins = [
    process.env.CLIENT_URL || "http://localhost:5173",
    "http://localhost:5174",
    "https://localhost:5173",
    "https://localhost:5174",
    ...localIps.flatMap(ip => [
        `http://${ip}:5173`,
        `http://${ip}:5174`,
        `https://${ip}:5173`,
        `https://${ip}:5174`
    ])
];

// Server Configuration
let httpServer;
const PORT = process.env.PORT || 5002;

try {
    if (fs.existsSync('key.pem') && fs.existsSync('cert.pem') && process.env.NODE_ENV !== 'production') {
        const options = {
            key: fs.readFileSync('key.pem'),
            cert: fs.readFileSync('cert.pem')
        };
        httpServer = createHttpsServer(options, app);
        logger.info('🔒 HTTPS Server configured');
    } else {
        httpServer = createHttpServer(app);
        logger.info('🔓 HTTP Server configured (Production or No certs)');
    }
} catch (err) {
    logger.error('❌ Server cert error, falling back to HTTP:', err.message);
    httpServer = createHttpServer(app);
}

// Socket.io Initialization
const io = socketService.init(httpServer, allowedOrigins);
socketManager.init(io);

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({ origin: allowedOrigins }));
// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve static uploads directory
const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

// Database Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu')
    .then(() => logger.info('✅ MongoDB Connected'))
    .catch(err => logger.error('❌ MongoDB Connection Error:', err));

// Routes
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import recordRoutes from './routes/recordRoutes.js';
import vitalRoutes from './routes/vitalRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import fileRoutes from './routes/fileRoutes.js';

import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { apiLimiter, authLimiter } from './middleware/rateLimitMiddleware.js';

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/patients', apiLimiter, patientRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/vitals', vitalRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', apiLimiter, aiRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/doctor', apiLimiter, doctorRoutes);
app.use('/api/notifications', apiLimiter, notificationRoutes);
app.use('/api/files', fileRoutes);

app.get('/', (req, res) => {
    res.send('Virtual ICU API is running...');
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

// In-memory cache for vitals history (last 20 per patient)
const vitalsHistoryMap = new Map();

// Start Vitals Telemetry Engine
if (process.env.NODE_ENV !== 'test') {
    vitalsEngine.start();
}

httpServer.listen(PORT, '0.0.0.0', () => {
    logger.info(`🚀 Server running on port ${PORT}`);
});
