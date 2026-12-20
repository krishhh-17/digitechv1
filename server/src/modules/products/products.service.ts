import { Types, type FilterQuery, type SortOrder } from 'mongoose';
import { AppError } from '../../middleware/errorHandler';
import { Category, type CategoryDocument } from '../../models/Category';
import { Product, type ProductDocument } from '../../models/Product';
import {
  toProductDto,
  type ProductDto,
  type ProductSourceLike,
} from './products.mapper';
import type { ListProductsQuery } from './products.schema';

export interface ProductPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListPublicProductsResult {
  products: ProductDto[];
  pagination: ProductPaginationMeta;
}

export interface PublicProductDetailResult {
  product: ProductDto;
  related: ProductDto[];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSortSpec(
  sort: ListProductsQuery['sort']
): Record<string, SortOrder> {
  switch (sort) {
    case 'price-asc':
      return { price: 1, legacyId: 1 };
    case 'price-desc':
      return { price: -1, legacyId: 1 };
    case 'rating-desc':
      return { 'rating.rate': -1, 'rating.count': -1, legacyId: 1 };
    case 'name-asc':
      return { title: 1, legacyId: 1 };
    case 'newest':
      return { createdAt: -1, legacyId: -1 };
    case 'default':
    default:
      return { legacyId: 1 };
  }
}

export async function listPublicProducts(
  query: ListProductsQuery
): Promise<ListPublicProductsResult> {
  const activeCategories = await Category.find({ isActive: true })
    .select('_id slug name')
    .lean();

  if (activeCategories.length === 0) {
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

  let allowedCategoryIds = activeCategories.map((c) => c._id);

  if (query.category) {
    const rawCat = query.category.trim();
    const lowerCat = rawCat.toLowerCase();
    const isObjectId = /^[a-fA-F0-9]{24}$/.test(rawCat);

    const matched = activeCategories.filter((cat) => {
      if (isObjectId && String(cat._id) === rawCat) return true;
      if (cat.slug.toLowerCase() === lowerCat) return true;
      if (cat.name.toLowerCase() === lowerCat) return true;
      return false;
    });

    if (matched.length === 0) {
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

    allowedCategoryIds = matched.map((c) => c._id);
  }

  const filter: FilterQuery<ProductDocument> = {
    isActive: true,
    category: { $in: allowedCategoryIds },
  };

  if (query.search) {
    const searchRegex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { sku: searchRegex },
    ];
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: { $gte?: number; $lte?: number } = {};
    if (query.minPrice !== undefined) priceFilter.$gte = query.minPrice;
    if (query.maxPrice !== undefined) priceFilter.$lte = query.maxPrice;
    filter.price = priceFilter;
  }

  if (query.minRating !== undefined) {
    filter['rating.rate'] = { $gte: query.minRating };
  }

  if (query.featured !== undefined) {
    filter.isFeatured = query.featured === 'true';
  }

  const skip = (query.page - 1) * query.limit;
  const sortSpec = buildSortSpec(query.sort);

  const [docs, total] = await Promise.all([
    Product.find(filter)
      .populate<{ category: Pick<CategoryDocument, '_id' | 'slug' | 'name' | 'isActive'> }>({
        path: 'category',
        select: 'slug name isActive',
      })
      .sort(sortSpec)
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: docs.map((doc) => toProductDto(doc as unknown as ProductSourceLike)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getPublicProductByIdOrSlug(
  idOrSlug: string
): Promise<PublicProductDetailResult> {
  const trimmed = idOrSlug.trim();
  const populateCategory = {
    path: 'category',
    select: 'slug name isActive',
  };

  let productDoc: (ProductSourceLike & { _id: Types.ObjectId }) | null = null;

  if (/^[a-fA-F0-9]{24}$/.test(trimmed)) {
    productDoc = (await Product.findOne({ _id: trimmed, isActive: true })
      .populate(populateCategory)
      .lean()) as (ProductSourceLike & { _id: Types.ObjectId }) | null;
  } else if (/^\d+$/.test(trimmed)) {
    productDoc = (await Product.findOne({
      legacyId: Number(trimmed),
      isActive: true,
    })
      .populate(populateCategory)
      .lean()) as (ProductSourceLike & { _id: Types.ObjectId }) | null;
  } else {
    productDoc = (await Product.findOne({
      slug: trimmed.toLowerCase(),
      isActive: true,
    })
      .populate(populateCategory)
      .lean()) as (ProductSourceLike & { _id: Types.ObjectId }) | null;

    if (!productDoc) {
      productDoc = (await Product.findOne({
        sku: trimmed.toUpperCase(),
        isActive: true,
      })
        .populate(populateCategory)
        .lean()) as (ProductSourceLike & { _id: Types.ObjectId }) | null;
    }
  }

  if (!productDoc) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  const populatedCategory = productDoc.category as
    | { _id?: Types.ObjectId; slug?: string; isActive?: boolean }
    | null
    | undefined;

  if (!populatedCategory || populatedCategory.isActive === false) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  const categoryId = populatedCategory._id;
  const relatedDocs = categoryId
    ? await Product.find({
        category: categoryId,
        isActive: true,
        _id: { $ne: productDoc._id },
      })
        .populate(populateCategory)
        .sort({ 'rating.rate': -1, legacyId: 1 })
        .limit(3)
        .lean()
    : [];

  return {
    product: toProductDto(productDoc),
    related: relatedDocs.map((doc) =>
      toProductDto(doc as unknown as ProductSourceLike)
    ),
  };
}
