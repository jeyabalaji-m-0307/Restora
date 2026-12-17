-- ============================================================================
-- Migration 018: Complete Frontend <-> Supabase Sync RLS, Preferences, Staff Alerts & FK Indexes
-- Non-destructive migration: preserves all existing data and showcase catalog.
-- ============================================================================

-- 1. Persist customer saved payment methods securely (metadata only: masked/token ref/label, never raw PAN/CVV)
ALTER TABLE public.customer_preferences
  ADD COLUMN IF NOT EXISTS saved_payment_methods jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 2. Track authenticated requester on service_requests so PostgREST INSERT ... SELECT succeeds safely
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS requested_by uuid DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 3. Complete RLS policies for orders, order_items, and service_requests
DROP POLICY IF EXISTS "orders_insert_customer_or_operator" ON public.orders;
CREATE POLICY "orders_insert_customer_or_operator"
ON public.orders
FOR INSERT
TO authenticated
WITH CHECK (
  public.can_access_restaurant(restaurant_id)
  OR (
    customer_profile_id = (SELECT auth.uid())
    AND status = 'pending'::public.order_status
    AND payment_status = 'unpaid'::public.payment_status
    AND EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = orders.restaurant_id
        AND r.status = 'approved'::public.restaurant_status
        AND r.is_active = true
    )
  )
);

DROP POLICY IF EXISTS "orders_delete_customer_pending_or_operator" ON public.orders;
CREATE POLICY "orders_delete_customer_pending_or_operator"
ON public.orders
FOR DELETE
TO authenticated
USING (
  public.can_access_restaurant(restaurant_id)
  OR (
    customer_profile_id = (SELECT auth.uid())
    AND status = 'pending'::public.order_status
    AND payment_status = 'unpaid'::public.payment_status
  )
);

DROP POLICY IF EXISTS "order_items_insert_scoped" ON public.order_items;
CREATE POLICY "order_items_insert_scoped"
ON public.order_items
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND (
        public.can_access_restaurant(o.restaurant_id)
        OR (
          o.customer_profile_id = (SELECT auth.uid())
          AND o.status = 'pending'::public.order_status
          AND o.payment_status = 'unpaid'::public.payment_status
        )
      )
  )
);

DROP POLICY IF EXISTS "order_items_update_restaurant" ON public.order_items;
CREATE POLICY "order_items_update_restaurant"
ON public.order_items
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND public.can_access_restaurant(o.restaurant_id)
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = order_items.order_id
      AND public.can_access_restaurant(o.restaurant_id)
  )
);

DROP POLICY IF EXISTS "service_requests_insert_authenticated" ON public.service_requests;
CREATE POLICY "service_requests_insert_authenticated"
ON public.service_requests
FOR INSERT
TO authenticated
WITH CHECK (
  public.can_access_restaurant(restaurant_id)
  OR (
    (requested_by IS NULL OR requested_by = (SELECT auth.uid()))
    AND EXISTS (
      SELECT 1
      FROM public.restaurants r
      WHERE r.id = service_requests.restaurant_id
        AND r.status = 'approved'::public.restaurant_status
        AND r.is_active = true
    )
  )
);

DROP POLICY IF EXISTS "service_requests_select_requester" ON public.service_requests;
CREATE POLICY "service_requests_select_requester"
ON public.service_requests
FOR SELECT
TO authenticated
USING (requested_by = (SELECT auth.uid()));

