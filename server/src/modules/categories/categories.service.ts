import { Category, type CategoryThumbnail } from '../../models/Category';
import { Product } from '../../models/Product';

export interface PublicCategoryDto {
  _id: string;
  name: string;
  slug: string;
  description: string;
  thumbnail?: CategoryThumbnail;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export async function listPublicCategories(): Promise<PublicCategoryDto[]> {
  const categories = await Category.find({ isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  if (categories.length === 0) {
    return [];
  }

  const categoryIds = categories.map((c) => c._id);
  const counts = await Product.aggregate<{ _id: unknown; count: number }>([
    {
      $match: {
        isActive: true,
        category: { $in: categoryIds },
      },
    },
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

  return categories.map((cat) => ({
    _id: String(cat._id),
    name: cat.name,
    slug: cat.slug,
    description: cat.description ?? '',
    ...(cat.thumbnail ? { thumbnail: cat.thumbnail } : {}),
    sortOrder: cat.sortOrder ?? 0,
    isActive: Boolean(cat.isActive),
    productCount: countMap.get(String(cat._id)) ?? 0,
  }));
}
