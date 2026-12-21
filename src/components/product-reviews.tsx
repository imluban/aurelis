"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ProductReview = {
  id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string;
  created_at: string;
};

type ProductReviewsProps = {
  productId: string;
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
      className="flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={14}
          strokeWidth={1.5}
          className={
            index < rating ? "fill-[#d2bea5] text-[#d2bea5]" : "text-[#8b6d66]"
          }
        />
      ))}
    </div>
  );
}

export default function ProductReviews({ productId }: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      setLoading(true);
      setError(false);

      const supabase = createClient();

      const { data, error: queryError } = await supabase
        .from("product_reviews")
        .select("id, reviewer_name, rating, title, body, created_at")
        .eq("product_id", productId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (!active) return;

      if (queryError) {
        console.error("Unable to load product reviews:", queryError);
        setError(true);
        setReviews([]);
      } else {
        setReviews((data ?? []) as ProductReview[]);
      }

      setLoading(false);
    }

    loadReviews();

    return () => {
      active = false;
    };
  }, [productId]);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  return (
    <section
      id="customer-reviews"
      className="border-t border-[#d2bea5]/20 bg-[#350817] px-5 py-16 text-[#f1e8d8] sm:px-8 lg:px-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        {/* SECTION HEADING */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2bea5]">
              Customer experiences
            </p>

            <h2 className="font-serif text-3xl text-[#f1e8d8] sm:text-4xl">
              Reviews & impressions
            </h2>

            <p className="mt-3 max-w-md text-sm leading-7 text-[#c4ad9e]">
              Honest thoughts from customers who have experienced this piece.
            </p>
          </div>

          {!loading && !error && reviews.length > 0 && (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-serif text-3xl text-[#f1e8d8]">
                  {averageRating.toFixed(1)}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#d2bea5]">
                  {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>

              <div className="h-10 w-px bg-[#d2bea5]/25" />

              <div>
                <Stars rating={Math.round(averageRating)} />
                <p className="mt-1 text-[10px] text-[#c4ad9e]">
                  Average rating
                </p>
              </div>
            </div>
          )}
        </div>

        {/* LOADING */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="min-h-48 animate-pulse border border-[#d2bea5]/20 bg-[#470d20] p-7"
              >
                <div className="mb-5 h-3 w-24 bg-[#d2bea5]/20" />
                <div className="mb-3 h-4 w-2/3 bg-[#d2bea5]/20" />
                <div className="h-3 w-full bg-[#d2bea5]/20" />
                <div className="mt-2 h-3 w-4/5 bg-[#d2bea5]/20" />
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="border border-[#d2bea5]/20 bg-[#470d20] px-6 py-10 text-center text-sm text-[#c4ad9e]">
            Reviews are temporarily unavailable. Please try again later.
          </p>
        ) : reviews.length === 0 ? (
          <div className="border border-[#d2bea5]/20 bg-[#470d20] px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#64152f]">
              <Star size={19} className="text-[#d2bea5]" />
            </div>

            <h3 className="font-serif text-xl text-[#f1e8d8]">
              Be the first to share your thoughts
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[#c4ad9e]">
              Customer reviews will appear here after they have been approved.
            </p>
          </div>
        ) : (
          /* REVIEW CARDS */
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex flex-col border border-[#d2bea5]/20 bg-[#470d20] p-6 sm:p-7"
              >
                <Stars rating={review.rating} />

                {review.title && (
                  <h3 className="mt-5 font-serif text-lg text-[#f1e8d8]">
                    {review.title}
                  </h3>
                )}

                <p className="mt-3 flex-1 whitespace-pre-line text-sm leading-7 text-[#e0cfc0]">
                  {review.body}
                </p>

                <div className="mt-7 border-t border-[#d2bea5]/20 pt-4">
                  <p className="text-xs font-semibold text-[#f1e8d8]">
                    {review.reviewer_name}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#d2bea5]">
                    {formatReviewDate(review.created_at)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
