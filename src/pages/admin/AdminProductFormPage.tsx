import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import {
  createAdminProduct,
  getAdminCategories,
  getAdminProductById,
  updateAdminProduct,
} from '../../services/adminService';
import type {
  AdminCategory,
  AdminProduct,
  ProductImage,
} from '../../types/store';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { SpecsEditor, type SpecPair } from '../../components/admin/SpecsEditor';
import { Button } from '../../components/ui/Button';

function toSlugPreview(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id && id !== 'new');
  const navigate = useNavigate();
  const location = useLocation();
  const preloaded = (location.state as { product?: AdminProduct } | null)
    ?.product;

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [sku, setSku] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('0');
  const [stockQty, setStockQty] = useState('0');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [specs, setSpecs] = useState<SpecPair[]>([]);
  const [manualImageUrl, setManualImageUrl] = useState('');

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        const cats = await getAdminCategories();
        if (!active) return;
        setCategories(cats);

        if (isEditing && id) {
          const prod =
            preloaded && preloaded._id === id
              ? preloaded
              : await getAdminProductById(id);
          if (!active) return;

          setTitle(prod.title);
          setSku(prod.sku ?? '');
          setSlug(prod.slug ?? '');
          const resolvedCatId =
            typeof prod.category === 'object' && prod.category !== null
              ? prod.category._id
              : cats.find((c) => c._id === prod.category || c.slug === prod.category)
                  ?._id ?? '';
          setCategoryId(resolvedCatId || cats[0]?._id || '');
          setPrice(String(prod.price ?? 0));
          setStockQty(String(prod.stockQty ?? 0));
          setDescription(prod.description ?? '');
          setIsActive(Boolean(prod.isActive));
          setIsFeatured(Boolean(prod.isFeatured));
          setImages(prod.images ?? []);
          setSpecs(
            prod.specs
              ? Object.entries(prod.specs).map(([key, value]) => ({
                  key,
                  value: String(value ?? ''),
                }))
              : []
          );
        } else {
          setCategoryId(cats[0]?._id ?? '');
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load product form data.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, [id, isEditing, preloaded]);

  const handleAddManualUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed || images.length >= 5) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('Image URL must start with http:// or https://');
        return;
      }
    } catch {
      setError('Enter a valid image URL starting with https://');
      return;
    }
    setError(null);
    setImages((prev) => [
      ...prev,
      {
        url: trimmed,
        publicId: '',
        alt: title || 'Product image',
        isPrimary: prev.length === 0,
      },
    ]);
    setManualImageUrl('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    const parsedStock = Number(stockQty);

    if (!title.trim()) {
      setError('Product title is required.');
      return;
    }
    if (!categoryId) {
      setError('Select a category.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Price must be 0 or greater.');
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError('Stock quantity must be 0 or greater.');
      return;
    }
    if (!description.trim()) {
      setError('Product description is required.');
      return;
    }

    const specsRecord: Record<string, string> = {};
    for (const pair of specs) {
      const k = pair.key.trim();
      const v = pair.value.trim();
      if (k && v) {
        specsRecord[k] = v;
      }
    }

    const normalizedImages = images.map((img, idx) => ({
      ...img,
      isPrimary: images.some((item) => item.isPrimary)
        ? Boolean(img.isPrimary)
        : idx === 0,
    }));

    const payload = {
      title: title.trim(),
      sku: sku.trim() ? sku.trim().toUpperCase() : undefined,
      slug: slug.trim() ? toSlugPreview(slug) : undefined,
      category: categoryId,
      price: parsedPrice,
      stockQty: Math.floor(parsedStock),
      description: description.trim(),
      isActive,
      isFeatured,
      images: normalizedImages,
      specs: specsRecord,
    };

    setSaving(true);
    try {
      if (isEditing && id) {
        await updateAdminProduct(id, payload);
      } else {
        await createAdminProduct(payload);
      }
      navigate('/admin/products');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save product changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-white" />
        <div className="h-96 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0070B8] hover:text-[#005A94]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to products</span>
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            {isEditing ? 'Edit product' : 'Add product'}
          </h1>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-8 rounded-lg border border-[#E2E8F0] bg-white p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="prod-title"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Title *
            </label>
            <input
              id="prod-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prod-sku"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              SKU (optional — auto-assigned if blank)
            </label>
            <input
              id="prod-sku"
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="DT-0021"
              className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm uppercase text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prod-slug"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              URL slug (optional — generated from title)
            </label>
            <input
              id="prod-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder={toSlugPreview(title) || 'product-slug'}
              className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Category *
            </label>
            <select
              id="prod-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            >
              <option value="">Select category…</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                  {!cat.isActive ? ' (Inactive)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-price"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Unit price (USD) *
              </label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-stock"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Stock quantity
              </label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="prod-desc"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Description *
            </label>
            <textarea
              id="prod-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-[#E2E8F0] pt-6">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#0070B8]"
            />
            <span>Active (visible on storefront)</span>
          </label>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#0070B8]"
            />
            <span>Featured on homepage</span>
          </label>
        </div>

        <div className="space-y-3 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Product images
          </h2>
          <ImageUploader
            images={images}
            onChange={setImages}
            productSlug={slug || toSlugPreview(title) || undefined}
          />
          {images.length < 5 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="url"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="Or paste an external image URL (https://...)"
                aria-label="External image URL"
                className="h-9 min-w-[260px] flex-1 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!manualImageUrl.trim()}
                onClick={handleAddManualUrl}
              >
                Add URL
              </Button>
            </div>
          )}
        </div>

        <div className="border-t border-[#E2E8F0] pt-6">
          <SpecsEditor pairs={specs} onChange={setSpecs} />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-6">
          <Link
            to="/admin/products"
            className="inline-flex h-10 items-center rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#334155] hover:bg-[#F5F7FA]"
          >
            Cancel
          </Link>
          <Button type="submit" disabled={saving}>
            {saving
              ? 'Saving product…'
              : isEditing
                ? 'Save product'
                : 'Create product'}
          </Button>
        </div>
      </form>
    </div>
  );
}
