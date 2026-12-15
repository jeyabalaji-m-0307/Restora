-- ============================================================================
-- RESTORA Migration 003: Auth Signup Trigger, Helper Functions, RLS, Realtime
-- Run Order: 3 of 6
-- ============================================================================

-- 1. Profile creation trigger on auth.users signup
-- SECURITY: Always assigns 'customer'. Client metadata can NEVER self-assign elevated roles.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), SPLIT_PART(NEW.email, '@', 1)),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Role & Restaurant-Isolation Helper Functions
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_owner(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE id = p_restaurant_id AND owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_staff(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.restaurant_staff
    WHERE restaurant_id = p_restaurant_id
      AND user_id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_restaurant(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin()
    OR public.is_restaurant_owner(p_restaurant_id)
    OR public.is_restaurant_staff(p_restaurant_id);
$$;

-- 3. Enable RLS on ALL 16 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_operating_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurant_staff rs
      JOIN public.restaurants r ON r.id = rs.restaurant_id
      WHERE rs.user_id = profiles.id AND r.owner_id = auth.uid()
    )
  );

-- Users can update their own non-role fields; role column is locked unless super_admin
DROP POLICY IF EXISTS "profiles_update_own_non_role" ON public.profiles;
CREATE POLICY "profiles_update_own_non_role" ON public.profiles
  FOR UPDATE
  USING (id = auth.uid() OR public.is_super_admin())
  WITH CHECK (
    public.is_super_admin()
    OR (id = auth.uid() AND role = public.current_user_role() AND is_active = true)
  );

-- RESTAURANTS
-- Public can see ONLY approved restaurants; owners/staff see their own; super_admin sees all.
DROP POLICY IF EXISTS "restaurants_select_approved_or_member" ON public.restaurants;
CREATE POLICY "restaurants_select_approved_or_member" ON public.restaurants
  FOR SELECT USING (
    status = 'approved'
    OR owner_id = auth.uid()
    OR public.is_restaurant_staff(id)
    OR public.is_super_admin()
  );

-- Authenticated users can apply/register a restaurant only as 'pending' owned by themselves
DROP POLICY IF EXISTS "restaurants_insert_owner_pending" ON public.restaurants;
CREATE POLICY "restaurants_insert_owner_pending" ON public.restaurants
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND owner_id = auth.uid()
    AND (status = 'pending' OR public.is_super_admin())
  );

-- Owners update their own restaurant but cannot self-approve status
DROP POLICY IF EXISTS "restaurants_update_owner_or_admin" ON public.restaurants;
CREATE POLICY "restaurants_update_owner_or_admin" ON public.restaurants
  FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (
    public.is_super_admin()
    OR (
      owner_id = auth.uid()
      AND status = (SELECT r.status FROM public.restaurants r WHERE r.id = restaurants.id)
    )
  );

DROP POLICY IF EXISTS "restaurants_delete_admin_only" ON public.restaurants;
CREATE POLICY "restaurants_delete_admin_only" ON public.restaurants
  FOR DELETE USING (public.is_super_admin());

-- RESTAURANT STAFF
DROP POLICY IF EXISTS "restaurant_staff_select_scoped" ON public.restaurant_staff;
CREATE POLICY "restaurant_staff_select_scoped" ON public.restaurant_staff
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "restaurant_staff_manage_owner_or_admin" ON public.restaurant_staff;
CREATE POLICY "restaurant_staff_manage_owner_or_admin" ON public.restaurant_staff
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- OPERATING HOURS (public readable for approved restaurants)
DROP POLICY IF EXISTS "operating_hours_select" ON public.restaurant_operating_hours;
CREATE POLICY "operating_hours_select" ON public.restaurant_operating_hours
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved')
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "operating_hours_manage_owner_admin" ON public.restaurant_operating_hours;
CREATE POLICY "operating_hours_manage_owner_admin" ON public.restaurant_operating_hours
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- RESTAURANT TABLES (active tables of approved restaurants readable for booking UI)
DROP POLICY IF EXISTS "tables_select" ON public.restaurant_tables;
CREATE POLICY "tables_select" ON public.restaurant_tables
  FOR SELECT USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved'))
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "tables_manage_owner_admin" ON public.restaurant_tables;
CREATE POLICY "tables_manage_owner_admin" ON public.restaurant_tables
  FOR INSERT WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "tables_update_owner_staff_admin" ON public.restaurant_tables;
CREATE POLICY "tables_update_owner_staff_admin" ON public.restaurant_tables
  FOR UPDATE
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

DROP POLICY IF EXISTS "tables_delete_owner_admin" ON public.restaurant_tables;
CREATE POLICY "tables_delete_owner_admin" ON public.restaurant_tables
  FOR DELETE USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- TABLE ASSIGNMENTS
DROP POLICY IF EXISTS "table_assignments_select" ON public.table_assignments;
CREATE POLICY "table_assignments_select" ON public.table_assignments
  FOR SELECT USING (public.can_access_restaurant(restaurant_id));

