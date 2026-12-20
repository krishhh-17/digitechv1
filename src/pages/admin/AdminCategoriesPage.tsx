import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, UploadCloud, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  createAdminCategory,
  deleteAdminCategory,
  deleteAdminImage,
  getAdminCategories,
  updateAdminCategory,
  uploadAdminImage,
} from '../../services/adminService';
import type { AdminCategory } from '../../types/store';
import { getOptimizedImageUrl } from '../../utils/storeUtils';
import { Button } from '../../components/ui/Button';

interface CategoryFormState {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  sortOrder: string;
  isActive: boolean;
  thumbnail: { url: string; publicId?: string } | null;
}

const INITIAL_FORM: CategoryFormState = {
  id: null,
  name: '',
  slug: '',
  description: '',
  sortOrder: '0',
  isActive: true,
  thumbnail: null,
};

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminCategoriesPage() {
  const { isAdmin } = useAdminAuth();

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [form, setForm] = useState<CategoryFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [sessionThumbPublicId, setSessionThumbPublicId] = useState<
    string | null
  >(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getAdminCategories();
      setCategories(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load categories.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const startEdit = (cat: AdminCategory) => {
    setActionError(null);
    setSessionThumbPublicId(null);
    setForm({
      id: cat._id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      sortOrder: String(cat.sortOrder ?? 0),
      isActive: Boolean(cat.isActive),
      thumbnail: cat.thumbnail ? { ...cat.thumbnail } : null,
    });
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setSessionThumbPublicId(null);
    setActionError(null);
  };

  const handleThumbUpload = async (file: File | undefined) => {
    if (!file) return;
    setActionError(null);
    setUploadingThumb(true);
    try {
      const res = await uploadAdminImage(file, 'categories');
      setSessionThumbPublicId(res.publicId);
      setForm((prev) => ({
        ...prev,
        thumbnail: { url: res.url, publicId: res.publicId },
      }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Thumbnail upload failed.'
      );
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleRemoveThumb = async () => {
    const publicId = form.thumbnail?.publicId;
    setForm((prev) => ({ ...prev, thumbnail: null }));
    if (publicId && publicId === sessionThumbPublicId) {
      try {
        await deleteAdminImage(publicId);
        setSessionThumbPublicId(null);
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setActionError(null);

    if (!form.name.trim()) {
      setActionError('Category name is required.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: toSlug(form.slug || form.name),
      description: form.description.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      thumbnail: form.thumbnail,
    };

    setSaving(true);
    try {
      if (form.id) {
        await updateAdminCategory(form.id, payload);
      } else {
        await createAdminCategory(payload);
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not save category.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    setActionError(null);
    try {
      await deleteAdminCategory(cat._id);
      if (form.id === cat._id) resetForm();
      await loadCategories();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not delete category. Reassign products first.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Categories
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Organize storefront groups, sort order, and category thumbnails.
          {!isAdmin && ' View-only access for editor accounts.'}
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}>
          {loading ? (
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded bg-[#F5F7FA]"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <Button onClick={() => void loadCategories()} className="mt-4">
                Retry categories
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Slug</th>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Products</th>
                      <th className="px-4 py-3">Status</th>
                      {isAdmin && (
                        <th className="px-4 py-3 text-right">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {categories.map((cat) => (
                      <tr key={cat._id} className="hover:bg-[#F5F7FA]/60">
                        <td className="px-4 py-3 font-medium text-[#0F172A]">
                          <div className="flex items-center gap-2.5">
                            {cat.thumbnail?.url && (
                              <img
                                src={getOptimizedImageUrl(cat.thumbnail.url, 400)}
                                alt={cat.name}
                                className="h-8 w-8 rounded border border-[#E2E8F0] object-cover"
                              />
                            )}
                            <span>{cat.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                          {cat.slug}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[#475569]">
                          {cat.sortOrder}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[#0F172A]">
                          {cat.productCount ?? 0}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              cat.isActive
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {cat.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(cat)}
                                aria-label={`Edit ${cat.name}`}
                                className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2 text-xs font-medium text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8] cursor-pointer"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(cat)}
                                aria-label={`Delete ${cat.name}`}
                                className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="lg:col-span-5">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  {form.id ? 'Edit category' : 'Add category'}
                </h2>
                {form.id && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel edit</span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="cat-name"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Name *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                      slug: prev.id ? prev.slug : toSlug(e.target.value),
                    }))
                  }
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-slug"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Slug *
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                  placeholder="mens-clothing"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 font-mono text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-desc"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Description
                </label>
                <textarea
                  id="cat-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-md border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 items-center gap-4">
                <div>
                  <label
                    htmlFor="cat-order"
                    className="mb-1.5 block text-sm font-medium text-[#334155]"
                  >
                    Sort order
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sortOrder: e.target.value }))
                    }
                    className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                  />
                </div>

                <label className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1]"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-medium text-[#334155]">
                  Thumbnail (optional)
                </span>
                {form.thumbnail?.url ? (
                  <div className="flex items-center gap-3 rounded-md border border-[#E2E8F0] bg-[#F5F7FA] p-2.5">
                    <img
                      src={getOptimizedImageUrl(form.thumbnail.url, 400)}
                      alt={form.name || 'Category thumbnail'}
                      className="h-14 w-14 rounded object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRemoveThumb()}
                      className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      Remove thumbnail
                    </button>
                  </div>
                ) : (
                  <label className="inline-flex h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8] cursor-pointer">
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {uploadingThumb ? 'Uploading…' : 'Upload thumbnail'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingThumb}
                      onChange={(e) =>
                        void handleThumbUpload(e.target.files?.[0])
                      }
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <Button type="submit" disabled={saving} className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saving
                    ? 'Saving category…'
                    : form.id
                      ? 'Save category'
                      : 'Create category'}
                </span>
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
