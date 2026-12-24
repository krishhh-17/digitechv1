import { useCallback, useEffect, useState } from 'react';
import { getAllProducts, getCategorySummaries } from '../services/productService';
import { useStore } from '../context/StoreContext';
import type { CategorySummary, Product } from '../types/store';

interface UseProductsResult {
  products: Product[];
  categories: string[];
  categorySummaries: CategorySummary[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export function useProducts(): UseProductsResult {
  const { syncProductsWithCatalogue } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categorySummaries, setCategorySummaries] = useState<CategorySummary[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allProducts, summaries] = await Promise.all([
        getAllProducts(),
        getCategorySummaries(),
      ]);
      setProducts(allProducts);
      setCategorySummaries(summaries);
      syncProductsWithCatalogue(allProducts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the DigiTech catalogue API right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [syncProductsWithCatalogue]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return {
    products,
    categories: categorySummaries.map((c) => c.slug),
    categorySummaries,
    loading,
    error,
    reload,
  };
}
