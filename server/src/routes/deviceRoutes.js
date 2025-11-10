import express from 'express';
import { verifyToken, requireRole } from '../middlewares/auth.js';
import { sendCommand, getDevice } from '../controllers/deviceController.js';

const router = express.Router();

router.post('/:deviceId/command', verifyToken, requireRole(['doctor']), sendCommand);
router.get('/:deviceId', verifyToken, getDevice);

export default router;
