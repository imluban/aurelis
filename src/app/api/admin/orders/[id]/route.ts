import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
] as const;

type OrderStatus = (typeof ORDER_STATUSES)[number];

async function authorizeAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return false;

  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return !error && !!admin;
}

function validId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    if (!(await authorizeAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 },
      );
    }

    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (orderError) throw orderError;

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 },
      );
    }

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(
        `
          id,
          product_id,
          product_name,
          product_sku,
          product_image_url,
          variant_id,
          variant_name,
          quantity,
          unit_price_paisa,
          line_total_paisa
        `,
      )
      .eq("order_id", id)
      .order("created_at", { ascending: true });

    if (itemsError) throw itemsError;

    return NextResponse.json(
      { success: true, order, items: items ?? [] },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Admin order details API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load order details." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    if (!(await authorizeAdmin())) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 },
      );
    }

    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID." },
        { status: 400 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request." },
        { status: 400 },
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      !("action" in body) ||
      !("value" in body)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid update request." },
        { status: 400 },
      );
    }

    const { action, value } = body as {
      action: unknown;
      value: unknown;
    };

    const supabase = createAdminClient();

    const { data: existing, error: lookupError } = await supabase
      .from("orders")
      .select("id, order_status, payment_status")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 },
      );
    }

    if (existing.order_status === "cancelled") {
      return NextResponse.json(
        { success: false, message: "Cancelled orders cannot be changed here." },
        { status: 409 },
      );
    }

    if (action === "status") {
      if (
        typeof value !== "string" ||
        !ORDER_STATUSES.includes(value as OrderStatus)
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid order status." },
          { status: 400 },
        );
      }

      const currentStatus = existing.order_status as OrderStatus;
      const nextStatus = value as OrderStatus;

      if (
        !ORDER_STATUSES.includes(currentStatus) ||
        ORDER_STATUSES.indexOf(nextStatus) <
          ORDER_STATUSES.indexOf(currentStatus)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Orders cannot move backwards in status.",
          },
          { status: 409 },
        );
      }

      if (currentStatus === "delivered" && nextStatus !== "delivered") {
        return NextResponse.json(
          {
            success: false,
            message: "Delivered orders cannot change their status here.",
          },
          { status: 409 },
        );
      }

      if (currentStatus === nextStatus) {
        return NextResponse.json({
          success: true,
          message: "Order already has this status.",
        });
      }

      const { data: updated, error: updateError } = await supabase
        .from("orders")
        .update({ order_status: nextStatus })
        .eq("id", id)
        .eq("order_status", currentStatus)
        .select("*")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "The order changed during this request. Refresh and try again.",
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        order: updated,
        message: "Order status updated successfully.",
      });
    }

    if (action === "payment") {
      if (value !== "paid") {
        return NextResponse.json(
          {
            success: false,
            message: "Only payment verification is supported.",
          },
          { status: 400 },
        );
      }

      if (existing.payment_status === "paid") {
        return NextResponse.json({
          success: true,
          message: "Payment is already verified.",
        });
      }

      if (!["unpaid", "pending"].includes(existing.payment_status)) {
        return NextResponse.json(
          {
            success: false,
            message: "This payment cannot be marked as paid.",
          },
          { status: 409 },
        );
      }

      const { data: updated, error: updateError } = await supabase
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", id)
        .eq("payment_status", existing.payment_status)
        .select("*")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!updated) {
        return NextResponse.json(
          {
            success: false,
            message:
              "The payment status changed during this request. Refresh and try again.",
          },
          { status: 409 },
        );
      }

      return NextResponse.json({
        success: true,
        order: updated,
        message: "Payment verified successfully.",
      });
    }

    return NextResponse.json(
      { success: false, message: "Unknown update action." },
      { status: 400 },
    );
  } catch (error) {
    console.error("Admin order update error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update order." },
      { status: 500 },
    );
  }
}
