import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { User, type UserRole } from '../models/User';
import { AppError } from './errorHandler';

export const AUTH_COOKIE_NAME = 'digitech_token';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface JwtPayloadShape {
  sub?: string;
  email?: string;
  role?: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.length > 7) {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }

    let payload: JwtPayloadShape;
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as JwtPayloadShape;
    } catch {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Invalid or expired authentication token'
      );
    }

    if (!payload.sub || !Types.ObjectId.isValid(payload.sub)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token');
    }

    const user = await User.findById(payload.sub)
      .select('name email role isActive')
      .lean();

    if (!user || user.isActive !== true) {
      throw new AppError(
        401,
        'UNAUTHORIZED',
        'Account is inactive or does not exist'
      );
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }

    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayloadShape;
    if (!payload.sub || !Types.ObjectId.isValid(payload.sub)) {
      next();
      return;
    }

    const user = await User.findById(payload.sub)
      .select('name email role isActive')
      .lean();

    if (user && user.isActive === true) {
      req.user = {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
      };
    }
  } catch {
    // Treat invalid/expired token as anonymous session
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action'
        )
      );
      return;
    }

    next();
  };
}
