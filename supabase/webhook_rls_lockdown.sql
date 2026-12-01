-- Run after deploying supabase/functions/revenuecat-webhook and configuring RevenueCat webhooks.
-- Locks client-side writes to profiles.is_premium and user_purchases so only the Edge Function (service_role) grants store entitlements.

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('gymgo.allow_privileged_profile_update', true) = '1' THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL THEN
    NEW.role := OLD.role;
    NEW.is_premium := OLD.is_premium;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_privileged_columns_trigger ON public.profiles;
CREATE TRIGGER protect_profile_privileged_columns_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_privileged_columns();

DROP POLICY IF EXISTS "Users can record own purchases" ON public.user_purchases;

CREATE OR REPLACE FUNCTION public.redeem_promo_code(code_input text, target_program_id uuid DEFAULT NULL::uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid;
  v_promo public.promo_codes%ROWTYPE;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF code_input IS NULL OR trim(code_input) = '' THEN
    RAISE EXCEPTION 'Please enter a valid promo code';
  END IF;

  SELECT *
  INTO v_promo
  FROM public.promo_codes
  WHERE upper(trim(code)) = upper(trim(code_input))
    AND is_active = true
    AND CURRENT_DATE BETWEEN valid_from AND valid_until
    AND (max_uses IS NULL OR COALESCE(current_uses, 0) < max_uses)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired promo code';
  END IF;

  IF target_program_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.training_programs WHERE id = target_program_id AND is_active = true
    ) THEN
      RAISE EXCEPTION 'Training program not found';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.user_purchases WHERE user_id = v_uid AND program_id = target_program_id
    ) THEN
      RETURN jsonb_build_object(
        'success', true,
        'unlocked', 'program',
        'program_id', target_program_id,
        'message', 'Course unlocked successfully!'
      );
    END IF;

    INSERT INTO public.user_promo_codes (user_id, promo_code_id, discount_amount)
    VALUES (v_uid, v_promo.id, v_promo.discount_value)
    ON CONFLICT (user_id, promo_code_id)
    DO UPDATE SET used_at = now();

    UPDATE public.promo_codes
    SET current_uses = COALESCE(current_uses, 0) + 1
    WHERE id = v_promo.id;

    INSERT INTO public.user_purchases (user_id, program_id, price_paid)
    VALUES (v_uid, target_program_id, 0)
    ON CONFLICT (user_id, program_id) DO NOTHING;

    RETURN jsonb_build_object(
      'success', true,
      'unlocked', 'program',
      'program_id', target_program_id,
      'message', 'Course unlocked successfully!'
    );
  ELSE
    IF EXISTS (
      SELECT 1 FROM public.user_promo_codes WHERE user_id = v_uid AND promo_code_id = v_promo.id
    ) AND EXISTS (
      SELECT 1 FROM public.profiles WHERE id = v_uid AND is_premium = true
    ) THEN
      RAISE EXCEPTION 'You have already redeemed this promo code';
    END IF;

    INSERT INTO public.user_promo_codes (user_id, promo_code_id, discount_amount)
    VALUES (v_uid, v_promo.id, v_promo.discount_value)
    ON CONFLICT (user_id, promo_code_id)
    DO UPDATE SET used_at = now();

    UPDATE public.promo_codes
    SET current_uses = COALESCE(current_uses, 0) + 1
    WHERE id = v_promo.id;

    PERFORM set_config('gymgo.allow_privileged_profile_update', '1', true);

    UPDATE public.profiles
    SET is_premium = true, updated_at = now()
    WHERE id = v_uid;

    RETURN jsonb_build_object(
      'success', true,
      'unlocked', 'premium',
      'message', 'GymGo Elite Premium activated!'
    );
  END IF;
END;
$function$;
