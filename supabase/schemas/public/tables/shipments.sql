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
