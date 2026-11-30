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

DROP POLICY IF EXISTS "Users can record own purchases" ON public.user_purchases;
