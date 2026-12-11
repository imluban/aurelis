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
