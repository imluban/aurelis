import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function describeError(error: unknown) {
  if (!error) return null;

  if (typeof error === "object") {
    const value = error as Record<string, unknown>;

    return {
      name: value.name ?? null,
      message: value.message ?? null,
      code: value.code ?? null,
      details: value.details ?? null,
      hint: value.hint ?? null,
    };
  }

  return { message: String(error) };
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      console.error("Admin verification error:", describeError(adminError));

      return NextResponse.json(
        { error: "Unable to verify administrator access." },
        { status: 500 },
      );
    }

    if (!admin) {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    }

    const adminClient = createAdminClient();

    const results = await Promise.all([
      adminClient.from("products").select("id", { count: "exact", head: true }),

      adminClient
        .from("categories")
        .select("id", { count: "exact", head: true }),

      adminClient.from("orders").select("id", { count: "exact", head: true }),
    ]);

    const [products, categories, orders] = results;

    const errors = {
      products: describeError(products.error),
      categories: describeError(categories.error),
      orders: describeError(orders.error),
    };

    if (products.error || categories.error || orders.error) {
      console.error(
        "Dashboard statistics query errors:",
        JSON.stringify(errors, null, 2),
      );

      return NextResponse.json(
        {
          error: "Unable to load dashboard statistics.",
          diagnostics: errors,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      stats: {
        products: products.count ?? 0,
        categories: categories.count ?? 0,
        orders: orders.count ?? 0,
      },
    });
  } catch (error) {
    console.error(
      "Dashboard statistics unexpected error:",
      describeError(error),
    );

    return NextResponse.json(
      { error: "An unexpected error occurred while loading statistics." },
      { status: 500 },
    );
  }
}
