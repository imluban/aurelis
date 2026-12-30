
-- ============================================================
-- AURELIS: UNIFIED STOREFRONT CODES
-- Promo codes, gift cards, and existing review rewards.
-- ============================================================

-- ------------------------------------------------------------
-- 1. GENERIC PROMO CODES AND GIFT CARDS
-- ------------------------------------------------------------

CREATE TABLE public.storefront_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  code text NOT NULL,
  code_type text NOT NULL,

  -- Promo configuration:
  -- percent: discount_value is 1-100.
  -- fixed: discount_value is an amount in paisa.
  discount_type text,
  discount_value bigint,

  -- Gift-card configuration.
  balance_paisa bigint NOT NULL DEFAULT 0,

  -- Optional restrictions.
  customer_email text,
  minimum_subtotal_paisa bigint NOT NULL DEFAULT 0,

  starts_at timestamptz,
  expires_at timestamptz,

  max_redemptions integer,
  redemption_count integer NOT NULL DEFAULT 0,

  is_active boolean NOT NULL DEFAULT true,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT storefront_codes_code_length
    CHECK (char_length(btrim(code)) BETWEEN 3 AND 64),

  CONSTRAINT storefront_codes_type_check
    CHECK (code_type IN ('promo', 'gift')),

    CONSTRAINT storefront_codes_promo_config_check
    CHECK (
      (
        code_type = 'promo'
        AND discount_type IS NOT NULL
        AND discount_type IN ('percent', 'fixed')
        AND discount_value IS NOT NULL
        AND discount_value > 0
        AND balance_paisa = 0
        AND (
          (discount_type = 'percent' AND discount_value <= 100)
          OR
          (discount_type = 'fixed')
        )
      )
      OR
      (
        code_type = 'gift'
        AND discount_type IS NULL
        AND discount_value IS NULL
        AND balance_paisa >= 0
      )
    ),

  CONSTRAINT storefront_codes_minimum_check
    CHECK (minimum_subtotal_paisa >= 0),

  CONSTRAINT storefront_codes_redemption_count_check
    CHECK (redemption_count >= 0),

  CONSTRAINT storefront_codes_max_redemptions_check
    CHECK (max_redemptions IS NULL OR max_redemptions > 0),

  CONSTRAINT storefront_codes_date_check
    CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

-- Codes are stored uppercase and trimmed.
CREATE UNIQUE INDEX storefront_codes_code_unique_idx
  ON public.storefront_codes (upper(btrim(code)));

CREATE INDEX storefront_codes_type_active_idx
  ON public.storefront_codes (code_type, is_active);

CREATE TRIGGER set_storefront_codes_updated_at
  BEFORE UPDATE ON public.storefront_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();


-- ------------------------------------------------------------
-- 2. CODE REDEMPTION HISTORY
-- One code redemption per order.
-- Gift cards may have multiple redemptions over time.
-- ------------------------------------------------------------

CREATE TABLE public.storefront_code_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  code_id uuid NOT NULL
    REFERENCES public.storefront_codes(id) ON DELETE RESTRICT,

  order_id uuid NOT NULL
    REFERENCES public.orders(id) ON DELETE CASCADE,

  code text NOT NULL,
  code_type text NOT NULL,
  amount_paisa bigint NOT NULL,

  customer_email text NOT NULL,
  redeemed_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT storefront_code_redemptions_type_check
    CHECK (code_type IN ('promo', 'gift')),

  CONSTRAINT storefront_code_redemptions_amount_check
    CHECK (amount_paisa > 0),

  CONSTRAINT storefront_code_redemptions_order_unique
    UNIQUE (order_id)
);

CREATE INDEX storefront_code_redemptions_code_id_idx
  ON public.storefront_code_redemptions (code_id);

CREATE INDEX storefront_code_redemptions_order_id_idx
  ON public.storefront_code_redemptions (order_id);


-- ------------------------------------------------------------
-- 3. ORDER CODE METADATA
-- Existing orders are preserved.
-- ------------------------------------------------------------

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS applied_code text,
  ADD COLUMN IF NOT EXISTS applied_code_type text;

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_applied_code_type_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_applied_code_type_check
  CHECK (
    applied_code_type IS NULL
    OR applied_code_type IN ('review_reward', 'promo', 'gift')
  );


-- ------------------------------------------------------------
-- 4. ACCESS CONTROL
-- No direct browser access to code records or redemption history.
-- Server-side routes use the service role after admin authorization.
-- ------------------------------------------------------------

