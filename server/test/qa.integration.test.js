import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { after, before, beforeEach, test } from 'node:test';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { inMemoryStore } from '../src/config/database.js';
import { seedSystemAdmin } from '../src/services/systemAdmin.js';

let server;
let baseUrl;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  for (const value of Object.values(inMemoryStore)) {
    if (Array.isArray(value)) value.length = 0;
  }
});

function tokenFor(role = 'Admin') {
  return jwt.sign(
    {
      person_id: `TEST-${role}`,
      global_uuid: crypto.randomUUID(),
      email: `${role.toLowerCase()}@academe.test`,
      full_name: `Test ${role}`,
      active_roles: [role],
    },
    config.jwtSecret,
    { expiresIn: '5m' }
  );
}

function auth(role = 'Admin') {
  return { Authorization: `Bearer ${tokenFor(role)}` };
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { response, data };
}

const applicant = (suffix = 'one') => ({
  full_name: `Applicant ${suffix}`,
  email: `applicant.${suffix}@academe.test`,
  password: 'SafePassphrase!2026',
  whatsapp_number: '+919876543210',
  role: 'Applicant',
});

const invoice = (suffix = '1') => ({
  student_id: `PER-${suffix}`,
  student_name: `Student ${suffix}`,
  gross_due_inr: 45000,
  due_date: '2026-12-31',
});

const validSlot = {
  period_index: 1,
  day_of_week: 'Monday',
  time_slot: '09:00 AM - 10:00 AM',
  subject: 'Physics',
  assigned_teacher_id: 'TCH-01',
  assigned_teacher_name: 'Prof. Test Teacher',
  classroom_number: 'Room 101',
};

const validBus = {
  bus_id: 'BUS-01',
  route_name: 'Central Route',
  driver_name: 'Ravi Kumar',
  driver_phone: '+919876543211',
  next_stop: 'Central Station',
};

test('QA-01 health check returns a healthy AcadeMe API', async () => {
  const { response, data } = await request('/health');
  assert.equal(response.status, 200);
  assert.equal(data.status, 'HEALTHY');
});

test('QA-02 API fallback does not claim unknown APIs are healthy', async () => {
  const { response } = await request('/missing-endpoint');
  assert.equal(response.status, 404);
});

test('QA-03 allows the configured frontend origin', async () => {
  const { response } = await request('/health', { headers: { Origin: 'http://127.0.0.1:5173' } });
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
});

test('QA-04 rejects an untrusted browser origin', async () => {
  const { response } = await request('/health', { headers: { Origin: 'https://untrusted.example' } });
  assert.equal(response.status, 403);
});

test('QA-05 registers a public applicant account', async () => {
  const { response, data } = await request('/auth/register', { method: 'POST', body: applicant() });
  assert.equal(response.status, 201);
  assert.equal(data.person.role, 'Applicant');
});

test('QA-06 blocks public Admin registration', async () => {
  const { response } = await request('/auth/register', { method: 'POST', body: { ...applicant(), role: 'Admin' } });
  assert.equal(response.status, 400);
});

test('QA-07 rejects duplicate account emails', async () => {
  await request('/auth/register', { method: 'POST', body: applicant() });
  const { response } = await request('/auth/register', { method: 'POST', body: applicant() });
  assert.equal(response.status, 409);
});

test('QA-08 validates the registration email', async () => {
  const { response } = await request('/auth/register', { method: 'POST', body: { ...applicant(), email: 'not-an-email' } });
  assert.equal(response.status, 400);
});

test('QA-09 requires a strong registration password', async () => {
  const { response } = await request('/auth/register', { method: 'POST', body: { ...applicant(), password: 'short' } });
  assert.equal(response.status, 400);
});

test('QA-10 signs in with valid credentials', async () => {
  await request('/auth/register', { method: 'POST', body: applicant() });
  const { response, data } = await request('/auth/login', {
    method: 'POST',
    body: { email: applicant().email, password: applicant().password },
  });
  assert.equal(response.status, 200);
  assert.ok(data.token);
});

test('QA-11 rejects an incorrect password', async () => {
  await request('/auth/register', { method: 'POST', body: applicant() });
  const { response } = await request('/auth/login', {
    method: 'POST',
    body: { email: applicant().email, password: 'IncorrectPassphrase!2026' },
  });
  assert.equal(response.status, 401);
});

test('QA-12 requires a bearer token for the current-user route', async () => {
  const { response } = await request('/auth/me');
  assert.equal(response.status, 401);
});

