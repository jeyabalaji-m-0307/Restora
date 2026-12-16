-- ============================================================================
-- RESTORA Migration 014: Auth Registration Trigger & Profiles RLS Hardening
-- Applied cleanly to viyvjeqwltxgrkqjhuuu
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), ''), NULLIF(TRIM(NEW.phone), '')),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
    phone = COALESCE(NULLIF(public.profiles.phone, ''), EXCLUDED.phone),
    updated_at = timezone('utc', now());

  RETURN NEW;
END;
$fn$;

DO $p$
BEGIN
  REVOKE ALL ON public.profiles FROM anon;

  ALTER POLICY "profiles_select_own_or_admin" ON public.profiles TO authenticated;
  ALTER POLICY "profiles_update_own_non_role" ON public.profiles TO authenticated;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_own'
  ) THEN
    CREATE POLICY "profiles_insert_own" ON public.profiles
      FOR INSERT
      TO authenticated
      WITH CHECK (id = auth.uid() AND role = 'customer' AND is_active = true);
  END IF;
END
$p$;
