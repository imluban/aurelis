"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { StorefrontCategory } from "@/lib/catalogue";
import type { Product } from "@/lib/products";

const categoryCovers: Record<string, string> = {
  "fashion-accessories": "/images/categories/fashion-accessories.jpg",
  "electronics-gadgets": "/images/categories/electronics-gadgets.jpg",
  "home-living": "/images/categories/home-living.jpg",
  "beauty-personal-care": "/images/categories/beauty-personal-care.jpg",
  "lifestyle-everyday-essentials":
    "/images/categories/lifestyle-everyday-essentials.jpg",
};

function MobileCategoryCard({
  category,
  products,
  index,
}: {
  category: StorefrontCategory;
  products: Product[];
  index: number;
}) {
  const categoryProducts = products.filter(
    (product) => product.category === category.name,
  );

  const coverImage = category.imageUrl || categoryCovers[category.slug] || null;

  const imagePosition =
    category.slug === "fashion-accessories" ? "center 50%" : "center";

  return (
    <Link
      href={`/categories/${category.slug}`}
      data-home-category-card
      className="group relative isolate block aspect-video w-[88vw] max-w-[640px] shrink-0 overflow-hidden rounded-[22px] border border-[#d2bea5]/20 bg-[#350817] outline-none transition-all duration-500 hover:border-[#d2bea5]/60 focus-visible:ring-2 focus-visible:ring-[#d2bea5] focus-visible:ring-offset-4"
    >
      {coverImage ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-cover bg-no-repeat transition-transform duration-1000 ease-out group-hover:scale-110"
          style={{
            backgroundImage: `url("${coverImage}")`,
            backgroundPosition: imagePosition,
          }}
        />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#64152f] via-[#350817] to-[#20040d]" />
      )}

      <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#20040d]/35 via-[#250711]/25 to-[#1c050d]/95" />

      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#250711]/25 to-transparent" />

      <div className="relative z-20 p-5 sm:p-7">
        <span className="font-mono text-[9px] tracking-[0.18em] text-[#f1e8d8]/85">
          COLLECTION / {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="absolute right-5 bottom-5 left-5 z-20 sm:right-8 sm:bottom-7 sm:left-8">
        <div className="mb-3 flex items-center gap-3">
          <span className="h-px w-8 bg-[#d2bea5]" />

          <p className="font-mono text-[8px] tracking-[0.17em] text-[#f1e8d8]/90 uppercase">
            {categoryProducts.length}{" "}
            {categoryProducts.length === 1 ? "PRODUCT" : "PRODUCTS"}
          </p>
        </div>

        <h3 className="max-w-[500px] font-serif text-2xl leading-[1.04] tracking-[-0.025em] text-[#f8f4ed] transition-transform duration-500 group-hover:translate-x-1 sm:text-4xl lg:text-5xl">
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
}

export default function HomeCategorySlider({
  categories,
  products,
}: {
  categories: StorefrontCategory[];
  products: Product[];
}) {
  const [isPaused, setIsPaused] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slider = sliderRef.current;

    if (!slider || categories.length < 2) return;

    let animationFrame = 0;
    let previousTime = 0;

    const animate = (time: number) => {
      if (!slider.isConnected) return;

      if (previousTime === 0) previousTime = time;

      const elapsed = Math.min(time - previousTime, 40);
      previousTime = time;

      if (!isPaused) {
        const firstGroup = slider.firstElementChild as HTMLElement | null;

        if (firstGroup) {
          const gap =
            Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;

          const loopWidth = firstGroup.getBoundingClientRect().width + gap;

          if (loopWidth > 0) {
            slider.scrollLeft += elapsed * 0.065;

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
  }, [categories.length, isPaused]);

  return (
    <div className="relative mt-12 lg:hidden">
      <div
        ref={sliderRef}
        className="flex gap-5 overflow-x-auto overscroll-x-contain px-5 pb-4 sm:gap-6 sm:px-8 [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: "none",
          WebkitOverflowScrolling: "touch",
        }}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onTouchCancel={() => setIsPaused(false)}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") {
            setIsPaused(true);
          }
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "mouse") {
            setIsPaused(false);
          }
        }}
      >
        {[0, 1, 2].map((copyIndex) => (
          <div
            key={copyIndex}
            aria-hidden={copyIndex !== 0}
            className="flex shrink-0 gap-5 sm:gap-6"
          >
            {categories.map((category, index) => (
              <MobileCategoryCard
                key={`${copyIndex}-${category.id}`}
                category={category}
                products={products}
                index={index}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
