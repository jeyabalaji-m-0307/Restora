-- Migration 021: Supabase Security & Performance Advisor Remediation
-- Fixes:
-- 1. Revoke public/anon/authenticated PostgREST execution of internal event trigger helper public.rls_auto_enable()
-- 2. Wrap auth.uid() inside (SELECT auth.uid()) across all public RLS policies (eliminates 41 auth_rls_initplan lints)
-- 3. Add explicit WITH CHECK clauses to UPDATE policies missing ownership re-assignment guards
-- 4. Split overlapping FOR ALL management policies into INSERT/UPDATE/DELETE where dedicated SELECT policies exist

-- 1) Lock down internal DDL event-trigger helper so /rest/v1/rpc/rls_auto_enable is not exposed
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;

-- 2) Initplan fixes for single-action / existing policies
DROP POLICY IF EXISTS booking_events_select_scoped ON public.booking_events;
CREATE POLICY booking_events_select_scoped
  ON public.booking_events
  FOR SELECT
  TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.reservations r
      WHERE r.id = booking_events.reservation_id
        AND (
          r.customer_profile_id = (SELECT auth.uid())
          OR public.can_access_restaurant(r.restaurant_id)
        )
    )
  );

DROP POLICY IF EXISTS email_logs_select_scoped ON public.email_logs;
CREATE POLICY email_logs_select_scoped
  ON public.email_logs
  FOR SELECT
  TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.reservations r
      WHERE r.id = email_logs.booking_id
        AND (
          r.customer_profile_id = (SELECT auth.uid())
          OR public.can_access_restaurant(r.restaurant_id)
        )
    )
  );

DROP POLICY IF EXISTS gift_cards_insert ON public.gift_cards;
CREATE POLICY gift_cards_insert
  ON public.gift_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (owner_user_id = (SELECT auth.uid()) OR owner_user_id IS NULL)
  );

DROP POLICY IF EXISTS gift_cards_select ON public.gift_cards;
CREATE POLICY gift_cards_select
  ON public.gift_cards
  FOR SELECT
  TO authenticated
  USING (
    owner_user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS gift_cards_update ON public.gift_cards;
CREATE POLICY gift_cards_update
  ON public.gift_cards
  FOR UPDATE
  TO authenticated
  USING (
    owner_user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    owner_user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS group_plans_insert ON public.group_dining_plans;
CREATE POLICY group_plans_insert
  ON public.group_dining_plans
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (created_by = (SELECT auth.uid()) OR created_by IS NULL)
  );

DROP POLICY IF EXISTS group_plans_select ON public.group_dining_plans;
CREATE POLICY group_plans_select
  ON public.group_dining_plans
  FOR SELECT
  TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS group_plans_update ON public.group_dining_plans;
CREATE POLICY group_plans_update
  ON public.group_dining_plans
  FOR UPDATE
  TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    created_by = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS hotels_insert_owner_pending ON public.hotels;
CREATE POLICY hotels_insert_owner_pending
  ON public.hotels
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_super_admin()
    OR (
      owner_id = (SELECT auth.uid())
      AND status = 'pending'::public.restaurant_status
      AND publication_status = 'unpublished'::text
    )
  );

DROP POLICY IF EXISTS hotels_select_approved_or_owner ON public.hotels;
CREATE POLICY hotels_select_approved_or_owner
  ON public.hotels
  FOR SELECT
  TO public
  USING (
    (status = 'approved'::public.restaurant_status AND publication_status = 'published'::text AND is_active = true)
    OR owner_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS loyalty_insert ON public.loyalty_ledger;
CREATE POLICY loyalty_insert
  ON public.loyalty_ledger
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS loyalty_select ON public.loyalty_ledger;
CREATE POLICY loyalty_select
  ON public.loyalty_ledger
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS order_items_select_scoped ON public.order_items;
CREATE POLICY order_items_select_scoped
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (
          o.customer_profile_id = (SELECT auth.uid())
          OR public.can_access_restaurant(o.restaurant_id)
        )
    )
  );

DROP POLICY IF EXISTS orders_select_scoped ON public.orders;
CREATE POLICY orders_select_scoped
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS events_insert ON public.private_dining_events;
CREATE POLICY events_insert
  ON public.private_dining_events
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS events_select ON public.private_dining_events;
CREATE POLICY events_select
  ON public.private_dining_events
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS events_update ON public.private_dining_events;
CREATE POLICY events_update
  ON public.private_dining_events
  FOR UPDATE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  )
  WITH CHECK (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    id = (SELECT auth.uid())
    AND role = 'customer'::public.user_role
    AND is_active = true
  );

DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.restaurant_staff rs
      JOIN public.restaurants r ON r.id = rs.restaurant_id
      WHERE rs.user_id = profiles.id
        AND r.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS reservations_select_scoped ON public.reservations;
CREATE POLICY reservations_select_scoped
  ON public.reservations
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS restaurants_insert_owner_pending ON public.restaurants;
CREATE POLICY restaurants_insert_owner_pending
  ON public.restaurants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_super_admin()
    OR (
      (SELECT auth.uid()) IS NOT NULL
      AND owner_id = (SELECT auth.uid())
      AND status = 'pending'::public.restaurant_status
      AND publication_status = 'unpublished'::text
      AND source_type = ANY (ARRAY['owner'::text, 'admin'::text])
    )
  );

DROP POLICY IF EXISTS restaurants_select_approved_or_member ON public.restaurants;
CREATE POLICY restaurants_select_approved_or_member
  ON public.restaurants
  FOR SELECT
  TO public
  USING (
    (status = 'approved'::public.restaurant_status AND publication_status = 'published'::text AND is_active = true)
    OR owner_id = (SELECT auth.uid())
    OR public.is_restaurant_staff(id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS restaurants_update_owner_or_admin ON public.restaurants;
CREATE POLICY restaurants_update_owner_or_admin
  ON public.restaurants
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      owner_id = (SELECT auth.uid())
      AND status = (SELECT r.status FROM public.restaurants r WHERE r.id = restaurants.id)
    )
  );

DROP POLICY IF EXISTS reviews_delete_author_or_admin ON public.reviews;
CREATE POLICY reviews_delete_author_or_admin
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS reviews_insert_authenticated_customer ON public.reviews;
CREATE POLICY reviews_insert_authenticated_customer
  ON public.reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND customer_profile_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = reviews.restaurant_id
        AND r.status = 'approved'::public.restaurant_status
    )
  );

DROP POLICY IF EXISTS reviews_select_public_or_scoped ON public.reviews;
CREATE POLICY reviews_select_public_or_scoped
  ON public.reviews
  FOR SELECT
  TO public
  USING (
    (is_visible = true AND EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = reviews.restaurant_id
        AND r.status = 'approved'::public.restaurant_status
    ))
    OR customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
  );

DROP POLICY IF EXISTS reviews_update_owner_or_admin ON public.reviews;
CREATE POLICY reviews_update_owner_or_admin
  ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS support_insert ON public.support_tickets;
CREATE POLICY support_insert
  ON public.support_tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (customer_profile_id = (SELECT auth.uid()) OR customer_profile_id IS NULL)
  );

DROP POLICY IF EXISTS support_select ON public.support_tickets;
CREATE POLICY support_select
  ON public.support_tickets
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS support_update ON public.support_tickets;
CREATE POLICY support_update
  ON public.support_tickets
  FOR UPDATE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS seat_locks_delete ON public.virtual_seat_locks;
CREATE POLICY seat_locks_delete
  ON public.virtual_seat_locks
  FOR DELETE
  TO authenticated
  USING (
    held_by = (SELECT auth.uid())
    OR expires_at < timezone('utc'::text, now())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS seat_locks_insert ON public.virtual_seat_locks;
CREATE POLICY seat_locks_insert
  ON public.virtual_seat_locks
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS waitlist_insert ON public.waitlist_entries;
CREATE POLICY waitlist_insert
  ON public.waitlist_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (
      customer_profile_id = (SELECT auth.uid())
      OR customer_profile_id IS NULL
      OR public.can_access_restaurant(restaurant_id)
      OR public.is_super_admin()
    )
  );

DROP POLICY IF EXISTS waitlist_select ON public.waitlist_entries;
CREATE POLICY waitlist_select
  ON public.waitlist_entries
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS waitlist_update ON public.waitlist_entries;
CREATE POLICY waitlist_update
  ON public.waitlist_entries
  FOR UPDATE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  )
  WITH CHECK (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

-- 3) Consolidate multiple permissive SELECT policies & split FOR ALL writes cleanly

-- customers
DROP POLICY IF EXISTS customers_manage_restaurant ON public.customers;
DROP POLICY IF EXISTS customers_select_scoped ON public.customers;
CREATE POLICY customers_select_scoped
  ON public.customers
  FOR SELECT
  TO authenticated
  USING (profile_id = (SELECT auth.uid()) OR public.can_access_restaurant(restaurant_id));