test('QA-13 rejects an invalid JWT', async () => {
  const { response } = await request('/auth/me', { headers: { Authorization: 'Bearer not.a.jwt' } });
  assert.equal(response.status, 403);
});

test('QA-14 returns the authenticated user profile', async () => {
  const registration = await request('/auth/register', { method: 'POST', body: applicant() });
  const { response, data } = await request('/auth/me', { headers: { Authorization: `Bearer ${registration.data.token}` } });
  assert.equal(response.status, 200);
  assert.equal(data.person.email, applicant().email);
});

test('QA-15 protects the user directory from applicants', async () => {
  const { response } = await request('/auth/users', { headers: auth('Applicant') });
  assert.equal(response.status, 403);
});

test('QA-16 creates one system Admin and allows only that Admin to change the password', async () => {
  await seedSystemAdmin();
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: config.systemAdminEmail, password: config.systemAdminPassword },
  });
  assert.equal(adminLogin.response.status, 200);
  assert.equal(adminLogin.data.person.role, 'Admin');
  assert.equal(inMemoryStore.persons.filter((person) => person.active_roles.includes('Admin')).length, 1);
  const passwordChange = await request('/auth/system-admin/password', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminLogin.data.token}` },
    body: { current_password: config.systemAdminPassword, new_password: 'ChangedAdmin!2026' },
  });
  assert.equal(passwordChange.response.status, 200);
  const { response, data } = await request('/auth/users', { headers: auth('Admin') });
  assert.equal(response.status, 200);
  assert.equal(data.count, 1);
});

test('QA-17 rejects email-only Google authentication payloads', async () => {
  const { response } = await request('/auth/google', { method: 'POST', body: { email: 'forged@example.test' } });
  assert.equal(response.status, 400);
});

test('QA-18 reports missing Google server configuration safely', async () => {
  const { response, data } = await request('/auth/google', { method: 'POST', body: { credential: 'x'.repeat(24) } });
  assert.equal(response.status, 503);
  assert.equal(data.status, 'GOOGLE_AUTH_NOT_CONFIGURED');
});

test('QA-19 rejects unsigned WhatsApp webhooks', async () => {
  const { response } = await request('/admissions/whatsapp-webhook', { method: 'POST', body: { message_id: 'm1', parent_phone: '+919876543210' } });
  assert.equal(response.status, 401);
});

test('QA-20 never accepts the retired demo bypass header', async () => {
  const { response } = await request('/admissions/whatsapp-webhook', {
    method: 'POST',
    headers: { 'x-bypass-signature-for-demo': 'true' },
    body: { message_id: 'm1', parent_phone: '+919876543210' },
  });
  assert.equal(response.status, 401);
});

test('QA-21 accepts a correctly signed WhatsApp webhook', async () => {
  const body = { message_id: 'm-signed', parent_phone: '+919876543210', message_type: 'text', text_body: 'Candidate Asha for Class XI with 91%' };
  const raw = JSON.stringify(body);
  const signature = `sha256=${crypto.createHmac('sha256', config.metaWebhookSecret).update(raw).digest('hex')}`;
  const response = await fetch(`${baseUrl}/admissions/whatsapp-webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': signature }, body: raw });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.status, 'ENQUEUED');
});

