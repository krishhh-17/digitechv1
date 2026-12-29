import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  convertEnquiryHandler,
  createActivityHandler,
  createCustomerHandler,
  createDealHandler,
  deleteActivityHandler,
  deleteCustomerHandler,
  deleteDealHandler,
  getCrmOverviewHandler,
  getCustomerHandler,
  listActivitiesHandler,
  listCustomersHandler,
  listDealsHandler,
  syncCrmHandler,
  updateActivityHandler,
  updateCustomerHandler,
  updateDealHandler,
} from './crm.controller';
import {
  convertEnquirySchema,
  createActivitySchema,
  createCustomerSchema,
  createDealSchema,
  listActivitiesQuerySchema,
  listCustomersQuerySchema,
  listDealsQuerySchema,
  updateActivitySchema,
  updateCustomerSchema,
  updateDealSchema,
} from './crm.schema';

const router = Router();

router.use(requireAuth);

// Overview & backfill sync
router.get('/overview', requireRole('admin', 'editor'), getCrmOverviewHandler);
router.post('/sync', requireRole('admin'), syncCrmHandler);

// Convert Enquiry -> Customer + Deal
router.post(
  '/enquiries/:id/convert',
  requireRole('admin', 'editor'),
  validate({ body: convertEnquirySchema }),
  convertEnquiryHandler
);

// Customers
router.get(
  '/customers',
  requireRole('admin', 'editor'),
  validate({ query: listCustomersQuerySchema }),
  listCustomersHandler
);
router.get('/customers/:id', requireRole('admin', 'editor'), getCustomerHandler);
router.post(
  '/customers',
  requireRole('admin', 'editor'),
  validate({ body: createCustomerSchema }),
  createCustomerHandler
);
router.patch(
  '/customers/:id',
  requireRole('admin', 'editor'),
  validate({ body: updateCustomerSchema }),
  updateCustomerHandler
);
router.delete('/customers/:id', requireRole('admin'), deleteCustomerHandler);

// Deals
router.get(
  '/deals',
  requireRole('admin', 'editor'),
  validate({ query: listDealsQuerySchema }),
  listDealsHandler
);
router.post(
  '/deals',
  requireRole('admin', 'editor'),
  validate({ body: createDealSchema }),
  createDealHandler
);
router.patch(
  '/deals/:id',
  requireRole('admin', 'editor'),
  validate({ body: updateDealSchema }),
  updateDealHandler
);
router.delete('/deals/:id', requireRole('admin'), deleteDealHandler);

// Activities & Tasks
router.get(
  '/activities',
  requireRole('admin', 'editor'),
  validate({ query: listActivitiesQuerySchema }),
  listActivitiesHandler
);
router.post(
  '/activities',
  requireRole('admin', 'editor'),
  validate({ body: createActivitySchema }),
  createActivityHandler
);
router.patch(
  '/activities/:id',
  requireRole('admin', 'editor'),
  validate({ body: updateActivitySchema }),
  updateActivityHandler
);
router.delete('/activities/:id', requireRole('admin'), deleteActivityHandler);

export const crmRouter = router;
