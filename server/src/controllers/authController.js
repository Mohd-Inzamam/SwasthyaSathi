import asyncHandler from 'express-async-handler';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import { sendResetEmail } from '../../utils/email.js';
import { sendEmail } from '../../utils/sendEmail.js';
import { welcomeTemplate, resetPasswordHtml } from '../../utils/welcomeTemplate.js';


// Helper functions
const signAccessToken = (user) => {
    return jwt.sign(
        { sub: user._id, role: user.role },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || '15m' }
    );
};

const signRefreshToken = (user) => {
    return jwt.sign(
        { sub: user._id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRES || '7d' }
    );
};

// POST /api/auth/signup
export const register = asyncHandler(async (req, res) => {
    try {
        const { name, email, password, role, doctorId } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "Email already in use" });
        }

        const user = new User({
            name,
            email,
            password,
            role,
            doctorId,
        });

        await user.save();

        const access = signAccessToken(user);
        const refresh = signRefreshToken(user);

        // 🔹 Send welcome email (non-blocking)
        sendEmail(email, "Welcome to SwasthyaSathi!", welcomeTemplate(name))
            .catch((err) => console.error("Failed to send welcome email:", err));

        return res.status(201).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            access,
            refresh,
        });
    } catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({ message: "Server error during registration" });
    }
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
    try {
        const { email, password } = req.body;

        // 🔹 1. Validate input
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        // 🔹 2. Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid email" });
        }

        // 🔹 3. Verify password (uses your schema method)
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: "Wrong password!!! Enter correct password" });
        }

        // 🔹 4. Generate tokens
        const access = signAccessToken(user);
        const refresh = signRefreshToken(user);

        // 🔹 5. Respond with user data and tokens
        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            access,
            refresh,
            message: "Login successful",
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ message: "Server error during login" });
    }
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
    try {
        const header = req.headers.authorization;
        if (!header || !header.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const token = header.split(' ')[1];

        let payload;
        try {
            payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        } catch (err) {
            // even if token is expired, proceed to clear cookies or invalidate
            payload = null;
        }

        // Optionally clear refresh token in database if stored there
        if (payload?.sub) {
            await User.findByIdAndUpdate(payload.sub, { $unset: { refreshToken: 1 } }).catch(() => { });
        }

        // Clear token cookies if you’re using httpOnly cookies
        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');

        return res.status(200).json({ message: 'Logged out successfully' });
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).json({ message: 'Logout failed, try again later.' });
    }
});


// POST /api/auth/refresh
export const refreshToken = asyncHandler(async (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'No token' });

    try {
        const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        const user = await User.findById(payload.sub);
        if (!user) return res.status(401).json({ message: 'Invalid refresh token' });

        const access = signAccessToken(user);
        const refresh = signRefreshToken(user);
        res.json({ access, refresh });
    } catch (err) {
        return res.status(401).json({ message: 'Refresh token invalid/expired' });
    }
});

// POST /api/auth/forgot-password

export const forgotPassword = asyncHandler(async (req, res) => {
    try {
        const { email } = req.body;

        // 1️⃣ Validate input
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        // 2️⃣ Find user
        const user = await User.findOne({ email });

        // Always return same response to prevent enumeration
        if (!user) {
            return res.status(200).json({
                ok: true,
                message: "If an account exists for this email, a reset link has been sent.",
            });
        }

        // 3️⃣ Generate token + expiry
        const token = crypto.randomBytes(24).toString("hex");
        user.resetToken = token;
        user.resetTokenExp = Date.now() + 1000 * 60 * 60; // 1 hour expiry
        await user.save();

        // 4️⃣ Generate reset link + email HTML
        const resetLink = `${process.env.FRONTEND_URL}/reset-password/${token}`;
        const subject = "Password Reset Request - SwasthyaSathi";
        const html = resetPasswordHtml(user.name, resetLink);

        // 5️⃣ Send email (non-blocking)
        sendEmail(user.email, subject, html).catch((err) =>
            console.error("Failed to send reset email:", err)
        );

        // 6️⃣ Always respond with generic success
        return res.status(200).json({
            ok: true,
            message: "If an account exists for this email, a reset link has been sent.",
        });
    } catch (error) {
        console.error("Forgot password error:", error);
        return res.status(500).json({ message: "Server error during password reset" });
    }
});


// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
    try {
        const { token, password } = req.body;

        // 1️⃣ Validate input
        if (!token || !password) {
            return res.status(400).json({ message: "Token and new password are required" });
        }

        // (Optional) Basic password strength check
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters long" });
        }

        // 2️⃣ Find user with valid reset token
        const user = await User.findOne({
            resetToken: token,
            resetTokenExp: { $gt: Date.now() }, // token still valid
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired password reset token" });
        }

        // 3️⃣ Update user password and clear reset token fields
        user.password = password; // will trigger pre-save hashing
        user.resetToken = undefined;
        user.resetTokenExp = undefined;
        await user.save();

        // 4️⃣ Return standardized success response
        return res.status(200).json({
            ok: true,
            message: "Password has been reset successfully. You can now log in with your new password.",
        });
    } catch (error) {
        console.error("Reset password error:", error);
        return res.status(500).json({ message: "Server error during password reset" });
    }
});

// GET /api/auth/me

export const me = asyncHandler(async (req, res) => {
    try {
        // ✅ 1. Check authentication
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "Not authenticated or invalid token" });
        }

        // ✅ 2. Fetch latest user info from DB to ensure up-to-date data
        const user = await User.findById(req.user._id).select("-password -__v");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // ✅ 3. Send clean response
        res.status(200).json({
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            doctorId: user.doctorId,
            deviceId: user.deviceId,
        });
    } catch (error) {
        console.error("❌ Error fetching user profile:", error);
        res.status(500).json({ message: "Server error while fetching profile" });
    }
});
