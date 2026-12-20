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
  RefreshCw,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { getProductById, getProductsByCategory } from '../services/productService';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from '../components/StudioImage';
import { ProductDetailSkeleton } from '../components/Skeletons';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    addToCart,
    openCart,
    isInCompare,
    toggleCompare,
    isInWishlist,
    toggleWishlist,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedConfirm, setAddedConfirm] = useState(false);

  const loadProduct = async (productId: string) => {
    setLoading(true);
    setError(null);
    setAddedConfirm(false);
    setQuantity(1);
    try {
      const data = await getProductById(productId);
      setProduct(data);
      try {
        const sameCategory = await getProductsByCategory(data.category);
        setRelated(sameCategory.filter((item) => item.id !== data.id).slice(0, 3));
      } catch {
        setRelated([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load product details from Fake Store API.'
      );
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      void loadProduct(id);
    }
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
    setAddedConfirm(true);
    window.setTimeout(() => setAddedConfirm(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-10 sm:px-8">
      {/* Breadcrumb back link */}
      <div className="mb-8 flex items-center gap-3 text-sm text-[#8C96A8]">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F3F5F8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to catalogue</span>
        </Link>
        {product && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className="transition-colors hover:text-[#F3F5F8]"
            >
              {formatCategoryLabel(product.category)}
            </Link>
          </>
        )}
      </div>

      {loading ? (
        <ProductDetailSkeleton />
      ) : error || !product ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-[#232834] bg-[#12151C] px-6 py-20 text-center">
          <AlertCircle className="h-8 w-8 text-[#E5A93B]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-semibold text-[#F3F5F8]">
            Product not found
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#8C96A8]">
            {error ?? 'We could not locate this product ID in the Fake Store API.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {id && (
              <button
                type="button"
                onClick={() => void loadProduct(id)}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
            <Link
              to="/products"
              className="inline-flex h-10 items-center rounded-md border border-[#32394A] px-5 text-sm font-medium text-[#F3F5F8] hover:bg-[#181C25]"
            >
              Browse Catalogue
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Main PDP split: Sticky image left, contiguous purchase module right */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="rounded-lg border border-[#232834] bg-[#12151C] p-4 lg:sticky lg:top-24">
                <StudioImage
                  src={product.image}
                  alt={product.title}
                  priority
                  className="aspect-square w-full rounded-md p-10 sm:p-14"
                />
              </div>
            </div>

            <div className="flex flex-col lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C96A8]">
                <span>{formatCategoryLabel(product.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatSkuCode(product.id)}
                </span>
                <span aria-hidden="true">·</span>
                <span>Demo API listing</span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight text-[#F3F5F8] sm:text-3xl">
                {product.title}
              </h1>

              <div className="mt-5 flex flex-wrap items-center gap-6 border-b border-[#232834] pb-6">
                <span className="font-mono text-3xl font-medium tabular-nums text-[#E5A93B]">
                  {formatCurrency(product.price)}
                </span>
                <div className="flex items-center gap-2 text-sm text-[#B2BAC8]">
                  <Star
                    className="h-4 w-4 fill-[#E5A93B] text-[#E5A93B]"
                    aria-hidden="true"
                  />
                  <span className="font-mono tabular-nums font-medium text-[#F3F5F8]">
                    {product.rating.rate.toFixed(1)}
                  </span>
                  <span className="text-[#8C96A8]">
                    ({product.rating.count} ratings)
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="font-display text-sm font-semibold text-[#F3F5F8]">
                  Product Description
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#B2BAC8]">
                  {product.description}
                </p>
              </div>

              {/* Quantity & Purchase controls */}
              <div className="mt-8 rounded-lg border border-[#232834] bg-[#12151C] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#B2BAC8]">
                      Quantity
                    </span>
                    <div className="inline-flex items-center rounded-md border border-[#232834] bg-[#0C0F14]">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="inline-flex h-10 w-10 items-center justify-center text-[#B2BAC8] hover:text-[#F3F5F8] cursor-pointer"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={quantity}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          if (!Number.isNaN(parsed)) {
                            setQuantity(Math.max(1, Math.min(999, parsed)));
                          }
                        }}
                        aria-label="Quantity"
                        className="h-10 w-14 border-x border-[#232834] bg-transparent text-center font-mono text-sm tabular-nums text-[#F3F5F8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(999, q + 1))}
                        aria-label="Increase quantity"
                        className="inline-flex h-10 w-10 items-center justify-center text-[#B2BAC8] hover:text-[#F3F5F8] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-[#8C96A8]">Line total</p>
                    <p className="font-mono text-lg font-medium tabular-nums text-[#F3F5F8]">
                      {formatCurrency(product.price * quantity)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-[#E5A93B] px-6 text-sm font-semibold text-[#0A0C10] transition-colors duration-150 hover:bg-[#F0BA52] cursor-pointer"
                  >
                    {addedConfirm ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>

                  {addedConfirm && (
                    <button
                      type="button"
                      onClick={openCart}
                      className="inline-flex h-12 items-center justify-center rounded-md border border-[#E5A93B] px-5 text-sm font-medium text-[#E5A93B] hover:bg-[#E5A93B]/10 cursor-pointer whitespace-nowrap"
                    >
                      View Cart
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCompare(product)}
                    aria-pressed={isInCompare(product.id)}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isInCompare(product.id)
                        ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
                        : 'border-[#232834] text-[#B2BAC8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
                    }`}
                  >
                    <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isInCompare(product.id)
                        ? 'In Comparison'
                        : 'Add to Compare'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-pressed={isInWishlist(product.id)}
                    className={`inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isInWishlist(product.id)
                        ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
                        : 'border-[#232834] text-[#B2BAC8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${
                        isInWishlist(product.id) ? 'fill-[#E5A93B]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {isInWishlist(product.id) ? 'Saved' : 'Save Item'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Product Datasheet / API Information Panel */}
              <div className="mt-8 rounded-lg border border-[#232834] bg-[#12151C] p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#232834] pb-3">
                  <h2 className="font-display text-sm font-semibold text-[#F3F5F8]">
                    Product Information Panel
                  </h2>
                  <span className="text-xs text-[#8C96A8]">
                    Source: Fake Store API fields only
                  </span>
                </div>

                <dl className="mt-4 divide-y divide-[#232834] text-sm">
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8C96A8]">Reference ID</dt>
                    <dd className="font-mono tabular-nums text-[#F3F5F8]">
                      {formatSkuCode(product.id)} (API ID: {product.id})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8C96A8]">Category</dt>
                    <dd className="text-[#F3F5F8]">
                      {formatCategoryLabel(product.category)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8C96A8]">Unit Price</dt>
                    <dd className="font-mono tabular-nums text-[#F3F5F8]">
                      {formatCurrency(product.price)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8C96A8]">Customer Rating</dt>
                    <dd className="font-mono tabular-nums text-[#F3F5F8]">
                      {product.rating.rate.toFixed(1)} / 5.0 ({product.rating.count} reviews)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8C96A8]">Technical Specs</dt>
                    <dd className="text-right text-[#8C96A8]">
                      Not supplied by demo API
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 text-xs leading-relaxed text-[#8C96A8]">
                  Note: This panel displays only the fields returned by Fake
                  Store API. It is not an official manufacturer datasheet and
                  does not confirm industrial compatibility, voltage, or live
                  stock availability.
                </p>
              </div>
            </div>
          </div>

          {/* Related items */}
          {related.length > 0 && (
            <section className="mt-20 border-t border-[#232834] pt-14">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]">
                More in {formatCategoryLabel(product.category)}
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
