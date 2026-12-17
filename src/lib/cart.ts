
export type CartItem = {
  /** Unique cart-line ID: product ID for simple products, product:variant for variants. */
  id: string;
  productId: string;
  variantId: string | null;
  variantName: string | null;
  slug: string;
  name: string;
  price: number;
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

      // Migrate older cart entries that only stored the product ID.
      const legacy = item as Partial<CartItem>;
      const productId =
        typeof legacy.productId === "string" ? legacy.productId : item.id;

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
          image: item.image,
          quantity: Math.min(10, Math.floor(item.quantity)),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Keep the storefront usable if browser storage is unavailable.
  }
}

export function getCartCount(items: CartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}
