"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  addToCart,
  CartAuthError,
  clearCart,
  getCart,
  removeFromCart,
  updateCartItem,
  type Cart,
  type CartItem,
} from "@/services/cart.service";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  loading: boolean;
  authenticated: boolean;
  error: string;
  refresh: () => Promise<void>;
  addItem: (productId: string, quantity?: number) => Promise<void>;
  updateItem: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const mountedRef = useRef(true);
  // Bumped whenever a mutation applies a newer server cart. In-flight
  // fetches started before that point are ignored so they cannot overwrite
  // the newer state (e.g. the initial page-load fetch vs. a quick add).
  const mutationVersionRef = useRef(0);

  const applyFetchedCart = useCallback(
    (nextCart: Cart, version: number) => {
      if (!mountedRef.current || version !== mutationVersionRef.current) {
        return;
      }

      setCart(nextCart);
      setAuthenticated(true);
    },
    []
  );

  const applyFetchError = useCallback(
    (err: unknown, version: number) => {
      if (!mountedRef.current || version !== mutationVersionRef.current) {
        return;
      }

      if (err instanceof CartAuthError) {
        setCart(null);
        setAuthenticated(false);
        setError("");
      } else {
        setError(
          err instanceof Error ? err.message : "Failed to load cart"
        );
      }
    },
    []
  );

  const loadCart = useCallback(async () => {
    const version = mutationVersionRef.current;

    try {
      const data = await getCart();
      applyFetchedCart(data.cart, version);
    } catch (err) {
      applyFetchError(err, version);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [applyFetchedCart, applyFetchError]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    await loadCart();
  }, [loadCart]);

  useEffect(() => {
    mountedRef.current = true;
    const version = mutationVersionRef.current;

    getCart()
      .then((data) => {
        applyFetchedCart(data.cart, version);
      })
      .catch((err) => {
        applyFetchError(err, version);
      })
      .finally(() => {
        if (mountedRef.current) {
          setLoading(false);
        }
      });

    return () => {
      mountedRef.current = false;
    };
  }, [applyFetchedCart, applyFetchError]);

  const applyCart = useCallback((nextCart: Cart) => {
    mutationVersionRef.current += 1;

    if (!mountedRef.current) return;

    setCart(nextCart);
    setAuthenticated(true);
    setError("");
  }, []);

  const addItem = useCallback(
    async (productId: string, quantity = 1) => {
      const data = await addToCart(productId, quantity);
      applyCart(data.cart);
    },
    [applyCart]
  );

  const updateItem = useCallback(
    async (productId: string, quantity: number) => {
      const data = await updateCartItem(productId, quantity);
      applyCart(data.cart);
    },
    [applyCart]
  );

  const removeItem = useCallback(
    async (productId: string) => {
      const data = await removeFromCart(productId);
      applyCart(data.cart);
    },
    [applyCart]
  );

  const clear = useCallback(async () => {
    const data = await clearCart();
    applyCart(data.cart);
  }, [applyCart]);

  const value = useMemo<CartContextValue>(() => {
    const items = cart?.items ?? [];

    return {
      items,
      itemCount: items.reduce(
        (total, item) => total + item.quantity,
        0
      ),
      subtotal: items.reduce(
        (total, item) =>
          total + (item.product?.price ?? 0) * item.quantity,
        0
      ),
      loading,
      authenticated,
      error,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
    };
  }, [
    cart,
    loading,
    authenticated,
    error,
    refresh,
    addItem,
    updateItem,
    removeItem,
    clear,
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}
