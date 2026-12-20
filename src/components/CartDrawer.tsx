import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from './StudioImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close shopping cart"
        onClick={closeCart}
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px] transition-opacity duration-200 cursor-pointer"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#232834] bg-[#0F1218] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232834] px-6 py-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-semibold text-[#F3F5F8]"
            >
              Shopping Cart
            </h2>
            <p className="mt-0.5 text-xs text-[#8C96A8]">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} · Saved locally in this browser
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#232834] text-[#B2BAC8] transition-colors hover:bg-[#181C25] hover:text-[#F3F5F8] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-[#232834] bg-[#141821] text-[#8C96A8]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-base font-semibold text-[#F3F5F8]">
                Your cart is empty
              </h3>
              <p className="mt-2 max-w-xs text-sm text-[#8C96A8]">
                Add products from the catalogue to build a supply cart or prepare
                a demonstration quotation enquiry.
              </p>
              <Link
                to="/products"
                onClick={closeCart}
                className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] transition-colors hover:bg-[#F0BA52]"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#232834]">
              {cart.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-4 py-5 first:pt-0">
                  <Link
                    to={`/products/${product.id}`}
                    onClick={closeCart}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-md"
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
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-medium leading-snug text-[#F3F5F8] hover:text-[#E5A93B]"
                      >
                        {product.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.title}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#8C96A8] transition-colors hover:bg-[#181C25] hover:text-[#F3F5F8] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-1 text-xs text-[#8C96A8]">
                      {formatCategoryLabel(product.category)} ·{' '}
                      <span className="font-mono">{formatSkuCode(product.id)}</span>
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-md border border-[#232834] bg-[#141821]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          aria-label={`Decrease quantity of ${product.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#B2BAC8] transition-colors hover:text-[#F3F5F8] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center font-mono text-xs tabular-nums text-[#F3F5F8]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          aria-label={`Increase quantity of ${product.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#B2BAC8] transition-colors hover:text-[#F3F5F8] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-sm font-medium tabular-nums text-[#F3F5F8]">
                          {formatCurrency(product.price * quantity)}
                        </div>
                        {quantity > 1 && (
                          <div className="font-mono text-[11px] tabular-nums text-[#8C96A8]">
                            {formatCurrency(product.price)} each
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer totals */}
        {cart.length > 0 && (
          <div className="border-t border-[#232834] bg-[#0C0F14] px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#8C96A8]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#B2BAC8]">
                  {formatCurrency(cartSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#8C96A8]">
                <span>Bulk discounts</span>
                <span className="text-xs">Not applied in demo</span>
              </div>
              <div className="flex items-center justify-between border-t border-[#232834] pt-3 text-base font-semibold text-[#F3F5F8]">
                <span>Total (Demo API)</span>
                <span className="font-mono tabular-nums text-[#E5A93B]">
                  {formatCurrency(cartSubtotal)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                to="/enquiry"
                onClick={closeCart}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] transition-colors hover:bg-[#F0BA52]"
              >
                <span>Proceed to Quotation Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="flex items-center justify-between gap-3 pt-1">
                <Link
                  to="/products"
                  onClick={closeCart}
                  className="text-xs font-medium text-[#B2BAC8] transition-colors hover:text-[#F3F5F8]"
                >
                  Continue shopping
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-[#8C96A8] transition-colors hover:text-[#F3F5F8] cursor-pointer"
                >
                  Clear cart
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
