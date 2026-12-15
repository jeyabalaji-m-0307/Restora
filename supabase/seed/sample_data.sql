-- ============================================================================
-- OPTIONAL SAMPLE DATA SEED SCRIPT (NOT REQUIRED FOR PRODUCTION)
-- Label: SAMPLE / DEMO SEED ONLY — Run manually ONLY if you want sample
-- approved restaurants, tables, menus, and QR tokens to test Phases 3–8.
--
-- Prerequisite:
--   1. Run migrations 001 through 006 first.
--   2. Sign up at least one user in Supabase Auth (their profile will be used
--      as the sample restaurant owner below).
-- ============================================================================

DO $$
DECLARE
  v_owner_id uuid;
  v_r1 uuid;
  v_r2 uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_t1 uuid;
  v_t2 uuid;
  v_t3 uuid;
  v_dow smallint;
BEGIN
  SELECT id INTO v_owner_id FROM public.profiles ORDER BY created_at ASC LIMIT 1;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Create at least one user via Supabase Auth before running optional sample_data.sql.';
  END IF;

  -- Promote first user to restaurant_owner ONLY if they are currently a customer
  UPDATE public.profiles
  SET role = 'restaurant_owner'
  WHERE id = v_owner_id AND role = 'customer';

  -- Sample Restaurant 1
  INSERT INTO public.restaurants (
    owner_id, slug, name, description, cuisine, city, neighborhood, address,
    phone, email, price_tier, status, is_accepting_reservations,
    special_offer_label, timezone, approved_at
  )
  VALUES (
    v_owner_id,
    'osteria-valle',
    'Osteria Valle',
    'Handmade pasta, regional Italian wines, and wood-fired seasonal dishes in an intimate neighborhood dining room.',
    'Italian Trattoria',
    'San Francisco',
    'North Beach',
    '418 Columbus Ave, San Francisco, CA 94133',
    '(415) 555-0142',
    'hello@osteriavalle.example',
    3,
    'approved',
    true,
    'Complimentary aperitivo on Tuesday–Thursday seatings',
    'America/Los_Angeles',
    timezone('utc', now())
  )
  ON CONFLICT (slug) DO UPDATE SET status = 'approved'
  RETURNING id INTO v_r1;

  -- Sample Restaurant 2
  INSERT INTO public.restaurants (
    owner_id, slug, name, description, cuisine, city, neighborhood, address,
    phone, email, price_tier, status, is_accepting_reservations,
    special_offer_label, timezone, approved_at
  )
  VALUES (
    v_owner_id,
    'kuro-hinoki',
    'Kuro Hinoki',
    'Twelve-seat cypress omakase counter and seasonal robata plates sourced daily from Pacific fisheries.',
    'Japanese & Omakase',
    'Austin',
    'East Cesar Chavez',
    '1204 E 6th St, Austin, TX 78702',
    '(512) 555-0198',
    'reservations@kurohinoki.example',
    4,
    'approved',
    true,
    NULL,
    'America/Chicago',
    timezone('utc', now())
  )
  ON CONFLICT (slug) DO UPDATE SET status = 'approved'
  RETURNING id INTO v_r2;

  -- Operating hours (daily 11:00 - 23:00)
  FOR v_dow IN 0..6 LOOP
    INSERT INTO public.restaurant_operating_hours (restaurant_id, day_of_week, open_time, close_time, is_closed)
    VALUES
      (v_r1, v_dow, '11:00', '23:00', false),
      (v_r2, v_dow, '11:30', '22:30', false)
    ON CONFLICT (restaurant_id, day_of_week) DO NOTHING;
  END LOOP;

  -- Tables
  INSERT INTO public.restaurant_tables (restaurant_id, table_number, label, section, capacity, min_party_size, status)
  VALUES (v_r1, 'T1', 'Window Booth', 'Main Dining', 4, 1, 'available')
  ON CONFLICT (restaurant_id, table_number) DO UPDATE SET is_active = true
  RETURNING id INTO v_t1;

  INSERT INTO public.restaurant_tables (restaurant_id, table_number, label, section, capacity, min_party_size, status)
  VALUES (v_r1, 'T2', 'Chef Counter', 'Kitchen Bar', 2, 1, 'available')
  ON CONFLICT (restaurant_id, table_number) DO UPDATE SET is_active = true
  RETURNING id INTO v_t2;

  INSERT INTO public.restaurant_tables (restaurant_id, table_number, label, section, capacity, min_party_size, status)
  VALUES (v_r2, 'H1', 'Hinoki Counter', 'Omakase Bar', 6, 1, 'available')
  ON CONFLICT (restaurant_id, table_number) DO UPDATE SET is_active = true
  RETURNING id INTO v_t3;

  -- Unguessable QR tokens for sample tables
  INSERT INTO public.qr_codes (restaurant_id, table_id, is_active)
  VALUES
    (v_r1, v_t1, true),
    (v_r1, v_t2, true),
    (v_r2, v_t3, true)
  ON CONFLICT (table_id) DO NOTHING;

  -- Menu categories & items for Osteria Valle
  INSERT INTO public.menu_categories (restaurant_id, name, description, sort_order)
  VALUES (v_r1, 'Handmade Pasta', 'Rolled fresh each morning with heritage flour.', 1)
  ON CONFLICT (restaurant_id, name) DO UPDATE SET is_active = true
  RETURNING id INTO v_c1;

  INSERT INTO public.menu_categories (restaurant_id, name, description, sort_order)
  VALUES (v_r1, 'Wood-Fired Mains', 'Cooked over white oak embers.', 2)
  ON CONFLICT (restaurant_id, name) DO UPDATE SET is_active = true
  RETURNING id INTO v_c2;

  INSERT INTO public.menu_categories (restaurant_id, name, description, sort_order)
  VALUES (v_r2, 'Seasonal Nigiri', 'Served piece by piece with aged red vinegar rice.', 1)
  ON CONFLICT (restaurant_id, name) DO UPDATE SET is_active = true
  RETURNING id INTO v_c3;

  IF NOT EXISTS (SELECT 1 FROM public.menu_items WHERE restaurant_id = v_r1) THEN
    INSERT INTO public.menu_items (restaurant_id, category_id, name, description, price_cents, dietary, is_available, is_featured, sort_order)
    VALUES
      (v_r1, v_c1, 'Tagliatelle al Pomodoro & Burrata', 'San Marzano tomatoes, torn Pugliese burrata, sweet basil.', 2400, 'veg', true, true, 1),
      (v_r1, v_c1, 'Tajarin with Black Truffle', '40-yolk Piedmontese pasta, cultured alpine butter, shaved truffle.', 3400, 'veg', true, true, 2),
      (v_r1, v_c2, 'Wood-Fired Ribeye Tagliata', 'Prime dry-aged beef, rosemary oil, charred heirloom carrots.', 4800, 'non_veg', true, false, 1);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.menu_items WHERE restaurant_id = v_r2) THEN
    INSERT INTO public.menu_items (restaurant_id, category_id, name, description, price_cents, dietary, is_available, is_featured, sort_order)
    VALUES
      (v_r2, v_c3, 'Otoro Nigiri', 'Bluefin tuna belly, freshly grated Shizuoka wasabi.', 1600, 'non_veg', true, true, 1),
      (v_r2, v_c3, 'Hokkaido Scallop', 'Sweet raw hotate, yuzu zest, flaky sea salt.', 1200, 'non_veg', true, false, 2);
  END IF;

  -- Sample customer review
  IF NOT EXISTS (SELECT 1 FROM public.reviews WHERE restaurant_id = v_r1 AND customer_profile_id = v_owner_id) THEN
    INSERT INTO public.reviews (restaurant_id, customer_profile_id, author_name, rating, comment)
    VALUES (
      v_r1,
      v_owner_id,
      'Sample Diner',
      5,
      'Warm hospitality, handmade tagliatelle cooked al dente, and seamless table booking.'
    );
  END IF;
END;
$$;
