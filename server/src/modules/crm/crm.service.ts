import type { FilterQuery, Types } from 'mongoose';
import { AppError } from '../../middleware/errorHandler';
import { CrmActivity, type CrmActivityDocument } from '../../models/CrmActivity';
import { Customer, type CustomerDocument } from '../../models/Customer';
import {
  DEAL_STAGES,
  Deal,
  STAGE_DEFAULT_PROBABILITY,
  type DealDocument,
  type DealStage,
} from '../../models/Deal';
import { Enquiry, type EnquiryDocument } from '../../models/Enquiry';
import { Payment } from '../../models/Payment';
import { User } from '../../models/User';
import { assertValidObjectId } from '../admin/admin.schema';
import type {
  ConvertEnquiryBody,
  CreateActivityBody,
  CreateCustomerBody,
  CreateDealBody,
  ListActivitiesQuery,
  ListCustomersQuery,
  ListDealsQuery,
  UpdateActivityBody,
  UpdateCustomerBody,
  UpdateDealBody,
} from './crm.schema';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalDate(raw: string | null | undefined, field: string): Date | undefined | null {
  if (raw === undefined) return undefined;
  if (raw === null || raw.trim() === '') return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', `Invalid "${field}" date`);
  }
  return parsed;
}

function toCustomerDto(doc: CustomerDocument & { ownerId?: unknown }) {
  return {
    _id: String(doc._id),
    name: doc.name,
    email: doc.email,
    phone: doc.phone ?? '',
    companyName: doc.companyName ?? '',
    source: doc.source,
    status: doc.status,
    tags: doc.tags ?? [],
    owner: doc.ownerId ?? null,
    lifetimeValue: Math.round((doc.lifetimeValue ?? 0) * 100) / 100,
    notes: doc.notes ?? '',
    lastContactedAt: doc.lastContactedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toDealDto(
  doc: DealDocument & {
    customerId?: unknown;
    ownerId?: unknown;
    enquiryId?: unknown;
  }
) {
  return {
    _id: String(doc._id),
    title: doc.title,
    customer: doc.customerId ?? null,
    enquiry: doc.enquiryId ?? null,
    stage: doc.stage,
    value: Math.round((doc.value ?? 0) * 100) / 100,
    currency: doc.currency ?? 'USD',
    probability: doc.probability ?? STAGE_DEFAULT_PROBABILITY[doc.stage],
    expectedCloseDate: doc.expectedCloseDate ?? null,
    owner: doc.ownerId ?? null,
    lostReason: doc.lostReason ?? '',
    notes: doc.notes ?? '',
    position: doc.position ?? 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toActivityDto(
  doc: CrmActivityDocument & {
    customerId?: unknown;
    dealId?: unknown;
    enquiryId?: unknown;
  }
) {
  return {
    _id: String(doc._id),
    customer: doc.customerId ?? null,
    deal: doc.dealId ?? null,
    enquiryId: doc.enquiryId ? String(doc.enquiryId) : null,
    type: doc.type,
    subject: doc.subject,
    body: doc.body ?? '',
    dueDate: doc.dueDate ?? null,
    completed: Boolean(doc.completed),
    completedAt: doc.completedAt ?? null,
    authorId: doc.authorId ? String(doc.authorId) : null,
    authorName: doc.authorName ?? 'System',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function computeCustomerLifetimeValue(email: string): Promise<number> {
  const agg = await Payment.aggregate<{ _id: null; total: number }>([
    { $match: { customerEmail: email.toLowerCase(), status: 'captured' } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return Math.round((agg[0]?.total ?? 0) * 100) / 100;
}

/* -------------------------------------------------------------------------- */
/* Integration hooks (called from enquiries & payments services)              */
/* -------------------------------------------------------------------------- */

export async function syncCustomerFromEnquiry(enquiry: EnquiryDocument): Promise<CustomerDocument> {
  const normalizedEmail = enquiry.email.trim().toLowerCase();
  const lifetimeValue = await computeCustomerLifetimeValue(normalizedEmail);

  let customer = await Customer.findOne({ email: normalizedEmail });
  if (!customer) {
    customer = await Customer.create({
      name: enquiry.fullName.trim(),
      email: normalizedEmail,
      phone: enquiry.phone ?? '',
      companyName: enquiry.companyName ?? '',
      source: 'enquiry',
      status: enquiry.paymentStatus === 'paid' ? 'active' : 'lead',
      tags: ['enquiry'],
      lifetimeValue,
      notes: '',
      lastContactedAt: enquiry.createdAt ?? new Date(),
    });
  } else {
    let changed = false;
    if (!customer.phone && enquiry.phone) {
      customer.phone = enquiry.phone;
      changed = true;
    }
    if (!customer.companyName && enquiry.companyName) {
      customer.companyName = enquiry.companyName;
      changed = true;
    }
    if (customer.lifetimeValue !== lifetimeValue) {
      customer.lifetimeValue = lifetimeValue;
      changed = true;
    }
    if (enquiry.paymentStatus === 'paid' && customer.status === 'lead') {
      customer.status = 'active';
      changed = true;
    }
    if (!customer.lastContactedAt || (enquiry.createdAt && enquiry.createdAt > customer.lastContactedAt)) {
      customer.lastContactedAt = enquiry.createdAt ?? new Date();
      changed = true;
    }
    if (changed) {
      await customer.save();
    }
  }

  const existingActivity = await CrmActivity.exists({
    enquiryId: enquiry._id,
    type: 'note',
    subject: { $regex: escapeRegex(enquiry.referenceId) },
  });

  if (!existingActivity) {
    await CrmActivity.create({
      customerId: customer._id,
      enquiryId: enquiry._id,
      type: 'note',
      subject: `Enquiry received: ${enquiry.referenceId}`,
      body: `${enquiry.requestType} submitted for $${enquiry.totalAmount.toFixed(2)}.`,
      completed: true,
      completedAt: new Date(),
      authorName: 'System',
    });
  }

  return customer;
}

export async function recordCrmPaymentEvent(
  email: string,
  enquiryId: Types.ObjectId,
  subject: string,
  body: string
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const customer = await Customer.findOne({ email: normalizedEmail });
  if (!customer) return;

  const lifetimeValue = await computeCustomerLifetimeValue(normalizedEmail);
  customer.lifetimeValue = lifetimeValue;
  if (lifetimeValue > 0 && customer.status === 'lead') {
    customer.status = 'active';
  }
  customer.lastContactedAt = new Date();
  await customer.save();

  await CrmActivity.create({
    customerId: customer._id,
    enquiryId,
    type: 'status_change',
    subject,
    body,
    completed: true,
    completedAt: new Date(),
    authorName: 'System',
  });
}

/* -------------------------------------------------------------------------- */
/* CRM Overview / Pipeline Summary                                            */
/* -------------------------------------------------------------------------- */

export async function getCrmOverview() {
  const now = new Date();

  const [
    totalCustomers,
    leadCustomers,
    activeCustomers,
    stageAgg,
    openTasksCount,
    overdueTasksCount,
    deals,
  ] = await Promise.all([
    Customer.countDocuments({}),
    Customer.countDocuments({ status: 'lead' }),
    Customer.countDocuments({ status: 'active' }),
    Deal.aggregate<{ _id: DealStage; count: number; totalValue: number; weightedValue: number }>([
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
          weightedValue: {
            $sum: { $multiply: ['$value', { $divide: ['$probability', 100] }] },
          },
        },
      },
    ]),
    CrmActivity.countDocuments({ type: 'task', completed: false }),
    CrmActivity.countDocuments({
      type: 'task',
      completed: false,
      dueDate: { $lt: now },
    }),
    Deal.find({})
      .populate('customerId', 'name email companyName status')
      .populate('ownerId', 'name email')
      .sort({ stage: 1, position: 1, updatedAt: -1 })
      .lean(),
  ]);

  const stageSummary: Record<DealStage, { count: number; totalValue: number; weightedValue: number }> = {
    lead: { count: 0, totalValue: 0, weightedValue: 0 },
    qualified: { count: 0, totalValue: 0, weightedValue: 0 },
    proposal: { count: 0, totalValue: 0, weightedValue: 0 },
    negotiation: { count: 0, totalValue: 0, weightedValue: 0 },
    won: { count: 0, totalValue: 0, weightedValue: 0 },
    lost: { count: 0, totalValue: 0, weightedValue: 0 },
  };

  let openDealsCount = 0;
  let openPipelineValue = 0;
  let weightedPipelineValue = 0;
  let wonRevenue = 0;

  for (const row of stageAgg) {
    if (!(row._id in stageSummary)) continue;
    const totalValue = Math.round(row.totalValue * 100) / 100;
    const weightedValue = Math.round(row.weightedValue * 100) / 100;
    stageSummary[row._id] = {
      count: row.count,
      totalValue,
      weightedValue,
    };

    if (row._id === 'won') {
      wonRevenue += totalValue;
    } else if (row._id !== 'lost') {
      openDealsCount += row.count;
      openPipelineValue += totalValue;
      weightedPipelineValue += weightedValue;
    }
  }

  const pipelineByStage: Record<DealStage, ReturnType<typeof toDealDto>[]> = {
    lead: [],
    qualified: [],
    proposal: [],
    negotiation: [],
    won: [],
    lost: [],
  };

  for (const deal of deals) {
    const dto = toDealDto(deal as unknown as DealDocument);
    pipelineByStage[dto.stage].push(dto);
  }

  return {
    kpis: {
      totalCustomers,
      leadCustomers,
      activeCustomers,
      openDealsCount,
      openPipelineValue: Math.round(openPipelineValue * 100) / 100,
      weightedPipelineValue: Math.round(weightedPipelineValue * 100) / 100,
      wonRevenue: Math.round(wonRevenue * 100) / 100,
      openTasksCount,
      overdueTasksCount,
    },
    stages: DEAL_STAGES,
    stageSummary,
    pipeline: pipelineByStage,
  };
}

export async function syncAllEnquiriesToCrm() {
  const enquiries = await Enquiry.find({}).sort({ createdAt: 1 }).lean();
  let syncedCustomers = 0;
  const seenEmails = new Set<string>();

  for (const enq of enquiries) {
    await syncCustomerFromEnquiry(enq as unknown as EnquiryDocument);
    const email = enq.email.trim().toLowerCase();
    if (!seenEmails.has(email)) {
      seenEmails.add(email);
      syncedCustomers += 1;
    }
  }

  // Also refresh lifetimeValue for every existing CRM customer from captured payments
  const customers = await Customer.find({}).select('_id email lifetimeValue status').lean();
  let updatedValues = 0;
  for (const c of customers) {
    const ltv = await computeCustomerLifetimeValue(c.email);
    if (ltv !== (c.lifetimeValue ?? 0) || (ltv > 0 && c.status === 'lead')) {
      await Customer.updateOne(
        { _id: c._id },
        {
          $set: {
            lifetimeValue: ltv,
            ...(ltv > 0 && c.status === 'lead' ? { status: 'active' } : {}),
          },
        }
      );
      updatedValues += 1;
    }
  }

  return {
    enquiriesProcessed: enquiries.length,
    customersSynced: syncedCustomers,
    lifetimeValuesUpdated: updatedValues,
  };
}

/* -------------------------------------------------------------------------- */
/* Customers CRUD                                                             */
/* -------------------------------------------------------------------------- */

export async function listCustomers(query: ListCustomersQuery) {
  const filter: FilterQuery<CustomerDocument> = {};

  if (query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.ownerId && query.ownerId !== 'all') {
    assertValidObjectId(query.ownerId, 'user');
    filter.ownerId = query.ownerId;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { companyName: regex },
      { phone: regex },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    Customer.find(filter)
      .populate('ownerId', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Customer.countDocuments(filter),
  ]);

  return {
    customers: docs.map((doc) => toCustomerDto(doc as unknown as CustomerDocument)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getCustomerDetail(id: string) {
  assertValidObjectId(id, 'customer');

  const customer = await Customer.findById(id)
    .populate('ownerId', 'name email')
    .lean();

  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  }

  const [deals, enquiries, payments, activities] = await Promise.all([
    Deal.find({ customerId: customer._id })
      .populate('ownerId', 'name email')
      .sort({ updatedAt: -1 })
      .lean(),
    Enquiry.find({ email: customer.email })
      .sort({ createdAt: -1 })
      .select('referenceId requestType status paymentStatus totalAmount quotedAmount paidAt createdAt')
      .lean(),
    Payment.find({ customerEmail: customer.email })
      .sort({ createdAt: -1 })
      .select('referenceId razorpayOrderId razorpayPaymentId amount currency mode status paidAt createdAt')
      .lean(),
    CrmActivity.find({ customerId: customer._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  return {
    customer: toCustomerDto(customer as unknown as CustomerDocument),
    deals: deals.map((d) => toDealDto(d as unknown as DealDocument)),
    enquiries: enquiries.map((e) => ({
      _id: String(e._id),
      referenceId: e.referenceId,
      requestType: e.requestType,
      status: e.status,
      paymentStatus: e.paymentStatus ?? 'unpaid',
      totalAmount: e.totalAmount,
      quotedAmount: e.quotedAmount ?? null,
      paidAt: e.paidAt ?? null,
      createdAt: e.createdAt,
    })),
    payments: payments.map((p) => ({
      _id: String(p._id),
      referenceId: p.referenceId,
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId ?? null,
      amount: p.amount,
      currency: p.currency,
      mode: p.mode,
      status: p.status,
      paidAt: p.paidAt ?? null,
      createdAt: p.createdAt,
    })),
    activities: activities.map((a) => toActivityDto(a as unknown as CrmActivityDocument)),
  };
}

export async function createCustomer(body: CreateCustomerBody) {
  const email = body.email.trim().toLowerCase();
  const existing = await Customer.exists({ email });
  if (existing) {
    throw new AppError(409, 'DUPLICATE_KEY', `A customer with email "${email}" already exists`);
  }

  let ownerId: string | undefined;
  if (body.ownerId) {
    assertValidObjectId(body.ownerId, 'user');
    const exists = await User.exists({ _id: body.ownerId });
    if (!exists) throw new AppError(400, 'USER_NOT_FOUND', 'Owner user does not exist');
    ownerId = body.ownerId;
  }

  const lifetimeValue = await computeCustomerLifetimeValue(email);

  const created = await Customer.create({
    name: body.name,
    email,
    phone: body.phone ?? '',
    companyName: body.companyName ?? '',
    source: body.source ?? 'manual',
    status: body.status ?? 'lead',
    tags: body.tags ?? [],
    ...(ownerId ? { ownerId } : {}),
    lifetimeValue,
    notes: body.notes ?? '',
  });

  const populated = await Customer.findById(created._id)
    .populate('ownerId', 'name email')
    .lean();

  return {
    customer: toCustomerDto(populated as unknown as CustomerDocument),
  };
}

export async function updateCustomer(id: string, body: UpdateCustomerBody) {
  assertValidObjectId(id, 'customer');

  const existing = await Customer.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (body.name !== undefined) setFields.name = body.name;
  if (body.email !== undefined) setFields.email = body.email.trim().toLowerCase();
  if (body.phone !== undefined) setFields.phone = body.phone;
  if (body.companyName !== undefined) setFields.companyName = body.companyName;
  if (body.status !== undefined) setFields.status = body.status;
  if (body.tags !== undefined) setFields.tags = body.tags;
  if (body.notes !== undefined) setFields.notes = body.notes;

  if (body.ownerId !== undefined) {
    if (body.ownerId === null || body.ownerId === '') {
      unsetFields.ownerId = 1;
    } else {
      assertValidObjectId(body.ownerId, 'user');
      const exists = await User.exists({ _id: body.ownerId });
      if (!exists) throw new AppError(400, 'USER_NOT_FOUND', 'Owner user does not exist');
      setFields.ownerId = body.ownerId;
    }
  }

  const parsedContactDate = parseOptionalDate(body.lastContactedAt, 'lastContactedAt');
  if (parsedContactDate === null) {
    unsetFields.lastContactedAt = 1;
  } else if (parsedContactDate instanceof Date) {
    setFields.lastContactedAt = parsedContactDate;
  }

  const updateDoc: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;

  const updated =
    Object.keys(updateDoc).length > 0
      ? await Customer.findByIdAndUpdate(id, updateDoc, {
          new: true,
          runValidators: true,
        })
          .populate('ownerId', 'name email')
          .lean()
      : await Customer.findById(id).populate('ownerId', 'name email').lean();

  if (!updated) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  }

  return {
    customer: toCustomerDto(updated as unknown as CustomerDocument),
  };
}

export async function deleteCustomer(id: string) {
  assertValidObjectId(id, 'customer');

  const deleted = await Customer.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  }

  const [deletedDeals, deletedActivities] = await Promise.all([
    Deal.deleteMany({ customerId: deleted._id }),
    CrmActivity.deleteMany({ customerId: deleted._id }),
  ]);

  return {
    deleted: true,
    id: String(deleted._id),
    dealsDeleted: deletedDeals.deletedCount ?? 0,
    activitiesDeleted: deletedActivities.deletedCount ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Deals CRUD                                                                 */
/* -------------------------------------------------------------------------- */

export async function listDeals(query: ListDealsQuery) {
  const filter: FilterQuery<DealDocument> = {};

  if (query.stage !== 'all') {
    filter.stage = query.stage;
  }
  if (query.customerId) {
    assertValidObjectId(query.customerId, 'customer');
    filter.customerId = query.customerId;
  }
  if (query.ownerId && query.ownerId !== 'all') {
    assertValidObjectId(query.ownerId, 'user');
    filter.ownerId = query.ownerId;
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { notes: regex }];
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    Deal.find(filter)
      .populate('customerId', 'name email companyName status')
      .populate('ownerId', 'name email')
      .sort({ stage: 1, position: 1, updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Deal.countDocuments(filter),
  ]);

  return {
    deals: docs.map((doc) => toDealDto(doc as unknown as DealDocument)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function createDeal(
  body: CreateDealBody,
  actor: { id: string; name: string }
) {
  assertValidObjectId(body.customerId, 'customer');
  const customer = await Customer.findById(body.customerId).lean();
  if (!customer) {
    throw new AppError(400, 'CUSTOMER_NOT_FOUND', 'Referenced customer does not exist');
  }

  if (body.enquiryId) {
    assertValidObjectId(body.enquiryId, 'enquiry');
    const enqExists = await Enquiry.exists({ _id: body.enquiryId });
    if (!enqExists) {
      throw new AppError(400, 'ENQUIRY_NOT_FOUND', 'Referenced enquiry does not exist');
    }
  }

  if (body.ownerId) {
    assertValidObjectId(body.ownerId, 'user');
    const ownerExists = await User.exists({ _id: body.ownerId });
    if (!ownerExists) {
      throw new AppError(400, 'USER_NOT_FOUND', 'Owner user does not exist');
    }
  }

  const expectedCloseDate = parseOptionalDate(body.expectedCloseDate, 'expectedCloseDate');
  const stage = body.stage ?? 'lead';
  const probability = body.probability ?? STAGE_DEFAULT_PROBABILITY[stage];

  const created = await Deal.create({
    title: body.title,
    customerId: customer._id,
    ...(body.enquiryId ? { enquiryId: body.enquiryId } : {}),
    stage,
    value: body.value,
    currency: body.currency.toUpperCase(),
    probability,
    ...(expectedCloseDate instanceof Date ? { expectedCloseDate } : {}),
    ...(body.ownerId ? { ownerId: body.ownerId } : {}),
    notes: body.notes ?? '',
  });

  if (stage === 'won' && customer.status === 'lead') {
    await Customer.updateOne({ _id: customer._id }, { $set: { status: 'active' } });
  }

  await CrmActivity.create({
    customerId: customer._id,
    dealId: created._id,
    ...(body.enquiryId ? { enquiryId: body.enquiryId } : {}),
    type: 'status_change',
    subject: `Deal created: ${created.title}`,
    body: `Stage set to "${stage}" ($${created.value.toFixed(2)}).`,
    completed: true,
    completedAt: new Date(),
    authorId: actor.id,
    authorName: actor.name,
  });

  const populated = await Deal.findById(created._id)
    .populate('customerId', 'name email companyName status')
    .populate('ownerId', 'name email')
    .lean();

  return {
    deal: toDealDto(populated as unknown as DealDocument),
  };
}

export async function updateDeal(
  id: string,
  body: UpdateDealBody,
  actor: { id: string; name: string }
) {
  assertValidObjectId(id, 'deal');

  const existing = await Deal.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'DEAL_NOT_FOUND', 'Deal not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (body.title !== undefined) setFields.title = body.title;
  if (body.value !== undefined) setFields.value = body.value;
  if (body.currency !== undefined) setFields.currency = body.currency.toUpperCase();
  if (body.lostReason !== undefined) setFields.lostReason = body.lostReason;
  if (body.notes !== undefined) setFields.notes = body.notes;
  if (body.position !== undefined) setFields.position = body.position;

  const stageChanged = body.stage !== undefined && body.stage !== existing.stage;
  if (body.stage !== undefined) {
    setFields.stage = body.stage;
    if (body.probability === undefined && stageChanged) {
      setFields.probability = STAGE_DEFAULT_PROBABILITY[body.stage];
    }
  }
  if (body.probability !== undefined) {
    setFields.probability = body.probability;
  }

  if (body.ownerId !== undefined) {
    if (body.ownerId === null || body.ownerId === '') {
      unsetFields.ownerId = 1;
    } else {
      assertValidObjectId(body.ownerId, 'user');
      const exists = await User.exists({ _id: body.ownerId });
      if (!exists) throw new AppError(400, 'USER_NOT_FOUND', 'Owner user does not exist');
      setFields.ownerId = body.ownerId;
    }
  }

  const parsedCloseDate = parseOptionalDate(body.expectedCloseDate, 'expectedCloseDate');
  if (parsedCloseDate === null) {
    unsetFields.expectedCloseDate = 1;
  } else if (parsedCloseDate instanceof Date) {
    setFields.expectedCloseDate = parsedCloseDate;
  }

  const updateDoc: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;

  const updated =
    Object.keys(updateDoc).length > 0
      ? await Deal.findByIdAndUpdate(id, updateDoc, {
          new: true,
          runValidators: true,
        })
          .populate('customerId', 'name email companyName status')
          .populate('ownerId', 'name email')
          .lean()
      : await Deal.findById(id)
          .populate('customerId', 'name email companyName status')
          .populate('ownerId', 'name email')
          .lean();

  if (!updated) {
    throw new AppError(404, 'DEAL_NOT_FOUND', 'Deal not found');
  }

  if (stageChanged && body.stage) {
    if (body.stage === 'won') {
      await Customer.updateOne(
        { _id: existing.customerId, status: 'lead' },
        { $set: { status: 'active' } }
      );
    }

    await CrmActivity.create({
      customerId: existing.customerId,
      dealId: existing._id,
      ...(existing.enquiryId ? { enquiryId: existing.enquiryId } : {}),
      type: 'status_change',
      subject: `Deal stage changed: ${updated.title}`,
      body: `Moved from "${existing.stage}" to "${body.stage}"${
        body.stage === 'lost' && body.lostReason ? ` (${body.lostReason})` : ''
      }.`,
      completed: true,
      completedAt: new Date(),
      authorId: actor.id,
      authorName: actor.name,
    });
  }

  return {
    deal: toDealDto(updated as unknown as DealDocument),
  };
}

export async function deleteDeal(id: string) {
  assertValidObjectId(id, 'deal');

  const deleted = await Deal.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'DEAL_NOT_FOUND', 'Deal not found');
  }

  await CrmActivity.deleteMany({ dealId: deleted._id });

  return {
    deleted: true,
    id: String(deleted._id),
  };
}

/* -------------------------------------------------------------------------- */
/* Activities & Follow-up Tasks CRUD                                          */
/* -------------------------------------------------------------------------- */

export async function listActivities(query: ListActivitiesQuery) {
  const filter: FilterQuery<CrmActivityDocument> = {};

  if (query.customerId) {
    assertValidObjectId(query.customerId, 'customer');
    filter.customerId = query.customerId;
  }
  if (query.dealId) {
    assertValidObjectId(query.dealId, 'deal');
    filter.dealId = query.dealId;
  }
  if (query.type !== 'all') {
    filter.type = query.type;
  }
  if (query.completed === 'true') {
    filter.completed = true;
  } else if (query.completed === 'false') {
    filter.completed = false;
  }
  if (query.overdue === 'true') {
    filter.type = 'task';
    filter.completed = false;
    filter.dueDate = { $lt: new Date() };
  }

  const skip = (query.page - 1) * query.limit;
  const [docs, total] = await Promise.all([
    CrmActivity.find(filter)
      .populate('customerId', 'name email companyName')
      .populate('dealId', 'title stage value')
      .sort({ completed: 1, dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    CrmActivity.countDocuments(filter),
  ]);

  return {
    activities: docs.map((doc) => toActivityDto(doc as unknown as CrmActivityDocument)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function createActivity(
  body: CreateActivityBody,
  actor: { id: string; name: string }
) {
  assertValidObjectId(body.customerId, 'customer');
  const customerExists = await Customer.exists({ _id: body.customerId });
  if (!customerExists) {
    throw new AppError(400, 'CUSTOMER_NOT_FOUND', 'Referenced customer does not exist');
  }

  if (body.dealId) {
    assertValidObjectId(body.dealId, 'deal');
    const dealExists = await Deal.exists({ _id: body.dealId });
    if (!dealExists) {
      throw new AppError(400, 'DEAL_NOT_FOUND', 'Referenced deal does not exist');
    }
  }

  const dueDate = parseOptionalDate(body.dueDate, 'dueDate');
  const completed = body.type === 'task' ? Boolean(body.completed) : true;

  const created = await CrmActivity.create({
    customerId: body.customerId,
    ...(body.dealId ? { dealId: body.dealId } : {}),
    ...(body.enquiryId ? { enquiryId: body.enquiryId } : {}),
    type: body.type,
    subject: body.subject,
    body: body.body ?? '',
    ...(dueDate instanceof Date ? { dueDate } : {}),
    completed,
    ...(completed ? { completedAt: new Date() } : {}),
    authorId: actor.id,
    authorName: actor.name,
  });

  if (body.type === 'call' || body.type === 'email' || body.type === 'meeting') {
    await Customer.updateOne(
      { _id: body.customerId },
      { $set: { lastContactedAt: new Date() } }
    );
  }

  const populated = await CrmActivity.findById(created._id)
    .populate('customerId', 'name email companyName')
    .populate('dealId', 'title stage value')
    .lean();

  return {
    activity: toActivityDto(populated as unknown as CrmActivityDocument),
  };
}

export async function updateActivity(id: string, body: UpdateActivityBody) {
  assertValidObjectId(id, 'activity');

  const existing = await CrmActivity.findById(id).lean();
  if (!existing) {
    throw new AppError(404, 'ACTIVITY_NOT_FOUND', 'Activity not found');
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (body.subject !== undefined) setFields.subject = body.subject;
  if (body.body !== undefined) setFields.body = body.body;

  const parsedDue = parseOptionalDate(body.dueDate, 'dueDate');
  if (parsedDue === null) {
    unsetFields.dueDate = 1;
  } else if (parsedDue instanceof Date) {
    setFields.dueDate = parsedDue;
  }

  if (body.completed !== undefined) {
    setFields.completed = body.completed;
    if (body.completed) {
      setFields.completedAt = new Date();
    } else {
      unsetFields.completedAt = 1;
    }
  }

  const updateDoc: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateDoc.$unset = unsetFields;

  const updated = await CrmActivity.findByIdAndUpdate(id, updateDoc, {
    new: true,
    runValidators: true,
  })
    .populate('customerId', 'name email companyName')
    .populate('dealId', 'title stage value')
    .lean();

  if (!updated) {
    throw new AppError(404, 'ACTIVITY_NOT_FOUND', 'Activity not found');
  }

  return {
    activity: toActivityDto(updated as unknown as CrmActivityDocument),
  };
}

export async function deleteActivity(id: string) {
  assertValidObjectId(id, 'activity');

  const deleted = await CrmActivity.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError(404, 'ACTIVITY_NOT_FOUND', 'Activity not found');
  }

  return {
    deleted: true,
    id: String(deleted._id),
  };
}

/* -------------------------------------------------------------------------- */
/* Convert Enquiry → Customer + Deal                                          */
/* -------------------------------------------------------------------------- */

function mapEnquiryStatusToDealStage(status: EnquiryDocument['status']): DealStage {
  switch (status) {
    case 'reviewing':
      return 'qualified';
    case 'quoted':
      return 'proposal';
    case 'won':
      return 'won';
    case 'closed':
      return 'lost';
    case 'new':
    default:
      return 'lead';
  }
}

export async function convertEnquiryToDeal(
  enquiryId: string,
  body: ConvertEnquiryBody,
  actor: { id: string; name: string }
) {
  assertValidObjectId(enquiryId, 'enquiry');

  const enquiry = await Enquiry.findById(enquiryId).lean();
  if (!enquiry) {
    throw new AppError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found');
  }

  const customer = await syncCustomerFromEnquiry(enquiry as unknown as EnquiryDocument);

  const existingDeal = await Deal.findOne({ enquiryId: enquiry._id })
    .populate('customerId', 'name email companyName status')
    .populate('ownerId', 'name email')
    .lean();

  if (existingDeal) {
    return {
      created: false,
      customer: toCustomerDto(customer as unknown as CustomerDocument),
      deal: toDealDto(existingDeal as unknown as DealDocument),
    };
  }

  const stage = body.stage ?? mapEnquiryStatusToDealStage(enquiry.status);
  const value = enquiry.quotedAmount ?? enquiry.totalAmount;
  const title =
    body.title?.trim() ||
    `${enquiry.companyName || enquiry.fullName} — ${enquiry.referenceId}`;

  const createdDeal = await createDeal(
    {
      title,
      customerId: String(customer._id),
      enquiryId: String(enquiry._id),
      stage,
      value,
      currency: 'USD',
      expectedCloseDate: body.expectedCloseDate ?? null,
      ownerId: body.ownerId ?? (enquiry.assignedTo ? String(enquiry.assignedTo) : null),
      notes: enquiry.notes || `Converted from enquiry ${enquiry.referenceId} (${enquiry.requestType}).`,
    },
    actor
  );

  return {
    created: true,
    customer: toCustomerDto(customer as unknown as CustomerDocument),
    deal: createdDeal.deal,
  };
}
