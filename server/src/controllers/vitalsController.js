import asyncHandler from "express-async-handler";
import Vital from "../models/Vital.js";
import User from "../models/User.js";
import Alert from "../models/Alert.js";

const DEFAULT_THRESHOLDS = {
    bpm: { low: 40, high: 140 },
    spo2: { low: 88 },
};

export const ingestTelemetry = asyncHandler(async (req, res) => {
    try {
        const payload = req.body;

        // 1️⃣ Validate payload
        if (
            !payload ||
            typeof payload.bpm === "undefined" ||
            typeof payload.spo2 === "undefined"
        ) {
            return res.status(400).json({ message: "Invalid payload — missing bpm/spo2." });
        }

        // 2️⃣ Identify patient
        let patient = null;
        if (payload.patientId) {
            patient = await User.findById(payload.patientId);
        } else if (payload.deviceId) {
            patient = await User.findOne({ deviceId: payload.deviceId });
        }

        const patientId = patient ? patient._id : null;

        // 3️⃣ Store vital record
        const vital = await Vital.create({
            patientId,
            deviceId: payload.deviceId,
            bpm: payload.bpm,
            spo2: payload.spo2,
            rssi: payload.rssi,
            firmware: payload.firmware,
            ts: payload.ts ? new Date(payload.ts) : new Date(),
        });

        // 4️⃣ Check thresholds for alerts
        const thresholds = patient?.thresholds || DEFAULT_THRESHOLDS;
        const isCritical =
            vital.bpm < (thresholds.bpm?.low || DEFAULT_THRESHOLDS.bpm.low) ||
            vital.bpm > (thresholds.bpm?.high || DEFAULT_THRESHOLDS.bpm.high) ||
            vital.spo2 < (thresholds.spo2?.low || DEFAULT_THRESHOLDS.spo2.low);

        if (isCritical) {
            await Alert.create({
                patientId,
                deviceId: payload.deviceId,
                type: "CRITICAL_BREACH",
                severity: "critical",
                startTs: new Date(),
                note: `bpm=${vital.bpm}, spo2=${vital.spo2}`,
            });
            // TODO: Integrate with AWS SNS/WebSocket for real-time doctor alert
        }

        res.status(201).json({
            ok: true,
            message: "Vital telemetry ingested successfully.",
            vitalId: vital._id,
            alertRaised: isCritical,
        });
    } catch (error) {
        console.error("❌ Error in ingestTelemetry:", error);
        res.status(500).json({ message: "Server error while ingesting telemetry data." });
    }
});


export const getLatestVitals = asyncHandler(async (req, res) => {
    try {
        const { patientId } = req.params;

        // 1️⃣ Validation
        if (!patientId) {
            return res.status(400).json({ message: "Patient ID is required." });
        }

        // 2️⃣ Fetch latest record
        const latest = await Vital.findOne({ patientId }).sort({ ts: -1 }).lean();

        if (!latest) {
            return res.status(404).json({ message: "No vitals found for this patient." });
        }

        // 3️⃣ Response
        res.status(200).json({
            ok: true,
            message: "Latest vitals fetched successfully.",
            latest,
        });
    } catch (error) {
        console.error("❌ Error in getLatestVitals:", error);
        res.status(500).json({ message: "Server error while fetching latest vitals." });
    }
});


export const getVitalsRange = asyncHandler(async (req, res) => {
    try {
        const { patientId } = req.params;
        const { from, to, limit = 200 } = req.query;

        // 1️⃣ Validate
        if (!patientId) {
            return res.status(400).json({ message: "Patient ID is required." });
        }

        // 2️⃣ Build query dynamically
        const query = { patientId };

        if (from || to) {
            query.ts = {};
            if (from) query.ts.$gte = new Date(from);
            if (to) query.ts.$lte = new Date(to);
        }

        const maxLimit = Math.min(Number(limit) || 200, 1000); // prevent abuse

        // 3️⃣ Fetch data
        const list = await Vital.find(query)
            .sort({ ts: -1 })
            .limit(maxLimit)
            .lean();

        if (!list || list.length === 0) {
            return res.status(404).json({ message: "No vitals found for the specified range." });
        }

        // 4️⃣ Respond
        res.status(200).json({
            ok: true,
            message: "Vitals fetched successfully.",
            count: list.length,
            vitals: list,
        });
    } catch (error) {
        console.error("❌ Error in getVitalsRange:", error);
        res.status(500).json({ message: "Server error while fetching vitals range." });
    }
});