import { apiRequest } from './apiClient';
import type { CategorySummary, PaginationMeta, Product } from '../types/store';

interface ProductsListResponse {
  products: Product[];
  pagination: PaginationMeta;
}

interface ProductDetailResponse {
  product: Product;
  related: Product[];
}

interface CategoriesResponse {
  categories: CategorySummary[];
}

async function fetchPaginatedProducts(
  queryParams: URLSearchParams
): Promise<Product[]> {
  const page1Params = new URLSearchParams(queryParams);
  page1Params.set('limit', '100');
  page1Params.set('page', '1');

  const first = await apiRequest<ProductsListResponse>(
    `/products?${page1Params.toString()}`
  );

  const items = [...(first.products ?? [])];
  const totalPages = first.pagination?.totalPages ?? 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const nextParams = new URLSearchParams(queryParams);
    nextParams.set('limit', '100');
    nextParams.set('page', String(page));
    const next = await apiRequest<ProductsListResponse>(
      `/products?${nextParams.toString()}`
    );
    if (next.products?.length) {
      items.push(...next.products);
    }
  }

  return items;
}

/** Load the active product catalogue across all pages. */
export async function getAllProducts(): Promise<Product[]> {
  return fetchPaginatedProducts(new URLSearchParams());
}

/** Load a single product plus related items in the same category. */
export async function getProductDetail(
  idOrSlug: number | string
): Promise<ProductDetailResponse> {
  return apiRequest<ProductDetailResponse>(
    `/products/${encodeURIComponent(String(idOrSlug))}`
  );
}

/** Load a single product by numeric legacyId, Mongo _id, slug, or SKU. */
export async function getProductById(id: number | string): Promise<Product> {
  const detail = await getProductDetail(id);
  return detail.product;
}

/** Load active categories with live product counts. */
export async function getCategorySummaries(): Promise<CategorySummary[]> {
  const data = await apiRequest<CategoriesResponse>('/categories');
  return data.categories ?? [];
}

/** Load active category slugs for storefront filters. */
export async function getCategories(): Promise<string[]> {
  const summaries = await getCategorySummaries();
  return summaries.map((cat) => cat.slug);
}

/** Load all active products belonging to a category slug or name. */
export async function getProductsByCategory(
  category: string
): Promise<Product[]> {
  const params = new URLSearchParams({ category });
  return fetchPaginatedProducts(params);
}
