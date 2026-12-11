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
