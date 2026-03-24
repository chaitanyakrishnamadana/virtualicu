import Appointment from '../models/appointmentModel.js';

// @desc    Request an appointment
// @route   POST /api/appointments
// @access  Private (Patient)
const requestAppointment = async (req, res) => {
    const { doctorId, patientId, date, time, title, notes, status } = req.body;

    try {
        let patient, doctor;

        if (req.user.role === 'Doctor') {
            patient = patientId;
            doctor = req.user._id;
        } else {
            patient = req.user._id;
            doctor = doctorId;
        }

        const appointment = await Appointment.create({
            patient,
            doctor,
            date: date || new Date(),
            time: time || new Date().toLocaleTimeString(),
            title: title || 'Virtual Visit',
            notes,
            status: status || 'Pending'
        });

        res.status(201).json(appointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get my appointments
// @route   GET /api/appointments
// @access  Private (Patient/Doctor)
const getMyAppointments = async (req, res) => {
    try {
        let query;
        if (req.user.role === 'Doctor') {
            query = { doctor: req.user._id };
        } else {
            query = { patient: req.user._id };
        }

        // Populate details
        const appointments = await Appointment.find(query)
            .populate('patient', 'name email')
            .populate('doctor', 'name email');

        res.json(appointments);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update appointment status
// @route   PUT /api/appointments/:id
// @access  Private (Doctor)
const updateAppointmentStatus = async (req, res) => {
    const { status } = req.body; // 'Approved', 'Completed', 'Cancelled'

    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found' });
        }

        // Check if user is the assigned doctor
        if (appointment.doctor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        appointment.status = status;
        const updatedAppointment = await appointment.save();

        res.json(updatedAppointment);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

export { requestAppointment, getMyAppointments, updateAppointmentStatus };
