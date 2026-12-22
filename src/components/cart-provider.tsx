"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { CART_EVENT, readCart, writeCart, type CartItem } from "@/lib/cart";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  savings: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Identifies updates initiated by this provider.
  const providerId = useId();

  useEffect(() => {
    // Defer initial loading to avoid synchronous state updates in the effect.
    const initializationTimer = window.setTimeout(() => {
      setItems(readCart());
      setIsReady(true);
    }, 0);

    const syncCart = (event: Event) => {
      // Ignore this provider's own write event.
      if (
        event instanceof CustomEvent &&
        event.detail?.sourceId === providerId
      ) {
        return;
      }

      setItems(readCart());
    };

    const syncStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "aurelis-cart") {
        setItems(readCart());
      }
    };

    window.addEventListener(CART_EVENT, syncCart);
    window.addEventListener("storage", syncStorage);

    return () => {
      window.clearTimeout(initializationTimer);
      window.removeEventListener(CART_EVENT, syncCart);
      window.removeEventListener("storage", syncStorage);
    };
  }, [providerId]);

  useEffect(() => {
    if (!isReady) return;

    writeCart(items, providerId);
  }, [items, isReady, providerId]);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const safeQuantity = Math.max(1, Math.min(10, Math.floor(quantity)));

      setItems((currentItems) => {
        const existing = currentItems.find(
          (existingItem) => existingItem.id === item.id,
        );

        if (existing) {
          return currentItems.map((existingItem) =>
            existingItem.id === item.id
              ? {
                  ...existingItem,
                  price: item.price,
                  originalPrice: item.originalPrice ?? null,
                  discountPercent: item.discountPercent ?? 0,
                  name: item.name,
                  variantName: item.variantName,
                  image: item.image,
                  quantity: Math.min(10, existingItem.quantity + safeQuantity),
                }
              : existingItem,
          );
        }

        return [
          ...currentItems,
          {
            ...item,
            originalPrice: item.originalPrice ?? null,
            discountPercent: item.discountPercent ?? 0,
            quantity: safeQuantity,
          },
        ];
      });
    },
    [],
  );

  const removeItem = useCallback((id: string) => {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    const safeQuantity = Math.floor(quantity);

    if (safeQuantity <= 0) {
      setItems((currentItems) => currentItems.filter((item) => item.id !== id));
      return;
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.min(10, safeQuantity) }
          : item,
      ),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((total, item) => total + item.price * item.quantity, 0),
    [items],
  );

  const originalSubtotal = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + (item.originalPrice ?? item.price) * item.quantity,
        0,
      ),
    [items],
  );

  const savings = Math.max(0, originalSubtotal - subtotal);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      originalSubtotal,
      savings,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      originalSubtotal,
      savings,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}
