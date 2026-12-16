import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded';

export type PaymentMode = 'mock' | 'live';
export type PaymentCurrency = 'USD' | 'INR';

export interface PaymentWebhookAuditEntry {
  eventId?: string;
  event: string;
  paymentId?: string;
  status: string;
  receivedAt: Date;
  payloadHash: string;
}

export interface PaymentRefundEntry {
  refundId: string;
  amountPaise: number;
  status?: string;
  updatedAt: Date;
}

export interface PaymentDocument {
  _id: Types.ObjectId;
  enquiryId: Types.ObjectId;
  referenceId: string;
  customerEmail: string;
  customerName: string;
  amount: number;
  amountPaise: number;
  currency: PaymentCurrency;
  mode: PaymentMode;
  status: PaymentStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  method?: string;
  failureCode?: string;
  failureDescription?: string;
  refundId?: string;
  refundedAmountPaise: number;
  refunds: PaymentRefundEntry[];
  webhookEvents: PaymentWebhookAuditEntry[];
  lastWebhookEvent?: string;
  lastWebhookAt?: Date;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentWebhookAuditSchema = new Schema<PaymentWebhookAuditEntry>(
  {
    eventId: { type: String, trim: true, required: false },
    event: { type: String, trim: true, required: true },
    paymentId: { type: String, trim: true, required: false },
    status: { type: String, trim: true, required: true },
    receivedAt: { type: Date, required: true, default: () => new Date() },
    payloadHash: { type: String, trim: true, required: true },
  },
  { _id: false }
);

const paymentRefundEntrySchema = new Schema<PaymentRefundEntry>(
  {
    refundId: { type: String, trim: true, required: true },
    amountPaise: { type: Number, required: true, min: 0 },
    status: { type: String, trim: true, required: false },
    updatedAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false }
);

const paymentSchema = new Schema<PaymentDocument>(
  {
    enquiryId: {
      type: Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: true,
      index: true,
    },
    referenceId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 100,
      validate: {
        validator: (val: number) => Number.isInteger(val),
        message: 'amountPaise must be an integer',
      },
    },
    currency: {
      type: String,
      enum: ['USD', 'INR'],
      default: 'USD',
    },
    mode: {
      type: String,
      enum: ['mock', 'live'],
      required: true,
    },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      required: false,
      sparse: true,
      index: true,
    },
    method: { type: String, trim: true, required: false },
    failureCode: { type: String, trim: true, required: false },
    failureDescription: { type: String, trim: true, required: false },
    refundId: { type: String, trim: true, required: false },
    refundedAmountPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    refunds: {
      type: [paymentRefundEntrySchema],
      default: [],
    },
    webhookEvents: {
      type: [paymentWebhookAuditSchema],
      default: [],
    },
    lastWebhookEvent: { type: String, trim: true, required: false },
    lastWebhookAt: { type: Date, required: false },
    paidAt: { type: Date, required: false },
  },
  {
    collection: 'payments',
    timestamps: true,
  }
);

paymentSchema.index({ enquiryId: 1, status: 1, createdAt: -1 });
paymentSchema.index({ createdAt: -1 });

export const Payment: Model<PaymentDocument> =
  (mongoose.models.Payment as Model<PaymentDocument>) ||
  mongoose.model<PaymentDocument>('Payment', paymentSchema);
