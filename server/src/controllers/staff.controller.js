import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { inMemoryStore } from '../config/database.js';

const normaliseSerialNumber = (value) => value.trim().toUpperCase();

const addAuditLog = (triggerSource, actionTaken) => {
  inMemoryStore.agentAuditLogs.unshift({
    log_id: `LOG-STAFF-${Date.now().toString().slice(-6)}`,
    agent_name: 'Staff Access Authority',
    trigger_source: triggerSource,
    action_taken: actionTaken,
    status: 'SUCCESS',
    execution_latency_ms: 35,
    timestamp: new Date(),
  });
};

export const createTeacherAccessCode = (req, res, next) => {
  try {
    const serial_number = normaliseSerialNumber(req.body.serial_number);
    if (inMemoryStore.teacherAccessCodes.some((code) => code.serial_number === serial_number)) {
      return res.status(409).json({ status: 'CONFLICT', message: 'That teacher serial number already exists.' });
    }

    const code = {
      code_id: `TCODE-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      serial_number,
      status: 'AVAILABLE',
      created_by_person_id: req.user.person_id,
      created_at: new Date(),
    };
    inMemoryStore.teacherAccessCodes.unshift(code);
    addAuditLog('Admin teacher serial issue', `Issued teacher serial number ${serial_number}.`);
    return res.status(201).json({ status: 'SUCCESS', message: 'Teacher serial number is ready to share.', code });
  } catch (error) {
    next(error);
  }
};

export const getTeacherAccessCodes = (req, res, next) => {
  try {
    return res.status(200).json({ status: 'SUCCESS', codes: inMemoryStore.teacherAccessCodes });
  } catch (error) {
    next(error);
  }
};

export const requestTeacherAccount = async (req, res, next) => {
  try {
    const { full_name, email, password, whatsapp_number, teacher_serial_number } = req.body;
    const normalisedEmail = email.toLowerCase();
    const serialNumber = normaliseSerialNumber(teacher_serial_number);
    const code = inMemoryStore.teacherAccessCodes.find((item) => item.serial_number === serialNumber);

    if (!code || code.status !== 'AVAILABLE') {
      return res.status(400).json({ status: 'INVALID_TEACHER_SERIAL', message: 'This teacher serial number is invalid or has already been used.' });
    }
    if (inMemoryStore.persons.some((person) => person.email.toLowerCase() === normalisedEmail)) {
      return res.status(409).json({ status: 'CONFLICT', message: 'An account with this email already exists.' });
    }
    if (inMemoryStore.teacherRegistrationRequests.some((request) => request.email === normalisedEmail && request.status === 'PENDING')) {
      return res.status(409).json({ status: 'CONFLICT', message: 'A teacher approval request for this email is already waiting.' });
    }

    const request = {
      request_id: `TREQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      full_name,
      email: normalisedEmail,
      primary_whatsapp: whatsapp_number,
      password_hash: await bcrypt.hash(password, 10),
      teacher_serial_number: serialNumber,
      status: 'PENDING',
      requested_at: new Date(),
    };
    code.status = 'PENDING_APPROVAL';
    code.request_id = request.request_id;
    inMemoryStore.teacherRegistrationRequests.unshift(request);
    addAuditLog('Teacher account request', `${full_name} requested teacher access with serial ${serialNumber}.`);

    return res.status(202).json({
      status: 'PENDING_ADMIN_APPROVAL',
      message: 'Your request was sent to the administrator. You can sign in after it is approved.',
      request: { request_id: request.request_id, status: request.status },
    });
  } catch (error) {
    next(error);
  }
};

export const getTeacherRegistrationRequests = (req, res, next) => {
  try {
    const requests = inMemoryStore.teacherRegistrationRequests.map(({ password_hash, ...request }) => request);
    return res.status(200).json({
      status: 'SUCCESS',
      pending_count: requests.filter((request) => request.status === 'PENDING').length,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

export const approveTeacherRegistrationRequest = (req, res, next) => {
  try {
    const request = inMemoryStore.teacherRegistrationRequests.find((item) => item.request_id === req.params.request_id);
    if (!request) return res.status(404).json({ status: 'NOT_FOUND', message: 'Teacher request not found.' });
    if (request.status !== 'PENDING') return res.status(409).json({ status: 'CONFLICT', message: 'This request has already been reviewed.' });
    if (inMemoryStore.persons.some((person) => person.email === request.email)) {
      return res.status(409).json({ status: 'CONFLICT', message: 'An account with this email already exists.' });
    }

    const code = inMemoryStore.teacherAccessCodes.find((item) => item.serial_number === request.teacher_serial_number);
    if (!code || code.status !== 'PENDING_APPROVAL' || code.request_id !== request.request_id) {
      return res.status(409).json({ status: 'CONFLICT', message: 'Teacher serial number is no longer available for this request.' });
    }

    const teacher = {
      person_id: `TCH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      global_uuid: crypto.randomUUID(),
      full_name: request.full_name,
      primary_whatsapp: request.primary_whatsapp,
      email: request.email,
      password_hash: request.password_hash,
      associated_tenant_school_id: 'SCH-ENTERPRISE-01',
      active_roles: ['Faculty'],
      calculated_affinity_weight: 0.8,
      created_at: new Date(),
      approved_by_person_id: req.user.person_id,
    };
    inMemoryStore.persons.push(teacher);
    request.status = 'APPROVED';
    request.approved_at = new Date();
    request.approved_by_person_id = req.user.person_id;
    code.status = 'USED';
    code.approved_at = new Date();
    addAuditLog('Admin approved teacher', `Created teacher account for ${teacher.full_name} using serial ${code.serial_number}.`);

    return res.status(201).json({
      status: 'TEACHER_ACCOUNT_CREATED',
      message: 'Teacher account approved and created.',
      teacher: { person_id: teacher.person_id, full_name: teacher.full_name, email: teacher.email, role: 'Faculty' },
    });
  } catch (error) {
    next(error);
  }
};

export const rejectTeacherRegistrationRequest = (req, res, next) => {
  try {
    const request = inMemoryStore.teacherRegistrationRequests.find((item) => item.request_id === req.params.request_id);
    if (!request) return res.status(404).json({ status: 'NOT_FOUND', message: 'Teacher request not found.' });
    if (request.status !== 'PENDING') return res.status(409).json({ status: 'CONFLICT', message: 'This request has already been reviewed.' });

    const code = inMemoryStore.teacherAccessCodes.find((item) => item.serial_number === request.teacher_serial_number);
    if (code?.request_id === request.request_id) {
      code.status = 'AVAILABLE';
      delete code.request_id;
    }
    request.status = 'REJECTED';
    request.reviewed_at = new Date();
    request.reviewed_by_person_id = req.user.person_id;
    addAuditLog('Admin rejected teacher request', `Rejected teacher request for ${request.full_name}.`);
    return res.status(200).json({ status: 'REJECTED', message: 'Teacher request rejected; the serial number can be used again.' });
  } catch (error) {
    next(error);
  }
};
