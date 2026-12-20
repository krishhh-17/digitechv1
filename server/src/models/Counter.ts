import mongoose, { Schema, type Model } from 'mongoose';

export const PRODUCT_LEGACY_ID_COUNTER = 'product_legacy_id';

export interface CounterDocument {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<CounterDocument>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  {
    collection: 'counters',
    versionKey: false,
  }
);

export const Counter: Model<CounterDocument> =
  (mongoose.models.Counter as Model<CounterDocument>) ||
  mongoose.model<CounterDocument>('Counter', counterSchema);

export async function getNextSequence(name: string): Promise<number> {
  const doc = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  ).lean();

  return doc.seq;
}

export async function ensureCounterMinimum(
  name: string,
  minSeq: number
): Promise<void> {
  await Counter.findByIdAndUpdate(
    name,
    { $max: { seq: minSeq } },
    { upsert: true }
  );
}