CREATE POLICY customers_insert_restaurant
  ON public.customers FOR INSERT TO authenticated WITH CHECK (public.can_access_restaurant(restaurant_id));
CREATE POLICY customers_update_restaurant
  ON public.customers FOR UPDATE TO authenticated USING (public.can_access_restaurant(restaurant_id)) WITH CHECK (public.can_access_restaurant(restaurant_id));
CREATE POLICY customers_delete_restaurant
  ON public.customers FOR DELETE TO authenticated USING (public.can_access_restaurant(restaurant_id));

-- hotel_images
DROP POLICY IF EXISTS hotel_images_admin_owner_manage ON public.hotel_images;
DROP POLICY IF EXISTS hotel_images_public_or_admin_select ON public.hotel_images;
CREATE POLICY hotel_images_public_or_admin_select
  ON public.hotel_images
  FOR SELECT
  TO public
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.hotels h
      WHERE h.id = hotel_images.hotel_id
        AND ((h.status = 'approved'::public.restaurant_status AND h.publication_status = 'published'::text AND h.is_active = true) OR h.owner_id = (SELECT auth.uid()))
    )
  );
CREATE POLICY hotel_images_admin_owner_insert
  ON public.hotel_images FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin() OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_images.hotel_id AND h.owner_id = (SELECT auth.uid())));
CREATE POLICY hotel_images_admin_owner_update
  ON public.hotel_images FOR UPDATE TO authenticated
  USING (public.is_super_admin() OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_images.hotel_id AND h.owner_id = (SELECT auth.uid())))
  WITH CHECK (public.is_super_admin() OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_images.hotel_id AND h.owner_id = (SELECT auth.uid())));
CREATE POLICY hotel_images_admin_owner_delete
  ON public.hotel_images FOR DELETE TO authenticated
  USING (public.is_super_admin() OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_images.hotel_id AND h.owner_id = (SELECT auth.uid())));

-- indian_locations
DROP POLICY IF EXISTS indian_locations_admin_manage ON public.indian_locations;
CREATE POLICY indian_locations_admin_insert ON public.indian_locations FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY indian_locations_admin_update ON public.indian_locations FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY indian_locations_admin_delete ON public.indian_locations FOR DELETE TO authenticated USING (public.is_super_admin());

-- menu_categories
DROP POLICY IF EXISTS menu_categories_manage_owner_admin ON public.menu_categories;
CREATE POLICY menu_categories_insert_owner_admin ON public.menu_categories FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY menu_categories_update_owner_admin ON public.menu_categories FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY menu_categories_delete_owner_admin ON public.menu_categories FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- permissions
DROP POLICY IF EXISTS permissions_manage_admin_only ON public.permissions;
CREATE POLICY permissions_insert_admin_only ON public.permissions FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY permissions_update_admin_only ON public.permissions FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY permissions_delete_admin_only ON public.permissions FOR DELETE TO authenticated USING (public.is_super_admin());

-- platform_settings
DROP POLICY IF EXISTS platform_settings_admin_write ON public.platform_settings;
CREATE POLICY platform_settings_admin_insert ON public.platform_settings FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY platform_settings_admin_update ON public.platform_settings FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY platform_settings_admin_delete ON public.platform_settings FOR DELETE TO authenticated USING (public.is_super_admin());

-- qr_codes
DROP POLICY IF EXISTS qr_codes_manage_owner_admin ON public.qr_codes;
CREATE POLICY qr_codes_insert_owner_admin ON public.qr_codes FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY qr_codes_update_owner_admin ON public.qr_codes FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY qr_codes_delete_owner_admin ON public.qr_codes FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- regional_specialities
DROP POLICY IF EXISTS regional_specialities_admin ON public.regional_specialities;
CREATE POLICY regional_specialities_insert_admin ON public.regional_specialities FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY regional_specialities_update_admin ON public.regional_specialities FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY regional_specialities_delete_admin ON public.regional_specialities FOR DELETE TO authenticated USING (public.is_super_admin());

