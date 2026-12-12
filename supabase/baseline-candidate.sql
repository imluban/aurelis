-- AURELIS database baseline candidate
-- Generated from the refreshed production schema export.
-- Candidate only: not approved or applied.
-- Requires Supabase Auth and Storage schemas.
-- Does not install extensions or insert application data.

-- Source: .\supabase\schemas\public\adp_wipes.sql
-- Clears assumed destination defaults before creating objects.
-- Safe to load on a project that does not have those defaults.

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES FROM "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "anon";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES FROM "service_role";


-- Source: .\supabase\schemas\public\functions\set_updated_at.sql
CREATE OR REPLACE FUNCTION public.set_updated_at()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "postgres";

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\functions\sync_product_cover_image.sql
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

REVOKE ALL ON FUNCTION "public"."sync_product_cover_image"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."sync_product_cover_image"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."sync_product_cover_image"() TO "postgres";

REVOKE ALL ON FUNCTION "public"."sync_product_cover_image"() FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\functions\sync_product_variant_stock.sql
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

REVOKE ALL ON FUNCTION "public"."sync_product_variant_stock"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."sync_product_variant_stock"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."sync_product_variant_stock"() TO "postgres";

REVOKE ALL ON FUNCTION "public"."sync_product_variant_stock"() FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\admin_users.sql
CREATE TABLE "public"."admin_users" (
  "user_id"    uuid                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "admin_users_pkey" PRIMARY KEY (user_id),
  CONSTRAINT "admin_users_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE "public"."admin_users"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read their own record" ON "public"."admin_users"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = auth.uid()));

REVOKE ALL ON TABLE "public"."admin_users" FROM "authenticated";

GRANT SELECT ON TABLE "public"."admin_users" TO "authenticated";

REVOKE ALL ON TABLE "public"."admin_users" FROM "anon", "service_role";


-- Source: .\supabase\schemas\public\tables\categories.sql
CREATE TABLE "public"."categories" (
  "id"          uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"        text                     NOT NULL,
  "slug"        text                     NOT NULL,
  "description" text,
  "image_url"   text,
  "sort_order"  integer                  NOT NULL DEFAULT 0,
  "is_active"   boolean                  NOT NULL DEFAULT true,
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "categories_pkey" PRIMARY KEY (id),
  CONSTRAINT "categories_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."categories"
  ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Public can view active categories" ON "public"."categories"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((is_active = true));

REVOKE ALL ON TABLE "public"."categories" FROM "anon";

GRANT SELECT ON TABLE "public"."categories" TO "anon";

REVOKE ALL ON TABLE "public"."categories" FROM "authenticated";

GRANT SELECT ON TABLE "public"."categories" TO "authenticated";

REVOKE ALL ON TABLE "public"."categories" FROM "service_role";


-- Source: .\supabase\schemas\public\tables\customers.sql
CREATE TABLE "public"."customers" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "full_name"  text                     NOT NULL,
  "phone"      text                     NOT NULL,
  "email"      text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "customers_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."customers"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX customers_phone_idx ON public.customers USING btree (phone);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE "public"."customers" FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\newsletter_subscribers.sql
CREATE TABLE "public"."newsletter_subscribers" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "email"      text                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "newsletter_subscribers_email_length" CHECK ((char_length(email) <= 254)),
  CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."newsletter_subscribers"
  ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX newsletter_subscribers_email_unique ON public.newsletter_subscribers USING btree (lower(email));

CREATE POLICY "Allow public newsletter subscriptions" ON "public"."newsletter_subscribers"
  FOR INSERT
  TO "anon"
  WITH CHECK ((((char_length(email) >= 5) AND (char_length(email) <= 254)) AND (email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'::text)));

REVOKE ALL ON TABLE "public"."newsletter_subscribers" FROM "anon";

GRANT INSERT ON TABLE "public"."newsletter_subscribers" TO "anon";

REVOKE ALL ON TABLE "public"."newsletter_subscribers" FROM "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\products.sql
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


-- Source: .\supabase\schemas\public\tables\product_images.sql
CREATE TABLE "public"."product_images" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "product_id"   uuid                     NOT NULL,
  "image_url"    text                     NOT NULL,
  "storage_path" text,
  "alt_text"     text,
  "sort_order"   integer                  NOT NULL DEFAULT 0,
  "is_primary"   boolean                  NOT NULL DEFAULT false,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "product_images_pkey" PRIMARY KEY (id),
  CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

ALTER TABLE "public"."product_images"
  ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX product_images_one_primary_idx ON public.product_images USING btree (product_id)
  WHERE (is_primary = true);

CREATE INDEX product_images_product_order_idx ON public.product_images USING btree (product_id, sort_order);

CREATE UNIQUE INDEX product_images_unique_url_idx ON public.product_images USING btree (product_id, image_url);

CREATE TRIGGER sync_product_cover_image_trigger
  AFTER INSERT OR DELETE OR UPDATE ON public.product_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_cover_image();

CREATE POLICY "Admins can manage product images" ON "public"."product_images"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Public can view published product images" ON "public"."product_images"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.products
  WHERE ((products.id = product_images.product_id) AND (products.is_published = true)))));

REVOKE ALL ON TABLE "public"."product_images" FROM "anon";

GRANT SELECT ON TABLE "public"."product_images" TO "anon";

REVOKE ALL ON TABLE "public"."product_images" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."product_images" TO "authenticated";

REVOKE ALL ON TABLE "public"."product_images" FROM "service_role";


-- Source: .\supabase\schemas\public\tables\product_variants.sql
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


-- Source: .\supabase\schemas\public\tables\product_attributes.sql
CREATE TABLE "public"."product_attributes" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "product_id"      uuid                     NOT NULL,
  "attribute_name"  text                     NOT NULL,
  "attribute_value" text                     NOT NULL,
  "sort_order"      integer                  NOT NULL DEFAULT 0,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "product_attributes_pkey" PRIMARY KEY (id),
  CONSTRAINT "product_attributes_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

ALTER TABLE "public"."product_attributes"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX product_attributes_product_order_idx ON public.product_attributes USING btree (product_id, sort_order);

CREATE POLICY "Admins can manage product attributes" ON "public"."product_attributes"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))))
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid()))));