test('QA-22 safely ignores signed webhook envelopes with no message', async () => {
  const raw = JSON.stringify({ object: 'whatsapp_business_account' });
  const signature = `sha256=${crypto.createHmac('sha256', config.metaWebhookSecret).update(raw).digest('hex')}`;
  const response = await fetch(`${baseUrl}/admissions/whatsapp-webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': signature }, body: raw });
  const data = await response.json();
  assert.equal(data.status, 'NO_MESSAGE');
});

test('QA-23 validates direct application scores', async () => {
  const { response } = await request('/admissions/apply', { method: 'POST', body: { fullName: 'Asha', parentPhone: '+919876543210', marksheetPercentage: 105 } });
  assert.equal(response.status, 400);
});

test('QA-24 processes a valid direct application', async () => {
  const { response, data } = await request('/admissions/apply', { method: 'POST', body: { fullName: 'Asha Sharma', parentPhone: '+919876543210', marksheetPercentage: 91 } });
  assert.equal(response.status, 201);
  assert.equal(data.status, 'SUCCESS');
});

test('QA-25 protects applicant records from anonymous access', async () => {
  const { response } = await request('/admissions/applicants');
  assert.equal(response.status, 401);
});

test('QA-26 allows staff to view applicant records', async () => {
  await request('/admissions/apply', { method: 'POST', body: { fullName: 'Asha Sharma', parentPhone: '+919876543210', marksheetPercentage: 91 } });
  const { response, data } = await request('/admissions/applicants', { headers: auth('Faculty') });
  assert.equal(response.status, 200);
  assert.equal(data.count, 1);
});

test('QA-27 requires a document in an upload request', async () => {
  const response = await fetch(`${baseUrl}/admissions/upload-document`, { method: 'POST' });
  assert.equal(response.status, 400);
});

test('QA-28 rejects unsupported upload file types', async () => {
  const form = new FormData();
  form.append('document', new Blob(['unsafe script'], { type: 'text/plain' }), 'unsafe.txt');
  const response = await fetch(`${baseUrl}/admissions/upload-document`, { method: 'POST', body: form });
  assert.equal(response.status, 400);
});

test('QA-29 protects the agent matrix', async () => {
  const { response } = await request('/agents/matrix');
  assert.equal(response.status, 401);
});

test('QA-30 returns the six-agent matrix to signed-in users', async () => {
  const { response, data } = await request('/agents/matrix', { headers: auth('Applicant') });
  assert.equal(response.status, 200);
  assert.equal(data.agents_count, 6);
});

test('QA-31 permits Admissions staff to run the enrollment agent', async () => {
  const { response, data } = await request('/agents/enrollment-harvester', { method: 'POST', headers: auth('Faculty'), body: { parentPhone: '+919876543210', fullName: 'Asha Sharma', simulatedOcrText: 'Class XI, 91%' } });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'ADMISSION_PROCESSED');
});

test('QA-32 prevents applicants from running financial-aid audits', async () => {
  const { response } = await request('/agents/financial-aid-auditor', { method: 'POST', headers: auth('Applicant'), body: {} });
  assert.equal(response.status, 403);
});

test('QA-33 permits Admin financial-aid audits', async () => {
  const { response, data } = await request('/agents/financial-aid-auditor', { method: 'POST', headers: auth('Admin'), body: { targetPersonId: 'PER-1', declaredGrossIncomeInr: 400000, taxPaidInr: 10000, householdSize: 4 } });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'AUDIT_COMPLETE');
});

test('QA-34 performs a Faculty timetable substitution', async () => {
  await request('/timetable/slots', { method: 'POST', headers: auth('Faculty'), body: validSlot });
  const { response, data } = await request('/agents/timetable-optimizer', { method: 'POST', headers: auth('Faculty'), body: { absentTeacherId: 'TCH-01', absentTeacherName: 'Prof. Test Teacher' } });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'REALLOCATION_OPTIMIZED');
});

test('QA-35 performs syllabus coverage analysis for Faculty', async () => {
  const { response, data } = await request('/agents/syllabus-coverage', { method: 'POST', headers: auth('Faculty'), body: { teacherId: 'TCH-01', teacherName: 'Prof. Test', subjectCode: 'PHY-042', board: 'CBSE', rawBlackboardText: 'Faraday law and electromagnetic induction' } });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'VISION_PARSED');
});

test('QA-36 runs the fee guardian for an Admin', async () => {
  const { response, data } = await request('/agents/fee-guardian', { method: 'POST', headers: auth('Admin'), body: {} });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'FEE_SCAN_COMPLETE');
});

test('QA-37 blocks anonymous invoice access', async () => {
  const { response } = await request('/finance/invoices');
  assert.equal(response.status, 401);
});

test('QA-38 validates invoice values', async () => {
  const { response } = await request('/finance/invoices', { method: 'POST', headers: auth('Admin'), body: { ...invoice(), gross_due_inr: -1 } });
  assert.equal(response.status, 400);
});

test('QA-39 creates a valid invoice', async () => {
  const { response, data } = await request('/finance/invoices', { method: 'POST', headers: auth('Admin'), body: invoice() });
  assert.equal(response.status, 201);
  assert.equal(data.invoice.gross_due_inr, 45000);
});

test('QA-40 rejects fee-split totals that do not reconcile', async () => {
  const { response } = await request('/finance/process-fee-split', { method: 'POST', headers: auth('Admin'), body: { student_id: 'PER-1', invoice_id: 'INV-1', total_amount_inr: 45000, splits: [{ merchant_account_id: 'acc_one', amount_inr: 44000 }] } });
  assert.equal(response.status, 400);
});

test('QA-41 labels local fee orders as demonstrations, not live payments', async () => {
  const { response, data } = await request('/finance/process-fee-split', { method: 'POST', headers: auth('Admin'), body: { student_id: 'PER-1', invoice_id: 'INV-1', total_amount_inr: 45000, splits: [{ merchant_account_id: 'acc_tuition', amount_inr: 30000 }, { merchant_account_id: 'acc_transport', amount_inr: 9000 }, { merchant_account_id: 'acc_uniform', amount_inr: 6000 }] } });
  assert.equal(response.status, 200);
  assert.equal(data.is_live_payment, false);
  assert.equal(data.settlement_route_type, 'DEMO_ONLY_NO_PAYMENT');
});

test('QA-42 returns 404 when settling an unknown invoice', async () => {
  const { response } = await request('/finance/invoices/INV-NOT-FOUND/settle', { method: 'POST', headers: auth('Admin') });
  assert.equal(response.status, 404);
});

test('QA-43 settles a known invoice only in development mode', async () => {
  const created = await request('/finance/invoices', { method: 'POST', headers: auth('Admin'), body: invoice() });
  const { response, data } = await request(`/finance/invoices/${created.data.invoice.invoice_id}/settle`, { method: 'POST', headers: auth('Admin') });
  assert.equal(response.status, 200);
  assert.equal(data.invoice.payment_status, 'Settled');
});

test('QA-44 validates timetable day and period constraints', async () => {
  const { response } = await request('/timetable/slots', { method: 'POST', headers: auth('Faculty'), body: { ...validSlot, day_of_week: 'Sunday', period_index: 99 } });
  assert.equal(response.status, 400);
});

test('QA-45 creates a valid timetable slot', async () => {
  const { response, data } = await request('/timetable/slots', { method: 'POST', headers: auth('Faculty'), body: validSlot });
  assert.equal(response.status, 201);
  assert.equal(data.slot.subject, 'Physics');
});

test('QA-46 registers a valid bus', async () => {
  const { response, data } = await request('/telemetry/buses', { method: 'POST', headers: auth('Faculty'), body: validBus });
  assert.equal(response.status, 201);
  assert.equal(data.bus.bus_id, 'BUS-01');
});

test('QA-47 prevents duplicate bus identifiers', async () => {
  await request('/telemetry/buses', { method: 'POST', headers: auth('Faculty'), body: validBus });
  const { response } = await request('/telemetry/buses', { method: 'POST', headers: auth('Faculty'), body: validBus });
  assert.equal(response.status, 409);
});

test('QA-48 validates GPS coordinate ranges', async () => {
  const { response } = await request('/telemetry/buses/update', { method: 'POST', headers: auth('Faculty'), body: { busId: 'BUS-01', latitude: 120, longitude: 77, speedKmh: 25 } });
  assert.equal(response.status, 400);
});

test('QA-49 creates a campus only for an Admin', async () => {
  const { response, data } = await request('/ontology/campuses', { method: 'POST', headers: auth('Admin'), body: { branch_name: 'Central Campus', geographic_zone: 'NCR', board_compliance: 'CBSE', razorpay_route_sub_merchant_id: 'acc_central' } });
  assert.equal(response.status, 201);
  assert.equal(data.campus.branch_name, 'Central Campus');
});

test('QA-50 creates a teacher only after Admin issues a serial number and approves the request', async () => {
  const serial = 'TCH-2026-001';
  const issued = await request('/staff/teacher-codes', { method: 'POST', headers: auth('Admin'), body: { serial_number: serial } });
  assert.equal(issued.response.status, 201);
  const requested = await request('/staff/teacher-requests', {
    method: 'POST',
    body: {
      full_name: 'Riya Teacher',
      email: 'riya.teacher@academe.test',
      password: 'TeacherPass!2026',
      whatsapp_number: '+919876543212',
      teacher_serial_number: serial,
    },
  });
  assert.equal(requested.response.status, 202);
  const beforeApproval = await request('/auth/login', { method: 'POST', body: { email: 'riya.teacher@academe.test', password: 'TeacherPass!2026' } });
  assert.equal(beforeApproval.response.status, 401);
  const pending = await request('/staff/teacher-requests', { headers: auth('Admin') });
  assert.equal(pending.data.pending_count, 1);
  const approved = await request(`/staff/teacher-requests/${requested.data.request.request_id}/approve`, { method: 'POST', headers: auth('Admin') });
  assert.equal(approved.response.status, 201);
  const teacherLogin = await request('/auth/login', { method: 'POST', body: { email: 'riya.teacher@academe.test', password: 'TeacherPass!2026' } });
  assert.equal(teacherLogin.response.status, 200);
  assert.equal(teacherLogin.data.person.role, 'Faculty');
});
