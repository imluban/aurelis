import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const rewardCode =
      typeof body.rewardCode === "string"
        ? body.rewardCode.trim().toUpperCase()
        : "";

    const customerEmail =
      typeof body.customerEmail === "string"
        ? body.customerEmail.trim().toLowerCase()
        : "";

    if (!rewardCode || rewardCode.length > 64) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid reward code." },
        { status: 400 },
      );
    }

    if (customerEmail.length > 254 || !EMAIL_PATTERN.test(customerEmail)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid checkout email first.",
        },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();

    const { data: reward, error: rewardError } = await supabase
      .from("review_reward_codes")
      .select("id, code, account_id, cycle_number, redeemed_at")
      .eq("code", rewardCode)
      .maybeSingle();

    if (rewardError) {
      console.error("Reward verification lookup failed:", rewardError);
      return NextResponse.json(
        {
          success: false,
          message: "We couldn't verify your code. Please try again.",
        },
        { status: 500 },
      );
    }

    if (!reward || reward.redeemed_at) {
      return NextResponse.json(
        {
          success: false,
          message: "This reward code is invalid or has already been redeemed.",
        },
        { status: 400 },
      );
    }

    const { data: account, error: accountError } = await supabase
      .from("review_reward_accounts")
      .select("email_normalized")
      .eq("id", reward.account_id)
      .maybeSingle();

    if (accountError) {
      console.error("Reward account lookup failed:", accountError);
      return NextResponse.json(
        {
          success: false,
          message: "We couldn't verify your code. Please try again.",
        },
        { status: 500 },
      );
    }

    if (!account || account.email_normalized !== customerEmail) {
      return NextResponse.json(
        {
          success: false,
          message: "This reward code doesn't belong to this email address.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your 30% reward has been verified.",
      reward: {
        code: reward.code,
        discountPercent: 30,
      },
    });
  } catch (error) {
    console.error("Reward verification error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
