import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import connectDB from "./config/db.js";

// Import Routes
import authRoutes from "./src/routes/authRoutes.js";
import vitalRoutes from "./src/routes/vitalRoutes.js";
import patientRoutes from "./src/routes/patientRoutes.js";
import deviceRoutes from "./src/routes/deviceRoutes.js";

dotenv.config(); // Load .env variables

const app = express();
const port = process.env.PORT || 5000;

// ----------------------
// 🧩 MIDDLEWARE SETUP
// ----------------------
app.use(cors());
app.use(express.json());
app.use(helmet());
app.use(morgan("dev"));

// ----------------------
// 📦 DATABASE CONNECTION
// ----------------------
connectDB();

// ----------------------
// 🚏 API ROUTES
// ----------------------
app.use("/api/auth", authRoutes);
app.use("/api/v1/vitals", vitalRoutes);
app.use("/api/v1/patient", patientRoutes);
app.use("/api/v1/device", deviceRoutes);

// ----------------------
// 🔍 DEFAULT ROUTE
// ----------------------
app.get("/", (req, res) => {
    res.send("✅ Server is running successfully!");
});

// ----------------------
// ❌ 404 HANDLER
// ----------------------
app.use((req, res, next) => {
    res.status(404).json({ message: "Route not found" });
});

// ----------------------
// ⚠️ ERROR HANDLER
// ----------------------
app.use((err, req, res, next) => {
    console.error("Error:", err);
    res.status(err.status || 500).json({
        message: err.message || "Internal Server Error",
    });
});

// ----------------------
// 🚀 START SERVER
// ----------------------
app.listen(port, () => {
    console.log(`🚀 Server running on port ${port}`);
});
