import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, getCorsOrigins } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { adminRouter } from './modules/admin/admin.routes';
import { authRouter } from './modules/auth/auth.routes';
import { categoriesRouter } from './modules/categories/categories.routes';
import { contentRouter } from './modules/content/content.routes';
import { crmRouter } from './modules/crm/crm.routes';
import { customerAuthRouter } from './modules/customer-auth/customerAuth.routes';
import { enquiriesRouter } from './modules/enquiries/enquiries.routes';
import { healthRouter } from './modules/health/health.routes';
import { paymentsWebhookHandler } from './modules/payments/payments.controller';
import { paymentsRouter } from './modules/payments/payments.routes';
import { productsRouter } from './modules/products/products.routes';
import { uploadsRouter } from './modules/uploads/uploads.routes';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: getCorsOrigins(),
      credentials: true,
    })
  );

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Raw body parser for Razorpay webhook HMAC verification MUST precede express.json()
  app.post(
    '/api/v1/payments/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    paymentsWebhookHandler
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Root & health aliases for platform probes / local diagnostics
  app.get('/', (_req, res) => {
    res.status(200).json({
      name: 'DigiTech API',
      version: 'v1',
      status: 'ok',
      baseUrl: '/api/v1',
      endpoints: {
        health: '/api/v1/health',
        products: '/api/v1/products',
        categories: '/api/v1/categories',
        content: '/api/v1/content',
        enquiries: '/api/v1/enquiries',
        payments: '/api/v1/payments',
        auth: '/api/v1/auth',
        admin: '/api/v1/admin',
        uploads: '/api/v1/admin/uploads',
      },
    });
  });

  app.get('/api/v1', (_req, res) => {
    res.status(200).json({
      name: 'DigiTech API',
      version: 'v1',
      endpoints: {
        health: '/api/v1/health',
        products: '/api/v1/products',
        categories: '/api/v1/categories',
        content: '/api/v1/content',
        enquiries: '/api/v1/enquiries',
        payments: '/api/v1/payments',
        auth: '/api/v1/auth',
        admin: '/api/v1/admin',
        uploads: '/api/v1/admin/uploads',
      },
    });
  });

  app.use('/health', healthRouter);

  // Public API v1 routes
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/content', contentRouter);
  app.use('/api/v1/products', productsRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/customer', customerAuthRouter);
  app.use('/api/v1/enquiries', enquiriesRouter);
  app.use('/api/v1/payments', paymentsRouter);

  // Admin API v1 routes
  app.use('/api/v1/admin/uploads', uploadsRouter);
  app.use('/api/v1/admin/crm', crmRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