CREATE POLICY "Public can view published product attributes" ON "public"."product_attributes"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.products
  WHERE ((products.id = product_attributes.product_id) AND (products.is_published = true)))));

REVOKE ALL ON TABLE "public"."product_attributes" FROM "anon";

GRANT SELECT ON TABLE "public"."product_attributes" TO "anon";

REVOKE ALL ON TABLE "public"."product_attributes" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."product_attributes" TO "authenticated";

REVOKE ALL ON TABLE "public"."product_attributes" FROM "service_role";


-- Source: .\supabase\schemas\public\tables\orders.sql
CREATE TABLE "public"."orders" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "order_number"        text                     NOT NULL,
  "customer_id"         uuid,
  "customer_name"       text                     NOT NULL,
  "customer_phone"      text                     NOT NULL,
  "customer_email"      text,
  "delivery_address"    text                     NOT NULL,
  "delivery_area"       text,
  "district_name"       text                     NOT NULL,
  "district_id"         integer                  NOT NULL,
  "police_station_name" text                     NOT NULL,
  "police_station_id"   integer                  NOT NULL,
  "delivery_method"     text                     NOT NULL DEFAULT 'standard'::text,
  "payment_method"      text                     NOT NULL,
  "order_status"        text                     NOT NULL DEFAULT 'pending'::text,
  "payment_status"      text                     NOT NULL DEFAULT 'unpaid'::text,
  "subtotal_paisa"      bigint                   NOT NULL,
  "delivery_fee_paisa"  bigint                   NOT NULL DEFAULT 0,
  "discount_paisa"      bigint                   NOT NULL DEFAULT 0,
  "total_paisa"         bigint                   NOT NULL,
  "customer_note"       text,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE SET NULL,
  CONSTRAINT "orders_delivery_fee_paisa_check" CHECK ((delivery_fee_paisa >= 0)),
  CONSTRAINT "orders_delivery_method_check" CHECK ((delivery_method = ANY (ARRAY['standard'::text, 'express'::text]))),
  CONSTRAINT "orders_discount_paisa_check" CHECK ((discount_paisa >= 0)),
  CONSTRAINT "orders_order_number_key" UNIQUE (order_number),
  CONSTRAINT "orders_order_status_check"
    CHECK ((order_status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'processing'::text, 'shipped'::text, 'delivered'::text, 'cancelled'::text]))),
  CONSTRAINT "orders_payment_method_check" CHECK ((payment_method = ANY (ARRAY['cod'::text, 'bkash'::text, 'nagad'::text, 'bank_transfer'::text]))),
  CONSTRAINT "orders_payment_status_check" CHECK ((payment_status = ANY (ARRAY['unpaid'::text, 'pending'::text, 'paid'::text, 'failed'::text, 'refunded'::text]))),
  CONSTRAINT "orders_pkey" PRIMARY KEY (id),
  CONSTRAINT "orders_subtotal_paisa_check" CHECK ((subtotal_paisa >= 0)),
  CONSTRAINT "orders_total_paisa_check" CHECK ((total_paisa >= 0))
);

ALTER TABLE "public"."orders"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX orders_created_at_idx ON public.orders USING btree (created_at DESC);

CREATE INDEX orders_customer_id_idx ON public.orders USING btree (customer_id);

CREATE INDEX orders_status_idx ON public.orders USING btree (order_status);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE "public"."orders" FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\order_items.sql
CREATE TABLE "public"."order_items" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "order_id"          uuid                     NOT NULL,
  "product_id"        uuid,
  "product_name"      text                     NOT NULL,
  "product_sku"       text,
  "product_image_url" text,
  "quantity"          integer                  NOT NULL,
  "unit_price_paisa"  bigint                   NOT NULL,
  "line_total_paisa"  bigint                   NOT NULL,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "order_items_line_total_paisa_check" CHECK ((line_total_paisa >= 0)),
  CONSTRAINT "order_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "order_items_quantity_check" CHECK ((quantity > 0)),
  CONSTRAINT "order_items_unit_price_paisa_check" CHECK ((unit_price_paisa >= 0)),
  CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE,
  CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL
);

