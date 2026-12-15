-- AURELIS: Allow trusted server-side API routes to call review RPCs.

GRANT EXECUTE ON FUNCTION public.get_reviewable_order_items(
  text,
  text
)
TO service_role;

GRANT EXECUTE ON FUNCTION public.submit_product_review(
  text,
  text,
  uuid,
  text,
  integer,
  text,
  text
)
TO service_role;
