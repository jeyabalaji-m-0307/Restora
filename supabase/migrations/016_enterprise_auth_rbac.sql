-- RESTORA Enterprise Authentication RBAC & Non-Recursive RLS Hardening

-- 1. Restaurant Memberships (authoritative venue scoping for Owners and Staff)
CREATE TABLE IF NOT EXISTS public.restaurant_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  membership_role text NOT NULL CHECK (membership_role IN ('owner', 'staff')),
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending_verification', 'suspended', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, restaurant_id)
);

CREATE INDEX IF NOT EXISTS idx_restaurant_memberships_user_status
  ON public.restaurant_memberships(user_id, account_status);

CREATE INDEX IF NOT EXISTS idx_restaurant_memberships_restaurant_role
  ON public.restaurant_memberships(restaurant_id, membership_role);

DROP TRIGGER IF EXISTS trg_restaurant_memberships_updated_at ON public.restaurant_memberships;
CREATE TRIGGER trg_restaurant_memberships_updated_at
  BEFORE UPDATE ON public.restaurant_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.restaurant_memberships (user_id, restaurant_id, membership_role, account_status)
SELECT r.owner_id, r.id, 'owner', 'active'
FROM public.restaurants r
JOIN public.profiles p ON p.id = r.owner_id
WHERE r.owner_id IS NOT NULL
ON CONFLICT (user_id, restaurant_id) DO UPDATE SET
  membership_role = 'owner',
  updated_at = timezone('utc', now());

INSERT INTO public.restaurant_memberships (user_id, restaurant_id, membership_role, account_status)
SELECT rs.user_id, rs.restaurant_id, 'staff',
       CASE WHEN rs.is_active THEN 'active' ELSE 'inactive' END
FROM public.restaurant_staff rs
JOIN public.profiles p ON p.id = rs.user_id
ON CONFLICT (user_id, restaurant_id) DO NOTHING;

-- 2. Fine-Grained Permissions Registry
CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.user_role NOT NULL,
  resource text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (role, resource, action)
);

CREATE INDEX IF NOT EXISTS idx_permissions_role_resource
  ON public.permissions(role, resource);

INSERT INTO public.permissions (role, resource, action) VALUES
  ('super_admin', 'admin_portal', 'access'),
  ('super_admin', 'owner_portal', 'access'),
  ('super_admin', 'staff_portal', 'access'),
  ('super_admin', 'customer_portal', 'access'),
  ('super_admin', 'restaurants', 'manage'),
  ('super_admin', 'hotels', 'manage'),
  ('super_admin', 'staff', 'manage'),
  ('super_admin', 'customers', 'manage'),
  ('super_admin', 'reservations', 'manage'),
  ('super_admin', 'orders', 'manage'),
  ('super_admin', 'payments', 'view'),
  ('super_admin', 'qr_codes', 'manage'),
  ('super_admin', 'platform_settings', 'manage'),
  ('super_admin', 'audit_logs', 'view'),
  ('restaurant_owner', 'owner_portal', 'access'),
  ('restaurant_owner', 'staff_portal', 'access'),
  ('restaurant_owner', 'customer_portal', 'access'),
  ('restaurant_owner', 'restaurants', 'manage_own'),
  ('restaurant_owner', 'staff', 'manage_own'),
  ('restaurant_owner', 'reservations', 'manage_own'),
  ('restaurant_owner', 'orders', 'manage_own'),
  ('restaurant_owner', 'payments', 'view_own'),
  ('restaurant_owner', 'qr_codes', 'manage_own'),
  ('restaurant_staff', 'staff_portal', 'access'),
  ('restaurant_staff', 'reservations', 'manage_assigned'),
  ('restaurant_staff', 'orders', 'manage_assigned'),
  ('restaurant_staff', 'service_requests', 'manage_assigned'),
  ('restaurant_staff', 'restaurant_tables', 'update_status'),
  ('customer', 'customer_portal', 'access'),
  ('customer', 'profile', 'manage_own'),
  ('customer', 'reservations', 'manage_own'),
  ('customer', 'orders', 'create_own'),
  ('customer', 'payments', 'view_own')
ON CONFLICT (role, resource, action) DO NOTHING;

