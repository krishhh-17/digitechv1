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
  return (
    <li className="flex gap-4 py-5 first:pt-0">
      <Link
        to={`/products/${product.id}`}
        onClick={onClose}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#DCE2EA]"
      >
        <StudioImage
          src={product.image}
          alt={product.title}
          className="h-full w-full p-2"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${product.id}`}
            onClick={onClose}
            className="line-clamp-2 text-sm font-semibold leading-snug text-[#111827] hover:text-[#0077C8]"
          >
            {product.title}
          </Link>
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            aria-label={`Remove ${product.title}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#6B7280] transition-colors hover:bg-[#F4F6F9] hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[#6B7280]">
          {formatCategoryLabel(product.category)} ·{' '}
          <span className="font-mono">{formatSkuCode(product.id)}</span>
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-md border border-[#C3CCD8] bg-white">
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, quantity - 1)}
              aria-label={`Decrease quantity of ${product.title}`}
              className="inline-flex h-8 w-8 items-center justify-center text-[#374151] transition-colors hover:bg-[#F4F6F9] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums text-[#111827]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, quantity + 1)}
              aria-label={`Increase quantity of ${product.title}`}
              className="inline-flex h-8 w-8 items-center justify-center text-[#374151] transition-colors hover:bg-[#F4F6F9] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="text-right">
            <div className="font-mono text-sm font-bold tabular-nums text-[#0B1220]">
              {formatCurrency(product.price * quantity)}
            </div>
            {quantity > 1 && (
              <div className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                {formatCurrency(product.price)} each
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
