import { Router, type NextFunction, type Request, type Response } from 'express';
import { env } from '../../config/env';
import {
  CUSTOMER_COOKIE_NAME,
  optionalCustomerAuth,
  requireCustomerAuth,
} from '../../middleware/customerAuth';
import { loginRateLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import {
  customerLoginSchema,
  customerRegisterSchema,
  customerUpdateProfileSchema,
  type CustomerLoginBody,
  type CustomerRegisterBody,
  type CustomerUpdateProfileBody,
} from './customerAuth.schema';
import {
  getCustomerProfileById,
  getMyEnquiries,
  getMyPayments,
  loginCustomer,
  registerCustomer,
  updateCustomerProfile,
} from './customerAuth.service';

const router = Router();

function setCustomerCookie(res: Response, token: string): void {
  res.cookie(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post(
  '/register',
  loginRateLimiter,
  validate({ body: customerRegisterSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await registerCustomer(req.body as CustomerRegisterBody);
      setCustomerCookie(res, result.token);
      res.status(201).json({ customer: result.customer });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  loginRateLimiter,
  validate({ body: customerLoginSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await loginCustomer(req.body as CustomerLoginBody);
      setCustomerCookie(res, result.token);
      res.status(200).json({ customer: result.customer });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie(CUSTOMER_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
  res.status(200).json({ ok: true });
});

router.get(
  '/session',
  optionalCustomerAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.customer) {
        res.status(200).json({ authenticated: false, customer: null });
        return;
      }
      const profile = await getCustomerProfileById(req.customer.id);
      res.status(200).json({ authenticated: true, customer: profile });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/me',
  requireCustomerAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await getCustomerProfileById(req.customer!.id);
      res.status(200).json({ customer: profile });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/me',
  requireCustomerAuth,
  validate({ body: customerUpdateProfileSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await updateCustomerProfile(
        req.customer!.id,
        req.body as CustomerUpdateProfileBody
      );
      res.status(200).json({ customer: profile });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/enquiries',
  requireCustomerAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await getMyEnquiries(req.customer!.email);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/payments',
  requireCustomerAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await getMyPayments(req.customer!.email);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
);

export const customerAuthRouter = router;
