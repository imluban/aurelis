
-- ============================================================
-- AURELIS: PRODUCT REVIEWS & FIVE-STEP REWARD SYSTEM
-- Migration: 20261214000000_product_reviews_and_rewards.sql
-- ============================================================

-- ------------------------------------------------------------
-- 1. REVIEW REWARD ACCOUNTS
-- One account per normalized email address.
-- Progress is credited only after a review is approved.
-- ------------------------------------------------------------

CREATE TABLE public.review_reward_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_normalized text NOT NULL UNIQUE,
  progress_count integer NOT NULL DEFAULT 0,
  rewards_earned integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT review_reward_accounts_email_length
    CHECK (char_length(email_normalized) BETWEEN 5 AND 254),

  CONSTRAINT review_reward_accounts_progress_check
    CHECK (progress_count BETWEEN 0 AND 4),

  CONSTRAINT review_reward_accounts_rewards_check
    CHECK (rewards_earned >= 0)
);

CREATE TRIGGER set_review_reward_accounts_updated_at
  BEFORE UPDATE ON public.review_reward_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();


-- ------------------------------------------------------------
-- 2. REVIEW REWARD CODES
-- Each completed five-review cycle creates one unique code.
-- Discount configuration and checkout redemption are separate
-- future integrations.
-- ------------------------------------------------------------

CREATE TABLE public.review_reward_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL
    REFERENCES public.review_reward_accounts(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  cycle_number integer NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  redeemed_at timestamptz,
  redeemed_order_id uuid
    REFERENCES public.orders(id) ON DELETE SET NULL,

  CONSTRAINT review_reward_codes_cycle_check
    CHECK (cycle_number > 0),

  CONSTRAINT review_reward_codes_redemption_check
    CHECK (
      (redeemed_at IS NULL AND redeemed_order_id IS NULL)
      OR
      (redeemed_at IS NOT NULL AND redeemed_order_id IS NOT NULL)
    ),

  CONSTRAINT review_reward_codes_account_cycle_unique
    UNIQUE (account_id, cycle_number)
);

CREATE INDEX review_reward_codes_account_id_idx
  ON public.review_reward_codes(account_id);


-- ------------------------------------------------------------
-- 3. PRODUCT REVIEWS
-- One review per purchased order item.
-- Reviews begin as pending and require admin approval.
-- ------------------------------------------------------------

CREATE TABLE public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  order_id uuid NOT NULL
    REFERENCES public.orders(id) ON DELETE CASCADE,

  order_item_id uuid NOT NULL UNIQUE
    REFERENCES public.order_items(id) ON DELETE CASCADE,

  product_id uuid
    REFERENCES public.products(id) ON DELETE SET NULL,

  account_id uuid NOT NULL
    REFERENCES public.review_reward_accounts(id) ON DELETE RESTRICT,

  reviewer_name text NOT NULL,
  rating integer NOT NULL,
  title text,
  body text NOT NULL,

  status text NOT NULL DEFAULT 'pending',

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT product_reviews_rating_check
    CHECK (rating BETWEEN 1 AND 5),

  CONSTRAINT product_reviews_status_check
    CHECK (status IN ('pending', 'approved', 'rejected')),

  CONSTRAINT product_reviews_name_length
    CHECK (char_length(btrim(reviewer_name)) BETWEEN 2 AND 100),

  CONSTRAINT product_reviews_title_length
    CHECK (title IS NULL OR char_length(title) <= 150),

  CONSTRAINT product_reviews_body_length
    CHECK (char_length(btrim(body)) BETWEEN 20 AND 3000)
);

CREATE INDEX product_reviews_product_id_idx
  ON public.product_reviews(product_id);

CREATE INDEX product_reviews_status_created_at_idx
  ON public.product_reviews(status, created_at DESC);

CREATE TRIGGER set_product_reviews_updated_at
  BEFORE UPDATE ON public.product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();


-- ------------------------------------------------------------
-- 4. ENABLE ROW LEVEL SECURITY
-- No direct public access to reward accounts or reward codes.
-- ------------------------------------------------------------

ALTER TABLE public.review_reward_accounts
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.review_reward_codes
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.product_reviews
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.review_reward_accounts
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON TABLE public.review_reward_codes
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON TABLE public.product_reviews
  FROM PUBLIC, anon, authenticated, service_role;


