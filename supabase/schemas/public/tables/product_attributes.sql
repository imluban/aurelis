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
