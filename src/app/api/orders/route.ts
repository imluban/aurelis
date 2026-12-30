import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  getSteadfastDistrictById,
  getSteadfastPoliceStationById,
  isCustomerSelectablePoliceStation,
} from "@/lib/steadfast-locations";

type CheckoutItem = {
  productId: string;
  variantId?: string | null;
  quantity: number;
};

type CheckoutBody = {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  deliveryAddress?: string;
  districtId?: string | number;
  policeStationId?: string | number;
  deliveryMethod?: string;
  paymentMethod?: string;
  customerNote?: string;
  code?: string;
  rewardCode?: string;
  items?: CheckoutItem[];
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

function getCodeErrorMessage(databaseMessage: string) {
  if (
    databaseMessage.includes("REWARD_CODE_INVALID") ||
    databaseMessage.includes("REWARD_CODE_ALREADY_USED")
  ) {
    return "This code is invalid, already redeemed, or does not belong to this email address. Please check your code and checkout email.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_INVALID")) {
    return "This code is invalid. Please check it and try again.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_INACTIVE")) {
    return "This code is currently unavailable.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_NOT_STARTED")) {
    return "This code is not active yet.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_EXPIRED")) {
    return "This code has expired.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_LIMIT_REACHED")) {
    return "This code has reached its redemption limit.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_EMAIL_MISMATCH")) {
    return "This code is not registered to the email address you entered.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_MINIMUM_NOT_MET")) {
    return "Your order does not meet the minimum purchase requirement for this code.";
  }

  if (databaseMessage.includes("STOREFRONT_CODE_NO_DISCOUNT")) {
    return "This code cannot be applied to your current order.";
  }

  if (databaseMessage.includes("GIFT_CARD_EMPTY")) {
    return "This gift card has no remaining balance.";
  }

  return null;
}

