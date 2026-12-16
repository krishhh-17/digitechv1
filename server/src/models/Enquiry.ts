import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type EnquiryRequestType =
  | 'Quotation Request'
  | 'Bulk Order Enquiry'
  | 'Technical Support'
  | 'Installation Consultation';

export type EnquiryStatus = 'new' | 'reviewing' | 'quoted' | 'won' | 'closed';

export type EnquiryPaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded';

export interface EnquiryItemSnapshot {
  productId: Types.ObjectId;
  legacyId?: number;
  sku: string;
  title: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface EnquiryInternalNote {
  _id?: Types.ObjectId;
  authorId: Types.ObjectId;
  authorName: string;
  body: string;
  createdAt: Date;
}

export interface EnquiryDocument {
  _id: Types.ObjectId;
  referenceId: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  requestType: EnquiryRequestType;
  notes: string;
  items: EnquiryItemSnapshot[];
  totalAmount: number;
  status: EnquiryStatus;
  assignedTo?: Types.ObjectId;
  internalNotes: EnquiryInternalNote[];
  quotedAmount?: number;
  paymentStatus?: EnquiryPaymentStatus;
  latestPaymentId?: Types.ObjectId;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const enquiryItemSchema = new Schema<EnquiryItemSnapshot>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    legacyId: { type: Number, required: false },
    sku: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 999 },
    imageUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const internalNoteSchema = new Schema<EnquiryInternalNote>(
  {
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { _id: true }
);

const enquirySchema = new Schema<EnquiryDocument>(
  {
    referenceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: { type: String, required: true, trim: true },
    companyName: { type: String, default: '', trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: '', trim: true },
    requestType: {
      type: String,
      enum: [
        'Quotation Request',
        'Bulk Order Enquiry',
        'Technical Support',
        'Installation Consultation',
      ],
      required: true,
    },
    notes: { type: String, default: '', trim: true },
    items: { type: [enquiryItemSchema], default: [] },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['new', 'reviewing', 'quoted', 'won', 'closed'],
      default: 'new',
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    internalNotes: { type: [internalNoteSchema], default: [] },
    quotedAmount: { type: Number, min: 0, required: false },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'failed', 'refunded'],
      default: 'unpaid',
    },
    latestPaymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
      required: false,
    },
    paidAt: { type: Date, required: false },
  },
  {
    collection: 'enquiries',
    timestamps: true,
  }
);

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ email: 1 });

export const Enquiry: Model<EnquiryDocument> =
  (mongoose.models.Enquiry as Model<EnquiryDocument>) ||
  mongoose.model<EnquiryDocument>('Enquiry', enquirySchema);
