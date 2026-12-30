export type ProductVariant = {
  id: string;
  name: string;
  price: number | null;
  oldPrice: number | null;
  discountPercent: number;
  stockQuantity: number;
  image: string | null;
};

export type Product = {
  id: string;
  name: string;
  category: string;

  // Effective customer-facing selling price, in BDT.
  price: number;

  // Original/reference price, in BDT.
  oldPrice: number | null;

  // Actual percentage saved against the original price.
  discountPercent?: number;

  badge: string | null;
  availability: string;
  image: string;
  slug: string;
  date: number;
  description: string;
  details: string[];

  // Customer review information.
  reviewCount?: number;
  averageRating?: number;

  // Extended catalogue information.
  brand?: string | null;
  sku?: string | null;
  shortDescription?: string | null;
  images?: ProductImage[];
  attributes?: ProductAttribute[];
  tags?: string[];

  isFeatured?: boolean;
  isNewArrival?: boolean;
  isBestseller?: boolean;

  allowBackorder?: boolean;
  stockQuantity?: number;
  lowStockThreshold?: number;

  // Variant information used by storefront product cards.
  hasVariants?: boolean;
  defaultVariant?: ProductVariant | null;

  productType?: "physical" | "digital";
  weightGrams?: number | null;

  dimensions?: {
    length: number | null;
    width: number | null;
    height: number | null;
  };

  shippingClass?: string | null;
  isFragile?: boolean;

  seoTitle?: string | null;
  seoDescription?: string | null;
};

export type ProductImage = {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
};

export type ProductAttribute = {
  id: string;
  name: string;
  value: string;
  sortOrder: number;
};

/**
 * Convert BDT into integer paisa.
 * All database pricing calculations should use paisa.
 */
export function toPaisa(amount: number): number {
  if (!Number.isFinite(amount)) return 0;

  return Math.round(amount * 100);
}

/**
 * Convert integer paisa into BDT.
 */
export function fromPaisa(paisa: number): number {
  if (!Number.isFinite(paisa)) return 0;

  return paisa / 100;
}

/**
 * Calculate a discounted price from an original price.
 *
 * Example:
 * Original: 200000 paisa
 * Discount: 10%
 * Result: 180000 paisa
 */
export function calculateDiscountedPricePaisa(
  originalPricePaisa: number,
  discountPercent: number,
): number {
  if (
    !Number.isFinite(originalPricePaisa) ||
    !Number.isFinite(discountPercent) ||
    originalPricePaisa <= 0 ||
    discountPercent <= 0 ||
    discountPercent > 100
  ) {
    return Math.max(0, Math.round(originalPricePaisa || 0));
  }

  return Math.round(originalPricePaisa * (1 - discountPercent / 100));
}

/**
 * Calculate the actual discount percentage using two prices.
 * This is preferable to trusting a stored percentage.
 */
export function calculateDiscountPercent(
  originalPricePaisa: number,
  sellingPricePaisa: number,
): number {
  if (
    !Number.isFinite(originalPricePaisa) ||
    !Number.isFinite(sellingPricePaisa) ||
    originalPricePaisa <= 0 ||
    sellingPricePaisa < 0 ||
    sellingPricePaisa >= originalPricePaisa
  ) {
    return 0;
  }

  return Math.round(
    ((originalPricePaisa - sellingPricePaisa) / originalPricePaisa) * 100,
  );
}

/**
 * Calculate the effective selling price.
 * Scheduled sale prices override regular discounted prices.
 */
export function getEffectivePricePaisa({
  regularPricePaisa,
  scheduledSalePricePaisa,
  saleStartsAt,
  saleEndsAt,
  now = Date.now(),
}: {
  regularPricePaisa: number;
  scheduledSalePricePaisa?: number | null;
  saleStartsAt?: string | null;
  saleEndsAt?: string | null;
  now?: number;
}): number {
  const hasScheduledPrice =
    scheduledSalePricePaisa !== null &&
    scheduledSalePricePaisa !== undefined &&
    Number.isFinite(scheduledSalePricePaisa) &&
    scheduledSalePricePaisa > 0;

  if (!hasScheduledPrice) {
    return Math.max(0, Math.round(regularPricePaisa));
  }

  const start = saleStartsAt ? new Date(saleStartsAt).getTime() : null;
  const end = saleEndsAt ? new Date(saleEndsAt).getTime() : null;

  const started = start === null || now >= start;
  const notEnded = end === null || now <= end;

  return started && notEnded
    ? Math.round(scheduledSalePricePaisa)
    : Math.max(0, Math.round(regularPricePaisa));
}

/**
 * Format BDT prices consistently throughout the storefront.
 */
export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Format a database paisa value directly.
 */
export function formatPaisa(paisa: number): string {
  return formatPrice(fromPaisa(paisa));
}
