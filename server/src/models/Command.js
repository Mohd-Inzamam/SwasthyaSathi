import mongoose from 'mongoose';

const commandSchema = new mongoose.Schema({
    deviceId: { type: String, required: true },
    cmd: { type: String, required: true },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ts: { type: Date, default: Date.now },
    acked: { type: Boolean, default: false },
    ackTs: { type: Date },
});

const Command = mongoose.model('Command', commandSchema);

export default Command;
