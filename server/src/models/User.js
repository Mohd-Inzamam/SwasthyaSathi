import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['patient', 'doctor', 'admin'], required: true },
    // patient-only fields
    doctorId: { type: Number },
    // deviceId: { type: String }, // optional
    thresholds: {
        bpm: { low: Number, high: Number },
        spo2: { low: Number }
    },
    createdAt: { type: Date, default: Date.now },
    resetToken: { type: String }, // for forgot password
    resetTokenExp: { type: Date }
}, { timestamps: true });

// hash password before save
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

userSchema.methods.comparePassword = async function (plain) {
    return bcrypt.compare(plain, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
