import Appointment from '../models/appointmentModel.js';
import Schedule from '../models/scheduleModel.js';
import ActivityLog from '../models/activitylogModel.js';

export const generateAvailableSlots = async (doctorId, date) => {
    const schedule = await Schedule.findOne({ doctor: doctorId });
    if (!schedule || !schedule.isAvailable) return [];
    
    // Check if day is included
    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' });
    if (!schedule.days.includes(dayName)) return [];
    
    const slots = [];
    let current = new Date(`${date}T${schedule.shiftStart}:00`);
    const end = new Date(`${date}T${schedule.shiftEnd}:00`);
    
    // Fetch existing appointments for this doctor on this date
    const existingAppointments = await Appointment.find({
        doctor: doctorId,
        date: date,
        status: { $ne: 'Cancelled' }
    });
    
    const bookedTimes = existingAppointments.map(appt => appt.time);
    
    while (current < end) {
        const timeStr = current.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        if (!bookedTimes.includes(timeStr)) {
            slots.push(timeStr);
        }
        current.setMinutes(current.getMinutes() + 30);
    }
    
    return slots;
};

export const createAppointment = async (apptData) => {
    const appointment = await Appointment.create(apptData);
    
    await ActivityLog.create({
        userId: apptData.patient,
        patientId: apptData.patient, // If patient is a user, we might need to map to Patient model id if they differ, but usually patientId in activitylog is the Patient model ref.
        activityType: 'appointment_created',
        description: `New appointment requested for ${apptData.date} at ${apptData.time}`,
        metadata: { appointmentId: appointment._id }
    });
    
    return appointment;
};

export const confirmAppointment = async (appointmentId, doctorId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment || appointment.doctor.toString() !== doctorId.toString()) {
        throw new Error('Appointment not found or unauthorized');
    }
    
    appointment.status = 'Approved';
    await appointment.save();
    
    await ActivityLog.create({
        userId: doctorId,
        patientId: appointment.patient,
        activityType: 'appointment_confirmed',
        description: `Appointment confirmed by doctor`,
        metadata: { appointmentId }
    });
    
    return appointment;
};

export const updateVisitStatus = async (appointmentId, status, userId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new Error('Appointment not found');
    
    appointment.visitStatus = status;
    if (status === 'in_progress') {
        appointment.startedAt = Date.now();
        appointment.status = 'In Progress';
    } else if (status === 'completed') {
        appointment.endedAt = Date.now();
        appointment.status = 'Completed';
    }
    
    await appointment.save();
    
    await ActivityLog.create({
        userId: userId,
        patientId: appointment.patient,
        activityType: status === 'in_progress' ? 'call_started' : 'call_ended',
        description: `Consultation ${status}`,
        metadata: { appointmentId }
    });
    
    return appointment;
};

export const getMyAppointments = async (userId, role) => {
    const query = role === 'Doctor' ? { doctor: userId } : { patient: userId };
    return await Appointment.find(query)
        .populate('doctor', 'name specialization')
        .populate('patient', 'name bedNumber')
        .sort({ date: -1, time: -1 });
};

export const updateAppointmentStatus = async (appointmentId, status, userId) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) throw new Error('Appointment not found');
    
    appointment.status = status;
    await appointment.save();
    
    await ActivityLog.create({
        userId: userId,
        patientId: appointment.patient,
        activityType: 'appointment_updated',
        description: `Appointment status updated to ${status}`,
        metadata: { appointmentId, status }
    });
    
    return appointment;
};
