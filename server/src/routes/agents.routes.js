import { Router } from 'express';
import {
  getAgentMatrix,
  getAuditLogs,
  triggerEnrollmentHarvester,
  triggerFinancialAidAuditor,
  triggerTimetableOptimizer,
  triggerSyllabusCoverage,
  triggerFeeGuardian,
  triggerSecurityRouteDispatcher,
} from '../controllers/agents.controller.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/matrix', authenticateToken, getAgentMatrix);
router.get('/audit-logs', authenticateToken, requireRole(['Admin', 'Faculty']), getAuditLogs);

router.post('/enrollment-harvester', authenticateToken, requireRole(['Admin', 'Faculty']), triggerEnrollmentHarvester);
router.post('/financial-aid-auditor', authenticateToken, requireRole(['Admin']), triggerFinancialAidAuditor);
router.post('/timetable-optimizer', authenticateToken, requireRole(['Admin', 'Faculty']), triggerTimetableOptimizer);
router.post('/syllabus-coverage', authenticateToken, requireRole(['Admin', 'Faculty']), triggerSyllabusCoverage);
router.post('/fee-guardian', authenticateToken, requireRole(['Admin']), triggerFeeGuardian);
router.post('/security-route-dispatcher', authenticateToken, requireRole(['Admin', 'Faculty']), triggerSecurityRouteDispatcher);

export default router;
