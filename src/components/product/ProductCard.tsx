import { Link } from 'react-router-dom';
import { Bookmark, Check, GitCompareArrows, Star } from 'lucide-react';
import type { Product } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { formatCategoryLabel, formatCurrency } from '../../utils/storeUtils';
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
  const outOfStock =
    typeof product.stockQty === 'number' && product.stockQty <= 0;

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={`/products/${product.id}`}
        className="block overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <StudioImage
          src={product.image}
          alt={product.title}
          width={400}
          priority={priority}
          className="aspect-[4/3] w-full p-8"
          imgClassName="h-full w-full group-hover:scale-[1.04]"
        />
      </Link>

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs text-[#64748B]">
          {formatCategoryLabel(product.category)}
        </p>

        <h3 className="mt-1 line-clamp-2 min-h-[2.75rem] font-display text-[15px] font-bold leading-snug text-[#0F172A]">
          <Link
            to={`/products/${product.id}`}
            className="transition-colors hover:text-[#0070B8]"
          >
            {product.title}
          </Link>
        </h3>

        <div className="mt-auto flex items-baseline justify-between gap-3 pt-4">
          <span className="text-lg font-semibold tabular-nums text-[#0F172A]">
            {formatCurrency(product.price)}
          </span>
          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-[#475569]">
            <Star
              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            <span className="font-medium text-[#0F172A]">
              {product.rating.rate.toFixed(1)}
            </span>
            <span className="text-[#64748B]">({product.rating.count})</span>
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-md bg-[#0070B8] px-3 text-sm font-medium text-white transition-colors hover:bg-[#005A94] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#475569]"
          >
            {outOfStock ? 'Out of stock' : 'Add to cart'}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(product)}
            aria-pressed={compared}
            aria-label={
              compared
                ? `Remove ${product.title} from comparison`
                : `Compare ${product.title}`
            }
            title={compared ? 'In comparison list' : 'Compare item'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              compared
                ? 'border-[#0070B8] bg-[#EEF6FC] text-[#0070B8]'
                : 'border-[#CBD5E1] text-[#475569] hover:border-[#0070B8] hover:text-[#0070B8]'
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
                ? `Remove ${product.title} from saved items`
                : `Save ${product.title}`
            }
            title={saved ? 'Saved in this browser' : 'Save item'}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              saved
                ? 'border-[#0070B8] bg-[#EEF6FC] text-[#0070B8]'
                : 'border-[#CBD5E1] text-[#475569] hover:border-[#0070B8] hover:text-[#0070B8]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${saved ? 'fill-[#0070B8]' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
