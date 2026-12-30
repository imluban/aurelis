import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

type VerifyCodeBody = {
  code?: string;
  customerEmail?: string;
  subtotalPaisa?: number;
};

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  try {
    let body: VerifyCodeBody;

    try {
      body = (await request.json()) as VerifyCodeBody;
    } catch {
      return errorResponse("Invalid request.");
    }

    const code = String(body.code ?? "")
      .trim()
      .toUpperCase();

    const customerEmail = String(body.customerEmail ?? "")
      .trim()
      .toLowerCase();

    const subtotalPaisa = Number(body.subtotalPaisa);

    if (!code || code.length > 64) {
      return errorResponse("Enter a valid code.");
    }

    if (
      customerEmail.length < 5 ||
      customerEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
    ) {
      return errorResponse("Enter a valid checkout email address.");
    }

    if (!Number.isSafeInteger(subtotalPaisa) || subtotalPaisa < 0) {
      return errorResponse("Your order subtotal is invalid.");
    }

    const supabase = createAdminClient();

    // --------------------------------------------------------
    // 1. Check existing email-bound review rewards first.
    // --------------------------------------------------------

    const { data: reward, error: rewardError } = await supabase
      .from("review_reward_codes")
      .select(
        `
          id,
          code,
          redeemed_at,
          redeemed_order_id,
          review_reward_accounts!inner (
            email_normalized
          )
        `,
      )
      .eq("code", code)
      .maybeSingle();

    if (rewardError) {
      console.error("Review reward verification failed:", rewardError);
      return errorResponse("We could not verify this code right now.", 500);
    }

    if (reward) {
      const account = Array.isArray(reward.review_reward_accounts)
        ? reward.review_reward_accounts[0]
        : reward.review_reward_accounts;

      if (!account || account.email_normalized !== customerEmail) {
        return errorResponse(
          "This reward code does not belong to the checkout email address.",
        );
      }

      if (reward.redeemed_at || reward.redeemed_order_id) {
        return errorResponse("This reward code has already been used.");
      }

      const discountPaisa = Math.min(
        subtotalPaisa,
        Math.round(subtotalPaisa * 0.3),
      );

      return NextResponse.json({
        success: true,
        message: "Your 30% review reward has been applied.",
        code,
        codeType: "review_reward",
        discountPaisa,
        discountPercent: 30,
        giftBalancePaisa: null,
        giftBalanceRemainingPaisa: null,
      });
    }

    // --------------------------------------------------------
    // 2. Check promo codes and gift cards.
    // --------------------------------------------------------

    const { data: storeCode, error: storeCodeError } = await supabase
      .from("storefront_codes")
      .select(
        `
          id,
          code,
          code_type,
          discount_type,
          discount_value,
          balance_paisa,
          customer_email,
          minimum_subtotal_paisa,
          starts_at,
          expires_at,
          max_redemptions,
          redemption_count,
          is_active
        `,
      )
      .ilike("code", code)
      .maybeSingle();

    if (storeCodeError) {
      console.error("Storefront code verification failed:", storeCodeError);
      return errorResponse("We could not verify this code right now.", 500);
    }

    if (!storeCode) {
      return errorResponse("This code is not valid.");
    }

    if (!storeCode.is_active) {
      return errorResponse("This code is currently inactive.");
    }

    const now = Date.now();

    if (storeCode.starts_at && new Date(storeCode.starts_at).getTime() > now) {
      return errorResponse("This code is not active yet.");
    }

    if (
      storeCode.expires_at &&
      new Date(storeCode.expires_at).getTime() <= now
    ) {
      return errorResponse("This code has expired.");
    }

    if (
      storeCode.max_redemptions !== null &&
      storeCode.redemption_count >= storeCode.max_redemptions
    ) {
      return errorResponse("This code has reached its usage limit.");
    }

    if (
      storeCode.customer_email &&
      storeCode.customer_email.trim().toLowerCase() !== customerEmail
    ) {
      return errorResponse(
        "This code is assigned to a different email address.",
      );
    }

    if (subtotalPaisa < storeCode.minimum_subtotal_paisa) {
      return errorResponse(
        "Your order subtotal does not meet the minimum required for this code.",
      );
    }

    // --------------------------------------------------------
    // 3. Calculate a preview.
    // Final calculation is repeated inside the checkout RPC.
    // --------------------------------------------------------

    if (storeCode.code_type === "promo") {
      let discountPaisa = 0;
      let discountPercent: number | null = null;

      if (storeCode.discount_type === "percent") {
        discountPercent = Number(storeCode.discount_value);

        discountPaisa = Math.round((subtotalPaisa * discountPercent) / 100);
      } else if (storeCode.discount_type === "fixed") {
        discountPaisa = Number(storeCode.discount_value);
      }

      discountPaisa = Math.min(Math.max(0, discountPaisa), subtotalPaisa);

      if (discountPaisa <= 0) {
        return errorResponse(
          "This code does not provide a discount for this order.",
        );
      }

      return NextResponse.json({
        success: true,
        message: "Your promo code has been applied.",
        code,
        codeType: "promo",
        discountPaisa,
        discountPercent,
        giftBalancePaisa: null,
        giftBalanceRemainingPaisa: null,
      });
    }

    if (storeCode.code_type === "gift") {
      const giftBalancePaisa = Number(storeCode.balance_paisa);

      if (!Number.isSafeInteger(giftBalancePaisa) || giftBalancePaisa <= 0) {
        return errorResponse("This gift card has no remaining balance.");
      }

      return NextResponse.json({
        success: true,
        message: "Your gift card has been applied.",
        code,
        codeType: "gift",
        discountPaisa: giftBalancePaisa,
        discountPercent: null,
        giftBalancePaisa,
        giftBalanceRemainingPaisa: null,
      });
    }

    return errorResponse("This code type is not supported.");
  } catch (error) {
    console.error("Checkout code verification error:", error);

    return errorResponse(
      "Something went wrong while verifying your code.",
      500,
    );
  }
}
