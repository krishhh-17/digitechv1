import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItem,
  EnquiryPaymentStatus,
  EnquiryStatus,
  EnquirySubmission,
  Product,
  ToastMessage,
} from '../types/store';
import {
  calculateCartCount,
  calculateCartSubtotal,
  loadFromStorage,
  saveToStorage,
} from '../utils/storeUtils';

const STORAGE_KEYS = {
  CART: 'digitech_minishop_cart_v1',
  COMPARE: 'digitech_minishop_compare_v1',
  WISHLIST: 'digitech_minishop_wishlist_v1',
  ENQUIRIES: 'digitech_minishop_enquiries_v1',
};

const MAX_COMPARE_ITEMS = 3;

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;

  compareItems: Product[];
  isInCompare: (productId: number) => boolean;
  toggleCompare: (product: Product) => void;
  removeFromCompare: (productId: number) => void;
  clearCompare: () => void;

  wishlistItems: Product[];
  wishlistIds: number[];
  isInWishlist: (productId: number) => boolean;
  toggleWishlist: (product: Product) => void;

  enquiries: EnquirySubmission[];
  saveEnquiry: (submission: EnquirySubmission) => void;
  updateEnquiryRecord: (
    referenceId: string,
    patch: {
      status?: EnquiryStatus;
      quotedAmount?: number | null;
      paymentStatus?: EnquiryPaymentStatus;
      paidAt?: string | null;
    }
  ) => void;
  clearEnquiries: () => void;

  syncProductsWithCatalogue: (liveProducts: Product[]) => void;

  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadFromStorage<CartItem[]>(STORAGE_KEYS.CART, [])
  );
  const [compareItems, setCompareItems] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.COMPARE, [])
  );
  const [wishlistItems, setWishlistItems] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.WISHLIST, [])
  );
  const [enquiries, setEnquiries] = useState<EnquirySubmission[]>(() =>
    loadFromStorage<EnquirySubmission[]>(STORAGE_KEYS.ENQUIRIES, [])
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(0);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.CART, cart);
  }, [cart]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.COMPARE, compareItems);
  }, [compareItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.WISHLIST, wishlistItems);
  }, [wishlistItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ENQUIRIES, enquiries);
  }, [enquiries]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'accent') => {
      toastCounter.current += 1;
      const id = toastCounter.current;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      const safeQty = Math.max(1, Math.min(999, Math.floor(quantity)));
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: Math.min(999, item.quantity + safeQty) }
              : item
          );
        }
        return [...prev, { product, quantity: safeQty }];
      });
      pushToast(`Added ${safeQty} × ${product.title.slice(0, 32)}${product.title.length > 32 ? '…' : ''} to cart`, 'accent');
    },
    [pushToast]
  );

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    const safeQty = Math.min(999, Math.floor(quantity));
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: safeQty } : item
      )
    );
  }, []);

  const removeFromCart = useCallback(
    (productId: number) => {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      pushToast('Item removed from cart', 'neutral');
    },
    [pushToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const isInCompare = useCallback(
    (productId: number) => compareItems.some((item) => item.id === productId),
    [compareItems]
  );

  const toggleCompare = useCallback(
    (product: Product) => {
      const exists = compareItems.some((item) => item.id === product.id);
      if (exists) {
        setCompareItems((prev) => prev.filter((item) => item.id !== product.id));
        pushToast('Removed from comparison list', 'neutral');
        return;
      }
      if (compareItems.length >= MAX_COMPARE_ITEMS) {
        pushToast('Compare supports up to 3 products at a time', 'error');
        return;
      }
      setCompareItems((prev) => {
        if (prev.some((item) => item.id === product.id)) return prev;
        if (prev.length >= MAX_COMPARE_ITEMS) return prev;
        return [...prev, product];
      });
      pushToast('Added to comparison list', 'accent');
    },
    [compareItems, pushToast]
  );

  const removeFromCompare = useCallback((productId: number) => {
    setCompareItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
  }, []);

  const wishlistIds = useMemo(
    () => wishlistItems.map((item) => item.id),
    [wishlistItems]
  );

  const isInWishlist = useCallback(
    (productId: number) => wishlistItems.some((item) => item.id === productId),
    [wishlistItems]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      const exists = wishlistItems.some((item) => item.id === product.id);
      if (exists) {
        setWishlistItems((prev) => prev.filter((item) => item.id !== product.id));
        pushToast('Removed from saved items', 'neutral');
        return;
      }
      setWishlistItems((prev) => {
        if (prev.some((item) => item.id === product.id)) return prev;
        return [...prev, product];
      });
      pushToast('Saved to wishlist (this browser)', 'accent');
    },
    [wishlistItems, pushToast]
  );

  const saveEnquiry = useCallback((submission: EnquirySubmission) => {
    setEnquiries((prev) => [submission, ...prev]);
  }, []);

  const updateEnquiryRecord = useCallback(
    (
      referenceId: string,
      patch: {
        status?: EnquiryStatus;
        quotedAmount?: number | null;
        paymentStatus?: EnquiryPaymentStatus;
        paidAt?: string | null;
      }
    ) => {
      setEnquiries((prev) =>
        prev.map((item) =>
          item.referenceId === referenceId
            ? {
                ...item,
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.quotedAmount !== undefined
                  ? { quotedAmount: patch.quotedAmount }
                  : {}),
                ...(patch.paymentStatus !== undefined
                  ? { paymentStatus: patch.paymentStatus }
                  : {}),
                ...(patch.paidAt !== undefined ? { paidAt: patch.paidAt } : {}),
              }
            : item
        )
      );
    },
    []
  );

  const clearEnquiries = useCallback(() => {
    setEnquiries([]);
  }, []);

  const syncProductsWithCatalogue = useCallback((liveProducts: Product[]) => {
    const byId = new Map<number, Product>();
    const byMongoId = new Map<string, Product>();
    for (const p of liveProducts) {
      byId.set(p.id, p);
      if (p._id) byMongoId.set(p._id, p);
    }

    const resolve = (item: Product): Product | null =>
      (item._id && byMongoId.get(item._id)) || byId.get(item.id) || null;

    setCart((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const line of prev) {
        const fresh = resolve(line.product);
        if (!fresh) {
          changed = true;
          continue;
        }
        if (
          fresh.price !== line.product.price ||
          fresh.title !== line.product.title ||
          fresh.image !== line.product.image ||
          fresh.category !== line.product.category ||
          fresh.stockQty !== line.product.stockQty
        ) {
          changed = true;
          next.push({ product: fresh, quantity: line.quantity });
        } else {
          next.push(line);
        }
      }
      return changed ? next : prev;
    });

    setCompareItems((prev) => {
      let changed = false;
      const next: Product[] = [];
      for (const item of prev) {
        const fresh = resolve(item);
        if (!fresh) {
          changed = true;
          continue;
        }
        if (
          fresh.price !== item.price ||
          fresh.title !== item.title ||
          fresh.image !== item.image ||
          fresh.category !== item.category ||
          fresh.stockQty !== item.stockQty
        ) {
          changed = true;
        }
        next.push(fresh);
      }
      return changed ? next : prev;
    });

    setWishlistItems((prev) => {
      let changed = false;
      const next: Product[] = [];
      for (const item of prev) {
        const fresh = resolve(item);
        if (!fresh) {
          changed = true;
          continue;
        }
        if (
          fresh.price !== item.price ||
          fresh.title !== item.title ||
          fresh.image !== item.image ||
          fresh.category !== item.category ||
          fresh.stockQty !== item.stockQty
        ) {
          changed = true;
        }
        next.push(fresh);
      }
      return changed ? next : prev;
    });
  }, []);

  const cartCount = useMemo(() => calculateCartCount(cart), [cart]);
  const cartSubtotal = useMemo(() => calculateCartSubtotal(cart), [cart]);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      cartCount,
      cartSubtotal,
      isCartOpen,
      openCart,
      closeCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      compareItems,
      isInCompare,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      wishlistItems,
      wishlistIds,
      isInWishlist,
      toggleWishlist,
      enquiries,
      saveEnquiry,
      updateEnquiryRecord,
      clearEnquiries,
      syncProductsWithCatalogue,
      toasts,
      dismissToast,
      pushToast,
    }),
    [
      cart,
      cartCount,
      cartSubtotal,
      isCartOpen,
      openCart,
      closeCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      compareItems,
      isInCompare,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      wishlistItems,
      wishlistIds,
      isInWishlist,
      toggleWishlist,
      enquiries,
      saveEnquiry,
      updateEnquiryRecord,
      clearEnquiries,
      syncProductsWithCatalogue,
      toasts,
      dismissToast,
      pushToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return context;
}
