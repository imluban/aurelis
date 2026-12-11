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
