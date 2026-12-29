import mongoose from 'mongoose';
import { getDatabaseStatus } from '../../config/db';
import { env, getCorsOrigins, isCloudinaryConfigured, isFirebaseConfigured } from '../../config/env';
import { getRazorpayConfig } from '../../config/razorpay';
import { Category } from '../../models/Category';
import { Enquiry } from '../../models/Enquiry';
import { Payment } from '../../models/Payment';
import { Product } from '../../models/Product';
import { SiteContent } from '../../models/SiteContent';
import { User } from '../../models/User';

export async function getSystemDiagnostics() {
  const pingStart = Date.now();
  let dbPingMs: number | null = null;
  const dbStatus = getDatabaseStatus();

  if (dbStatus === 'connected' && mongoose.connection.db) {
    try {
      await mongoose.connection.db.admin().ping();
      dbPingMs = Date.now() - pingStart;
    } catch {
      dbPingMs = null;
    }
  }

  const [products, categories, enquiries, payments, users, siteContent] =
    await Promise.all([
      Product.countDocuments({}),
      Category.countDocuments({}),
      Enquiry.countDocuments({}),
      Payment.countDocuments({}),
      User.countDocuments({}),
      SiteContent.countDocuments({}),
    ]);

  const mem = process.memoryUsage();
  const cloudinaryReady = isCloudinaryConfigured();
  const razorpayConfig = getRazorpayConfig();

  return {
    timestamp: new Date().toISOString(),
    server: {
      environment: env.NODE_ENV,
      nodeVersion: process.version,
      port: env.PORT,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
      memoryHeapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
    },
    database: {
      status: dbStatus,
      name: mongoose.connection.name || 'digitech',
      host: mongoose.connection.host || '127.0.0.1',
      pingMs: dbPingMs,
      collections: {
        products,
        categories,
        enquiries,
        payments,
        users,
        siteContent,
      },
    },
    cloudinary: {
      configured: cloudinaryReady,
      cloudName: cloudinaryReady ? env.CLOUDINARY_CLOUD_NAME ?? null : null,
      hasApiKey: Boolean(env.CLOUDINARY_API_KEY),
      hasApiSecret: Boolean(env.CLOUDINARY_API_SECRET),
    },
    firebase: {
      configured: isFirebaseConfigured(),
      projectId: env.FIREBASE_PROJECT_ID ?? null,
    },
    razorpay: {
      mode: razorpayConfig.mode,
      configured: razorpayConfig.configured,
      hasKeyId: razorpayConfig.hasKeyId,
      hasKeySecret: razorpayConfig.hasKeySecret,
      hasWebhookSecret: razorpayConfig.hasWebhookSecret,
      webhookEndpoint: razorpayConfig.webhookEndpoint,
    },
    middlewares: [
      { name: 'helmet', status: 'active', description: 'Security response headers (nosniff, XSS, etc.)' },
      { name: 'cors', status: 'active', description: `Allowed origins: ${getCorsOrigins().join(', ')}` },
      { name: 'cookieParser', status: 'active', description: 'HttpOnly session cookie parsing' },
      { name: 'express.raw', status: 'active', description: 'Raw JSON body parser on /api/v1/payments/webhook for HMAC verification' },
      { name: 'rateLimit', status: 'active', description: 'Login (10/15m), Enquiry (20/15m), Track (60/15m), Payment (30/15m)' },
      { name: 'requireAuth', status: 'active', description: 'JWT verification (cookie or Bearer token)' },
      { name: 'optionalAuth', status: 'active', description: 'Non-throwing session probe for /auth/session' },
      { name: 'requireRole', status: 'active', description: 'RBAC guard (admin vs editor)' },
      { name: 'validate (Zod)', status: 'active', description: 'Strict body/query/params schema validation' },
      { name: 'upload (Multer)', status: 'active', description: 'Memory storage, JPEG/PNG/WebP, 5 MB limit' },
      { name: 'errorHandler', status: 'active', description: 'Normalized JSON errors + 404 notFoundHandler' },
    ],
    controllers: [
      { group: 'Public', method: 'GET', path: '/api/v1/health', access: 'Public' },
      { group: 'Public', method: 'GET', path: '/api/v1/categories', access: 'Public' },
      { group: 'Public', method: 'GET', path: '/api/v1/products', access: 'Public' },
      { group: 'Public', method: 'GET', path: '/api/v1/products/:idOrSlug', access: 'Public' },
      { group: 'Public', method: 'GET', path: '/api/v1/content', access: 'Public' },
      { group: 'Public', method: 'POST', path: '/api/v1/enquiries', access: 'Public (rate-limited)' },
      { group: 'Public', method: 'GET', path: '/api/v1/enquiries/track/:referenceId', access: 'Public (email-gated)' },
      { group: 'Payments', method: 'GET', path: '/api/v1/payments/config', access: 'Public' },
      { group: 'Payments', method: 'POST', path: '/api/v1/payments/orders', access: 'Public (rate-limited)' },
      { group: 'Payments', method: 'GET', path: '/api/v1/payments/status/:referenceId', access: 'Public (email-gated)' },
      { group: 'Payments', method: 'POST', path: '/api/v1/payments/webhook', access: 'Webhook (HMAC-SHA256 signed)' },
      { group: 'Payments', method: 'POST', path: '/api/v1/payments/simulate-webhook', access: 'Non-production mock mode only' },
      { group: 'Auth', method: 'POST', path: '/api/v1/auth/login', access: 'Public (rate-limited)' },
      { group: 'Auth', method: 'POST', path: '/api/v1/auth/logout', access: 'Public' },
      { group: 'Auth', method: 'GET', path: '/api/v1/auth/session', access: 'Public (optionalAuth)' },
      { group: 'Auth', method: 'GET', path: '/api/v1/auth/me', access: 'Authenticated' },
      { group: 'Admin', method: 'GET', path: '/api/v1/admin/dashboard', access: 'admin, editor' },
      { group: 'Admin', method: 'GET', path: '/api/v1/admin/diagnostics', access: 'admin' },
      { group: 'Admin', method: 'GET / PATCH', path: '/api/v1/admin/content', access: 'GET: all staff · PATCH: admin' },
      { group: 'Admin', method: 'CRUD', path: '/api/v1/admin/products(/:id)', access: 'admin, editor (DELETE: admin)' },
      { group: 'Admin', method: 'CRUD', path: '/api/v1/admin/categories(/:id)', access: 'GET: all staff · write: admin' },
      { group: 'Admin', method: 'CRUD + CSV', path: '/api/v1/admin/enquiries(/:id|/export)', access: 'admin, editor (CSV/DEL: admin)' },
      { group: 'Admin', method: 'GET', path: '/api/v1/admin/payments(/:id)', access: 'admin, editor' },
      { group: 'CRM', method: 'GET / POST', path: '/api/v1/admin/crm/overview & /sync', access: 'overview: staff · sync: admin' },
      { group: 'CRM', method: 'POST', path: '/api/v1/admin/crm/enquiries/:id/convert', access: 'admin, editor' },
      { group: 'CRM', method: 'CRUD', path: '/api/v1/admin/crm/customers(/:id)', access: 'admin, editor (DELETE: admin)' },
      { group: 'CRM', method: 'CRUD', path: '/api/v1/admin/crm/deals(/:id)', access: 'admin, editor (DELETE: admin)' },
      { group: 'CRM', method: 'CRUD', path: '/api/v1/admin/crm/activities(/:id)', access: 'admin, editor (DELETE: admin)' },
      { group: 'Admin', method: 'CRUD', path: '/api/v1/admin/users(/:id)', access: 'GET: all staff · write: admin' },
      { group: 'Uploads', method: 'POST / DELETE', path: '/api/v1/admin/uploads/image', access: 'admin, editor' },
    ],
  };
}
