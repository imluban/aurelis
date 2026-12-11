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
