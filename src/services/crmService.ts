import { apiRequest } from './apiClient';
import type {
  CrmActivity,
  CrmActivityType,
  CrmCustomer,
  CrmCustomerDetailData,
  CrmCustomerStatus,
  CrmDeal,
  CrmDealStage,
  CrmOverviewData,
  PaginationMeta,
} from '../types/store';

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export async function getCrmOverview(): Promise<CrmOverviewData> {
  return apiRequest<CrmOverviewData>('/admin/crm/overview');
}

export async function syncCrmFromEnquiries(): Promise<{
  enquiriesProcessed: number;
  customersSynced: number;
  lifetimeValuesUpdated: number;
}> {
  return apiRequest('/admin/crm/sync', { method: 'POST' });
}

export async function convertEnquiryToCrmDeal(
  enquiryId: string,
  body?: { title?: string; stage?: CrmDealStage; ownerId?: string | null }
): Promise<{ created: boolean; customer: CrmCustomer; deal: CrmDeal }> {
  return apiRequest(`/admin/crm/enquiries/${encodeURIComponent(enquiryId)}/convert`, {
    method: 'POST',
    body: JSON.stringify(body ?? {}),
  });
}

/* Customers */

export async function getCrmCustomers(params: {
  search?: string;
  status?: CrmCustomerStatus | 'all';
  page?: number;
  limit?: number;
}): Promise<{ customers: CrmCustomer[]; pagination: PaginationMeta }> {
  return apiRequest(`/admin/crm/customers${buildQuery(params)}`);
}

export async function getCrmCustomerDetail(id: string): Promise<CrmCustomerDetailData> {
  return apiRequest(`/admin/crm/customers/${encodeURIComponent(id)}`);
}

export async function createCrmCustomer(body: {
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  status?: CrmCustomerStatus;
  tags?: string[];
  ownerId?: string | null;
  notes?: string;
}): Promise<{ customer: CrmCustomer }> {
  return apiRequest('/admin/crm/customers', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateCrmCustomer(
  id: string,
  body: Partial<{
    name: string;
    email: string;
    phone: string;
    companyName: string;
    status: CrmCustomerStatus;
    tags: string[];
    ownerId: string | null;
    notes: string;
  }>
): Promise<{ customer: CrmCustomer }> {
  return apiRequest(`/admin/crm/customers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteCrmCustomer(id: string): Promise<{ deleted: boolean }> {
  return apiRequest(`/admin/crm/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/* Deals */

export async function getCrmDeals(params: {
  search?: string;
  stage?: CrmDealStage | 'all';
  customerId?: string;
  page?: number;
  limit?: number;
}): Promise<{ deals: CrmDeal[]; pagination: PaginationMeta }> {
  return apiRequest(`/admin/crm/deals${buildQuery(params)}`);
}

export async function createCrmDeal(body: {
  title: string;
  customerId: string;
  stage?: CrmDealStage;
  value: number;
  probability?: number;
  expectedCloseDate?: string | null;
  ownerId?: string | null;
  notes?: string;
}): Promise<{ deal: CrmDeal }> {
  return apiRequest('/admin/crm/deals', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateCrmDeal(
  id: string,
  body: Partial<{
    title: string;
    stage: CrmDealStage;
    value: number;
    probability: number;
    expectedCloseDate: string | null;
    ownerId: string | null;
    lostReason: string;
    notes: string;
  }>
): Promise<{ deal: CrmDeal }> {
  return apiRequest(`/admin/crm/deals/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteCrmDeal(id: string): Promise<{ deleted: boolean }> {
  return apiRequest(`/admin/crm/deals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/* Activities & Tasks */

export async function getCrmActivities(params: {
  customerId?: string;
  dealId?: string;
  type?: CrmActivityType | 'all';
  completed?: 'all' | 'true' | 'false';
  overdue?: 'all' | 'true';
  page?: number;
  limit?: number;
}): Promise<{ activities: CrmActivity[]; pagination: PaginationMeta }> {
  return apiRequest(`/admin/crm/activities${buildQuery(params)}`);
}

export async function createCrmActivity(body: {
  customerId: string;
  dealId?: string | null;
  type: CrmActivityType;
  subject: string;
  body?: string;
  dueDate?: string | null;
  completed?: boolean;
}): Promise<{ activity: CrmActivity }> {
  return apiRequest('/admin/crm/activities', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateCrmActivity(
  id: string,
  body: Partial<{
    subject: string;
    body: string;
    dueDate: string | null;
    completed: boolean;
  }>
): Promise<{ activity: CrmActivity }> {
  return apiRequest(`/admin/crm/activities/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteCrmActivity(id: string): Promise<{ deleted: boolean }> {
  return apiRequest(`/admin/crm/activities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
