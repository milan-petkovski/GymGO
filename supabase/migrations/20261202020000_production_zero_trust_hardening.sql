-- ============================================================================
-- GymGO Production Zero-Trust Security Hardening Migration
-- Standards: OWASP API Security Top 10, OWASP Mobile Top 10, Supabase RLS Best Practices
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Schema additions for webhook idempotency, ordering, and brute-force defense
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_updated_at timestamptz;

ALTER TABLE public.user_promo_codes
  ADD COLUMN IF NOT EXISTS granted_premium boolean NOT NULL DEFAULT false;

-- Backfill existing promo redemptions that unlocked full Premium
UPDATE public.user_promo_codes upc
SET granted_premium = true
FROM public.profiles p
WHERE p.id = upc.user_id
  AND COALESCE(p.is_premium, false) = true
  AND upc.granted_premium = false;

CREATE TABLE IF NOT EXISTS public.webhook_events (
  event_id text PRIMARY KEY,
  provider text NOT NULL DEFAULT 'revenuecat',
  event_type text NOT NULL,
  app_user_id uuid,
  event_timestamp_ms bigint,
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_app_user_id
  ON public.webhook_events (app_user_id);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.webhook_events FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.promo_redemption_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  succeeded boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_promo_redemption_attempts_user_time
  ON public.promo_redemption_attempts (user_id, attempted_at DESC);

ALTER TABLE public.promo_redemption_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.promo_redemption_attempts FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Non-recursive SECURITY DEFINER role helpers (fixed search_path)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'admin'::public.user_role
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_is_admin_or_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role IN ('admin'::public.user_role, 'staff'::public.user_role)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_privileged_user(target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = target_user_id
      AND p.role IN ('admin'::public.user_role, 'staff'::public.user_role, 'trainer'::public.user_role)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.current_user_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.current_user_is_admin_or_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin_or_staff() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_privileged_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_privileged_user(uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Privileged profile column protection on BOTH INSERT and UPDATE (CRIT-04)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Trusted server-side RPCs explicitly set this transaction-local flag
  IF current_setting('gymgo.allow_privileged_profile_update', true) = '1' THEN
    RETURN NEW;
  END IF;

  -- Enforce strict least privilege whenever called from a client JWT context
  IF (SELECT auth.uid()) IS NOT NULL THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'member'::public.user_role;
      NEW.is_premium := false;
      NEW.subscription_updated_at := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.role := OLD.role;
      NEW.is_premium := OLD.is_premium;
      NEW.email := OLD.email;
      NEW.subscription_updated_at := OLD.subscription_updated_at;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_columns ON public.profiles;
DROP TRIGGER IF EXISTS protect_profile_privileged_columns_trigger ON public.profiles;

CREATE TRIGGER protect_profile_privileged_columns_trigger
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_privileged_columns();

REVOKE EXECUTE ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Lock down public.profiles PII leak + safe public card RPC (CRIT-01)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Only admins can delete profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  ((SELECT auth.uid()) = id)
  OR public.current_user_is_admin_or_staff()
);

CREATE POLICY "Only admins can delete profiles"
ON public.profiles
FOR DELETE
TO authenticated
USING (public.current_user_is_admin());

CREATE OR REPLACE FUNCTION public.get_public_profile_cards(profile_ids uuid[])
RETURNS TABLE (
  id uuid,
  first_name text,
  last_name text,
  avatar_url text,
  is_verified boolean,
  city text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF profile_ids IS NULL OR cardinality(profile_ids) = 0 THEN
    RETURN;
  END IF;

  IF cardinality(profile_ids) > 50 THEN
    profile_ids := profile_ids[1:50];
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.first_name,
    CASE
      WHEN tp.id IS NOT NULL THEN p.last_name
      WHEN p.last_name IS NOT NULL AND char_length(trim(p.last_name)) > 0
        THEN left(trim(p.last_name), 1) || '.'
      ELSE ''
    END AS last_name,
    p.avatar_url,
    COALESCE(p.is_verified, false) AS is_verified,
    CASE
      WHEN tp.id IS NOT NULL THEN p.city
      ELSE NULL
    END AS city
  FROM public.profiles p
  LEFT JOIN public.trainer_profiles tp
    ON tp.user_id = p.id
   AND COALESCE(tp.is_active, true) = true
  WHERE p.id = ANY(profile_ids)
    AND COALESCE(p.is_active, true) = true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_profile_cards(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_profile_cards(uuid[]) TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. Lock down user_purchases, promo_codes, and user_promo_codes (CRIT-02, CRIT-03)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Users can insert own purchases" ON public.user_purchases;
DROP POLICY IF EXISTS "Users can record own purchases" ON public.user_purchases;

DROP POLICY IF EXISTS "Users can view active promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Admins and staff can manage promo codes" ON public.promo_codes;

CREATE POLICY "Admins and staff can manage promo codes"
ON public.promo_codes
FOR ALL
TO authenticated
USING (public.current_user_is_admin_or_staff())
WITH CHECK (public.current_user_is_admin_or_staff());

DROP POLICY IF EXISTS "Users can insert own redeemed promo codes" ON public.user_promo_codes;

CREATE OR REPLACE FUNCTION public.redeem_promo_code(
  code_input text,
  target_program_id uuid DEFAULT NULL::uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_uid uuid;
  v_clean_code text;
  v_failed_attempts integer;
  v_promo public.promo_codes%ROWTYPE;
BEGIN
  v_uid := (SELECT auth.uid());
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_clean_code := upper(trim(COALESCE(code_input, '')));
  IF char_length(v_clean_code) < 3 OR char_length(v_clean_code) > 64 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Please enter a valid promo code.'
    );
  END IF;

  -- Enforce per-user rate limit: max 5 failed attempts within 15 minutes
  SELECT count(*)::integer
  INTO v_failed_attempts
  FROM public.promo_redemption_attempts
  WHERE user_id = v_uid
    AND succeeded = false
    AND attempted_at >= (now() - interval '15 minutes');

  IF v_failed_attempts >= 5 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Too many invalid promo code attempts. Please try again in 15 minutes.'
    );
  END IF;

  SELECT *
  INTO v_promo
  FROM public.promo_codes
  WHERE upper(trim(code)) = v_clean_code
    AND is_active = true
    AND CURRENT_DATE BETWEEN valid_from AND valid_until
    AND (max_uses IS NULL OR COALESCE(current_uses, 0) < max_uses)
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.promo_redemption_attempts (user_id, succeeded)
    VALUES (v_uid, false);

    RETURN jsonb_build_object(
      'success', false,
      'message', 'Invalid or expired promo code.'
    );
  END IF;

  -- Only full 100% discount codes grant a complete free unlock without store payment
  IF lower(COALESCE(v_promo.discount_type, '')) <> 'percentage'
     OR COALESCE(v_promo.discount_value, 0) < 100 THEN
    INSERT INTO public.promo_redemption_attempts (user_id, succeeded)
    VALUES (v_uid, false);

    RETURN jsonb_build_object(
      'success', false,
      'message', 'This promo code does not grant a full unlock.'
    );
  END IF;

  IF target_program_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.training_programs
      WHERE id = target_program_id
        AND COALESCE(is_active, true) = true
    ) THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'Training program not found.'
      );
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.user_purchases
      WHERE user_id = v_uid
        AND program_id = target_program_id
    ) THEN
      RETURN jsonb_build_object(
        'success', true,
        'unlocked', 'program',
        'program_id', target_program_id,
        'message', 'Course unlocked successfully!'
      );
    END IF;

    INSERT INTO public.user_promo_codes (user_id, promo_code_id, discount_amount, granted_premium)
    VALUES (v_uid, v_promo.id, v_promo.discount_value, false)
    ON CONFLICT (user_id, promo_code_id)
    DO UPDATE SET used_at = now();

    UPDATE public.promo_codes
    SET current_uses = COALESCE(current_uses, 0) + 1
    WHERE id = v_promo.id;

    INSERT INTO public.user_purchases (user_id, program_id, price_paid)
    VALUES (v_uid, target_program_id, 0)
    ON CONFLICT (user_id, program_id) DO NOTHING;

    INSERT INTO public.promo_redemption_attempts (user_id, succeeded)
    VALUES (v_uid, true);

    RETURN jsonb_build_object(
      'success', true,
      'unlocked', 'program',
      'program_id', target_program_id,
      'message', 'Course unlocked successfully!'
    );
  ELSE
    IF EXISTS (
      SELECT 1
      FROM public.user_promo_codes
      WHERE user_id = v_uid
        AND promo_code_id = v_promo.id
    ) AND EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = v_uid
        AND is_premium = true
    ) THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'You have already redeemed this promo code.'
      );
    END IF;

    INSERT INTO public.user_promo_codes (user_id, promo_code_id, discount_amount, granted_premium)
    VALUES (v_uid, v_promo.id, v_promo.discount_value, true)
    ON CONFLICT (user_id, promo_code_id)
    DO UPDATE SET used_at = now(), granted_premium = true;

    UPDATE public.promo_codes
    SET current_uses = COALESCE(current_uses, 0) + 1
    WHERE id = v_promo.id;

    PERFORM set_config('gymgo.allow_privileged_profile_update', '1', true);

    UPDATE public.profiles
    SET is_premium = true,
        subscription_updated_at = now(),
        updated_at = now()
    WHERE id = v_uid;

    INSERT INTO public.promo_redemption_attempts (user_id, succeeded)
    VALUES (v_uid, true);

    RETURN jsonb_build_object(
      'success', true,
      'unlocked', 'premium',
      'message', 'GymGo Elite Premium activated!'
    );
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.redeem_promo_code(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_promo_code(text, uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Gate premium program_videos & expose safe episode counts RPC (HIGH-03)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Program videos are viewable by everyone" ON public.program_videos;
DROP POLICY IF EXISTS "Entitled users can view program videos" ON public.program_videos;

CREATE POLICY "Entitled users can view program videos"
ON public.program_videos
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.training_programs tp
    WHERE tp.id = program_videos.program_id
      AND COALESCE(tp.is_active, true) = true
      AND (
        (COALESCE(tp.is_premium, false) = false AND COALESCE(tp.price, 0) <= 0)
        OR (
          (SELECT auth.uid()) IS NOT NULL
          AND (
            EXISTS (
              SELECT 1
              FROM public.user_purchases up
              WHERE up.user_id = (SELECT auth.uid())
                AND up.program_id = tp.id
            )
            OR EXISTS (
              SELECT 1
              FROM public.profiles p
              WHERE p.id = (SELECT auth.uid())
                AND (
                  COALESCE(p.is_premium, false) = true
                  OR p.role IN ('admin'::public.user_role, 'staff'::public.user_role, 'trainer'::public.user_role)
                )
            )
          )
        )
      )
  )
);

