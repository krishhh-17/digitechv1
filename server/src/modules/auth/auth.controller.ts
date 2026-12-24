import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../../config/env';
import { AUTH_COOKIE_NAME } from '../../middleware/auth';
import { AppError } from '../../middleware/errorHandler';
import type { LoginBody } from './auth.schema';
import { getUserProfile, loginWithPassword } from './auth.service';

function parseDurationToMs(expr: string): number {
  const trimmed = expr.trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)$/i.exec(trimmed);
  if (!match) {
    const asNum = Number(trimmed);
    if (!Number.isNaN(asNum) && asNum > 0) {
      return asNum * 1000;
    }
    return 24 * 60 * 60 * 1000;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  switch (unit) {
    case 'ms':
      return value;
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
    default:
      return value * 24 * 60 * 60 * 1000;
  }
}

function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  };
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as LoginBody;
    const { token, user } = await loginWithPassword(body.email, body.password);

    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getAuthCookieOptions(),
      maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
    });

    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export function logoutHandler(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  res.status(200).json({ ok: true });
}

export async function sessionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(200).json({ authenticated: false, user: null });
      return;
    }
    const user = await getUserProfile(req.user.id);
    res.status(200).json({ authenticated: true, user });
  } catch (err) {
    next(err);
  }
}

export async function meHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const user = await getUserProfile(req.user.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
