import { z } from 'zod';

/**
 * Production Data Controller Schemas matching PRD Section 6 (Page 8)
 * and webhook/billing structures (Page 3 & 7)
 */

export const globalPersonStateSchema = z.object({
  person_id: z.string().min(1, 'Person ID is required'),
  global_uuid: z.string().uuid().optional(),
  full_name: z.string().min(2, 'Full name must have at least 2 characters'),
  whatsapp_number: z.string().min(10, 'Valid WhatsApp phone number required'),
  associated_tenant_school_id: z.string().default('SCH-ENTERPRISE-01'),
  active_roles: z.array(z.enum(['Prospect', 'Applicant', 'Student', 'Alumnus', 'Donor', 'Faculty', 'Admin'])),
  calculated_affinity_weight: z.number().min(0.0).max(1.0).default(0.50),
});

export const dynamicScheduleSlotSchema = z.object({
  slot_id: z.string().min(1),
  period_index: z.number().int().min(1).max(8),
  assigned_teacher_id: z.string().min(1),
  classroom_number: z.string().min(1),
  is_substituted: z.boolean().default(false),
  original_teacher_id: z.string().nullable().optional(),
  day_of_week: z.string().optional(),
  subject: z.string().optional(),
});

export const algorithmicFinancialAidAssessmentSchema = z.object({
  assessment_id: z.string().min(1),
  target_person_id: z.string().min(1),
  target_person_name: z.string().optional(),
  declared_gross_income_inr: z.number().nonnegative(),
  system_extracted_tax_paid_inr: z.number().nonnegative(),
  calculated_family_need_index: z.number().min(0.0).max(1.0),
  suggested_waiver_percentage: z.number().min(0.0).max(100.0).default(0.0),
  is_verified_by_agent: z.boolean().default(false),
});

export const whatsAppInboundPayloadSchema = z.object({
  message_id: z.string().min(1),
  parent_phone: z.string().min(6),
  message_type: z.enum(['text', 'document', 'image', 'audio', 'interactive']),
  text_body: z.string().nullable().optional(),
  attachment_url: z.string().nullable().optional(),
});

export const ledgerSplitItemSchema = z.object({
  merchant_account_id: z.string().min(1, 'Merchant account ID required'),
  amount_inr: z.number().positive('Amount must be positive'),
});

export const multiSplitFeeRequestSchema = z.object({
  student_id: z.string().min(1, 'Student ID required'),
  invoice_id: z.string().min(1, 'Invoice ID required'),
  total_amount_inr: z.number().positive('Total amount must be positive'),
  splits: z.array(ledgerSplitItemSchema).min(1, 'At least one split required'),
});

export const registerSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(10, 'Password must have at least 10 characters').max(128),
  whatsapp_number: z.string().trim().regex(/^\+?[0-9\s-]{10,20}$/, 'Valid WhatsApp phone number required'),
  role: z.enum(['Applicant', 'Student']).default('Applicant'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(20, 'A Google ID credential is required'),
  role: z.enum(['Applicant', 'Student']).default('Applicant'),
});

export const teacherAccessCodeSchema = z.object({
  serial_number: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/, 'Use letters, numbers, hyphens, or underscores only'),
});

export const teacherRegistrationRequestSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(10, 'Password must have at least 10 characters').max(128),
  whatsapp_number: z.string().trim().regex(/^\+?[0-9\s-]{10,20}$/, 'Valid WhatsApp phone number required'),
  teacher_serial_number: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/, 'Use the teacher serial number issued by your administrator'),
});

export const changeAdminPasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(10, 'New password must have at least 10 characters').max(128),
});

const phoneSchema = z.string().trim().regex(/^\+?[0-9\s-]{10,20}$/, 'Valid phone number required');
const roles = ['Prospect', 'Applicant', 'Student', 'Alumnus', 'Donor', 'Faculty', 'Admin'];

export const directApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  parentPhone: phoneSchema,
  streamPreference: z.string().trim().max(100).optional(),
  marksheetPercentage: z.number().min(0).max(100),
});

export const invoiceSchema = z.object({
  student_id: z.string().trim().min(1).max(100),
  student_name: z.string().trim().min(2).max(100),
  gross_due_inr: z.number().positive().max(10_000_000),
  due_date: z.string().date().optional(),
});

export const scheduleSlotSchema = z.object({
  period_index: z.number().int().min(1).max(12),
  day_of_week: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']),
  time_slot: z.string().trim().min(3).max(80),
  subject: z.string().trim().min(2).max(100),
  assigned_teacher_id: z.string().trim().min(1).max(100),
  assigned_teacher_name: z.string().trim().min(2).max(100),
  classroom_number: z.string().trim().min(1).max(40),
});

export const busSchema = z.object({
  bus_id: z.string().trim().min(2).max(50),
  route_name: z.string().trim().min(2).max(120),
  driver_name: z.string().trim().min(2).max(100),
  driver_phone: phoneSchema,
  current_stop: z.string().trim().max(100).optional(),
  next_stop: z.string().trim().min(2).max(100),
});

export const telemetrySchema = z.object({
  busId: z.string().trim().min(2).max(50),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  speedKmh: z.number().min(0).max(180),
});

export const campusSchema = z.object({
  branch_name: z.string().trim().min(2).max(120),
  geographic_zone: z.string().trim().min(2).max(100),
  board_compliance: z.enum(['CBSE', 'ICSE', 'IB']).default('CBSE'),
  razorpay_route_sub_merchant_id: z.string().trim().min(3).max(100),
});

export const roleMutationSchema = z.object({
  new_role: z.enum(['Faculty', 'Student', 'Alumnus', 'Donor']),
  affinity_weight_delta: z.number().min(-0.25).max(0.25).default(0.05),
});

export const examPaperSchema = z.object({
  subject_code: z.string().trim().min(3).max(40),
  title: z.string().trim().min(3).max(160),
  difficulty_distribution_ratio: z.string().regex(/^\d{1,3}:\d{1,3}:\d{1,3}$/).default('30:50:20'),
});

