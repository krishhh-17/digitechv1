import type { Product } from '../types/store';

/**
 * Centralized Fake Store API service layer.
 * Future backend integration can replace BASE_URL and endpoints here
 * without changing UI components.
 */
const BASE_URL = 'https://fakestoreapi.com';

async function fetchJson<T>(url: string, errorMessage: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`${errorMessage} (HTTP ${response.status})`);
  }

  return (await response.json()) as T;
}

/** API-01: GET /products — Load the complete product catalogue. */
export async function getAllProducts(): Promise<Product[]> {
  return fetchJson<Product[]>(
    `${BASE_URL}/products`,
    'Unable to load the product catalogue'
  );
}

/** API-02: GET /products/{id} — Load full information for a single product. */
export async function getProductById(id: number | string): Promise<Product> {
  return fetchJson<Product>(
    `${BASE_URL}/products/${encodeURIComponent(String(id))}`,
    'Unable to load product details'
  );
}

/** API-03: GET /products/categories — Load dynamic category names. */
export async function getCategories(): Promise<string[]> {
  return fetchJson<string[]>(
    `${BASE_URL}/products/categories`,
    'Unable to load product categories'
  );
}

/** API-04: GET /products/category/{category} — Load products in a category. */
export async function getProductsByCategory(category: string): Promise<Product[]> {
  return fetchJson<Product[]>(
    `${BASE_URL}/products/category/${encodeURIComponent(category)}`,
    `Unable to load products in "${category}"`
  );
}
