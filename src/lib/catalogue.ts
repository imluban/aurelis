import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import {
  calculateDiscountPercent,
  fromPaisa,
  getEffectivePricePaisa,
  type Product,
  type ProductAttribute,
  type ProductImage,
} from "@/lib/products";

export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
};

export type StorefrontVariant = {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  price: number | null;
  oldPrice: number | null;
  discountPercent: number;
  stockQuantity: number;
  image: string | null;
  optionValues: Record<string, string>;
  sortOrder: number;
};

export type StorefrontCatalogue = {
  categories: StorefrontCategory[];
  products: Product[];
  variants: StorefrontVariant[];
  error: string | null;
};

type DatabaseRow = Record<string, unknown>;

type ProductRow = DatabaseRow & {
  id: string;
  name: string;
  slug: string;
  price_paisa: number;
};

type CategoryRow = DatabaseRow & {
  id: string;
  name: string;
  slug: string;
};

type VariantRow = DatabaseRow & {
  id: string;
  product_id: string;
  variant_name: string;
  stock_quantity: number;
  sort_order: number;
};

type ReviewRow = {
  product_id: string | null;
  rating: number;
};

type ProductReviewStats = {
  reviewCount: number;
  averageRating: number;
};

function numberValue(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function nullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function isPublished(row: ProductRow, now: number): boolean {
  if (row.is_published !== true) return false;

  const publishAt = nullableString(row.publish_at);

  if (!publishAt) return true;

  const timestamp = new Date(publishAt).getTime();

  return Number.isFinite(timestamp) && timestamp <= now;
}

function mapCategory(row: CategoryRow): StorefrontCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: stringValue(row.description),
    sortOrder: numberValue(row.sort_order),
  };
}

function mapImage(row: DatabaseRow): ProductImage {
  return {
    id: stringValue(row.id),
    url: stringValue(row.image_url),
    alt: stringValue(row.alt_text),
    isPrimary: booleanValue(row.is_primary),
    sortOrder: numberValue(row.sort_order),
  };
}

function mapAttribute(row: DatabaseRow): ProductAttribute {
  return {
    id: stringValue(row.id),
    name: stringValue(
      row.name,
      stringValue(row.attribute_name, stringValue(row.key)),
    ),
    value: stringValue(
      row.value,
      stringValue(row.attribute_value, stringValue(row.attribute_value_text)),
    ),
    sortOrder: numberValue(row.sort_order),
  };
}

function mapVariant(row: VariantRow): StorefrontVariant {
  const sellingPricePaisa = nullableNumber(row.price_paisa);
  const originalPricePaisa = nullableNumber(row.compare_at_price_paisa);

  const hasOriginalPrice =
    originalPricePaisa !== null &&
    sellingPricePaisa !== null &&
    originalPricePaisa > sellingPricePaisa;

  const optionValues =
    row.option_values &&
    typeof row.option_values === "object" &&
    !Array.isArray(row.option_values)
      ? (row.option_values as Record<string, string>)
      : {};

  return {
    id: row.id,
    productId: row.product_id,
    name: row.variant_name,
    sku: nullableString(row.sku),

    price: sellingPricePaisa === null ? null : fromPaisa(sellingPricePaisa),

    oldPrice: hasOriginalPrice ? fromPaisa(originalPricePaisa) : null,

    discountPercent: hasOriginalPrice
      ? calculateDiscountPercent(originalPricePaisa, sellingPricePaisa)
      : 0,

    stockQuantity: numberValue(row.stock_quantity),
    image: nullableString(row.image_url),
    optionValues,
    sortOrder: numberValue(row.sort_order),
  };
}

