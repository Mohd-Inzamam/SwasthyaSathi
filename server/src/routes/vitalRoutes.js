import express from 'express';
import { ingestTelemetry, getLatestVitals, getVitalsRange } from '../controllers/vitalsController.js';
import { verifyToken } from '../middlewares/auth.js';

const router = express.Router();

// ingestion endpoint used by AWS (for now protected by a shared secret or token)
// We will accept POST /api/v1/vitals/ingest
router.post('/ingest', ingestTelemetry);

// query endpoints (protected)
router.get('/:patientId/latest', verifyToken, getLatestVitals);
router.get('/:patientId', verifyToken, getVitalsRange);

export default router;
