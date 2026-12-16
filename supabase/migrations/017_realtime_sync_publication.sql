-- ============================================================================
-- Migration 017: Full Bidirectional Supabase Realtime Publication & Replica Identity
-- Ensures direct SQL / Dashboard INSERT, UPDATE, and DELETE operations across all
-- RESTORA portals and customer tables broadcast complete Realtime events.
-- ============================================================================

DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'audit_logs',
    'billing_invoices',
    'booking_events',
    'customer_preferences',
    'gift_cards',
    'group_dining_plans',
    'hotel_images',
    'hotels',
    'inventory_items',
    'loyalty_ledger',
    'menu_categories',
    'menu_items',
    'notifications',
    'order_items',
    'orders',
    'payments',
    'permissions',
    'platform_settings',
    'private_dining_events',
    'profiles',
    'purchase_requests',
    'qr_codes',
    'refunds',
    'regional_specialities',
    'reservations',
    'restaurant_branches',
    'restaurant_holidays',
    'restaurant_import_jobs',
    'restaurant_incidents',
    'restaurant_memberships',
    'restaurant_offers',
    'restaurant_operating_hours',
    'restaurant_staff',
    'restaurant_tables',
    'restaurants',
    'reviews',
    'saved_hotels',
    'saved_restaurants',
    'service_requests',
    'staff_tasks',
    'stock_movements',
    'suppliers',
    'support_tickets',
    'table_assignments',
    'user_addresses',
    'virtual_dining_layouts',
    'virtual_seat_locks',
    'waitlist_entries',
    'waste_logs'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_table AND c.relkind = 'r'
    ) THEN
      -- Ensure UPDATE and DELETE payloads include full row data for Realtime filters
      EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL', v_table);

      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = v_table
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
      END IF;
    END IF;
  END LOOP;
END $$;
