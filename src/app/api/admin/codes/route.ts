// src/app/api/admin/codes/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

function cleanCode(value: unknown) {
  if (typeof value !== "string") return "";
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function parseOptionalDate(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date.toISOString();
}

export async function GET() {
  const auth = await authorizeAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { error: "You are not authorised to manage codes." },
      { status: auth.status },
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("storefront_codes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin codes fetch error:", error);

    return NextResponse.json(
      { error: "Could not load codes." },
      { status: 500 },
    );
  }

  return NextResponse.json({ codes: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await authorizeAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { error: "You are not authorised to manage codes." },
      { status: auth.status },
    );
  }

  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const code = cleanCode(body.code);
  const codeType = body.code_type;
  const discountType = body.discount_type;

  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
    return NextResponse.json(
      {
        error:
          "Use 3–40 characters. Letters, numbers, hyphens and underscores are allowed.",
      },
      { status: 400 },
    );
  }

  if (codeType !== "promo" && codeType !== "gift") {
    return NextResponse.json(
      { error: "Choose a valid code type." },
      { status: 400 },
    );
  }

  const customerEmail =
    typeof body.customer_email === "string" && body.customer_email.trim()
      ? body.customer_email.trim().toLowerCase()
      : null;

  if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return NextResponse.json(
      { error: "Enter a valid customer email address." },
      { status: 400 },
    );
  }

  const startsAt = parseOptionalDate(body.starts_at);
  const expiresAt = parseOptionalDate(body.expires_at);

  if (startsAt === undefined || expiresAt === undefined) {
    return NextResponse.json(
      { error: "One of the dates is invalid." },
      { status: 400 },
    );
  }

  if (
    startsAt &&
    expiresAt &&
    new Date(expiresAt).getTime() <= new Date(startsAt).getTime()
  ) {
    return NextResponse.json(
      { error: "The expiry date must be after the start date." },
      { status: 400 },
    );
  }

  const minimumSubtotal = Number(body.minimum_subtotal_paisa ?? 0);
  const maxRedemptions =
    body.max_redemptions === "" || body.max_redemptions == null
      ? null
      : Number(body.max_redemptions);

  if (
    !Number.isSafeInteger(minimumSubtotal) ||
    minimumSubtotal < 0 ||
    (maxRedemptions !== null &&
      (!Number.isSafeInteger(maxRedemptions) || maxRedemptions < 1))
  ) {
    return NextResponse.json(
      { error: "Check the minimum order and usage limit values." },
      { status: 400 },
    );
  }

  let discountValue = 0;
  let balancePaisa = 0;
  let storedDiscountType: "percent" | "fixed" = "fixed";

  if (codeType === "promo") {
    if (discountType !== "percent" && discountType !== "fixed") {
      return NextResponse.json(
        { error: "Choose a valid promotional discount type." },
        { status: 400 },
      );
    }

    const submittedValue = Number(body.discount_value);

    if (
      !Number.isFinite(submittedValue) ||
      submittedValue <= 0 ||
      (discountType === "percent" && submittedValue > 100)
    ) {
      return NextResponse.json(
        { error: "Enter a valid promotional discount value." },
        { status: 400 },
      );
    }

    storedDiscountType = discountType;
    discountValue =
      discountType === "fixed"
        ? Math.round(submittedValue * 100)
        : Math.round(submittedValue);
  } else {
    const submittedBalance = Number(body.balance_taka);

    if (!Number.isFinite(submittedBalance) || submittedBalance <= 0) {
      return NextResponse.json(
        { error: "Enter a gift code balance greater than zero." },
        { status: 400 },
      );
    }

    balancePaisa = Math.round(submittedBalance * 100);
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("storefront_codes")
    .insert({
      code,
      code_type: codeType,
      discount_type: storedDiscountType,
      discount_value: discountValue,
      balance_paisa: balancePaisa,
      customer_email: customerEmail,
      minimum_subtotal_paisa: minimumSubtotal,
      starts_at: startsAt,
      expires_at: expiresAt,
      max_redemptions: maxRedemptions,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Admin code creation error:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        { error: "A code with this name already exists." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "Could not create this code." },
      { status: 500 },
    );
  }

  return NextResponse.json({ code: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await authorizeAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { error: "You are not authorised to manage codes." },
      { status: auth.status },
    );
  }

  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const id = typeof body.id === "string" ? body.id : "";
  const isActive = body.is_active;

  if (!id || typeof isActive !== "boolean") {
    return NextResponse.json(
      { error: "A code ID and valid status are required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("storefront_codes")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("Admin code update error:", error);

    return NextResponse.json(
      { error: "Could not update this code." },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Code not found." }, { status: 404 });
  }

  return NextResponse.json({ code: data });
}
