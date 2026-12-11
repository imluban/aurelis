CREATE OR REPLACE FUNCTION public.sync_product_variant_stock()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    UPDATE public.products
    SET stock_quantity = (
      SELECT COALESCE(SUM(stock_quantity), 0)::INTEGER
      FROM public.product_variants
      WHERE product_id = OLD.product_id
        AND is_active = TRUE
    )
    WHERE id = OLD.product_id;
  END IF;

  IF TG_OP <> 'DELETE' THEN
    UPDATE public.products
    SET stock_quantity = (
      SELECT COALESCE(SUM(stock_quantity), 0)::INTEGER
      FROM public.product_variants
      WHERE product_id = NEW.product_id
        AND is_active = TRUE
    )
    WHERE id = NEW.product_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."sync_product_variant_stock"() TO PUBLIC;

REVOKE ALL ON FUNCTION "public"."sync_product_variant_stock"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."sync_product_variant_stock"() TO "postgres";

REVOKE ALL ON FUNCTION "public"."sync_product_variant_stock"() FROM "anon", "authenticated", "service_role";
