import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  GitCompareArrows,
  ShoppingCart,
  Star,
} from 'lucide-react';
import type { Product } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../../utils/storeUtils';
import { StudioImage } from '../ui/StudioImage';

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
    <article className="group flex h-full flex-col rounded-xl border border-[#DCE2EA] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0077C8]/60 hover:shadow-md">
      {/* Studio Image Well */}
      <Link
        to={`/products/${product.id}`}
        className="relative m-3 block overflow-hidden rounded-lg border border-[#EAEEF3]"
      >
        <StudioImage
          src={product.image}
          alt={product.title}
          priority={priority}
          className="aspect-[4/3] w-full p-6"
          imgClassName="h-full w-full group-hover:scale-105"
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4B5563] shadow-sm border border-[#DCE2EA]">
          {formatSkuCode(product.id)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#0077C8]">
          {formatCategoryLabel(product.category)}
        </p>

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] font-display text-[15px] font-bold leading-snug text-[#111827]">
          <Link
            to={`/products/${product.id}`}
            className="transition-colors hover:text-[#0077C8]"
          >
            {product.title}
          </Link>
        </h3>

        {/* Rating + Price */}
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
          <span className="font-mono text-xl font-bold tabular-nums text-[#0B1220]">
            {formatCurrency(product.price)}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#4B5563]">
            <Star
              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            <span className="font-semibold text-[#111827]">
              {product.rating.rate.toFixed(1)}
            </span>
            <span className="text-[#6B7280]">({product.rating.count})</span>
          </span>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2 border-t border-[#EAEEF3] pt-4">
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#0077C8] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#005FA3] whitespace-nowrap cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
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
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              compared
                ? 'border-[#0077C8] bg-[#EBF5FC] text-[#0077C8]'
                : 'border-[#DCE2EA] text-[#4B5563] hover:border-[#0077C8] hover:text-[#0077C8]'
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
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              saved
                ? 'border-[#0077C8] bg-[#EBF5FC] text-[#0077C8]'
                : 'border-[#DCE2EA] text-[#4B5563] hover:border-[#0077C8] hover:text-[#0077C8]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${saved ? 'fill-[#0077C8]' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
