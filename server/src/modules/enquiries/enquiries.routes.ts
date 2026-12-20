import { Router } from 'express';
import { enquiryRateLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { createEnquiryHandler } from './enquiries.controller';
import { createEnquirySchema } from './enquiries.schema';

const router = Router();

router.post(
  '/',
  enquiryRateLimiter,
  validate({ body: createEnquirySchema }),
  createEnquiryHandler
);

export const enquiriesRouter = router;
