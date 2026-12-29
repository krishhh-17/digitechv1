import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { Customer } from '../models/Customer';
import { AppError } from './errorHandler';

export const CUSTOMER_COOKIE_NAME = 'digitech_customer_token';

export interface AuthenticatedCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
}

interface CustomerJwtPayload {
  sub?: string;
  email?: string;
  kind?: string;
}

declare global {
  namespace Express {
    interface Request {
      customer?: AuthenticatedCustomer;
    }
  }
}

function extractCustomerToken(req: Request): string | null {
  const cookieToken = req.cookies?.[CUSTOMER_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  return null;
}

export async function requireCustomerAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractCustomerToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Please sign in to your account');
    }

    let payload: CustomerJwtPayload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as CustomerJwtPayload;
    } catch {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired session');
    }

    if (
      payload.kind !== 'customer' ||
      !payload.sub ||
      !Types.ObjectId.isValid(payload.sub)
    ) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid customer session');
    }

    const customer = await Customer.findById(payload.sub)
      .select('name email phone companyName status')
      .lean();

    if (!customer || customer.status === 'inactive') {
      throw new AppError(401, 'UNAUTHORIZED', 'Account is inactive or not found');
    }

    req.customer = {
      id: String(customer._id),
      name: customer.name,
      email: customer.email,
      phone: customer.phone ?? '',
      companyName: customer.companyName ?? '',
    };

    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalCustomerAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractCustomerToken(req);
    if (!token) {
      next();
      return;
    }

    const payload = jwt.verify(token, env.JWT_SECRET) as CustomerJwtPayload;
    if (
      payload.kind !== 'customer' ||
      !payload.sub ||
      !Types.ObjectId.isValid(payload.sub)
    ) {
      next();
      return;
    }

    const customer = await Customer.findById(payload.sub)
      .select('name email phone companyName status')
      .lean();

    if (customer && customer.status !== 'inactive') {
      req.customer = {
        id: String(customer._id),
        name: customer.name,
        email: customer.email,
        phone: customer.phone ?? '',
        companyName: customer.companyName ?? '',
      };
    }
  } catch {
    // Treat invalid/expired token as signed-out guest
  }
  next();
}
