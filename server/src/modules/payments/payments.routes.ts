import { Router } from 'express';
import {
  enquiryTrackRateLimiter,
  paymentRateLimiter,
} from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import {
  createPaymentOrderHandler,
  getPaymentConfigHandler,
  getPaymentStatusHandler,
  simulateWebhookHandler,
} from './payments.controller';
import {
  createPaymentOrderSchema,
  paymentStatusParamsSchema,
  paymentStatusQuerySchema,
  simulateWebhookSchema,
} from './payments.schema';

const router = Router();

router.get('/config', getPaymentConfigHandler);

router.post(
  '/orders',
  paymentRateLimiter,
  validate({ body: createPaymentOrderSchema }),
  createPaymentOrderHandler
);

router.get(
  '/status/:referenceId',
  enquiryTrackRateLimiter,
  validate({
    params: paymentStatusParamsSchema,
    query: paymentStatusQuerySchema,
  }),
  getPaymentStatusHandler
);

router.post(
  '/simulate-webhook',
  validate({ body: simulateWebhookSchema }),
  simulateWebhookHandler
);

export const paymentsRouter = router;
