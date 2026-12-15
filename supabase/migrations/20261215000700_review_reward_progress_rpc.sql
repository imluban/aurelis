-- AURELIS: Return reward progress only after a delivered
-- order number and its checkout email have been verified.

CREATE OR REPLACE FUNCTION public.get_review_reward_progress(
  p_order_number text,
  p_email text
)
RETURNS TABLE (
  progress_count integer,
  rewards_earned integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text;
BEGIN
  v_email := lower(btrim(coalesce(p_email, '')));

  -- Do not reveal reward progress without a matching
  -- delivered order and checkout email.
  IF char_length(v_email) NOT BETWEEN 5 AND 254
     OR char_length(btrim(coalesce(p_order_number, ''))) = 0
     OR NOT EXISTS (
       SELECT 1
       FROM public.orders AS o
       WHERE o.order_number = btrim(p_order_number)
         AND lower(btrim(coalesce(o.customer_email, ''))) = v_email
         AND o.order_status = 'delivered'
     )
  THEN
    RETURN;
  END IF;

  -- A verified customer may not have submitted a review yet.
  -- In that case, return zero progress.
  RETURN QUERY
  SELECT
    COALESCE(a.progress_count, 0),
    COALESCE(a.rewards_earned, 0)
  FROM (SELECT 1) AS verified_customer
  LEFT JOIN public.review_reward_accounts AS a
    ON a.email_normalized = v_email;
END;
$$;

REVOKE ALL ON FUNCTION
  public.get_review_reward_progress(text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.get_review_reward_progress(text, text)
TO service_role;
