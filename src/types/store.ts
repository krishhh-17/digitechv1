export interface ProductRating {
  rate: number;
  count: number;
}

export interface Product {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating: ProductRating;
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
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'accent' | 'neutral' | 'error';
}
