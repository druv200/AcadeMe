import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { config } from '../config/env.js';
import { inMemoryStore } from '../config/database.js';

export async function seedSystemAdmin() {
  if (!config.systemAdminEmail || !config.systemAdminPassword) return null;

  const existing = inMemoryStore.persons.find(
    (person) => person.email.toLowerCase() === config.systemAdminEmail.toLowerCase()
  );
  if (existing) return existing;

  const administrator = {
    person_id: 'SYSTEM-ADMIN-01',
    global_uuid: crypto.randomUUID(),
    full_name: 'System Administrator',
    primary_whatsapp: '+919900000000',
    email: config.systemAdminEmail.toLowerCase(),
    password_hash: await bcrypt.hash(config.systemAdminPassword, 10),
    associated_tenant_school_id: 'SCH-ENTERPRISE-01',
    active_roles: ['Admin'],
    calculated_affinity_weight: 1,
    created_at: new Date(),
    is_system_administrator: true,
  };

  inMemoryStore.persons.push(administrator);
  return administrator;
}
