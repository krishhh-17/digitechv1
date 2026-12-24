import { Router } from 'express';
import { enquiryRateLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import {
  createEnquiryHandler,
  trackEnquiryHandler,
} from './enquiries.controller';
import {
  createEnquirySchema,
  trackEnquiryParamsSchema,
  trackEnquiryQuerySchema,
} from './enquiries.schema';

const router = Router();

router.post(
  '/',
  enquiryRateLimiter,
  validate({ body: createEnquirySchema }),
  createEnquiryHandler
);

router.get(
  '/track/:referenceId',
  enquiryRateLimiter,
  validate({
    params: trackEnquiryParamsSchema,
    query: trackEnquiryQuerySchema,
  }),
  trackEnquiryHandler
);

export const enquiriesRouter = router;
