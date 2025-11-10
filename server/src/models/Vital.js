import mongoose from 'mongoose';

const vitalSchema = new mongoose.Schema({
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deviceId: { type: String },
    bpm: { type: Number, required: true },
    spo2: { type: Number, required: true },
    rssi: { type: Number },
    firmware: { type: String },
    ts: { type: Date, default: Date.now },
});

vitalSchema.index({ patientId: 1, ts: -1 }); // query latest fast

const Vital = mongoose.model('Vital', vitalSchema);

export default Vital;
