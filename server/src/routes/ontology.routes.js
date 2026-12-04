import { Router } from 'express';
import { getKnowledgeGraph, mutatePersonRole, createCampus, createExamPaper } from '../controllers/ontology.controller.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import { campusSchema, examPaperSchema, roleMutationSchema } from '../validations/schemas.js';

const router = Router();

router.get('/graph', authenticateToken, requireRole(['Admin', 'Faculty']), getKnowledgeGraph);
router.post('/campuses', authenticateToken, requireRole(['Admin']), validate(campusSchema), createCampus);
router.post('/persons/:person_id/mutate-role', authenticateToken, requireRole(['Admin']), validate(roleMutationSchema), mutatePersonRole);
router.post('/exam-papers', authenticateToken, requireRole(['Admin', 'Faculty']), validate(examPaperSchema), createExamPaper);

export default router;
