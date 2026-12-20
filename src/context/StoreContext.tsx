import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '../config';
import type { OrderItem, PatternSnapshot } from '../lib/orders';

export interface CartItem {
  id: string;
  kind: 'product' | 'custom';
  productId?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  category?: string;
  variant?: string;
  summary?: string;
  pattern?: PatternSnapshot;
  patternCode?: string;
}

export type CartItemInput = Omit<CartItem, 'qty'>;

interface StoreValue {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  isCartOpen: boolean;
  addItem: (item: CartItemInput, qty?: number, openDrawer?: boolean) => void;
  updateQty: (id: string, qty: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.price === 'number' &&
          Number.isFinite(item.price) &&
          typeof item.qty === 'number' &&
          item.qty >= 1,
      )
      .map((item) => ({ ...item, qty: Math.min(20, Math.floor(item.qty)) }));
  } catch {
    return [];
  }
}

export function cartItemToOrderItem(item: CartItem): OrderItem {
  return {
    kind: item.kind,
    id: item.id,
    name: item.name,
    price: item.price,
    qty: item.qty,
    pattern: item.pattern,
    patternCode: item.patternCode,
    summary: item.summary,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [isCartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      /* sin almacenamiento: el carrito sigue vivo durante la sesión */
    }
  }, [cart]);

  useEffect(() => {
    if (!isCartOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isCartOpen]);

  const addItem = useCallback((input: CartItemInput, qty = 1, openDrawer = true) => {
    const amount = Math.max(1, Math.min(20, Math.floor(qty)));
    setCart((current) => {
      const existing = current.find((item) => item.id === input.id);
      if (existing) {
        return current.map((item) =>
          item.id === input.id ? { ...item, ...input, qty: Math.min(20, item.qty + amount) } : item,
        );
      }
      return [...current, { ...input, qty: amount }];
    });
    if (openDrawer) setCartOpen(true);
  }, []);

  const updateQty = useCallback((id: string, qty: number) => {
    setCart((current) => {
      if (qty <= 0) return current.filter((item) => item.id !== id);
      return current.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, Math.min(20, Math.floor(qty))) } : item,
      );
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setCart((current) => current.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo<StoreValue>(() => {
    const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    return {
      cart,
      cartCount,
      subtotal,
      isCartOpen,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
    };
  }, [cart, isCartOpen, addItem, updateQty, removeItem, clearCart]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}
