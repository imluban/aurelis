"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  LogOut,
  MessageSquare,
  RefreshCw,
  Star,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ReviewStatus = "pending" | "approved" | "rejected" | "all";

type AdminReview = {
  id: string;
  order_id: string;
  order_item_id: string;
  product_id: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

const filters: { label: string; value: ReviewStatus }[] = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All reviews", value: "all" },
];

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={14}
          className={
            index < rating ? "fill-[#8b6d35] text-[#8b6d35]" : "text-[#d2bea5]"
          }
        />
      ))}
      <span className="ml-2 font-mono text-[10px] text-[#79534f]">
        {rating}/5
      </span>
    </div>
  );
}

export default function AdminReviewsPage() {
  const router = useRouter();

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadReviews = useCallback(async () => {
    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    setLoading(true);
    setError("");

    if (authError || !user) {
      router.replace("/admin/login");
      return;
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || !admin) {
      await supabase.auth.signOut();
      router.replace("/admin/login?error=unauthorized");
      return;
    }

    setAuthorized(true);
    setAdminEmail(user.email ?? "Administrator");

    const { data, error: queryError } = await supabase.rpc(
      "admin_list_product_reviews",
      { p_status: status },
    );

    if (queryError) {
      console.error("Unable to load reviews:", queryError);
      setError("We couldn't load the reviews. Please try again.");
      setReviews([]);
    } else {
      setReviews((data ?? []) as AdminReview[]);
    }

    setLoading(false);
  }, [router, status]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadReviews();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadReviews]);

  async function moderateReview(
    reviewId: string,
    newStatus: "approved" | "rejected",
  ) {
    setActionId(reviewId);
    setError("");
    setMessage("");

    const supabase = createClient();

    const { error: moderationError } = await supabase.rpc(
      "moderate_product_review",
      {
        p_review_id: reviewId,
        p_status: newStatus,
      },
    );

    if (moderationError) {
      console.error("Review moderation failed:", moderationError);
      setError(
        moderationError.message ||
          "The review could not be updated. Please try again.",
      );
      setActionId(null);
      return;
    }

    setMessage(
      newStatus === "approved"
        ? "Review approved and published."
        : "Review rejected.",
    );

    await loadReviews();
    setActionId(null);
  }

  async function handleSignOut() {
    setSigningOut(true);

    const supabase = createClient();
    await supabase.auth.signOut();

    router.replace("/admin/login");
    router.refresh();
  }

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f4ed]">
        <p className="font-mono text-[10px] tracking-[0.2em] text-[#79534f]">
          VERIFYING ADMIN ACCESS...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#350817]">
      <header className="border-b border-[#470d20]/10 bg-[#350817] text-[#f1e8d8]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/admin" className="font-serif text-3xl tracking-[0.15em]">
            AURELIS
          </Link>

          <div className="flex items-center gap-5">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-2 text-xs text-[#f1e8d8]/70 transition-colors hover:text-[#d2bea5] sm:flex"
            >
              View storefront <ExternalLink size={13} />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex items-center gap-2 rounded-xl border border-[#b9a58a]/30 px-4 py-2.5 font-mono text-[10px] tracking-wider text-[#f1e8d8] transition-colors hover:bg-[#64152f] disabled:opacity-50"
            >
              <LogOut size={14} />
              {signingOut ? "SIGNING OUT..." : "SIGN OUT"}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10 lg:py-14">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-lg font-mono text-[10px] tracking-[0.14em] text-[#8b6d66] transition-colors hover:text-[#470d20]"
        >
          <ArrowLeft size={14} />
          ADMIN OVERVIEW
        </Link>

        <div className="mt-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#9b806b]">
              AURELIS / CUSTOMER EXPERIENCES
            </p>
            <h1 className="mt-4 font-serif text-5xl sm:text-6xl">
              Reviews<span className="italic">.</span>
            </h1>
            <p className="mt-3 text-sm text-[#350817]/65">
              Review, approve and manage customer feedback.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-right font-mono text-[9px] text-[#350817]/60 sm:block">
              SIGNED IN AS
              <span className="mt-1 block">{adminEmail}</span>
            </span>

            <button
              type="button"
              onClick={() => loadReviews()}
              disabled={loading}
              className="flex h-11 items-center gap-2 rounded-xl border border-[#470d20]/20 px-4 font-mono text-[9px] tracking-[0.12em] transition-colors hover:bg-[#efe6d8] disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              REFRESH
            </button>
          </div>
        </div>

        <section className="mt-10">
          <div className="flex flex-wrap gap-2 border-b border-[#470d20]/15 pb-4">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setMessage("");
                  setError("");
                }}
                className={`rounded-xl px-4 py-3 font-mono text-[9px] tracking-[0.12em] transition-colors ${
                  status === filter.value
                    ? "bg-[#470d20] text-[#f1e8d8]"
                    : "border border-[#470d20]/15 text-[#79534f] hover:bg-[#efe6d8]"
                }`}
              >
                {filter.label.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <p className="font-mono text-[10px] tracking-[0.13em] text-[#9b806b]">
              {status.toUpperCase()} REVIEWS
            </p>
            {!loading && (
              <p className="text-xs text-[#79534f]">
                {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </p>
            )}
          </div>
        </section>

        {message && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-[#71866b]/30 bg-[#71866b]/10 px-5 py-4 text-sm text-[#40583d]"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#a65c52]/30 bg-[#a65c52]/10 px-5 py-4 text-sm text-[#8b4038]"
          >
            {error}
          </div>
        )}

        <section className="mt-6 space-y-5">
          {loading ? (
            <div className="rounded-2xl border border-[#470d20]/10 bg-white/60 px-6 py-16 text-center">
              <RefreshCw
                size={20}
                className="mx-auto animate-spin text-[#9b806b]"
              />
              <p className="mt-4 font-mono text-[10px] tracking-[0.15em] text-[#79534f]">
                LOADING REVIEWS...
              </p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-[#470d20]/10 bg-white/60 px-6 py-16 text-center">
              <MessageSquare
                size={25}
                strokeWidth={1.3}
                className="mx-auto text-[#9b806b]"
              />
              <h2 className="mt-5 font-serif text-2xl">
                No {status === "all" ? "" : status} reviews yet.
              </h2>
              <p className="mt-2 text-sm text-[#350817]/65">
                Reviews will appear here when customers submit them.
              </p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-[#470d20]/10 bg-white/65 p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8"
              >
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-2xl text-[#470d20]">
                        {review.reviewer_name}
                      </h2>

                      <span
                        className={`rounded-full border px-3 py-1 font-mono text-[8px] tracking-[0.12em] ${
                          review.status === "approved"
                            ? "border-[#71866b]/35 bg-[#71866b]/10 text-[#52694d]"
                            : review.status === "rejected"
                              ? "border-[#a65c52]/30 bg-[#a65c52]/10 text-[#984c43]"
                              : "border-[#b9a58a]/50 bg-[#f1e8d8] text-[#79534f]"
                        }`}
                      >
                        {review.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-3">
                      <ReviewStars rating={review.rating} />
                    </div>
                  </div>

                  <p className="font-mono text-[9px] text-[#9b806b]">
                    {formatDate(review.created_at)}
                  </p>
                </div>

                {review.title && (
                  <h3 className="mt-6 font-serif text-xl text-[#470d20]">
                    {review.title}
                  </h3>
                )}

                <p className="mt-3 max-w-4xl whitespace-pre-line text-sm leading-8 text-[#65594f]">
                  {review.body}
                </p>

                <div className="mt-6 grid gap-3 rounded-xl border-t border-[#470d20]/10 pt-5 text-[10px] text-[#8b6d66] sm:grid-cols-2">
                  <p className="break-all">
                    <span className="font-mono tracking-[0.1em]">
                      PRODUCT ID
                    </span>
                    <span className="mt-1 block text-[#470d20]">
                      {review.product_id}
                    </span>
                  </p>

                  <p className="break-all">
                    <span className="font-mono tracking-[0.1em]">ORDER ID</span>
                    <span className="mt-1 block text-[#470d20]">
                      {review.order_id}
                    </span>
                  </p>
                </div>

                {review.status === "pending" && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => moderateReview(review.id, "approved")}
                      disabled={actionId !== null}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-[#470d20] px-5 py-3 font-mono text-[9px] tracking-[0.12em] text-[#f1e8d8] transition-colors hover:bg-[#64152f] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Check size={14} />
                      {actionId === review.id
                        ? "PROCESSING..."
                        : "APPROVE REVIEW"}
                    </button>

                    <button
                      type="button"
                      onClick={() => moderateReview(review.id, "rejected")}
                      disabled={actionId !== null}
                      className="flex min-h-11 items-center gap-2 rounded-xl border border-[#a65c52]/40 px-5 py-3 font-mono text-[9px] tracking-[0.12em] text-[#984c43] transition-colors hover:bg-[#a65c52]/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X size={14} />
                      REJECT REVIEW
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>

        <footer className="mt-16 border-t border-[#470d20]/10 pt-6">
          <p className="font-mono text-[9px] tracking-[0.15em] text-[#350817]/50">
            AURELIS ADMINISTRATION · PRIVATE ACCESS
          </p>
        </footer>
      </div>
    </main>
  );
}
