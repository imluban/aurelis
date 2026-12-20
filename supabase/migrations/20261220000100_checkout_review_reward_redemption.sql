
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
  v_order_number text;
  v_subtotal bigint;
  v_delivery_fee bigint;
  v_discount bigint := 0;
  v_total bigint;
  v_reward_code text;
  v_code_id uuid;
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
  v_order_number := v_result ->> 'order_number';
  v_subtotal := (v_result ->> 'subtotal_paisa')::bigint;
  v_delivery_fee := COALESCE(
    (v_result ->> 'delivery_fee_paisa')::bigint,
    0
  );

  v_reward_code := upper(btrim(COALESCE(p_reward_code, '')));

  -- No reward code: preserve the normal checkout behavior.
  IF v_reward_code = '' THEN
    RETURN v_result || jsonb_build_object(
      'discount_paisa', 0,
      'reward_code', NULL
    );
  END IF;

  IF length(v_reward_code) > 64 THEN
    RAISE EXCEPTION 'REWARD_CODE_INVALID';
  END IF;

  -- Lock the customer's unused reward code.
  -- The email must match the reward account that owns the code.
  SELECT c.id
  INTO v_code_id
  FROM public.review_reward_codes AS c
  INNER JOIN public.review_reward_accounts AS a
    ON a.id = c.account_id
  WHERE upper(c.code) = v_reward_code
    AND a.email_normalized = lower(btrim(COALESCE(p_customer_email, '')))
    AND c.redeemed_at IS NULL
    AND c.redeemed_order_id IS NULL
  FOR UPDATE OF c;

  IF v_code_id IS NULL THEN
    RAISE EXCEPTION 'REWARD_CODE_INVALID';
  END IF;

  -- 30% off the product subtotal only.
  -- Delivery charges are excluded.
  v_discount := round(v_subtotal::numeric * 30 / 100)::bigint;

  v_discount := LEAST(
    GREATEST(v_discount, 0),
    v_subtotal
  );

  v_total := v_subtotal - v_discount + v_delivery_fee;

  -- Save the discount against the order.
  UPDATE public.orders
  SET
    discount_paisa = v_discount,
    total_paisa = v_total
  WHERE id = v_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_UPDATE_FAILED';
  END IF;

  -- Redeem the reward code exactly once.
  UPDATE public.review_reward_codes
  SET
    redeemed_at = now(),
    redeemed_order_id = v_order_id
  WHERE id = v_code_id
    AND redeemed_at IS NULL
    AND redeemed_order_id IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REWARD_CODE_ALREADY_USED';
  END IF;

  RETURN v_result || jsonb_build_object(
    'discount_paisa', v_discount,
    'total_paisa', v_total,
    'reward_code', v_reward_code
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
