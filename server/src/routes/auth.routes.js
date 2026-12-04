import { Router } from 'express';
import { register, login, googleAuth, getMe, getAllUsers, changeSystemAdminPassword } from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validation.middleware.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { registerSchema, loginSchema, googleAuthSchema, changeAdminPasswordSchema } from '../validations/schemas.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.get('/me', authenticateToken, getMe);
router.get('/users', authenticateToken, requireRole(['Admin']), getAllUsers);
router.patch('/system-admin/password', authenticateToken, requireRole(['Admin']), validate(changeAdminPasswordSchema), changeSystemAdminPassword);

export default router;
