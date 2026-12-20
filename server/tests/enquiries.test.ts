import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Category } from '../src/models/Category';
import { Product } from '../src/models/Product';
import { seedAdmin } from '../src/scripts/seedAdmin';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

registerTestDatabaseHooks();

const app = createTestApp();
const ADMIN_PASS = 'AdminPass!2026';

async function getAdminSession() {
  const admin = await seedAdmin({
    email: 'admin@digitech.test',
    password: ADMIN_PASS,
    name: 'Lead Admin',
  });
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/login')
    .send({ email: 'admin@digitech.test', password: ADMIN_PASS });
  expect(res.status).toBe(200);
  return { agent, admin };
}

describe('M2 Enquiries & CSV Export Acceptance Tests', () => {
  describe('POST /api/v1/enquiries', () => {
    it('resolves items by _id, legacyId, and sku, ignores spoofed totals/prices, computes totalAmount from DB, and leaves stockQty untouched', async () => {
      await seedCatalogFixture();

      const p1 = await Product.findOne({ legacyId: 1 }).lean(); // price 109.95, stockQty 25
      const p9 = await Product.findOne({ legacyId: 9 }).lean(); // price 64, stockQty 25
      const p10 = await Product.findOne({ legacyId: 10 }).lean(); // price 109, stockQty 25

      const res = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Jordan Lee',
          companyName: 'Northstar Logistics',
          email: 'JORDAN@NORTHSTAR.COM',
          phone: '+1 555-0100',
          requestType: 'Quotation Request',
          notes: 'Need delivery by Q2.',
          // Spoofed client totalAmount & unitPrice must be completely ignored
          totalAmount: 0.01,
          items: [
            { productId: String(p1!._id), quantity: 2, unitPrice: 0.01 },
            { productId: 9, quantity: 3, unitPrice: 1 },
            { productId: p10!.sku.toLowerCase(), quantity: 1, unitPrice: 0 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.enquiry.referenceId).toMatch(/^DTQ-\d{6}-\d{4}$/);
      expect(res.body.enquiry.status).toBe('new');
      // 2 * 109.95 + 3 * 64 + 1 * 109 = 219.90 + 192.00 + 109.00 = 520.90
      expect(res.body.enquiry.totalAmount).toBe(520.9);
      expect(res.body.enquiry.items).toHaveLength(3);
      expect(res.body.enquiry.items[0].unitPrice).toBe(109.95);
      expect(res.body.enquiry.items[1].unitPrice).toBe(64);
      expect(res.body.enquiry.items[2].unitPrice).toBe(109);

      // Stock is NOT decremented on quotation enquiry submission
      const p1After = await Product.findById(p1!._id).lean();
      const p9After = await Product.findById(p9!._id).lean();
      expect(p1After!.stockQty).toBe(25);
      expect(p9After!.stockQty).toBe(25);
    });

    it('rejects unknown/inactive products, empty items for Quotation/Bulk, out-of-range quantities, and insufficient stock (including aggregated duplicate lines)', async () => {
      await seedCatalogFixture();

      // Unknown product -> 400 INVALID_PRODUCT
      const unknownRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Quotation Request',
          items: [{ productId: 9999, quantity: 1 }],
        });
      expect(unknownRes.status).toBe(400);
      expect(unknownRes.body.error.code).toBe('INVALID_PRODUCT');

      // Inactive product -> 400 INVALID_PRODUCT
      await Product.updateOne({ legacyId: 2 }, { $set: { isActive: false } });
      const inactiveProdRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Quotation Request',
          items: [{ productId: 2, quantity: 1 }],
        });
      expect(inactiveProdRes.status).toBe(400);
      expect(inactiveProdRes.body.error.code).toBe('INVALID_PRODUCT');

      // Product in inactive category -> 400 INVALID_PRODUCT
      await Category.updateOne(
        { slug: 'jewelery' },
        { $set: { isActive: false } }
      );
      const inactiveCatRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Quotation Request',
          items: [{ productId: 5, quantity: 1 }],
        });
      expect(inactiveCatRes.status).toBe(400);
      expect(inactiveCatRes.body.error.code).toBe('INVALID_PRODUCT');

      // Empty items rejected for Quotation Request & Bulk Order Enquiry
      for (const requestType of ['Quotation Request', 'Bulk Order Enquiry']) {
        const emptyRes = await request(app)
          .post('/api/v1/enquiries')
          .send({
            fullName: 'Buyer One',
            email: 'buyer@example.com',
            requestType,
            items: [],
          });
        expect(emptyRes.status).toBe(400);
        expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');
      }

      // Empty items allowed for Technical Support
      const supportRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Technical Support',
          notes: 'Need firmware specs',
          items: [],
        });
      expect(supportRes.status).toBe(201);
      expect(supportRes.body.enquiry.totalAmount).toBe(0);

      // Quantity outside 1..999 -> 400
      for (const badQty of [0, 1000]) {
        const qtyRes = await request(app)
          .post('/api/v1/enquiries')
          .send({
            fullName: 'Buyer One',
            email: 'buyer@example.com',
            requestType: 'Quotation Request',
            items: [{ productId: 1, quantity: badQty }],
          });
        expect(qtyRes.status).toBe(400);
        expect(qtyRes.body.error.code).toBe('VALIDATION_ERROR');
      }

      // Single line exceeding stockQty (25) -> 409 INSUFFICIENT_STOCK
      const overStockSingle = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Bulk Order Enquiry',
          items: [{ productId: 1, quantity: 26 }],
        });
      expect(overStockSingle.status).toBe(409);
      expect(overStockSingle.body.error.code).toBe('INSUFFICIENT_STOCK');

      // Duplicate product lines aggregated (15 via legacyId + 11 via SKU = 26 > 25) -> 409 INSUFFICIENT_STOCK
      const overStockAggregated = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Buyer One',
          email: 'buyer@example.com',
          requestType: 'Bulk Order Enquiry',
          items: [
            { productId: 1, quantity: 15 },
            { productId: 'DT-0001', quantity: 11 },
          ],
        });
      expect(overStockAggregated.status).toBe(409);
      expect(overStockAggregated.body.error.code).toBe('INSUFFICIENT_STOCK');

      const p1Still = await Product.findOne({ legacyId: 1 }).lean();
      expect(p1Still!.stockQty).toBe(25);
    });
  });

  describe('Admin Enquiries & CSV Export (/api/v1/admin/enquiries*)', () => {
    it('filters enquiries, updates status/quotedAmount/assignedTo/internalNotes, and exports CSV with formula injection neutralization', async () => {
      await seedCatalogFixture();
      const { agent, admin } = await getAdminSession();

      // Create a normal enquiry
      const res1 = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Taylor Brooks',
          companyName: 'Apex Industrial',
          email: 'taylor@apex.example',
          requestType: 'Quotation Request',
          items: [{ productId: 11, quantity: 2 }],
        });
      expect(res1.status).toBe(201);

      // Create an enquiry containing CSV formula-injection payloads
      const formulaPayloads = {
        fullName: '=CMD("calc")',
        companyName: '+SUM(1,2)',
        email: 'evil@formula.test',
        phone: '-12345',
        requestType: 'Technical Support' as const,
        notes: '@IMPORTXML("http://evil.test")',
        items: [],
      };
      const res2 = await request(app)
        .post('/api/v1/enquiries')
        .send(formulaPayloads);
      expect(res2.status).toBe(201);

      // List & filter by search/status/requestType
      const listAll = await agent.get('/api/v1/admin/enquiries');
      expect(listAll.status).toBe(200);
      expect(listAll.body.enquiries).toHaveLength(2);

      const searchByRef = await agent
        .get('/api/v1/admin/enquiries')
        .query({ search: res1.body.enquiry.referenceId });
      expect(searchByRef.status).toBe(200);
      expect(searchByRef.body.enquiries).toHaveLength(1);
      const enquiryId = searchByRef.body.enquiries[0]._id as string;

      // Get detail
      const detailRes = await agent.get(
        `/api/v1/admin/enquiries/${enquiryId}`
      );
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.enquiry.referenceId).toBe(
        res1.body.enquiry.referenceId
      );

      // Update status, quotedAmount, assignedTo, and append internalNote
      const patchRes = await agent
        .patch(`/api/v1/admin/enquiries/${enquiryId}`)
        .send({
          status: 'quoted',
          quotedAmount: 210.5,
          assignedTo: admin.id,
          internalNote: 'Sent formal PDF quote with 5% volume discount.',
        });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.enquiry.status).toBe('quoted');
      expect(patchRes.body.enquiry.quotedAmount).toBe(210.5);
      expect(patchRes.body.enquiry.assignedTo).toMatchObject({
        _id: admin.id,
        email: 'admin@digitech.test',
      });
      expect(patchRes.body.enquiry.internalNotes).toHaveLength(1);
      expect(patchRes.body.enquiry.internalNotes[0]).toMatchObject({
        authorId: admin.id,
        authorName: 'Lead Admin',
        body: 'Sent formal PDF quote with 5% volume discount.',
      });

      // Filter by status=quoted
      const quotedOnly = await agent
        .get('/api/v1/admin/enquiries')
        .query({ status: 'quoted' });
      expect(quotedOnly.status).toBe(200);
      expect(quotedOnly.body.enquiries).toHaveLength(1);

      // CSV export + formula injection neutralization
      const exportRes = await agent.get('/api/v1/admin/enquiries/export');
      expect(exportRes.status).toBe(200);
      expect(exportRes.headers['content-type']).toContain('text/csv');
      expect(exportRes.headers['content-disposition']).toContain(
        'filename="digitech-enquiries.csv"'
      );

      const csvText = exportRes.text;
      expect(csvText).toContain('Reference ID,Created At,Status');
      // Values starting with =, +, -, @ must be prefixed with '
      expect(csvText).toContain("'=CMD(\"\"calc\"\")");
      expect(csvText).toContain("'+SUM(1,2)");
      expect(csvText).toContain("'-12345");
      expect(csvText).toContain("'@IMPORTXML");
    });
  });
});
