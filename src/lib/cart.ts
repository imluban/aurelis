export type CartItem = {
  /** Unique cart-line ID: product ID for simple products, product:variant for variants. */
  id: string;
  productId: string;
  variantId: string | null;
  variantName: string | null;
  slug: string;
  name: string;

  /** Effective selling price at the time the item was added. */
  price: number;

  /** Original price before the product discount, when applicable. */
  originalPrice?: number | null;

  /** Product discount percentage, when applicable. */
  discountPercent?: number;

  image: string;
  quantity: number;
};

export const CART_STORAGE_KEY = "aurelis-cart";
export const CART_EVENT = "aurelis:cart-updated";

export function readCart(): CartItem[] {
  try {
    const saved = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((item): CartItem[] => {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.id !== "string" ||
        typeof item.slug !== "string" ||
        typeof item.name !== "string" ||
        typeof item.price !== "number" ||
        typeof item.image !== "string" ||
        typeof item.quantity !== "number" ||
        !Number.isFinite(item.price) ||
        !Number.isFinite(item.quantity) ||
        item.quantity < 1
      ) {
        return [];
      }

      const legacy = item as Partial<CartItem>;

      const productId =
        typeof legacy.productId === "string" ? legacy.productId : item.id;

      const originalPrice =
        typeof legacy.originalPrice === "number" &&
        Number.isFinite(legacy.originalPrice)
          ? legacy.originalPrice
          : null;

      const discountPercent =
        typeof legacy.discountPercent === "number" &&
        Number.isFinite(legacy.discountPercent)
          ? Math.max(0, Math.min(100, legacy.discountPercent))
          : 0;

      return [
        {
          id: item.id,
          productId,
          variantId:
            typeof legacy.variantId === "string" ? legacy.variantId : null,
          variantName:
            typeof legacy.variantName === "string" ? legacy.variantName : null,
          slug: item.slug,
          name: item.name,
          price: item.price,
          originalPrice,
          discountPercent,
          image: item.image,
          quantity: Math.min(10, Math.floor(item.quantity)),
        },
      ];
    });
  } catch {
    return [];
  }
}

/**
 * Saves the cart and notifies other listeners.
 * sourceId identifies the component that initiated the update.
 */
export function writeCart(items: CartItem[], sourceId?: string) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));

    window.dispatchEvent(
      new CustomEvent(CART_EVENT, {
        detail: { sourceId },
      }),
    );
  } catch {
    // Keep the storefront usable if browser storage is unavailable.
  }
}

export function getCartCount(items: CartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

/** Subtotal using effective selling prices. */
export function getCartSubtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

/** Subtotal using original prices, falling back to selling price. */
export function getCartOriginalSubtotal(items: CartItem[]) {
  return items.reduce(
    (total, item) => total + (item.originalPrice ?? item.price) * item.quantity,
    0,
  );
}

/** Total savings from product discounts currently represented in the cart. */
export function getCartSavings(items: CartItem[]) {
  return items.reduce(
    (total, item) =>
      total +
      Math.max(0, (item.originalPrice ?? item.price) - item.price) *
        item.quantity,
    0,
  );
}
