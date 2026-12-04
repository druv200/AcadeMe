import { Router } from 'express';
import { getSchedule, createSlot, resetSchedule } from '../controllers/timetable.controller.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import { scheduleSlotSchema } from '../validations/schemas.js';

const router = Router();

router.get('/slots', authenticateToken, getSchedule);
router.post('/slots', authenticateToken, requireRole(['Admin', 'Faculty']), validate(scheduleSlotSchema), createSlot);
router.post('/reset', authenticateToken, requireRole(['Admin', 'Faculty']), resetSchedule);

export default router;
