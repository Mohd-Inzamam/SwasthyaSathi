import express from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { getPatient, updatePatient, getAllPatients } from '../controllers/patientController.js';

const router = express.Router();

router.get('/', verifyToken, getAllPatients);
router.get("/:id", verifyToken, getPatient);
router.put("/:id", verifyToken, updatePatient);
export default router;
