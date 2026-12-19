import { Router, type NextFunction, type Request, type Response } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  getOrCreateSiteContent,
  updateSiteContent,
  updateSiteContentSchema,
  type UpdateSiteContentBody,
} from '../content/content.routes';
import { getSystemDiagnostics } from './diagnostics.service';
import {
  createCategoryHandler,
  createProductHandler,
  createUserHandler,
  deleteCategoryHandler,
  deleteEnquiryHandler,
  deleteProductHandler,
  deleteUserHandler,
  exportEnquiriesCsvHandler,
  getCategoryHandler,
  getDashboardHandler,
  getEnquiryHandler,
  getPaymentHandler,
  getProductHandler,
  listCategoriesHandler,
  listEnquiriesHandler,
  listPaymentsHandler,
  listProductsHandler,
  listUsersHandler,
  updateCategoryHandler,
  updateEnquiryHandler,
  updateProductHandler,
  updateUserHandler,
} from './admin.controller';
import {
  adminCreateCategorySchema,
  adminCreateProductSchema,
  adminCreateUserSchema,
  adminExportEnquiriesQuerySchema,
  adminListEnquiriesQuerySchema,
  adminListPaymentsQuerySchema,
  adminListProductsQuerySchema,
  adminUpdateCategorySchema,
  adminUpdateEnquirySchema,
  adminUpdateProductSchema,
  adminUpdateUserSchema,
} from './admin.schema';

const router = Router();

router.use(requireAuth);

// Dashboard
router.get('/dashboard', requireRole('admin', 'editor'), getDashboardHandler);

// System, Middleware & Controller Diagnostics
router.get(
  '/diagnostics',
  requireRole('admin'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await getSystemDiagnostics();
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
);

// Site Content CMS
router.get(
  '/content',
  requireRole('admin', 'editor'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await getOrCreateSiteContent();
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
);
router.patch(
  '/content',
  requireRole('admin'),
  validate({ body: updateSiteContentSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await updateSiteContent(req.body as UpdateSiteContentBody);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
);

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
router.get(
  '/categories/:id',
  requireRole('admin', 'editor'),
  getCategoryHandler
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
router.delete('/enquiries/:id', requireRole('admin'), deleteEnquiryHandler);

// Users (Admin & Staff management)
router.get('/users', requireRole('admin', 'editor'), listUsersHandler);
router.post(
  '/users',
  requireRole('admin'),
  validate({ body: adminCreateUserSchema }),
  createUserHandler
);
router.patch(
  '/users/:id',
  requireRole('admin'),
  validate({ body: adminUpdateUserSchema }),
  updateUserHandler
);
router.delete('/users/:id', requireRole('admin'), deleteUserHandler);

// Payments
router.get(
  '/payments',
  requireRole('admin', 'editor'),
  validate({ query: adminListPaymentsQuerySchema }),
  listPaymentsHandler
);
router.get(
  '/payments/:id',
  requireRole('admin', 'editor'),
  getPaymentHandler
);

export const adminRouter = router;
