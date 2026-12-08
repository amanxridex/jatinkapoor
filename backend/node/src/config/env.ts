import dotenv from 'dotenv';
import path from 'path';

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  port: Number(process.env.NODE_PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  fastapiBaseUrl: process.env.FASTAPI_BASE_URL || 'http://127.0.0.1:8000',
  internalServiceSecret: process.env.INTERNAL_SERVICE_SECRET || 'dev-internal-secret-change-me',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  defaultCurrency: (process.env.DEFAULT_CURRENCY || 'cad').toLowerCase(),
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'Jatin Kapoor Consulting <consult@jatinkapoor.example>',
  adminNotificationEmail: process.env.ADMIN_NOTIFICATION_EMAIL || 'admin@jatinkapoor.example',
};