export async function POST(request: Request) {
  try {
    let body: CheckoutBody;

    try {
      body = (await request.json()) as CheckoutBody;
    } catch {
      return errorResponse("Invalid request. Please refresh and try again.");
    }

    const customerName = body.customerName?.trim() ?? "";
    const customerPhone = body.customerPhone?.trim() ?? "";
    const customerEmail = body.customerEmail?.trim().toLowerCase() ?? "";
    const deliveryAddress = body.deliveryAddress?.trim() ?? "";
    const customerNote = body.customerNote?.trim() ?? "";

    if (body.code !== undefined && typeof body.code !== "string") {
      return errorResponse("Please enter a valid code.");
    }

    if (body.rewardCode !== undefined && typeof body.rewardCode !== "string") {
      return errorResponse("Please enter a valid code.");
    }

    const genericCode = body.code?.trim().toUpperCase() ?? "";
    const legacyRewardCode = body.rewardCode?.trim().toUpperCase() ?? "";

    if (genericCode && legacyRewardCode && genericCode !== legacyRewardCode) {
      return errorResponse("Please apply only one code to your order.");
    }

    const code = genericCode || legacyRewardCode;

    if (code.length > 64) {
      return errorResponse("Your code is too long.");
    }

    const districtId = Number(body.districtId);
    const policeStationId = Number(body.policeStationId);

    if (customerName.length < 2 || customerName.length > 120) {
      return errorResponse("Please enter a valid full name.");
    }

    if (!/^01[0-9]{9}$/.test(customerPhone)) {
      return errorResponse("Please enter a valid Bangladeshi phone number.");
    }

    if (customerEmail.length > 254 || !EMAIL_PATTERN.test(customerEmail)) {
      return errorResponse("Please enter a valid email address.");
    }

    if (!deliveryAddress || deliveryAddress.length > 1000) {
      return errorResponse("Please enter your full delivery address.");
    }

    if (
      !Number.isInteger(districtId) ||
      districtId <= 0 ||
      !Number.isInteger(policeStationId) ||
      policeStationId <= 0
    ) {
      return errorResponse("Please select your district and police station.");
    }

    if (
      body.deliveryMethod !== "standard" &&
      body.deliveryMethod !== "express"
    ) {
      return errorResponse("Please select a valid delivery method.");
    }

    const paymentMethod =
      body.paymentMethod === "bank" ? "bank_transfer" : body.paymentMethod;

    if (
      paymentMethod !== "cod" &&
      paymentMethod !== "bkash" &&
      paymentMethod !== "nagad" &&
      paymentMethod !== "bank_transfer"
    ) {
      return errorResponse("Please select a valid payment method.");
    }

    if (customerNote.length > 2000) {
      return errorResponse("Your order note is too long.");
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length < 1 ||
      body.items.length > 50
    ) {
      return errorResponse("Your shopping bag is empty or invalid.");
    }

    const items: CheckoutItem[] = [];

    for (const item of body.items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !UUID_PATTERN.test(item.productId)
      ) {
        return errorResponse("An item in your shopping bag is invalid.");
      }

      if (
        item.variantId != null &&
        (typeof item.variantId !== "string" ||
          !UUID_PATTERN.test(item.variantId))
      ) {
        return errorResponse("A product variant in your bag is invalid.");
      }

      if (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        return errorResponse("A product quantity is invalid.");
      }

      items.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        quantity: item.quantity,
      });
    }

    const district = getSteadfastDistrictById(districtId);

    if (!district) {
      return errorResponse("Please select a valid district.");
    }

    const policeStation = getSteadfastPoliceStationById(
      districtId,
      policeStationId,
    );

    if (!policeStation || !isCustomerSelectablePoliceStation(policeStation)) {
      return errorResponse(
        "Please select a valid police station for your district.",
      );
    }

    const supabase = createAdminClient();

    const { data, error } = await supabase.rpc(
      "create_storefront_order_with_reward",
      {
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_customer_email: customerEmail,
        p_delivery_address: deliveryAddress,
        p_district_name: district.name,
        p_district_id: districtId,
        p_police_station_name: policeStation.name,
        p_police_station_id: policeStationId,
        p_delivery_method: body.deliveryMethod,
        p_payment_method: paymentMethod,
        p_customer_note: customerNote || null,
        p_items: items,
        p_reward_code: code || null,
      },
    );

    if (error) {
      console.error("Storefront order creation failed:", error);

      const codeErrorMessage = getCodeErrorMessage(error.message ?? "");

      if (codeErrorMessage) {
        return errorResponse(codeErrorMessage, 400);
      }

      return errorResponse(
        "We couldn't place your order. Please check product availability and try again.",
        400,
      );
    }

    const order = data as {
      order_id?: string;
      order_number?: string;
      subtotal_paisa?: number;
      delivery_fee_paisa?: number;
      total_paisa?: number;
      discount_paisa?: number;
      reward_code?: string | null;
      applied_code?: string | null;
      applied_code_type?: "review_reward" | "promo" | "gift" | null;
      gift_balance_remaining_paisa?: number | null;
      payment_status?: string;
    } | null;

    if (!order?.order_number) {
      console.error("Order RPC returned an unexpected response:", data);

      return errorResponse(
        "Your order could not be confirmed. Please contact support before trying again.",
        500,
      );
    }

    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.order_number,
        subtotalPaisa: order.subtotal_paisa,
        deliveryFeePaisa: order.delivery_fee_paisa,
        discountPaisa: order.discount_paisa ?? 0,
        totalPaisa: order.total_paisa,
        appliedCode: order.applied_code ?? order.reward_code ?? null,
        appliedCodeType:
          order.applied_code_type ??
          (order.reward_code ? "review_reward" : null),
        giftBalanceRemainingPaisa: order.gift_balance_remaining_paisa ?? null,
        rewardCode: order.reward_code ?? null,
        paymentStatus: order.payment_status,
      },
    });
  } catch (error) {
    console.error("Unexpected checkout API error:", error);

    return errorResponse(
      "Something went wrong while placing your order. Please try again.",
      500,
    );
  }
}
