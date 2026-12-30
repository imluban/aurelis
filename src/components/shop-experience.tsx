"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useCart } from "@/components/cart-provider";
import { formatPrice, type Product } from "@/lib/products";
import type { StorefrontCategory } from "@/lib/catalogue";
import {
  ArrowDownUp,
  ArrowRight,
  Check,
  ChevronDown,
  Search,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";

type SortOption =
  | "featured"
  | "newest"
  | "price-low"
  | "price-high"
  | "discount";

type ShopExperienceProps = {
  initialQuery?: string;
  categories: StorefrontCategory[];
  products: Product[];
  catalogueError: string | null;
};

type FlyingProduct = {
  left: number;
  top: number;
  width: number;
  height: number;
  x: number;
  y: number;
};

function getProductSearchText(product: Product): string {
  return [
    product.name,
    product.brand,
    product.sku,
    product.category,
    product.badge,
    product.shortDescription,
    product.description,
    ...(product.tags ?? []),
    ...(product.attributes ?? []).flatMap((attribute) => [
      attribute.name,
      attribute.value,
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  const { addItem } = useCart();

  const [added, setAdded] = useState(false);
  const [flyingProduct, setFlyingProduct] = useState<FlyingProduct | null>(
    null,
  );

  const imageContainerRef = useRef<HTMLDivElement>(null);

  const isSoldOut = product.availability === "SOLD OUT";
  const isBackorder =
    product.availability === "AVAILABLE ON BACKORDER" && !product.hasVariants;

  const hasSelectableVariant = !product.hasVariants || !!product.defaultVariant;

  const isAvailable = !isSoldOut && hasSelectableVariant;

  const discountPercent = product.discountPercent ?? 0;

  const savings =
    product.oldPrice !== null &&
    product.oldPrice !== undefined &&
    product.oldPrice > product.price
      ? product.oldPrice - product.price
      : 0;

  const isDiscounted = savings > 0 && discountPercent > 0;

  const badge = isDiscounted ? `${discountPercent}% OFF` : product.badge;

  function handleAddToBag() {
    if (!isAvailable) return;

    const variant = product.hasVariants ? product.defaultVariant : null;

    if (product.hasVariants && !variant) return;

    const imageElement = imageContainerRef.current;
    const cartButton = document.querySelector<HTMLElement>(
      "[data-cart-animation-target='true']",
    );

    if (imageElement && cartButton && product.image) {
      const imageRect = imageElement.getBoundingClientRect();
      const cartRect = cartButton.getBoundingClientRect();

      const imageCenterX = imageRect.left + imageRect.width / 2;
      const imageCenterY = imageRect.top + imageRect.height / 2;

      const cartCenterX = cartRect.left + cartRect.width / 2;
      const cartCenterY = cartRect.top + cartRect.height / 2;

      setFlyingProduct({
        left: imageRect.left,
        top: imageRect.top,
        width: imageRect.width,
        height: imageRect.height,
        x: cartCenterX - imageCenterX,
        y: cartCenterY - imageCenterY,
      });
    }

    addItem(
      variant
        ? {
            id: `${product.id}:${variant.id}`,
            productId: product.id,
            variantId: variant.id,
            variantName: variant.name,
            slug: product.slug,
            name: product.name,
            price: variant.price ?? product.price,
            originalPrice: variant.oldPrice,
            discountPercent: variant.discountPercent,
            image: variant.image || product.image,
          }
        : {
            id: product.id,
            productId: product.id,
            variantId: null,
            variantName: null,
            slug: product.slug,
            name: product.name,
            price: product.price,
            originalPrice: product.oldPrice,
            discountPercent: product.discountPercent ?? 0,
            image: product.image,
          },
      1,
    );

    setAdded(true);
  }

  return (
    <article className="group min-w-0">
      {/* PRODUCT IMAGE */}
      <Link
        href={`/products/${product.slug}`}
        className="block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed]"
      >
        <div
          ref={imageContainerRef}
          className="relative aspect-square overflow-hidden rounded-2xl bg-[#e8dece]"
        >
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image}
              alt={
                product.images?.find((image) => image.isPrimary)?.alt ||
                product.name
              }
              loading={index < 3 ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-serif text-3xl italic text-[#806b57]">
                AURELIS
              </span>
            </div>
          )}

          {badge && (
            <span className="absolute top-3 left-3 rounded-full bg-[#f1e8d8] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#470d20]">
              {badge}
            </span>
          )}
        </div>
      </Link>

      {/* PRODUCT REVIEWS */}
      <div
        className="mt-4 flex items-center gap-2"
        aria-label={`${(product.averageRating ?? 0).toFixed(1)} out of 5 stars, ${product.reviewCount ?? 0} reviews`}
      >
        <div className="flex items-center gap-[2px] text-[#b9a58a]">
          {Array.from({ length: 5 }).map((_, starIndex) => (
            <Star
              key={starIndex}
              size={10}
              strokeWidth={1.5}
              fill={
                starIndex < Math.round(product.averageRating ?? 0)
                  ? "currentColor"
                  : "none"
              }
            />
          ))}
        </div>

        <span className="font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
          ({product.reviewCount ?? 0}{" "}
          {(product.reviewCount ?? 0) === 1 ? "REVIEW" : "REVIEWS"})
        </span>
      </div>

      {/* PRODUCT INFORMATION */}
      <div className="pt-2">
        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-1 font-serif text-lg leading-tight text-[#470d20] transition-colors duration-300 group-hover:text-[#64152f] sm:text-xl">
            {product.name}
          </h3>
        </Link>

        {product.shortDescription && (
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#6b514b]">
            {product.shortDescription}
          </p>
        )}

        {/* PRICE */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-[#350817]">
            {formatPrice(product.price)}
          </span>

          {isDiscounted && product.oldPrice !== null && (
            <span className="text-xs text-[#8b8178] line-through">
              {formatPrice(product.oldPrice)}
            </span>
          )}

          {isDiscounted && (
            <span className="font-mono text-[8px] tracking-[0.08em] text-[#8b6d66]">
              SAVE {formatPrice(savings)}
            </span>
          )}
        </div>

        {/* ADD TO BAG / PRE-ORDER */}
        <button
          type="button"
          onClick={handleAddToBag}
          disabled={!isAvailable}
          className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-3 py-3 font-mono text-[8px] tracking-[0.12em] uppercase transition-all duration-300 sm:text-[9px] ${
            !isAvailable
              ? "cursor-not-allowed border border-[#8b6d66]/25 bg-[#e8dece] text-[#8b6d66]"
              : added
                ? "border border-[#64152f] bg-[#64152f] text-[#f1e8d8]"
                : "border border-[#470d20] bg-[#470d20] text-[#f1e8d8] hover:border-[#64152f] hover:bg-[#64152f]"
          }`}
        >
          {!isAvailable ? (
            <>
              <ShoppingBag size={14} />
              OUT OF STOCK
            </>
          ) : added ? (
            <>
              <Check size={14} className="text-[#e1cdb2]" />
              {isBackorder ? "PRE-ORDER ADDED" : "ADDED TO BAG"}
            </>
          ) : (
            <>
              <ShoppingBag size={14} />
              {isBackorder ? "PRE-ORDER" : "ADD TO BAG"}
            </>
          )}
        </button>
      </div>

      {/* FLY-TO-CART PRODUCT IMAGE */}
      {flyingProduct && product.image && (
        <motion.img
          key={`${product.id}-${flyingProduct.left}-${flyingProduct.top}`}
          src={product.image}
          alt=""
          aria-hidden="true"
          initial={{
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            rotate: 0,
            borderRadius: "16px",
          }}
          animate={{
            x: flyingProduct.x,
            y: flyingProduct.y,
            scale: 0.035,
            opacity: 0.1,
            rotate: 12,
            borderRadius: "50%",
          }}
          transition={{
            duration: 0.75,
            ease: [0.22, 1, 0.36, 1],
          }}
          onAnimationComplete={() => setFlyingProduct(null)}
          className="pointer-events-none fixed z-[100] object-cover shadow-2xl"
          style={{
            left: flyingProduct.left,
            top: flyingProduct.top,
            width: flyingProduct.width,
            height: flyingProduct.height,
          }}
        />
      )}
    </article>
  );
}

export default function ShopExperience({
  initialQuery = "",
  categories,
  products,
  catalogueError,
}: ShopExperienceProps) {
  const [activeCategory, setActiveCategory] = useState("All products");
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortOption>("featured");

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const result = products.filter((product) => {
      const matchesCategory =
        activeCategory === "All products" ||
        product.category === activeCategory;

      const matchesSearch =
        !normalizedQuery ||
        getProductSearchText(product).includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    });

    switch (sort) {
      case "newest":
        result.sort((a, b) => b.date - a.date);
        break;

      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;

      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;

      case "discount":
        result.sort(
          (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0),
        );
        break;

      default:
        result.sort((a, b) => {
          const aPriority =
            (a.isFeatured ? 4 : 0) +
            (a.isBestseller ? 2 : 0) +
            (a.isNewArrival ? 1 : 0);

          const bPriority =
            (b.isFeatured ? 4 : 0) +
            (b.isBestseller ? 2 : 0) +
            (b.isNewArrival ? 1 : 0);

          if (aPriority !== bPriority) {
            return bPriority - aPriority;
          }

          return b.date - a.date;
        });
        break;
    }

    return result;
  }, [activeCategory, query, sort, products]);

  function clearFilters() {
    setActiveCategory("All products");
    setQuery("");
    setSort("featured");
  }

  const categoryOptions = [
    "All products",
    ...categories.map((category) => category.name),
  ];

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      {/* SHOP INTRODUCTION */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pt-32 pb-16 text-[#f1e8d8] sm:px-8 sm:pt-36 sm:pb-20 lg:px-16 lg:pb-24">
        <div className="absolute -top-32 right-[-5%] h-[420px] w-[420px] rounded-full border border-[#d2bea5]/10" />
        <div className="absolute -top-20 right-[2%] h-[300px] w-[300px] rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto max-w-[1440px]">
          <div className="mb-8 flex items-center gap-3 font-mono text-[9px] tracking-[0.2em] text-[#d2bea5] uppercase">
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <span className="text-[#b9a58a]">/</span>
            <span className="text-[#f1e8d8]">Shop</span>
          </div>

          <p className="font-mono text-[10px] tracking-[0.22em] text-[#d2bea5]">
            THE AURELIS COLLECTION
          </p>

          <div className="mt-5 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <h1 className="max-w-[850px] font-serif text-6xl leading-[0.95] tracking-[-0.045em] sm:text-7xl lg:text-[100px]">
                Find your
                <span className="block italic text-[#d2bea5]">something.</span>
              </h1>
            </div>

            <p className="max-w-[360px] text-sm leading-7 text-[#e3d9cc]">
              Explore a considered collection of pieces for your style, your
              space, and everything in between.
            </p>
          </div>
        </div>
      </section>

      {/* PRODUCT CATALOGUE */}
      <section className="px-5 pt-0 pb-14 sm:px-8 sm:pt-1 sm:pb-16 lg:px-16 lg:pt-2 lg:pb-20">
        <div className="mx-auto max-w-[1440px]">
          {/* SEARCH, CATEGORY AND SORT */}
          <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={(event) => event.preventDefault()}
              className="flex min-h-[43px] w-full items-center gap-3 rounded-md border border-[#470d20]/20 bg-[#f1e8d8] px-3 shadow-sm transition-colors hover:border-[#470d20]/50 focus-within:border-[#470d20] focus-within:ring-1 focus-within:ring-[#470d20]/15 lg:max-w-[420px]"
            >
              <Search size={15} className="shrink-0 text-[#80645b]" />

              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, brand, SKU, tags..."
                aria-label="Search products"
                className="h-full min-h-[41px] min-w-0 flex-1 bg-transparent text-xs text-[#470d20] outline-none placeholder:text-[#80645b]"
              />

              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#80645b] transition-colors hover:bg-[#470d20]/10 hover:text-[#470d20]"
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {/* CATEGORY AND SORT — MATCHES COLLECTION PAGE */}
            <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-6">
              {/* CATEGORY DROPDOWN */}
              <label className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 font-mono text-[9px] tracking-[0.12em] text-[#80645b]">
                  CATEGORY
                </span>

                <div className="relative min-w-0">
                  <select
                    value={activeCategory}
                    onChange={(event) => setActiveCategory(event.target.value)}
                    aria-label="Filter by category"
                    className="w-full min-w-0 max-w-full cursor-pointer appearance-none rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-8 pl-2 text-[11px] text-[#470d20] shadow-sm outline-none transition-colors hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15 sm:w-auto sm:min-w-0 sm:max-w-[190px] sm:py-3 sm:pr-9 sm:pl-3 sm:text-xs"
                  >
                    {categoryOptions.map((category) => {
                      const count =
                        category === "All products"
                          ? products.length
                          : products.filter(
                              (product) => product.category === category,
                            ).length;

                      return (
                        <option key={category} value={category}>
                          {category} ({count})
                        </option>
                      );
                    })}
                  </select>

                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#8b6d66]">
                    <ChevronDown size={14} />
                  </span>
                </div>
              </label>

              {/* SORT DROPDOWN */}
              <label className="flex min-w-0 items-center gap-3">
                <ArrowDownUp
                  size={14}
                  className="hidden text-[#80645b] sm:block"
                />

                <span className="shrink-0 font-mono text-[9px] tracking-[0.12em] text-[#80645b]">
                  SORT BY
                </span>

                <div className="relative">
                  <select
                    value={sort}
                    onChange={(event) =>
                      setSort(event.target.value as SortOption)
                    }
                    aria-label="Sort products"
                    className="w-full min-w-0 cursor-pointer appearance-none rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-8 pl-2 text-[11px] text-[#470d20] shadow-sm outline-none transition-colors hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15 sm:w-auto sm:min-w-[145px] sm:py-3 sm:pr-9 sm:pl-3 sm:text-xs"
                  >
                    <option value="featured">Featured</option>
                    <option value="newest">Newest</option>
                    <option value="price-low">Price: Low to high</option>
                    <option value="price-high">Price: High to low</option>
                    <option value="discount">Biggest discount</option>
                  </select>

                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#8b6d66]">
                    <ChevronDown size={14} />
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* PRODUCT GRID */}
          <div className="mt-9">
            {/* ACTIVE FILTER SUMMARY */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#76645d]">
                Showing{" "}
                <span className="font-semibold text-[#470d20]">
                  {filteredProducts.length}
                </span>{" "}
                {filteredProducts.length === 1 ? "piece" : "pieces"}
                {activeCategory !== "All products" && (
                  <span> in {activeCategory}</span>
                )}
              </p>

              {(activeCategory !== "All products" ||
                query ||
                sort !== "featured") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 text-[10px] text-[#8b6d66] transition-colors hover:text-[#470d20]"
                >
                  Clear filters <X size={12} />
                </button>
              )}
            </div>

            {/* PRODUCT GRID */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12">
                {filteredProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[420px] flex-col items-center justify-center border border-dashed border-[#470d20]/20 px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#470d20]/15">
                  <Search size={21} className="text-[#8b6d66]" />
                </div>

                <p className="mt-6 font-mono text-[9px] tracking-[0.18em] text-[#8b6d66]">
                  {catalogueError
                    ? "COLLECTION UNAVAILABLE"
                    : products.length === 0
                      ? "A NEW COLLECTION IS TAKING SHAPE"
                      : "NOTHING FOUND"}
                </p>

                <h3 className="mt-3 font-serif text-3xl">
                  {catalogueError
                    ? "We’ll be back shortly."
                    : products.length === 0
                      ? "Something worth discovering."
                      : "A different discovery awaits."}
                </h3>

                <p className="mt-3 max-w-[340px] text-sm leading-6 text-[#76645d]">
                  {catalogueError
                    ? "Our collection is temporarily unavailable. Please try again shortly."
                    : products.length === 0
                      ? "Our collection is being prepared. Check back soon for thoughtfully selected finds from AURELIS."
                      : "We couldn’t find anything matching your search. Try another term or explore the full collection."}
                </p>

                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-7 inline-flex items-center gap-3 bg-[#470d20] px-6 py-4 text-[9px] tracking-[0.15em] text-[#f1e8d8] uppercase transition-colors hover:bg-[#64152f]"
                  >
                    Clear all filters <ArrowRight size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AURELIS PROMISE */}
      <section className="bg-[#470d20] px-5 py-16 text-center text-[#f1e8d8] sm:px-8 sm:py-20">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
          THE AURELIS PROMISE
        </p>

        <h2 className="mx-auto mt-5 max-w-[700px] font-serif text-4xl leading-tight tracking-[-0.035em] sm:text-5xl">
          Beyond ordinary.
          <span className="block italic text-[#d2bea5]">Within reach.</span>
        </h2>

        <p className="mx-auto mt-6 max-w-[550px] text-sm leading-7 text-[#e3d9cc]">
          Good things are worth taking your time to discover.
        </p>
      </section>
    </main>
  );
}
