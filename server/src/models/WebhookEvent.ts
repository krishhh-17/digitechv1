import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type WebhookEventStatus = 'processing' | 'processed' | 'ignored';

export interface WebhookEventDocument {
  _id: Types.ObjectId;
  eventKey: string;
  event: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: WebhookEventStatus;
  receivedAt: Date;
}

const webhookEventSchema = new Schema<WebhookEventDocument>(
  {
    eventKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    event: {
      type: String,
      required: true,
      trim: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      required: false,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      required: false,
    },
    status: {
      type: String,
      enum: ['processing', 'processed', 'ignored'],
      default: 'processed',
    },
    receivedAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  {
    collection: 'webhook_events',
  }
);

webhookEventSchema.index({ receivedAt: -1 });

export const WebhookEvent: Model<WebhookEventDocument> =
  (mongoose.models.WebhookEvent as Model<WebhookEventDocument>) ||
  mongoose.model<WebhookEventDocument>('WebhookEvent', webhookEventSchema);
