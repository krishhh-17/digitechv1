import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  deleteAdminProduct,
  getAdminCategories,
  getAdminProducts,
  updateAdminProduct,
} from '../../services/adminService';
import type { AdminCategory, AdminProduct, PaginationMeta } from '../../types/store';
import { formatCurrency, getOptimizedImageUrl } from '../../utils/storeUtils';
import { Button, ButtonLink } from '../../components/ui/Button';

export function AdminProductsPage() {
  const { isAdmin } = useAdminAuth();

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'true' | 'false'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    getAdminCategories()
      .then(setCategories)
      .catch(() => {
        // Optional category filter list
      });
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminProducts({
        search: debouncedSearch || undefined,
        category: categoryFilter || undefined,
        isActive: statusFilter,
        page,
        limit: 20,
      });
      setProducts(res.products ?? []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load products.'
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, page]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleToggleActive = async (product: AdminProduct) => {
    setActionError(null);
    setBusyId(product._id);
    try {
      const updated = await updateAdminProduct(product._id, {
        isActive: !product.isActive,
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? updated : p))
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not update product status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: AdminProduct) => {
    if (!isAdmin) return;
    if (
      !window.confirm(
        `Delete "${product.title}" (${product.sku})? Attached Cloudinary images will also be removed.`
      )
    ) {
      return;
    }

    setActionError(null);
    setBusyId(product._id);
    try {
      await deleteAdminProduct(product._id);
      await loadProducts();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not delete product.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const resolveCategoryName = (cat: AdminProduct['category']): string => {
    if (typeof cat === 'object' && cat !== null) {
      return cat.name || cat.slug;
    }
    const found = categories.find((c) => c._id === cat || c.slug === cat);
    return found?.name ?? String(cat);
  };

  const getThumbnailUrl = (product: AdminProduct): string => {
    const primary =
      product.images?.find((img) => img.isPrimary)?.url ??
      product.images?.[0]?.url ??
      product.image ??
      '';
    return getOptimizedImageUrl(primary, 400);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Products
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage active and draft items across the DigiTech catalogue.
          </p>
        </div>
        <ButtonLink to="/admin/products/new" size="md">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add product</span>
        </ButtonLink>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title or SKU"
            aria-label="Search products by title or SKU"
            className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'true' | 'false');
            setPage(1);
          }}
          aria-label="Filter by active status"
          className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="true">Active only</option>
          <option value="false">Inactive / draft</option>
        </select>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-[#F5F7FA]" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
          <p className="text-sm text-red-700">{error}</p>
          <Button onClick={() => void loadProducts()} className="mt-4">
            Retry product list
          </Button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center">
          <p className="text-sm text-[#475569]">No matching products found.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {products.map((product) => {
                  const thumb = getThumbnailUrl(product);
                  const isBusy = busyId === product._id;
                  return (
                    <tr key={product._id} className="hover:bg-[#F5F7FA]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-[#E2E8F0] bg-[#F5F7FA] p-1">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={product.title}
                                className="h-full w-full object-contain mix-blend-multiply"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/admin/products/${product._id}`}
                              state={{ product }}
                              className="line-clamp-1 font-medium text-[#0F172A] hover:text-[#0070B8]"
                            >
                              {product.title}
                            </Link>
                            {product.isFeatured && (
                              <span className="mt-0.5 inline-block rounded bg-[#EEF6FC] px-1.5 py-0.5 text-[10px] font-semibold text-[#0070B8]">
                                Featured
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#475569]">
                        {product.sku}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">
                        {resolveCategoryName(product.category)}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#0F172A]">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#0F172A]">
                        {product.stockQty}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(product)}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            product.isActive
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {product.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/admin/products/${product._id}`}
                            state={{ product }}
                            aria-label={`Edit ${product.title}`}
                            className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2.5 text-xs font-medium text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(product)}
                              aria-label={`Delete ${product.title}`}
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
              <span className="tabular-nums">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} items)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
