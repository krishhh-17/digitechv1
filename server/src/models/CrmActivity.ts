import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type CrmActivityType =
  | 'note'
  | 'call'
  | 'email'
  | 'meeting'
  | 'status_change'
  | 'task';

export interface CrmActivityDocument {
  _id: Types.ObjectId;
  customerId: Types.ObjectId;
  dealId?: Types.ObjectId;
  enquiryId?: Types.ObjectId;
  type: CrmActivityType;
  subject: string;
  body: string;
  dueDate?: Date;
  completed: boolean;
  completedAt?: Date;
  authorId?: Types.ObjectId;
  authorName: string;
  createdAt: Date;
  updatedAt: Date;
}

const crmActivitySchema = new Schema<CrmActivityDocument>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    dealId: {
      type: Schema.Types.ObjectId,
      ref: 'Deal',
      required: false,
    },
    enquiryId: {
      type: Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: false,
    },
    type: {
      type: String,
      enum: ['note', 'call', 'email', 'meeting', 'status_change', 'task'],
      required: true,
      default: 'note',
    },
    subject: { type: String, required: true, trim: true },
    body: { type: String, default: '', trim: true },
    dueDate: { type: Date, required: false },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, required: false },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    authorName: { type: String, default: 'System', trim: true },
  },
  {
    collection: 'crm_activities',
    timestamps: true,
  }
);

crmActivitySchema.index({ customerId: 1, createdAt: -1 });
crmActivitySchema.index({ dealId: 1, createdAt: -1 });
crmActivitySchema.index({ type: 1, completed: 1, dueDate: 1 });

export const CrmActivity: Model<CrmActivityDocument> =
  (mongoose.models.CrmActivity as Model<CrmActivityDocument>) ||
  mongoose.model<CrmActivityDocument>('CrmActivity', crmActivitySchema);
