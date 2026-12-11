CREATE TABLE "public"."products" (
  "id"                     uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "category_id"            uuid,
  "name"                   text                     NOT NULL,
  "slug"                   text                     NOT NULL,
  "sku"                    text,
  "short_description"      text,
  "description"            text,
  "price_paisa"            bigint                   NOT NULL,
  "compare_at_price_paisa" bigint,
  "stock_quantity"         integer                  NOT NULL DEFAULT 0,
  "weight_grams"           integer,
  "product_type"           text                     NOT NULL DEFAULT 'physical'::text,
  "image_url"              text,
  "is_published"           boolean                  NOT NULL DEFAULT false,
  "is_featured"            boolean                  NOT NULL DEFAULT false,
  "created_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "brand"                  text,
  "sale_price_paisa"       bigint,
  "sale_starts_at"         timestamp with time zone,
  "sale_ends_at"           timestamp with time zone,
  "low_stock_threshold"    integer                  NOT NULL DEFAULT 5,
  "allow_backorder"        boolean                  NOT NULL DEFAULT false,
  "dimension_length_cm"    numeric(10,2),
  "dimension_width_cm"     numeric(10,2),
  "dimension_height_cm"    numeric(10,2),
  "shipping_class"         text,
  "is_fragile"             boolean                  NOT NULL DEFAULT false,
  "seo_title"              text,
  "seo_description"        text,
  "tags"                   text[]                   NOT NULL DEFAULT '{}'::text[],
  "is_new_arrival"         boolean                  NOT NULL DEFAULT false,
  "is_bestseller"          boolean                  NOT NULL DEFAULT false,
  "publish_at"             timestamp with time zone,
  CONSTRAINT "products_category_id_fkey" FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL,
  CONSTRAINT "products_compare_at_price_paisa_check" CHECK (((compare_at_price_paisa IS NULL) OR (compare_at_price_paisa >= 0))),
  CONSTRAINT "products_dimensions_check"
    CHECK
    ((((dimension_length_cm IS NULL) OR (dimension_length_cm >= (0)::numeric)) AND ((dimension_width_cm IS NULL) OR (dimension_width_cm >= (0)::numeric)) AND ((dimension_height_cm
    IS NULL) OR (dimension_height_cm >= (0)::numeric)))),
  CONSTRAINT "products_low_stock_threshold_check" CHECK ((low_stock_threshold >= 0)),
  CONSTRAINT "products_pkey" PRIMARY KEY (id),
  CONSTRAINT "products_price_paisa_check" CHECK ((price_paisa >= 0)),
  CONSTRAINT "products_product_type_check" CHECK ((product_type = ANY (ARRAY['physical'::text, 'digital'::text]))),
  CONSTRAINT "products_sale_dates_check" CHECK (((sale_starts_at IS NULL) OR (sale_ends_at IS NULL) OR (sale_ends_at > sale_starts_at))),
  CONSTRAINT "products_sale_price_check" CHECK (((sale_price_paisa IS NULL) OR (sale_price_paisa > 0))),
  CONSTRAINT "products_sku_key" UNIQUE (sku),
  CONSTRAINT "products_slug_key" UNIQUE (slug),
  CONSTRAINT "products_stock_quantity_check" CHECK ((stock_quantity >= 0)),
  CONSTRAINT "products_weight_grams_check" CHECK (((weight_grams IS NULL) OR (weight_grams > 0)))
);

ALTER TABLE "public"."products"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX products_bestseller_idx ON public.products USING btree (is_bestseller)
  WHERE (is_published = true);

CREATE INDEX products_brand_idx ON public.products USING btree (brand);

CREATE INDEX products_new_arrival_idx ON public.products USING btree (is_new_arrival)
  WHERE (is_published = true);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Admins can delete products" ON "public"."products"
  FOR DELETE
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Admins can insert products" ON "public"."products"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Admins can update products" ON "public"."products"
  FOR UPDATE
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Admins can view all products" ON "public"."products"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Public can view published products" ON "public"."products"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((is_published = true));

REVOKE ALL ON TABLE "public"."products" FROM "anon";

GRANT SELECT ON TABLE "public"."products" TO "anon";

REVOKE ALL ON TABLE "public"."products" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."products" TO "authenticated";

REVOKE ALL ON TABLE "public"."products" FROM "service_role";