function mapProduct(
  row: ProductRow,
  categoryName: string,
  images: ProductImage[],
  attributes: ProductAttribute[],
  productVariants: StorefrontVariant[],
  reviewStats: ProductReviewStats,
  now: number,
): Product {
  const basePricePaisa = numberValue(row.price_paisa);
  const compareAtPricePaisa = nullableNumber(row.compare_at_price_paisa);

  const originalPricePaisa =
    compareAtPricePaisa !== null && compareAtPricePaisa > basePricePaisa
      ? compareAtPricePaisa
      : basePricePaisa;

  const scheduledSalePricePaisa = nullableNumber(row.sale_price_paisa);

  const effectivePricePaisa = getEffectivePricePaisa({
    regularPricePaisa: basePricePaisa,
    scheduledSalePricePaisa,
    saleStartsAt: nullableString(row.sale_starts_at),
    saleEndsAt: nullableString(row.sale_ends_at),
    now,
  });

  const discountPercent = calculateDiscountPercent(
    originalPricePaisa,
    effectivePricePaisa,
  );

  const sortedImages = [...images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) {
      return a.isPrimary ? -1 : 1;
    }

    return a.sortOrder - b.sortOrder;
  });

  const primaryImage =
    sortedImages.find((image) => image.isPrimary) ?? sortedImages[0];

  const fallbackImage = stringValue(row.image_url);

  const stockQuantity = numberValue(row.stock_quantity);
  const allowBackorder = booleanValue(row.allow_backorder);

  const hasVariants = productVariants.length > 0;

  // A product with variants is in stock if at least one active variant
  // has available stock. Backorder-only products are kept separate.
  const hasAvailableVariant = productVariants.some(
    (variant) => variant.stockQuantity > 0,
  );

  const isInStock = hasVariants ? hasAvailableVariant : stockQuantity > 0;

  const isAvailable = isInStock || allowBackorder;

  const isFeatured = booleanValue(row.is_featured);
  const isNewArrival = booleanValue(row.is_new_arrival);
  const isBestseller = booleanValue(row.is_bestseller);

  let badge: string | null = null;

  if (discountPercent > 0) {
    badge = `${discountPercent}% OFF`;
  } else if (isFeatured) {
    badge = "FEATURED";
  } else if (isNewArrival) {
    badge = "NEW ARRIVAL";
  } else if (isBestseller) {
    badge = "BESTSELLER";
  }

  const sortedAttributes = [...attributes].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  const details = sortedAttributes
    .filter((attribute) => attribute.name && attribute.value)
    .map((attribute) => `${attribute.name}: ${attribute.value}`);

  const createdAt = new Date(stringValue(row.created_at)).getTime();

  return {
    id: row.id,
    name: row.name,
    category: categoryName,

    price: fromPaisa(effectivePricePaisa),

    oldPrice: discountPercent > 0 ? fromPaisa(originalPricePaisa) : null,

    discountPercent,
    badge,

    availability: !isAvailable
      ? "SOLD OUT"
      : isInStock
        ? "IN STOCK"
        : "AVAILABLE ON BACKORDER",

    image: primaryImage?.url || fallbackImage,
    slug: row.slug,
    date: Number.isFinite(createdAt) ? createdAt : 0,
    description: stringValue(row.description),
    details,

    // Approved customer review information.
    reviewCount: reviewStats.reviewCount,
    averageRating: reviewStats.averageRating,

    brand: nullableString(row.brand),
    sku: nullableString(row.sku),
    shortDescription: nullableString(row.short_description),

    images: sortedImages,
    attributes: sortedAttributes,

    tags: Array.isArray(row.tags)
      ? row.tags.filter((tag): tag is string => typeof tag === "string")
      : [],

    // Expose active variant availability to storefront product cards.
    hasVariants,

    isFeatured,
    isNewArrival,
    isBestseller,

    allowBackorder,
    stockQuantity,
    lowStockThreshold: numberValue(row.low_stock_threshold),

    productType: row.product_type === "digital" ? "digital" : "physical",

    weightGrams: nullableNumber(row.weight_grams),

    dimensions: {
      length: nullableNumber(row.dimension_length_cm),
      width: nullableNumber(row.dimension_width_cm),
      height: nullableNumber(row.dimension_height_cm),
    },

    shippingClass: nullableString(row.shipping_class),
    isFragile: booleanValue(row.is_fragile),

    seoTitle: nullableString(row.seo_title),
    seoDescription: nullableString(row.seo_description),
  };
}

