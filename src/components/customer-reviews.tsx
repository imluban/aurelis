"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const reviews = [
  {
    quote:
      "A lovely experience from start to finish. Everything felt thoughtfully put together.",
    name: "Sample Customer",
    detail: "Sample review",
  },
  {
    quote:
      "Found exactly what I was looking for, and the whole experience felt refreshingly simple.",
    name: "Sample Customer",
    detail: "Sample review",
  },
  {
    quote:
      "A beautiful collection with a different kind of shopping experience. Looking forward to discovering more.",
    name: "Sample Customer",
    detail: "Sample review",
  },
];

export default function CustomerReviews() {
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  // Automatically move to the next review every 5.5 seconds.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, 5500);

    return () => window.clearInterval(interval);
  }, []);

  const showPrevious = () => {
    setActiveIndex(
      (current) => (current - 1 + reviews.length) % reviews.length,
    );
  };

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % reviews.length);
  };

  return (
    <section
      aria-label="Customer reviews"
      aria-roledescription="carousel"
      className="relative isolate overflow-hidden bg-[#350817] px-5 py-24 text-[#f8f4ed] sm:px-8 sm:py-32 lg:px-16 lg:py-36"
    >
      {/* Background image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/images/brand/customer-reviews-bg.webp')",
        }}
      />

      {/* Burgundy overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(53,8,23,0.92)_0%,rgba(53,8,23,0.82)_50%,rgba(53,8,23,0.92)_100%)]"
      />

      <div className="relative mx-auto max-w-[1000px] text-center">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
          CUSTOMER STORIES
        </p>

        <h2 className="mt-5 font-serif text-4xl leading-tight tracking-[-0.04em] sm:text-5xl lg:text-6xl">
          Words that <span className="italic text-[#e2cdb4]">mean more.</span>
        </h2>

        {/* Review content */}
        <div className="mx-auto mt-14 flex min-h-[260px] max-w-[760px] flex-col items-center justify-center sm:mt-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              initial={{
                opacity: 0,
                y: reduceMotion ? 0 : 12,
              }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: reduceMotion ? 0 : -12,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.45,
                ease: "easeInOut",
              }}
              className="w-full"
            >
              <div
                className="flex justify-center gap-1.5 text-[#e2cdb4]"
                aria-label="5 out of 5 sample stars"
              >
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={15}
                    fill="currentColor"
                    strokeWidth={1}
                  />
                ))}
              </div>

              <blockquote className="mt-8 font-serif text-2xl leading-[1.35] tracking-[-0.02em] text-[#f8f4ed] sm:text-3xl lg:text-4xl">
                “{reviews[activeIndex].quote}”
              </blockquote>

              <div className="mt-9">
                <p className="text-sm font-medium tracking-wide text-[#f8f4ed]">
                  {reviews[activeIndex].name}
                </p>

                <p className="mt-2 font-mono text-[8px] tracking-[0.16em] text-[#d2bea5]">
                  {reviews[activeIndex].detail.toUpperCase()}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Carousel controls */}
        <div className="mt-10 flex items-center justify-center gap-7">
          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous review"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d2bea5]/30 text-[#f1e8d8] transition-colors hover:border-[#e2cdb4] hover:bg-white/10"
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-3">
            {reviews.map((review, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show sample review ${index + 1}`}
                aria-current={activeIndex === index ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeIndex === index
                    ? "w-8 bg-[#e2cdb4]"
                    : "w-1.5 bg-[#f1e8d8]/40 hover:bg-[#f1e8d8]/70"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={showNext}
            aria-label="Next review"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d2bea5]/30 text-[#f1e8d8] transition-colors hover:border-[#e2cdb4] hover:bg-white/10"
          >
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </section>
  );
}
