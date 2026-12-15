-- AURELIS: Explicitly reject NULL moderation statuses.

CREATE OR REPLACE FUNCTION public.moderate_product_review(
  p_review_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_aurelis_admin() THEN
    RAISE EXCEPTION 'You are not authorized to moderate reviews.';
  END IF;

  IF p_status IS NULL
     OR p_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid moderation status.';
  END IF;

  UPDATE public.product_reviews
  SET status = p_status
  WHERE id = p_review_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending review was not found.';
  END IF;
END;
$function$;
