import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deviceId: { type: String },
    type: { type: String }, // e.g., 'CRITICAL_BREACH'
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'critical' },
    startTs: { type: Date, default: Date.now },
    endTs: { type: Date },
    resolved: { type: Boolean, default: false },
    note: { type: String },
}, { timestamps: true });

const Alert = mongoose.model('Alert', alertSchema);

export default Alert;
