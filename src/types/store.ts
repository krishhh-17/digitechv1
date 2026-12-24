export interface ProductRating {
  rate: number;
  count: number;
}

export interface ProductImage {
  url: string;
  publicId?: string;
  alt?: string;
  isPrimary?: boolean;
}

export interface Product {
  id: number;
  _id?: string;
  sku?: string;
  slug?: string;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  images?: ProductImage[];
  rating: ProductRating;
  stockQty?: number;
  isFeatured?: boolean;
  specs?: Record<string, string>;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type SortOption =
  | 'default'
  | 'price-asc'
  | 'price-desc'
  | 'rating-desc'
  | 'name-asc';

export interface PricePreset {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}

export interface FilterState {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  minRating: number;
  sortBy: SortOption;
  savedOnly: boolean;
}

export type EnquiryType =
  | 'Quotation Request'
  | 'Bulk Order Enquiry'
  | 'Technical Support'
  | 'Installation Consultation';

export type EnquiryStatus = 'new' | 'reviewing' | 'quoted' | 'won' | 'closed';

export interface EnquirySubmission {
  referenceId: string;
  submittedAt: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  requestType: EnquiryType;
  notes: string;
  items: CartItem[];
  totalAmount: number;
  status?: EnquiryStatus;
  quotedAmount?: number | null;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'accent' | 'neutral' | 'error';
}

/* -------------------------------------------------------------------------- */
/* Backend API & Admin DTO Types                                              */
/* -------------------------------------------------------------------------- */

export interface CategorySummary {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail?: {
    url: string;
    publicId?: string;
  } | null;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CreateEnquiryPayload {
  fullName: string;
  companyName?: string;
  email: string;
  phone?: string;
  requestType: EnquiryType;
  notes?: string;
  items: {
    productId: string | number;
    quantity: number;
  }[];
}

export interface CreateEnquiryResponseItem {
  productId: string;
  legacyId?: number;
  sku?: string;
  title: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface CreateEnquiryResponse {
  enquiry: {
    referenceId: string;
    status: EnquiryStatus;
    totalAmount: number;
    items: CreateEnquiryResponseItem[];
    createdAt: string;
  };
}

export interface TrackedEnquiryResponse {
  enquiry: {
    referenceId: string;
    status: EnquiryStatus;
    requestType: EnquiryType;
    totalAmount: number;
    quotedAmount: number | null;
    itemCount: number;
    createdAt: string;
    updatedAt: string;
  };
}

export type UserRole = 'admin' | 'editor';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lastLoginAt?: string;
}

export interface AdminStaffUser extends AdminUser {
  _id: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminCreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}

export interface AdminUpdateUserPayload {
  name?: string;
  role?: UserRole;
  isActive?: boolean;
  password?: string;
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

export interface AdminCategory extends CategorySummary {
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminProductCategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface AdminProduct {
  _id: string;
  id?: number;
  legacyId?: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  category: AdminProductCategoryRef | string;
  image?: string;
  images: ProductImage[];
  rating: ProductRating;
  stockQty: number;
  isFeatured: boolean;
  isActive: boolean;
  specs?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminProductPayload {
  title: string;
  sku?: string;
  slug?: string;
  description: string;
  price: number;
  category: string;
  images: ProductImage[];
  stockQty: number;
  isFeatured: boolean;
  isActive: boolean;
  specs?: Record<string, string>;
  rating?: ProductRating;
}

export interface AdminEnquiryItem {
  productId: string;
  legacyId?: number;
  sku: string;
  title: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface AdminInternalNote {
  _id?: string;
  authorId?: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface AdminEnquiry {
  _id: string;
  referenceId: string;
  fullName: string;
  companyName?: string;
  email: string;
  phone?: string;
  requestType: EnquiryType;
  notes?: string;
  items: AdminEnquiryItem[];
  totalAmount: number;
  status: EnquiryStatus;
  assignedTo?: { _id: string; name: string; email?: string } | string | null;
  internalNotes: AdminInternalNote[];
  quotedAmount?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardData {
  kpis: {
    totalProducts: number;
    activeProducts: number;
    outOfStockCount: number;
    activeCategories: number;
    totalEnquiries: number;
    newEnquiries: number;
    quotedEnquiries: number;
    quotedValue: number;
  };
  enquiryBreakdown: Record<EnquiryStatus, number>;
  recentEnquiries: AdminEnquiry[];
}
