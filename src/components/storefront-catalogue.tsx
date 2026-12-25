"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { useCart } from "@/components/cart-provider";
import StorefrontHeader from "@/components/storefront-header";
import { formatPrice, type Product } from "@/lib/products";
import type { StorefrontCategory } from "@/lib/catalogue";
import {
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

type Props = {
  mode: "collections" | "category";
  categories: StorefrontCategory[];
  products: Product[];
  activeCategory?: StorefrontCategory;
  error?: string | null;
};

type SortOption =
  | "featured"
  | "newest"
  | "price-low"
  | "price-high"
  | "discount";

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
  const isBackorder = product.availability === "AVAILABLE ON BACKORDER";
  const isAvailable = !isSoldOut;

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
      {
        id: product.id,
        productId: product.id,
        variantId: null,
        variantName: null,
        slug: product.slug,
        name: product.name,
        price: product.price,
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

      {/* PRODUCT INFORMATION */}
      <div className="pt-4">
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

export default function StorefrontCatalogue({
  mode,
  categories,
  products,
  activeCategory,
  error,
}: Props) {
  const router = useRouter();

  const isCollections = mode === "collections";

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");

  // FILTERING AND SORTING
  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const result = products.filter((product) => {
      if (!normalizedQuery) return true;

      return getProductSearchText(product).includes(normalizedQuery);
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

      case "featured":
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
  }, [products, searchQuery, sort]);

  function handleCategoryChange(value: string) {
    if (value === "all") {
      router.push("/collections");
      return;
    }

    router.push(`/categories/${value}`);
  }

  function clearSearch() {
    setSearchQuery("");
  }

  const activeCategoryValue = activeCategory?.slug ?? "all";

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      <StorefrontHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pt-32 pb-16 text-[#f1e8d8] sm:px-8 sm:pt-36 sm:pb-20 lg:px-16 lg:pb-24">
        <div className="absolute -top-32 right-[-5%] h-[420px] w-[420px] rounded-full border border-[#d2bea5]/10" />
        <div className="absolute -top-20 right-[2%] h-[300px] w-[300px] rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto max-w-[1440px]">
          <div className="mb-10 flex items-center gap-3 font-mono text-[9px] tracking-[0.2em] text-[#e1cdb2] uppercase">
            <Link
              href="/"
              className="transition-colors hover:text-white focus-visible:text-white"
            >
              Home
            </Link>

            <span>/</span>

            {isCollections ? (
              <span className="text-[#f1e8d8]">Collections</span>
            ) : (
              <>
                <Link
                  href="/collections"
                  className="transition-colors hover:text-white focus-visible:text-white"
                >
                  Collections
                </Link>

                <span>/</span>

                <span className="text-[#f1e8d8]">{activeCategory?.name}</span>
              </>
            )}
          </div>

          <p className="font-mono text-[10px] tracking-[0.22em] text-[#e1cdb2]">
            {isCollections ? "THE WORLD OF AURELIS" : "EXPLORE THE CATEGORY"}
          </p>

          <div className="mt-5 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <h1 className="max-w-[900px] font-serif text-5xl leading-[0.98] tracking-[-0.045em] sm:text-7xl lg:text-[92px]">
              {isCollections ? (
                <>
                  The considered
                  <span className="block italic text-[#e1cdb2]">
                    collection.
                  </span>
                </>
              ) : (
                <>
                  {activeCategory?.name}
                  <span className="block italic text-[#e1cdb2]">
                    at AURELIS.
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-[360px] text-sm leading-7 text-[#f1e8d8]">
              {isCollections
                ? "A world of thoughtful finds, carefully grouped into collections that bring something special to everyday life."
                : activeCategory?.description ||
                  "Discover a considered selection, chosen with intention and made for everyday living."}
            </p>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/15 pt-6 font-mono text-[9px] tracking-[0.15em] text-[#e1cdb2]">
            <span>{String(categories.length).padStart(2, "0")} CATEGORIES</span>
            <span>{String(products.length).padStart(2, "0")} PRODUCTS</span>
            <span>CURATED BY AURELIS</span>
          </div>
        </div>
      </section>

      {/* COLLECTION DIRECTORY */}
      {isCollections && (
        <section className="px-5 py-16 sm:px-8 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[9px] tracking-[0.2em] text-[#6b514b]">
                  FIND YOUR SOMETHING
                </p>

                <h2 className="mt-3 font-serif text-4xl tracking-[-0.035em] sm:text-5xl">
                  Explore our world.
                </h2>
              </div>

              <p className="max-w-[330px] text-sm leading-6 text-[#594943]">
                Five different perspectives. One carefully considered
                collection.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category, index) => {
                const count = products.filter(
                  (product) => product.category === category.name,
                ).length;

                return (
                  <Link
                    key={category.id}
                    href={`/categories/${category.slug}`}
                    className="group flex min-h-[210px] flex-col justify-between rounded-2xl border border-[#470d20]/15 bg-[#f1e8d8] p-6 text-[#470d20] transition-all duration-300 hover:border-[#470d20] hover:bg-[#470d20] hover:text-[#f1e8d8] focus-visible:border-[#470d20] focus-visible:bg-[#470d20] focus-visible:text-[#f1e8d8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed] sm:p-8"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] tracking-[0.15em] text-[#6b514b] transition-colors duration-300 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]">
                        / {String(index + 1).padStart(2, "0")}
                      </span>

                      <ArrowUpRight
                        size={18}
                        className="text-[#6b514b] transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]"
                      />
                    </div>

                    <div>
                      <h3 className="max-w-[330px] font-serif text-3xl leading-tight text-[#470d20] transition-colors duration-300 group-hover:!text-[#f1e8d8] group-focus-visible:!text-[#f1e8d8]">
                        {category.name}
                      </h3>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="text-xs leading-5 text-[#594943] transition-colors duration-300 group-hover:text-[#f1e8d8] group-focus-visible:text-[#f1e8d8]">
                          {category.description || "Discover the collection."}
                        </p>

                        <span className="shrink-0 font-mono text-[8px] tracking-[0.1em] text-[#6b514b] transition-colors duration-300 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]">
                          {count} ITEMS
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* PRODUCTS */}
      <section className="px-5 pt-8 pb-20 sm:px-8 sm:pt-10 sm:pb-20 lg:px-16 lg:pt-12 lg:pb-24">
        <div className="mx-auto max-w-[1440px]">
          {/* CATALOGUE CONTROLS */}
          <div className="mb-8 flex flex-col gap-4 border-b border-[#470d20]/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
            {/* SEARCH */}
            <div className="relative w-full lg:max-w-[360px]">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#80645b]"
              />

              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search this collection..."
                aria-label="Search products"
                className="w-full rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-11 pl-11 text-xs text-[#470d20] outline-none transition-colors placeholder:text-[#80645b] hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15"
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#80645b] transition-colors hover:bg-[#470d20]/10 hover:text-[#470d20]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              {/* CATEGORY DROPDOWN */}
              <label className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 font-mono text-[9px] tracking-[0.12em] text-[#80645b]">
                  CATEGORY
                </span>

                <div className="relative min-w-0">
                  <select
                    value={activeCategoryValue}
                    onChange={(event) =>
                      handleCategoryChange(event.target.value)
                    }
                    aria-label="Browse category"
                    className="min-w-0 max-w-[190px] cursor-pointer appearance-none rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-9 pl-3 text-xs text-[#470d20] shadow-sm outline-none transition-colors hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15"
                  >
                    <option value="all">All categories</option>

                    {categories.map((category) => (
                      <option key={category.id} value={category.slug}>
                        {category.name}
                      </option>
                    ))}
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
                    className="min-w-[145px] cursor-pointer appearance-none rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-9 pl-3 text-xs text-[#470d20] shadow-sm outline-none transition-colors hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15"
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

          {/* ACTIVE SEARCH */}
          {searchQuery.trim() && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#6b514b]">
                Showing results for{" "}
                <span className="font-semibold text-[#470d20]">
                  &ldquo;{searchQuery.trim()}&rdquo;
                </span>
              </p>

              <button
                type="button"
                onClick={clearSearch}
                className="font-mono text-[9px] tracking-[0.12em] text-[#64152f] underline underline-offset-4 transition-colors hover:text-[#350817]"
              >
                CLEAR SEARCH
              </button>
            </div>
          )}

          {/* PRODUCT GRID */}
          {error ? (
            <div className="border border-[#470d20]/15 bg-white/50 p-8 text-center">
              <p className="font-serif text-2xl text-[#470d20]">
                We couldn&apos;t load the catalogue.
              </p>

              <p className="mt-2 text-sm text-[#594943]">
                Please try again in a little while.
              </p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12">
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <div className="border border-[#470d20]/15 bg-white/50 px-6 py-20 text-center">
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#6b514b]">
                NOTHING HERE JUST YET
              </p>

              <h3 className="mt-4 font-serif text-3xl text-[#470d20]">
                Something is on its way.
              </h3>

              <p className="mt-3 text-sm text-[#594943]">
                {searchQuery.trim()
                  ? "Try another search or clear your search to see all products."
                  : "Check back soon for new additions to this collection."}
              </p>

              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#470d20] px-6 py-3 font-mono text-[9px] tracking-[0.12em] text-[#f1e8d8] transition-colors hover:bg-[#64152f]"
                >
                  CLEAR SEARCH
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {isCollections && (
            <div className="mt-14 text-center">
              <Link
                href="/shop"
                className="group inline-flex items-center gap-5 rounded-full bg-[#470d20] px-8 py-4 font-mono text-[9px] tracking-[0.15em] !text-[#f1e8d8] transition-colors duration-300 hover:bg-[#64152f] hover:!text-white focus-visible:bg-[#64152f] focus-visible:!text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed]"
              >
                EXPLORE THE ENTIRE SHOP
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CLOSING STRIP */}
      <section className="bg-[#470d20] px-5 py-16 text-center text-[#f1e8d8] sm:px-8">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#e1cdb2]">
          BEYOND ORDINARY, WITHIN REACH.
        </p>

        <p className="mx-auto mt-4 max-w-[600px] font-serif text-3xl leading-tight sm:text-4xl">
          Good things are worth taking your time to discover.
        </p>
      </section>
    </main>
  );
}
