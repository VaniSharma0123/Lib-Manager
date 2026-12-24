import { Router } from 'express';
import { login, logout, currentUser, register, updateProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.post('/login', login);
router.post('/register', register);
router.post('/logout', logout);
router.get('/me', currentUser);
router.patch('/profile', requireAuth, updateProfile);

export default router;

