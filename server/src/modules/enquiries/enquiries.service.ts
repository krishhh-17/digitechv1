import crypto from 'node:crypto';
import type { Types } from 'mongoose';
import { AppError } from '../../middleware/errorHandler';
import { Enquiry, type EnquiryItemSnapshot } from '../../models/Enquiry';
import { Product, type ProductImage } from '../../models/Product';
import { applyCloudinaryAutoTransform } from '../products/products.mapper';
import { syncCustomerFromEnquiry } from '../crm/crm.service';
import type { CreateEnquiryBody } from './enquiries.schema';

interface PopulatedCategoryRef {
  _id: Types.ObjectId;
  isActive?: boolean;
}

interface ResolvedProductDoc {
  _id: Types.ObjectId;
  legacyId: number;
  sku: string;
  title: string;
  price: number;
  stockQty: number;
  images: ProductImage[];
  isActive: boolean;
  category?: PopulatedCategoryRef | null;
}

function generateReferenceId(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomInt(1000, 10000);
  return `DTQ-${yy}${mm}${dd}-${suffix}`;
}

async function resolveActiveProduct(
  rawProductId: string | number
): Promise<ResolvedProductDoc> {
  let filter: Record<string, unknown>;

  if (typeof rawProductId === 'number') {
    filter = { legacyId: rawProductId, isActive: true };
  } else {
    const trimmed = rawProductId.trim();
    if (/^[a-fA-F0-9]{24}$/.test(trimmed)) {
      filter = { _id: trimmed, isActive: true };
    } else if (/^\d+$/.test(trimmed)) {
      filter = { legacyId: Number(trimmed), isActive: true };
    } else {
      filter = { sku: trimmed.toUpperCase(), isActive: true };
    }
  }

  const product = (await Product.findOne(filter)
    .populate<{ category: PopulatedCategoryRef }>({
      path: 'category',
      select: 'isActive',
    })
    .lean()) as ResolvedProductDoc | null;

  if (!product || !product.category || product.category.isActive === false) {
    throw new AppError(
      400,
      'INVALID_PRODUCT',
      `Product "${String(rawProductId)}" is unavailable or does not exist`
    );
  }

  return product;
}

function pickPrimaryImageUrl(images: ProductImage[] | undefined): string {
  if (!images || images.length === 0) return '';
  const primary = images.find((img) => img.isPrimary) ?? images[0];
  return applyCloudinaryAutoTransform(primary?.url ?? '');
}

export async function createPublicEnquiry(payload: CreateEnquiryBody) {
  const aggregated = new Map<
    string,
    { product: ResolvedProductDoc; quantity: number }
  >();

  for (const line of payload.items) {
    const product = await resolveActiveProduct(line.productId);
    const key = String(product._id);
    const existing = aggregated.get(key);
    const nextQty = (existing?.quantity ?? 0) + line.quantity;

    if (nextQty < 1 || nextQty > 999) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Total quantity for "${product.title}" must be between 1 and 999`
      );
    }

    aggregated.set(key, { product, quantity: nextQty });
  }

  const snapshotItems: EnquiryItemSnapshot[] = [];
  let sum = 0;

  for (const { product, quantity } of aggregated.values()) {
    if (quantity > product.stockQty) {
      throw new AppError(
        409,
        'INSUFFICIENT_STOCK',
        `Insufficient stock for "${product.title}" (requested ${quantity}, available ${product.stockQty})`
      );
    }

    snapshotItems.push({
      productId: product._id,
      legacyId: product.legacyId,
      sku: product.sku,
      title: product.title,
      unitPrice: product.price,
      quantity,
      imageUrl: pickPrimaryImageUrl(product.images),
    });

    sum += product.price * quantity;
  }

  const totalAmount = Math.round(sum * 100) / 100;

  for (let attempt = 0; attempt < 5; attempt++) {
    const referenceId = generateReferenceId();
    try {
      const created = await Enquiry.create({
        referenceId,
        fullName: payload.fullName,
        companyName: payload.companyName ?? '',
        email: payload.email.toLowerCase(),
        phone: payload.phone ?? '',
        requestType: payload.requestType,
        notes: payload.notes ?? '',
        items: snapshotItems,
        totalAmount,
        status: 'new',
      });

      await syncCustomerFromEnquiry(created).catch((crmErr) => {
        console.warn('[CRM] Failed to sync customer from enquiry:', crmErr);
      });

      return {
        enquiry: {
          referenceId: created.referenceId,
          status: created.status,
          totalAmount: created.totalAmount,
          items: created.items.map((item) => ({
            productId: String(item.productId),
            legacyId: item.legacyId,
            sku: item.sku,
            title: item.title,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            imageUrl: item.imageUrl,
          })),
          createdAt: created.createdAt,
        },
      };
    } catch (err) {
      const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
      if (
        mongoErr?.code === 11000 &&
        mongoErr.keyPattern &&
        'referenceId' in mongoErr.keyPattern &&
        attempt < 4
      ) {
        continue;
      }
      throw err;
    }
  }

  throw new AppError(
    500,
    'REFERENCE_GENERATION_FAILED',
    'Could not generate a unique enquiry reference ID'
  );
}

export async function trackPublicEnquiry(referenceId: string, email: string) {
  const doc = await Enquiry.findOne({
    referenceId: referenceId.trim().toUpperCase(),
    email: email.trim().toLowerCase(),
  })
    .select(
      'referenceId status paymentStatus requestType totalAmount quotedAmount paidAt items createdAt updatedAt'
    )
    .lean();

  if (!doc) {
    throw new AppError(
      404,
      'ENQUIRY_NOT_FOUND',
      'No enquiry matched that reference ID and email'
    );
  }

  return {
    enquiry: {
      referenceId: doc.referenceId,
      status: doc.status,
      paymentStatus: doc.paymentStatus ?? 'unpaid',
      requestType: doc.requestType,
      totalAmount: doc.totalAmount,
      quotedAmount: doc.quotedAmount ?? null,
      paidAt: doc.paidAt ?? null,
      itemCount: (doc.items ?? []).reduce((sum, item) => sum + item.quantity, 0),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    },
  };
}
