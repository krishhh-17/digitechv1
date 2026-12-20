import bcrypt from 'bcryptjs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Category } from '../src/models/Category';
import { Enquiry } from '../src/models/Enquiry';
import { Product } from '../src/models/Product';
import { User, type UserRole } from '../src/models/User';
import { BCRYPT_COST, seedAdmin } from '../src/scripts/seedAdmin';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

registerTestDatabaseHooks();

const app = createTestApp();

const TEST_PASSWORDS = {
  admin: 'AdminPass!2026',
  editor: 'EditorPass!2026',
} as const;

async function createUserAccount(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}) {
  const passwordHash = await bcrypt.hash(params.password, BCRYPT_COST);
  return User.create({
    name: params.name,
    email: params.email,
    passwordHash,
    role: params.role,
    isActive: params.isActive ?? true,
  });
}

async function loginAgent(email: string, password: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/login')
    .send({ email, password });
  return { agent, res };
}

describe('M2 Auth & RBAC Acceptance Tests', () => {
  describe('seedAdmin()', () => {
    it('creates an active admin user with bcrypt cost 12 and is idempotent', async () => {
      const first = await seedAdmin({
        email: 'admin@digitech.test',
        password: TEST_PASSWORDS.admin,
        name: 'Primary Admin',
      });

      expect(first.email).toBe('admin@digitech.test');
      expect(first.role).toBe('admin');

      const stored = await User.findOne({ email: 'admin@digitech.test' })
        .select('+passwordHash')
        .lean();
      expect(stored).not.toBeNull();
      expect(stored!.isActive).toBe(true);
      expect(bcrypt.getRounds(stored!.passwordHash)).toBe(12);
      expect(
        await bcrypt.compare(TEST_PASSWORDS.admin, stored!.passwordHash)
      ).toBe(true);

      const second = await seedAdmin({
        email: 'admin@digitech.test',
        password: TEST_PASSWORDS.admin,
        name: 'Updated Admin',
      });
      expect(second.id).toBe(first.id);
      expect(await User.countDocuments({ email: 'admin@digitech.test' })).toBe(
        1
      );
    });
  });

  describe('Authentication lifecycle (/api/v1/auth/*)', () => {
    it('logs in with valid credentials, sets HttpOnly digitech_token cookie, serves /me, and clears on logout', async () => {
      await seedAdmin({
        email: 'admin@digitech.test',
        password: TEST_PASSWORDS.admin,
      });

      const { agent, res: loginRes } = await loginAgent(
        'admin@digitech.test',
        TEST_PASSWORDS.admin
      );

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user).toMatchObject({
        email: 'admin@digitech.test',
        role: 'admin',
      });

      const setCookies = loginRes.headers['set-cookie'];
      expect(Array.isArray(setCookies)).toBe(true);
      const tokenCookie = (setCookies as string[]).find((c) =>
        c.startsWith('digitech_token=')
      );
      expect(tokenCookie).toBeDefined();
      expect(tokenCookie).toContain('HttpOnly');
      expect(tokenCookie).toContain('Path=/');
      expect(tokenCookie).toMatch(/SameSite=Lax/i);

      const meRes = await agent.get('/api/v1/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({
        email: 'admin@digitech.test',
        role: 'admin',
      });
      expect(meRes.body.user.lastLoginAt).toBeDefined();

      const logoutRes = await agent.post('/api/v1/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toEqual({ ok: true });

      const clearedCookies = logoutRes.headers['set-cookie'] as string[];
      expect(
        clearedCookies.some(
          (c) =>
            c.startsWith('digitech_token=;') ||
            c.includes('Expires=Thu, 01 Jan 1970')
        )
      ).toBe(true);

      const meAfterLogout = await agent.get('/api/v1/auth/me');
      expect(meAfterLogout.status).toBe(401);
      expect(meAfterLogout.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects invalid passwords, unknown emails, inactive users, and deactivated sessions with 401', async () => {
      const admin = await seedAdmin({
        email: 'admin@digitech.test',
        password: TEST_PASSWORDS.admin,
      });

      const badPassRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'admin@digitech.test', password: 'WrongPassword!1' });
      expect(badPassRes.status).toBe(401);
      expect(badPassRes.body.error.code).toBe('INVALID_CREDENTIALS');

      const unknownRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@digitech.test', password: TEST_PASSWORDS.admin });
      expect(unknownRes.status).toBe(401);

      await createUserAccount({
        name: 'Disabled Editor',
        email: 'disabled@digitech.test',
        password: TEST_PASSWORDS.editor,
        role: 'editor',
        isActive: false,
      });
      const inactiveLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'disabled@digitech.test',
          password: TEST_PASSWORDS.editor,
        });
      expect(inactiveLogin.status).toBe(401);

      const unauthMe = await request(app).get('/api/v1/auth/me');
      expect(unauthMe.status).toBe(401);

      const invalidTokenMe = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalidTokenMe.status).toBe(401);

      // Login, then deactivate the user in DB; /me and /admin/* must reject with 401
      const { agent } = await loginAgent(
        'admin@digitech.test',
        TEST_PASSWORDS.admin
      );
      await User.updateOne({ _id: admin.id }, { $set: { isActive: false } });

      const meAfterDeactivate = await agent.get('/api/v1/auth/me');
      expect(meAfterDeactivate.status).toBe(401);

      const adminAfterDeactivate = await agent.get('/api/v1/admin/dashboard');
      expect(adminAfterDeactivate.status).toBe(401);
    });
  });

  describe('Protected /api/v1/admin/* RBAC', () => {
    it('returns 401 on all unauthenticated admin and upload endpoints', async () => {
      const dummyId = '507f1f77bcf86cd799439011';
      const endpoints: Array<{
        method: 'get' | 'post' | 'patch' | 'delete';
        path: string;
      }> = [
        { method: 'get', path: '/api/v1/admin/dashboard' },
        { method: 'get', path: '/api/v1/admin/products' },
        { method: 'get', path: `/api/v1/admin/products/${dummyId}` },
        { method: 'post', path: '/api/v1/admin/products' },
        { method: 'patch', path: `/api/v1/admin/products/${dummyId}` },
        { method: 'delete', path: `/api/v1/admin/products/${dummyId}` },
        { method: 'get', path: '/api/v1/admin/categories' },
        { method: 'post', path: '/api/v1/admin/categories' },
        { method: 'patch', path: `/api/v1/admin/categories/${dummyId}` },
        { method: 'delete', path: `/api/v1/admin/categories/${dummyId}` },
        { method: 'get', path: '/api/v1/admin/enquiries' },
        { method: 'get', path: '/api/v1/admin/enquiries/export' },
        { method: 'get', path: `/api/v1/admin/enquiries/${dummyId}` },
        { method: 'patch', path: `/api/v1/admin/enquiries/${dummyId}` },
        { method: 'post', path: '/api/v1/admin/uploads/image' },
        { method: 'delete', path: '/api/v1/admin/uploads/image' },
      ];

      for (const ep of endpoints) {
        const res = await request(app)[ep.method](ep.path);
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
      }
    });

    it('enforces editor 403 restrictions while allowing editor product/enquiry/dashboard access and full admin access', async () => {
      await seedCatalogFixture();
      await seedAdmin({
        email: 'admin@digitech.test',
        password: TEST_PASSWORDS.admin,
      });
      await createUserAccount({
        name: 'Catalog Editor',
        email: 'editor@digitech.test',
        password: TEST_PASSWORDS.editor,
        role: 'editor',
      });

      const category = await Category.findOne({ slug: 'electronics' }).lean();
      const product = await Product.findOne({ legacyId: 1 }).lean();
      const enquiry = await Enquiry.create({
        referenceId: 'DTQ-260101-1001',
        fullName: 'Test Buyer',
        email: 'buyer@example.com',
        requestType: 'Technical Support',
        items: [],
        totalAmount: 0,
        status: 'new',
      });

      const { agent: editorAgent } = await loginAgent(
        'editor@digitech.test',
        TEST_PASSWORDS.editor
      );

      // Editor forbidden endpoints -> 403
      const forbiddenCalls = [
        editorAgent.delete(`/api/v1/admin/products/${product!._id}`),
        editorAgent
          .post('/api/v1/admin/categories')
          .send({ name: 'New Cat' }),
        editorAgent
          .patch(`/api/v1/admin/categories/${category!._id}`)
          .send({ name: 'Renamed' }),
        editorAgent.delete(`/api/v1/admin/categories/${category!._id}`),
        editorAgent.get('/api/v1/admin/enquiries/export'),
      ];
      for (const call of forbiddenCalls) {
        const res = await call;
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FORBIDDEN');
      }

      // Editor allowed endpoints -> 200 / 201
      expect((await editorAgent.get('/api/v1/admin/dashboard')).status).toBe(
        200
      );
      expect((await editorAgent.get('/api/v1/admin/products')).status).toBe(200);
      expect((await editorAgent.get('/api/v1/admin/categories')).status).toBe(
        200
      );

      const editorCreateProduct = await editorAgent
        .post('/api/v1/admin/products')
        .send({
          title: 'Editor Created Drive',
          description: 'Commercial drive created by editor role',
          price: 149.99,
          category: String(category!._id),
          stockQty: 12,
        });
      expect(editorCreateProduct.status).toBe(201);
      const createdProdId = editorCreateProduct.body.product._id as string;

      const editorUpdateProduct = await editorAgent
        .patch(`/api/v1/admin/products/${createdProdId}`)
        .send({ price: 159.99 });
      expect(editorUpdateProduct.status).toBe(200);

      expect((await editorAgent.get('/api/v1/admin/enquiries')).status).toBe(
        200
      );
      expect(
        (await editorAgent.get(`/api/v1/admin/enquiries/${enquiry._id}`))
          .status
      ).toBe(200);
      expect(
        (
          await editorAgent
            .patch(`/api/v1/admin/enquiries/${enquiry._id}`)
            .send({ status: 'reviewing', internalNote: 'Checked stock' })
        ).status
      ).toBe(200);

      // Admin succeeds on all admin-only endpoints
      const { agent: adminAgent } = await loginAgent(
        'admin@digitech.test',
        TEST_PASSWORDS.admin
      );

      const createCatRes = await adminAgent
        .post('/api/v1/admin/categories')
        .send({ name: 'Networking Gear', description: 'Switches and routers' });
      expect(createCatRes.status).toBe(201);
      const newCatId = createCatRes.body.category._id as string;

      const patchCatRes = await adminAgent
        .patch(`/api/v1/admin/categories/${newCatId}`)
        .send({ description: 'Updated networking gear' });
      expect(patchCatRes.status).toBe(200);

      const deleteCatRes = await adminAgent.delete(
        `/api/v1/admin/categories/${newCatId}`
      );
      expect(deleteCatRes.status).toBe(200);

      const exportRes = await adminAgent.get('/api/v1/admin/enquiries/export');
      expect(exportRes.status).toBe(200);
      expect(exportRes.headers['content-type']).toContain('text/csv');

      const deleteProdRes = await adminAgent.delete(
        `/api/v1/admin/products/${createdProdId}`
      );
      expect(deleteProdRes.status).toBe(200);
    });
  });
});
