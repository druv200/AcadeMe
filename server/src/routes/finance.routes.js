import { Router } from 'express';
import { processFeeSplit, getInvoices, createInvoice, settleInvoice } from '../controllers/finance.controller.js';
import { validate } from '../middlewares/validation.middleware.js';
import { multiSplitFeeRequestSchema } from '../validations/schemas.js';
import { invoiceSchema } from '../validations/schemas.js';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

// Razorpay Route Multi-Split Liquidation (PRD Section 5 & 7)
router.post('/process-fee-split', authenticateToken, requireRole(['Admin']), validate(multiSplitFeeRequestSchema), processFeeSplit);

// Ledger Invoices & Accounts
router.get('/invoices', authenticateToken, requireRole(['Admin']), getInvoices);
router.post('/invoices', authenticateToken, requireRole(['Admin']), validate(invoiceSchema), createInvoice);
router.post('/invoices/:invoice_id/settle', authenticateToken, requireRole(['Admin']), settleInvoice);

export default router;
