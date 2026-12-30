"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useCart } from "@/components/cart-provider";
import { formatPrice, type Product } from "@/lib/products";
import { ArrowUpRight, Check, ShoppingBag, Star } from "lucide-react";

type FlyingProduct = {
  left: number;
  top: number;
  width: number;
  height: number;
  x: number;
  y: number;
};

export default function HomeProductCard({
  product,
  index,
  featured = false,
}: {
  product: Product;
  index: number;
  featured?: boolean;
}) {
  const { addItem } = useCart();

  const [added, setAdded] = useState(false);
  const [flyingProduct, setFlyingProduct] = useState<FlyingProduct | null>(
    null,
  );

  const imageContainerRef = useRef<HTMLDivElement>(null);

  const isSoldOut = product.availability?.toUpperCase() === "SOLD OUT";
  const isBackorder =
    product.availability?.toUpperCase() === "AVAILABLE ON BACKORDER";

  const hasVariants = product.hasVariants === true;

  const selectedVariant = product.defaultVariant ?? null;

  // Variant products can only be added when an active variant has stock.
  const canAddToBag = hasVariants
    ? selectedVariant !== null && selectedVariant.stockQuantity > 0
    : !isSoldOut;

  const discountPercent = product.discountPercent ?? 0;
  const averageRating = product.averageRating ?? 0;
  const reviewCount = product.reviewCount ?? 0;

  const savings =
    product.oldPrice != null && product.oldPrice > product.price
      ? product.oldPrice - product.price
      : 0;

  const isDiscounted = savings > 0 && discountPercent > 0;

  const badge = isDiscounted ? `${discountPercent}% OFF` : product.badge;

  function handleAddToBag() {
    if (!canAddToBag) return;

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

    if (selectedVariant) {
      addItem(
        {
          id: `${product.id}:${selectedVariant.id}`,
          productId: product.id,
          variantId: selectedVariant.id,
          variantName: selectedVariant.name,
          slug: product.slug,
          name: product.name,
          price: selectedVariant.price ?? product.price,
          originalPrice: selectedVariant.oldPrice,
          discountPercent: selectedVariant.discountPercent,
          image: selectedVariant.image || product.image,
        },
        1,
      );
    } else {
      addItem(
        {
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
    }

    setAdded(true);
  }

  return (
    <article
      className={`group min-w-0 ${
        featured ? "lg:col-span-2 lg:row-span-2" : ""
      }`}
    >
      {/* PRODUCT IMAGE */}
      <Link
        href={`/products/${product.slug}`}
        className="block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f1e8d8]"
      >
        <div
          ref={imageContainerRef}
          className="relative aspect-square overflow-hidden rounded-xl bg-[#e8dece]"
        >
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image}
              alt={
                product.images?.find((image) => image.isPrimary)?.alt ||
                product.name
              }
              loading={index < 2 ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-serif text-3xl italic text-[#8b705e]">
                AURELIS
              </span>
            </div>
          )}

          {badge && (
            <span className="absolute top-3 left-3 rounded-full bg-[#f8f4ed] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#470d20]">
              {badge}
            </span>
          )}

          {isSoldOut && (
            <span className="absolute right-3 bottom-3 rounded-full bg-[#350817] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#f8f4ed]">
              SOLD OUT
            </span>
          )}

          <span className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f4ed] text-[#470d20] opacity-0 transition-all duration-300 group-hover:opacity-100">
            <ArrowUpRight size={17} />
          </span>
        </div>
      </Link>

      {/* PRODUCT REVIEWS */}
      <div
        className="mt-4 flex items-center gap-2"
        aria-label={`${averageRating.toFixed(1)} out of 5 stars, ${reviewCount} reviews`}
      >
        <div className="flex items-center gap-[2px] text-[#b9a58a]">
          {Array.from({ length: 5 }).map((_, starIndex) => (
            <Star
              key={starIndex}
              size={10}
              strokeWidth={1.5}
              fill={
                starIndex < Math.round(averageRating) ? "currentColor" : "none"
              }
            />
          ))}
        </div>

        <span className="font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
          ({reviewCount} {reviewCount === 1 ? "REVIEW" : "REVIEWS"})
        </span>
      </div>

      {/* PRODUCT INFORMATION */}
      <div className="mt-2">
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-serif text-sm leading-tight text-[#470d20] transition-colors group-hover:text-[#713b4a] sm:text-lg">
            {product.name}
          </h3>
        </Link>

        {product.shortDescription && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#79534f]">
            {product.shortDescription}
          </p>
        )}

        {/* PRICE */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#470d20]">
            {formatPrice(product.price)}
          </span>

          {product.oldPrice != null && (
            <span className="text-xs text-[#8b8178] line-through">
              {formatPrice(product.oldPrice)}
            </span>
          )}

          {isDiscounted && (
            <span className="font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
              SAVE {formatPrice(savings)}
            </span>
          )}
        </div>

        {/* ADD TO BAG / PRE-ORDER */}
        <button
          type="button"
          onClick={handleAddToBag}
          disabled={!canAddToBag}
          className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-3 py-3 font-mono text-[8px] tracking-[0.12em] uppercase transition-all duration-300 sm:text-[9px] ${
            !canAddToBag
              ? "cursor-not-allowed border border-[#8b6d66]/25 bg-[#e8dece] text-[#8b6d66]"
              : added
                ? "border border-[#64152f] bg-[#64152f] text-[#f1e8d8]"
                : "border border-[#470d20] bg-[#470d20] text-[#f1e8d8] hover:border-[#64152f] hover:bg-[#64152f]"
          }`}
        >
          {!canAddToBag ? (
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
