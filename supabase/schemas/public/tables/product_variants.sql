CREATE TABLE "public"."product_variants" (
  "id"                     uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "product_id"             uuid                     NOT NULL,
  "variant_name"           text                     NOT NULL,
  "option_values"          jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "sku"                    text,
  "price_paisa"            bigint,
  "compare_at_price_paisa" bigint,
  "stock_quantity"         integer                  NOT NULL DEFAULT 0,
  "image_url"              text,
  "is_active"              boolean                  NOT NULL DEFAULT true,
  "sort_order"             integer                  NOT NULL DEFAULT 0,
  "created_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"             timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "product_variants_compare_price_check" CHECK (((compare_at_price_paisa IS NULL) OR (compare_at_price_paisa > 0))),
  CONSTRAINT "product_variants_options_object_check" CHECK ((jsonb_typeof(option_values) = 'object'::text)),
  CONSTRAINT "product_variants_pkey" PRIMARY KEY (id),
  CONSTRAINT "product_variants_price_check" CHECK (((price_paisa IS NULL) OR (price_paisa > 0))),
  CONSTRAINT "product_variants_stock_check" CHECK ((stock_quantity >= 0)),
  CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

ALTER TABLE "public"."product_variants"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX product_variants_product_idx ON public.product_variants USING btree (product_id, sort_order);

CREATE UNIQUE INDEX product_variants_sku_unique_idx ON public.product_variants USING btree (sku)
  WHERE ((sku IS NOT NULL) AND (btrim(sku) <> ''::text));

CREATE TRIGGER set_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER sync_product_variant_stock_trigger
  AFTER INSERT OR DELETE OR UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_variant_stock();

CREATE POLICY "Admins can manage product variants" ON "public"."product_variants"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Public can view active product variants" ON "public"."product_variants"
  FOR SELECT
  TO "anon", "authenticated"
  USING (((is_active = true) AND (EXISTS ( SELECT 1
   FROM public.products
  WHERE ((products.id = product_variants.product_id) AND (products.is_published = true))))));

REVOKE ALL ON TABLE "public"."product_variants" FROM "anon";

GRANT SELECT ON TABLE "public"."product_variants" TO "anon";

REVOKE ALL ON TABLE "public"."product_variants" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."product_variants" TO "authenticated";

REVOKE ALL ON TABLE "public"."product_variants" FROM "service_role";
