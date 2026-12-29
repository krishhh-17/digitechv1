import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { Customer, type CustomerDocument } from '../../models/Customer';
import { Enquiry } from '../../models/Enquiry';
import { Payment } from '../../models/Payment';
import type {
  CustomerLoginBody,
  CustomerRegisterBody,
  CustomerUpdateProfileBody,
} from './customerAuth.schema';

const BCRYPT_COST = 12;

export interface CustomerProfileDto {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  status: CustomerDocument['status'];
  lifetimeValue: number;
  lastLoginAt: Date | null;
  createdAt: Date;
}

function toCustomerProfile(doc: CustomerDocument): CustomerProfileDto {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    phone: doc.phone ?? '',
    companyName: doc.companyName ?? '',
    status: doc.status,
    lifetimeValue: Math.round((doc.lifetimeValue ?? 0) * 100) / 100,
    lastLoginAt: doc.lastLoginAt ?? null,
    createdAt: doc.createdAt,
  };
}

function signCustomerToken(customerId: string, email: string): string {
  return jwt.sign(
    {
      sub: customerId,
      email,
      kind: 'customer',
    },
    env.JWT_SECRET,
    {
      expiresIn: '7d',
    }
  );
}

export async function registerCustomer(body: CustomerRegisterBody) {
  const email = body.email.trim().toLowerCase();
  const existing = await Customer.findOne({ email }).select('+passwordHash');

  if (existing && existing.passwordHash) {
    throw new AppError(
      409,
      'EMAIL_EXISTS',
      'An account with this email already exists. Please sign in instead.'
    );
  }

  const passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);
  let customer: CustomerDocument;

  if (existing) {
    // Claim existing guest CRM customer record so past enquiries/payments appear immediately
    existing.name = body.name.trim() || existing.name;
    if (body.phone.trim()) existing.phone = body.phone.trim();
    if (body.companyName.trim()) existing.companyName = body.companyName.trim();
    existing.passwordHash = passwordHash;
    existing.lastLoginAt = new Date();
    if (existing.status === 'inactive') existing.status = 'lead';
    await existing.save();
    customer = existing;
  } else {
    customer = await Customer.create({
      name: body.name.trim(),
      email,
      phone: body.phone.trim(),
      companyName: body.companyName.trim(),
      source: 'manual',
      status: 'lead',
      tags: ['portal'],
      lifetimeValue: 0,
      notes: '',
      passwordHash,
      lastLoginAt: new Date(),
    });
  }

  const token = signCustomerToken(String(customer._id), customer.email);
  return {
    token,
    customer: toCustomerProfile(customer),
  };
}

export async function loginCustomer(body: CustomerLoginBody) {
  const email = body.email.trim().toLowerCase();
  const customer = await Customer.findOne({ email }).select('+passwordHash');

  if (!customer || !customer.passwordHash) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid email or password'
    );
  }

  if (customer.status === 'inactive') {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'This account is inactive');
  }

  const valid = await bcrypt.compare(body.password, customer.passwordHash);
  if (!valid) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid email or password'
    );
  }

  customer.lastLoginAt = new Date();
  await customer.save();

  const token = signCustomerToken(String(customer._id), customer.email);
  return {
    token,
    customer: toCustomerProfile(customer),
  };
}

export async function getCustomerProfileById(id: string) {
  const customer = await Customer.findById(id).lean();
  if (!customer || customer.status === 'inactive') {
    throw new AppError(401, 'UNAUTHORIZED', 'Account not found');
  }
  return toCustomerProfile(customer as unknown as CustomerDocument);
}

export async function updateCustomerProfile(
  id: string,
  body: CustomerUpdateProfileBody
) {
  const setFields: Record<string, unknown> = {};
  if (body.name !== undefined) setFields.name = body.name.trim();
  if (body.phone !== undefined) setFields.phone = body.phone.trim();
  if (body.companyName !== undefined) {
    setFields.companyName = body.companyName.trim();
  }

  const updated = await Customer.findByIdAndUpdate(
    id,
    { $set: setFields },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Account not found');
  }
  return toCustomerProfile(updated as unknown as CustomerDocument);
}

export async function getMyEnquiries(email: string) {
  const docs = await Enquiry.find({ email: email.toLowerCase() })
    .sort({ createdAt: -1 })
    .select(
      'referenceId requestType notes items totalAmount quotedAmount status paymentStatus paidAt createdAt updatedAt'
    )
    .lean();

  return {
    enquiries: docs.map((d) => ({
      _id: String(d._id),
      referenceId: d.referenceId,
      requestType: d.requestType,
      notes: d.notes ?? '',
      items: (d.items ?? []).map((item) => ({
        productId: String(item.productId),
        legacyId: item.legacyId,
        sku: item.sku,
        title: item.title,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        imageUrl: item.imageUrl ?? '',
      })),
      totalAmount: d.totalAmount,
      quotedAmount: d.quotedAmount ?? null,
      status: d.status,
      paymentStatus: d.paymentStatus ?? 'unpaid',
      paidAt: d.paidAt ?? null,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    })),
  };
}

export async function getMyPayments(email: string) {
  const docs = await Payment.find({ customerEmail: email.toLowerCase() })
    .sort({ createdAt: -1 })
    .select(
      'referenceId razorpayOrderId razorpayPaymentId amount currency mode status method paidAt createdAt updatedAt'
    )
    .lean();

  return {
    payments: docs.map((p) => ({
      _id: String(p._id),
      referenceId: p.referenceId,
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId ?? null,
      amount: p.amount,
      currency: p.currency,
      mode: p.mode,
      status: p.status,
      method: p.method ?? null,
      paidAt: p.paidAt ?? null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
  };
}
