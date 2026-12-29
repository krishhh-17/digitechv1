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

export type PaymentMode = 'mock' | 'live';

export type PaymentCurrency = 'USD' | 'INR';

export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded';

export type EnquiryPaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded';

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
  paymentStatus?: EnquiryPaymentStatus;
  paidAt?: string | null;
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
    paymentStatus?: EnquiryPaymentStatus;
    paidAt?: string | null;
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
  paymentStatus?: EnquiryPaymentStatus;
  paidAt?: string | null;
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
    wonEnquiries?: number;
    wonValue?: number;
    paidPaymentsCount?: number;
    paidRevenue?: number;
  };
  enquiryBreakdown: Record<EnquiryStatus, number>;
  recentEnquiries: AdminEnquiry[];
}

/* -------------------------------------------------------------------------- */
/* CRM Types                                                                  */
/* -------------------------------------------------------------------------- */

export type CrmCustomerStatus = 'lead' | 'active' | 'inactive';
export type CrmCustomerSource = 'enquiry' | 'manual' | 'import';
export type CrmDealStage =
  | 'lead'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';
export type CrmActivityType =
  | 'note'
  | 'call'
  | 'email'
  | 'meeting'
  | 'status_change'
  | 'task';

export interface CrmUserRef {
  _id: string;
  name: string;
  email?: string;
}

export interface CrmCustomer {
  _id: string;
  name: string;
  email: string;
  phone: string;
  companyName: string;
  source: CrmCustomerSource;
  status: CrmCustomerStatus;
  tags: string[];
  owner: CrmUserRef | string | null;
  lifetimeValue: number;
  notes: string;
  lastContactedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CrmDeal {
  _id: string;
  title: string;
  customer: {
    _id: string;
    name: string;
    email?: string;
    companyName?: string;
    status?: CrmCustomerStatus;
  } | string | null;
  enquiry: string | null;
  stage: CrmDealStage;
  value: number;
  currency: string;
  probability: number;
  expectedCloseDate: string | null;
  owner: CrmUserRef | string | null;
  lostReason: string;
  notes: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivity {
  _id: string;
  customer: {
    _id: string;
    name: string;
    email?: string;
    companyName?: string;
  } | string | null;
  deal: {
    _id: string;
    title: string;
    stage?: CrmDealStage;
    value?: number;
  } | string | null;
  enquiryId: string | null;
  type: CrmActivityType;
  subject: string;
  body: string;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  authorId: string | null;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmOverviewData {
  kpis: {
    totalCustomers: number;
    leadCustomers: number;
    activeCustomers: number;
    openDealsCount: number;
    openPipelineValue: number;
    weightedPipelineValue: number;
    wonRevenue: number;
    openTasksCount: number;
    overdueTasksCount: number;
  };
  stages: CrmDealStage[];
  stageSummary: Record<
    CrmDealStage,
    { count: number; totalValue: number; weightedValue: number }
  >;
  pipeline: Record<CrmDealStage, CrmDeal[]>;
}

export interface CrmCustomerDetailData {
  customer: CrmCustomer;
  deals: CrmDeal[];
  enquiries: {
    _id: string;
    referenceId: string;
    requestType: EnquiryType;
    status: EnquiryStatus;
    paymentStatus: EnquiryPaymentStatus;
    totalAmount: number;
    quotedAmount: number | null;
    paidAt: string | null;
    createdAt: string;
  }[];
  payments: {
    _id: string;
    referenceId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string | null;
    amount: number;
    currency: string;
    mode: string;
    status: string;
    paidAt: string | null;
    createdAt: string;
  }[];
  activities: CrmActivity[];
}

export type SupportedCurrency = 'USD' | 'INR' | 'EUR' | 'GBP' | 'AED' | 'CAD' | 'AUD';

export interface SiteContentData {
  settings?: {
    currency: SupportedCurrency;
    exchangeRate: number;
  };
  hero: {
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaTo: string;
    secondaryCtaLabel: string;
    secondaryCtaTo: string;
  };
  workflow: {
    heading: string;
    subheading: string;
  };
  about: {
    title: string;
    lead: string;
    card1Title: string;
    card1Body: string;
    card2Title: string;
    card2Body: string;
    card3Title: string;
    card3Body: string;
  };
  footer: {
    description: string;
    copyrightText: string;
    tagline: string;
  };
  updatedAt?: string | null;
}

export interface SystemDiagnosticsData {
  timestamp: string;
  server: {
    environment: string;
    nodeVersion: string;
    port: number;
    uptimeSeconds: number;
    memoryRssMb: number;
    memoryHeapUsedMb: number;
  };
  database: {
    status: string;
    name: string;
    host: string;
    pingMs: number | null;
    collections: {
      products: number;
      categories: number;
      enquiries: number;
      users: number;
      siteContent: number;
      payments?: number;
    };
  };
  cloudinary: {
    configured: boolean;
    cloudName: string | null;
    hasApiKey: boolean;
    hasApiSecret: boolean;
  };
  razorpay?: {
    mode: PaymentMode;
    configured: boolean;
    hasKeyId: boolean;
    hasKeySecret: boolean;
    hasWebhookSecret: boolean;
    webhookEndpoint: string;
  };
  middlewares: { name: string; status: string; description: string }[];
  controllers: { group: string; method: string; path: string; access: string }[];
}

/* -------------------------------------------------------------------------- */
/* Payment & Webhook DTO Types                                                */
/* -------------------------------------------------------------------------- */

export interface PaymentConfigResponse {
  mode: PaymentMode;
  keyId: string;
  currency: PaymentCurrency;
  webhookEndpoint: string;
}

export interface PaymentOrderSummary {
  _id: string;
  referenceId: string;
  razorpayOrderId: string;
  amount: number;
  amountPaise: number;
  currency: PaymentCurrency;
  status: PaymentStatus;
}

export interface CreatePaymentOrderResponse {
  mode: PaymentMode;
  keyId: string;
  payment: PaymentOrderSummary;
}

export interface PaymentStatusDetail {
  _id?: string;
  referenceId: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  amountPaise: number;
  currency: PaymentCurrency;
  mode: PaymentMode;
  status: PaymentStatus;
  method?: string;
  failureCode?: string;
  failureDescription?: string;
  refundId?: string;
  refundedAmountPaise?: number;
  paidAt?: string | null;
  updatedAt?: string;
}

export interface PaymentStatusResponse {
  enquiry: {
    referenceId: string;
    status: EnquiryStatus;
    paymentStatus: EnquiryPaymentStatus;
    totalAmount: number;
    quotedAmount: number | null;
    paidAt: string | null;
  };
  payment: PaymentStatusDetail | null;
}

export interface SimulateWebhookResponse {
  received: boolean;
  duplicate?: boolean;
  ignored?: boolean;
  event: string;
  paymentStatus?: PaymentStatus;
  enquiryPaymentStatus?: EnquiryPaymentStatus;
}

export interface PaymentWebhookEventLog {
  _id?: string;
  eventId?: string;
  event: string;
  paymentId?: string;
  status: string;
  receivedAt: string;
  payloadHash: string;
}

export interface AdminPayment {
  _id: string;
  enquiryId: string;
  referenceId: string;
  customerEmail: string;
  customerName: string;
  amount: number;
  amountPaise: number;
  currency: PaymentCurrency;
  mode: PaymentMode;
  status: PaymentStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  method?: string;
  failureCode?: string;
  failureDescription?: string;
  refundId?: string;
  refundedAmountPaise?: number;
  webhookEvents: PaymentWebhookEventLog[];
  lastWebhookEvent?: string;
  lastWebhookAt?: string;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