ALTER TABLE "public"."order_items"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX order_items_order_id_idx ON public.order_items USING btree (order_id);

REVOKE ALL ON TABLE "public"."order_items" FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\payments.sql
CREATE TABLE "public"."payments" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "order_id"              uuid                     NOT NULL,
  "payment_method"        text                     NOT NULL,
  "amount_paisa"          bigint                   NOT NULL,
  "payment_status"        text                     NOT NULL DEFAULT 'pending'::text,
  "transaction_reference" text,
  "provider_reference"    text,
  "paid_at"               timestamp with time zone,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "payments_amount_paisa_check" CHECK ((amount_paisa >= 0)),
  CONSTRAINT "payments_order_id_fkey" FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE,
  CONSTRAINT "payments_payment_method_check" CHECK ((payment_method = ANY (ARRAY['cod'::text, 'bkash'::text, 'nagad'::text, 'bank_transfer'::text]))),
  CONSTRAINT "payments_payment_status_check" CHECK ((payment_status = ANY (ARRAY['pending'::text, 'paid'::text, 'failed'::text, 'refunded'::text]))),
  CONSTRAINT "payments_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."payments"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX payments_order_id_idx ON public.payments USING btree (order_id);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE "public"."payments" FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\public\tables\shipments.sql
CREATE TABLE "public"."shipments" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "order_id"              uuid                     NOT NULL,
  "courier"               text                     NOT NULL DEFAULT 'steadfast'::text,
  "courier_invoice"       text,
  "consignment_id"        text,
  "tracking_code"         text,
  "shipment_status"       text                     NOT NULL DEFAULT 'not_created'::text,
  "delivery_charge_paisa" bigint,
  "raw_courier_response"  jsonb,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "shipments_consignment_id_key" UNIQUE (consignment_id),
  CONSTRAINT "shipments_courier_invoice_key" UNIQUE (courier_invoice),
  CONSTRAINT "shipments_delivery_charge_paisa_check" CHECK (((delivery_charge_paisa IS NULL) OR (delivery_charge_paisa >= 0))),
  CONSTRAINT "shipments_order_id_fkey" FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE,
  CONSTRAINT "shipments_order_id_key" UNIQUE (order_id),
  CONSTRAINT "shipments_pkey" PRIMARY KEY (id),
  CONSTRAINT "shipments_shipment_status_check"
    CHECK ((shipment_status = ANY (ARRAY['not_created'::text, 'created'::text, 'in_transit'::text, 'delivered'::text, 'cancelled'::text, 'returned'::text, 'failed'::text]))),
  CONSTRAINT "shipments_tracking_code_key" UNIQUE (tracking_code)
);

ALTER TABLE "public"."shipments"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX shipments_tracking_code_idx ON public.shipments USING btree (tracking_code);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE "public"."shipments" FROM "anon", "authenticated", "service_role";


-- Source: .\supabase\schemas\storage\tables\objects.sql
CREATE POLICY "Admins can delete product images" ON "storage"."objects"
  FOR DELETE
  TO "authenticated"
  USING (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid())))));

CREATE POLICY "Admins can update product images" ON "storage"."objects"
  FOR UPDATE
  TO "authenticated"
  USING (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid())))))
  WITH CHECK (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid())))));

CREATE POLICY "Admins can upload product images" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid())))));

CREATE POLICY "Admins can view product images" ON "storage"."objects"
  FOR SELECT
  TO "authenticated"
  USING (((bucket_id = 'product-images'::text) AND (EXISTS ( SELECT 1
   FROM public.admin_users
  WHERE (admin_users.user_id = auth.uid())))));


-- Source: .\supabase\schemas\public\default_privileges.sql
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS FROM PUBLIC;


-- AURELIS: Automatically enable RLS on newly created public tables.
-- Installed after the baseline objects so it protects future DDL.

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
RETURNS event_trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
    IF cmd.schema_name IS NOT NULL
       AND cmd.schema_name IN ('public')
       AND cmd.schema_name NOT IN ('pg_catalog','information_schema')
       AND cmd.schema_name NOT LIKE 'pg_toast%'
       AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname
        INTO tbl
        FROM pg_catalog.pg_class c
        WHERE c.oid = cmd.objid;

        EXECUTE format(
          'alter table if exists %I.%I enable row level security',
          cmd.schema_name,
          tbl
        );

        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
    ELSE
      RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)',
        cmd.object_identity,
        cmd.schema_name;
    END IF;
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION public.rls_auto_enable()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO postgres;

CREATE EVENT TRIGGER ensure_rls
  ON ddl_command_end
  WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  EXECUTE FUNCTION public.rls_auto_enable();
