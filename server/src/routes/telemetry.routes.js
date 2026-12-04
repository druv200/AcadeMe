import { Router } from 'express';
import { getFleetTelemetry, registerBus, pushTelemetryUpdate } from '../controllers/telemetry.controller.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import { busSchema, telemetrySchema } from '../validations/schemas.js';

const router = Router();

router.get('/buses', authenticateToken, getFleetTelemetry);
router.post('/buses', authenticateToken, requireRole(['Admin', 'Faculty']), validate(busSchema), registerBus);
router.post('/buses/update', authenticateToken, requireRole(['Admin', 'Faculty']), validate(telemetrySchema), pushTelemetryUpdate);

export default router;
