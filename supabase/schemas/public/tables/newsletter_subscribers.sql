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