export async function getStorefrontCatalogue(): Promise<StorefrontCatalogue> {
  try {
    await connection();

    const supabase = await createClient();
    const now = Date.now();

    const [
      categoriesResult,
      productsResult,
      imagesResult,
      attributesResult,
      variantsResult,
      reviewsResult,
    ] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),

      supabase
        .from("products")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false }),

      supabase
        .from("product_images")
        .select("*")
        .order("sort_order", { ascending: true }),

      supabase
        .from("product_attributes")
        .select("*")
        .order("sort_order", { ascending: true }),

      supabase
        .from("product_variants")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),

      // Only approved reviews are included in public ratings.
      supabase
        .from("product_reviews")
        .select("product_id, rating")
        .eq("status", "approved")
        .not("product_id", "is", null),
    ]);

    const queryError =
      categoriesResult.error ??
      productsResult.error ??
      imagesResult.error ??
      attributesResult.error ??
      variantsResult.error;

    if (queryError) {
      console.error("Storefront catalogue query error:", queryError);

      return {
        categories: [],
        products: [],
        variants: [],
        error: "Unable to load the product catalogue.",
      };
    }

    // Review data is optional. A review-query failure should not
    // prevent the product catalogue from loading.
    if (reviewsResult.error) {
      console.error("Product review query error:", reviewsResult.error);
    }

    const categories = ((categoriesResult.data ?? []) as CategoryRow[]).map(
      mapCategory,
    );

    const categoryNames = new Map(
      categories.map((category) => [category.id, category.name]),
    );

    // Group product images.
    const imagesByProduct = new Map<string, ProductImage[]>();

    for (const row of (imagesResult.data ?? []) as DatabaseRow[]) {
      const productId = stringValue(row.product_id);

      if (!productId) continue;

      const image = mapImage(row);

      if (!image.url) continue;

      const current = imagesByProduct.get(productId) ?? [];

      current.push(image);
      imagesByProduct.set(productId, current);
    }

    // Group product attributes.
    const attributesByProduct = new Map<string, ProductAttribute[]>();

    for (const row of (attributesResult.data ?? []) as DatabaseRow[]) {
      const productId = stringValue(row.product_id);

      if (!productId) continue;

      const attribute = mapAttribute(row);

      if (!attribute.name || !attribute.value) continue;

      const current = attributesByProduct.get(productId) ?? [];

      current.push(attribute);
      attributesByProduct.set(productId, current);
    }

    // Group active product variants.
    const variantsByProduct = new Map<string, StorefrontVariant[]>();

    const allVariants = ((variantsResult.data ?? []) as VariantRow[]).map(
      mapVariant,
    );

    for (const variant of allVariants) {
      const current = variantsByProduct.get(variant.productId) ?? [];

      current.push(variant);
      variantsByProduct.set(variant.productId, current);
    }

    // Calculate approved review counts and average ratings.
    const reviewTotals = new Map<
      string,
      { count: number; totalRating: number }
    >();

    for (const review of (reviewsResult.data ?? []) as ReviewRow[]) {
      if (!review.product_id) continue;

      const rating = numberValue(review.rating);

      if (rating < 1 || rating > 5) continue;

      const current = reviewTotals.get(review.product_id) ?? {
        count: 0,
        totalRating: 0,
      };

      current.count += 1;
      current.totalRating += rating;

      reviewTotals.set(review.product_id, current);
    }

    const reviewStatsByProduct = new Map<string, ProductReviewStats>();

    for (const [productId, totals] of reviewTotals) {
      reviewStatsByProduct.set(productId, {
        reviewCount: totals.count,
        averageRating:
          Math.round((totals.totalRating / totals.count) * 10) / 10,
      });
    }

    // Build the final storefront product catalogue.
    const products = ((productsResult.data ?? []) as ProductRow[])
      .filter((row) => isPublished(row, now))
      .map((row) => {
        return mapProduct(
          row,
          categoryNames.get(stringValue(row.category_id)) ?? "Uncategorised",
          imagesByProduct.get(row.id) ?? [],
          attributesByProduct.get(row.id) ?? [],
          variantsByProduct.get(row.id) ?? [],
          reviewStatsByProduct.get(row.id) ?? {
            reviewCount: 0,
            averageRating: 0,
          },
          now,
        );
      });

    return {
      categories,
      products,
      variants: allVariants,
      error: null,
    };
  } catch (error) {
    console.error("Storefront catalogue error:", error);

    return {
      categories: [],
      products: [],
      variants: [],
      error: "Unable to load the product catalogue.",
    };
  }
}

export async function getStorefrontProductBySlug(slug: string) {
  const catalogue = await getStorefrontCatalogue();

  if (catalogue.error) {
    return {
      product: null,
      variants: [],
      relatedProducts: [],
      error: catalogue.error,
    };
  }

  const product = catalogue.products.find((item) => item.slug === slug) ?? null;

  if (!product) {
    return {
      product: null,
      variants: [],
      relatedProducts: [],
      error: null,
    };
  }

  const variants = catalogue.variants
    .filter((variant) => variant.productId === product.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Build recommendations from every published product that has
  // actual stock. Prefer the same category, then include other categories.
  const inStockProducts = catalogue.products.filter((item) => {
    if (item.id === product.id) return false;

    // Use the mapped availability, which accounts for active variants
    // and product-level stock.
    return item.availability === "IN STOCK";
  });

  const relatedProducts = inStockProducts
    .sort((a, b) => {
      const aSameCategory = a.category === product.category ? 1 : 0;
      const bSameCategory = b.category === product.category ? 1 : 0;

      return bSameCategory - aSameCategory || b.date - a.date;
    })
    .slice(0, 12);

  return {
    product,
    variants,
    relatedProducts,
    error: null,
  };
}
