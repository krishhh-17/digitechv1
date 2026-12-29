import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const TEST_JWT_FALLBACK = 'digitech-test-jwt-secret-min-16-chars';

const baseEnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().trim().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('1d'),
  CORS_ORIGIN: z.string().trim().default('http://localhost:3000'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
  CLOUDINARY_API_KEY: z.string().trim().optional(),
  CLOUDINARY_API_SECRET: z.string().trim().optional(),
  RAZORPAY_KEY_ID: z.string().trim().optional(),
  RAZORPAY_KEY_SECRET: z.string().trim().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().trim().optional(),
  RAZORPAY_CURRENCY: z.preprocess(
    (val) => {
      if (typeof val !== 'string') return val;
      const trimmed = val.trim().toUpperCase();
      return trimmed === '' ? undefined : trimmed;
    },
    z.enum(['USD', 'INR']).default('USD')
  ),
  ADMIN_SEED_EMAIL: z.string().trim().email().default('admin@digitech.local'),
  ADMIN_SEED_PASSWORD: z.string().optional(),
  FIREBASE_PROJECT_ID: z.string().trim().optional(),
});

export interface EnvConfig {
  PORT: number;
  NODE_ENV: 'development' | 'test' | 'production';
  MONGODB_URI?: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CORS_ORIGIN: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  RAZORPAY_CURRENCY: 'USD' | 'INR';
  ADMIN_SEED_EMAIL: string;
  ADMIN_SEED_PASSWORD?: string;
  FIREBASE_PROJECT_ID?: string;
}

export function parseEnv(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const parsed = baseEnvSchema.parse(rawEnv);
  const isTest = parsed.NODE_ENV === 'test';

  const mongodbUri = parsed.MONGODB_URI && parsed.MONGODB_URI.length > 0 ? parsed.MONGODB_URI : undefined;
  if (!isTest && !mongodbUri) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI'],
        message: 'MONGODB_URI is required when NODE_ENV is development or production',
      },
    ]);
  }

  let jwtSecret = parsed.JWT_SECRET?.trim();
  if (!jwtSecret) {
    if (isTest) {
      jwtSecret = TEST_JWT_FALLBACK;
    } else {
      throw new z.ZodError([
        {
          code: z.ZodIssueCode.custom,
          path: ['JWT_SECRET'],
          message: 'JWT_SECRET is required and must be at least 16 characters',
        },
      ]);
    }
  }

  if (jwtSecret.length < 16) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.too_small,
        minimum: 16,
        type: 'string',
        inclusive: true,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must be at least 16 characters long',
      },
    ]);
  }

  return {
    PORT: parsed.PORT,
    NODE_ENV: parsed.NODE_ENV,
    MONGODB_URI: mongodbUri,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: parsed.JWT_EXPIRES_IN,
    CORS_ORIGIN: parsed.CORS_ORIGIN,
    CLOUDINARY_CLOUD_NAME: parsed.CLOUDINARY_CLOUD_NAME || undefined,
    CLOUDINARY_API_KEY: parsed.CLOUDINARY_API_KEY || undefined,
    CLOUDINARY_API_SECRET: parsed.CLOUDINARY_API_SECRET || undefined,
    RAZORPAY_KEY_ID: parsed.RAZORPAY_KEY_ID || undefined,
    RAZORPAY_KEY_SECRET: parsed.RAZORPAY_KEY_SECRET || undefined,
    RAZORPAY_WEBHOOK_SECRET: parsed.RAZORPAY_WEBHOOK_SECRET || undefined,
    RAZORPAY_CURRENCY: parsed.RAZORPAY_CURRENCY,
    ADMIN_SEED_EMAIL: parsed.ADMIN_SEED_EMAIL,
    ADMIN_SEED_PASSWORD: parsed.ADMIN_SEED_PASSWORD || undefined,
    FIREBASE_PROJECT_ID: parsed.FIREBASE_PROJECT_ID || undefined,
  };
}

export const env: EnvConfig = parseEnv(process.env);

export function isPlaceholderOrEmpty(value?: string): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return true;
  if (/^<[^>]+>$/.test(trimmed)) return true;
  if (/^(your_|change-this|placeholder)/i.test(trimmed)) return true;
  return false;
}

export function isCloudinaryConfigured(config: EnvConfig = env): boolean {
  return (
    !isPlaceholderOrEmpty(config.CLOUDINARY_CLOUD_NAME) &&
    !isPlaceholderOrEmpty(config.CLOUDINARY_API_KEY) &&
    !isPlaceholderOrEmpty(config.CLOUDINARY_API_SECRET)
  );
}

export function isFirebaseConfigured(config: EnvConfig = env): boolean {
  return !isPlaceholderOrEmpty(config.FIREBASE_PROJECT_ID);
}

export function getCorsOrigins(): string[] {
  const origins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (env.FIREBASE_PROJECT_ID && !isPlaceholderOrEmpty(env.FIREBASE_PROJECT_ID)) {
    const webAppOrigin = `https://${env.FIREBASE_PROJECT_ID}.web.app`;
    const firebaseAppOrigin = `https://${env.FIREBASE_PROJECT_ID}.firebaseapp.com`;
    if (!origins.includes(webAppOrigin)) origins.push(webAppOrigin);
    if (!origins.includes(firebaseAppOrigin)) origins.push(firebaseAppOrigin);
  }

  return origins;
}
