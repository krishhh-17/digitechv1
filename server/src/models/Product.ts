import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface ProductImage {
  url: string;
  publicId: string;
  alt: string;
  isPrimary: boolean;
}

export interface ProductRating {
  rate: number;
  count: number;
}

export interface ProductAttrs {
  legacyId: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  category: Types.ObjectId;
  images?: ProductImage[];
  rating?: ProductRating;
  stockQty?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  specs?: Map<string, string> | Record<string, string>;
}

export interface ProductDocument {
  _id: Types.ObjectId;
  legacyId: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  category: Types.ObjectId;
  images: ProductImage[];
  rating: ProductRating;
  stockQty: number;
  isFeatured: boolean;
  isActive: boolean;
  specs: Map<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

const productImageSchema = new Schema<ProductImage>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '', trim: true },
    alt: { type: String, default: '', trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const productRatingSchema = new Schema<ProductRating>(
  {
    rate: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const productSchema = new Schema<ProductDocument>(
  {
    legacyId: { type: Number, required: true, unique: true },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator: (val: ProductImage[]) => val.length <= 5,
        message: 'A product can have at most 5 images',
      },
    },
    rating: {
      type: productRatingSchema,
      default: () => ({ rate: 0, count: 0 }),
    },
    stockQty: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    specs: {
      type: Map,
      of: String,
      default: () => new Map<string, string>(),
    },
  },
  {
    collection: 'products',
    timestamps: true,
  }
);

productSchema.index({ title: 'text', description: 'text', sku: 'text' });
productSchema.index({ category: 1, isActive: 1, price: 1 });
productSchema.index({ 'rating.rate': -1 });

export const Product: Model<ProductDocument> =
  (mongoose.models.Product as Model<ProductDocument>) ||
  mongoose.model<ProductDocument>('Product', productSchema);
