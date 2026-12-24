import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/storeUtils';
import { CartItemRow } from './CartItemRow';
import { ButtonLink } from '../ui/Button';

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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close cart"
        onClick={closeCart}
        className="fixed inset-0 bg-[#0F172A]/50 cursor-pointer"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-bold text-[#0F172A]"
            >
              Quotation cart
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} saved in this
              browser
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155] transition-colors hover:bg-[#F5F7FA] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Your cart is empty
              </h3>
              <p className="mt-2 max-w-xs text-sm text-[#475569]">
                Add items from the catalogue to submit a quotation request.
              </p>
              <div onClick={closeCart} className="mt-6">
                <ButtonLink to="/products">Browse catalogue</ButtonLink>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {cart.map((item) => (
                <CartItemRow
                  key={item.product.id}
                  item={item}
                  onClose={closeCart}
                  onUpdateQty={updateQuantity}
                  onRemove={removeFromCart}
                />
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#E2E8F0] bg-[#F5F7FA] px-6 py-5">
            <div className="flex items-center justify-between text-base font-semibold text-[#0F172A]">
              <span>Estimated subtotal</span>
              <span className="tabular-nums">{formatCurrency(cartSubtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Final unit totals are verified against live catalogue prices when
              you submit your enquiry.
            </p>

            <div className="mt-5 flex flex-col gap-3">
              <Link
                to="/enquiry"
                onClick={closeCart}
                className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0070B8] px-5 text-sm font-medium text-white transition-colors hover:bg-[#005A94]"
              >
                Submit enquiry
              </Link>
              <div className="flex items-center justify-between text-xs">
                <Link
                  to="/products"
                  onClick={closeCart}
                  className="font-medium text-[#0070B8] hover:text-[#005A94]"
                >
                  Continue browsing
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-[#64748B] hover:text-red-600 cursor-pointer"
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
