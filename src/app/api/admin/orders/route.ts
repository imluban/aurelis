import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

async function authorizeAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { authorized: false as const, status: 401 };
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return { authorized: false as const, status: 403 };
  }

  return { authorized: true as const };
}

export async function GET(request: Request) {
  try {
    const authorization = await authorizeAdmin();

    if (!authorization.authorized) {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: authorization.status },
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? "all";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = 25;

    if (
      status !== "all" &&
      !ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid order status." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();

    let query = supabase
      .from("orders")
      .select(
        `
          id,
          order_number,
          customer_name,
          customer_phone,
          customer_email,
          district_name,
          police_station_name,
          delivery_address,
          delivery_method,
          payment_method,
          order_status,
          payment_status,
          subtotal_paisa,
          delivery_fee_paisa,
          discount_paisa,
          total_paisa,
          created_at
        `,
        { count: "exact" },
      )
      .order("created_at", { ascending: false });

    if (status !== "all") {
      query = query.eq("order_status", status);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await query.range(from, to);

    if (error) {
      console.error("Admin orders query failed:", error);

      return NextResponse.json(
        { success: false, message: "Unable to load orders." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        orders: data ?? [],
        pagination: {
          page,
          pageSize,
          total: count ?? 0,
          totalPages: Math.ceil((count ?? 0) / pageSize),
        },
      },
      {
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Admin orders API error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 },
    );
  }
}