-- restaurant_branches
DROP POLICY IF EXISTS branches_manage_owner_admin ON public.restaurant_branches;
CREATE POLICY branches_insert_owner_admin ON public.restaurant_branches FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY branches_update_owner_admin ON public.restaurant_branches FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY branches_delete_owner_admin ON public.restaurant_branches FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- restaurant_holidays
DROP POLICY IF EXISTS restaurant_holidays_manage ON public.restaurant_holidays;
CREATE POLICY restaurant_holidays_insert ON public.restaurant_holidays FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY restaurant_holidays_update ON public.restaurant_holidays FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY restaurant_holidays_delete ON public.restaurant_holidays FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- restaurant_memberships
DROP POLICY IF EXISTS memberships_manage_owner_or_admin ON public.restaurant_memberships;
CREATE POLICY memberships_insert_owner_or_admin ON public.restaurant_memberships FOR INSERT TO authenticated WITH CHECK (public.is_super_admin() OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff'::text));
CREATE POLICY memberships_update_owner_or_admin ON public.restaurant_memberships FOR UPDATE TO authenticated USING (public.is_super_admin() OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff'::text)) WITH CHECK (public.is_super_admin() OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff'::text));
CREATE POLICY memberships_delete_owner_or_admin ON public.restaurant_memberships FOR DELETE TO authenticated USING (public.is_super_admin() OR (public.is_restaurant_owner(restaurant_id) AND membership_role = 'staff'::text));

-- restaurant_offers
DROP POLICY IF EXISTS offers_write ON public.restaurant_offers;
CREATE POLICY offers_insert ON public.restaurant_offers FOR INSERT TO authenticated WITH CHECK ((restaurant_id IS NOT NULL AND public.is_restaurant_owner(restaurant_id)) OR public.is_super_admin());
CREATE POLICY offers_update ON public.restaurant_offers FOR UPDATE TO authenticated USING ((restaurant_id IS NOT NULL AND public.is_restaurant_owner(restaurant_id)) OR public.is_super_admin()) WITH CHECK ((restaurant_id IS NOT NULL AND public.is_restaurant_owner(restaurant_id)) OR public.is_super_admin());
CREATE POLICY offers_delete ON public.restaurant_offers FOR DELETE TO authenticated USING ((restaurant_id IS NOT NULL AND public.is_restaurant_owner(restaurant_id)) OR public.is_super_admin());

-- restaurant_operating_hours
DROP POLICY IF EXISTS operating_hours_manage_owner_admin ON public.restaurant_operating_hours;
CREATE POLICY operating_hours_insert_owner_admin ON public.restaurant_operating_hours FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY operating_hours_update_owner_admin ON public.restaurant_operating_hours FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY operating_hours_delete_owner_admin ON public.restaurant_operating_hours FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- restaurant_staff
DROP POLICY IF EXISTS restaurant_staff_manage_owner_or_admin ON public.restaurant_staff;
DROP POLICY IF EXISTS restaurant_staff_select_scoped ON public.restaurant_staff;
CREATE POLICY restaurant_staff_select_scoped
  ON public.restaurant_staff
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY restaurant_staff_insert_owner_or_admin ON public.restaurant_staff FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY restaurant_staff_update_owner_or_admin ON public.restaurant_staff FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY restaurant_staff_delete_owner_or_admin ON public.restaurant_staff FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- seed_manifest
DROP POLICY IF EXISTS seed_manifest_manage_admin ON public.seed_manifest;
CREATE POLICY seed_manifest_insert_admin ON public.seed_manifest FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY seed_manifest_update_admin ON public.seed_manifest FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY seed_manifest_delete_admin ON public.seed_manifest FOR DELETE TO authenticated USING (public.is_super_admin());

-- service_requests
DROP POLICY IF EXISTS service_requests_select_requester ON public.service_requests;
DROP POLICY IF EXISTS service_requests_select_restaurant ON public.service_requests;
CREATE POLICY service_requests_select_scoped
  ON public.service_requests
  FOR SELECT
  TO authenticated
  USING (requested_by = (SELECT auth.uid()) OR public.can_access_restaurant(restaurant_id));

-- table_assignments
DROP POLICY IF EXISTS table_assignments_manage_owner_admin ON public.table_assignments;
CREATE POLICY table_assignments_insert_owner_admin ON public.table_assignments FOR INSERT TO authenticated WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY table_assignments_update_owner_admin ON public.table_assignments FOR UPDATE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());
CREATE POLICY table_assignments_delete_owner_admin ON public.table_assignments FOR DELETE TO authenticated USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- virtual_dining_layouts
DROP POLICY IF EXISTS virtual_layouts_write ON public.virtual_dining_layouts;
CREATE POLICY virtual_layouts_insert ON public.virtual_dining_layouts FOR INSERT TO authenticated WITH CHECK (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());
CREATE POLICY virtual_layouts_update ON public.virtual_dining_layouts FOR UPDATE TO authenticated USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin()) WITH CHECK (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());
CREATE POLICY virtual_layouts_delete ON public.virtual_dining_layouts FOR DELETE TO authenticated USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());
