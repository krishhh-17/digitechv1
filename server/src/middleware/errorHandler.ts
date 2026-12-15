import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: unknown[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details: unknown[] = []
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
      details: [],
    },
  });
}

interface MongoLikeError {
  name?: string;
  code?: number | string;
  type?: string;
  status?: number;
  statusCode?: number;
  message?: string;
  path?: string;
  keyPattern?: Record<string, unknown>;
  errors?: Record<string, { path?: string; message?: string }>;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.errors.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  const errObj = (err && typeof err === 'object' ? err : {}) as MongoLikeError;

  if (
    errObj.type === 'entity.too.large' ||
    errObj.status === 413 ||
    errObj.statusCode === 413
  ) {
    res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds the 1 MB limit',
        details: [],
      },
    });
    return;
  }

  if (errObj.type === 'entity.parse.failed') {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON_PAYLOAD',
        message: 'Malformed JSON request body',
        details: [],
      },
    });
    return;
  }

  if (errObj.name === 'MulterError') {
    const isSizeError = errObj.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      error: {
        code: isSizeError ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR',
        message: isSizeError
          ? 'Uploaded file exceeds the 5 MB size limit'
          : errObj.message || 'File upload failed',
        details: [],
      },
    });
    return;
  }

  if (errObj.name === 'ValidationError' && errObj.errors) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Database validation failed',
        details: Object.values(errObj.errors).map((item) => ({
          path: item.path ?? '',
          message: item.message ?? 'Invalid value',
        })),
      },
    });
    return;
  }

  if (errObj.name === 'CastError') {
    res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: `Invalid identifier for ${errObj.path || 'resource'}`,
        details: [],
      },
    });
    return;
  }

  if (errObj.code === 11000) {
    const keys = Object.keys(errObj.keyPattern ?? {});
    const fieldLabel = keys.length > 0 ? keys.join(', ') : 'unique field';
    res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: `A record with the same ${fieldLabel} already exists`,
        details: keys.map((key) => ({ path: key, message: 'Must be unique' })),
      },
    });
    return;
  }

  const fallbackMessage =
    process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error';

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: fallbackMessage,
      details: [],
    },
  });
}
