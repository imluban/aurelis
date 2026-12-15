import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { consumeReviewRateLimit } from "@/lib/reviews/rate-limit";

const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW = 15 * 60;

type SubmitReviewRequest = {
  orderNumber?: unknown;
  email?: unknown;
  orderItemId?: unknown;
  reviewerName?: unknown;
  rating?: unknown;
  title?: unknown;
  body?: unknown;
  website?: unknown;
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  retryAfterSeconds?: number,
) {
  const headers = new Headers({
    "Cache-Control": "no-store",
  });

  if (retryAfterSeconds !== undefined) {
    headers.set("Retry-After", String(retryAfterSeconds));
  }

  return NextResponse.json(body, { status, headers });
}

function getClientIp(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    const ip = forwardedFor.split(",")[0]?.trim();

    if (ip) return ip;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();

  if (realIp) return realIp;

  if (process.env.NODE_ENV !== "production") {
    return "development-local";
  }

  return null;
}

function isValidEmail(email: string) {
  return (
    email.length >= 5 &&
    email.length <= 254 &&
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)
  );
}

export async function POST(request: Request) {
  try {
    // ---------------------------------------------------------
    // 1. Rate limit the visitor IP.
    // ---------------------------------------------------------

    const ip = getClientIp(request);

    if (!ip) {
      return jsonResponse(
        {
          success: false,
          message: "We couldn't process your request. Please try again later.",
        },
        503,
      );
    }

    const ipLimit = await consumeReviewRateLimit(
      `reviews:submit:ip:${ip}`,
      RATE_LIMIT,
      RATE_LIMIT_WINDOW,
    );

    if (!ipLimit.allowed) {
      return jsonResponse(
        {
          success: false,
          message: "Too many attempts. Please try again later.",
        },
        429,
        ipLimit.retryAfterSeconds,
      );
    }

    // ---------------------------------------------------------
    // 2. Parse request body.
    // ---------------------------------------------------------

    let body: SubmitReviewRequest;

    try {
      body = (await request.json()) as SubmitReviewRequest;
    } catch {
      return jsonResponse(
        {
          success: false,
          message: "Please provide valid review details.",
        },
        400,
      );
    }

    // Honeypot: silently accept bot submissions.
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return jsonResponse({
        success: true,
        message: "Thank you. Your review has been submitted for approval.",
      });
    }

    const orderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    const orderItemId =
      typeof body.orderItemId === "string" ? body.orderItemId.trim() : "";

    // ---------------------------------------------------------
    // 3. Rate limit the order/email combination.
    // ---------------------------------------------------------

    if (
      orderNumber.length > 0 &&
      orderNumber.length <= 100 &&
      email.length > 0 &&
      email.length <= 254
    ) {
      const accountLimit = await consumeReviewRateLimit(
        `reviews:submit:order-email:${orderNumber}:${email}`,
        RATE_LIMIT,
        RATE_LIMIT_WINDOW,
      );

      if (!accountLimit.allowed) {
        return jsonResponse(
          {
            success: false,
            message: "Too many attempts. Please try again later.",
          },
          429,
          accountLimit.retryAfterSeconds,
        );
      }
    }

    // ---------------------------------------------------------
    // 4. Validate all customer input.
    // ---------------------------------------------------------

    const reviewerName =
      typeof body.reviewerName === "string" ? body.reviewerName.trim() : "";

    const rating = body.rating;

    const title = typeof body.title === "string" ? body.title.trim() : "";

    const reviewBody = typeof body.body === "string" ? body.body.trim() : "";

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (
      !orderNumber ||
      orderNumber.length > 100 ||
      !isValidEmail(email) ||
      !uuidPattern.test(orderItemId) ||
      reviewerName.length < 2 ||
      reviewerName.length > 100 ||
      !Number.isInteger(rating) ||
      typeof rating !== "number" ||
      rating < 1 ||
      rating > 5 ||
      title.length > 150 ||
      reviewBody.length < 20 ||
      reviewBody.length > 3000
    ) {
      return jsonResponse(
        {
          success: false,
          message: "Please check your review details and try again.",
        },
        400,
      );
    }

    // ---------------------------------------------------------
    // 5. Submit review through the trusted server-side RPC.
    // ---------------------------------------------------------

    const supabase = createAdminClient();

    const { data, error } = await supabase.rpc("submit_product_review", {
      p_order_number: orderNumber,
      p_email: email,
      p_order_item_id: orderItemId,
      p_reviewer_name: reviewerName,
      p_rating: rating,
      p_title: title || null,
      p_body: reviewBody,
    });

    if (error) {
      if (error.code === "23505") {
        return jsonResponse(
          {
            success: false,
            message: "A review has already been submitted for this product.",
          },
          409,
        );
      }

      if (
        error.message.includes("could not verify a delivered order") ||
        error.message.includes("not part of the verified order")
      ) {
        return jsonResponse(
          {
            success: false,
            message: "We couldn't verify this order and product combination.",
          },
          400,
        );
      }

      if (
        error.message.includes("valid checkout email") ||
        error.message.includes("Rating must") ||
        error.message.includes("valid reviewer name") ||
        error.message.includes("review must contain") ||
        error.message.includes("title cannot exceed")
      ) {
        return jsonResponse(
          {
            success: false,
            message: "Please check your review details and try again.",
          },
          400,
        );
      }

      console.error("Review submission failed:", error);

      return jsonResponse(
        {
          success: false,
          message: "We couldn't submit your review. Please try again later.",
        },
        500,
      );
    }

    if (!data) {
      console.error("Review submission returned no review ID.");

      return jsonResponse(
        {
          success: false,
          message: "We couldn't confirm your review submission.",
        },
        500,
      );
    }

    return jsonResponse({
      success: true,
      message: "Thank you. Your review has been submitted for approval.",
    });
  } catch (error) {
    console.error("Review submission API error:", error);

    return jsonResponse(
      {
        success: false,
        message: "Something went wrong. Please try again later.",
      },
      500,
    );
  }
}
