import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingCart, X } from 'lucide-react';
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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCart();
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
      <button
        type="button"
        aria-label="Close shopping cart"
        onClick={closeCart}
        className="fixed inset-0 bg-[#0B1220]/60 backdrop-blur-[2px] cursor-pointer"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DCE2EA] px-6 py-5">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-bold text-[#111827]"
            >
              Shopping Cart
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} · Saved locally
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DCE2EA] text-[#374151] transition-colors hover:bg-[#F4F6F9] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF5FC] text-[#0077C8]">
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-base font-bold text-[#111827]">
                Your cart is empty
              </h3>
              <p className="mt-2 max-w-xs text-sm text-[#4B5563]">
                Add products from the catalogue to build a supply cart or prepare
                a quotation enquiry.
              </p>
              <div onClick={closeCart} className="mt-6">
                <ButtonLink to="/products">
                  <span>Shop Products</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAEEF3]">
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
          <div className="border-t border-[#DCE2EA] bg-[#F4F6F9] px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#4B5563]">
                <span>Subtotal</span>
                <span className="font-mono font-medium tabular-nums text-[#111827]">
                  {formatCurrency(cartSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Shipping (Demo)</span>
                <span className="text-xs font-semibold text-emerald-700">Free</span>
              </div>
              <div className="flex items-center justify-between border-t border-[#DCE2EA] pt-3 text-base font-bold text-[#111827]">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums text-[#0077C8]">
                  {formatCurrency(cartSubtotal)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                to="/enquiry"
                onClick={closeCart}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#0077C8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#005FA3]"
              >
                <span>Proceed to Quotation Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="flex items-center justify-between gap-3 pt-1">
                <Link
                  to="/products"
                  onClick={closeCart}
                  className="text-xs font-semibold text-[#0077C8] hover:text-[#005FA3]"
                >
                  Continue shopping
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-[#6B7280] hover:text-red-600 cursor-pointer"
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
