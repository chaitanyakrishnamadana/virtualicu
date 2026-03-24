import Record from '../models/recordModel.js';

// @desc    Get records for a patient
// @route   GET /api/records/:patientId
// @access  Private
const getRecordsByPatient = async (req, res) => {
    try {
        const records = await Record.find({ patientId: req.params.patientId }).sort({ date: -1 });
        res.json(records);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add a new record
// @route   POST /api/records
// @access  Private
const addRecord = async (req, res) => {
    const { patientId, doctorId, type, description, vitalsSnapshot } = req.body;

    try {
        const record = await Record.create({
            patientId,
            doctorId,
            type,
            description,
            vitalsSnapshot
        });
        res.status(201).json(record);
    } catch (error) {
        res.status(400).json({ message: 'Invalid record data' });
    }
};

export { getRecordsByPatient, addRecord };
