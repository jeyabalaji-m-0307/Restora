-- ============================================================================
-- RESTORA Migration 001: Extensions, Custom Enums, and Shared Trigger Helpers
-- Run Order: 1 of 6
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- User platform roles (never self-assignable by clients)
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'super_admin',
    'restaurant_owner',
    'restaurant_staff',
    'customer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Restaurant approval & publication lifecycle
DO $$ BEGIN
  CREATE TYPE public.restaurant_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'suspended'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Floor table status
DO $$ BEGIN
  CREATE TYPE public.table_status AS ENUM (
    'available',
    'occupied',
    'reserved',
    'inactive'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Reservation lifecycle statuses
DO $$ BEGIN
  CREATE TYPE public.reservation_status AS ENUM (
    'pending',
    'confirmed',
    'rejected',
    'cancelled',
    'completed',
    'no_show'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Restaurant staff role specialization
DO $$ BEGIN
  CREATE TYPE public.staff_role_type AS ENUM (
    'manager',
    'host',
    'waiter',
    'kitchen'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Menu item dietary classification
DO $$ BEGIN
  CREATE TYPE public.dietary_type AS ENUM (
    'veg',
    'non_veg',
    'vegan'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- QR & table order statuses
DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'served',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payment statuses (revenue analytics only count real 'paid' records)
DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'unpaid',
    'paid',
    'refunded',
    'void'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Table service request types
DO $$ BEGIN
  CREATE TYPE public.service_request_type AS ENUM (
    'call_waiter',
    'request_water',
    'request_assistance',
    'request_bill'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Table service request statuses
DO $$ BEGIN
  CREATE TYPE public.service_request_status AS ENUM (
    'open',
    'acknowledged',
    'resolved',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Notification categories
DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'reservation',
    'order',
    'service_request',
    'approval',
    'system'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Reusable updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;
