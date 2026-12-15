
-- AURELIS: Ensure each approved review earns reward progress only once.

ALTER TABLE public.product_reviews
ADD COLUMN reward_credited boolean NOT NULL DEFAULT false;


CREATE OR REPLACE FUNCTION public.credit_approved_review_reward()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_account_id uuid;
  v_progress integer;
  v_rewards_earned integer;
  v_cycle_number integer;
  v_code text;
BEGIN
  -- Only process a transition into approved status.
  IF OLD.status IS DISTINCT FROM 'approved'
     AND NEW.status = 'approved' THEN

    -- Atomically claim this review's one-time reward.
    UPDATE public.product_reviews
    SET reward_credited = true
    WHERE id = NEW.id
      AND reward_credited = false
    RETURNING account_id INTO v_account_id;

    -- Already credited: do not award another circle.
    IF NOT FOUND THEN
      RETURN NEW;
    END IF;

    SELECT
      progress_count,
      rewards_earned
    INTO
      v_progress,
      v_rewards_earned
    FROM public.review_reward_accounts
    WHERE id = v_account_id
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
        v_account_id,
        v_code,
        v_cycle_number
      );

      UPDATE public.review_reward_accounts
      SET
        progress_count = 0,
        rewards_earned = v_cycle_number,
        updated_at = now()
      WHERE id = v_account_id;

    ELSE
      UPDATE public.review_reward_accounts
      SET
        progress_count = progress_count + 1,
        updated_at = now()
      WHERE id = v_account_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;


REVOKE ALL ON FUNCTION public.credit_approved_review_reward()
FROM PUBLIC, anon, authenticated, service_role;
