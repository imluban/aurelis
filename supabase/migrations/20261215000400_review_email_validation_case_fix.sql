
-- AURELIS: Fix email validation after normalizing addresses to lowercase.

CREATE OR REPLACE FUNCTION public.submit_product_review(
  p_order_number text,
  p_email text,
  p_order_item_id uuid,
  p_reviewer_name text,
  p_rating integer,
  p_title text,
  p_body text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_id uuid;
  v_order_item_product_id uuid;
  v_account_id uuid;
  v_review_id uuid;
  v_email text;
BEGIN
  v_email := lower(btrim(coalesce(p_email, '')));

  IF char_length(v_email) NOT BETWEEN 5 AND 254
     OR v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' THEN
    RAISE EXCEPTION 'Please enter a valid checkout email address.';
  END IF;

  IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5.';
  END IF;

  IF char_length(btrim(coalesce(p_reviewer_name, ''))) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Please enter a valid reviewer name.';
  END IF;

  IF char_length(btrim(coalesce(p_body, ''))) NOT BETWEEN 20 AND 3000 THEN
    RAISE EXCEPTION 'Your review must contain between 20 and 3000 characters.';
  END IF;

  IF p_title IS NOT NULL AND char_length(p_title) > 150 THEN
    RAISE EXCEPTION 'Review title cannot exceed 150 characters.';
  END IF;

  SELECT o.id
  INTO v_order_id
  FROM public.orders AS o
  WHERE
    o.order_number = btrim(coalesce(p_order_number, ''))
    AND lower(btrim(coalesce(o.customer_email, ''))) = v_email
    AND o.order_status = 'delivered';

  IF v_order_id IS NULL THEN
    RAISE EXCEPTION 'We could not verify a delivered order with those details.';
  END IF;

  SELECT oi.product_id
  INTO v_order_item_product_id
  FROM public.order_items AS oi
  WHERE
    oi.id = p_order_item_id
    AND oi.order_id = v_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This product is not part of the verified order.';
  END IF;

  INSERT INTO public.review_reward_accounts (email_normalized)
  VALUES (v_email)
  ON CONFLICT (email_normalized)
  DO UPDATE SET updated_at = now()
  RETURNING id INTO v_account_id;

  INSERT INTO public.product_reviews (
    order_id,
    order_item_id,
    product_id,
    account_id,
    reviewer_name,
    rating,
    title,
    body,
    status
  )
  VALUES (
    v_order_id,
    p_order_item_id,
    v_order_item_product_id,
    v_account_id,
    btrim(p_reviewer_name),
    p_rating,
    NULLIF(btrim(coalesce(p_title, '')), ''),
    btrim(p_body),
    'pending'
  )
  RETURNING id INTO v_review_id;

  RETURN v_review_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_product_review(
  text, text, uuid, text, integer, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_product_review(
  text, text, uuid, text, integer, text, text
) TO anon, authenticated, service_role;