ALTER TABLE public.storefront_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_code_redemptions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.storefront_codes
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.storefront_code_redemptions
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.storefront_codes
  TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.storefront_code_redemptions
  TO service_role;


-- ------------------------------------------------------------
-- 5. UNIFIED CHECKOUT ORDER CREATION
--
-- Keeps the existing function signature and p_reward_code
-- parameter name for compatibility with existing callers.
-- The parameter now accepts any AURELIS checkout code.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_storefront_order_with_reward(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_delivery_address text,
  p_district_name text,
  p_district_id integer,
  p_police_station_name text,
  p_police_station_id integer,
  p_delivery_method text,
  p_payment_method text,
  p_customer_note text,
  p_items jsonb,
  p_reward_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_result jsonb;
  v_order_id uuid;
  v_subtotal bigint;
  v_delivery_fee bigint;
  v_discount bigint := 0;
  v_total bigint;

  v_code text;
  v_review_code_id uuid;

  v_store_code public.storefront_codes%ROWTYPE;
  v_code_type text;
  v_redemption_amount bigint := 0;
  v_remaining_balance bigint;
BEGIN
  -- Create the order using the existing trusted pricing and stock logic.
  v_result := public.create_storefront_order(
    p_customer_name,
    p_customer_phone,
    p_customer_email,
    p_delivery_address,
    p_district_name,
    p_district_id,
    p_police_station_name,
    p_police_station_id,
    p_delivery_method,
    p_payment_method,
    p_customer_note,
    p_items
  );

  IF COALESCE((v_result ->> 'success')::boolean, false) IS NOT TRUE THEN
    RETURN v_result;
  END IF;

  v_order_id := (v_result ->> 'order_id')::uuid;
  v_subtotal := (v_result ->> 'subtotal_paisa')::bigint;
  v_delivery_fee := COALESCE(
    (v_result ->> 'delivery_fee_paisa')::bigint,
    0
  );

  v_total := v_subtotal + v_delivery_fee;
  v_code := upper(btrim(COALESCE(p_reward_code, '')));

  -- No code: normal checkout.
  IF v_code = '' THEN
    RETURN v_result || jsonb_build_object(
      'discount_paisa', 0,
      'total_paisa', v_total,
      'applied_code', NULL,
      'applied_code_type', NULL,
      'reward_code', NULL,
      'gift_balance_remaining_paisa', NULL
    );
  END IF;

  IF length(v_code) > 64 THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_INVALID';
  END IF;


  -- ----------------------------------------------------------
  -- 5A. EXISTING REVIEW REWARD
  -- Preserve email ownership and one-time redemption.
  -- ----------------------------------------------------------

  SELECT c.id
    INTO v_review_code_id
    FROM public.review_reward_codes AS c
    INNER JOIN public.review_reward_accounts AS a
      ON a.id = c.account_id
   WHERE upper(c.code) = v_code
     AND a.email_normalized =
         lower(btrim(COALESCE(p_customer_email, '')))
     AND c.redeemed_at IS NULL
     AND c.redeemed_order_id IS NULL
   FOR UPDATE OF c;

  IF v_review_code_id IS NOT NULL THEN
    v_discount := round(v_subtotal::numeric * 30 / 100)::bigint;
    v_discount := LEAST(GREATEST(v_discount, 0), v_subtotal);

    v_total := v_subtotal - v_discount + v_delivery_fee;

    UPDATE public.orders
       SET discount_paisa = v_discount,
           total_paisa = v_total,
           applied_code = v_code,
           applied_code_type = 'review_reward'
     WHERE id = v_order_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'ORDER_UPDATE_FAILED';
    END IF;

    UPDATE public.review_reward_codes
       SET redeemed_at = now(),
           redeemed_order_id = v_order_id
     WHERE id = v_review_code_id
       AND redeemed_at IS NULL
       AND redeemed_order_id IS NULL;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'REWARD_CODE_ALREADY_USED';
    END IF;

    RETURN v_result || jsonb_build_object(
      'discount_paisa', v_discount,
      'total_paisa', v_total,
      'applied_code', v_code,
      'applied_code_type', 'review_reward',
      'reward_code', v_code,
      'gift_balance_remaining_paisa', NULL
    );
  END IF;


  -- ----------------------------------------------------------
  -- 5B. PROMO CODE OR GIFT CARD
  -- Lock the row to prevent concurrent over-redemption.
  -- ----------------------------------------------------------

  SELECT *
    INTO v_store_code
    FROM public.storefront_codes
   WHERE upper(btrim(code)) = v_code
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_INVALID';
  END IF;

  IF v_store_code.is_active IS NOT TRUE THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_INACTIVE';
  END IF;

  IF v_store_code.starts_at IS NOT NULL
     AND v_store_code.starts_at > now() THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_NOT_STARTED';
  END IF;

  IF v_store_code.expires_at IS NOT NULL
     AND v_store_code.expires_at <= now() THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_EXPIRED';
  END IF;

  IF v_store_code.max_redemptions IS NOT NULL
     AND v_store_code.redemption_count >= v_store_code.max_redemptions THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_LIMIT_REACHED';
  END IF;

  IF v_store_code.customer_email IS NOT NULL
     AND lower(btrim(v_store_code.customer_email)) <>
         lower(btrim(COALESCE(p_customer_email, ''))) THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_EMAIL_MISMATCH';
  END IF;

  IF v_subtotal < v_store_code.minimum_subtotal_paisa THEN
    RAISE EXCEPTION 'STOREFRONT_CODE_MINIMUM_NOT_MET';
  END IF;

  v_code_type := v_store_code.code_type;


  -- Promo discounts apply to product subtotal only.
  IF v_code_type = 'promo' THEN
    IF v_store_code.discount_type = 'percent' THEN
      v_discount := round(
        v_subtotal::numeric * v_store_code.discount_value / 100
      )::bigint;
    ELSE
      v_discount := v_store_code.discount_value;
    END IF;

    v_discount := LEAST(
      GREATEST(v_discount, 0),
      v_subtotal
    );

    IF v_discount <= 0 THEN
      RAISE EXCEPTION 'STOREFRONT_CODE_NO_DISCOUNT';
    END IF;

    v_total := v_subtotal - v_discount + v_delivery_fee;

    v_redemption_amount := v_discount;


  -- Gift cards apply to the full order total, including delivery.
  ELSIF v_code_type = 'gift' THEN
    IF v_store_code.balance_paisa <= 0 THEN
      RAISE EXCEPTION 'GIFT_CARD_EMPTY';
    END IF;

    v_discount := LEAST(
      v_store_code.balance_paisa,
      v_total
    );

    IF v_discount <= 0 THEN
      RAISE EXCEPTION 'GIFT_CARD_EMPTY';
    END IF;

    v_total := v_total - v_discount;
    v_redemption_amount := v_discount;

    v_remaining_balance :=
      v_store_code.balance_paisa - v_redemption_amount;

    UPDATE public.storefront_codes
       SET balance_paisa = v_remaining_balance,
           redemption_count = redemption_count + 1
     WHERE id = v_store_code.id;

  ELSE
    RAISE EXCEPTION 'STOREFRONT_CODE_INVALID';
  END IF;


  -- Update promo usage count.
  IF v_code_type = 'promo' THEN
    UPDATE public.storefront_codes
       SET redemption_count = redemption_count + 1
     WHERE id = v_store_code.id;
  END IF;


  -- Save the applied code and discount on the order.
  UPDATE public.orders
     SET discount_paisa = v_discount,
         total_paisa = v_total,
         applied_code = v_code,
         applied_code_type = v_code_type
   WHERE id = v_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_UPDATE_FAILED';
  END IF;


  -- Record redemption for audit and admin reporting.
  INSERT INTO public.storefront_code_redemptions (
    code_id,
    order_id,
    code,
    code_type,
    amount_paisa,
    customer_email
  )
  VALUES (
    v_store_code.id,
    v_order_id,
    v_code,
    v_code_type,
    v_redemption_amount,
    lower(btrim(p_customer_email))
  );


  RETURN v_result || jsonb_build_object(
    'discount_paisa', v_discount,
    'total_paisa', v_total,
    'applied_code', v_code,
    'applied_code_type', v_code_type,
    'reward_code', NULL,
    'gift_balance_remaining_paisa', v_remaining_balance
  );
END;
$$;


REVOKE ALL ON FUNCTION public.create_storefront_order_with_reward(
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer,
  text,
  text,
  text,
  jsonb,
  text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_storefront_order_with_reward(
  text,
  text,
  text,
  text,
  text,
  integer,
  text,
  integer,
  text,
  text,
  text,
  jsonb,
  text
) TO service_role;