-- 4. Notify both venue owner AND active linked staff users on new reservation creation
CREATE OR REPLACE FUNCTION public.create_reservation(
  p_restaurant_id uuid,
  p_table_id uuid,
  p_reservation_date date,
  p_start_time time without time zone,
  p_party_size integer,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text DEFAULT NULL::text,
  p_special_requests text DEFAULT NULL::text,
  p_duration_minutes integer DEFAULT NULL::integer
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_user_id uuid;
  v_restaurant public.restaurants%ROWTYPE;
  v_table public.restaurant_tables%ROWTYPE;
  v_hours public.restaurant_operating_hours%ROWTYPE;
  v_duration integer;
  v_dow smallint;
  v_start_ts timestamptz;
  v_end_ts timestamptz;
  v_slot tstzrange;
  v_booking_code text;
  v_customer_id uuid;
  v_reservation public.reservations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a reservation.';
  END IF;

  IF p_party_size < 1 OR p_party_size > 30 THEN
    RAISE EXCEPTION 'Party size must be between 1 and 30 guests.';
  END IF;

  SELECT * INTO v_restaurant
  FROM public.restaurants
  WHERE id = p_restaurant_id AND status = 'approved' AND is_accepting_reservations = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This restaurant is not currently accepting online reservations.';
  END IF;

  SELECT * INTO v_table
  FROM public.restaurant_tables
  WHERE id = p_table_id
    AND restaurant_id = p_restaurant_id
    AND is_active = true
    AND status <> 'inactive'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The selected table is unavailable.';
  END IF;

  IF p_party_size > v_table.capacity OR p_party_size < v_table.min_party_size THEN
    RAISE EXCEPTION 'Party size % does not match table capacity (% to % guests).',
      p_party_size, v_table.min_party_size, v_table.capacity;
  END IF;

  v_duration := COALESCE(p_duration_minutes, v_restaurant.default_booking_duration_minutes, 90);
  v_dow := EXTRACT(DOW FROM p_reservation_date)::smallint;

  SELECT * INTO v_hours
  FROM public.restaurant_operating_hours
  WHERE restaurant_id = p_restaurant_id AND day_of_week = v_dow;

  IF FOUND THEN
    IF v_hours.is_closed THEN
      RAISE EXCEPTION 'The restaurant is closed on the selected day.';
    END IF;
    IF p_start_time < v_hours.open_time OR (p_start_time + make_interval(mins => v_duration)) > v_hours.close_time THEN
      RAISE EXCEPTION 'Selected time falls outside operating hours (% - %).',
        to_char(v_hours.open_time, 'HH24:MI'), to_char(v_hours.close_time, 'HH24:MI');
    END IF;
  END IF;

  v_start_ts := ((p_reservation_date + p_start_time) AT TIME ZONE COALESCE(v_restaurant.timezone, 'UTC'));
  IF v_start_ts < timezone('utc', now()) THEN
    RAISE EXCEPTION 'Reservations must be scheduled for a future time.';
  END IF;

  v_end_ts := v_start_ts + make_interval(mins => v_duration);
  v_slot := tstzrange(v_start_ts, v_end_ts, '[)');

  IF EXISTS (
    SELECT 1 FROM public.reservations
    WHERE table_id = p_table_id
      AND status IN ('pending', 'confirmed')
      AND booking_slot && v_slot
  ) THEN
    RAISE EXCEPTION 'This table has already been reserved for the selected time slot.';
  END IF;

  INSERT INTO public.customers (restaurant_id, profile_id, full_name, email, phone)
  VALUES (p_restaurant_id, v_user_id, TRIM(p_guest_name), LOWER(TRIM(p_guest_email)), NULLIF(TRIM(COALESCE(p_guest_phone, '')), ''))
  ON CONFLICT (restaurant_id, email)
  DO UPDATE SET
    profile_id = COALESCE(public.customers.profile_id, EXCLUDED.profile_id),
    full_name = EXCLUDED.full_name,
    phone = COALESCE(EXCLUDED.phone, public.customers.phone)
  RETURNING id INTO v_customer_id;

  v_booking_code := 'RST-' || UPPER(SUBSTRING(encode(extensions.gen_random_bytes(4), 'hex') FROM 1 FOR 6));

  INSERT INTO public.reservations (
    booking_code,
    restaurant_id,
    table_id,
    customer_profile_id,
    customer_record_id,
    guest_name,
    guest_email,
    guest_phone,
    party_size,
    reservation_date,
    start_time,
    duration_minutes,
    booking_slot,
    status,
    special_requests
  )
  VALUES (
    v_booking_code,
    p_restaurant_id,
    p_table_id,
    v_user_id,
    v_customer_id,
    TRIM(p_guest_name),
    LOWER(TRIM(p_guest_email)),
    NULLIF(TRIM(COALESCE(p_guest_phone, '')), ''),
    p_party_size,
    p_reservation_date,
    p_start_time,
    v_duration,
    v_slot,
    'pending',
    NULLIF(TRIM(COALESCE(p_special_requests, '')), '')
  )
  RETURNING * INTO v_reservation;

  INSERT INTO public.notifications (user_id, restaurant_id, booking_id, type, notification_type, title, message, metadata)
  SELECT DISTINCT
    recipient_id,
    p_restaurant_id,
    v_reservation.id,
    'reservation'::public.notification_type,
    'reservation',
    'New reservation request',
    format('%s requested Table %s for %s guests on %s at %s.',
      TRIM(p_guest_name), v_table.table_number, p_party_size, p_reservation_date, to_char(p_start_time, 'HH24:MI')),
    jsonb_build_object('reservation_id', v_reservation.id, 'booking_code', v_booking_code, 'table_number', v_table.table_number)
  FROM (
    SELECT v_restaurant.owner_id AS recipient_id
    WHERE v_restaurant.owner_id IS NOT NULL
    UNION
    SELECT rs.user_id AS recipient_id
    FROM public.restaurant_staff rs
    WHERE rs.restaurant_id = p_restaurant_id
      AND rs.is_active = true
      AND rs.user_id IS NOT NULL
    UNION
    SELECT rm.user_id AS recipient_id
    FROM public.restaurant_memberships rm
    WHERE rm.restaurant_id = p_restaurant_id
      AND rm.membership_role IN ('owner', 'staff')
      AND rm.account_status = 'active'
      AND rm.user_id IS NOT NULL
  ) recipients;

  RETURN v_reservation;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'This table was just booked by another guest. Please select another time or table.';
END;
$function$;

-- 5. Covering B-tree indexes for all unindexed foreign keys
CREATE INDEX IF NOT EXISTS idx_billing_invoices_order_id ON public.billing_invoices (order_id);
CREATE INDEX IF NOT EXISTS idx_booking_events_actor_id ON public.booking_events (actor_id);
CREATE INDEX IF NOT EXISTS idx_hotel_images_created_by ON public.hotel_images (created_by);
CREATE INDEX IF NOT EXISTS idx_hotels_created_by ON public.hotels (created_by);
CREATE INDEX IF NOT EXISTS idx_notifications_booking_id ON public.notifications (booking_id);
CREATE INDEX IF NOT EXISTS idx_notifications_hotel_id ON public.notifications (hotel_id);
CREATE INDEX IF NOT EXISTS idx_platform_settings_updated_by ON public.platform_settings (updated_by);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_supplier_id ON public.purchase_requests (supplier_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_import_jobs_created_by ON public.restaurant_import_jobs (created_by);
CREATE INDEX IF NOT EXISTS idx_restaurant_offers_created_by ON public.restaurant_offers (created_by);
CREATE INDEX IF NOT EXISTS idx_restaurants_created_by ON public.restaurants (created_by);
CREATE INDEX IF NOT EXISTS idx_staff_tasks_staff_id ON public.staff_tasks (staff_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_by ON public.stock_movements (created_by);
CREATE INDEX IF NOT EXISTS idx_stock_movements_inventory_item_id ON public.stock_movements (inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_virtual_seat_locks_held_by ON public.virtual_seat_locks (held_by);
CREATE INDEX IF NOT EXISTS idx_service_requests_requested_by ON public.service_requests (requested_by);
