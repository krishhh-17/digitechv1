import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type UserRole = 'admin' | 'editor';

export interface UserAttrs {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
  isActive?: boolean;
  lastLoginAt?: Date;
}

export interface UserDocument {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['admin', 'editor'],
      required: true,
      default: 'editor',
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, required: false },
  },
  {
    collection: 'users',
    timestamps: true,
  }
);

export const User: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument>) ||
  mongoose.model<UserDocument>('User', userSchema);
