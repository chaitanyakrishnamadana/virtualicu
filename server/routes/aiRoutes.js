import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getTriageAnalysis, getPatientRisk, getAIChatResponse } from '../controllers/aiController.js';

const router = express.Router();

router.post('/triage', protect, getTriageAnalysis);
router.post('/chat', protect, getAIChatResponse);
router.get('/patient-risk/:patientId', protect, getPatientRisk);

export default router;
