import { useCallback, useEffect, useState } from 'react';
import { getAllProducts, getCategories } from '../services/productService';
import type { Product } from '../types/store';

interface UseProductsResult {
  products: Product[];
  categories: string[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export function useProducts(): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allProducts, categoryList] = await Promise.all([
        getAllProducts(),
        getCategories(),
      ]);
      setProducts(allProducts);
      setCategories(categoryList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the DigiTech catalogue API right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { products, categories, loading, error, reload };
}
