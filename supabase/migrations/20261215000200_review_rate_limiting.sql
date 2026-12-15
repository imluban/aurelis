
-- AURELIS: Persistent rate limiting for customer review endpoints.

-- ------------------------------------------------------------
-- 1. PRIVATE RATE LIMIT STORAGE
-- ------------------------------------------------------------

CREATE TABLE public.review_rate_limits (
  key_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_rate_limits_key_hash_format
    CHECK (key_hash ~ '^[a-f0-9]{64}$'),

  CONSTRAINT review_rate_limits_attempts_positive
    CHECK (attempts > 0)
);

CREATE INDEX review_rate_limits_window_idx
  ON public.review_rate_limits (window_started_at);

ALTER TABLE public.review_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.review_rate_limits
  FROM PUBLIC, anon, authenticated, service_role;


-- ------------------------------------------------------------
-- 2. ATOMIC RATE LIMIT FUNCTION
-- Uses hashed identifiers supplied by the trusted server.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.consume_review_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE (
  allowed boolean,
  retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_attempts integer;
  v_window_started_at timestamptz;
BEGIN
  IF p_key_hash IS NULL
     OR p_key_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid rate limit key.';
  END IF;

  IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Invalid rate limit maximum.';
  END IF;

  IF p_window_seconds IS NULL
     OR p_window_seconds NOT BETWEEN 1 AND 86400 THEN
    RAISE EXCEPTION 'Invalid rate limit window.';
  END IF;

  INSERT INTO public.review_rate_limits AS current_limit (
    key_hash,
    window_started_at,
    attempts
  )
  VALUES (
    p_key_hash,
    v_now,
    1
  )
  ON CONFLICT (key_hash)
  DO UPDATE SET
    window_started_at = CASE
      WHEN current_limit.window_started_at
           + make_interval(secs => p_window_seconds) <= v_now
      THEN v_now
      ELSE current_limit.window_started_at
    END,

    attempts = CASE
      WHEN current_limit.window_started_at
           + make_interval(secs => p_window_seconds) <= v_now
      THEN 1
      ELSE current_limit.attempts + 1
    END

  RETURNING
    current_limit.attempts,
    current_limit.window_started_at
  INTO
    v_attempts,
    v_window_started_at;

  RETURN QUERY
  SELECT
    v_attempts <= p_limit,
    CASE
      WHEN v_attempts <= p_limit THEN 0
      ELSE GREATEST(
        1,
        CEIL(
          EXTRACT(
            EPOCH FROM (
              v_window_started_at
              + make_interval(secs => p_window_seconds)
              - v_now
            )
          )
        )::integer
      )
    END;
END;
$$;


-- ------------------------------------------------------------
-- 3. RESTRICT FUNCTION ACCESS
-- Only the trusted server-side service role can call it.
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION public.consume_review_rate_limit(
  text, integer, integer
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_review_rate_limit(
  text, integer, integer
)
TO service_role;


-- ============================================================
-- END OF MIGRATION
-- ============================================================
