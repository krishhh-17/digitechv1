import mongoose, { Schema, type Model, type Types } from 'mongoose';

export type DealStage =
  | 'lead'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';

export const DEAL_STAGES: DealStage[] = [
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
];

export const STAGE_DEFAULT_PROBABILITY: Record<DealStage, number> = {
  lead: 10,
  qualified: 30,
  proposal: 55,
  negotiation: 80,
  won: 100,
  lost: 0,
};

export interface DealDocument {
  _id: Types.ObjectId;
  title: string;
  customerId: Types.ObjectId;
  enquiryId?: Types.ObjectId;
  stage: DealStage;
  value: number;
  currency: string;
  probability: number;
  expectedCloseDate?: Date;
  ownerId?: Types.ObjectId;
  lostReason: string;
  notes: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

const dealSchema = new Schema<DealDocument>(
  {
    title: { type: String, required: true, trim: true },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    enquiryId: {
      type: Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: false,
    },
    stage: {
      type: String,
      enum: DEAL_STAGES,
      default: 'lead',
    },
    value: { type: Number, required: true, default: 0, min: 0 },
    currency: { type: String, default: 'USD', trim: true, uppercase: true },
    probability: { type: Number, default: 10, min: 0, max: 100 },
    expectedCloseDate: { type: Date, required: false },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    lostReason: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    position: { type: Number, default: 0 },
  },
  {
    collection: 'deals',
    timestamps: true,
  }
);

dealSchema.index({ stage: 1, position: 1, updatedAt: -1 });
dealSchema.index({ customerId: 1 });
dealSchema.index({ enquiryId: 1 });
dealSchema.index({ ownerId: 1 });

export const Deal: Model<DealDocument> =
  (mongoose.models.Deal as Model<DealDocument>) ||
  mongoose.model<DealDocument>('Deal', dealSchema);
