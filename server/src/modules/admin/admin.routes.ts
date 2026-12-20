import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createCategoryHandler,
  createProductHandler,
  deleteCategoryHandler,
  deleteProductHandler,
  exportEnquiriesCsvHandler,
  getDashboardHandler,
  getEnquiryHandler,
  getProductHandler,
  listCategoriesHandler,
  listEnquiriesHandler,
  listProductsHandler,
  updateCategoryHandler,
  updateEnquiryHandler,
  updateProductHandler,
} from './admin.controller';
import {
  adminCreateCategorySchema,
  adminCreateProductSchema,
  adminExportEnquiriesQuerySchema,
  adminListEnquiriesQuerySchema,
  adminListProductsQuerySchema,
  adminUpdateCategorySchema,
  adminUpdateEnquirySchema,
  adminUpdateProductSchema,
} from './admin.schema';

const router = Router();

router.use(requireAuth);

// Dashboard
router.get('/dashboard', requireRole('admin', 'editor'), getDashboardHandler);

// Products
router.get(
  '/products',
  requireRole('admin', 'editor'),
  validate({ query: adminListProductsQuerySchema }),
  listProductsHandler
);
router.get(
  '/products/:id',
  requireRole('admin', 'editor'),
  getProductHandler
);
router.post(
  '/products',
  requireRole('admin', 'editor'),
  validate({ body: adminCreateProductSchema }),
  createProductHandler
);
router.patch(
  '/products/:id',
  requireRole('admin', 'editor'),
  validate({ body: adminUpdateProductSchema }),
  updateProductHandler
);
router.delete('/products/:id', requireRole('admin'), deleteProductHandler);

// Categories
router.get(
  '/categories',
  requireRole('admin', 'editor'),
  listCategoriesHandler
);
router.post(
  '/categories',
  requireRole('admin'),
  validate({ body: adminCreateCategorySchema }),
  createCategoryHandler
);
router.patch(
  '/categories/:id',
  requireRole('admin'),
  validate({ body: adminUpdateCategorySchema }),
  updateCategoryHandler
);
router.delete('/categories/:id', requireRole('admin'), deleteCategoryHandler);

// Enquiries (export MUST be registered before /:id)
router.get(
  '/enquiries',
  requireRole('admin', 'editor'),
  validate({ query: adminListEnquiriesQuerySchema }),
  listEnquiriesHandler
);
router.get(
  '/enquiries/export',
  requireRole('admin'),
  validate({ query: adminExportEnquiriesQuerySchema }),
  exportEnquiriesCsvHandler
);
router.get(
  '/enquiries/:id',
  requireRole('admin', 'editor'),
  getEnquiryHandler
);
router.patch(
  '/enquiries/:id',
  requireRole('admin', 'editor'),
  validate({ body: adminUpdateEnquirySchema }),
  updateEnquiryHandler
);

export const adminRouter = router;
