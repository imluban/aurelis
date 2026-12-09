import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Honeypot field to catch basic bot submissions.
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({
        success: true,
        message: "Thank you for subscribing.",
      });
    }

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || email.length > 254 || !emailPattern.test(email)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid email address.",
        },
        { status: 400 },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Newsletter Supabase environment variables are missing.");

      return NextResponse.json(
        {
          success: false,
          message: "Something went wrong. Please try again later.",
        },
        { status: 500 },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email });

    if (error?.code === "23505") {
      return NextResponse.json({
        success: true,
        message: "You're already on the AURELIS list.",
      });
    }

    if (error) {
      console.error("Newsletter subscription error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "We couldn't process your subscription. Please try again.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "You're on the list. Welcome to AURELIS.",
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 },
    );
  }
}
