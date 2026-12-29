import bcrypt from 'bcryptjs';
import type { FilterQuery, Types } from 'mongoose';
import { destroyCloudinaryAsset } from '../../config/cloudinary';
import { AppError } from '../../middleware/errorHandler';
import { Category, type CategoryThumbnail } from '../../models/Category';
import { CrmActivity } from '../../models/CrmActivity';
import { Customer } from '../../models/Customer';
import { Deal } from '../../models/Deal';
import {
  getNextSequence,
  PRODUCT_LEGACY_ID_COUNTER,
} from '../../models/Counter';
import {
  Enquiry,
  type EnquiryDocument,
  type EnquiryStatus,
} from '../../models/Enquiry';
import { Payment, type PaymentDocument } from '../../models/Payment';
import { Product, type ProductDocument, type ProductImage } from '../../models/Product';
import { User } from '../../models/User';
import { applyCloudinaryAutoTransform } from '../products/products.mapper';
import { slugify } from '../../scripts/seedCatalog';
import {
  assertValidObjectId,
  type AdminCreateCategoryBody,
  type AdminCreateProductBody,
  type AdminCreateUserBody,
  type AdminExportEnquiriesQuery,
  type AdminListEnquiriesQuery,
  type AdminListPaymentsQuery,
  type AdminListProductsQuery,
  type AdminUpdateCategoryBody,
  type AdminUpdateEnquiryBody,
  type AdminUpdateProductBody,
  type AdminUpdateUserBody,
} from './admin.schema';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSpecs(
  specs: Map<string, string> | Record<string, string> | undefined
): Record<string, string> {
  if (!specs) return {};
  if (specs instanceof Map) {
    return Object.fromEntries(specs.entries());
  }
  return { ...specs };
}

function normalizeImages(images: ProductImage[]): ProductImage[] {
  if (images.length === 0) return [];
  const hasPrimary = images.some((img) => img.isPrimary);
  let primaryAssigned = false;

  return images.map((img, idx) => {
    let isPrimary = false;
    if (hasPrimary) {
      if (img.isPrimary && !primaryAssigned) {
        isPrimary = true;
        primaryAssigned = true;
      }
    } else if (idx === 0) {
      isPrimary = true;
    }

    return {
      url: img.url,
      publicId: img.publicId ?? '',
      alt: img.alt ?? '',
      isPrimary,
    };
  });
}

async function cleanupCloudinaryAssets(publicIds: string[]): Promise<void> {
  const uniqueIds = Array.from(
    new Set(
      publicIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0 && id !== 'external')
    )
  );

  if (uniqueIds.length === 0) return;

  await Promise.allSettled(
    uniqueIds.map(async (publicId) => {
      try {
        await destroyCloudinaryAsset(publicId);
      } catch (err) {
        console.warn(
          `[Cloudinary] Failed to destroy asset "${publicId}":`,
          err instanceof Error ? err.message : err
        );
      }
    })
  );
}

interface PopulatedCategoryLike {
  _id: Types.ObjectId | string;
  name?: string;
  slug?: string;
}

interface AdminProductSourceLike {
  _id: Types.ObjectId | string;
  legacyId: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  category: Types.ObjectId | string | PopulatedCategoryLike;
  images?: ProductImage[];
  rating?: { rate: number; count: number };
  stockQty?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  specs?: Map<string, string> | Record<string, string>;
  createdAt?: Date;
  updatedAt?: Date;
}