-- ------------------------------------------------------------
-- 5. ADMIN CHECK
-- Uses the existing admin_users.user_id relationship.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_aurelis_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_aurelis_admin()
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_aurelis_admin()
  TO authenticated;


-- ------------------------------------------------------------
-- 6. FIND REVIEWABLE ORDER ITEMS
-- Requires matching order number + checkout email.
-- Only delivered orders are eligible.
-- Already-reviewed items are excluded.
-- Returns product information only, not customer details.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_reviewable_order_items(
  p_order_number text,
  p_email text
)
RETURNS TABLE (
  order_item_id uuid,
  product_id uuid,
  product_name text,
  product_image_url text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    oi.id,
    oi.product_id,
    oi.product_name,
    oi.product_image_url
  FROM public.orders AS o
  JOIN public.order_items AS oi
    ON oi.order_id = o.id
  WHERE
    o.order_number = btrim(p_order_number)
    AND lower(btrim(coalesce(o.customer_email, '')))
        = lower(btrim(p_email))
    AND o.order_status = 'delivered'
    AND NOT EXISTS (
      SELECT 1
      FROM public.product_reviews AS pr
      WHERE pr.order_item_id = oi.id
    )
    AND char_length(btrim(coalesce(p_order_number, ''))) > 0
    AND char_length(btrim(coalesce(p_email, ''))) BETWEEN 5 AND 254;
$$;

REVOKE ALL ON FUNCTION public.get_reviewable_order_items(text, text)
  FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_reviewable_order_items(text, text)
  TO anon, authenticated;


-- ------------------------------------------------------------
-- 7. SUBMIT A PRODUCT REVIEW
-- Validates the order, email, delivery status and purchased item.
-- Creates or reuses the email's reward account.
-- A review cannot be submitted twice for the same order item.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.submit_product_review(
  p_order_number text,
  p_email text,
  p_order_item_id uuid,
  p_reviewer_name text,
  p_rating integer,
  p_title text,
  p_body text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_id uuid;
  v_order_item_product_id uuid;
  v_account_id uuid;
  v_review_id uuid;
  v_email text;
BEGIN
  v_email := lower(btrim(coalesce(p_email, '')));

  IF char_length(v_email) NOT BETWEEN 5 AND 254
     OR v_email !~ '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'Please enter a valid checkout email address.';
  END IF;

  IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5.';
  END IF;

  IF char_length(btrim(coalesce(p_reviewer_name, ''))) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Please enter a valid reviewer name.';
  END IF;

  IF char_length(btrim(coalesce(p_body, ''))) NOT BETWEEN 20 AND 3000 THEN
    RAISE EXCEPTION 'Your review must contain between 20 and 3000 characters.';
  END IF;

  IF p_title IS NOT NULL AND char_length(p_title) > 150 THEN
    RAISE EXCEPTION 'Review title cannot exceed 150 characters.';
  END IF;

  SELECT o.id
  INTO v_order_id
  FROM public.orders AS o
  WHERE
    o.order_number = btrim(coalesce(p_order_number, ''))
    AND lower(btrim(coalesce(o.customer_email, ''))) = v_email
    AND o.order_status = 'delivered';

  IF v_order_id IS NULL THEN
    RAISE EXCEPTION 'We could not verify a delivered order with those details.';
  END IF;

  SELECT oi.product_id
  INTO v_order_item_product_id
  FROM public.order_items AS oi
  WHERE
    oi.id = p_order_item_id
    AND oi.order_id = v_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This product is not part of the verified order.';
  END IF;

  INSERT INTO public.review_reward_accounts (email_normalized)
  VALUES (v_email)
  ON CONFLICT (email_normalized)
  DO UPDATE SET updated_at = now()
  RETURNING id INTO v_account_id;

  INSERT INTO public.product_reviews (
    order_id,
    order_item_id,
    product_id,
    account_id,
    reviewer_name,
    rating,
    title,
    body,
    status
  )
  VALUES (
    v_order_id,
    p_order_item_id,
    v_order_item_product_id,
    v_account_id,
    btrim(p_reviewer_name),
    p_rating,
    NULLIF(btrim(coalesce(p_title, '')), ''),
    btrim(p_body),
    'pending'
  )
  RETURNING id INTO v_review_id;

  RETURN v_review_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_product_review(
  text, text, uuid, text, integer, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_product_review(
  text, text, uuid, text, integer, text, text
) TO anon, authenticated;


-- ------------------------------------------------------------
-- 8. CREDIT REWARD PROGRESS AFTER APPROVAL
-- The fifth approved review creates a reward code and resets
-- the progress counter for the next cycle.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.credit_approved_review_reward()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_progress integer;
  v_rewards_earned integer;
  v_cycle_number integer;
  v_code text;
BEGIN
  IF OLD.status IS DISTINCT FROM 'approved'
     AND NEW.status = 'approved' THEN

    SELECT
      progress_count,
      rewards_earned
    INTO
      v_progress,
      v_rewards_earned
    FROM public.review_reward_accounts
    WHERE id = NEW.account_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Review reward account was not found.';
    END IF;

    IF v_progress = 4 THEN
      v_cycle_number := v_rewards_earned + 1;

      v_code := 'AUR-' ||
        upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

      INSERT INTO public.review_reward_codes (
        account_id,
        code,
        cycle_number
      )
      VALUES (
        NEW.account_id,
        v_code,
        v_cycle_number
      );

      UPDATE public.review_reward_accounts
      SET
        progress_count = 0,
        rewards_earned = v_cycle_number,
        updated_at = now()
      WHERE id = NEW.account_id;
    ELSE
      UPDATE public.review_reward_accounts
      SET
        progress_count = progress_count + 1,
        updated_at = now()
      WHERE id = NEW.account_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER credit_approved_review_reward
  AFTER UPDATE OF status ON public.product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.credit_approved_review_reward();


-- ------------------------------------------------------------
-- 9. ADMIN REVIEW MODERATION
-- Only an authenticated AURELIS admin can approve or reject.
-- Reward progress is handled automatically by the trigger.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.moderate_product_review(
  p_review_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_aurelis_admin() THEN
    RAISE EXCEPTION 'You are not authorized to moderate reviews.';
  END IF;

  IF p_status IS NULL OR p_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid moderation status.';
  END IF;

  UPDATE public.product_reviews
  SET status = p_status
  WHERE id = p_review_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending review was not found.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.moderate_product_review(uuid, text)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.moderate_product_review(uuid, text)
  TO authenticated;


-- ------------------------------------------------------------
-- 10. ADMIN REVIEW LIST
-- Returns review content for the admin moderation interface.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_list_product_reviews(
  p_status text DEFAULT 'pending'
)
RETURNS TABLE (
  id uuid,
  order_id uuid,
  order_item_id uuid,
  product_id uuid,
  reviewer_name text,
  rating integer,
  title text,
  body text,
  status text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_aurelis_admin() THEN
    RAISE EXCEPTION 'You are not authorized to view review moderation.';
  END IF;

  IF p_status NOT IN ('pending', 'approved', 'rejected', 'all') THEN
    RAISE EXCEPTION 'Invalid review status filter.';
  END IF;

  RETURN QUERY
  SELECT
    pr.id,
    pr.order_id,
    pr.order_item_id,
    pr.product_id,
    pr.reviewer_name,
    pr.rating,
    pr.title,
    pr.body,
    pr.status,
    pr.created_at
  FROM public.product_reviews AS pr
  WHERE p_status = 'all' OR pr.status = p_status
  ORDER BY pr.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_product_reviews(text)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_list_product_reviews(text)
  TO authenticated;


-- ------------------------------------------------------------
-- 11. PUBLIC APPROVED REVIEWS
-- Only approved review content is publicly readable.
-- Internal order and reward-account identifiers stay private.
-- ------------------------------------------------------------

GRANT SELECT (
  id,
  product_id,
  reviewer_name,
  rating,
  title,
  body,
  status,
  created_at
)
ON public.product_reviews
TO anon, authenticated;

CREATE POLICY "Public can read approved product reviews"
  ON public.product_reviews
  FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

CREATE POLICY "Admins can read all product reviews"
  ON public.product_reviews
  FOR SELECT
  TO authenticated
  USING (public.is_aurelis_admin());


-- ============================================================
-- END OF MIGRATION
-- ============================================================
