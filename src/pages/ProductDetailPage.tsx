import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  GitCompareArrows,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { getProductById, getProductsByCategory } from '../services/productService';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from '../components/ui/StudioImage';
import { DetailSkeleton } from '../components/ui/Skeletons';
import { Badge } from '../components/ui/Badge';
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

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setQuantity(1);

    getProductById(id)
      .then(async (data) => {
        if (!active) return;
        setProduct(data);
        try {
          const sameCat = await getProductsByCategory(data.category);
          if (active) {
            setRelated(sameCat.filter((p) => p.id !== data.id).slice(0, 3));
          }
        } catch {
          // Related items are optional
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load product details.'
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

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-5 py-12 sm:px-8">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-[1360px] px-5 py-20 text-center sm:px-8">
        <AlertCircle className="mx-auto h-10 w-10 text-[#0077C8]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#111827]">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-[#4B5563]">{error ?? 'This item does not exist.'}</p>
        <div className="mt-6">
          <ButtonLink to="/products">Back to Catalogue</ButtonLink>
        </div>
      </div>
    );
  }

  const compared = isInCompare(product.id);
  const saved = isInWishlist(product.id);

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] hover:text-[#005FA3]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Catalogue</span>
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#DCE2EA] bg-white p-8 shadow-sm">
            <StudioImage
              src={product.image}
              alt={product.title}
              priority
              className="aspect-square w-full rounded-xl p-6"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{formatCategoryLabel(product.category)}</Badge>
            <Badge tone="neutral">{formatSkuCode(product.id)}</Badge>
            <Badge tone="success">API Verified Listing</Badge>
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="font-mono text-3xl font-bold tabular-nums text-[#0B1220]">
              {formatCurrency(product.price)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F9] px-3 py-1 text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-bold text-[#111827]">
                {product.rating.rate.toFixed(1)}
              </span>
              <span className="text-[#6B7280]">({product.rating.count} reviews)</span>
            </span>
          </div>

          <p className="mt-6 border-t border-[#EAEEF3] pt-6 text-sm leading-relaxed text-[#374151]">
            {product.description}
          </p>

          {/* Quantity & Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-md border border-[#C3CCD8] bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-full w-11 items-center justify-center text-[#374151] hover:bg-[#F4F6F9] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-11 text-center font-mono text-sm font-bold text-[#111827]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                aria-label="Increase quantity"
                className="inline-flex h-full w-11 items-center justify-center text-[#374151] hover:bg-[#F4F6F9] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              onClick={() => addToCart(product, quantity)}
              className="flex-1 min-w-[180px]"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Add to Cart</span>
            </Button>

            <button
              type="button"
              onClick={() => toggleCompare(product)}
              className={`inline-flex h-12 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors cursor-pointer ${
                compared
                  ? 'border-[#0077C8] bg-[#EBF5FC] text-[#0077C8]'
                  : 'border-[#C3CCD8] bg-white text-[#374151] hover:border-[#0077C8] hover:text-[#0077C8]'
              }`}
            >
              {compared ? <Check className="h-4 w-4" /> : <GitCompareArrows className="h-4 w-4" />}
              <span>{compared ? 'Compared' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={saved ? 'Remove from saved' : 'Save item'}
              className={`inline-flex h-12 w-12 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                saved
                  ? 'border-[#0077C8] bg-[#EBF5FC] text-[#0077C8]'
                  : 'border-[#C3CCD8] bg-white text-[#374151] hover:border-[#0077C8] hover:text-[#0077C8]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#0077C8]' : ''}`} />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-[#DCE2EA] bg-[#F4F6F9] p-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 shrink-0 text-[#0077C8]" />
              <div>
                <p className="text-xs font-bold text-[#111827]">
                  Quotation Ready
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Add to cart to generate a bulk demo enquiry reference.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#0077C8]" />
              <div>
                <p className="text-xs font-bold text-[#111827]">
                  Transparent Data
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Fields displayed originate strictly from Fake Store API.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t border-[#DCE2EA] pt-12">
          <h2 className="mb-6 font-display text-2xl font-bold text-[#111827]">
            More in {formatCategoryLabel(product.category)}
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
