import * as appointmentService from '../services/appointmentService.js';
import socketService from '../services/socketService.js';
import SOCKET_EVENTS from '../constants/socketEvents.js';

// @desc    Request an appointment
// @route   POST /api/appointments
// @access  Private (Patient/Doctor)
export const requestAppointment = async (req, res) => {
    try {
        const { doctorId, patientId, date, time, title, notes } = req.body;
        
        let doctor, patient;
        if (req.user.role === 'Doctor') {
            doctor = req.user._id;
            patient = patientId;
        } else {
            doctor = doctorId;
            patient = req.user._id;
        }

        const appointment = await appointmentService.createAppointment({
            doctor,
            patient,
            date,
            time,
            title: title || 'Virtual Visit',
            notes
        });

        // Notify doctor if patient requested
        if (req.user.role === 'Patient') {
            socketService.sendToUser(doctor.toString(), SOCKET_EVENTS.APPOINTMENT_NOTIFICATION, {
                type: 'new_request',
                appointmentId: appointment._id,
                patientName: req.user.name
            });
        }

        res.status(201).json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get available slots for a doctor
// @route   GET /api/appointments/slots
// @access  Private
export const getAvailableSlots = async (req, res) => {
    try {
        const { doctorId, date } = req.query;
        if (!doctorId || !date) {
            return res.status(400).json({ message: 'doctorId and date are required' });
        }
        const slots = await appointmentService.generateAvailableSlots(doctorId, date);
        res.json(slots);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Confirm an appointment
// @route   PUT /api/appointments/:id/confirm
// @access  Private (Doctor)
export const confirmAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const appointment = await appointmentService.confirmAppointment(appointmentId, req.user._id);
        
        // Notify patient
        socketService.sendToUser(appointment.patient.toString(), SOCKET_EVENTS.APPOINTMENT_NOTIFICATION, {
            type: 'confirmed',
            appointmentId: appointment._id,
            doctorName: req.user.name
        });

        res.json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export const getMyAppointments = async (req, res) => {
    try {
        const appointments = await appointmentService.getMyAppointments(req.user._id, req.user.role);
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateAppointmentStatus = async (req, res) => {
    try {
        const appointment = await appointmentService.updateAppointmentStatus(
            req.params.id, 
            req.body.status, 
            req.user._id
        );
        res.json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
