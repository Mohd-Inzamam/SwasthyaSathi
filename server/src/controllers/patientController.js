import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

export const getPatient = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const p = await User.findById(id)
        .select('-password -resetToken -resetTokenExp')
        .lean();

    if (!p) return res.status(404).json({ message: 'Not found' });
    res.json({ patient: p });
});


export const updatePatient = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        // 1️⃣ Validate ID
        if (!id) {
            return res.status(400).json({ message: "Patient ID is required." });
        }

        // 2️⃣ Auth check
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "Unauthorized. Please log in again." });
        }

        // 3️⃣ Authorization (optional: only doctors or same user can update)
        // if (req.user.role !== "doctor" && req.user._id.toString() !== id) {
        //   return res.status(403).json({ message: "Access denied." });
        // }

        const allowedUpdates = ["name", "email", "deviceId", "doctorId"];
        const updates = {};

        // 4️⃣ Filter only allowed fields
        for (const key of allowedUpdates) {
            if (req.body[key]) updates[key] = req.body[key];
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "No valid fields provided for update." });
        }

        // 5️⃣ Perform update
        const updatedPatient = await User.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).select("-password -resetToken -resetTokenExp -__v");

        if (!updatedPatient) {
            return res.status(404).json({ message: "Patient not found." });
        }

        // 6️⃣ Respond
        res.status(200).json({
            ok: true,
            message: "Patient details updated successfully.",
            patient: updatedPatient,
        });
    } catch (error) {
        console.error("❌ Error in updatePatient:", error);
        res.status(500).json({ message: "Server error while updating patient details." });
    }
});


export const getAllPatients = asyncHandler(async (req, res) => {
    try {
        // 1️⃣ Auth check
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "Unauthorized. Please log in again." });
        }

        // 2️⃣ Authorization (optional)
        // if (req.user.role !== "doctor") {
        //   return res.status(403).json({ message: "Access denied. Only doctors can view patients." });
        // }

        // 3️⃣ Optional filters (e.g. name, email)
        const { name, email } = req.query;
        const filters = { role: "patient" };

        if (name) filters.name = new RegExp(name, "i");
        if (email) filters.email = new RegExp(email, "i");

        // 4️⃣ Fetch from DB
        const patients = await User.find(filters)
            .select("-password -resetToken -resetTokenExp -__v")
            .sort({ createdAt: -1 })
            .lean();

        // 5️⃣ Respond
        res.status(200).json({
            ok: true,
            count: patients.length,
            message: "Patients fetched successfully.",
            patients,
        });
    } catch (error) {
        console.error("❌ Error in getAllPatients:", error);
        res.status(500).json({ message: "Server error while fetching patients." });
    }
});