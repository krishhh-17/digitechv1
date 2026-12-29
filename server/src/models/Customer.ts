import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type CustomerStatus = 'lead' | 'active' | 'inactive';
export type CustomerSource = 'enquiry' | 'manual' | 'import';

export interface CustomerDocument {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  source: CustomerSource;
  status: CustomerStatus;
  tags: string[];
  ownerId?: Types.ObjectId;
  lifetimeValue: number;
  notes: string;
  passwordHash?: string;
  lastLoginAt?: Date;
  lastContactedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<CustomerDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: '', trim: true },
    companyName: { type: String, default: '', trim: true },
    source: {
      type: String,
      enum: ['enquiry', 'manual', 'import'],
      default: 'manual',
    },
    status: {
      type: String,
      enum: ['lead', 'active', 'inactive'],
      default: 'lead',
    },
    tags: { type: [String], default: [] },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    lifetimeValue: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '', trim: true },
    passwordHash: { type: String, select: false, required: false },
    lastLoginAt: { type: Date, required: false },
    lastContactedAt: { type: Date, required: false },
  },
  {
    collection: 'customers',
    timestamps: true,
  }
);

customerSchema.index({ status: 1, updatedAt: -1 });
customerSchema.index({ ownerId: 1 });
customerSchema.index({ companyName: 1 });

export const Customer: Model<CustomerDocument> =
  (mongoose.models.Customer as Model<CustomerDocument>) ||
  mongoose.model<CustomerDocument>('Customer', customerSchema);
