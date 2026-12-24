import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { loginRateLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  sessionHandler,
} from './auth.controller';
import { loginBodySchema } from './auth.schema';

const router = Router();

router.post(
  '/login',
  loginRateLimiter,
  validate({ body: loginBodySchema }),
  loginHandler
);
router.post('/logout', logoutHandler);
router.get('/session', optionalAuth, sessionHandler);
router.get('/me', requireAuth, meHandler);

export const authRouter = router;