function toAdminProductDto(doc: AdminProductSourceLike) {
  const images = (doc.images ?? []).map((img) => ({
    url: img.url,
    publicId: img.publicId ?? '',
    alt: img.alt ?? '',
    isPrimary: Boolean(img.isPrimary),
  }));
  const primary = images.find((img) => img.isPrimary) ?? images[0];

  const cat = doc.category;
  const formattedCategory =
    cat && typeof cat === 'object' && ('slug' in cat || 'name' in cat)
      ? {
          _id: String(cat._id),
          name: cat.name ?? '',
          slug: cat.slug ?? '',
        }
      : String(cat ?? '');

  return {
    _id: String(doc._id),
    id: doc.legacyId,
    legacyId: doc.legacyId,
    sku: doc.sku,
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    price: doc.price,
    category: formattedCategory,
    image: applyCloudinaryAutoTransform(primary?.url ?? ''),
    images,
    rating: {
      rate: doc.rating?.rate ?? 0,
      count: doc.rating?.count ?? 0,
    },
    stockQty: doc.stockQty ?? 0,
    isFeatured: Boolean(doc.isFeatured),
    isActive: doc.isActive === undefined ? true : Boolean(doc.isActive),
    specs: normalizeSpecs(doc.specs),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toAdminEnquiryDto(doc: EnquiryDocument & { assignedTo?: unknown }) {
  return {
    _id: String(doc._id),
    referenceId: doc.referenceId,
    fullName: doc.fullName,
    companyName: doc.companyName ?? '',
    email: doc.email,
    phone: doc.phone ?? '',
    requestType: doc.requestType,
    notes: doc.notes ?? '',
    items: (doc.items ?? []).map((item) => ({
      productId: String(item.productId),
      legacyId: item.legacyId,
      sku: item.sku,
      title: item.title,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      imageUrl: item.imageUrl ?? '',
    })),
    totalAmount: doc.totalAmount,
    status: doc.status,
    paymentStatus: doc.paymentStatus ?? 'unpaid',
    paidAt: doc.paidAt ?? null,
    assignedTo: doc.assignedTo ?? null,
    internalNotes: (doc.internalNotes ?? []).map((note) => ({
      _id: note._id ? String(note._id) : undefined,
      authorId: String(note.authorId),
      authorName: note.authorName,
      body: note.body,
      createdAt: note.createdAt,
    })),
    quotedAmount: doc.quotedAmount ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                  */
/* -------------------------------------------------------------------------- */

export async function getAdminDashboardData() {
  const [
    totalProducts,
    activeProducts,
    outOfStockCount,
    activeCategories,
    totalEnquiries,
    statusCounts,
    quotedAggregate,
    recentEnquiries,
    paidPaymentsAggregate,
  ] = await Promise.all([
    Product.countDocuments({}),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ stockQty: { $lte: 0 } }),
    Category.countDocuments({ isActive: true }),
    Enquiry.countDocuments({}),
    Enquiry.aggregate<{ _id: EnquiryStatus; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Enquiry.aggregate<{ _id: EnquiryStatus; totalValue: number }>([
      { $match: { status: { $in: ['quoted', 'won'] } } },
      {
        $group: {
          _id: '$status',
          totalValue: {
            $sum: { $ifNull: ['$quotedAmount', '$totalAmount'] },
          },
        },
      },
    ]),
    Enquiry.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('assignedTo', 'name email')
      .lean(),
    Payment.aggregate<{ _id: null; count: number; totalAmount: number }>([
      { $match: { status: 'captured' } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const enquiryBreakdown: Record<EnquiryStatus, number> = {
    new: 0,
    reviewing: 0,
    quoted: 0,
    won: 0,
    closed: 0,
  };

  for (const row of statusCounts) {
    if (row._id in enquiryBreakdown) {
      enquiryBreakdown[row._id] = row.count;
    }
  }

  const quotedRow = quotedAggregate.find((r) => r._id === 'quoted');
  const wonRow = quotedAggregate.find((r) => r._id === 'won');
  const quotedValue = Math.round((quotedRow?.totalValue ?? 0) * 100) / 100;
  const wonValue = Math.round((wonRow?.totalValue ?? 0) * 100) / 100;
  const paidPaymentsCount = paidPaymentsAggregate[0]?.count ?? 0;
  const paidRevenue =
    Math.round((paidPaymentsAggregate[0]?.totalAmount ?? 0) * 100) / 100;

  return {
    kpis: {
      totalProducts,
      activeProducts,
      outOfStockCount,
      activeCategories,
      totalEnquiries,
      newEnquiries: enquiryBreakdown.new,
      quotedEnquiries: enquiryBreakdown.quoted,
      quotedValue,
      wonEnquiries: enquiryBreakdown.won,
      wonValue,
      paidPaymentsCount,
      paidRevenue,
    },
    enquiryBreakdown,
    recentEnquiries: recentEnquiries.map((doc) =>
      toAdminEnquiryDto(doc as unknown as EnquiryDocument)
    ),
  };
}

/* -------------------------------------------------------------------------- */
/* Products CRUD                                                              */
/* -------------------------------------------------------------------------- */

export async function listAdminProducts(query: AdminListProductsQuery) {
  const filter: FilterQuery<ProductDocument> = {};

  if (query.isActive === 'true') {
    filter.isActive = true;
  } else if (query.isActive === 'false') {
    filter.isActive = false;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: regex },
      { sku: regex },
      { slug: regex },
      { description: regex },
    ];
  }

  if (query.category) {
    const rawCat = query.category.trim();
    if (/^[a-fA-F0-9]{24}$/.test(rawCat)) {
      filter.category = rawCat;
    } else {
      const cat = await Category.findOne({
        $or: [
          { slug: rawCat.toLowerCase() },
          { name: new RegExp(`^${escapeRegex(rawCat)}$`, 'i') },
        ],
      })
        .select('_id')
        .lean();

      if (!cat) {
        return {
          products: [],
          pagination: {
            page: query.page,
            limit: query.limit,
            total: 0,
            totalPages: 0,
          },
        };
      }
      filter.category = cat._id;
    }
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1, legacyId: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: docs.map((doc) =>
      toAdminProductDto(doc as unknown as AdminProductSourceLike)
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getAdminProductById(id: string) {
  assertValidObjectId(id, 'product');

  const doc = await Product.findById(id)
    .populate('category', 'name slug')
    .lean();

  if (!doc) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  return {
    product: toAdminProductDto(doc as unknown as AdminProductSourceLike),
  };
}

export async function createAdminProduct(body: AdminCreateProductBody) {
  assertValidObjectId(body.category, 'category');

  const category = await Category.findById(body.category).select('_id').lean();
  if (!category) {
    throw new AppError(
      400,
      'CATEGORY_NOT_FOUND',
      'Referenced category does not exist'
    );
  }

  const legacyId = await getNextSequence(PRODUCT_LEGACY_ID_COUNTER);
  const sku = body.sku?.trim()
    ? body.sku.trim().toUpperCase()
    : `DT-${String(legacyId).padStart(4, '0')}`;

  const explicitSlug = body.slug?.trim();
  const baseSlug = explicitSlug
    ? slugify(explicitSlug)
    : slugify(body.title) || `product-${legacyId}`;

  const resolvedBaseSlug = baseSlug || `product-${legacyId}`;
  let slug = resolvedBaseSlug;

  if (!explicitSlug) {
    const existingSlug = await Product.exists({ slug: resolvedBaseSlug });
    if (existingSlug) {
      slug = `${resolvedBaseSlug}-${legacyId}`;
    }
  }

  const productData = {
    legacyId,
    sku,
    title: body.title,
    slug,
    description: body.description,
    price: body.price,
    category: category._id,
    images: normalizeImages(body.images ?? []),
    rating: body.rating ?? { rate: 0, count: 0 },
    stockQty: body.stockQty ?? 0,
    isFeatured: Boolean(body.isFeatured),
    isActive: body.isActive ?? true,
    specs: body.specs ?? {},
  };

  let created: ProductDocument;
  try {
    created = await Product.create(productData);
  } catch (err) {
    const mongoErr = err as {
      code?: number;
      keyPattern?: Record<string, unknown>;
    };
    const fallbackSlug = `${resolvedBaseSlug}-${legacyId}`;
    if (
      !explicitSlug &&
      mongoErr?.code === 11000 &&
      mongoErr.keyPattern &&
      'slug' in mongoErr.keyPattern &&
      slug !== fallbackSlug
    ) {
      created = await Product.create({
        ...productData,
        slug: fallbackSlug,
      });
    } else {
      throw err;
    }
  }

  const populated = await Product.findById(created._id)
    .populate('category', 'name slug')
    .lean();

  return {
    product: toAdminProductDto(populated as unknown as AdminProductSourceLike),
  };
}

export async function updateAdminProduct(
  id: string,
  body: AdminUpdateProductBody
) {
  assertValidObjectId(id, 'product');

  const existing = await Product.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  if (body.category !== undefined) {
    assertValidObjectId(body.category, 'category');
    const categoryExists = await Category.exists({ _id: body.category });
    if (!categoryExists) {
      throw new AppError(
        400,
        'CATEGORY_NOT_FOUND',
        'Referenced category does not exist'
      );
    }
  }

  const updateFields: Record<string, unknown> = {};
  if (body.title !== undefined) updateFields.title = body.title;
  if (body.sku !== undefined && body.sku.trim()) {
    updateFields.sku = body.sku.trim().toUpperCase();
  }
  if (body.slug !== undefined && body.slug.trim()) {
    updateFields.slug = slugify(body.slug);
  }
  if (body.description !== undefined) updateFields.description = body.description;
  if (body.price !== undefined) updateFields.price = body.price;
  if (body.category !== undefined) updateFields.category = body.category;
  if (body.stockQty !== undefined) updateFields.stockQty = body.stockQty;
  if (body.isFeatured !== undefined) updateFields.isFeatured = body.isFeatured;
  if (body.isActive !== undefined) updateFields.isActive = body.isActive;
  if (body.specs !== undefined) updateFields.specs = body.specs;
  if (body.rating !== undefined) updateFields.rating = body.rating;

  let removedPublicIds: string[] = [];
  if (body.images !== undefined) {
    const nextImages = normalizeImages(body.images);
    updateFields.images = nextImages;

    const nextPublicIds = new Set(
      nextImages.map((img) => img.publicId.trim()).filter(Boolean)
    );
    removedPublicIds = (existing.images ?? [])
      .map((img) => (img.publicId ?? '').trim())
      .filter((pubId) => pubId.length > 0 && !nextPublicIds.has(pubId));
  }

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: updateFields },
    { new: true, runValidators: true }
  )
    .populate('category', 'name slug')
    .lean();

  if (!updated) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  await cleanupCloudinaryAssets(removedPublicIds);

  return {
    product: toAdminProductDto(updated as unknown as AdminProductSourceLike),
  };
}

export async function deleteAdminProduct(id: string) {
  assertValidObjectId(id, 'product');

  const deleted = await Product.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  const publicIds = (deleted.images ?? [])
    .map((img) => (img.publicId ?? '').trim())
    .filter(Boolean);

  await cleanupCloudinaryAssets(publicIds);

  return {
    deleted: true,
    id: String(deleted._id),
  };
}

/* -------------------------------------------------------------------------- */
/* Categories CRUD                                                            */
/* -------------------------------------------------------------------------- */

export async function listAdminCategories() {
  const categories = await Category.find({})
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const counts = await Product.aggregate<{ _id: unknown; count: number }>([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map<string, number>();
  for (const row of counts) {
    countMap.set(String(row._id), row.count);
  }

  return {
    categories: categories.map((cat) => ({
      _id: String(cat._id),
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      ...(cat.thumbnail ? { thumbnail: cat.thumbnail } : {}),
      sortOrder: cat.sortOrder ?? 0,
      isActive: Boolean(cat.isActive),
      productCount: countMap.get(String(cat._id)) ?? 0,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    })),
  };
}

export async function getAdminCategoryById(id: string) {
  assertValidObjectId(id, 'category');

  const category = await Category.findById(id).lean();
  if (!category) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  }

  const productCount = await Product.countDocuments({ category: category._id });

  return {
    category: {
      _id: String(category._id),
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      ...(category.thumbnail ? { thumbnail: category.thumbnail } : {}),
      sortOrder: category.sortOrder ?? 0,
      isActive: Boolean(category.isActive),
      productCount,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    },
  };
}

function normalizeCategoryThumbnail(
  thumbnail: { url: string; publicId?: string } | null | undefined
): CategoryThumbnail | undefined {
  if (!thumbnail) return undefined;
  return {
    url: thumbnail.url,
    publicId: thumbnail.publicId?.trim() || 'external',
  };
}

export async function createAdminCategory(body: AdminCreateCategoryBody) {
  const slug = body.slug?.trim() ? slugify(body.slug) : slugify(body.name);
  if (!slug) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Category slug could not be generated from name'
    );
  }

  const normalizedThumbnail = normalizeCategoryThumbnail(body.thumbnail);

  const created = await Category.create({
    name: body.name,
    slug,
    description: body.description ?? '',
    ...(normalizedThumbnail ? { thumbnail: normalizedThumbnail } : {}),
    sortOrder: body.sortOrder ?? 0,
    isActive: body.isActive ?? true,
  });

  return {
    category: {
      _id: String(created._id),
      name: created.name,
      slug: created.slug,
      description: created.description ?? '',
      ...(created.thumbnail ? { thumbnail: created.thumbnail } : {}),
      sortOrder: created.sortOrder ?? 0,
      isActive: Boolean(created.isActive),
      productCount: 0,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    },
  };
}

export async function updateAdminCategory(
  id: string,
  body: AdminUpdateCategoryBody
) {
  assertValidObjectId(id, 'category');

  const existing = await Category.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (body.name !== undefined) setFields.name = body.name;
  if (body.slug !== undefined && body.slug.trim()) {
    setFields.slug = slugify(body.slug);
  }
  if (body.description !== undefined) setFields.description = body.description;
  if (body.sortOrder !== undefined) setFields.sortOrder = body.sortOrder;
  if (body.isActive !== undefined) setFields.isActive = body.isActive;

  let removedPublicId: string | null = null;
  if (body.thumbnail !== undefined) {
    const oldPublicId = existing.thumbnail?.publicId?.trim() ?? '';
    if (body.thumbnail === null) {
      unsetFields.thumbnail = 1;
      if (oldPublicId) removedPublicId = oldPublicId;
    } else {
      const nextThumb = normalizeCategoryThumbnail(body.thumbnail);
      if (nextThumb) {
        setFields.thumbnail = nextThumb;
        if (oldPublicId && oldPublicId !== nextThumb.publicId) {
          removedPublicId = oldPublicId;
        }
      }
    }
  }

  const updateDoc: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;

  const updated =
    Object.keys(updateDoc).length > 0
      ? await Category.findByIdAndUpdate(id, updateDoc, {
          new: true,
          runValidators: true,
        }).lean()
      : existing;

  if (!updated) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  }

  if (removedPublicId) {
    await cleanupCloudinaryAssets([removedPublicId]);
  }

  const productCount = await Product.countDocuments({ category: updated._id });

  return {
    category: {
      _id: String(updated._id),
      name: updated.name,
      slug: updated.slug,
      description: updated.description ?? '',
      ...(updated.thumbnail ? { thumbnail: updated.thumbnail } : {}),
      sortOrder: updated.sortOrder ?? 0,
      isActive: Boolean(updated.isActive),
      productCount,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function deleteAdminCategory(id: string) {
  assertValidObjectId(id, 'category');

  const existing = await Category.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');
  }

  const referencingCount = await Product.countDocuments({ category: id });
  if (referencingCount > 0) {
    throw new AppError(
      409,
      'CATEGORY_IN_USE',
      `Cannot delete category "${existing.name}" because ${referencingCount} product(s) reference it`
    );
  }

  await Category.findByIdAndDelete(id);

  const thumbPublicId = existing.thumbnail?.publicId?.trim();
  if (thumbPublicId) {
    await cleanupCloudinaryAssets([thumbPublicId]);
  }

  return {
    deleted: true,
    id: String(existing._id),
  };
}

/* -------------------------------------------------------------------------- */
/* Enquiries Admin & CSV Export                                               */
/* -------------------------------------------------------------------------- */

function buildEnquiryFilter(
  query: Pick<
    AdminListEnquiriesQuery,
    'status' | 'requestType' | 'search' | 'from' | 'to'
  >
): FilterQuery<EnquiryDocument> {
  const filter: FilterQuery<EnquiryDocument> = {};

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.requestType && query.requestType !== 'all') {
    filter.requestType = query.requestType;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { referenceId: regex },
      { fullName: regex },
      { companyName: regex },
      { email: regex },
    ];
  }

  if (query.from || query.to) {
    const dateFilter: { $gte?: Date; $lte?: Date } = {};
    if (query.from) {
      const fromDate = new Date(query.from);
      if (Number.isNaN(fromDate.getTime())) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid "from" date');
      }
      dateFilter.$gte = fromDate;
    }
    if (query.to) {
      const toDate = new Date(query.to);
      if (Number.isNaN(toDate.getTime())) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Invalid "to" date');
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      dateFilter.$lte = toDate;
    }
    filter.createdAt = dateFilter;
  }

  return filter;
}

export async function listAdminEnquiries(query: AdminListEnquiriesQuery) {
  const filter = buildEnquiryFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Enquiry.countDocuments(filter),
  ]);

  return {
    enquiries: docs.map((doc) =>
      toAdminEnquiryDto(doc as unknown as EnquiryDocument)
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getAdminEnquiryById(id: string) {
  assertValidObjectId(id, 'enquiry');

  const doc = await Enquiry.findById(id)
    .populate('assignedTo', 'name email')
    .lean();

  if (!doc) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found');
  }

  return {
    enquiry: toAdminEnquiryDto(doc as unknown as EnquiryDocument),
  };
}

export async function updateAdminEnquiry(
  id: string,
  body: AdminUpdateEnquiryBody,
  actor: { id: string; name: string }
) {
  assertValidObjectId(id, 'enquiry');

  const existing = await Enquiry.findById(id).select('_id').lean();
  if (!existing) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};
  const pushFields: Record<string, unknown> = {};

  if (body.status !== undefined) {
    setFields.status = body.status;
  }

  if (body.quotedAmount !== undefined) {
    if (body.quotedAmount === null) {
      unsetFields.quotedAmount = 1;
    } else {
      setFields.quotedAmount = body.quotedAmount;
    }
  }

  if (body.assignedTo !== undefined) {
    if (body.assignedTo === null) {
      unsetFields.assignedTo = 1;
    } else {
      assertValidObjectId(body.assignedTo, 'user');
      const assigneeExists = await User.exists({ _id: body.assignedTo });
      if (!assigneeExists) {
        throw new AppError(
          400,
          'USER_NOT_FOUND',
          'Assigned user does not exist'
        );
      }
      setFields.assignedTo = body.assignedTo;
    }
  }

  if (body.internalNote && body.internalNote.trim().length > 0) {
    pushFields.internalNotes = {
      authorId: actor.id,
      authorName: actor.name,
      body: body.internalNote.trim(),
      createdAt: new Date(),
    };
  }

  const updateDoc: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;
  if (Object.keys(pushFields).length > 0) updateDoc.$push = pushFields;

  const updated =
    Object.keys(updateDoc).length > 0
      ? await Enquiry.findByIdAndUpdate(id, updateDoc, {
          new: true,
          runValidators: true,
        })
          .populate('assignedTo', 'name email')
          .lean()
      : await Enquiry.findById(id).populate('assignedTo', 'name email').lean();

  if (!updated) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found');
  }

  return {
    enquiry: toAdminEnquiryDto(updated as unknown as EnquiryDocument),
  };
}

export function neutralizeCsvFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function escapeCsvCell(raw: unknown): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = neutralizeCsvFormula(str);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function exportAdminEnquiriesCsv(
  query: AdminExportEnquiriesQuery
): Promise<string> {
  const filter = buildEnquiryFilter(query);
  const docs = await Enquiry.find(filter).sort({ createdAt: -1 }).lean();

  const header = [
    'Reference ID',
    'Created At',
    'Status',
    'Request Type',
    'Full Name',
    'Company',
    'Email',
    'Phone',
    'Item Count',
    'Total Amount',
    'Quoted Amount',
    'Notes',
  ].join(',');

  const rows = docs.map((doc) => {
    const itemCount = (doc.items ?? []).reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    return [
      escapeCsvCell(doc.referenceId),
      escapeCsvCell(doc.createdAt ? new Date(doc.createdAt).toISOString() : ''),
      escapeCsvCell(doc.status),
      escapeCsvCell(doc.requestType),
      escapeCsvCell(doc.fullName),
      escapeCsvCell(doc.companyName ?? ''),
      escapeCsvCell(doc.email),
      escapeCsvCell(doc.phone ?? ''),
      escapeCsvCell(itemCount),
      escapeCsvCell(doc.totalAmount),
      escapeCsvCell(
        doc.quotedAmount !== undefined && doc.quotedAmount !== null
          ? doc.quotedAmount
          : ''
      ),
      escapeCsvCell(doc.notes ?? ''),
    ].join(',');
  });

  return [header, ...rows].join('\r\n');
}

export async function deleteAdminEnquiry(id: string) {
  assertValidObjectId(id, 'enquiry');

  const deleted = await Enquiry.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found');
  }

  // Cascade-delete linked payments and clear CRM enquiry references
  const [deletedPayments] = await Promise.all([
    Payment.deleteMany({ enquiryId: deleted._id }),
    Deal.updateMany(
      { enquiryId: deleted._id },
      { $unset: { enquiryId: 1 } }
    ),
    CrmActivity.updateMany(
      { enquiryId: deleted._id },
      { $unset: { enquiryId: 1 } }
    ),
  ]);

  return {
    deleted: true,
    id: String(deleted._id),
    paymentsDeleted: deletedPayments.deletedCount ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Users CRUD (Admin & Staff)                                                 */
/* -------------------------------------------------------------------------- */

const BCRYPT_COST = 12;

export async function listAdminUsers() {
  const users = await User.find({})
    .select('name email role isActive lastLoginAt createdAt updatedAt')
    .sort({ role: 1, name: 1 })
    .lean();

  return {
    users: users.map((u) => ({
      id: String(u._id),
      _id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: Boolean(u.isActive),
      lastLoginAt: u.lastLoginAt ?? null,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    })),
  };
}

export async function createAdminUser(body: AdminCreateUserBody) {
  const normalizedEmail = body.email.trim().toLowerCase();
  const exists = await User.exists({ email: normalizedEmail });
  if (exists) {
    throw new AppError(
      409,
      'DUPLICATE_KEY',
      `A user with email "${normalizedEmail}" already exists`
    );
  }

  const passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);

  const created = await User.create({
    name: body.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: body.role ?? 'editor',
    isActive: body.isActive ?? true,
  });

  return {
    user: {
      id: String(created._id),
      _id: String(created._id),
      name: created.name,
      email: created.email,
      role: created.role,
      isActive: Boolean(created.isActive),
      lastLoginAt: created.lastLoginAt ?? null,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    },
  };
}

export async function updateAdminUser(
  id: string,
  body: AdminUpdateUserBody,
  actorId: string
) {
  assertValidObjectId(id, 'user');

  const existing = await User.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  if (String(existing._id) === actorId) {
    if (body.isActive === false) {
      throw new AppError(
        400,
        'CANNOT_DEACTIVATE_SELF',
        'You cannot deactivate your own account'
      );
    }
    if (body.role !== undefined && body.role !== 'admin') {
      throw new AppError(
        400,
        'CANNOT_DEMOTE_SELF',
        'You cannot remove admin privileges from your own account'
      );
    }
  }

  const setFields: Record<string, unknown> = {};
  if (body.name !== undefined) setFields.name = body.name.trim();
  if (body.role !== undefined) setFields.role = body.role;
  if (body.isActive !== undefined) setFields.isActive = body.isActive;
  if (body.password !== undefined) {
    setFields.passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);
  }

  const updated =
    Object.keys(setFields).length > 0
      ? await User.findByIdAndUpdate(
          id,
          { $set: setFields },
          { new: true, runValidators: true }
        )
          .select('name email role isActive lastLoginAt createdAt updatedAt')
          .lean()
      : existing;

  if (!updated) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  return {
    user: {
      id: String(updated._id),
      _id: String(updated._id),
      name: updated.name,
      email: updated.email,
      role: updated.role,
      isActive: Boolean(updated.isActive),
      lastLoginAt: updated.lastLoginAt ?? null,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function deleteAdminUser(id: string, actorId: string) {
  assertValidObjectId(id, 'user');

  if (id === actorId) {
    throw new AppError(
      400,
      'CANNOT_DELETE_SELF',
      'You cannot delete your own account'
    );
  }

  const deleted = await User.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  await Promise.all([
    Enquiry.updateMany(
      { assignedTo: deleted._id },
      { $unset: { assignedTo: 1 } }
    ),
    Customer.updateMany(
      { ownerId: deleted._id },
      { $unset: { ownerId: 1 } }
    ),
    Deal.updateMany(
      { ownerId: deleted._id },
      { $unset: { ownerId: 1 } }
    ),
  ]);

  return {
    deleted: true,
    id: String(deleted._id),
  };
}

/* -------------------------------------------------------------------------- */
/* Payments Admin                                                             */
/* -------------------------------------------------------------------------- */

function toAdminPaymentDto(doc: PaymentDocument, includeEvents = false) {
  return {
    _id: String(doc._id),
    enquiryId: String(doc.enquiryId),
    referenceId: doc.referenceId,
    customerEmail: doc.customerEmail,
    customerName: doc.customerName,
    amount: doc.amount,
    amountPaise: doc.amountPaise,
    currency: doc.currency,
    mode: doc.mode,
    status: doc.status,
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId ?? null,
    method: doc.method ?? null,
    failureCode: doc.failureCode ?? null,
    failureDescription: doc.failureDescription ?? null,
    refundId: doc.refundId ?? null,
    refundedAmountPaise: doc.refundedAmountPaise ?? 0,
    lastWebhookEvent: doc.lastWebhookEvent ?? null,
    lastWebhookAt: doc.lastWebhookAt ?? null,
    paidAt: doc.paidAt ?? null,
    webhookEventsCount: (doc.webhookEvents ?? []).length,
    ...(includeEvents
      ? {
          webhookEvents: (doc.webhookEvents ?? []).map((evt) => ({
            eventId: evt.eventId ?? null,
            event: evt.event,
            paymentId: evt.paymentId ?? null,
            status: evt.status,
            receivedAt: evt.receivedAt,
            payloadHash: evt.payloadHash,
          })),
        }
      : {}),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listAdminPayments(query: AdminListPaymentsQuery) {
  const filter: FilterQuery<PaymentDocument> = {};

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.mode && query.mode !== 'all') {
    filter.mode = query.mode;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { referenceId: regex },
      { customerEmail: regex },
      { customerName: regex },
      { razorpayOrderId: regex },
      { razorpayPaymentId: regex },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return {
    payments: docs.map((doc) =>
      toAdminPaymentDto(doc as unknown as PaymentDocument, false)
    ),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getAdminPaymentById(id: string) {
  assertValidObjectId(id, 'payment');

  const doc = await Payment.findById(id).lean();
  if (!doc) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
  }

  return {
    payment: toAdminPaymentDto(doc as unknown as PaymentDocument, true),
  };
}
