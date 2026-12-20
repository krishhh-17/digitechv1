import { Link } from 'react-router-dom';
import { Bookmark, Check, GitCompareArrows, Plus, Star } from 'lucide-react';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from './StudioImage';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const {
    addToCart,
    isInCompare,
    toggleCompare,
    isInWishlist,
    toggleWishlist,
  } = useStore();

  const compared = isInCompare(product.id);
  const saved = isInWishlist(product.id);

  return (
    <article className="group flex h-full flex-col rounded-lg border border-[#232834] bg-[#12151C] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#3A4254]">
      {/* Studio lightbox well for crisp contrast against white-bg API images */}
      <Link
        to={`/products/${product.id}`}
        className="relative m-3 block overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <StudioImage
          src={product.image}
          alt={product.title}
          priority={priority}
          className="aspect-[4/3] w-full p-6"
          imgClassName="h-full w-full group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-2">
        {/* Unboxed quiet metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#8C96A8]">
          <span className="truncate">
            {formatCategoryLabel(product.category)}
          </span>
          <span className="font-mono tabular-nums shrink-0">
            {formatSkuCode(product.id)}
          </span>
        </div>

        {/* Title */}
        <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] font-display text-[15px] font-semibold leading-snug text-[#F3F5F8]">
          <Link
            to={`/products/${product.id}`}
            className="transition-colors hover:text-[#E5A93B] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {product.title}
          </Link>
        </h3>

        {/* Rating + tabular price aligned to bottom */}
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
          <span className="font-mono text-lg font-medium tabular-nums text-[#F3F5F8]">
            {formatCurrency(product.price)}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#B2BAC8]">
            <Star
              className="h-3.5 w-3.5 fill-[#E5A93B] text-[#E5A93B]"
              aria-hidden="true"
            />
            <span>{product.rating.rate.toFixed(1)}</span>
            <span className="text-[#8C96A8]">({product.rating.count})</span>
          </span>
        </div>

        {/* Action row */}
        <div className="mt-4 flex items-center gap-2 border-t border-[#232834] pt-4">
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#1D222E] px-3 text-sm font-medium text-[#F3F5F8] transition-colors duration-150 hover:bg-[#E5A93B] hover:text-[#0A0C10] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(product)}
            aria-pressed={compared}
            aria-label={
              compared
                ? `Remove ${product.title} from comparison`
                : `Add ${product.title} to comparison`
            }
            title={compared ? 'In comparison list' : 'Compare product'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              compared
                ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
                : 'border-[#232834] text-[#8C96A8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
            }`}
          >
            {compared ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${product.title} from wishlist`
                : `Save ${product.title} to wishlist`
            }
            title={saved ? 'Saved to wishlist' : 'Save to wishlist'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              saved
                ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
                : 'border-[#232834] text-[#8C96A8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${saved ? 'fill-[#E5A93B]' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
