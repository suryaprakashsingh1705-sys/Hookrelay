import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  TEST_DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(8, 'JWT_SECRET must be at least 8 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  PUBLIC_BASE_URL: z.string().default('http://localhost:5000'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z
    .string()
    .optional()
    .default('http://localhost:5000/api/auth/google/callback'),
  UPLOAD_DIRECTORY: z.string().optional().default('./uploads'),
  ALLOW_LOCAL_DESTINATIONS: z.string().optional().default('false'),
  SUPPORT_EMAIL: z.string().optional().default(''),
  SUPPORT_PHONE: z.string().optional().default(''),
  SUPPORT_AVAILABILITY: z.string().optional().default(''),
});

const resolvedNodeEnv =
  process.env.VITEST === 'true' ? 'test' : process.env.NODE_ENV ?? 'development';

const parsed = envSchema.safeParse({
  PORT: process.env.PORT ?? 5000,
  NODE_ENV: resolvedNodeEnv,
  DATABASE_URL:
    process.env.DATABASE_URL ??
    'postgresql://hookrelay:hookrelay_dev_password@localhost:5432/hookrelay_db?schema=public',
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
  JWT_SECRET: process.env.JWT_SECRET ?? 'hookrelay_dev_jwt_secret_change_in_production_2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  FRONTEND_URL: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL ?? 'http://localhost:5000',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ?? '',
  GOOGLE_CALLBACK_URL:
    process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:5000/api/auth/google/callback',
  UPLOAD_DIRECTORY: process.env.UPLOAD_DIRECTORY ?? './uploads',
  ALLOW_LOCAL_DESTINATIONS: process.env.ALLOW_LOCAL_DESTINATIONS ?? 'false',
  SUPPORT_EMAIL: process.env.SUPPORT_EMAIL ?? '',
  SUPPORT_PHONE: process.env.SUPPORT_PHONE ?? '',
  SUPPORT_AVAILABILITY: process.env.SUPPORT_AVAILABILITY ?? '',
});

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  databaseUrl:
    parsed.data.NODE_ENV === 'test' && parsed.data.TEST_DATABASE_URL
      ? parsed.data.TEST_DATABASE_URL
      : parsed.data.DATABASE_URL,
  redisUrl: parsed.data.REDIS_URL,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
  frontendUrl: parsed.data.FRONTEND_URL,
  publicBaseUrl: parsed.data.PUBLIC_BASE_URL,
  googleClientId: parsed.data.GOOGLE_CLIENT_ID.trim(),
  googleClientSecret: parsed.data.GOOGLE_CLIENT_SECRET.trim(),
  googleCallbackUrl: parsed.data.GOOGLE_CALLBACK_URL.trim(),
  uploadDirectory: path.resolve(process.cwd(), parsed.data.UPLOAD_DIRECTORY),
  allowLocalDestinations: parsed.data.ALLOW_LOCAL_DESTINATIONS === 'true',
  supportEmail: parsed.data.SUPPORT_EMAIL.trim(),
  supportPhone: parsed.data.SUPPORT_PHONE.trim(),
  supportAvailability: parsed.data.SUPPORT_AVAILABILITY.trim(),
  isGoogleOAuthConfigured: Boolean(
    parsed.data.GOOGLE_CLIENT_ID.trim() && parsed.data.GOOGLE_CLIENT_SECRET.trim()
  ),
};
