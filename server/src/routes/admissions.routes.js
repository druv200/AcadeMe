import { Router } from 'express';
import { handleWhatsAppWebhook, uploadRegistrationDocument, getApplicants, submitDirectApplication } from '../controllers/admissions.controller.js';
import { verifyWhatsAppSignature } from '../middlewares/signature.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validation.middleware.js';
import { directApplicationSchema } from '../validations/schemas.js';

const router = Router();

// Meta WhatsApp Webhook Gateway (PRD Section 2)
router.post('/whatsapp-webhook', verifyWhatsAppSignature, handleWhatsAppWebhook);

// Direct document ingestion with Multer (Birth Certificate / Marksheet)
router.post('/upload-document', upload.single('document'), uploadRegistrationDocument);

// Direct application submission
router.post('/apply', validate(directApplicationSchema), submitDirectApplication);

// Query admissions list
router.get('/applicants', authenticateToken, requireRole(['Admin', 'Faculty']), getApplicants);

export default router;