DROP POLICY IF EXISTS "table_assignments_manage_owner_admin" ON public.table_assignments;
CREATE POLICY "table_assignments_manage_owner_admin" ON public.table_assignments
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- MENU CATEGORIES
DROP POLICY IF EXISTS "menu_categories_select" ON public.menu_categories;
CREATE POLICY "menu_categories_select" ON public.menu_categories
  FOR SELECT USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved'))
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "menu_categories_manage_owner_admin" ON public.menu_categories;
CREATE POLICY "menu_categories_manage_owner_admin" ON public.menu_categories
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- MENU ITEMS
DROP POLICY IF EXISTS "menu_items_select" ON public.menu_items;
CREATE POLICY "menu_items_select" ON public.menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved')
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "menu_items_insert_delete_owner_admin" ON public.menu_items;
CREATE POLICY "menu_items_insert_delete_owner_admin" ON public.menu_items
  FOR INSERT WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "menu_items_update_owner_staff_admin" ON public.menu_items;
CREATE POLICY "menu_items_update_owner_staff_admin" ON public.menu_items
  FOR UPDATE
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

DROP POLICY IF EXISTS "menu_items_delete_owner_admin" ON public.menu_items;
CREATE POLICY "menu_items_delete_owner_admin" ON public.menu_items
  FOR DELETE USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- CUSTOMERS (restaurant-scoped directory)
DROP POLICY IF EXISTS "customers_select_scoped" ON public.customers;
CREATE POLICY "customers_select_scoped" ON public.customers
  FOR SELECT USING (
    profile_id = auth.uid()
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "customers_manage_restaurant" ON public.customers;
CREATE POLICY "customers_manage_restaurant" ON public.customers
  FOR ALL
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

-- RESERVATIONS (mutations primarily via transactional RPCs; RLS enforces read/update isolation)
DROP POLICY IF EXISTS "reservations_select_scoped" ON public.reservations;
CREATE POLICY "reservations_select_scoped" ON public.reservations
  FOR SELECT USING (
    customer_profile_id = auth.uid()
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "reservations_update_restaurant_staff_owner" ON public.reservations;
CREATE POLICY "reservations_update_restaurant_staff_owner" ON public.reservations
  FOR UPDATE
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

-- QR CODES (never expose raw qr_codes table to anonymous users; guests use resolve_qr_menu RPC)
DROP POLICY IF EXISTS "qr_codes_select_restaurant" ON public.qr_codes;
CREATE POLICY "qr_codes_select_restaurant" ON public.qr_codes
  FOR SELECT USING (public.can_access_restaurant(restaurant_id));

DROP POLICY IF EXISTS "qr_codes_manage_owner_admin" ON public.qr_codes;
CREATE POLICY "qr_codes_manage_owner_admin" ON public.qr_codes
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- ORDERS (anonymous QR ordering goes through submit_qr_order RPC; staff/owner/customer see scoped rows)
DROP POLICY IF EXISTS "orders_select_scoped" ON public.orders;
CREATE POLICY "orders_select_scoped" ON public.orders
  FOR SELECT USING (
    customer_profile_id = auth.uid()
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "orders_update_restaurant" ON public.orders;
CREATE POLICY "orders_update_restaurant" ON public.orders
  FOR UPDATE
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

-- ORDER ITEMS
DROP POLICY IF EXISTS "order_items_select_scoped" ON public.order_items;
CREATE POLICY "order_items_select_scoped" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.customer_profile_id = auth.uid() OR public.can_access_restaurant(o.restaurant_id))
    )
  );

-- SERVICE REQUESTS (anonymous guests submit via submit_service_request RPC)
DROP POLICY IF EXISTS "service_requests_select_restaurant" ON public.service_requests;
CREATE POLICY "service_requests_select_restaurant" ON public.service_requests
  FOR SELECT USING (public.can_access_restaurant(restaurant_id));

DROP POLICY IF EXISTS "service_requests_update_restaurant" ON public.service_requests;
CREATE POLICY "service_requests_update_restaurant" ON public.service_requests
  FOR UPDATE
  USING (public.can_access_restaurant(restaurant_id))
  WITH CHECK (public.can_access_restaurant(restaurant_id));

-- REVIEWS
DROP POLICY IF EXISTS "reviews_select_public_or_scoped" ON public.reviews;
CREATE POLICY "reviews_select_public_or_scoped" ON public.reviews
  FOR SELECT USING (
    (is_visible = true AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved'))
    OR customer_profile_id = auth.uid()
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS "reviews_insert_authenticated_customer" ON public.reviews;
CREATE POLICY "reviews_insert_authenticated_customer" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND customer_profile_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'approved')
  );

DROP POLICY IF EXISTS "reviews_update_owner_or_admin" ON public.reviews;
CREATE POLICY "reviews_update_owner_or_admin" ON public.reviews
  FOR UPDATE
  USING (customer_profile_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (customer_profile_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "reviews_delete_author_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_author_or_admin" ON public.reviews
  FOR DELETE USING (customer_profile_id = auth.uid() OR public.is_super_admin());

-- NOTIFICATIONS (strictly private to recipient or super_admin)
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE
  USING (user_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_super_admin());

-- ============================================================================
-- SUPABASE REALTIME PUBLICATION (RLS automatically scopes delivered rows!)
-- ============================================================================
DO $$
DECLARE
  rt_table text;
BEGIN
  FOREACH rt_table IN ARRAY ARRAY[
    'reservations',
    'restaurant_tables',
    'orders',
    'service_requests',
    'notifications'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = rt_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_table);
    END IF;
  END LOOP;
END;
$$;