CREATE OR REPLACE FUNCTION public.get_program_episode_counts(program_ids uuid[])
RETURNS TABLE (
  program_id uuid,
  episode_count integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    pv.program_id,
    count(*)::integer AS episode_count
  FROM public.program_videos pv
  JOIN public.training_programs tp ON tp.id = pv.program_id
  WHERE COALESCE(tp.is_active, true) = true
    AND pv.program_id = ANY((COALESCE(program_ids, ARRAY[]::uuid[]))[1:100])
  GROUP BY pv.program_id;
$$;

REVOKE EXECUTE ON FUNCTION public.get_program_episode_counts(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_program_episode_counts(uuid[]) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. Isolate user custom exercises/workouts & remove anon photo policy (HIGH-07)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Exercises are viewable by everyone" ON public.exercises;

CREATE POLICY "Exercises are viewable by everyone"
ON public.exercises
FOR SELECT
TO anon, authenticated
USING (
  (
    COALESCE(is_active, true) = true
    AND (created_by IS NULL OR public.is_privileged_user(created_by))
  )
  OR (created_by = (SELECT auth.uid()))
  OR public.current_user_is_admin_or_staff()
);

DROP POLICY IF EXISTS "Users can create workouts" ON public.workouts;
CREATE POLICY "Users can create workouts"
ON public.workouts
FOR INSERT
TO authenticated
WITH CHECK (
  (
    created_by = (SELECT auth.uid())
    AND (COALESCE(is_public, false) = false OR public.is_privileged_user((SELECT auth.uid())))
  )
  OR public.is_privileged_user((SELECT auth.uid()))
);

DROP POLICY IF EXISTS "Users can update own workouts" ON public.workouts;
CREATE POLICY "Users can update own workouts"
ON public.workouts
FOR UPDATE
TO authenticated
USING (
  (created_by = (SELECT auth.uid()))
  OR public.current_user_is_admin_or_staff()
)
WITH CHECK (
  (
    created_by = (SELECT auth.uid())
    AND (COALESCE(is_public, false) = false OR public.is_privileged_user((SELECT auth.uid())))
  )
  OR public.current_user_is_admin_or_staff()
);

DROP POLICY IF EXISTS "Users can view own photos" ON public.progress_photos;

-- ----------------------------------------------------------------------------
-- 8. Support ticket validation & anti-flood rate limiting trigger (MED-03)
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_support_tickets_email_created_at
  ON public.support_tickets (lower(email), created_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON public.support_tickets (created_at DESC);

CREATE OR REPLACE FUNCTION public.enforce_support_ticket_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text;
  v_email_recent integer;
  v_global_recent integer;
BEGIN
  NEW.name := trim(COALESCE(NEW.name, ''));
  v_email := lower(trim(COALESCE(NEW.email, '')));
  NEW.email := v_email;
  NEW.subject := trim(COALESCE(NEW.subject, 'General Support'));
  NEW.message := trim(COALESCE(NEW.message, ''));

  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' THEN
    RAISE EXCEPTION 'Invalid email address format';
  END IF;

  SELECT count(*)::integer
  INTO v_email_recent
  FROM public.support_tickets
  WHERE lower(email) = v_email
    AND created_at >= (now() - interval '15 minutes');

  IF v_email_recent >= 3 THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please wait before sending another support request.';
  END IF;

  SELECT count(*)::integer
  INTO v_global_recent
  FROM public.support_tickets
  WHERE created_at >= (now() - interval '1 minute');

  IF v_global_recent >= 25 THEN
    RAISE EXCEPTION 'Support service is temporarily busy. Please try again in a minute.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_support_ticket_rate_limit_trigger ON public.support_tickets;
CREATE TRIGGER enforce_support_ticket_rate_limit_trigger
BEFORE INSERT ON public.support_tickets
FOR EACH ROW
EXECUTE FUNCTION public.enforce_support_ticket_rate_limit();

REVOKE EXECUTE ON FUNCTION public.enforce_support_ticket_rate_limit() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 9. Domain CHECK constraints against anomalous/abusive payloads (MED-05, MED-06)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS chk_profiles_height_bounds,
  DROP CONSTRAINT IF EXISTS chk_profiles_weight_bounds,
  DROP CONSTRAINT IF EXISTS chk_profiles_avatar_url_https,
  DROP CONSTRAINT IF EXISTS chk_profiles_name_length;

ALTER TABLE public.profiles
  ADD CONSTRAINT chk_profiles_height_bounds
    CHECK (height_cm IS NULL OR (height_cm >= 80 AND height_cm <= 280)) NOT VALID,
  ADD CONSTRAINT chk_profiles_weight_bounds
    CHECK (weight_kg IS NULL OR (weight_kg >= 20 AND weight_kg <= 400)) NOT VALID,
  ADD CONSTRAINT chk_profiles_avatar_url_https
    CHECK (
      avatar_url IS NULL
      OR avatar_url = ''
      OR (char_length(avatar_url) <= 500 AND avatar_url LIKE 'https://%')
    ) NOT VALID,
  ADD CONSTRAINT chk_profiles_name_length
    CHECK (
      char_length(first_name) BETWEEN 1 AND 80
      AND char_length(last_name) BETWEEN 1 AND 80
    ) NOT VALID;

ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_height_bounds;
ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_weight_bounds;
ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_avatar_url_https;
ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_name_length;

ALTER TABLE public.hydration_logs
  DROP CONSTRAINT IF EXISTS chk_hydration_logs_amount_bounds;
ALTER TABLE public.hydration_logs
  ADD CONSTRAINT chk_hydration_logs_amount_bounds
    CHECK (amount_ml > 0 AND amount_ml <= 10000) NOT VALID;
ALTER TABLE public.hydration_logs VALIDATE CONSTRAINT chk_hydration_logs_amount_bounds;

ALTER TABLE public.nutrition_logs
  DROP CONSTRAINT IF EXISTS chk_nutrition_logs_bounds;
ALTER TABLE public.nutrition_logs
  ADD CONSTRAINT chk_nutrition_logs_bounds
    CHECK (
      char_length(name) BETWEEN 1 AND 200
      AND calories >= 0 AND calories <= 25000
      AND (protein IS NULL OR (protein >= 0 AND protein <= 2500))
      AND (carbs IS NULL OR (carbs >= 0 AND carbs <= 2500))
      AND (fats IS NULL OR (fats >= 0 AND fats <= 2500))
    ) NOT VALID;
ALTER TABLE public.nutrition_logs VALIDATE CONSTRAINT chk_nutrition_logs_bounds;

ALTER TABLE public.exercise_sets
  DROP CONSTRAINT IF EXISTS chk_exercise_sets_bounds;
ALTER TABLE public.exercise_sets
  ADD CONSTRAINT chk_exercise_sets_bounds
    CHECK (
      (reps_completed IS NULL OR (reps_completed >= 0 AND reps_completed <= 2000))
      AND (weight_kg IS NULL OR (weight_kg >= 0 AND weight_kg <= 2500))
    ) NOT VALID;
ALTER TABLE public.exercise_sets VALIDATE CONSTRAINT chk_exercise_sets_bounds;

ALTER TABLE public.workout_sessions
  DROP CONSTRAINT IF EXISTS chk_workout_sessions_bounds;
ALTER TABLE public.workout_sessions
  ADD CONSTRAINT chk_workout_sessions_bounds
    CHECK (
      (duration_seconds IS NULL OR (duration_seconds >= 0 AND duration_seconds <= 86400))
      AND (calories_burned IS NULL OR (calories_burned >= 0 AND calories_burned <= 25000))
    ) NOT VALID;
ALTER TABLE public.workout_sessions VALIDATE CONSTRAINT chk_workout_sessions_bounds;

ALTER TABLE public.body_measurements
  DROP CONSTRAINT IF EXISTS chk_body_measurements_weight_bounds;
ALTER TABLE public.body_measurements
  ADD CONSTRAINT chk_body_measurements_weight_bounds
    CHECK (weight_kg IS NULL OR (weight_kg >= 20 AND weight_kg <= 400)) NOT VALID;
ALTER TABLE public.body_measurements VALIDATE CONSTRAINT chk_body_measurements_weight_bounds;

ALTER TABLE public.support_tickets
  DROP CONSTRAINT IF EXISTS chk_support_tickets_bounds;
ALTER TABLE public.support_tickets
  ADD CONSTRAINT chk_support_tickets_bounds
    CHECK (
      char_length(trim(name)) BETWEEN 1 AND 120
      AND char_length(trim(email)) BETWEEN 5 AND 150
      AND char_length(subject) <= 200
      AND char_length(trim(message)) BETWEEN 5 AND 3000
    ) NOT VALID;

DO $$
BEGIN
  ALTER TABLE public.support_tickets VALIDATE CONSTRAINT chk_support_tickets_bounds;
EXCEPTION
  WHEN check_violation THEN
    NULL;
END $$;

DROP POLICY IF EXISTS "Anyone can submit support tickets" ON public.support_tickets;
CREATE POLICY "Anyone can submit support tickets"
ON public.support_tickets
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'open'
  AND char_length(trim(name)) BETWEEN 1 AND 120
  AND char_length(trim(email)) BETWEEN 5 AND 150
  AND char_length(subject) <= 200
  AND char_length(trim(message)) BETWEEN 5 AND 3000
  AND (user_id IS NULL OR user_id = (SELECT auth.uid()))
);

-- ----------------------------------------------------------------------------
-- 10. Storage bucket file-size and MIME-type restrictions (HIGH-03, MED-06)
-- ----------------------------------------------------------------------------

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'avatars';

UPDATE storage.buckets
SET file_size_limit = 524288000,
    allowed_mime_types = ARRAY['video/mp4', 'video/webm', 'video/quicktime']
WHERE id = 'Videi';

-- ----------------------------------------------------------------------------
-- 11. Complete GDPR/Play Store account deletion cleanup (MED-08)
--     Note: storage.objects files are removed via Storage API before this RPC
--     because Supabase's storage.protect_delete() trigger blocks SQL DELETEs.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.promo_redemption_attempts WHERE user_id = v_uid;
  DELETE FROM public.user_promo_codes WHERE user_id = v_uid;
  DELETE FROM public.user_purchases WHERE user_id = v_uid;
  DELETE FROM public.nutrition_logs WHERE user_id = v_uid;
  DELETE FROM public.hydration_logs WHERE user_id = v_uid;
  DELETE FROM public.trainer_reviews WHERE user_id = v_uid;
  DELETE FROM public.support_tickets WHERE user_id = v_uid;

  UPDATE public.workout_sessions
  SET workout_id = NULL
  WHERE workout_id IN (
    SELECT id FROM public.workouts WHERE created_by = v_uid AND COALESCE(is_public, false) = false
  );

  DELETE FROM public.workout_exercises
  WHERE workout_id IN (
    SELECT id FROM public.workouts WHERE created_by = v_uid AND COALESCE(is_public, false) = false
  );

  DELETE FROM public.workouts
  WHERE created_by = v_uid AND COALESCE(is_public, false) = false;

  DELETE FROM public.exercises
  WHERE created_by = v_uid
    AND NOT EXISTS (
      SELECT 1 FROM public.workout_exercises we WHERE we.exercise_id = public.exercises.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.workout_session_exercises wse WHERE wse.exercise_id = public.exercises.id
    );

  UPDATE public.workouts SET created_by = NULL WHERE created_by = v_uid;
  UPDATE public.bookings SET cancelled_by = NULL WHERE cancelled_by = v_uid;
  UPDATE public.exercises SET created_by = NULL WHERE created_by = v_uid;
  UPDATE public.gyms SET manager_id = NULL WHERE manager_id = v_uid;
  UPDATE public.promo_codes SET created_by = NULL WHERE created_by = v_uid;

  DELETE FROM public.profiles WHERE id = v_uid;
  DELETE FROM auth.users WHERE id = v_uid;

  RETURN jsonb_build_object('success', true, 'user_id', v_uid);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

-- ----------------------------------------------------------------------------
-- 12. Least-privilege table & function grants + remove broken legacy functions
-- ----------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.get_user_active_membership(uuid, uuid);
DROP FUNCTION IF EXISTS public.is_membership_valid(uuid);

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_trainer_rating() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_user_activity(uuid, text, text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.check_booking_conflict(uuid, timestamptz, integer, uuid) FROM PUBLIC, anon;

-- Remove dangerous table-level privileges from client roles across public schema
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- Lock down direct write privileges on server-managed tables
REVOKE INSERT, UPDATE, DELETE ON TABLE public.user_purchases FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.user_promo_codes FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.faqs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.achievements FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.program_videos FROM anon, authenticated;

-- Remove anonymous access to private user/billing tables
REVOKE ALL ON TABLE
  public.profiles,
  public.activity_log,
  public.body_measurements,
  public.bookings,
  public.exercise_sets,
  public.favorites,
  public.fitness_goals,
  public.hydration_logs,
  public.notifications,
  public.nutrition_logs,
  public.popular_workouts,
  public.progress_photos,
  public.promo_codes,
  public.user_achievements,
  public.user_integrations,
  public.user_preferences,
  public.user_promo_codes,
  public.user_purchases,
  public.workout_session_exercises,
  public.workout_sessions
FROM anon;

-- Restrict support_tickets for anon strictly to INSERT (no SELECT/UPDATE/DELETE)
REVOKE ALL ON TABLE public.support_tickets FROM anon;
GRANT INSERT ON TABLE public.support_tickets TO anon;

-- Tighten default privileges for future objects created in public schema
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;

COMMIT;
