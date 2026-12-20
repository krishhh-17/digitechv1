import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface CategoryThumbnail {
  url: string;
  publicId: string;
}

export interface CategoryAttrs {
  name: string;
  slug: string;
  description?: string;
  thumbnail?: CategoryThumbnail;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CategoryDocument extends CategoryAttrs {
  _id: Types.ObjectId;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const thumbnailSchema = new Schema<CategoryThumbnail>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const categorySchema = new Schema<CategoryDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String, default: '' },
    thumbnail: { type: thumbnailSchema, required: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    collection: 'categories',
    timestamps: true,
  }
);

categorySchema.index({ isActive: 1, sortOrder: 1 });

export const Category: Model<CategoryDocument> =
  (mongoose.models.Category as Model<CategoryDocument>) ||
  mongoose.model<CategoryDocument>('Category', categorySchema);
