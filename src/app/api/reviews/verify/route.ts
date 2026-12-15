import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { consumeReviewRateLimit } from "@/lib/reviews/rate-limit";

const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW = 15 * 60;

type VerifyRequest = {
  orderNumber?: unknown;
  email?: unknown;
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
  // Vercel overwrites this header with the visitor's forwarded IP.
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    const ip = forwardedFor.split(",")[0]?.trim();

    if (ip) {
      return ip;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();

  if (realIp) {
    return realIp;
  }

  // Local development fallback only.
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
    // 1. Rate limit the visitor IP before processing the body.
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
      `reviews:verify:ip:${ip}`,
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
    // 2. Parse the request body.
    // ---------------------------------------------------------

    let body: VerifyRequest;

    try {
      body = (await request.json()) as VerifyRequest;
    } catch {
      return jsonResponse(
        {
          success: false,
          message: "Please provide valid order details.",
        },
        400,
      );
    }

    // Honeypot: silently accept bot submissions.
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return jsonResponse({
        success: true,
        items: [],
        message: "No eligible products were found.",
      });
    }

    const orderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    // ---------------------------------------------------------
    // 3. Rate limit the normalized order/email combination.
    // ---------------------------------------------------------

    if (
      orderNumber.length > 0 &&
      orderNumber.length <= 100 &&
      email.length > 0 &&
      email.length <= 254
    ) {
      const accountLimit = await consumeReviewRateLimit(
        `reviews:verify:order-email:${orderNumber}:${email}`,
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
    // 4. Validate the supplied details.
    // ---------------------------------------------------------

    if (!orderNumber || orderNumber.length > 100 || !isValidEmail(email)) {
      return jsonResponse(
        {
          success: false,
          message: "We couldn't verify an order with those details.",
        },
        400,
      );
    }

    // ---------------------------------------------------------
    // 5. Find eligible purchased products through the RPC.
    // ---------------------------------------------------------

    const supabase = createAdminClient();

    // ---------------------------------------------------------
    // 5. Verify the delivered order and retrieve reward progress.
    // ---------------------------------------------------------

    const { data: rewardData, error: rewardError } = await supabase.rpc(
      "get_review_reward_progress",
      {
        p_order_number: orderNumber,
        p_email: email,
      },
    );

    if (rewardError) {
      console.error("Review reward progress lookup failed:", rewardError);

      return jsonResponse(
        {
          success: false,
          message: "We couldn't verify your order right now. Please try again.",
        },
        500,
      );
    }

    // No returned row means the order/email combination did not
    // match a delivered order.
    if (!rewardData || rewardData.length === 0) {
      return jsonResponse({
        success: true,
        items: [],
        rewardProgress: null,
        message: "No eligible products were found for review.",
      });
    }

    const rewardProgress = {
      progressCount: rewardData[0].progress_count,
      rewardsEarned: rewardData[0].rewards_earned,
    };

    // ---------------------------------------------------------
    // 6. Find eligible purchased products through the RPC.
    // ---------------------------------------------------------

    const { data, error } = await supabase.rpc("get_reviewable_order_items", {
      p_order_number: orderNumber,
      p_email: email,
    });

    if (error) {
      console.error("Review order verification failed:", error);

      return jsonResponse(
        {
          success: false,
          message: "We couldn't verify your order right now. Please try again.",
        },
        500,
      );
    }

    const items = (data ?? []).map(
      (item: {
        order_item_id: string;
        product_id: string | null;
        product_name: string;
        product_image_url: string | null;
      }) => ({
        orderItemId: item.order_item_id,
        productId: item.product_id,
        productName: item.product_name,
        productImageUrl: item.product_image_url,
      }),
    );

    return jsonResponse({
      success: true,
      items,
      rewardProgress,
      ...(items.length === 0
        ? { message: "No eligible products were found for review." }
        : {}),
    });
  } catch (error) {
    console.error("Review verification API error:", error);

    return jsonResponse(
      {
        success: false,
        message: "Something went wrong. Please try again later.",
      },
      500,
    );
  }
}
