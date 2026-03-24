import Vital from '../models/vitalModel.js';

// @desc    Get vitals history for a patient
// @route   GET /api/vitals/:patientId
// @access  Private
export const getVitalHistory = async (req, res) => {
    try {
        const { id: patientId } = req.params;
        const { limit = 20 } = req.query; // Default to last 20 readings

        // Note: access control should be handled by middleware in the route definition
        const vitals = await Vital.find({ patient: patientId })
            .sort({ timestamp: 1 }) // Ascending for charts
            .limit(parseInt(limit));

        res.json(vitals);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Log a new vital reading
// @route   POST /api/vitals
// @access  Private (Internal or Device)
export const logVital = async (req, res) => {
    try {
        const { patient, heartRate, spo2, bpSystolic, bpDiastolic } = req.body;

        const vital = await Vital.create({
            patient,
            heartRate,
            spo2,
            bpSystolic,
            bpDiastolic
        });

        res.status(201).json(vital);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
