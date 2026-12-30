"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Check,
  ChevronDown,
  Search,
  ShoppingBag,
  Star,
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
  const hasVariants = product.hasVariants === true;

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
    if (!isAvailable || hasVariants) return;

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

        {/* VARIANT OPTIONS / ADD TO BAG / PRE-ORDER */}
        {hasVariants && isAvailable ? (
          <Link
            href={`/products/${product.slug}`}
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#470d20] bg-[#470d20] px-3 py-3 font-mono text-[8px] tracking-[0.12em] text-[#f1e8d8] uppercase transition-all duration-300 hover:border-[#64152f] hover:bg-[#64152f] sm:text-[9px]"
          >
            <ShoppingBag size={14} />
            VIEW OPTIONS
          </Link>
        ) : (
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
        )}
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

  const [isCollectionSliderPaused, setIsCollectionSliderPaused] =
    useState(false);

  const collectionSliderRef = useRef<HTMLDivElement>(null);

  // AUTOMATIC INFINITE CATEGORY SLIDER
  useEffect(() => {
    const slider = collectionSliderRef.current;

    if (!isCollections || categories.length < 2 || !slider) {
      return;
    }

    let animationFrame = 0;
    let previousTime = 0;

    const animate = (time: number) => {
      if (!slider.isConnected) return;

      if (previousTime === 0) previousTime = time;

      const elapsed = Math.min(time - previousTime, 40);
      previousTime = time;

      if (!isCollectionSliderPaused) {
        const firstGroup = slider.firstElementChild as HTMLElement | null;

        if (firstGroup) {
          const gap =
            Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;

          // The first group plus the gap before the second group.
          const loopWidth = firstGroup.getBoundingClientRect().width + gap;

          if (loopWidth > 0) {
            // Move left at approximately 34 pixels per second.
            slider.scrollLeft += elapsed * 0.065;

            // Three copies ensure the browser has enough scrollable
            // distance to reach this reset point.
            if (slider.scrollLeft >= loopWidth) {
              slider.scrollLeft -= loopWidth;
            }
          }
        }
      }

      animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
    };
  }, [isCollections, categories.length, isCollectionSliderPaused]);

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
        <section className="overflow-hidden pt-8 pb-1 sm:pt-10 sm:pb-2">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-16">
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
          </div>

          {/* AUTOMATIC, INFINITE CATEGORY SLIDER */}
          <div
            className="group/slider relative"
            onTouchStart={() => setIsCollectionSliderPaused(true)}
            onTouchEnd={() => setIsCollectionSliderPaused(false)}
            onTouchCancel={() => setIsCollectionSliderPaused(false)}
            onFocusCapture={() => setIsCollectionSliderPaused(true)}
            onBlurCapture={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                setIsCollectionSliderPaused(false);
              }
            }}
          >
            {/* LEFT ARROW — DESKTOP */}
            <button
              type="button"
              aria-label="Previous collections"
              onClick={() => {
                const slider = collectionSliderRef.current;
                if (!slider) return;

                const card = slider.querySelector<HTMLElement>(
                  "[data-collection-card]",
                );

                const distance =
                  (card?.getBoundingClientRect().width ?? slider.clientWidth) +
                  24;

                const firstGroup =
                  slider.firstElementChild as HTMLElement | null;
                const gap =
                  Number.parseFloat(
                    window.getComputedStyle(slider).columnGap,
                  ) || 0;

                const loopWidth = firstGroup
                  ? firstGroup.getBoundingClientRect().width + gap
                  : 0;

                if (slider.scrollLeft <= 1 && loopWidth > 0) {
                  slider.scrollLeft = loopWidth;
                }

                setIsCollectionSliderPaused(true);

                slider.scrollBy({
                  left: -distance,
                  behavior: "smooth",
                });

                window.setTimeout(() => {
                  setIsCollectionSliderPaused(false);
                }, 650);
              }}
              className="absolute top-1/2 left-5 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#f1e8d8]/40 bg-[#350817]/80 text-[#f8f4ed] opacity-0 shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[#f1e8d8] hover:text-[#470d20] group-hover/slider:opacity-100 focus-visible:opacity-100 md:flex lg:left-8"
            >
              <ArrowRight size={19} className="rotate-180" />
            </button>

            {/* RIGHT ARROW — DESKTOP */}
            <button
              type="button"
              aria-label="Next collections"
              onClick={() => {
                const slider = collectionSliderRef.current;
                if (!slider) return;

                const card = slider.querySelector<HTMLElement>(
                  "[data-collection-card]",
                );

                const distance =
                  (card?.getBoundingClientRect().width ?? slider.clientWidth) +
                  24;

                const firstGroup =
                  slider.firstElementChild as HTMLElement | null;
                const gap =
                  Number.parseFloat(
                    window.getComputedStyle(slider).columnGap,
                  ) || 0;

                const loopWidth = firstGroup
                  ? firstGroup.getBoundingClientRect().width + gap
                  : 0;

                if (loopWidth > 0 && slider.scrollLeft >= loopWidth - 2) {
                  slider.scrollLeft -= loopWidth;
                }

                setIsCollectionSliderPaused(true);

                slider.scrollBy({
                  left: distance,
                  behavior: "smooth",
                });

                window.setTimeout(() => {
                  setIsCollectionSliderPaused(false);
                }, 650);
              }}
              className="absolute top-1/2 right-5 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#f1e8d8]/40 bg-[#350817]/80 text-[#f8f4ed] opacity-0 shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[#f1e8d8] hover:text-[#470d20] group-hover/slider:opacity-100 focus-visible:opacity-100 md:flex lg:right-8"
            >
              <ArrowRight size={19} />
            </button>

            {/* SCROLLABLE CATEGORY CARDS */}
            <div
              ref={collectionSliderRef}
              className="flex gap-5 overflow-x-auto overscroll-x-contain px-5 pb-4 sm:gap-6 sm:px-8 lg:px-16 [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: "none",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {/* THREE IDENTICAL GROUPS FOR A SEAMLESS INFINITE LOOP */}
              {[0, 1, 2].map((copyIndex) => (
                <div
                  key={copyIndex}
                  aria-hidden={copyIndex !== 0}
                  className="flex shrink-0 gap-5 sm:gap-6"
                >
                  {categories.map((category, index) => {
                    const categoryProducts = products.filter(
                      (product) => product.category === category.name,
                    );

                    const categoryCovers: Record<string, string> = {
                      "fashion-accessories":
                        "/images/categories/fashion-accessories.jpg",
                      "electronics-gadgets":
                        "/images/categories/electronics-gadgets.jpg",
                      "home-living": "/images/categories/home-living.jpg",
                      "beauty-personal-care":
                        "/images/categories/beauty-personal-care.jpg",
                      "lifestyle-everyday-essentials":
                        "/images/categories/lifestyle-everyday-essentials.jpg",
                    };

                    const coverImage = categoryCovers[category.slug];

                    const imagePosition =
                      category.slug === "fashion-accessories"
                        ? "center 50%"
                        : "center";

                    return (
                      <Link
                        key={`${copyIndex}-${category.id}`}
                        href={`/categories/${category.slug}`}
                        tabIndex={copyIndex !== 0 ? -1 : undefined}
                        data-collection-card
                        className="group/card relative isolate block aspect-video w-[88vw] max-w-[640px] shrink-0 overflow-hidden rounded-[22px] border border-[#d2bea5]/20 bg-[#350817] outline-none transition-all duration-500 hover:border-[#d2bea5]/60  focus-visible:ring-2 focus-visible:ring-[#d2bea5] focus-visible:ring-offset-4"
                      >
                        {/* HOMEPAGE CATEGORY IMAGE */}
                        {coverImage ? (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 z-0 bg-cover bg-no-repeat transition-transform duration-1000 ease-out group-hover/card:scale-110"
                            style={{
                              backgroundImage: `url("${coverImage}")`,
                              backgroundPosition: imagePosition,
                            }}
                          />
                        ) : (
                          <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#64152f] via-[#350817] to-[#20040d]" />
                        )}

                        {/* IMAGE OVERLAYS */}
                        <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#20040d]/35 via-[#250711]/25 to-[#1c050d]/95" />

                        <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#250711]/25 to-transparent" />

                        {/* COLLECTION NUMBER */}
                        <div className="relative z-20 p-5 sm:p-7">
                          <span className="font-mono text-[9px] tracking-[0.18em] text-[#f1e8d8]/85">
                            COLLECTION / {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>

                        {/* CATEGORY INFORMATION */}
                        <div className="absolute right-5 bottom-5 left-5 z-20 sm:right-8 sm:bottom-7 sm:left-8">
                          <div className="mb-3 flex items-center gap-3">
                            <span className="h-px w-8 bg-[#d2bea5]" />

                            <p className="font-mono text-[8px] tracking-[0.17em] text-[#f1e8d8]/90 uppercase">
                              {categoryProducts.length}{" "}
                              {categoryProducts.length === 1
                                ? "PRODUCT"
                                : "PRODUCTS"}
                            </p>
                          </div>

                          <h3 className="max-w-[500px] font-serif text-2xl leading-[1.04] tracking-[-0.025em] text-[#f8f4ed] transition-transform duration-500 group-hover/card:translate-x-1 sm:text-4xl lg:text-5xl">
                            {category.name}
                          </h3>

                          {category.description && (
                            <p className="mt-2 max-w-[420px] text-[11px] leading-5 text-[#f1e8d8]/90 sm:mt-3 sm:text-[13px] sm:leading-6">
                              {category.description}
                            </p>
                          )}

                          <div className="mt-3 flex items-center gap-3 font-mono text-[8px] tracking-[0.14em] text-[#e2cdb4] uppercase sm:mt-5 sm:text-[9px]">
                            Explore category
                            <ArrowRight size={13} />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ))}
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

            <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:gap-6">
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
                    className="w-full min-w-0 max-w-full cursor-pointer appearance-none rounded-md border border-[#470d20]/20 bg-[#f1e8d8] py-3 pr-8 pl-2 text-[11px] text-[#470d20] shadow-sm outline-none transition-colors hover:border-[#470d20]/50 focus:border-[#470d20] focus:ring-1 focus:ring-[#470d20]/15 sm:w-auto sm:min-w-0 sm:max-w-[190px] sm:py-3 sm:pr-9 sm:pl-3 sm:text-xs"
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
