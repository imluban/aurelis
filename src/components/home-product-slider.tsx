"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import type { Product } from "@/lib/products";
import HomeProductCard from "@/components/home-product-card";

export default function HomeProductSlider({
  products,
}: {
  products: Product[];
}) {
  const [isPaused, setIsPaused] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setPaused = useCallback((paused: boolean) => {
    pausedRef.current = paused;
    setIsPaused(paused);
  }, []);

  const pauseTemporarily = useCallback(() => {
    setPaused(true);

    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }

    resumeTimerRef.current = setTimeout(() => {
      setPaused(false);
      resumeTimerRef.current = null;
    }, 900);
  }, [setPaused]);

  const getLoopWidth = useCallback(() => {
    const slider = sliderRef.current;
    if (!slider) return 0;

    const firstGroup = slider.firstElementChild as HTMLElement | null;
    if (!firstGroup) return 0;

    const gap =
      Number.parseFloat(window.getComputedStyle(slider).columnGap) || 0;

    return firstGroup.getBoundingClientRect().width + gap;
  }, []);

  const moveSlider = useCallback(
    (direction: "left" | "right") => {
      const slider = sliderRef.current;
      if (!slider || products.length < 2) return;

      pauseTemporarily();

      const card = slider.querySelector<HTMLElement>(
        "[data-home-product-card]",
      );

      const groupGap =
        Number.parseFloat(
          window.getComputedStyle(slider.firstElementChild as HTMLElement)
            .columnGap,
        ) || 0;

      const distance =
        (card?.getBoundingClientRect().width ?? slider.clientWidth) + groupGap;

      const loopWidth = getLoopWidth();

      if (loopWidth > 0) {
        if (
          direction === "right" &&
          slider.scrollLeft >= loopWidth * 2 - distance
        ) {
          slider.scrollLeft -= loopWidth;
        }

        if (direction === "left" && slider.scrollLeft <= distance) {
          slider.scrollLeft += loopWidth;
        }
      }

      slider.scrollBy({
        left: direction === "right" ? distance : -distance,
        behavior: "smooth",
      });
    },
    [getLoopWidth, pauseTemporarily, products.length],
  );

  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider || products.length < 2) return;

    let animationFrame = 0;
    let previousTime = 0;

    const initialLoopWidth = getLoopWidth();

    if (initialLoopWidth > 0) {
      slider.scrollLeft = initialLoopWidth;
    }

    const animate = (time: number) => {
      if (!slider.isConnected) return;

      if (previousTime === 0) previousTime = time;

      const elapsed = Math.min(time - previousTime, 40);
      previousTime = time;

      if (!pausedRef.current) {
        const loopWidth = getLoopWidth();

        if (loopWidth > 0) {
          slider.scrollLeft += elapsed * 0.065;

          if (slider.scrollLeft >= loopWidth * 2) {
            slider.scrollLeft -= loopWidth;
          }

          if (slider.scrollLeft <= 0) {
            slider.scrollLeft += loopWidth;
          }
        }
      }

      animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
    };
  }, [getLoopWidth, products.length]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  if (products.length === 0) return null;

  return (
    <div
      className="group/product-slider relative mt-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {products.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous products"
            onClick={() => moveSlider("left")}
            className="absolute top-[35%] left-3 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#470d20]/20 bg-[#f8f4ed]/95 text-[#470d20] opacity-0 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[#470d20] hover:text-[#f8f4ed] group-hover/product-slider:opacity-100 focus-visible:opacity-100 md:flex lg:left-5"
          >
            <ArrowLeft size={19} />
          </button>

          <button
            type="button"
            aria-label="Next products"
            onClick={() => moveSlider("right")}
            className="absolute top-[35%] right-3 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#470d20]/20 bg-[#f8f4ed]/95 text-[#470d20] opacity-0 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-[#470d20] hover:text-[#f8f4ed] group-hover/product-slider:opacity-100 focus-visible:opacity-100 md:flex lg:right-5"
          >
            <ArrowRight size={19} />
          </button>
        </>
      )}

      <div
        ref={sliderRef}
        className="flex gap-4 overflow-x-auto overscroll-x-contain px-1 pb-4 sm:gap-6 md:gap-6 [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: "none",
          WebkitOverflowScrolling: "touch",
        }}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        onTouchCancel={() => setPaused(false)}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") setPaused(true);
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "mouse") setPaused(false);
        }}
      >
        {[0, 1, 2].map((copyIndex) => (
          <div
            key={copyIndex}
            aria-hidden={copyIndex !== 1}
            className="flex shrink-0 gap-4 sm:gap-6"
          >
            {products.map((product, index) => (
              <div
                key={`${copyIndex}-${product.id}`}
                data-home-product-card
                className="w-[43vw] max-w-[260px] shrink-0 sm:w-[30vw] sm:max-w-none md:w-[28vw] lg:w-[22.5vw] lg:max-w-[300px]"
              >
                <HomeProductCard product={product} index={index} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

