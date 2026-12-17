import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/lib/products";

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
  stockQuantity: number;
  image: string | null;
  optionValues: Record<string, string>;
  sortOrder: number;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
};

type ProductRow = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string | null;
  description: string | null;
  price_paisa: number;
  compare_at_price_paisa: number | null;
  sale_price_paisa: number | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  stock_quantity: number;
  weight_grams: number | null;
  product_type: "physical" | "digital";
  image_url: string | null;
  is_featured: boolean;
  created_at: string;
};

type VariantRow = {
  id: string;
  product_id: string;
  variant_name: string;
  sku: string | null;
  price_paisa: number | null;
  stock_quantity: number;
  image_url: string | null;
  option_values: unknown;
  sort_order: number;
};

export type StorefrontCatalogue = {
  categories: StorefrontCategory[];
  products: Product[];
  variants: StorefrontVariant[];
  error: string | null;
};

function mapProduct(row: ProductRow, categoryName: string): Product {
  const now = Date.now();
  const saleIsActive =
    row.sale_price_paisa !== null &&
    (row.sale_starts_at === null ||
      new Date(row.sale_starts_at).getTime() <= now) &&
    (row.sale_ends_at === null || new Date(row.sale_ends_at).getTime() > now);

  const currentPrice = saleIsActive
    ? Number(row.sale_price_paisa)
    : Number(row.price_paisa);

  const oldPrice = saleIsActive
    ? Number(row.price_paisa)
    : row.compare_at_price_paisa === null
      ? null
      : Number(row.compare_at_price_paisa);

  return {
    id: row.id,
    name: row.name,
    category: categoryName,
    price: currentPrice / 100,
    oldPrice: oldPrice === null ? null : oldPrice / 100,
    badge: saleIsActive ? "SPECIAL PRICE" : row.is_featured ? "FEATURED" : null,
    availability: row.stock_quantity > 0 ? "Available" : "Sold out",
    image: row.image_url ?? "",
    slug: row.slug,
    date: new Date(row.created_at).getTime(),
    description:
      row.description ||
      row.short_description ||
      "Discover this considered AURELIS selection.",
    details: [],
  };
}

function mapVariant(row: VariantRow): StorefrontVariant {
  const rawOptions = row.option_values;

  const optionValues =
    rawOptions && typeof rawOptions === "object" && !Array.isArray(rawOptions)
      ? Object.fromEntries(
          Object.entries(rawOptions).map(([key, value]) => [
            key,
            String(value),
          ]),
        )
      : {};

  return {
    id: row.id,
    productId: row.product_id,
    name: row.variant_name,
    sku: row.sku,
    price: row.price_paisa === null ? null : Number(row.price_paisa) / 100,
    stockQuantity: row.stock_quantity,
    image: row.image_url,
    optionValues,
    sortOrder: row.sort_order,
  };
}

export async function getStorefrontCatalogue(): Promise<StorefrontCatalogue> {
  const supabase = await createClient();

  const [categoryResult, productResult, variantResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, description, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),

    supabase
      .from("products")
      .select(
        "id, category_id, name, slug, sku, short_description, description, price_paisa, compare_at_price_paisa, sale_price_paisa, sale_starts_at, sale_ends_at, stock_quantity, weight_grams, product_type, image_url, is_featured, created_at",
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false }),

    supabase
      .from("product_variants")
      .select(
        "id, product_id, variant_name, sku, price_paisa, stock_quantity, image_url, option_values, sort_order",
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  if (categoryResult.error) {
    console.error(
      "AURELIS category query failed:",
      categoryResult.error.message,
    );
    return {
      categories: [],
      products: [],
      variants: [],
      error: "We couldn't load the collection categories.",
    };
  }

  if (productResult.error) {
    console.error("AURELIS product query failed:", productResult.error.message);
    return {
      categories: [],
      products: [],
      variants: [],
      error: "We couldn't load the product collection.",
    };
  }

  if (variantResult.error) {
    console.error("AURELIS variant query failed:", variantResult.error.message);
    return {
      categories: [],
      products: [],
      variants: [],
      error: "We couldn't load product options.",
    };
  }

  const categoryRows = (categoryResult.data ?? []) as CategoryRow[];
  const productRows = (productResult.data ?? []) as ProductRow[];
  const variantRows = (variantResult.data ?? []) as VariantRow[];

  const categoryMap = new Map(
    categoryRows.map((category) => [category.id, category.name]),
  );

  const categories: StorefrontCategory[] = categoryRows.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    sortOrder: category.sort_order,
  }));

  const products = productRows.map((product) =>
    mapProduct(
      product,
      product.category_id
        ? (categoryMap.get(product.category_id) ?? "Uncategorised")
        : "Uncategorised",
    ),
  );

  const variants = variantRows
    .filter((variant) =>
      productRows.some((product) => product.id === variant.product_id),
    )
    .map(mapVariant);

  return {
    categories,
    products,
    variants,
    error: null,
  };
}

export async function getStorefrontProductBySlug(
  slug: string,
): Promise<Product | null> {
  const catalogue = await getStorefrontCatalogue();

  if (catalogue.error) {
    throw new Error(catalogue.error);
  }

  return catalogue.products.find((product) => product.slug === slug) ?? null;
}

export async function getRelatedStorefrontProducts(
  product: Product,
  limit = 3,
): Promise<Product[]> {
  const catalogue = await getStorefrontCatalogue();

  if (catalogue.error) {
    return [];
  }

  return catalogue.products
    .filter((item) => item.id !== product.id)
    .sort((a, b) => {
      const aSameCategory = a.category === product.category ? 1 : 0;
      const bSameCategory = b.category === product.category ? 1 : 0;
      return bSameCategory - aSameCategory;
    })
    .slice(0, limit);
}
