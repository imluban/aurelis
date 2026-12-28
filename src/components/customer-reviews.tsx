"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type CustomerReview = {
  id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string;
  created_at: string;
};

function formatReviewDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

function Stars({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center justify-center gap-1.5 text-[#e2cdb4]"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={15}
          fill={index < rating ? "currentColor" : "none"}
          strokeWidth={1}
        />
      ))}
    </div>
  );
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      const supabase = createClient();

      const { data, error: queryError } = await supabase
        .from("product_reviews")
        .select("id, reviewer_name, rating, title, body, created_at")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(8);

      if (!active) return;

      if (queryError) {
        console.error("Unable to load homepage reviews:", queryError);
        setError(true);
        setReviews([]);
      } else {
        setReviews((data ?? []) as CustomerReview[]);
      }

      setLoading(false);
    }

    loadReviews();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reviews.length < 2 || reduceMotion) return;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, 5500);

    return () => window.clearInterval(interval);
  }, [reviews.length, reduceMotion]);

  const showPrevious = () => {
    setActiveIndex(
      (current) => (current - 1 + reviews.length) % reviews.length,
    );
  };

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % reviews.length);
  };

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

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

        {loading ? (
          <div className="mx-auto mt-16 flex min-h-[260px] max-w-[760px] flex-col items-center justify-center">
            <div className="h-4 w-28 animate-pulse rounded-full bg-[#f1e8d8]/20" />
            <div className="mt-10 h-8 w-3/4 animate-pulse rounded-lg bg-[#f1e8d8]/15" />
            <div className="mt-4 h-8 w-1/2 animate-pulse rounded-lg bg-[#f1e8d8]/15" />
            <div className="mt-10 h-3 w-24 animate-pulse rounded-full bg-[#f1e8d8]/20" />
          </div>
        ) : error ? (
          <div className="mx-auto mt-14 max-w-[600px] py-16">
            <p className="font-serif text-2xl text-[#f8f4ed]">
              Stories are taking a moment.
            </p>
            <p className="mt-4 text-sm leading-7 text-[#d2bea5]">
              Customer experiences will be available here soon.
            </p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="mx-auto mt-14 max-w-[600px] py-14">
            <div className="mb-6 flex justify-center">
              <Stars rating={5} />
            </div>

            <h3 className="font-serif text-2xl text-[#f8f4ed] sm:text-3xl">
              Every experience has a story.
            </h3>

            <p className="mt-4 text-sm leading-7 text-[#d2bea5]">
              Be among the first to share yours. Approved customer reviews will
              find their place here.
            </p>

            <Link
              href="/review"
              className="mt-8 inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#e2cdb4] bg-[#470d20] px-7 py-3 font-mono text-[9px] font-medium tracking-[0.13em] text-[#f8f4ed] transition-all duration-300 hover:border-[#f1e8d8] hover:bg-[#64152f] hover:text-[#f8f4ed] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e2cdb4]"
            >
              WRITE A REVIEW
            </Link>
          </div>
        ) : (
          <>
            <div className="mx-auto mt-14 flex min-h-[260px] max-w-[760px] flex-col items-center justify-center sm:mt-16">
              <AnimatePresence mode="wait">
                <motion.div
                  key={reviews[activeIndex].id}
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
                  <Stars rating={reviews[activeIndex].rating} />

                  {reviews[activeIndex].title && (
                    <h3 className="mt-7 font-serif text-xl text-[#e2cdb4] sm:text-2xl">
                      {reviews[activeIndex].title}
                    </h3>
                  )}

                  <blockquote className="mt-6 font-serif text-2xl leading-[1.35] tracking-[-0.02em] text-[#f8f4ed] sm:text-3xl lg:text-4xl">
                    “{reviews[activeIndex].body}”
                  </blockquote>

                  <div className="mt-9">
                    <p className="text-sm font-medium tracking-wide text-[#f8f4ed]">
                      {reviews[activeIndex].reviewer_name}
                    </p>

                    <p className="mt-2 font-mono text-[8px] tracking-[0.16em] text-[#d2bea5]">
                      VERIFIED CUSTOMER REVIEW
                    </p>

                    <p className="mt-2 text-[10px] text-[#d2bea5]/75">
                      {formatReviewDate(reviews[activeIndex].created_at)}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex flex-col items-center gap-5">
              <p className="font-mono text-[9px] tracking-[0.12em] text-[#d2bea5]">
                {averageRating.toFixed(1)} / 5 AVERAGE CUSTOMER RATING
              </p>

              {reviews.length > 1 && (
                <div className="flex items-center justify-center gap-7">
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
                        key={review.id}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        aria-label={`Show customer review ${index + 1}`}
                        aria-current={
                          activeIndex === index ? "true" : undefined
                        }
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
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
