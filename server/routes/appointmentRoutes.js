import express from 'express';
import { requestAppointment, getMyAppointments, updateAppointmentStatus } from '../controllers/appointmentController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
    .post(protect, restrictTo('Patient', 'Doctor'), requestAppointment)
    .get(protect, getMyAppointments);

router.route('/:id')
    .put(protect, restrictTo('Doctor'), updateAppointmentStatus);

export default router;
