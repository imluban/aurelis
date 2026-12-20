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

    // Silently accept bot submissions.
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return jsonResponse({
        success: true,
        items: [],
        rewardProgress: null,
        rewardCodes: [],
        message: "No eligible products were found.",
      });
    }

    const orderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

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

    if (!orderNumber || orderNumber.length > 100 || !isValidEmail(email)) {
      return jsonResponse(
        {
          success: false,
          message: "We couldn't verify an order with those details.",
        },
        400,
      );
    }

    const supabase = createAdminClient();

    // Verify the delivered order and retrieve reward progress.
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

    if (!rewardData || rewardData.length === 0) {
      return jsonResponse({
        success: true,
        items: [],
        rewardProgress: null,
        rewardCodes: [],
        message: "No eligible products were found for review.",
      });
    }

    const rewardProgress = {
      progressCount: rewardData[0].progress_count,
      rewardsEarned: rewardData[0].rewards_earned,
    };

    // Retrieve reward codes only after successful order verification.
    const { data: account, error: accountError } = await supabase
      .from("review_reward_accounts")
      .select("id")
      .eq("email_normalized", email)
      .maybeSingle();

    if (accountError) {
      console.error("Review reward account lookup failed:", accountError);

      return jsonResponse(
        {
          success: false,
          message:
            "We couldn't retrieve your rewards right now. Please try again.",
        },
        500,
      );
    }

    let rewardCodes: {
      id: string;
      code: string;
      cycle_number: number;
      issued_at: string;
      redeemed_at: string | null;
    }[] = [];

    if (account) {
      const { data: codes, error: codesError } = await supabase
        .from("review_reward_codes")
        .select("id, code, cycle_number, issued_at, redeemed_at")
        .eq("account_id", account.id)
        .order("issued_at", { ascending: false });

      if (codesError) {
        console.error("Review reward codes lookup failed:", codesError);

        return jsonResponse(
          {
            success: false,
            message:
              "We couldn't retrieve your rewards right now. Please try again.",
          },
          500,
        );
      }

      rewardCodes = codes ?? [];
    }

    // Retrieve eligible purchased products.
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
      rewardCodes,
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
