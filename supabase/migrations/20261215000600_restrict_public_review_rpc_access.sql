-- AURELIS: Route customer review operations through trusted server APIs.

REVOKE ALL ON FUNCTION public.get_reviewable_order_items(
  text,
  text
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_reviewable_order_items(
  text,
  text
)
TO service_role;


REVOKE ALL ON FUNCTION public.submit_product_review(
  text,
  text,
  uuid,
  text,
  integer,
  text,
  text
)
FROM PUBLIC, anon, authenticated;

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
