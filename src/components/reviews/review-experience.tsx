"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  Star,
} from "lucide-react";

type ReviewItem = {
  orderItemId: string;
  productId: string | null;
  productName: string;
  productImageUrl: string | null;
};

type ReviewDraft = {
  rating: number;
  title: string;
  body: string;
};

type RewardCode = {
  id: string;
  code: string;
  cycle_number: number;
  issued_at: string;
  redeemed_at: string | null;
};

const emptyDraft: ReviewDraft = {
  rating: 5,
  title: "",
  body: "",
};

export default function ReviewExperience() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ReviewDraft>>({});
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [verified, setVerified] = useState(false);

  const [rewardProgress, setRewardProgress] = useState<{
    progressCount: number;
    rewardsEarned: number;
  } | null>(null);

  const [rewardCodes, setRewardCodes] = useState<RewardCode[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [reviewerName, setReviewerName] = useState("");

  function updateDraft(itemId: string, changes: Partial<ReviewDraft>) {
    setDrafts((current) => ({
      ...current,
      [itemId]: {
        ...(current[itemId] ?? emptyDraft),
        ...changes,
      },
    }));
  }

  async function copyRewardCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);

      window.setTimeout(() => {
        setCopiedCode((current) => (current === code ? null : current));
      }, 2000);
    } catch {
      setVerifyError(
        "We couldn't copy the reward code. Please select and copy it manually.",
      );
    }
  }

  async function verifyOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setVerifyError("");
    setVerifyMessage("");
    setItems([]);
    setSubmitted([]);
    setDrafts({});
    setSubmitErrors({});
    setVerified(false);
    setRewardProgress(null);
    setRewardCodes([]);
    setCopiedCode(null);

    setVerifying(true);

    try {
      const response = await fetch("/api/reviews/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim(),
          website,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setVerifyError(
          result.message || "We couldn't verify your order. Please try again.",
        );
        return;
      }

      const eligibleItems: ReviewItem[] = Array.isArray(result.items)
        ? result.items
        : [];

      const validRewardCodes: RewardCode[] = Array.isArray(result.rewardCodes)
        ? result.rewardCodes
        : [];

      setItems(eligibleItems);
      setRewardCodes(validRewardCodes);

      setRewardProgress(
        result.rewardProgress &&
          typeof result.rewardProgress.progressCount === "number"
          ? {
              progressCount: result.rewardProgress.progressCount,
              rewardsEarned: result.rewardProgress.rewardsEarned ?? 0,
            }
          : null,
      );

      setVerified(true);

      if (eligibleItems.length === 0) {
        setVerifyMessage(
          result.message ||
            "No eligible products were found for review. Please check your order details.",
        );
      }
    } catch {
      setVerifyError(
        "We couldn't connect to the review service. Please try again.",
      );
    } finally {
      setVerifying(false);
    }
  }

  async function submitReview(
    event: FormEvent<HTMLFormElement>,
    item: ReviewItem,
  ) {
    event.preventDefault();

    const draft = drafts[item.orderItemId] ?? emptyDraft;

    if (draft.rating < 1 || draft.rating > 5) {
      setSubmitErrors((current) => ({
        ...current,
        [item.orderItemId]: "Please select a star rating.",
      }));
      return;
    }

    if (draft.body.trim().length < 20) {
      setSubmitErrors((current) => ({
        ...current,
        [item.orderItemId]: "Please write at least 20 characters.",
      }));
      return;
    }

    setSubmitting(item.orderItemId);

    setSubmitErrors((current) => ({
      ...current,
      [item.orderItemId]: "",
    }));

    try {
      const response = await fetch("/api/reviews/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim(),
          orderItemId: item.orderItemId,
          reviewerName: reviewerName.trim(),
          rating: draft.rating,
          title: draft.title.trim(),
          body: draft.body.trim(),
          website,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setSubmitErrors((current) => ({
          ...current,
          [item.orderItemId]:
            result.message || "We couldn't submit your review.",
        }));
        return;
      }

      setSubmitted((current) =>
        current.includes(item.orderItemId)
          ? current
          : [...current, item.orderItemId],
      );
    } catch {
      setSubmitErrors((current) => ({
        ...current,
        [item.orderItemId]:
          "We couldn't connect to the review service. Please try again.",
      }));
    } finally {
      setSubmitting(null);
    }
  }

  const completedCount = submitted.length;
  const remainingCount = items.length - completedCount;
  const availableRewardCodes = rewardCodes.filter(
    (reward) => !reward.redeemed_at,
  );
  const redeemedRewardCodes = rewardCodes.filter((reward) =>
    Boolean(reward.redeemed_at),
  );

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      {/* Editorial introduction */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pb-20 pt-32 text-[#f8f4ed] sm:px-8 sm:pb-24 sm:pt-36 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full border border-[#d2bea5]/10 sm:h-[600px] sm:w-[600px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-[290px] w-[290px] rounded-full border border-[#d2bea5]/10 sm:h-[460px] sm:w-[460px]"
        />

        <div className="relative mx-auto max-w-[1000px] text-center">
          <p className="font-mono text-[10px] tracking-[0.24em] text-[#d2bea5]">
            THE AURELIS EXPERIENCE
          </p>

          <h1 className="mt-6 font-display text-5xl font-medium leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            Your experience,
            <br />
            <span className="italic text-[#d2bea5]">your words.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-[540px] text-sm leading-7 text-[#f1e8d8]/75 sm:text-base">
            Every considered detail deserves an honest story. Share your
            experience with the products you purchased from AURELIS.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[10px] tracking-[0.13em] text-[#d2bea5]">
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} />
              VERIFIED PURCHASES
            </span>
            <span className="flex items-center gap-2">
              <LockKeyhole size={13} />
              PRIVATE ORDER DETAILS
            </span>
          </div>
        </div>
      </section>

      {/* Review workflow */}
      <section className="px-5 py-16 sm:px-8 sm:py-20 lg:px-16">
        <div className="mx-auto mb-12 max-w-[620px] rounded-2xl border border-[#470d20]/10 bg-white/70 px-6 py-8 text-center shadow-[0_15px_50px_rgba(53,8,23,0.04)] sm:px-10">
          <p className="font-mono text-[9px] tracking-[0.22em] text-[#9b806b]">
            THE AURELIS REWARD CIRCLE
          </p>

          <h2 className="mt-3 font-display text-3xl tracking-[-0.035em]">
            Five reviews. A little something extra.
          </h2>

          <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-[#76645d]">
            Every approved review fills one circle. Complete all five to earn a
            reward.
          </p>

          <div
            className="mt-7 flex items-center justify-center gap-3 sm:gap-4"
            aria-label={
              verified && rewardProgress
                ? `${rewardProgress.progressCount} of 5 approved reviews`
                : "Five reward circles"
            }
          >
            {Array.from({ length: 5 }).map((_, index) => {
              const filled =
                verified &&
                rewardProgress !== null &&
                index < rewardProgress.progressCount;

              return (
                <div
                  key={index}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors sm:h-13 sm:w-13 ${
                    filled
                      ? "border-[#470d20] bg-[#470d20] text-[#f1e8d8]"
                      : "border-[#b9a58a]/60 bg-transparent text-[#b9a58a]"
                  }`}
                >
                  {filled ? (
                    <Star size={17} fill="currentColor" strokeWidth={1.3} />
                  ) : (
                    <span className="font-mono text-xs">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {verified && rewardProgress && (
            <div className="mt-6">
              <p className="font-mono text-xs tracking-[0.12em]">
                {rewardProgress.progressCount} / 5 APPROVED REVIEWS
              </p>

              <p className="mt-2 text-[11px] text-[#76645d]">
                {rewardProgress.progressCount === 0
                  ? "Your next approved review will begin filling your reward circle."
                  : `${5 - rewardProgress.progressCount} more approved ${
                      5 - rewardProgress.progressCount === 1
                        ? "review"
                        : "reviews"
                    } until your next reward.`}
              </p>

              {rewardProgress.rewardsEarned > 0 && (
                <p className="mt-2 text-[10px] tracking-[0.08em] text-[#9b806b]">
                  REWARDS EARNED: {rewardProgress.rewardsEarned}
                </p>
              )}
            </div>
          )}

          {!verified && (
            <p className="mt-6 text-[10px] leading-5 text-[#9b806b]">
              Verify your order to see your personal reward progress.
            </p>
          )}
        </div>

        <div className="mx-auto max-w-[900px]">
          {!verified && (
            <div className="mx-auto max-w-[620px]">
              <div className="mb-9 text-center">
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#9b806b]">
                  STEP 01 — ORDER VERIFICATION
                </p>

                <h2 className="mt-4 font-display text-3xl tracking-[-0.035em] sm:text-4xl">
                  Find your purchase.
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#76645d]">
                  Enter the order number and email address used at checkout.
                </p>
              </div>

              <form
                onSubmit={verifyOrder}
                className="rounded-2xl border border-[#470d20]/10 bg-white/70 p-6 shadow-[0_20px_70px_rgba(53,8,23,0.05)] sm:p-10"
              >
                <div className="space-y-6">
                  <div>
                    <label
                      htmlFor="review-order-number"
                      className="mb-2 block text-[11px] font-semibold tracking-[0.08em]"
                    >
                      ORDER NUMBER
                    </label>
                    <input
                      id="review-order-number"
                      value={orderNumber}
                      onChange={(event) => setOrderNumber(event.target.value)}
                      placeholder="e.g. AUR-2026-0001"
                      maxLength={100}
                      required
                      autoComplete="off"
                      className="h-13 w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 text-sm text-[#470d20] outline-none transition placeholder:text-[#9b9188] focus:border-[#470d20]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-email"
                      className="mb-2 block text-[11px] font-semibold tracking-[0.08em]"
                    >
                      CHECKOUT EMAIL
                    </label>
                    <input
                      id="review-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="The email used for your order"
                      maxLength={254}
                      required
                      autoComplete="email"
                      className="h-13 w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 text-sm text-[#470d20] outline-none transition placeholder:text-[#9b9188] focus:border-[#470d20]"
                    />
                  </div>

                  {/* Honeypot field */}
                  <div
                    aria-hidden="true"
                    className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden"
                  >
                    <label htmlFor="review-website">Website</label>
                    <input
                      id="review-website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(event) => setWebsite(event.target.value)}
                    />
                  </div>

                  {verifyError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                    >
                      {verifyError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verifying}
                    className="flex min-h-13 w-full items-center justify-center gap-3 rounded-full bg-[#470d20] px-6 py-4 text-[11px] font-semibold tracking-[0.15em] text-[#f8f4ed] transition hover:bg-[#64152f] disabled:cursor-wait disabled:opacity-60"
                  >
                    {verifying ? "VERIFYING YOUR ORDER..." : "FIND MY PURCHASE"}
                    {!verifying && <ArrowRight size={15} />}
                  </button>
                </div>

                <p className="mt-6 flex items-center justify-center gap-2 text-center text-[11px] leading-5 text-[#8b7b70]">
                  <LockKeyhole size={12} />
                  Only delivered orders are eligible for reviews.
                </p>
              </form>
            </div>
          )}

          {verified && (
            <div>
              <div className="mb-10 flex flex-col justify-between gap-5 border-b border-[#470d20]/15 pb-7 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#9b806b]">
                    STEP 02 — YOUR PURCHASES
                  </p>
                  <h2 className="mt-3 font-display text-3xl tracking-[-0.035em] sm:text-4xl">
                    {items.length > 0
                      ? "Share your experience."
                      : "No reviews available."}
                  </h2>
                  <p className="mt-3 text-xs text-[#76645d]">
                    Order {orderNumber}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setVerified(false);
                    setItems([]);
                    setSubmitted([]);
                    setRewardProgress(null);
                    setRewardCodes([]);
                    setCopiedCode(null);
                    setVerifyMessage("");
                    setVerifyError("");
                  }}
                  className="self-start rounded-full border border-[#470d20]/20 px-5 py-2.5 text-[10px] font-semibold tracking-[0.12em] transition hover:border-[#470d20] hover:bg-[#eee5d8] sm:self-auto"
                >
                  USE ANOTHER ORDER
                </button>
              </div>

              {/* Reward codes */}
              {rewardCodes.length > 0 && (
                <section className="mb-10 rounded-2xl border border-[#b9a58a]/40 bg-white/80 p-6 shadow-[0_15px_50px_rgba(53,8,23,0.04)] sm:p-8">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eee5d8] text-[#470d20]">
                      <Star size={18} />
                    </div>

                    <div>
                      <p className="font-mono text-[9px] tracking-[0.18em] text-[#9b806b]">
                        YOUR AURELIS REWARDS
                      </p>
                      <h3 className="mt-1 font-display text-2xl">
                        Your reward codes.
                      </h3>
                      <p className="mt-2 text-xs leading-6 text-[#76645d]">
                        Each reward gives you 30% off your product subtotal.
                        Delivery charges are excluded.
                      </p>
                    </div>
                  </div>

                  {availableRewardCodes.length > 0 && (
                    <div className="mt-6 space-y-3">
                      {availableRewardCodes.map((reward) => (
                        <div
                          key={reward.id}
                          className="flex flex-col gap-4 rounded-xl border border-[#470d20]/10 bg-[#f8f4ed] p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-[#470d20] px-2.5 py-1 text-[9px] font-semibold tracking-[0.1em] text-[#f8f4ed]">
                                30% OFF
                              </span>
                              <span className="text-[9px] tracking-[0.1em] text-[#8b7b70]">
                                REWARD #{reward.cycle_number}
                              </span>
                            </div>

                            <p className="mt-3 font-mono text-lg font-semibold tracking-[0.12em]">
                              {reward.code}
                            </p>

                            <p className="mt-1 text-[10px] text-[#8b7b70]">
                              Issued{" "}
                              {new Date(reward.issued_at).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                },
                              )}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => copyRewardCode(reward.code)}
                            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#470d20] px-5 py-3 text-[10px] font-semibold tracking-[0.12em] text-[#f8f4ed] transition hover:bg-[#64152f]"
                          >
                            {copiedCode === reward.code ? (
                              <>
                                <Check size={14} />
                                COPIED
                              </>
                            ) : (
                              <>
                                <Copy size={14} />
                                COPY CODE
                              </>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {redeemedRewardCodes.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-3 font-mono text-[9px] tracking-[0.16em] text-[#9b806b]">
                        PREVIOUSLY REDEEMED
                      </p>

                      <div className="space-y-2">
                        {redeemedRewardCodes.map((reward) => (
                          <div
                            key={reward.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#470d20]/10 bg-[#eee5d8]/60 px-4 py-3"
                          >
                            <div>
                              <p className="font-mono text-sm tracking-[0.1em] text-[#76645d] line-through">
                                {reward.code}
                              </p>
                              <p className="mt-1 text-[9px] text-[#8b7b70]">
                                Reward #{reward.cycle_number}
                              </p>
                            </div>

                            <span className="rounded-full bg-[#e3d8c9] px-3 py-1.5 text-[9px] font-semibold tracking-[0.1em] text-[#76645d]">
                              REDEEMED
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {availableRewardCodes.length === 0 && (
                    <p className="mt-5 rounded-xl bg-[#eee5d8] px-4 py-3 text-xs leading-6 text-[#76645d]">
                      You don&apos;t have an unused reward code at the moment.
                      Keep sharing your experiences to earn your next reward.
                    </p>
                  )}
                </section>
              )}

              {verifyMessage && (
                <div className="rounded-2xl border border-[#470d20]/10 bg-white/70 px-6 py-8 text-center">
                  <PackageCheck
                    size={28}
                    strokeWidth={1.2}
                    className="mx-auto text-[#9b806b]"
                  />
                  <p className="mt-4 text-sm leading-6 text-[#76645d]">
                    {verifyMessage}
                  </p>
                </div>
              )}

              {items.length > 0 && (
                <>
                  <div className="mb-8 flex items-center justify-between rounded-xl bg-[#eee5d8] px-5 py-4">
                    <span className="text-[10px] font-semibold tracking-[0.12em]">
                      REVIEWS SUBMITTED
                    </span>
                    <span className="font-mono text-xs">
                      {completedCount} / {items.length}
                    </span>
                  </div>

                  <div className="space-y-7">
                    {items.map((item, index) => {
                      const draft = drafts[item.orderItemId] ?? emptyDraft;
                      const isSubmitted = submitted.includes(item.orderItemId);
                      const isSubmitting = submitting === item.orderItemId;
                      const error = submitErrors[item.orderItemId];

                      return (
                        <article
                          key={item.orderItemId}
                          className="rounded-2xl border border-[#470d20]/10 bg-white/75 p-5 sm:p-8"
                        >
                          <div className="flex flex-col gap-6 sm:flex-row">
                            <div className="flex shrink-0 items-center gap-4 sm:block">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#470d20] font-mono text-xs text-[#f8f4ed]">
                                {String(index + 1).padStart(2, "0")}
                              </div>

                              {item.productImageUrl ? (
                                <Image
                                  src={item.productImageUrl}
                                  alt={item.productName}
                                  width={144}
                                  height={144}
                                  unoptimized
                                  className="h-20 w-20 rounded-xl object-cover sm:mt-4 sm:h-36 sm:w-36"
                                />
                              ) : (
                                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-[#eee5d8] sm:mt-4 sm:h-36 sm:w-36">
                                  <PackageCheck
                                    size={26}
                                    className="text-[#9b806b]"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[9px] tracking-[0.16em] text-[#9b806b]">
                                PURCHASED PRODUCT
                              </p>
                              <h3 className="mt-2 font-display text-2xl leading-tight tracking-[-0.025em]">
                                {item.productName}
                              </h3>

                              {isSubmitted ? (
                                <div className="mt-7 rounded-xl border border-green-200 bg-green-50 p-5">
                                  <div className="flex items-center gap-2 text-green-800">
                                    <CheckCircle2 size={18} />
                                    <span className="text-sm font-semibold">
                                      Review submitted
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-5 text-green-800/80">
                                    Thank you for sharing your experience. Your
                                    review is awaiting approval.
                                  </p>
                                </div>
                              ) : (
                                <form
                                  onSubmit={(event) =>
                                    submitReview(event, item)
                                  }
                                  className="mt-7 space-y-5"
                                >
                                  <div>
                                    <label className="mb-3 block text-[10px] font-semibold tracking-[0.12em]">
                                      YOUR RATING
                                    </label>

                                    <div className="flex gap-2">
                                      {Array.from({ length: 5 }).map(
                                        (_, starIndex) => {
                                          const value = starIndex + 1;
                                          const active = value <= draft.rating;

                                          return (
                                            <button
                                              key={value}
                                              type="button"
                                              aria-label={`${value} star${value === 1 ? "" : "s"}`}
                                              aria-pressed={
                                                draft.rating === value
                                              }
                                              onClick={() =>
                                                updateDraft(item.orderItemId, {
                                                  rating: value,
                                                })
                                              }
                                              className="rounded-lg p-1 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#470d20]"
                                            >
                                              <Star
                                                size={23}
                                                strokeWidth={1.5}
                                                fill={
                                                  active
                                                    ? "#a9824e"
                                                    : "transparent"
                                                }
                                                color={
                                                  active ? "#a9824e" : "#b9a58a"
                                                }
                                              />
                                            </button>
                                          );
                                        },
                                      )}
                                    </div>
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`review-name-${item.orderItemId}`}
                                      className="mb-2 block text-[10px] font-semibold tracking-[0.12em]"
                                    >
                                      YOUR NAME
                                    </label>
                                    <input
                                      id={`review-name-${item.orderItemId}`}
                                      value={reviewerName}
                                      onChange={(event) =>
                                        setReviewerName(event.target.value)
                                      }
                                      placeholder="Your name"
                                      minLength={2}
                                      maxLength={100}
                                      required
                                      className="h-12 w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 text-sm outline-none focus:border-[#470d20]"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`review-title-${item.orderItemId}`}
                                      className="mb-2 block text-[10px] font-semibold tracking-[0.12em]"
                                    >
                                      REVIEW TITLE{" "}
                                      <span className="font-normal text-[#9b806b]">
                                        (OPTIONAL)
                                      </span>
                                    </label>
                                    <input
                                      id={`review-title-${item.orderItemId}`}
                                      value={draft.title}
                                      onChange={(event) =>
                                        updateDraft(item.orderItemId, {
                                          title: event.target.value,
                                        })
                                      }
                                      placeholder="Sum up your experience"
                                      maxLength={150}
                                      className="h-12 w-full rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] px-4 text-sm outline-none focus:border-[#470d20]"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`review-body-${item.orderItemId}`}
                                      className="mb-2 block text-[10px] font-semibold tracking-[0.12em]"
                                    >
                                      YOUR REVIEW
                                    </label>
                                    <textarea
                                      id={`review-body-${item.orderItemId}`}
                                      value={draft.body}
                                      onChange={(event) =>
                                        updateDraft(item.orderItemId, {
                                          body: event.target.value,
                                        })
                                      }
                                      placeholder="Tell us what you liked, how the product worked for you, or anything future customers should know..."
                                      minLength={20}
                                      maxLength={3000}
                                      rows={5}
                                      required
                                      className="w-full resize-y rounded-xl border border-[#470d20]/15 bg-[#f8f4ed] p-4 text-sm leading-6 outline-none focus:border-[#470d20]"
                                    />
                                    <p className="mt-2 text-right font-mono text-[10px] text-[#9b806b]">
                                      {draft.body.length} / 3000
                                    </p>
                                  </div>

                                  {error && (
                                    <p
                                      role="alert"
                                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-800"
                                    >
                                      {error}
                                    </p>
                                  )}

                                  <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[#470d20] px-5 py-3 text-[10px] font-semibold tracking-[0.14em] text-[#f8f4ed] transition hover:bg-[#64152f] disabled:opacity-60 sm:w-auto sm:min-w-[210px]"
                                  >
                                    {isSubmitting
                                      ? "SUBMITTING..."
                                      : "SUBMIT YOUR REVIEW"}
                                    {!isSubmitting && <ArrowRight size={14} />}
                                  </button>
                                </form>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {remainingCount === 0 && (
                    <div className="mt-10 rounded-2xl bg-[#350817] px-6 py-10 text-center text-[#f8f4ed] sm:px-10">
                      <CheckCircle2
                        size={32}
                        className="mx-auto text-[#d2bea5]"
                        strokeWidth={1.3}
                      />
                      <h3 className="mt-5 font-display text-3xl">
                        Thank you for sharing.
                      </h3>
                      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#f1e8d8]/75">
                        Your reviews have been submitted successfully and are
                        now awaiting our team&apos;s approval. Your reward
                        progress will update as reviews are approved.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Trust note */}
      <section className="border-t border-[#470d20]/10 bg-[#f1e8d8] px-5 py-12 sm:px-8">
        <div className="mx-auto flex max-w-[760px] flex-col items-center text-center">
          <ShieldCheck size={23} strokeWidth={1.2} />
          <p className="mt-4 font-display text-2xl">Every voice matters.</p>
          <p className="mt-2 max-w-lg text-xs leading-6 text-[#76645d]">
            Reviews are checked by our team before appearing publicly. Only
            verified purchases can contribute to your AURELIS reward progress.
          </p>
        </div>
      </section>
    </main>
  );
}
