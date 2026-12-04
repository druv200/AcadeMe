import { Router } from 'express';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import {
  approveTeacherRegistrationRequest,
  createTeacherAccessCode,
  getTeacherAccessCodes,
  getTeacherRegistrationRequests,
  rejectTeacherRegistrationRequest,
  requestTeacherAccount,
} from '../controllers/staff.controller.js';
import { teacherAccessCodeSchema, teacherRegistrationRequestSchema } from '../validations/schemas.js';

const router = Router();

router.post('/teacher-requests', validate(teacherRegistrationRequestSchema), requestTeacherAccount);
router.get('/teacher-codes', authenticateToken, requireRole(['Admin']), getTeacherAccessCodes);
router.post('/teacher-codes', authenticateToken, requireRole(['Admin']), validate(teacherAccessCodeSchema), createTeacherAccessCode);
router.get('/teacher-requests', authenticateToken, requireRole(['Admin']), getTeacherRegistrationRequests);
router.post('/teacher-requests/:request_id/approve', authenticateToken, requireRole(['Admin']), approveTeacherRegistrationRequest);
router.post('/teacher-requests/:request_id/reject', authenticateToken, requireRole(['Admin']), rejectTeacherRegistrationRequest);

export default router;
