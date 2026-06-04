import { Router } from 'express';
import { login, getCurrentUser, getUsersByRole, changePassword } from '../controllers/authController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', authMiddleware(), getCurrentUser);
router.get('/role/:role', authMiddleware(), getUsersByRole);
router.post('/change-password', authMiddleware(), changePassword);

export default router;
