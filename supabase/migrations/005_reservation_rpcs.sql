-- ============================================================================
-- RESTORA Migration 005: Transactional Reservation RPCs & Availability Checks
-- Run Order: 5 of 6
-- Backed by btree_gist EXCLUDE constraint on reservations(table_id, booking_slot)
-- ============================================================================

-- 1. Check available tables for a restaurant, date, start time, and party size
CREATE OR REPLACE FUNCTION public.get_available_tables(
  p_restaurant_id uuid,
  p_reservation_date date,
  p_start_time time,
  p_party_size integer,
  p_duration_minutes integer DEFAULT NULL
)
RETURNS TABLE (
  table_id uuid,
  table_number text,
  label text,
  section text,
  capacity integer,
  min_party_size integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_restaurant public.restaurants%ROWTYPE;
  v_duration integer;
  v_dow smallint;
  v_hours public.restaurant_operating_hours%ROWTYPE;
  v_start_ts timestamptz;
  v_end_ts timestamptz;
  v_slot tstzrange;
BEGIN
  SELECT * INTO v_restaurant
  FROM public.restaurants
  WHERE id = p_restaurant_id AND status = 'approved' AND is_accepting_reservations = true;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_duration := COALESCE(p_duration_minutes, v_restaurant.default_booking_duration_minutes, 90);
  v_dow := EXTRACT(DOW FROM p_reservation_date)::smallint;

  -- Check operating hours if configured for this day
  SELECT * INTO v_hours
  FROM public.restaurant_operating_hours
  WHERE restaurant_id = p_restaurant_id AND day_of_week = v_dow;

  IF FOUND THEN
    IF v_hours.is_closed
      OR p_start_time < v_hours.open_time
      OR (p_start_time + make_interval(mins => v_duration)) > v_hours.close_time THEN
      RETURN;
    END IF;
  END IF;

  v_start_ts := ((p_reservation_date + p_start_time) AT TIME ZONE COALESCE(v_restaurant.timezone, 'UTC'));
  v_end_ts := v_start_ts + make_interval(mins => v_duration);
  v_slot := tstzrange(v_start_ts, v_end_ts, '[)');

  RETURN QUERY
  SELECT
    t.id,
    t.table_number,
    t.label,
    t.section,
    t.capacity,
    t.min_party_size
  FROM public.restaurant_tables t
  WHERE t.restaurant_id = p_restaurant_id
    AND t.is_active = true
    AND t.status <> 'inactive'
    AND t.capacity >= p_party_size
    AND t.min_party_size <= p_party_size
    AND NOT EXISTS (
      SELECT 1
      FROM public.reservations r
      WHERE r.table_id = t.id
        AND r.status IN ('pending', 'confirmed')
        AND r.booking_slot && v_slot
    )
  ORDER BY t.capacity ASC, t.table_number ASC;
END;
$$;

-- 2. Create reservation atomically inside a transaction with row lock & exclusion constraint backstop
CREATE OR REPLACE FUNCTION public.create_reservation(
  p_restaurant_id uuid,
  p_table_id uuid,
  p_reservation_date date,
  p_start_time time,
  p_party_size integer,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text DEFAULT NULL,
  p_special_requests text DEFAULT NULL,
  p_duration_minutes integer DEFAULT NULL
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Lock the selected table row to serialize concurrent bookings for the same table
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

  -- Upsert customer directory entry for this restaurant
  INSERT INTO public.customers (restaurant_id, profile_id, full_name, email, phone)
  VALUES (p_restaurant_id, v_user_id, TRIM(p_guest_name), LOWER(TRIM(p_guest_email)), NULLIF(TRIM(COALESCE(p_guest_phone, '')), ''))
  ON CONFLICT (restaurant_id, email)
  DO UPDATE SET
    profile_id = COALESCE(public.customers.profile_id, EXCLUDED.profile_id),
    full_name = EXCLUDED.full_name,
    phone = COALESCE(EXCLUDED.phone, public.customers.phone)
  RETURNING id INTO v_customer_id;

  v_booking_code := 'RST-' || UPPER(SUBSTRING(encode(gen_random_bytes(4), 'hex') FROM 1 FOR 6));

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

  -- Notify restaurant owner
  INSERT INTO public.notifications (user_id, restaurant_id, type, title, message, metadata)
  VALUES (
    v_restaurant.owner_id,
    p_restaurant_id,
    'reservation',
    'New reservation request',
    format('%s requested Table %s for %s guests on %s at %s.',
      TRIM(p_guest_name), v_table.table_number, p_party_size, p_reservation_date, to_char(p_start_time, 'HH24:MI')),
    jsonb_build_object('reservation_id', v_reservation.id, 'booking_code', v_booking_code)
  );

  RETURN v_reservation;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'This table was just booked by another guest. Please select another time or table.';
END;
$$;

-- 3. Modify reservation (enforces 2-hour cutoff policy for customers)
CREATE OR REPLACE FUNCTION public.modify_reservation(
  p_reservation_id uuid,
  p_reservation_date date,
  p_start_time time,
  p_party_size integer,
  p_table_id uuid DEFAULT NULL,
  p_special_requests text DEFAULT NULL
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_existing public.reservations%ROWTYPE;
  v_restaurant public.restaurants%ROWTYPE;
  v_table public.restaurant_tables%ROWTYPE;
  v_target_table_id uuid;
  v_hours public.restaurant_operating_hours%ROWTYPE;
  v_dow smallint;
  v_start_ts timestamptz;
  v_end_ts timestamptz;
  v_slot tstzrange;
  v_is_manager boolean;
  v_updated public.reservations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_existing
  FROM public.reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation not found.';
  END IF;

  v_is_manager := public.can_access_restaurant(v_existing.restaurant_id);
  IF NOT v_is_manager AND v_existing.customer_profile_id <> v_user_id THEN
    RAISE EXCEPTION 'You do not have permission to modify this reservation.';
  END IF;

  IF v_existing.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Only pending or confirmed reservations can be modified.';
  END IF;

  -- Enforce 2-hour modification cutoff for customers
  IF NOT v_is_manager AND lower(v_existing.booking_slot) <= (timezone('utc', now()) + interval '2 hours') THEN
    RAISE EXCEPTION 'Reservations cannot be modified within 2 hours of the scheduled seating time.';
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants WHERE id = v_existing.restaurant_id;
  v_target_table_id := COALESCE(p_table_id, v_existing.table_id);

  SELECT * INTO v_table
  FROM public.restaurant_tables
  WHERE id = v_target_table_id AND restaurant_id = v_existing.restaurant_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected table is unavailable.';
  END IF;

  IF p_party_size > v_table.capacity OR p_party_size < v_table.min_party_size THEN
    RAISE EXCEPTION 'Party size % does not fit table % (capacity %-%).',
      p_party_size, v_table.table_number, v_table.min_party_size, v_table.capacity;
  END IF;

  v_dow := EXTRACT(DOW FROM p_reservation_date)::smallint;
  SELECT * INTO v_hours
  FROM public.restaurant_operating_hours
  WHERE restaurant_id = v_existing.restaurant_id AND day_of_week = v_dow;

  IF FOUND THEN
    IF v_hours.is_closed
      OR p_start_time < v_hours.open_time
      OR (p_start_time + make_interval(mins => v_existing.duration_minutes)) > v_hours.close_time THEN
      RAISE EXCEPTION 'Requested time is outside operating hours.';
    END IF;
  END IF;

  v_start_ts := ((p_reservation_date + p_start_time) AT TIME ZONE COALESCE(v_restaurant.timezone, 'UTC'));
  IF v_start_ts < timezone('utc', now()) THEN
    RAISE EXCEPTION 'Updated reservation time must be in the future.';
  END IF;

  v_end_ts := v_start_ts + make_interval(mins => v_existing.duration_minutes);
  v_slot := tstzrange(v_start_ts, v_end_ts, '[)');

  IF EXISTS (
    SELECT 1 FROM public.reservations
    WHERE table_id = v_target_table_id
      AND id <> p_reservation_id
      AND status IN ('pending', 'confirmed')
      AND booking_slot && v_slot
  ) THEN
    RAISE EXCEPTION 'The chosen table is already booked for that time slot.';
  END IF;

  UPDATE public.reservations
  SET
    table_id = v_target_table_id,
    reservation_date = p_reservation_date,
    start_time = p_start_time,
    party_size = p_party_size,
    booking_slot = v_slot,
    special_requests = COALESCE(p_special_requests, special_requests)
  WHERE id = p_reservation_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
EXCEPTION
  WHEN exclusion_violation THEN
    RAISE EXCEPTION 'The chosen table was just booked by another guest.';
END;
$$;

-- 4. Cancel reservation (enforces 2-hour cutoff for customers)
CREATE OR REPLACE FUNCTION public.cancel_reservation(
  p_reservation_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_existing public.reservations%ROWTYPE;
  v_is_manager boolean;
  v_updated public.reservations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_existing
  FROM public.reservations
  WHERE id = p_reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation not found.';
  END IF;

  v_is_manager := public.can_access_restaurant(v_existing.restaurant_id);
  IF NOT v_is_manager AND v_existing.customer_profile_id <> v_user_id THEN
    RAISE EXCEPTION 'You do not have permission to cancel this reservation.';
  END IF;

  IF v_existing.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'This reservation can no longer be cancelled.';
  END IF;

  IF NOT v_is_manager AND lower(v_existing.booking_slot) <= (timezone('utc', now()) + interval '2 hours') THEN
    RAISE EXCEPTION 'Online cancellations are closed within 2 hours of the reservation time. Please call the restaurant directly.';
  END IF;

  UPDATE public.reservations
  SET
    status = 'cancelled',
    cancellation_reason = NULLIF(TRIM(COALESCE(p_reason, '')), '')
  WHERE id = p_reservation_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_available_tables(uuid, date, time, integer, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation(uuid, uuid, date, time, integer, text, text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.modify_reservation(uuid, date, time, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_reservation(uuid, text) TO authenticated;
