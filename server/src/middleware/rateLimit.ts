import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { AppError } from './errorHandler';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export const loginRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many login attempts. Please try again in 15 minutes.'
      )
    );
  },
});

export const enquiryRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many enquiry submissions. Please try again in 15 minutes.'
      )
    );
  },
});

export const enquiryTrackRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many tracking requests. Please try again in 15 minutes.'
      )
    );
  },
});

export const paymentRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test' || process.env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many payment order requests. Please try again in 15 minutes.'
      )
    );
  },
});
