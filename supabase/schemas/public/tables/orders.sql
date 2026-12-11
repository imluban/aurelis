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
