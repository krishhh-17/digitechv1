import {
  API_BASE,
  ApiError,
  apiRequest,
  triggerUnauthorizedHandler,
} from './apiClient';
import type {
  AdminCategory,
  AdminCreateUserPayload,
  AdminDashboardData,
  AdminEnquiry,
  AdminPayment,
  AdminProduct,
  AdminProductPayload,
  AdminStaffUser,
  AdminUpdateUserPayload,
  CloudinaryUploadResult,
  EnquiryStatus,
  PaginationMeta,
  PaymentMode,
  PaymentStatus,
  SiteContentData,
  SystemDiagnosticsData,
} from '../types/store';

export interface AdminProductsQuery {
  search?: string;
  category?: string;
  isActive?: 'all' | 'true' | 'false';
  page?: number;
  limit?: number;
}

export interface AdminProductsResponse {
  products: AdminProduct[];
  pagination: PaginationMeta;
}

export interface AdminEnquiriesQuery {
  status?: EnquiryStatus | 'all';
  requestType?: string;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface AdminEnquiriesResponse {
  enquiries: AdminEnquiry[];
  pagination: PaginationMeta;
}

export async function getDashboard(): Promise<AdminDashboardData> {
  return apiRequest<AdminDashboardData>('/admin/dashboard');
}

export async function getAdminProducts(
  query: AdminProductsQuery = {}
): Promise<AdminProductsResponse> {
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.category) params.set('category', query.category);
  if (query.isActive && query.isActive !== 'all') {
    params.set('isActive', query.isActive);
  }
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  return apiRequest<AdminProductsResponse>(
    `/admin/products${qs ? `?${qs}` : ''}`
  );
}

export async function getAdminProductById(id: string): Promise<AdminProduct> {
  try {
    const res = await apiRequest<{ product: AdminProduct }>(
      `/admin/products/${encodeURIComponent(id)}`
    );
    if (res?.product) return res.product;
  } catch (err) {
    if (!(err instanceof ApiError) || (err.status !== 404 && err.status !== 405)) {
      throw err;
    }
  }

  let page = 1;
  let totalPages = 1;
  do {
    const res = await getAdminProducts({ page, limit: 100 });
    const match = res.products.find(
      (item) =>
        item._id === id ||
        String(item.legacyId ?? '') === id ||
        String(item.id ?? '') === id ||
        item.slug === id
    );
    if (match) return match;
    totalPages = res.pagination?.totalPages ?? 1;
    page += 1;
  } while (page <= totalPages);

  throw new ApiError('Product not found.', 404, 'NOT_FOUND');
}

