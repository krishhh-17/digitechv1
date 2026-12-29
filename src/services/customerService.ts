import { apiRequest } from './apiClient';
import type {
  EnquiryPaymentStatus,
  EnquiryStatus,
  EnquiryType,
} from '../types/store';

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  status: 'lead' | 'active' | 'inactive';
  lifetimeValue: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CustomerEnquiryRecord {
  _id: string;
  referenceId: string;
  requestType: EnquiryType;
  notes: string;
  items: {
    productId: string;
    legacyId?: number;
    sku: string;
    title: string;
    unitPrice: number;
    quantity: number;
    imageUrl?: string;
  }[];
  totalAmount: number;
  quotedAmount: number | null;
  status: EnquiryStatus;
  paymentStatus: EnquiryPaymentStatus;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPaymentRecord {
  _id: string;
  referenceId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amount: number;
  currency: string;
  mode: string;
  status: string;
  method: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getCustomerSession(): Promise<{
  authenticated: boolean;
  customer: CustomerProfile | null;
}> {
  return apiRequest('/customer/session', { skipUnauthorizedHandler: true });
}

export async function registerCustomerAccount(body: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  companyName?: string;
}): Promise<{ customer: CustomerProfile }> {
  return apiRequest('/customer/register', {
    method: 'POST',
    body: JSON.stringify(body),
    skipUnauthorizedHandler: true,
  });
}

export async function loginCustomerAccount(body: {
  email: string;
  password: string;
}): Promise<{ customer: CustomerProfile }> {
  return apiRequest('/customer/login', {
    method: 'POST',
    body: JSON.stringify(body),
    skipUnauthorizedHandler: true,
  });
}

export async function logoutCustomerAccount(): Promise<{ ok: boolean }> {
  return apiRequest('/customer/logout', {
    method: 'POST',
    skipUnauthorizedHandler: true,
  });
}

export async function updateCustomerProfile(body: {
  name?: string;
  phone?: string;
  companyName?: string;
}): Promise<{ customer: CustomerProfile }> {
  return apiRequest('/customer/me', {
    method: 'PATCH',
    body: JSON.stringify(body),
    skipUnauthorizedHandler: true,
  });
}

export async function getMyCustomerEnquiries(): Promise<{
  enquiries: CustomerEnquiryRecord[];
}> {
  return apiRequest('/customer/enquiries', { skipUnauthorizedHandler: true });
}

export async function getMyCustomerPayments(): Promise<{
  payments: CustomerPaymentRecord[];
}> {
  return apiRequest('/customer/payments', { skipUnauthorizedHandler: true });
}
