import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

/**
 * Middleware: Verify JWT access token and attach user to request.
 */
export const verifyToken = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    // 1️⃣ Check presence of header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authorization token missing or malformed" });
    }

    const token = authHeader.split(" ")[1];

    // 2️⃣ Verify token integrity
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    } catch (err) {
        console.error("JWT verification failed:", err.message);
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    // 3️⃣ Validate payload structure
    if (!decoded || !decoded.sub) {
        return res.status(401).json({ message: "Token payload invalid" });
    }

    // 4️⃣ Fetch user and verify active status
    const user = await User.findById(decoded.sub).select("-password -resetToken -resetTokenExp");
    if (!user) {
        return res.status(401).json({ message: "User not found or deactivated" });
    }

    // Optional: If you have a user.isActive or user.isDeleted flag
    if (user.isActive === false) {
        return res.status(403).json({ message: "User account disabled" });
    }

    // 5️⃣ Attach user to request for downstream handlers
    req.user = user;

    // 6️⃣ Refresh token expiry check (optional logic for short-lived tokens)
    const exp = decoded.exp * 1000;
    if (Date.now() > exp) {
        return res.status(401).json({ message: "Token expired" });
    }

    next();
});

/**
 * Middleware: Role-based authorization guard.
 * @param {Array<String>} roles - Allowed roles (e.g., ['doctor', 'admin'])
 */
export const requireRole = (roles = []) => {
    return (req, res, next) => {
        // 1️⃣ User must exist (after verifyToken)
        if (!req.user) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        // 2️⃣ If roles specified, check if user role matches
        if (roles.length && !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Access denied: requires one of [${roles.join(", ")}], but found '${req.user.role}'`,
            });
        }

        next();
    };
};