export async function createAdminProduct(
  payload: AdminProductPayload
): Promise<AdminProduct> {
  const res = await apiRequest<{ product: AdminProduct }>('/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.product;
}

export async function updateAdminProduct(
  id: string,
  payload: Partial<AdminProductPayload>
): Promise<AdminProduct> {
  const res = await apiRequest<{ product: AdminProduct }>(
    `/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.product;
}

export async function deleteAdminProduct(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const res = await apiRequest<{ categories: AdminCategory[] }>(
    '/admin/categories'
  );
  return res.categories ?? [];
}

export async function getAdminCategoryById(id: string): Promise<AdminCategory> {
  const res = await apiRequest<{ category: AdminCategory }>(
    `/admin/categories/${encodeURIComponent(id)}`
  );
  return res.category;
}

export interface AdminCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  thumbnail?: { url: string; publicId?: string } | null;
  sortOrder?: number;
  isActive?: boolean;
}

export async function createAdminCategory(
  payload: AdminCategoryPayload
): Promise<AdminCategory> {
  const res = await apiRequest<{ category: AdminCategory }>(
    '/admin/categories',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.category;
}

export async function updateAdminCategory(
  id: string,
  payload: Partial<AdminCategoryPayload>
): Promise<AdminCategory> {
  const res = await apiRequest<{ category: AdminCategory }>(
    `/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.category;
}

export async function deleteAdminCategory(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function uploadAdminImage(
  file: File,
  productSlug?: string
): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append('image', file);
  if (productSlug) {
    formData.append('productSlug', productSlug);
    if (productSlug === 'categories') {
      formData.append('scope', 'categories');
    }
  }

  return apiRequest<CloudinaryUploadResult>('/admin/uploads/image', {
    method: 'POST',
    body: formData,
  });
}

export async function deleteAdminImage(
  publicId: string
): Promise<{ deleted: boolean; publicId: string }> {
  return apiRequest<{ deleted: boolean; publicId: string }>(
    `/admin/uploads/image?publicId=${encodeURIComponent(publicId)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function getAdminEnquiries(
  query: AdminEnquiriesQuery = {}
): Promise<AdminEnquiriesResponse> {
  const params = new URLSearchParams();
  if (query.status && query.status !== 'all') {
    params.set('status', query.status);
  }
  if (query.requestType && query.requestType !== 'all') {
    params.set('requestType', query.requestType);
  }
  if (query.search) params.set('search', query.search);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  return apiRequest<AdminEnquiriesResponse>(
    `/admin/enquiries${qs ? `?${qs}` : ''}`
  );
}

export async function getAdminEnquiryById(id: string): Promise<AdminEnquiry> {
  const res = await apiRequest<{ enquiry: AdminEnquiry }>(
    `/admin/enquiries/${encodeURIComponent(id)}`
  );
  return res.enquiry;
}

export interface UpdateEnquiryPayload {
  status?: EnquiryStatus;
  quotedAmount?: number | null;
  assignedTo?: string | null;
  internalNote?: string;
}

export async function updateAdminEnquiry(
  id: string,
  payload: UpdateEnquiryPayload
): Promise<AdminEnquiry> {
  const res = await apiRequest<{ enquiry: AdminEnquiry }>(
    `/admin/enquiries/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.enquiry;
}

export function getEnquiriesExportUrl(
  query: Pick<
    AdminEnquiriesQuery,
    'status' | 'requestType' | 'search' | 'from' | 'to'
  > = {}
): string {
  const params = new URLSearchParams();
  if (query.status && query.status !== 'all') {
    params.set('status', query.status);
  }
  if (query.requestType && query.requestType !== 'all') {
    params.set('requestType', query.requestType);
  }
  if (query.search) params.set('search', query.search);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);

  const qs = params.toString();
  return `${API_BASE}/admin/enquiries/export${qs ? `?${qs}` : ''}`;
}

export async function exportAdminEnquiriesCsv(
  query: Pick<
    AdminEnquiriesQuery,
    'status' | 'requestType' | 'search' | 'from' | 'to'
  > = {}
): Promise<void> {
  const url = getEnquiriesExportUrl(query);
  const response = await fetch(url, { credentials: 'include' });
  if (response.status === 401) {
    triggerUnauthorizedHandler();
  }
  if (!response.ok) {
    let message = `Could not export enquiries (HTTP ${response.status})`;
    try {
      const data = (await response.json()) as {
        error?: { message?: string };
      };
      if (data?.error?.message) message = data.error.message;
    } catch {
      // Ignore parse error
    }
    throw new ApiError(message, response.status);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'digitech-enquiries.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function deleteAdminEnquiry(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/admin/enquiries/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function getAdminUsers(): Promise<AdminStaffUser[]> {
  const res = await apiRequest<{ users: AdminStaffUser[] }>('/admin/users');
  return res.users ?? [];
}

export async function createAdminUser(
  payload: AdminCreateUserPayload
): Promise<AdminStaffUser> {
  const res = await apiRequest<{ user: AdminStaffUser }>('/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function updateAdminUser(
  id: string,
  payload: AdminUpdateUserPayload
): Promise<AdminStaffUser> {
  const res = await apiRequest<{ user: AdminStaffUser }>(
    `/admin/users/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.user;
}

export async function deleteAdminUser(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/admin/users/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function getAdminContent(): Promise<SiteContentData> {
  const res = await apiRequest<{ content: SiteContentData }>('/admin/content');
  return res.content;
}

export async function updateAdminContent(
  payload: Partial<SiteContentData>
): Promise<SiteContentData> {
  const res = await apiRequest<{ content: SiteContentData }>('/admin/content', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.content;
}

export async function getAdminDiagnostics(): Promise<SystemDiagnosticsData> {
  return apiRequest<SystemDiagnosticsData>('/admin/diagnostics');
}

export interface AdminPaymentsQuery {
  status?: PaymentStatus | 'all';
  mode?: PaymentMode | 'all';
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminPaymentsResponse {
  payments: AdminPayment[];
  pagination: PaginationMeta;
}

export async function getAdminPayments(
  query: AdminPaymentsQuery = {}
): Promise<AdminPaymentsResponse> {
  const params = new URLSearchParams();
  if (query.status && query.status !== 'all') {
    params.set('status', query.status);
  }
  if (query.mode && query.mode !== 'all') {
    params.set('mode', query.mode);
  }
  if (query.search) params.set('search', query.search);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  return apiRequest<AdminPaymentsResponse>(
    `/admin/payments${qs ? `?${qs}` : ''}`
  );
}

export async function getAdminPaymentById(id: string): Promise<AdminPayment> {
  const res = await apiRequest<{ payment: AdminPayment }>(
    `/admin/payments/${encodeURIComponent(id)}`
  );
  return res.payment;
}
