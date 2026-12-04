import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { config } from '../config/env.js';
import { inMemoryStore } from '../config/database.js';

/**
 * Function-based Auth Controller
 * Handles secure registration and login for all institutional roles:
 * Admin, Faculty, Student, Applicant, Alumnus
 */

export const register = async (req, res, next) => {
  try {
    const { full_name, email, password, whatsapp_number, role = 'Applicant' } = req.body;

    // Check existing record
    const existing = inMemoryStore.persons.find((p) => p.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(409).json({
        status: 'CONFLICT',
        message: 'A person with this institutional email is already registered.',
      });
    }

    // Secure password hashing
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const person_id = `PER-${Math.floor(1000 + Math.random() * 9000)}`;
    const global_uuid = crypto.randomUUID();

    const newPerson = {
      person_id,
      global_uuid,
      full_name,
      primary_whatsapp: whatsapp_number,
      email: email.toLowerCase(),
      password_hash,
      associated_tenant_school_id: 'SCH-ENTERPRISE-01',
      active_roles: [role],
      calculated_affinity_weight: 0.75,
      created_at: new Date(),
    };

    inMemoryStore.persons.push(newPerson);

    // Issue JWT Token
    const token = jwt.sign(
      {
        person_id: newPerson.person_id,
        global_uuid: newPerson.global_uuid,
        email: newPerson.email,
        full_name: newPerson.full_name,
        role,
        active_roles: newPerson.active_roles,
      },
      config.jwtSecret,
      { expiresIn: '7d' }
    );

    // Audit log
    inMemoryStore.agentAuditLogs.unshift({
      log_id: `LOG-REG-${Date.now().toString().slice(-6)}`,
      agent_name: 'Authentication & Identity Engine',
      trigger_source: `User Registration (${role})`,
      action_taken: `Registered person ${newPerson.full_name} (${person_id}) with role :${role}`,
      status: 'SUCCESS',
      execution_latency_ms: 120,
      timestamp: new Date(),
    });

    res.status(201).json({
      status: 'SUCCESS',
      message: `Account created successfully with role :${role}`,
      token,
      person: {
        person_id: newPerson.person_id,
        global_uuid: newPerson.global_uuid,
        full_name: newPerson.full_name,
        email: newPerson.email,
        primary_whatsapp: newPerson.primary_whatsapp,
        role,
        active_roles: newPerson.active_roles,
        calculated_affinity_weight: newPerson.calculated_affinity_weight,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const person = inMemoryStore.persons.find((p) => p.email.toLowerCase() === email.toLowerCase());
    if (!person) {
      return res.status(401).json({
        status: 'UNAUTHORIZED',
        message: 'No registered person found with this email. Please register first.',
      });
    }

    if (!person.password_hash) {
      return res.status(401).json({
        status: 'UNAUTHORIZED',
        message: 'This account was created via Google Single Sign-On. Please use Google Login.',
      });
    }

    const isMatch = await bcrypt.compare(password, person.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        status: 'UNAUTHORIZED',
        message: 'Incorrect password. Authentication rejected.',
      });
    }

    const primaryRole = person.active_roles[0] || 'Applicant';

    const token = jwt.sign(
      {
        person_id: person.person_id,
        global_uuid: person.global_uuid,
        email: person.email,
        full_name: person.full_name,
        role: primaryRole,
        active_roles: person.active_roles,
      },
      config.jwtSecret,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      status: 'SUCCESS',
      message: 'Authenticated successfully.',
      token,
      person: {
        person_id: person.person_id,
        global_uuid: person.global_uuid,
        full_name: person.full_name,
        email: person.email,
        primary_whatsapp: person.primary_whatsapp,
        role: primaryRole,
        active_roles: person.active_roles,
        calculated_affinity_weight: person.calculated_affinity_weight,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const changeSystemAdminPassword = async (req, res, next) => {
  try {
    if (req.user.email?.toLowerCase() !== config.systemAdminEmail.toLowerCase()) {
      return res.status(403).json({ status: 'FORBIDDEN', message: 'Only the system administrator can change this password.' });
    }

    const administrator = inMemoryStore.persons.find(
      (person) => person.email.toLowerCase() === config.systemAdminEmail.toLowerCase()
    );
    if (!administrator) return res.status(404).json({ status: 'NOT_FOUND', message: 'System administrator account was not found.' });

    const passwordMatches = await bcrypt.compare(req.body.current_password, administrator.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ status: 'UNAUTHORIZED', message: 'Current password is incorrect.' });
    }

    administrator.password_hash = await bcrypt.hash(req.body.new_password, 10);
    inMemoryStore.agentAuditLogs.unshift({
      log_id: `LOG-ADMIN-PASSWORD-${Date.now().toString().slice(-6)}`,
      agent_name: 'Authentication & Identity Engine',
      trigger_source: 'System administrator password change',
      action_taken: 'System administrator changed the administrator password.',
      status: 'SUCCESS',
      execution_latency_ms: 80,
      timestamp: new Date(),
    });
    return res.status(200).json({ status: 'SUCCESS', message: 'Administrator password updated.' });
  } catch (error) {
    next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const { credential, role = 'Applicant' } = req.body;

    if (!config.googleClientId) {
      return res.status(503).json({
        status: 'GOOGLE_AUTH_NOT_CONFIGURED',
        message: 'Google sign-in is not configured. Set GOOGLE_CLIENT_ID on the server first.',
      });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ status: 'UNAUTHORIZED', message: 'Google credential verification failed.' });
    }

    const payload = await verifyRes.json();
    const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss);
    const verifiedEmail = payload.email_verified === 'true' || payload.email_verified === true;
    if (!validIssuer || !verifiedEmail || payload.aud !== config.googleClientId || !payload.email) {
      return res.status(401).json({ status: 'UNAUTHORIZED', message: 'Google credential claims are invalid.' });
    }

    const email = payload.email;
    const name = payload.name || payload.given_name || 'Google User';
    const avatar = payload.picture || null;

    let person = inMemoryStore.persons.find((p) => p.email.toLowerCase() === email.toLowerCase());

    if (!person) {
      const person_id = `PER-${Math.floor(1000 + Math.random() * 9000)}`;
      const global_uuid = crypto.randomUUID();

      person = {
        person_id,
        global_uuid,
        full_name: name || 'Google Verified User',
        primary_whatsapp: '+919999000000',
        email: email.toLowerCase(),
        password_hash: null,
        avatar_url: avatar || null,
        associated_tenant_school_id: 'SCH-ENTERPRISE-01',
        active_roles: [role],
        calculated_affinity_weight: 0.85,
        created_at: new Date(),
      };

      inMemoryStore.persons.push(person);
    } else if (avatar && !person.avatar_url) {
      person.avatar_url = avatar;
    }

    const primaryRole = person.active_roles[0] || role;

    const token = jwt.sign(
      {
        person_id: person.person_id,
        global_uuid: person.global_uuid,
        email: person.email,
        full_name: person.full_name,
        role: primaryRole,
        active_roles: person.active_roles,
      },
      config.jwtSecret,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      status: 'SUCCESS',
      auth_provider: 'Google Identity Services (OAuth 2.0)',
      token,
      person: {
        person_id: person.person_id,
        global_uuid: person.global_uuid,
        full_name: person.full_name,
        email: person.email,
        avatar_url: person.avatar_url,
        primary_whatsapp: person.primary_whatsapp,
        role: primaryRole,
        active_roles: person.active_roles,
        calculated_affinity_weight: person.calculated_affinity_weight,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const person = inMemoryStore.persons.find((p) => p.person_id === req.user.person_id);
    if (!person) {
      return res.status(404).json({ status: 'NOT_FOUND', message: 'Person node not found' });
    }

    res.status(200).json({
      status: 'SUCCESS',
      person: {
        person_id: person.person_id,
        global_uuid: person.global_uuid,
        full_name: person.full_name,
        email: person.email,
        primary_whatsapp: person.primary_whatsapp,
        active_roles: person.active_roles,
        calculated_affinity_weight: person.calculated_affinity_weight,
        created_at: person.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    res.status(200).json({
      status: 'SUCCESS',
      count: inMemoryStore.persons.length,
      users: inMemoryStore.persons.map((p) => ({
        person_id: p.person_id,
        full_name: p.full_name,
        email: p.email,
        primary_whatsapp: p.primary_whatsapp,
        active_roles: p.active_roles,
        calculated_affinity_weight: p.calculated_affinity_weight,
        created_at: p.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
};
