CREATE OR REPLACE FUNCTION public.sync_product_cover_image()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
DECLARE
  target_product_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_product_id := OLD.product_id;
  ELSE
    target_product_id := NEW.product_id;
  END IF;

  UPDATE public.products
  SET image_url = (
    SELECT image_url
    FROM public.product_images
    WHERE product_id = target_product_id
    ORDER BY is_primary DESC, sort_order ASC, created_at ASC
    LIMIT 1
  )
  WHERE id = target_product_id;

  IF TG_OP = 'UPDATE'
     AND OLD.product_id IS DISTINCT FROM NEW.product_id THEN
    UPDATE public.products
    SET image_url = (
      SELECT image_url
      FROM public.product_images
      WHERE product_id = OLD.product_id
      ORDER BY is_primary DESC, sort_order ASC, created_at ASC
      LIMIT 1
    )
    WHERE id = OLD.product_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."sync_product_cover_image"() TO PUBLIC;

REVOKE ALL ON FUNCTION "public"."sync_product_cover_image"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."sync_product_cover_image"() TO "postgres";

REVOKE ALL ON FUNCTION "public"."sync_product_cover_image"() FROM "anon", "authenticated", "service_role";
