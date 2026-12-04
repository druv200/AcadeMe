import { Router } from 'express';
import authRoutes from './auth.routes.js';
import admissionsRoutes from './admissions.routes.js';
import agentsRoutes from './agents.routes.js';
import financeRoutes from './finance.routes.js';
import ontologyRoutes from './ontology.routes.js';
import timetableRoutes from './timetable.routes.js';
import telemetryRoutes from './telemetry.routes.js';
import staffRoutes from './staff.routes.js';

const router = Router();

// Base System Health Check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    system: 'AcadeMe Core',
    version: '2.1.0',
    architecture: 'AI-Native Autonomous Agent Matrix over PostgreSQL Drizzle Core',
    timestamp: new Date().toISOString(),
  });
});

// Mounted API v1 Modules
router.use('/auth', authRoutes);
router.use('/admissions', admissionsRoutes);
router.use('/agents', agentsRoutes);
router.use('/finance', financeRoutes);
router.use('/ontology', ontologyRoutes);
router.use('/timetable', timetableRoutes);
router.use('/telemetry', telemetryRoutes);
router.use('/staff', staffRoutes);

export default router;

