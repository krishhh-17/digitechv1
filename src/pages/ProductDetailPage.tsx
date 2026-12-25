import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Check,
  GitCompareArrows,
  Minus,
  Plus,
  Star,
} from 'lucide-react';
import { getProductDetail } from '../services/productService';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
  getOptimizedImageUrl,
} from '../utils/storeUtils';
import { StudioImage } from '../components/ui/StudioImage';
import { DetailSkeleton } from '../components/ui/Skeletons';
import { Button, ButtonLink } from '../components/ui/Button';
import { ProductGrid } from '../components/product/ProductGrid';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addToCart, isInCompare, toggleCompare, isInWishlist, toggleWishlist } =
    useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string>('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setQuantity(1);
    setSelectedImageUrl('');

    getProductDetail(id)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related ?? []);
        const primary =
          data.product.images?.find((img) => img.isPrimary)?.url ??
          data.product.images?.[0]?.url ??
          data.product.image;
        setSelectedImageUrl(primary || data.product.image);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Could not load product details.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    if (product.images && product.images.length > 0) {
      return product.images;
    }
    return product.image ? [{ url: product.image, alt: product.title }] : [];
  }, [product]);

  const specEntries = useMemo(() => {
    if (!product?.specs) return [];
    return Object.entries(product.specs).filter(
      ([k, v]) => k.trim() !== '' && String(v ?? '').trim() !== ''
    );
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-[1320px] px-5 py-20 text-center sm:px-8">
        <AlertCircle className="mx-auto h-8 w-8 text-[#0070B8]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          {error ?? 'This item could not be found in the DigiTech catalogue.'}
        </p>
        <div className="mt-6">
          <ButtonLink to="/products">Back to catalogue</ButtonLink>
        </div>
      </div>
    );
  }

  const compared = isInCompare(product.id);
  const saved = isInWishlist(product.id);
  const maxQty =
    typeof product.stockQty === 'number' && product.stockQty > 0
      ? Math.min(999, product.stockQty)
      : 999;
  const outOfStock =
    typeof product.stockQty === 'number' && product.stockQty <= 0;
  const activeImage = selectedImageUrl || product.image;

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8">
      <Link
        to="/products"
        className="text-sm font-medium text-[#0070B8] underline underline-offset-4 hover:text-[#005A94]"
      >
        Back to catalogue
      </Link>

      <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <StudioImage
            src={activeImage}
            alt={product.title}
            width={1200}
            priority
            className="aspect-square w-full rounded-lg p-10 sm:p-14"
          />

          {galleryImages.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {galleryImages.map((img, idx) => {
                const isSelected = img.url === activeImage;
                return (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageUrl(img.url)}
                    aria-label={`View image ${idx + 1} of ${product.title}`}
                    className={`h-20 w-20 overflow-hidden rounded-md border bg-[#F5F7FA] p-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#0070B8] ring-2 ring-[#0070B8]/25'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <img
                      src={getOptimizedImageUrl(img.url, 400)}
                      alt={img.alt || `${product.title} view ${idx + 1}`}
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col lg:col-span-6">
          <p className="text-sm text-[#64748B]">
            {formatCategoryLabel(product.category)} ·{' '}
            {product.sku ?? formatSkuCode(product.id)}
          </p>

          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-5">
            <span className="text-3xl font-semibold tabular-nums text-[#0F172A]">
              {formatCurrency(product.price)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm tabular-nums text-[#475569]">
              <Star
                className="h-4 w-4 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#0F172A]">
                {product.rating.rate.toFixed(1)}
              </span>
              <span>({product.rating.count} reviews)</span>
            </span>
            {typeof product.stockQty === 'number' && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                  product.stockQty > 0
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {product.stockQty > 0
                  ? `${product.stockQty} in stock`
                  : 'Quote on availability'}
              </span>
            )}
          </div>

          <p className="mt-6 border-t border-[#E2E8F0] pt-6 text-[15px] leading-relaxed text-[#334155]">
            {product.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-md border border-[#CBD5E1] bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-full w-11 items-center justify-center text-[#334155] hover:bg-[#F5F7FA] cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-11 text-center text-sm font-semibold tabular-nums text-[#0F172A]">
                {quantity}
              </span>
              <button
                type="button"
                disabled={outOfStock || quantity >= maxQty}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                aria-label="Increase quantity"
                className="inline-flex h-full w-11 items-center justify-center text-[#334155] hover:bg-[#F5F7FA] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              size="lg"
              disabled={outOfStock}
              onClick={() => addToCart(product, quantity)}
              className="min-w-[160px] flex-1"
            >
              {outOfStock ? 'Out of stock' : 'Add to cart'}
            </Button>

            <button
              type="button"
              onClick={() => toggleCompare(product)}
              className={`inline-flex h-12 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors cursor-pointer ${
                compared
                  ? 'border-[#0070B8] bg-[#EEF6FC] text-[#0070B8]'
                  : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8]'
              }`}
            >
              {compared ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{compared ? 'In comparison' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={saved ? 'Remove from saved items' : 'Save item'}
              className={`inline-flex h-12 w-12 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                saved
                  ? 'border-[#0070B8] bg-[#EEF6FC] text-[#0070B8]'
                  : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8]'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${saved ? 'fill-[#0070B8]' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {specEntries.length > 0 && (
            <div className="mt-10 border-t border-[#E2E8F0] pt-6">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Specifications
              </h2>
              <dl className="mt-4 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F5F7FA]/60">
                {specEntries.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-3 gap-4 px-4 py-3 text-sm"
                  >
                    <dt className="font-medium text-[#475569]">
                      {label.replace(/([a-z])([A-Z])/g, '$1 $2')}
                    </dt>
                    <dd className="col-span-2 text-[#0F172A]">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <p className="mt-6 text-xs text-[#64748B]">
            Pricing and availability are loaded from the DigiTech catalogue.
            Cart and saved items stay in this browser until you submit an
            enquiry.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t border-[#E2E8F0] pt-14">
          <h2 className="mb-8 font-display text-2xl font-bold text-[#0F172A]">
            More in {formatCategoryLabel(product.category)}
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
