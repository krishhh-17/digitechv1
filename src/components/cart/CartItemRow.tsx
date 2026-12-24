import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { CartItem } from '../../types/store';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../../utils/storeUtils';
import { StudioImage } from '../ui/StudioImage';

interface CartItemRowProps {
  item: CartItem;
  onClose: () => void;
  onUpdateQty: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
}

export function CartItemRow({
  item: { product, quantity },
  onClose,
  onUpdateQty,
  onRemove,
}: CartItemRowProps) {
  const overStock =
    typeof product.stockQty === 'number' && quantity > product.stockQty;

  return (
    <li className="flex gap-4 py-5 first:pt-0">
      <Link
        to={`/products/${product.id}`}
        onClick={onClose}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0]"
      >
        <StudioImage
          src={product.image}
          alt={product.title}
          width={400}
          className="h-full w-full p-2"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${product.id}`}
            onClick={onClose}
            className="line-clamp-2 text-sm font-semibold leading-snug text-[#0F172A] hover:text-[#0070B8]"
          >
            {product.title}
          </Link>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.title}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#64748B] transition-colors hover:bg-[#F5F7FA] hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[#64748B]">
          {formatCategoryLabel(product.category)} ·{' '}
          <span className="tabular-nums">
            {product.sku ?? formatSkuCode(product.id)}
          </span>
        </p>

        {overStock && (
          <p className="mt-1 text-xs font-medium text-amber-700">
            {product.stockQty === 0
              ? 'Out of stock'
              : `Only ${product.stockQty} available in stock`}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-white">
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, quantity - 1)}
              aria-label={`Decrease quantity of ${product.title}`}
              className="inline-flex h-8 w-8 items-center justify-center text-[#334155] transition-colors hover:bg-[#F5F7FA] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-9 text-center text-xs font-semibold tabular-nums text-[#0F172A]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, quantity + 1)}
              aria-label={`Increase quantity of ${product.title}`}
              className="inline-flex h-8 w-8 items-center justify-center text-[#334155] transition-colors hover:bg-[#F5F7FA] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="text-right">
            <div className="text-sm font-bold tabular-nums text-[#0F172A]">
              {formatCurrency(product.price * quantity)}
            </div>
            {quantity > 1 && (
              <div className="text-[11px] tabular-nums text-[#64748B]">
                {formatCurrency(product.price)} each
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
