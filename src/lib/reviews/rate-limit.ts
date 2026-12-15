import "server-only";

import { createHmac } from "node:crypto";

import { createAdminClient } from "@/lib/supabase/admin";

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function getRateLimitSecret() {
  const secret = process.env.REVIEW_RATE_LIMIT_SECRET;

  if (!secret) {
    throw new Error("Review rate-limit secret is missing.");
  }

  return secret;
}

export function hashRateLimitIdentifier(identifier: string) {
  return createHmac("sha256", getRateLimitSecret())
    .update(identifier)
    .digest("hex");
}

export async function consumeReviewRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const supabase = createAdminClient();

  const keyHash = hashRateLimitIdentifier(identifier);

  const { data, error } = await supabase.rpc("consume_review_rate_limit", {
    p_key_hash: keyHash,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error("Review rate-limit check failed:", error);
    throw new Error("Unable to verify review request limits.");
  }

  const result = Array.isArray(data) ? data[0] : data;

  if (!result) {
    throw new Error("Review rate-limit check returned no result.");
  }

  return {
    allowed: result.allowed === true,
    retryAfterSeconds: Number(result.retry_after_seconds) || 0,
  };
}
