import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Always resolve secrets from server/.env, regardless of the command's current directory.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

export const config = {
  nodeEnv,
  isProduction,
  port: process.env.PORT || 5000,
  // Development-only fallbacks keep local onboarding simple. Production fails fast below.
  jwtSecret: process.env.JWT_SECRET || 'academe_local_development_only_secret',
  metaWebhookSecret: process.env.META_WEBHOOK_SECRET || 'academe_local_webhook_secret',
  databaseUrl: process.env.DATABASE_URL || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  // The system has one bootstrap administrator. Production must supply its
  // own credentials instead of inheriting local development defaults.
  systemAdminEmail: process.env.SYSTEM_ADMIN_EMAIL || (isProduction ? '' : 'admin@gmail.com'),
  systemAdminPassword: process.env.SYSTEM_ADMIN_PASSWORD || (isProduction ? '' : 'admin@1234'),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  allowDemoPayments: !isProduction && process.env.ALLOW_DEMO_PAYMENTS !== 'false',
};

if (isProduction) {
  const missing = [
    !process.env.JWT_SECRET && 'JWT_SECRET',
    !process.env.META_WEBHOOK_SECRET && 'META_WEBHOOK_SECRET',
    !process.env.SYSTEM_ADMIN_EMAIL && 'SYSTEM_ADMIN_EMAIL',
    !process.env.SYSTEM_ADMIN_PASSWORD && 'SYSTEM_ADMIN_PASSWORD',
  ].filter(Boolean);

  if (missing.length) {
    throw new Error(`Missing required production environment variable(s): ${missing.join(', ')}`);
  }
}

