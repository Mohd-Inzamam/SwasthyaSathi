import asyncHandler from "express-async-handler";
import Command from "../models/Command.js";
import User from "../models/User.js";

export const sendCommand = asyncHandler(async (req, res) => {
    try {
        const { deviceId } = req.params;
        const { cmd } = req.body;

        // 1️⃣ Validate input
        if (!deviceId || !cmd) {
            return res.status(400).json({ message: "Device ID and command are required." });
        }

        // 2️⃣ Ensure authenticated user exists
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "Unauthorized. Please log in again." });
        }

        // 3️⃣ Create command entry
        const commandEntry = await Command.create({
            deviceId,
            cmd: cmd.trim(),
            issuedBy: req.user._id,
            issuedAt: new Date(),
        });

        // 4️⃣ (Future) Integrate AWS IoT publish logic here
        // e.g., await publishToAWSIoT(deviceId, cmd);

        // 5️⃣ Return safe response
        res.status(201).json({
            ok: true,
            message: "Command issued successfully.",
            command: {
                id: commandEntry._id,
                deviceId: commandEntry.deviceId,
                cmd: commandEntry.cmd,
                issuedBy: commandEntry.issuedBy,
                issuedAt: commandEntry.issuedAt,
            },
        });
    } catch (error) {
        console.error("❌ Error in sendCommand:", error);
        res.status(500).json({ message: "Server error while issuing command." });
    }
});


export const getDevice = asyncHandler(async (req, res) => {
    try {
        const { deviceId } = req.params;

        // 1️⃣ Validate input
        if (!deviceId) {
            return res.status(400).json({ message: "Device ID is required." });
        }

        // 2️⃣ Fetch user owning the device
        const user = await User.findOne({ deviceId }).select("-password -__v").lean();

        if (!user) {
            return res.status(404).json({ message: "Device not found or not linked to any user." });
        }

        // 3️⃣ Respond with clean object
        res.status(200).json({
            ok: true,
            device: {
                deviceId,
                owner: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                },
            },
        });
    } catch (error) {
        console.error("❌ Error in getDevice:", error);
        res.status(500).json({ message: "Server error while fetching device info." });
    }
});