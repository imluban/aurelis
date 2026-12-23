"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import ProductReviews from "@/components/product-reviews";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import { formatPrice, type Product } from "@/lib/products";
import type { StorefrontVariant } from "@/lib/catalogue";

type ProductDetailProps = {
  product: Product;
  relatedProducts: Product[];
  variants: StorefrontVariant[];
};

export default function ProductDetail({
  product,
  relatedProducts,
  variants,
}: ProductDetailProps) {
  const { addItem } = useCart();

  const [quantity, setQuantity] = useState(1);

  const [selectedVariantId, setSelectedVariantId] = useState(
    () =>
      variants.find((variant) => variant.stockQuantity > 0)?.id ??
      variants[0]?.id ??
      "",
  );

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // The track starts at 1 because index 0 is the cloned last image.
  const [galleryTrackIndex, setGalleryTrackIndex] = useState(1);

  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState("");
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [isRelatedHovered, setIsRelatedHovered] = useState(false);
  const [galleryControlsVisible, setGalleryControlsVisible] = useState(true);

  const relatedProductsRef = useRef<HTMLDivElement>(null);

  const galleryTouchStartX = useRef<number | null>(null);
  const galleryTouchStartY = useRef<number | null>(null);
  const galleryControlsTimer = useRef<number | null>(null);

  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ?? null;

  const currentPrice = selectedVariant?.price ?? product.price;
  const currentOriginalPrice = selectedVariant?.oldPrice ?? product.oldPrice;

  const currentDiscountPercent = selectedVariant
    ? selectedVariant.discountPercent
    : (product.discountPercent ?? 0);

  const galleryImages = product.images?.length
    ? product.images
    : product.image
      ? [
          {
            id: "primary",
            url: product.image,
            alt: product.name,
            isPrimary: true,
            sortOrder: 0,
          },
        ]
      : [];

  const selectedVariantImage = selectedVariant?.image;

  const currentImage =
    selectedVariantImage ||
    galleryImages[selectedImageIndex]?.url ||
    product.image;

  // Clone the first and last images to create a seamless looping track.
  const slidingGalleryImages =
    galleryImages.length > 1
      ? [
          galleryImages[galleryImages.length - 1],
          ...galleryImages,
          galleryImages[0],
        ]
      : galleryImages;

  const variantHasStock = selectedVariant
    ? selectedVariant.stockQuantity > 0
    : false;

  const productHasStock = (product.stockQuantity ?? 0) > 0;
  const canBackorder = product.allowBackorder === true;

  const isAvailable =
    variants.length > 0
      ? variantHasStock || canBackorder
      : productHasStock || canBackorder;

  const isBackorder =
    isAvailable && (variants.length > 0 ? !variantHasStock : !productHasStock);

  const availableStock = selectedVariant
    ? selectedVariant.stockQuantity
    : (product.stockQuantity ?? 0);

  const currentSku = selectedVariant?.sku || product.sku;

  const dimensions = product.dimensions;

  const hasDimensions =
    dimensions &&
    (dimensions.length !== null ||
      dimensions.width !== null ||
      dimensions.height !== null);

  // Automatically hide gallery controls after a short pause.
  useEffect(() => {
    if (!galleryControlsVisible) return;

    const timeout = window.setTimeout(() => {
      setGalleryControlsVisible(false);
    }, 2800);

    return () => window.clearTimeout(timeout);
  }, [galleryControlsVisible, selectedImageIndex, selectedVariantImage]);

  function showGalleryControls() {
    setGalleryControlsVisible(true);

    if (galleryControlsTimer.current) {
      window.clearTimeout(galleryControlsTimer.current);
    }

    galleryControlsTimer.current = window.setTimeout(() => {
      setGalleryControlsVisible(false);
    }, 2800);
  }

  function toggleGalleryControls() {
    if (galleryControlsVisible) {
      if (galleryControlsTimer.current) {
        window.clearTimeout(galleryControlsTimer.current);
      }

      setGalleryControlsVisible(false);
    } else {
      showGalleryControls();
    }
  }

  useEffect(() => {
    galleryControlsTimer.current = window.setTimeout(() => {
      setGalleryControlsVisible(false);
    }, 2800);

    return () => {
      if (galleryControlsTimer.current !== null) {
        window.clearTimeout(galleryControlsTimer.current);
      }
    };
  }, []);

  function selectVariant(variantId: string) {
    setSelectedVariantId(variantId);
    setQuantity(1);
    setMessage("");
    setAdded(false);
    setSelectedImageIndex(0);
    setGalleryTrackIndex(1);
    showGalleryControls();
  }

  function changeImage(direction: -1 | 1) {
    if (galleryImages.length <= 1) return;

    setSelectedImageIndex((current) => {
      return (
        (current + direction + galleryImages.length) % galleryImages.length
      );
    });

    setGalleryTrackIndex((current) => current + direction);
    showGalleryControls();
  }

  // Reset the track position after reaching either cloned edge image.
  // The reset happens without animation, making the carousel loop seamlessly.
  function handleGalleryTransitionEnd() {
    if (galleryImages.length <= 1) return;

    if (galleryTrackIndex === 0) {
      setGalleryTrackIndex(galleryImages.length);
    } else if (galleryTrackIndex === galleryImages.length + 1) {
      setGalleryTrackIndex(1);
    }
  }

  function selectGalleryImage(index: number) {
    if (index < 0 || index >= galleryImages.length) return;

    setSelectedImageIndex(index);
    setGalleryTrackIndex(index + 1);
    showGalleryControls();
  }

  function handleGalleryTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    galleryTouchStartX.current = event.touches[0]?.clientX ?? null;
    galleryTouchStartY.current = event.touches[0]?.clientY ?? null;

    showGalleryControls();
  }

  function handleGalleryTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (
      galleryTouchStartX.current === null ||
      galleryImages.length <= 1 ||
      selectedVariantImage
    ) {
      galleryTouchStartX.current = null;
      galleryTouchStartY.current = null;
      return;
    }

    const touchEndX = event.changedTouches[0]?.clientX;
    const touchEndY = event.changedTouches[0]?.clientY;

    if (touchEndX === undefined || touchEndY === undefined) {
      galleryTouchStartX.current = null;
      galleryTouchStartY.current = null;
      return;
    }

    const deltaX = touchEndX - galleryTouchStartX.current;
    const deltaY = touchEndY - (galleryTouchStartY.current ?? touchEndY);

    const isHorizontalSwipe =
      Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY);

    if (isHorizontalSwipe) {
      // Stop the swipe from also triggering the gallery tap behaviour.
      event.preventDefault();

      changeImage(deltaX < 0 ? 1 : -1);
    }

    galleryTouchStartX.current = null;
    galleryTouchStartY.current = null;
  }

  // Move the related-products carousel by approximately one card.
  const scrollRelatedProducts = useCallback(
    (direction: -1 | 1) => {
      const container = relatedProductsRef.current;

      if (!container || relatedProducts.length <= 1) return;

      const firstCard = container.querySelector<HTMLElement>(
        "[data-carousel-card]",
      );

      if (!firstCard) return;

      const styles = window.getComputedStyle(firstCard);
      const cardWidth = firstCard.getBoundingClientRect().width;

      const distance = Math.max(
        cardWidth + Number.parseFloat(styles.marginRight || "0"),
        container.clientWidth * 0.65,
      );

      container.scrollBy({
        left: direction * distance,
        behavior: "smooth",
      });
    },
    [relatedProducts.length],
  );

  // Initialize the related-products carousel in its middle copy.
  useEffect(() => {
    const container = relatedProductsRef.current;

    if (!container || relatedProducts.length <= 1) return;

    const getCopies = () => {
      const copies = container.querySelectorAll<HTMLElement>(
        "[data-carousel-copy]",
      );

      if (copies.length !== 3) return null;

      return {
        first: copies[0],
        middle: copies[1],
        last: copies[2],
      };
    };

    const getCopyWidth = () => {
      const copies = getCopies();

      if (!copies) return 0;

      return copies.middle.offsetLeft - copies.first.offsetLeft;
    };

    const initializeCarousel = () => {
      const copies = getCopies();

      if (!copies) return;

      container.scrollLeft = copies.middle.offsetLeft;
    };

    const handleScrollEnd = () => {
      const copies = getCopies();

      if (!copies) return;

      const copyWidth = getCopyWidth();

      if (!copyWidth) return;

      const position = container.scrollLeft;

      if (position < copyWidth) {
        container.scrollTo({
          left: position + copyWidth,
          behavior: "instant",
        });
      } else if (position >= copyWidth * 2) {
        container.scrollTo({
          left: position - copyWidth,
          behavior: "instant",
        });
      }
    };

    const frame = window.requestAnimationFrame(initializeCarousel);

    container.addEventListener("scrollend", handleScrollEnd);

    return () => {
      window.cancelAnimationFrame(frame);
      container.removeEventListener("scrollend", handleScrollEnd);
    };
  }, [relatedProducts.length]);

  // Automatic movement in the same direction.
  useEffect(() => {
    if (relatedProducts.length <= 1 || isRelatedHovered) return;

    const interval = window.setInterval(() => {
      scrollRelatedProducts(1);
    }, 4000);

    return () => window.clearInterval(interval);
  }, [relatedProducts.length, isRelatedHovered, scrollRelatedProducts]);

  function addToBag() {
    if (!isAvailable) return;

    if (variants.length > 0 && !selectedVariant) {
      setMessage("Please select an option first.");
      return;
    }

    const cartId = selectedVariant
      ? `${product.id}:${selectedVariant.id}`
      : product.id;

    addItem(
      {
        id: cartId,
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        variantName: selectedVariant?.name ?? null,
        slug: product.slug,
        name: product.name,
        price: currentPrice,
        image:
          product.image ||
          galleryImages.find((image) => image.isPrimary)?.url ||
          galleryImages[0]?.url ||
          currentImage,
      },
      quantity,
    );

    setAdded(true);

    setMessage(
      `${quantity} ${quantity === 1 ? "item" : "items"} added to your bag.`,
    );

    window.setTimeout(() => {
      setAdded(false);
      setMessage("");
    }, 3000);
  }

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      {/* BREADCRUMB */}
      <div className="mx-auto max-w-[1440px] px-5 pt-32 sm:px-8 sm:pt-36 lg:px-16">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] tracking-[0.13em] text-[#8b6d66]">
          <Link href="/" className="transition-colors hover:text-[#470d20]">
            HOME
          </Link>

          <span>/</span>

          <Link href="/shop" className="transition-colors hover:text-[#470d20]">
            SHOP
          </Link>

          <span>/</span>

          <span className="text-[#470d20]">{product.name.toUpperCase()}</span>
        </div>
      </div>

      {/* PRODUCT */}
      <section className="mx-auto grid max-w-[1440px] gap-10 px-5 py-7 sm:px-8 sm:py-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20 lg:px-16 lg:py-16">
        {/* MOBILE BACK TO COLLECTION */}
        <div className="lg:hidden">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-mono text-[9px] tracking-[0.13em] text-[#8b6d66] transition-colors hover:text-[#470d20]"
          >
            <ArrowLeft size={13} />
            BACK TO COLLECTION
          </Link>
        </div>

        {/* IMAGE GALLERY */}
        <div>
          <div
            className="relative aspect-square overflow-hidden rounded-2xl bg-[#e8dece] touch-pan-y"
            onClick={toggleGalleryControls}
            onTouchStart={handleGalleryTouchStart}
            onTouchEnd={handleGalleryTouchEnd}
            onTouchCancel={() => {
              galleryTouchStartX.current = null;
              galleryTouchStartY.current = null;
            }}
          >
            {/* SLIDING IMAGE TRACK */}
            {slidingGalleryImages.length > 0 ? (
              <div
                className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translateX(-${galleryTrackIndex * 100}%)`,
                }}
                onTransitionEnd={handleGalleryTransitionEnd}
              >
                {slidingGalleryImages.map((image, index) => (
                  <div
                    key={`${image.id}-${index}`}
                    className="relative h-full w-full shrink-0"
                  >
                    <Image
                      src={image.url}
                      alt={image.alt || product.name}
                      fill
                      unoptimized
                      sizes="(max-width: 1024px) 100vw, 55vw"
                      priority={index === 1}
                      draggable={false}
                      className="select-none object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : currentImage ? (
              <Image
                src={currentImage}
                alt={product.name}
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 55vw"
                priority
                draggable={false}
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="font-serif text-4xl italic text-[#8b6d66]">
                  AURELIS
                </span>
              </div>
            )}

            {/* GALLERY CONTROLS */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                galleryControlsVisible ? "opacity-100" : "opacity-0"
              }`}
            >
              {(currentDiscountPercent > 0 || product.badge) && (
                <span className="absolute top-5 left-5 rounded-full bg-[#f1e8d8] px-4 py-2.5 font-mono text-[9px] tracking-[0.13em] text-[#470d20]">
                  {currentDiscountPercent > 0
                    ? `${currentDiscountPercent}% OFF`
                    : product.badge}
                </span>
              )}

              {product.isBestseller && (
                <span className="absolute top-5 right-5 bg-[#350817] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#f1e8d8]">
                  BESTSELLER
                </span>
              )}

              {galleryImages.length > 1 && !selectedVariantImage && (
                <>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      changeImage(-1);
                    }}
                    aria-label="Previous product image"
                    className="pointer-events-auto absolute top-1/2 left-4 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#f1e8d8]/90 text-[#470d20] shadow-sm transition hover:bg-white"
                  >
                    <ChevronLeft size={19} />
                  </button>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      changeImage(1);
                    }}
                    aria-label="Next product image"
                    className="pointer-events-auto absolute top-1/2 right-4 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#f1e8d8]/90 text-[#470d20] shadow-sm transition hover:bg-white"
                  >
                    <ChevronRight size={19} />
                  </button>

                  <span className="absolute right-5 bottom-5 rounded-full bg-[#350817] px-4 py-3 font-mono text-[8px] tracking-[0.15em] text-[#f1e8d8]">
                    {String(selectedImageIndex + 1).padStart(2, "0")} /{" "}
                    {String(galleryImages.length).padStart(2, "0")}
                  </span>
                </>
              )}

              {!galleryImages.length && (
                <span className="absolute right-5 bottom-5 rounded-full bg-[#350817] px-4 py-3 font-mono text-[8px] tracking-[0.15em] text-[#f1e8d8]">
                  AURELIS SELECTION
                </span>
              )}
            </div>
          </div>

          {/* THUMBNAILS */}
          {galleryImages.length > 1 && (
            <div className="mt-4 grid grid-cols-5 gap-3 sm:grid-cols-6">
              {galleryImages.map((image, index) => {
                const isSelected =
                  !selectedVariantImage && selectedImageIndex === index;

                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => selectGalleryImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={isSelected}
                    className={`relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                      isSelected
                        ? "border-[#470d20]"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={image.url}
                      alt={image.alt || `${product.name} image ${index + 1}`}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 20vw, 16vw"
                      loading="lazy"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-b border-[#470d20]/15 pb-4">
            <p className="font-mono text-[8px] tracking-[0.14em] text-[#8b6d66]">
              CONSIDERED. CURATED. YOURS.
            </p>

            <p className="font-mono text-[8px] tracking-[0.12em] text-[#8b6d66]">
              PRODUCT / {product.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </div>

        {/* PRODUCT INFORMATION */}
        <div className="flex flex-col lg:pt-8">
          {/* DESKTOP BACK TO COLLECTION */}
          <Link
            href="/shop"
            className="mb-10 hidden w-fit items-center gap-2 font-mono text-[9px] tracking-[0.13em] text-[#8b6d66] transition-colors hover:text-[#470d20] lg:inline-flex"
          >
            <ArrowLeft size={13} />
            BACK TO COLLECTION
          </Link>

          {product.brand && (
            <p className="font-mono text-[9px] tracking-[0.17em] text-[#8b6d66]">
              {product.brand.toUpperCase()}
            </p>
          )}

          <h1 className="mt-5 max-w-[650px] font-serif text-5xl leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
            {product.name}
          </h1>

          {/* PRODUCT RATING */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  size={15}
                  className={
                    index < Math.round(product.averageRating ?? 0)
                      ? "fill-[#b9a58a] text-[#b9a58a]"
                      : "fill-transparent text-[#b9a58a]/60"
                  }
                />
              ))}
            </div>

            <span className="font-mono text-[9px] tracking-[0.06em] text-[#8b6d66]">
              {product.averageRating ? product.averageRating.toFixed(1) : "0.0"}
              {" · "}
              {product.reviewCount ?? 0}{" "}
              {(product.reviewCount ?? 0) === 1 ? "REVIEW" : "REVIEWS"}
            </span>
          </div>

          {product.shortDescription && (
            <p className="mt-5 max-w-[520px] text-sm leading-7 text-[#76645d]">
              {product.shortDescription}
            </p>
          )}

          {/* PRICING */}
          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-2xl font-semibold text-[#350817]">
              {formatPrice(currentPrice)}
            </span>

            {currentOriginalPrice !== null &&
              currentOriginalPrice > currentPrice && (
                <span className="text-base text-[#9a8980] line-through">
                  {formatPrice(currentOriginalPrice)}
                </span>
              )}

            {currentDiscountPercent > 0 && (
              <span className="rounded-full bg-[#470d20] px-3 py-2 font-mono text-[8px] tracking-[0.1em] text-[#f1e8d8]">
                SAVE {currentDiscountPercent}%
              </span>
            )}
          </div>

          {currentOriginalPrice !== null &&
            currentOriginalPrice > currentPrice && (
              <p className="mt-2 text-xs text-[#8b6d66]">
                You save {formatPrice(currentOriginalPrice - currentPrice)} on
                this item.
              </p>
            )}

          <div className="mt-8 h-px w-full bg-[#470d20]/15" />

          {/* DESCRIPTION */}
          {product.description && (
            <div className="mt-8">
              <div className="relative">
                <p
                  className={`max-w-[520px] whitespace-pre-line text-sm leading-8 text-[#76645d] ${
                    descriptionExpanded ? "" : "line-clamp-5"
                  }`}
                >
                  {product.description}
                </p>

                {!descriptionExpanded && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-b from-transparent to-[#f8f4ed]"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setDescriptionExpanded((current) => !current)}
                className="mt-3 inline-flex items-center gap-2 font-mono text-[9px] tracking-[0.14em] text-[#470d20] transition-colors hover:text-[#8b6d66]"
              >
                {descriptionExpanded ? "SHOW LESS" : "SHOW MORE"}

                {descriptionExpanded ? (
                  <ArrowUp size={13} />
                ) : (
                  <ArrowDown size={13} />
                )}
              </button>
            </div>
          )}

          {/* VARIANT SELECTOR */}
          {variants.length > 0 && (
            <div className="mt-8">
              <label
                htmlFor="product-variant"
                className="mb-3 block font-mono text-[9px] tracking-[0.15em] text-[#8b6d66]"
              >
                SELECT AN OPTION
              </label>

              <select
                id="product-variant"
                value={selectedVariantId}
                onChange={(event) => selectVariant(event.target.value)}
                className="w-full rounded-xl border border-[#470d20]/20 bg-white/70 px-4 py-4 text-sm text-[#470d20] outline-none transition focus:border-[#470d20]"
              >
                {variants.map((variant) => {
                  const variantAvailable =
                    variant.stockQuantity > 0 || canBackorder;

                  return (
                    <option key={variant.id} value={variant.id}>
                      {variant.name}
                      {!variantAvailable ? " — Sold out" : ""}
                      {variant.price !== null
                        ? ` — ${formatPrice(variant.price)}`
                        : ""}
                    </option>
                  );
                })}
              </select>

              {selectedVariant && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8b6d66]">
                  <span>
                    {selectedVariant.stockQuantity > 0
                      ? `${selectedVariant.stockQuantity} available`
                      : canBackorder
                        ? "Available on backorder"
                        : "This option is currently sold out"}
                  </span>

                  {selectedVariant.sku && (
                    <span className="font-mono text-[9px]">
                      SKU: {selectedVariant.sku}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* AVAILABILITY */}
          <div className="mt-8 flex items-center gap-3">
            <span
              className={`h-2 w-2 rounded-full ${
                !isAvailable
                  ? "bg-[#a65c52]"
                  : isBackorder
                    ? "bg-[#b99a57]"
                    : "bg-[#71866b]"
              }`}
            />

            <span className="font-mono text-[9px] tracking-[0.13em] text-[#76645d]">
              {!isAvailable
                ? "SOLD OUT"
                : isBackorder
                  ? "AVAILABLE ON BACKORDER"
                  : "IN STOCK"}
            </span>

            {isAvailable && !isBackorder && availableStock > 0 && (
              <span className="text-xs text-[#8b6d66]">
                {availableStock} available
              </span>
            )}
          </div>

          {/* QUANTITY */}
          <div className="mt-10">
            <p className="mb-4 font-mono text-[9px] tracking-[0.15em] text-[#8b6d66]">
              QUANTITY
            </p>

            <div className="flex h-12 w-fit items-center rounded-xl border border-[#470d20]/25">
              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
                disabled={quantity <= 1 || !isAvailable}
                aria-label="Decrease quantity"
                className="flex h-full w-12 items-center justify-center rounded-l-xl transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus size={14} />
              </button>

              <span className="w-10 text-center text-sm tabular-nums">
                {quantity}
              </span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.min(10, current + 1))
                }
                disabled={quantity >= 10 || !isAvailable}
                aria-label="Increase quantity"
                className="flex h-full w-12 items-center justify-center rounded-r-xl transition-colors hover:bg-[#470d20] hover:text-[#f1e8d8] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus size={14} />
              </button>
            </div>

            <p className="mt-2 text-[10px] text-[#8b6d66]">
              Maximum 10 per addition
            </p>
          </div>

          {/* ADD TO BAG */}
          <button
            type="button"
            onClick={addToBag}
            disabled={!isAvailable}
            className="mt-7 flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#470d20] px-6 py-4 font-mono text-[10px] tracking-[0.16em] text-[#f1e8d8] uppercase transition-colors hover:bg-[#64152f] disabled:cursor-not-allowed disabled:bg-[#8b6d66]"
          >
            {added ? <Check size={17} /> : <ShoppingBag size={17} />}

            {!isAvailable
              ? "CURRENTLY SOLD OUT"
              : added
                ? "ADDED TO YOUR BAG"
                : "ADD TO BAG"}

            {isAvailable && <ArrowUpRight size={15} className="ml-auto" />}
          </button>

          {message && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 text-xs text-[#52694d]"
            >
              {message}
            </p>
          )}

          {/* PRODUCT REFERENCE */}
          <div className="mt-8 border-y border-[#470d20]/15">
            {currentSku && (
              <div className="flex items-center justify-between border-b border-[#470d20]/10 py-5">
                <span className="font-mono text-[9px] tracking-[0.13em] text-[#8b6d66]">
                  SKU
                </span>

                <span className="text-xs">{currentSku}</span>
              </div>
            )}

            <div className="flex items-center justify-between py-5">
              <span className="font-mono text-[9px] tracking-[0.13em] text-[#8b6d66]">
                PRODUCT TYPE
              </span>

              <span className="text-xs capitalize">
                {product.productType || "Physical"}
              </span>
            </div>
          </div>

          {/* SPECIFICATIONS */}
          {(product.attributes?.length ||
            product.details.length > 0 ||
            product.weightGrams !== null ||
            hasDimensions ||
            product.shippingClass ||
            product.isFragile) && (
            <div className="mt-10">
              <p className="font-mono text-[9px] tracking-[0.17em] text-[#8b6d66]">
                PRODUCT SPECIFICATIONS
              </p>

              <div className="mt-5 divide-y divide-[#470d20]/10 border-y border-[#470d20]/10">
                {product.attributes?.map((attribute) => (
                  <div
                    key={attribute.id}
                    className="flex items-start justify-between gap-5 py-4"
                  >
                    <span className="text-xs text-[#8b6d66]">
                      {attribute.name}
                    </span>

                    <span className="max-w-[60%] text-right text-xs text-[#470d20]">
                      {attribute.value}
                    </span>
                  </div>
                ))}

                {product.weightGrams !== null &&
                  product.weightGrams !== undefined && (
                    <div className="flex items-center justify-between gap-5 py-4">
                      <span className="text-xs text-[#8b6d66]">Weight</span>

                      <span className="text-xs text-[#470d20]">
                        {product.weightGrams >= 1000
                          ? `${(product.weightGrams / 1000).toFixed(2)} kg`
                          : `${product.weightGrams} g`}
                      </span>
                    </div>
                  )}

                {hasDimensions && (
                  <div className="flex items-center justify-between gap-5 py-4">
                    <span className="text-xs text-[#8b6d66]">Dimensions</span>

                    <span className="text-right text-xs text-[#470d20]">
                      {[
                        dimensions?.length,
                        dimensions?.width,
                        dimensions?.height,
                      ]
                        .map((value) => value ?? "—")
                        .join(" × ")}{" "}
                      cm
                    </span>
                  </div>
                )}

                {product.shippingClass && (
                  <div className="flex items-center justify-between gap-5 py-4">
                    <span className="text-xs text-[#8b6d66]">
                      Shipping class
                    </span>

                    <span className="text-xs capitalize text-[#470d20]">
                      {product.shippingClass}
                    </span>
                  </div>
                )}

                {product.isFragile && (
                  <div className="flex items-center justify-between gap-5 py-4">
                    <span className="text-xs text-[#8b6d66]">Handling</span>

                    <span className="text-xs text-[#470d20]">
                      Fragile — handle with care
                    </span>
                  </div>
                )}
              </div>

              {/* LEGACY PRODUCT DETAILS */}
              {product.details.length > 0 && (
                <ul className="mt-6 space-y-3">
                  {product.details.map((detail, index) => (
                    <li
                      key={`${detail}-${index}`}
                      className="flex items-start gap-3 text-sm text-[#76645d]"
                    >
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#b9a58a]" />
                      {detail}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="bg-[#350817] text-[#f1e8d8]">
        <ProductReviews productId={product.id} />
      </section>

      {/* RELATED PRODUCTS — SEAMLESS INFINITE SHOWCASE */}
      {relatedProducts.length > 0 && (
        <section className="bg-[#f8f4ed] px-5 py-16 text-[#470d20] sm:px-8 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <div className="flex items-end justify-between gap-5">
              <div>
                <p className="font-mono text-[9px] tracking-[0.18em] text-[#8b6d66]">
                  CONTINUE DISCOVERING
                </p>

                <h2 className="mt-3 font-serif text-4xl text-[#470d20] sm:text-5xl">
                  You may also like.
                </h2>
              </div>

              <Link
                href="/shop"
                className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.12em] text-[#470d20] transition-colors hover:text-[#8b6d66] sm:flex"
              >
                EXPLORE ALL <ArrowRight size={14} />
              </Link>
            </div>

            <div
              className="relative mt-10"
              onMouseEnter={() => setIsRelatedHovered(true)}
              onMouseLeave={() => setIsRelatedHovered(false)}
              onFocus={() => setIsRelatedHovered(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setIsRelatedHovered(false);
                }
              }}
            >
              {relatedProducts.length > 1 && (
                <button
                  type="button"
                  onClick={() => scrollRelatedProducts(-1)}
                  aria-label="Previous recommended products"
                  className="absolute top-[35%] left-0 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-[#470d20]/15 bg-[#f8f4ed] text-[#470d20] shadow-md transition-all hover:bg-[#470d20] hover:text-[#f8f4ed] sm:h-12 sm:w-12"
                >
                  <ChevronLeft size={21} />
                </button>
              )}


              {/* THREE NATURAL-WIDTH COPIES */}
              <div
                ref={relatedProductsRef}
                aria-label="Recommended products"
                className="relative flex gap-4 overflow-x-auto scroll-smooth px-2 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5 lg:gap-6"
                style={{ scrollbarWidth: "none" }}
              >
                {Array.from({ length: 3 }, (_, copyIndex) => (
                  <div
                    key={copyIndex}
                    data-carousel-copy={copyIndex}
                    className="flex w-max shrink-0 gap-4 sm:gap-5 lg:gap-6"
                  >
                    {relatedProducts.map((item) => (
                      <Link
                        href={`/products/${item.slug}`}
                        key={`${copyIndex}-${item.id}`}
                        data-carousel-card
                        className="group w-[62vw] max-w-[290px] flex-none sm:w-[36vw] sm:max-w-none lg:w-[25vw] xl:w-[21vw]"
                      >
                        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#e8dece]">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              unoptimized
                              sizes="(max-width: 640px) 62vw, (max-width: 1024px) 36vw, 25vw"
                              loading="lazy"
                              className="object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center">
                              <span className="font-serif text-3xl italic text-[#8b6d66]">
                                AURELIS
                              </span>
                            </div>
                          )}

                          {item.discountPercent != null &&
                            item.discountPercent > 0 && (
                              <span className="absolute top-3 left-3 rounded-full bg-[#470d20] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#f8f4ed]">
                                {item.discountPercent}% OFF
                              </span>
                            )}

                          <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#470d20] text-[#f8f4ed] opacity-0 transition-all duration-300 group-hover:opacity-100">
                            <ArrowUpRight size={16} />
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, index) => (
                                <Star
                                  key={index}
                                  size={11}
                                  className={
                                    index < Math.round(item.averageRating ?? 0)
                                      ? "fill-[#b9a58a] text-[#b9a58a]"
                                      : "fill-transparent text-[#b9a58a]/50"
                                  }
                                />
                              ))}
                            </div>

                            <span className="font-mono text-[8px] tracking-[0.05em] text-[#8b6d66]">
                              ({item.reviewCount ?? 0})
                            </span>
                          </div>

                          <h3 className="mt-2 font-serif text-lg leading-tight text-[#470d20] transition-colors group-hover:text-[#8b6d66] sm:text-xl">
                            {item.name}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#350817]">
                              {formatPrice(item.price)}
                            </span>

                            {item.oldPrice != null &&
                              item.oldPrice > item.price && (
                                <>
                                  <span className="text-xs text-[#9a8980] line-through">
                                    {formatPrice(item.oldPrice)}
                                  </span>

                                  <span className="font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
                                    SAVE{" "}
                                    {formatPrice(item.oldPrice - item.price)}
                                  </span>
                                </>
                              )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>

              {relatedProducts.length > 1 && (
                <button
                  type="button"
                  onClick={() => scrollRelatedProducts(1)}
                  aria-label="Next recommended products"
                  className="absolute top-[35%] right-0 z-10 flex h-10 w-10 translate-x-1/2 items-center justify-center rounded-full border border-[#470d20]/15 bg-[#f8f4ed] text-[#470d20] shadow-md transition-all hover:bg-[#470d20] hover:text-[#f8f4ed] sm:h-12 sm:w-12"
                >
                  <ChevronRight size={21} />
                </button>
              )}
            </div>

            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-2 font-mono text-[9px] tracking-[0.12em] text-[#470d20] transition-colors hover:text-[#8b6d66] sm:hidden"
            >
              EXPLORE ALL <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