-- 3. Harden Security Functions (enforce active profile + non-recursive RLS)
CREATE OR REPLACE FUNCTION public.is_account_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND p.account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'super_admin'
      AND p.is_active = true
      AND p.account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_owner(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT public.is_account_active() AND (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      JOIN public.profiles p ON p.id = auth.uid()
      WHERE r.id = p_restaurant_id
        AND r.owner_id = auth.uid()
        AND p.role IN ('restaurant_owner', 'super_admin')
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurant_memberships m
      JOIN public.profiles p ON p.id = m.user_id
      WHERE m.restaurant_id = p_restaurant_id
        AND m.user_id = auth.uid()
        AND m.membership_role = 'owner'
        AND m.account_status = 'active'
        AND p.role IN ('restaurant_owner', 'super_admin')
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_staff(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT public.is_account_active() AND (
    EXISTS (
      SELECT 1 FROM public.restaurant_staff rs
      WHERE rs.restaurant_id = p_restaurant_id
        AND rs.user_id = auth.uid()
        AND rs.is_active = true
    )
    OR EXISTS (
      SELECT 1 FROM public.restaurant_memberships m
      WHERE m.restaurant_id = p_restaurant_id
        AND m.user_id = auth.uid()
        AND m.membership_role = 'staff'
        AND m.account_status = 'active'
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_portal_permission(p_portal text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_role public.user_role;
  v_active boolean;
  v_status text;
  v_resource text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT p.role, p.is_active, p.account_status
  INTO v_role, v_active, v_status
  FROM public.profiles p
  WHERE p.id = auth.uid();

  IF v_role IS NULL OR NOT COALESCE(v_active, false) OR COALESCE(v_status, '') <> 'active' THEN
    RETURN false;
  END IF;

  v_resource := CASE lower(trim(p_portal))
    WHEN 'admin' THEN 'admin_portal'
    WHEN 'owner' THEN 'owner_portal'
    WHEN 'staff' THEN 'staff_portal'
    WHEN 'customer' THEN 'customer_portal'
    ELSE lower(trim(p_portal))
  END;

  RETURN EXISTS (
    SELECT 1 FROM public.permissions perm
    WHERE perm.role = v_role
      AND perm.resource = v_resource
      AND perm.action = 'access'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_auth_context()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_portals text[];
  v_perms jsonb;
  v_memberships jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('authenticated', false);
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid();
  IF v_profile.id IS NULL THEN
    RETURN jsonb_build_object('authenticated', true, 'profile_missing', true);
  END IF;

  IF NOT v_profile.is_active OR v_profile.account_status <> 'active' THEN
    RETURN jsonb_build_object(
      'authenticated', true,
      'user_id', v_profile.id,
      'role', v_profile.role,
      'is_active', v_profile.is_active,
      'account_status', v_profile.account_status,
      'allowed_portals', '[]'::jsonb
    );
  END IF;

  SELECT COALESCE(array_agg(replace(resource, '_portal', '') ORDER BY resource), ARRAY[]::text[])
  INTO v_portals
  FROM public.permissions
  WHERE role = v_profile.role AND action = 'access';

  SELECT COALESCE(jsonb_agg(jsonb_build_object('resource', resource, 'action', action)), '[]'::jsonb)
  INTO v_perms
  FROM public.permissions
  WHERE role = v_profile.role;

  SELECT COALESCE(
    jsonb_agg(jsonb_build_object(
      'restaurant_id', m.restaurant_id,
      'membership_role', m.membership_role,
      'account_status', m.account_status
    )),
    '[]'::jsonb
  )
  INTO v_memberships
  FROM public.restaurant_memberships m
  WHERE m.user_id = v_profile.id AND m.account_status = 'active';

  RETURN jsonb_build_object(
    'authenticated', true,
    'user_id', v_profile.id,
    'role', v_profile.role,
    'is_active', v_profile.is_active,
    'account_status', v_profile.account_status,
    'allowed_portals', to_jsonb(v_portals),
    'permissions', v_perms,
    'memberships', v_memberships
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_auth_context() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_auth_context() TO authenticated;

REVOKE ALL ON FUNCTION public.has_portal_permission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_portal_permission(text) TO authenticated;

-- 4. RLS Policies for restaurant_memberships & permissions
ALTER TABLE public.restaurant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "memberships_select_scoped" ON public.restaurant_memberships;
CREATE POLICY "memberships_select_scoped"
  ON public.restaurant_memberships
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "memberships_manage_owner_or_admin" ON public.restaurant_memberships;
CREATE POLICY "memberships_manage_owner_or_admin"
  ON public.restaurant_memberships
  FOR ALL
  TO authenticated
  USING (
    public.is_super_admin()
    OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff')
  )
  WITH CHECK (
    public.is_super_admin()
    OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff')
  );

DROP POLICY IF EXISTS "permissions_select_authenticated" ON public.permissions;
CREATE POLICY "permissions_select_authenticated"
  ON public.permissions
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "permissions_manage_admin_only" ON public.permissions;
CREATE POLICY "permissions_manage_admin_only"
  ON public.permissions
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 5. Tighten profiles self-update check (prevent suspended/inactive users updating own row)
DROP POLICY IF EXISTS "profiles_update_own_non_role" ON public.profiles;
CREATE POLICY "profiles_update_own_non_role"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    (id = (SELECT auth.uid()) AND is_active = true AND account_status = 'active')
    OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      id = (SELECT auth.uid())
      AND role = public.current_user_role()
      AND is_active = true
      AND account_status = 'active'
    )
  );
