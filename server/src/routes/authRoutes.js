import express from 'express';
import {
    register,
    login,
    refreshToken,
    forgotPassword,
    resetPassword,
    me,
    logout
} from '../controllers/authController.js';
import { verifyToken } from '../middlewares/auth.js';

const router = express.Router();

router.post('/signup', register);
router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.post('/refresh', refreshToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', verifyToken, me);

export default router;
