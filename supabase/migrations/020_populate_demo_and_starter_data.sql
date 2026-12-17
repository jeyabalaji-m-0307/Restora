-- ============================================================================
-- Migration 020: Controlled Idempotent Seeding (2 DEMO + 3 ADMIN-STYLE STARTER)
-- Preserves all real user profiles, existing customer data, audit history, and showcase integrity.
-- No fabricated audit_logs, no fake auth users, no email delivery fabrication.
-- ============================================================================

-- Allow internal system triggers (e.g., refresh_restaurant_rating) to update derived metrics
-- on showcase restaurants without permitting manual modification or deletion of showcase listings.
CREATE OR REPLACE FUNCTION public.protect_showcase_records()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.source_type = 'showcase'
     AND COALESCE(current_setting('restora.allow_showcase_maintenance', true), 'false') <> 'true' THEN
    IF TG_OP = 'UPDATE'
       AND pg_trigger_depth() > 1
       AND NEW.name IS NOT DISTINCT FROM OLD.name
       AND NEW.slug IS NOT DISTINCT FROM OLD.slug
       AND NEW.source_type IS NOT DISTINCT FROM OLD.source_type
       AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'RESTORA showcase listings are protected and cannot be modified or deleted through standard listing management.';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

DO $$
DECLARE
  v_admin uuid := 'a586f969-8850-4343-bed5-aa9ebeab0c18';
  v_owner uuid := '3ee62504-8333-4423-acea-4957b8dda87a';
  v_staff uuid := '7bd6a782-0bbd-4c76-b9d4-fb815286c448';

  -- Deterministic Hotel IDs (2 Demo + 3 Starter)
  h1 uuid := '10000000-0000-4000-8100-000000000001';
  h2 uuid := '10000000-0000-4000-8100-000000000002';
  h3 uuid := '10000000-0000-4000-8100-000000000003';
  h4 uuid := '10000000-0000-4000-8100-000000000004';
  h5 uuid := '10000000-0000-4000-8100-000000000005';

  -- Deterministic Restaurant IDs
  r1 uuid := '10000000-0000-4000-8200-000000000001';
  r2 uuid := '10000000-0000-4000-8200-000000000002';
  r3 uuid := '10000000-0000-4000-8200-000000000003';
  r4 uuid := '10000000-0000-4000-8200-000000000004';
  r5 uuid := '10000000-0000-4000-8200-000000000005';

  -- Deterministic Branches, Categories, Dishes, Tables, Staff, Customers
  b1 uuid := '10000000-0000-4000-8300-000000000001';
  b2 uuid := '10000000-0000-4000-8300-000000000002';
  b3 uuid := '10000000-0000-4000-8300-000000000003';
  b4 uuid := '10000000-0000-4000-8300-000000000004';
  b5 uuid := '10000000-0000-4000-8300-000000000005';

  c1 uuid := '10000000-0000-4000-8400-000000000001';
  c2 uuid := '10000000-0000-4000-8400-000000000002';
  c3 uuid := '10000000-0000-4000-8400-000000000003';
  c4 uuid := '10000000-0000-4000-8400-000000000004';
  c5 uuid := '10000000-0000-4000-8400-000000000005';

  m1 uuid := '10000000-0000-4000-8500-000000000001';
  m2 uuid := '10000000-0000-4000-8500-000000000002';
  m3 uuid := '10000000-0000-4000-8500-000000000003';
  m4 uuid := '10000000-0000-4000-8500-000000000004';
  m5 uuid := '10000000-0000-4000-8500-000000000005';

  t1 uuid := '10000000-0000-4000-8600-000000000001';
  t2 uuid := '10000000-0000-4000-8600-000000000002';
  t3 uuid := '10000000-0000-4000-8600-000000000003';
  t4 uuid := '10000000-0000-4000-8600-000000000004';
  t5 uuid := '10000000-0000-4000-8600-000000000005';

  s1 uuid := '10000000-0000-4000-8700-000000000001';
  s2 uuid := '10000000-0000-4000-8700-000000000002';
  s3 uuid := '10000000-0000-4000-8700-000000000003';
  s4 uuid := '10000000-0000-4000-8700-000000000004';
  s5 uuid := '10000000-0000-4000-8700-000000000005';

  cu1 uuid := '10000000-0000-4000-8800-000000000001';
  cu2 uuid := '10000000-0000-4000-8800-000000000002';
  cu3 uuid := '10000000-0000-4000-8800-000000000003';
  cu4 uuid := '10000000-0000-4000-8800-000000000004';
  cu5 uuid := '10000000-0000-4000-8800-000000000005';

  bk1 uuid := '10000000-0000-4000-8900-000000000001';
  bk2 uuid := '10000000-0000-4000-8900-000000000002';
  bk3 uuid := '10000000-0000-4000-8900-000000000003';
  bk4 uuid := '10000000-0000-4000-8900-000000000004';
  bk5 uuid := '10000000-0000-4000-8900-000000000005';

  o1 uuid := '10000000-0000-4000-8a00-000000000001';
  o2 uuid := '10000000-0000-4000-8a00-000000000002';
  o3 uuid := '10000000-0000-4000-8a00-000000000003';
  o4 uuid := '10000000-0000-4000-8a00-000000000004';
  o5 uuid := '10000000-0000-4000-8a00-000000000005';

  p1 uuid := '10000000-0000-4000-8b00-000000000001';
  p2 uuid := '10000000-0000-4000-8b00-000000000002';
  p3 uuid := '10000000-0000-4000-8b00-000000000003';
  p4 uuid := '10000000-0000-4000-8b00-000000000004';
  p5 uuid := '10000000-0000-4000-8b00-000000000005';

  sup1 uuid := '10000000-0000-4000-8c00-000000000001';
  sup2 uuid := '10000000-0000-4000-8c00-000000000002';
  sup3 uuid := '10000000-0000-4000-8c00-000000000003';
  sup4 uuid := '10000000-0000-4000-8c00-000000000004';
  sup5 uuid := '10000000-0000-4000-8c00-000000000005';

  inv1 uuid := '10000000-0000-4000-8d00-000000000001';
  inv2 uuid := '10000000-0000-4000-8d00-000000000002';
  inv3 uuid := '10000000-0000-4000-8d00-000000000003';
  inv4 uuid := '10000000-0000-4000-8d00-000000000004';
  inv5 uuid := '10000000-0000-4000-8d00-000000000005';

BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_admin)
     OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_owner)
     OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_staff) THEN
    RAISE EXCEPTION 'Required portal profiles missing before seed run.';
  END IF;

  -- 1. HOTELS (2 Demo + 3 Admin-Style Starter)
  INSERT INTO public.hotels (
    id, owner_id, slug, name, brand_name, property_category, restaurant_type, star_rating,
    description, address, area, city, district, state, country, pin_code, latitude, longitude,
    phone, email, website_url, cover_image_url, gallery_urls, amenities, dining_services,
    special_facilities, cuisine_types, price_range, table_capacity, accepting_reservations,
    status, is_verified, verification_status, publication_status, is_active, is_featured,
    listing_type, source_type, data_source, created_by
  ) VALUES
  (h1, v_owner, 'solstice-courtyard-manor-goa', 'Solstice Courtyard Manor', 'RESTORA Heritage Demo',
   'Heritage Boutique Hotel', 'Coastal Courtyard Dining', 5,
   'Demonstrative coastal courtyard property in Fontainhas Heritage Quarter featuring sunlit laterite stone verandas and evening seafood grills.',
   '14 Rue de Ourem, Fontainhas', 'Fontainhas', 'Panaji', 'North Goa', 'Goa', 'India', '403001',
   15.4959, 73.8303, '+91 00000 10101', 'concierge.solstice@restora.invalid', 'https://restora-8a4b9.web.app/hotels',
   '/src/assets/images/indian_goa_beachside_1796885996346.jpg',
   ARRAY['/src/assets/images/indian_goa_beachside_1796885996346.jpg','/src/assets/images/hotel_azure_palace_exterior_1796976999911.jpg'],
   ARRAY['Courtyard Valet', 'Sea Breeze Terrace', 'Private Cabanas', 'Complimentary Wi-Fi'],
   ARRAY['Dine-In', 'Private Dining', 'QR Table Ordering'],
   ARRAY['Step-Free Access', 'Sommelier Counter'],
   ARRAY['Coastal Goan', 'Tandoor Grill'], '₹₹₹₹', 44, true,
   'approved', true, 'verified', 'published', true, true,
   'hotel', 'showcase', 'demo_seed', v_admin),
  (h2, v_owner, 'chandni-baori-pavilion-udaipur', 'Chandni Baori Pavilion', 'RESTORA Royal Demo',
   'Heritage Palace Hotel', 'Lakefront Royal Courtyard', 5,
   'Demonstrative sandstone pavilion overlooking Lake Pichola Promenade celebrating Mewari stepwell architecture and open-air twilight thalis.',
   '28 Pichola Ghat Road', 'Lake Pichola Promenade', 'Udaipur', 'Udaipur', 'Rajasthan', 'India', '313001',
   24.5764, 73.6815, '+91 00000 10102', 'concierge.chandni@restora.invalid', 'https://restora-8a4b9.web.app/hotels',
   '/src/assets/images/indian_palace_udaipur_1796885993097.jpg',
   ARRAY['/src/assets/images/indian_palace_udaipur_1796885993097.jpg','/src/assets/images/hotel_royal_private_suite_1796976999558.jpg'],
   ARRAY['Lakefront Terrace', 'Heritage Chhatri Seating', 'Chauffeur Arrival', 'Valet Parking'],
   ARRAY['Dine-In', 'Royal Thali Service', 'Chef Table'],
   ARRAY['Live Folk Evening', 'Private Pier Access'],
   ARRAY['Rajasthani Royal', 'Mughlai'], '₹₹₹₹', 52, true,
   'approved', true, 'verified', 'published', true, true,
   'hotel', 'showcase', 'demo_seed', v_admin),
  (h3, v_owner, 'verandah-on-lavelle-bengaluru', 'The Verandah on Lavelle', 'RESTORA Starter Portfolio',
   'Luxury Urban Sanctuary', 'Botanical Glass Conservatory', 5,
   'Admin-style starter hospitality listing crafted in Lavelle Road greenery with glass conservatory dining and specialty South Indian filter coffee.',
   '19 Lavelle Road Cross', 'Lavelle Road', 'Bengaluru', 'Bengaluru Urban', 'Karnataka', 'India', '560001',
   12.9716, 77.5946, '+91 00000 10103', 'starter.lavelle@restora.invalid', 'https://restora-8a4b9.web.app/hotels',
   '/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg',
   ARRAY['/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg','/src/assets/images/hotel_skyline_rooftop_lounge_1796976999407.jpg'],
   ARRAY['Botanical Garden Hall', 'Rooftop Lounge', 'EV Charging Valet', 'Private Boardrooms'],
   ARRAY['Dine-In', 'Botanical Tasting', 'QR Express Order'],
   ARRAY['Wheelchair Elevator', 'Zero-Proof Beverage Program'],
   ARRAY['Progressive South Indian', 'Artisanal Cafe'], '₹₹₹', 64, true,
   'approved', false, 'starter_unreviewed', 'published', true, true,
   'hotel', 'admin', 'admin_starter', v_admin),
  (h4, v_owner, 'deccan-brass-courtyard-hyderabad', 'Deccan Brass Courtyard', 'RESTORA Starter Portfolio',
   'Architectural Boutique Hotel', 'Heritage Brass Dining Salon', 4,
   'Admin-style starter property on Jubilee Hills granite ridge combining warm Travertine marble lobbies with slow-cooked Deccan regional hospitality.',
   '82 Road No 45, Jubilee Hills', 'Jubilee Hills', 'Hyderabad', 'Hyderabad', 'Telangana', 'India', '500033',
   17.4326, 78.4071, '+91 00000 10104', 'starter.deccan@restora.invalid', 'https://restora-8a4b9.web.app/hotels',
   '/src/assets/images/hotel_grand_marble_lobby_1796976997989.jpg',
   ARRAY['/src/assets/images/hotel_grand_marble_lobby_1796976997989.jpg','/src/assets/images/luxury_panoramic_hotel_suite_1797270528683.jpg'],
   ARRAY['Grand Atrium', 'Private Dining Salons', 'Valet Desk', 'Concierge Lounge'],
   ARRAY['Dine-In', 'Family Feast Reservations', 'Group Events'],
   ARRAY['Soundproof Dining Suites', 'Priority Accessibility'],
   ARRAY['Hyderabadi', 'Deccan Grill'], '₹₹₹', 48, true,
   'approved', false, 'starter_unreviewed', 'published', true, false,
   'hotel', 'admin', 'admin_starter', v_admin),
  (h5, v_owner, 'coromandel-stone-house-chennai', 'Coromandel Stone House', 'RESTORA Starter Portfolio',
   'Luxury Heritage Residence', 'Pillared Courtyard Dining Hall', 4,
   'Admin-style starter heritage house in Nungambakkam showcasing carved teak colonnades and traditional Chettinad spice craftsmanship.',
   '11 Khader Nawaz Khan Lane, Nungambakkam', 'Nungambakkam', 'Chennai', 'Chennai', 'Tamil Nadu', 'India', '600034',
   13.0569, 80.2425, '+91 00000 10105', 'starter.coromandel@restora.invalid', 'https://restora-8a4b9.web.app/hotels',
   '/src/assets/images/indian_south_thali_chennai_1796885997427.jpg',
   ARRAY['/src/assets/images/indian_south_thali_chennai_1796885997427.jpg','/src/assets/images/hotel_ocean_glass_dining_1796976999113.jpg'],
   ARRAY['Teak Veranda', 'Filter Kaapi Atelier', 'Covered Valet', 'Calm Family Suites'],
   ARRAY['Dine-In', 'Banana Leaf Sadya', 'Contactless QR'],
   ARRAY['Family Stroller Friendly', 'Private Courtyard'],
   ARRAY['Chettinad', 'Coastal Tamil'], '₹₹₹', 40, true,
   'approved', false, 'starter_unreviewed', 'published', true, false,
   'hotel', 'admin', 'admin_starter', v_admin)
  ON CONFLICT (slug) DO NOTHING;

  -- 2. HOTEL_IMAGES (2 Demo + 3 Starter)
  INSERT INTO public.hotel_images (id, hotel_id, image_category, image_url, caption, sort_order, created_by) VALUES
  ('10000000-0000-4000-8e00-000000000001', h1, 'exterior', '/src/assets/images/hotel_azure_palace_exterior_1796976999911.jpg', 'Solstice Laterite Facade (Demo)', 1, v_admin),
  ('10000000-0000-4000-8e00-000000000002', h2, 'suite', '/src/assets/images/hotel_royal_private_suite_1796976999558.jpg', 'Chandni Royal Pavilion Suite (Demo)', 1, v_admin),
  ('10000000-0000-4000-8e00-000000000003', h3, 'dining_area', '/src/assets/images/hotel_skyline_rooftop_lounge_1796976999407.jpg', 'Lavelle Conservatory Rooftop (Starter)', 1, v_admin),
  ('10000000-0000-4000-8e00-000000000004', h4, 'interior', '/src/assets/images/luxury_panoramic_hotel_suite_1797270528683.jpg', 'Deccan Atrium Lounge (Starter)', 1, v_admin),
  ('10000000-0000-4000-8e00-000000000005', h5, 'dining_area', '/src/assets/images/hotel_ocean_glass_dining_1796976999113.jpg', 'Coromandel Stone Dining Room (Starter)', 1, v_admin)
  ON CONFLICT (id) DO NOTHING;

  -- 3. RESTAURANTS (2 Demo + 3 Starter)
  INSERT INTO public.restaurants (
    id, owner_id, hotel_id, slug, name, description, cuisine, city, neighborhood, district, state,
    pin_code, address, phone, email, price_tier, cover_image_url, gallery_urls,
    status, is_accepting_reservations, default_booking_duration_minutes, special_offer_label,
    timezone, latitude, longitude, brand_name, branch_name, restaurant_category,
    facilities, dining_options, listing_type, source_type, data_source, publication_status,
    is_featured, is_verified, is_active, seating_capacity, created_by
  ) VALUES
  (r1, v_owner, h1, 'solstice-coastal-grill-goa', 'Solstice Coastal Grill',
   'Open-air Goan coastal kitchen serving charcoal-seared seafood, kokum infusions, and Goan spiced small plates.',
   'Coastal Goan & Grill', 'Panaji', 'Fontainhas', 'North Goa', 'Goa', '403001',
   '14 Rue de Ourem, Fontainhas, Panaji, Goa 403001', '+91 00000 10101', 'grill.solstice@restora.invalid',
   3, '/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg',
   ARRAY['/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg'],
   'approved', true, 90, 'Twilight Kokum Spritz Welcome', 'Asia/Kolkata', 15.4959, 73.8303,
   'RESTORA Heritage Demo', 'Fontainhas Main Courtyard', 'Coastal Fine Dining',
   ARRAY['Courtyard Seating', 'Bar Counter', 'QR Table Menu'], ARRAY['Dine-In', 'Chef Tasting', 'Private Event'],
   'restaurant', 'showcase', 'demo_seed', 'published', true, true, true, 44, v_admin),
  (r2, v_owner, h2, 'chandni-courtyard-table-udaipur', 'Chandni Courtyard Table',
   'Lake-facing sandstone courtyard serving slow-simmered Mewari curries, saffron ker sangri, and smoky tandoor breads.',
   'Rajasthani Royal & North Indian', 'Udaipur', 'Lake Pichola Promenade', 'Udaipur', 'Rajasthan', '313001',
   '28 Pichola Ghat Road, Udaipur, Rajasthan 313001', '+91 00000 10102', 'table.chandni@restora.invalid',
   4, '/src/assets/images/indian_rooftop_jaipur_1796885994253.jpg',
   ARRAY['/src/assets/images/indian_rooftop_jaipur_1796885994253.jpg'],
   'approved', true, 90, 'Royal Mewari Tasting Flight', 'Asia/Kolkata', 24.5764, 73.6815,
   'RESTORA Royal Demo', 'Pichola Terrace Deck', 'Heritage Courtyard',
   ARRAY['Lakeside Canopy', 'Chhatri Booths', 'Valet'], ARRAY['Dine-In', 'Thali Experience', 'Private Dining'],
   'restaurant', 'showcase', 'demo_seed', 'published', true, true, true, 52, v_admin),
  (r3, v_owner, h3, 'verandah-botanical-conservatory-bengaluru', 'Verandah Botanical Conservatory',
   'Glasshouse botanical restaurant paired with craft Malnad coffee roasts and seasonal Karnataka tasting plates.',
   'Progressive South Indian', 'Bengaluru', 'Lavelle Road', 'Bengaluru Urban', 'Karnataka', '560001',
   '19 Lavelle Road Cross, Bengaluru, Karnataka 560001', '+91 00000 10103', 'kitchen.lavelle@restora.invalid',
   3, '/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg',
   ARRAY['/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg'],
   'approved', true, 90, 'Artisan Coffee Tasting Pairing', 'Asia/Kolkata', 12.9716, 77.5946,
   'RESTORA Starter Portfolio', 'Glasshouse Hall', 'Fine Dining',
   ARRAY['Glasshouse Hall', 'Botanical Garden', 'Step-Free Access'], ARRAY['Dine-In', 'Breakfast & Brunch', 'QR Ordering'],
   'restaurant', 'admin', 'admin_starter', 'published', true, false, true, 64, v_admin),
  (r4, v_owner, h4, 'nizami-stone-kitchen-hyderabad', 'Nizami Stone Kitchen',
   'Slow-braised Deccan kitchens celebrating saffron dum handi, roasted gongura delicacies, and double ka meetha.',
   'Hyderabadi & Deccan', 'Hyderabad', 'Jubilee Hills', 'Hyderabad', 'Telangana', '500033',
   '82 Road No 45, Jubilee Hills, Hyderabad 500033', '+91 00000 10104', 'kitchen.nizami@restora.invalid',
   3, '/src/assets/images/indian_mughlai_delhi_1796885998105.jpg',
   ARRAY['/src/assets/images/indian_mughlai_delhi_1796885998105.jpg'],
   'approved', true, 90, 'Deccan Handi Feast Showcase', 'Asia/Kolkata', 17.4326, 78.4071,
   'RESTORA Starter Portfolio', 'Jubilee Hills Salon', 'Heritage Fine Dining',
   ARRAY['Private Salons', 'AC Dining Hall', 'EV Valet'], ARRAY['Dine-In', 'Group Dining', 'Pre-Order Menu'],
   'restaurant', 'admin', 'admin_starter', 'published', false, false, true, 48, v_admin),
  (r5, v_owner, h5, 'coromandel-spice-salon-chennai', 'Coromandel Spice Salon',
   'Traditional Chettinad pepper roasts, fluffy appams, stews, and hammered-brass sadya service in Nungambakkam.',
   'Chettinad & South Indian', 'Chennai', 'Nungambakkam', 'Chennai', 'Tamil Nadu', '600034',
   '11 Khader Nawaz Khan Lane, Nungambakkam, Chennai 600034', '+91 00000 10105', 'salon.coromandel@restora.invalid',
   2, '/src/assets/images/hero_restora_dining_1796883397396.jpg',
   ARRAY['/src/assets/images/hero_restora_dining_1796883397396.jpg'],
   'approved', true, 75, 'Weekend Heritage Tiffin Flights', 'Asia/Kolkata', 13.0569, 80.2425,
   'RESTORA Starter Portfolio', 'Nungambakkam Courtyard', 'Traditional Regional',
   ARRAY['Teak Colonnade', 'Family Booths', 'QR Digital Menu'], ARRAY['Dine-In', 'Sadya Pre-Order', 'Takeaway'],
   'restaurant', 'admin', 'admin_starter', 'published', false, false, true, 40, v_admin)
  ON CONFLICT (slug) DO NOTHING;

  -- 4. RESTAURANT_BRANCHES
  INSERT INTO public.restaurant_branches (id, restaurant_id, hotel_id, name, branch_code, address, city, district, state, pin_code, latitude, longitude, phone, is_primary, is_active) VALUES
  (b1, r1, h1, 'Solstice Fontainhas Deck (Demo)', 'GOA-MAIN', '14 Rue de Ourem, Fontainhas', 'Panaji', 'North Goa', 'Goa', '403001', 15.4959, 73.8303, '+91 00000 10101', true, true),
  (b2, r2, h2, 'Chandni Pichola Courtyard (Demo)', 'UDR-MAIN', '28 Pichola Ghat Road', 'Udaipur', 'Udaipur', 'Rajasthan', '313001', 24.5764, 73.6815, '+91 00000 10102', true, true),
  (b3, r3, h3, 'Lavelle Glasshouse Wing (Starter)', 'BLR-MAIN', '19 Lavelle Road Cross', 'Bengaluru', 'Bengaluru Urban', 'Karnataka', '560001', 12.9716, 77.5946, '+91 00000 10103', true, true),
  (b4, r4, h4, 'Jubilee Hills Ridge Salon (Starter)', 'HYD-MAIN', '82 Road No 45, Jubilee Hills', 'Hyderabad', 'Hyderabad', 'Telangana', '500033', 17.4326, 78.4071, '+91 00000 10104', true, true),
  (b5, r5, h5, 'Nungambakkam Stone Veranda (Starter)', 'MAA-MAIN', '11 Khader Nawaz Khan Lane', 'Chennai', 'Chennai', 'Tamil Nadu', '600034', 13.0569, 80.2425, '+91 00000 10105', true, true)
  ON CONFLICT (restaurant_id, branch_code) DO NOTHING;

  -- 5. RESTAURANT_OPERATING_HOURS (1 schedule per restaurant across days 0..4)
  INSERT INTO public.restaurant_operating_hours (id, restaurant_id, day_of_week, open_time, close_time, is_closed) VALUES
  ('10000000-0000-4000-8f00-000000000001', r1, 0, '11:30:00', '23:30:00', false),
  ('10000000-0000-4000-8f00-000000000002', r2, 1, '12:00:00', '23:30:00', false),
  ('10000000-0000-4000-8f00-000000000003', r3, 2, '08:30:00', '23:00:00', false),
  ('10000000-0000-4000-8f00-000000000004', r4, 3, '12:00:00', '23:30:00', false),
  ('10000000-0000-4000-8f00-000000000005', r5, 4, '11:00:00', '22:45:00', false)
  ON CONFLICT (restaurant_id, day_of_week) DO NOTHING;

  -- 6. RESTAURANT_HOLIDAYS (Non-blocking far-future dates)
  INSERT INTO public.restaurant_holidays (id, restaurant_id, branch_id, holiday_date, reason, is_closed) VALUES
  ('10000000-0000-4000-9000-000000000001', r1, b1, DATE '2027-12-26', 'Demo Annual Heritage Maintenance Day', true),
  ('10000000-0000-4000-9000-000000000002', r2, b2, DATE '2027-12-27', 'Demo Royal Courtyard Acoustic Refit', true),
  ('10000000-0000-4000-9000-000000000003', r3, b3, DATE '2027-12-28', 'Starter Conservatory Glass Polishing', true),
  ('10000000-0000-4000-9000-000000000004', r4, b4, DATE '2027-12-29', 'Starter Private Culinary Showcase Prep', true),
  ('10000000-0000-4000-9000-000000000005', r5, b5, DATE '2027-12-30', 'Starter Annual Brassware Restoration', true)
  ON CONFLICT (restaurant_id, branch_id, holiday_date) DO NOTHING;

  -- 7. MENU_CATEGORIES
  INSERT INTO public.menu_categories (id, restaurant_id, name, description, sort_order, is_active) VALUES
  (c1, r1, 'Coastal Grill Signatures', 'Wood-fired coastal delicacies & botanical plates', 1, true),
  (c2, r2, 'Mewari Royal Entrees', 'Slow-cooked palace heirloom recipes', 1, true),
  (c3, r3, 'Glasshouse Seasonal Plates', 'Chef tasting courses harvested from local farms', 1, true),
  (c4, r4, 'Deccan Handi & Dum', 'Clay-sealed saffron dum and slow-roasted classics', 1, true),
  (c5, r5, 'Chettinad Banana-Leaf Classics', 'Hand-pounded Karaikudi masalas and crisp appams', 1, true)
  ON CONFLICT (restaurant_id, name) DO NOTHING;

  -- 8. MENU_ITEMS
  INSERT INTO public.menu_items (id, restaurant_id, category_id, name, description, price_cents, currency, image_url, dietary, allergens, is_available, is_featured, sort_order, preparation_time_mins) VALUES
  (m1, r1, c1, 'Woodfired Konkan Cauliflower & Kokum Glaze', 'Charred cauliflower florets basted with coastal kokum butter and crispy curry leaves.', 52500, 'INR', '/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg', 'veg'::public.dietary_type, ARRAY[]::text[], true, true, 1, 18),
  (m2, r2, c2, 'Saffron Paneer & Dal Chandni Handi', 'Silken malai paneer and 18-hour slow black lentils finished with Kashmiri saffron.', 58500, 'INR', '/src/assets/images/indian_rooftop_jaipur_1796885994253.jpg', 'veg'::public.dietary_type, ARRAY['Dairy'], true, true, 1, 22),
  (m3, r3, c3, 'Coorg Black Pepper & Wild Mushroom Hopper', 'Crisp fermented rice hopper layered with Coorg pepper roasted woodland mushrooms.', 49500, 'INR', '/src/assets/images/gourmet_fine_dining_plating_1797270532241.jpg', 'vegan'::public.dietary_type, ARRAY[]::text[], true, true, 1, 15),
  (m4, r4, c4, 'Nizami Subz Zafraan Dum Biryani', 'Aged basmati layered with spiced heirloom vegetables, saffron milk, and mint chutney.', 64000, 'INR', '/src/assets/images/indian_mughlai_delhi_1796885998105.jpg', 'veg'::public.dietary_type, ARRAY['Dairy', 'Nuts'], true, true, 1, 24),
  (m5, r5, c5, 'Chettinad Milagu Karaikudi Roast & Appam', 'Stone-ground black pepper spiced roast served alongside lacy coconut-milk appams.', 46000, 'INR', '/src/assets/images/indian_south_thali_chennai_1796885997427.jpg', 'non_veg'::public.dietary_type, ARRAY[]::text[], true, true, 1, 20)
  ON CONFLICT (id) DO NOTHING;

  -- 9. RESTAURANT_TABLES
  INSERT INTO public.restaurant_tables (id, restaurant_id, branch_id, table_number, label, section, table_category, shape, capacity, min_party_size, status, is_active, x_pos, y_pos, seat_codes, seating_notes, assigned_waiter_name) VALUES
  (t1, r1, b1, 'G-01', 'Veranda Two-Top (Demo)', 'Courtyard', 'two_seater', 'round', 2, 1, 'available'::public.table_status, true, 120, 140, ARRAY['G01-A','G01-B'], 'Sunlit coastal veranda table for 2', 'Aarav K.'),
  (t2, r2, b2, 'U-02', 'Lakeview Canopy (Demo)', 'Rooftop', 'window_side', 'round', 4, 1, 'available'::public.table_status, true, 260, 160, ARRAY['U02-A','U02-B','U02-C','U02-D'], 'Overlooking Pichola promenade', 'Aarav K.'),
  (t3, r3, b3, 'B-01', 'Botanical Four-Seater (Starter)', 'Garden', 'four_seater', 'square', 4, 2, 'available'::public.table_status, true, 180, 220, ARRAY['B01-A','B01-B','B01-C','B01-D'], 'Under the glasshouse conservatory ferns', 'Meera R.'),
  (t4, r4, b4, 'H-04', 'Jubilee Family Table (Starter)', 'AC Hall', 'family', 'rectangular', 6, 3, 'available'::public.table_status, true, 320, 260, ARRAY['H04-A','H04-B','H04-C','H04-D','H04-E','H04-F'], 'Acoustically calm velvet family table', 'Meera R.'),
  (t5, r5, b5, 'C-08', 'Private Brass Salon (Starter)', 'AC Hall', 'private_dining', 'booth', 8, 4, 'available'::public.table_status, true, 420, 190, ARRAY['C08-A','C08-B','C08-C','C08-D','C08-E','C08-F','C08-G','C08-H'], 'Private teakwood celebration alcove', 'Rohan D.')
  ON CONFLICT (restaurant_id, table_number) DO NOTHING;

  -- 10. VIRTUAL_DINING_LAYOUTS
  INSERT INTO public.virtual_dining_layouts (restaurant_id, lighting_preset, furniture, environment_images, digital_twin_status) VALUES
  (r1, 'Coastal Sunset Glow', '[{"tableNumber":"G-01","section":"Courtyard","capacity":2,"shape":"round","x":120,"y":140}]'::jsonb, '{"hero":"/src/assets/images/indian_goa_beachside_1796885996346.jpg"}'::jsonb, 'ready'),
  (r2, 'Royal Candlelight Dusk', '[{"tableNumber":"U-02","section":"Rooftop","capacity":4,"shape":"round","x":260,"y":160}]'::jsonb, '{"hero":"/src/assets/images/indian_palace_udaipur_1796885993097.jpg"}'::jsonb, 'ready'),
  (r3, 'Botanical Morning Daylight', '[{"tableNumber":"B-01","section":"Garden","capacity":4,"shape":"square","x":180,"y":220}]'::jsonb, '{"hero":"/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg"}'::jsonb, 'ready'),
  (r4, 'Amber Chandelier Atrium', '[{"tableNumber":"H-04","section":"AC Hall","capacity":6,"shape":"rectangular","x":320,"y":260}]'::jsonb, '{"hero":"/src/assets/images/hotel_grand_marble_lobby_1796976997989.jpg"}'::jsonb, 'ready'),
  (r5, 'Heritage Teak Warmth', '[{"tableNumber":"C-08","section":"AC Hall","capacity":8,"shape":"booth","x":420,"y":190}]'::jsonb, '{"hero":"/src/assets/images/luxury_velvet_booths_chairs_1797270532083.jpg"}'::jsonb, 'ready')
  ON CONFLICT (restaurant_id) DO NOTHING;

  -- 11. RESTAURANT_STAFF (Linked cleanly to Staff account across all 5 restaurants)
  INSERT INTO public.restaurant_staff (id, restaurant_id, user_id, staff_role, is_active, display_name, email, phone, display_role, shift, assigned_zone) VALUES
  (s1, r1, v_staff, 'waiter'::public.staff_role_type, true, 'RESTORA Floor Captain', 'jeyabalaji1148@gmail.com', '+91 00000 20101', 'Senior Floor Captain', '12:00 - 21:00', 'Fontainhas Courtyard'),
  (s2, r2, v_staff, 'host'::public.staff_role_type, true, 'RESTORA Floor Captain', 'jeyabalaji1148@gmail.com', '+91 00000 20101', 'Rooftop Concierge Host', '16:00 - 23:30', 'Pichola Terrace'),
  (s3, r3, v_staff, 'manager'::public.staff_role_type, true, 'RESTORA Floor Captain', 'jeyabalaji1148@gmail.com', '+91 00000 20101', 'Conservatory Shift Lead', '11:30 - 21:00', 'Botanical Garden'),
  (s4, r4, v_staff, 'waiter'::public.staff_role_type, true, 'RESTORA Floor Captain', 'jeyabalaji1148@gmail.com', '+91 00000 20101', 'Family Hall Captain', '12:00 - 22:30', 'Jubilee AC Hall'),
  (s5, r5, v_staff, 'kitchen'::public.staff_role_type, true, 'RESTORA Floor Captain', 'jeyabalaji1148@gmail.com', '+91 00000 20101', 'KOT Pass Coordinator', '12:00 - 22:30', 'Chettinad Pass')
  ON CONFLICT (restaurant_id, user_id) DO NOTHING;

  -- 12. RESTAURANT_MEMBERSHIPS
  INSERT INTO public.restaurant_memberships (id, user_id, restaurant_id, membership_role, account_status) VALUES
  ('10000000-0000-4000-9100-000000000001', v_staff, r1, 'staff', 'active'),
  ('10000000-0000-4000-9100-000000000002', v_staff, r2, 'staff', 'active'),
  ('10000000-0000-4000-9100-000000000003', v_staff, r3, 'staff', 'active'),
  ('10000000-0000-4000-9100-000000000004', v_staff, r4, 'staff', 'active'),
  ('10000000-0000-4000-9100-000000000005', v_staff, r5, 'staff', 'active')
  ON CONFLICT (user_id, restaurant_id) DO NOTHING;

  -- 13. QR_CODES (1 non-guessable active token per seeded table)
  INSERT INTO public.qr_codes (id, restaurant_id, branch_id, table_id, assigned_staff_id, token, is_active) VALUES
  ('10000000-0000-4000-9200-000000000001', r1, b1, t1, s1, 'rst-qr-dm-goa-9a41f01c', true),
  ('10000000-0000-4000-9200-000000000002', r2, b2, t2, s2, 'rst-qr-dm-udr-7b12c08e', true),
  ('10000000-0000-4000-9200-000000000003', r3, b3, t3, s3, 'rst-qr-st-blr-4d83e19a', true),
  ('10000000-0000-4000-9200-000000000004', r4, b4, t4, s4, 'rst-qr-st-hyd-2f54a37b', true),
  ('10000000-0000-4000-9200-000000000005', r5, b5, t5, s5, 'rst-qr-st-maa-6e90b54d', true)
  ON CONFLICT (table_id) DO NOTHING;

  -- 14. TABLE_ASSIGNMENTS
  INSERT INTO public.table_assignments (id, restaurant_id, table_id, staff_id, is_active) VALUES
  ('10000000-0000-4000-9300-000000000001', r1, t1, s1, true),
  ('10000000-0000-4000-9300-000000000002', r2, t2, s2, true),
  ('10000000-0000-4000-9300-000000000003', r3, t3, s3, true),
  ('10000000-0000-4000-9300-000000000004', r4, t4, s4, true),
  ('10000000-0000-4000-9300-000000000005', r5, t5, s5, true)
  ON CONFLICT (id) DO NOTHING;

  -- 15. STAFF_TASKS
  INSERT INTO public.staff_tasks (id, restaurant_id, staff_id, staff_name, title, area, priority, due_time, status) VALUES
  ('10000000-0000-4000-9400-000000000001', r1, v_staff, 'RESTORA Floor Captain', '[DEMO] Prepare coastal veranda candle settings on G-01', 'Courtyard', 'Normal', '18:30', 'in_progress'),
  ('10000000-0000-4000-9400-000000000002', r2, v_staff, 'RESTORA Floor Captain', '[DEMO] Verify Pichola promenade lantern lighting at dusk', 'Rooftop', 'High', '19:00', 'pending'),
  ('10000000-0000-4000-9400-000000000003', r3, v_staff, 'RESTORA Floor Captain', '[STARTER] Calibrate Botanical Hall QR menu placards', 'Garden', 'Normal', '18:00', 'completed'),
  ('10000000-0000-4000-9400-000000000004', r4, v_staff, 'RESTORA Floor Captain', '[STARTER] Stage family seating settings at H-04 for evening service', 'AC Hall', 'High', '19:30', 'pending'),
  ('10000000-0000-4000-9400-000000000005', r5, v_staff, 'RESTORA Floor Captain', '[STARTER] Check Chettinad spice pass mise-en-place', 'Kitchen Pass', 'Urgent', '17:45', 'in_progress')
  ON CONFLICT (id) DO NOTHING;

  -- 16. CUSTOMERS (Synthetic CRM showcase entries only — .invalid placeholder emails, no private user fabrication)
  INSERT INTO public.customers (id, restaurant_id, profile_id, full_name, email, phone, notes, total_visits) VALUES
  (cu1, r1, NULL, 'Showcase Diner Record · Goa (Demo)', 'guest.demo.goa@restora.invalid', '+91 00000 30101', '[DEMO] Coastal terrace showcase CRM record', 2),
  (cu2, r2, NULL, 'Showcase Diner Record · Udaipur (Demo)', 'guest.demo.udaipur@restora.invalid', '+91 00000 30102', '[DEMO] Lake Pichola showcase CRM record', 1),
  (cu3, r3, NULL, 'Starter Guest Profile · Bengaluru', 'guest.starter.blr@restora.invalid', '+91 00000 30103', '[ADMIN-STYLE STARTER] Garden brunch CRM entry', 1),
  (cu4, r4, NULL, 'Starter Guest Profile · Hyderabad', 'guest.starter.hyd@restora.invalid', '+91 00000 30104', '[ADMIN-STYLE STARTER] Family dinner CRM entry', 3),
  (cu5, r5, NULL, 'Starter Guest Profile · Chennai', 'guest.starter.maa@restora.invalid', '+91 00000 30105', '[ADMIN-STYLE STARTER] Traditional sadya CRM entry', 2)
  ON CONFLICT (restaurant_id, email) DO NOTHING;

  -- 17. RESERVATIONS (Non-overlapping future slots; trigger auto-creates 5 BOOKING_EVENTS)
  INSERT INTO public.reservations (
    id, booking_code, restaurant_id, table_id, customer_profile_id, customer_record_id,
    guest_name, guest_email, guest_phone, party_size, reservation_date, start_time,
    duration_minutes, booking_slot, status, special_requests, seating_preference, occasion, arrival_status
  ) VALUES
  (bk1, 'RST-DM101', r1, t1, NULL, cu1, 'Showcase Diner Record · Goa (Demo)', 'guest.demo.goa@restora.invalid', '+91 00000 30101', 2,
   (CURRENT_DATE + 7), TIME '19:00', 90,
   tstzrange(((CURRENT_DATE + 7 + TIME '19:00') AT TIME ZONE 'Asia/Kolkata'), ((CURRENT_DATE + 7 + TIME '20:30') AT TIME ZONE 'Asia/Kolkata'), '[)'),
   'confirmed'::public.reservation_status, '[DEMO] Veranda candlelit two-seater request', 'Courtyard', 'Evening Dining', 'expected'),
  (bk2, 'RST-DM102', r2, t2, NULL, cu2, 'Showcase Diner Record · Udaipur (Demo)', 'guest.demo.udaipur@restora.invalid', '+91 00000 30102', 4,
   (CURRENT_DATE + 8), TIME '20:00', 90,
   tstzrange(((CURRENT_DATE + 8 + TIME '20:00') AT TIME ZONE 'Asia/Kolkata'), ((CURRENT_DATE + 8 + TIME '21:30') AT TIME ZONE 'Asia/Kolkata'), '[)'),
   'pending'::public.reservation_status, '[DEMO] Lakeview sunset table seating', 'Rooftop', 'Showcase Dinner', 'expected'),
  (bk3, 'RST-ST201', r3, t3, NULL, cu3, 'Starter Guest Profile · Bengaluru', 'guest.starter.blr@restora.invalid', '+91 00000 30103', 3,
   (CURRENT_DATE + 9), TIME '13:00', 90,
   tstzrange(((CURRENT_DATE + 9 + TIME '13:00') AT TIME ZONE 'Asia/Kolkata'), ((CURRENT_DATE + 9 + TIME '14:30') AT TIME ZONE 'Asia/Kolkata'), '[)'),
   'confirmed'::public.reservation_status, '[STARTER] Quiet botanical corner near conservatory', 'Garden', 'Business Lunch', 'checked_in'),
  (bk4, 'RST-ST202', r4, t4, NULL, cu4, 'Starter Guest Profile · Hyderabad', 'guest.starter.hyd@restora.invalid', '+91 00000 30104', 5,
   (CURRENT_DATE + 10), TIME '20:30', 90,
   tstzrange(((CURRENT_DATE + 10 + TIME '20:30') AT TIME ZONE 'Asia/Kolkata'), ((CURRENT_DATE + 10 + TIME '22:00') AT TIME ZONE 'Asia/Kolkata'), '[)'),
   'confirmed'::public.reservation_status, '[STARTER] Family brass handi dinner showcase', 'AC Hall', 'Family Gathering', 'expected'),
  (bk5, 'RST-ST203', r5, t5, NULL, cu5, 'Starter Guest Profile · Chennai', 'guest.starter.maa@restora.invalid', '+91 00000 30105', 6,
   (CURRENT_DATE + 11), TIME '19:30', 90,
   tstzrange(((CURRENT_DATE + 11 + TIME '19:30') AT TIME ZONE 'Asia/Kolkata'), ((CURRENT_DATE + 11 + TIME '21:00') AT TIME ZONE 'Asia/Kolkata'), '[)'),
   'pending'::public.reservation_status, '[STARTER] Private alcove spice feast setup', 'AC Hall', 'Private Celebration', 'expected')
  ON CONFLICT (booking_code) DO NOTHING;

  -- 18. ORDERS (Spanning Kitchen KOT Lifecycle)
  INSERT INTO public.orders (
    id, order_number, restaurant_id, branch_id, table_id, reservation_id,
    assigned_staff_id, accepted_by_staff_id, customer_profile_id, guest_name,
    status, payment_status, subtotal_cents, cgst_cents, sgst_cents, igst_cents,
    tax_cents, service_charge_cents, discount_cents, total_cents,
    kot_number, kot_status, kot_generated_at, notes
  ) VALUES
  (o1, 'ORD-DM-1001', r1, b1, t1, bk1, s1, s1, NULL, 'Showcase Diner Record · Goa (Demo)',
   'preparing'::public.order_status, 'unpaid'::public.payment_status, 52500, 1313, 1312, 0, 2625, 0, 0, 55125,
   'KOT-DM01', 'preparing', timezone('utc', now()), '[DEMO] Kitchen preparing woodfired starter'),
  (o2, 'ORD-DM-1002', r2, b2, t2, bk2, s2, s2, NULL, 'Showcase Diner Record · Udaipur (Demo)',
   'kot_sent'::public.order_status, 'unpaid'::public.payment_status, 58500, 1463, 1462, 0, 2925, 0, 0, 61425,
   'KOT-DM02', 'generated', timezone('utc', now()), '[DEMO] KOT transmitted to royal handi pass'),
  (o3, 'ORD-ST-2001', r3, b3, t3, bk3, s3, s3, NULL, 'Starter Guest Profile · Bengaluru',
   'ready'::public.order_status, 'unpaid'::public.payment_status, 49500, 1238, 1237, 0, 2475, 0, 0, 51975,
   'KOT-ST01', 'ready_to_serve', timezone('utc', now()), '[STARTER] Plated at pass and ready to serve'),
  (o4, 'ORD-ST-2002', r4, b4, t4, bk4, s4, s4, NULL, 'Starter Guest Profile · Hyderabad',
   'served'::public.order_status, 'paid'::public.payment_status, 64000, 1600, 1600, 0, 3200, 0, 0, 67200,
   'KOT-ST02', 'completed', timezone('utc', now()), '[STARTER] Completed table service (simulated settlement)'),
  (o5, 'ORD-ST-2003', r5, b5, t5, bk5, s5, s5, NULL, 'Starter Guest Profile · Chennai',
   'accepted'::public.order_status, 'unpaid'::public.payment_status, 46000, 1150, 1150, 0, 2300, 0, 0, 48300,
   NULL, 'not_generated', NULL, '[STARTER] Accepted by staff coordinator')
  ON CONFLICT (order_number) DO NOTHING;

  -- 19. ORDER_ITEMS
  INSERT INTO public.order_items (id, order_id, menu_item_id, item_name, unit_price_cents, quantity, line_total_cents, notes, prep_status) VALUES
  ('10000000-0000-4000-9500-000000000001', o1, m1, 'Woodfired Konkan Cauliflower & Kokum Glaze', 52500, 1, 52500, 'Light spice', 'preparing'),
  ('10000000-0000-4000-9500-000000000002', o2, m2, 'Saffron Paneer & Dal Chandni Handi', 58500, 1, 58500, 'Extra saffron garnish', 'queued'),
  ('10000000-0000-4000-9500-000000000003', o3, m3, 'Coorg Black Pepper & Wild Mushroom Hopper', 49500, 1, 49500, NULL, 'ready'),
  ('10000000-0000-4000-9500-000000000004', o4, m4, 'Nizami Subz Zafraan Dum Biryani', 64000, 1, 64000, 'Serve with mirchi ka salan', 'ready'),
  ('10000000-0000-4000-9500-000000000005', o5, m5, 'Chettinad Milagu Karaikudi Roast & Appam', 46000, 1, 46000, 'Crisp hopper edge', 'queued')
  ON CONFLICT (id) DO NOTHING;

  -- 20. SERVICE_REQUESTS
  INSERT INTO public.service_requests (id, restaurant_id, table_id, assigned_staff_id, request_type, status, notes, requested_by) VALUES
  ('10000000-0000-4000-9600-000000000001', r1, t1, s1, 'request_water'::public.service_request_type, 'open'::public.service_request_status, '[DEMO] Chilled sparkling water carafe requested for Table G-01', NULL),
  ('10000000-0000-4000-9600-000000000002', r2, t2, s2, 'call_waiter'::public.service_request_type, 'acknowledged'::public.service_request_status, '[DEMO] Sommelier botanical pairing question at U-02', NULL),
  ('10000000-0000-4000-9600-000000000003', r3, t3, s3, 'request_assistance'::public.service_request_type, 'open'::public.service_request_status, '[STARTER] Extra highchair placement near Table B-01', NULL),
  ('10000000-0000-4000-9600-000000000004', r4, t4, s4, 'request_bill'::public.service_request_type, 'resolved'::public.service_request_status, '[STARTER] Split brass bill summary presented at H-04', NULL),
  ('10000000-0000-4000-9600-000000000005', r5, t5, s5, 'request_water'::public.service_request_type, 'acknowledged'::public.service_request_status, '[STARTER] Warm brass tumbler service for Private Salon C-08', NULL)
  ON CONFLICT (id) DO NOTHING;

  -- 21. BILLING_INVOICES
  INSERT INTO public.billing_invoices (id, restaurant_id, order_id, bill_number, restaurant_name, table_number, section, items, tax_rate, service_charge_rate, discount_inr, split_mode, participants, payment_status, is_cancelled) VALUES
  ('10000000-0000-4000-9700-000000000001', r1, o1, 'INV-DM-2026-01', 'Solstice Coastal Grill', 'G-01', 'Courtyard', '[{"name":"Woodfired Konkan Cauliflower & Kokum Glaze","qty":1,"priceInr":525}]'::jsonb, 0.05, 0, 0, 'full', '[{"id":"p1","name":"Showcase Guest","amountInr":551.25,"paid":false}]'::jsonb, 'pending', false),
  ('10000000-0000-4000-9700-000000000002', r2, o2, 'INV-DM-2026-02', 'Chandni Courtyard Table', 'U-02', 'Rooftop', '[{"name":"Saffron Paneer & Dal Chandni Handi","qty":1,"priceInr":585}]'::jsonb, 0.05, 0, 0, 'full', '[{"id":"p1","name":"Showcase Guest","amountInr":614.25,"paid":false}]'::jsonb, 'pending', false),
  ('10000000-0000-4000-9700-000000000003', r3, o3, 'INV-ST-2026-03', 'Verandah Botanical Conservatory', 'B-01', 'Garden', '[{"name":"Coorg Black Pepper & Wild Mushroom Hopper","qty":1,"priceInr":495}]'::jsonb, 0.05, 0, 0, 'equal', '[{"id":"p1","name":"Starter Guest 1","amountInr":259.88,"paid":false},{"id":"p2","name":"Starter Guest 2","amountInr":259.87,"paid":false}]'::jsonb, 'pending', false),
  ('10000000-0000-4000-9700-000000000004', r4, o4, 'INV-ST-2026-04', 'Nizami Stone Kitchen', 'H-04', 'AC Hall', '[{"name":"Nizami Subz Zafraan Dum Biryani","qty":1,"priceInr":640}]'::jsonb, 0.05, 0, 0, 'full', '[{"id":"p1","name":"Starter Guest","amountInr":672,"paid":true}]'::jsonb, 'paid', false),
  ('10000000-0000-4000-9700-000000000005', r5, o5, 'INV-ST-2026-05', 'Coromandel Spice Salon', 'C-08', 'AC Hall', '[{"name":"Chettinad Milagu Karaikudi Roast & Appam","qty":1,"priceInr":460}]'::jsonb, 0.05, 0, 0, 'full', '[{"id":"p1","name":"Starter Guest","amountInr":483,"paid":false}]'::jsonb, 'pending', false)
  ON CONFLICT (id) DO NOTHING;

  -- 22. PAYMENTS (Explicitly labelled simulated showcase test ledger entries — zero live gateway claims)
  INSERT INTO public.payments (
    id, transaction_ref, idempotency_key, order_id, reservation_id, restaurant_id, customer_profile_id,
    gateway, gateway_signature_verified, method, status, currency,
    subtotal_cents, cgst_cents, sgst_cents, igst_cents, service_charge_cents, discount_cents, total_cents,
    invoice_number, receipt_metadata
  ) VALUES
  (p1, 'SIM-DEMO-1001', 'seed-sim-pay-1', o1, bk1, r1, NULL, 'simulated_showcase', false, 'pay_at_counter', 'pending', 'INR', 52500, 1313, 1312, 0, 0, 0, 55125, 'INV-DM-2026-01', '{"is_simulated":true,"seed_origin":"demo","note":"Simulated showcase settlement entry — no real funds charged"}'::jsonb),
  (p2, 'SIM-DEMO-1002', 'seed-sim-pay-2', o2, bk2, r2, NULL, 'simulated_showcase', false, 'cash_at_venue', 'pending', 'INR', 58500, 1463, 1462, 0, 0, 0, 61425, 'INV-DM-2026-02', '{"is_simulated":true,"seed_origin":"demo","note":"Simulated showcase settlement entry — no real funds charged"}'::jsonb),
  (p3, 'SIM-STRT-2001', 'seed-sim-pay-3', o3, bk3, r3, NULL, 'simulated_showcase', false, 'upi', 'created', 'INR', 49500, 1238, 1237, 0, 0, 0, 51975, 'INV-ST-2026-03', '{"is_simulated":true,"seed_origin":"admin_starter","note":"Simulated admin-style starter entry — no real UPI processed"}'::jsonb),
  (p4, 'SIM-STRT-2002', 'seed-sim-pay-4', o4, bk4, r4, NULL, 'simulated_showcase', false, 'card', 'paid', 'INR', 64000, 1600, 1600, 0, 0, 0, 67200, 'INV-ST-2026-04', '{"is_simulated":true,"seed_origin":"admin_starter","note":"Simulated paid showcase record — no real card transaction"}'::jsonb),
  (p5, 'SIM-STRT-2003', 'seed-sim-pay-5', o5, bk5, r5, NULL, 'simulated_showcase', false, 'cash_at_venue', 'pending', 'INR', 46000, 1150, 1150, 0, 0, 0, 48300, 'INV-ST-2026-05', '{"is_simulated":true,"seed_origin":"admin_starter","note":"Simulated admin-style starter entry — no real funds charged"}'::jsonb)
  ON CONFLICT (transaction_ref) DO NOTHING;

  -- 23. REFUNDS (Explicitly labelled simulated test workflow records)
  INSERT INTO public.refunds (id, payment_id, restaurant_id, customer_profile_id, amount_cents, reason, status, processed_by) VALUES
  ('10000000-0000-4000-9800-000000000001', p1, r1, NULL, 5000, '[SIMULATED DEMO] Sample beverage adjustment test workflow', 'requested', NULL),
  ('10000000-0000-4000-9800-000000000002', p2, r2, NULL, 6000, '[SIMULATED DEMO] Sample table deposit partial waiver test', 'rejected', v_admin),
  ('10000000-0000-4000-9800-000000000003', p3, r3, NULL, 4500, '[SIMULATED STARTER] Sample starter refund queue workflow', 'processing', v_admin),
  ('10000000-0000-4000-9800-000000000004', p4, r4, NULL, 8000, '[SIMULATED STARTER] Sample simulated credit note', 'refunded', v_admin),
  ('10000000-0000-4000-9800-000000000005', p5, r5, NULL, 3000, '[SIMULATED STARTER] Sample starter adjustment queue', 'requested', NULL)
  ON CONFLICT (id) DO NOTHING;

  -- 24. REVIEWS (Clearly marked RESTORA Showcase / Starter Culinary Archive notes — triggers rating refresh)
  INSERT INTO public.reviews (id, restaurant_id, customer_profile_id, reservation_id, author_name, rating, comment, is_visible) VALUES
  ('10000000-0000-4000-9900-000000000001', r1, v_admin, bk1, 'RESTORA Culinary Archive (Demo)', 5, '[DEMO] Sample editorial critique praising Fontainhas coastal courtyard ambience and woodfired kokum cauliflower.', true),
  ('10000000-0000-4000-9900-000000000002', r2, v_admin, bk2, 'RESTORA Editorial Preview (Demo)', 5, '[DEMO] Sample evening twilight note highlighting Lake Pichola viewlines and saffron dal handi presentation.', true),
  ('10000000-0000-4000-9900-000000000003', r3, v_owner, bk3, 'RESTORA Starter Curation', 5, '[ADMIN-STYLE STARTER] Conservatory daylight glasshouse setting pairs smoothly with crisp wild mushroom hoppers.', true),
  ('10000000-0000-4000-9900-000000000004', r4, v_owner, bk4, 'RESTORA Starter Curation', 4, '[ADMIN-STYLE STARTER] Generous Jubilee Hills family salon spacing and balanced Deccan dum spice profile.', true),
  ('10000000-0000-4000-9900-000000000005', r5, v_owner, bk5, 'RESTORA Starter Curation', 5, '[ADMIN-STYLE STARTER] Authentic Nungambakkam stone colonnades with attentive brass-tumbler Chettinad service.', true)
  ON CONFLICT (id) DO NOTHING;

  -- 25. GIFT_CARDS (Clearly labeled simulated vouchers owned by Admin test workspace, not false cash)
  INSERT INTO public.gift_cards (id, code, owner_user_id, recipient_name, recipient_email, initial_amount_inr, balance_inr, status, personal_message) VALUES
  ('10000000-0000-4000-9a00-000000000001', 'RST-GIFT-DEMO01', v_admin, 'Showcase Privilege Pass (Demo)', 'vouchers@restora.invalid', 2500, 2500, 'active', '[DEMO] Simulated dining showcase gift voucher — non-redeemable outside sandbox'),
  ('10000000-0000-4000-9a00-000000000002', 'RST-GIFT-DEMO02', v_admin, 'Coastal Sunset Pass (Demo)', 'vouchers@restora.invalid', 1500, 1000, 'active', '[DEMO] Partially redeemed sample gift privilege card'),
  ('10000000-0000-4000-9a00-000000000003', 'RST-GIFT-STRT01', v_admin, 'Starter Hospitality Voucher #1', 'starter.vouchers@restora.invalid', 5000, 5000, 'active', '[ADMIN-STYLE STARTER] Starter curated corporate hospitality voucher'),
  ('10000000-0000-4000-9a00-000000000004', 'RST-GIFT-STRT02', v_admin, 'Starter Hospitality Voucher #2', 'starter.vouchers@restora.invalid', 3000, 3000, 'active', '[ADMIN-STYLE STARTER] Starter seasonal tasting privilege template'),
  ('10000000-0000-4000-9a00-000000000005', 'RST-GIFT-STRT03', v_admin, 'Starter Hospitality Voucher #3', 'starter.vouchers@restora.invalid', 2000, 0, 'redeemed', '[ADMIN-STYLE STARTER] Archived fully redeemed template voucher')
  ON CONFLICT (code) DO NOTHING;

  -- 26. GROUP_DINING_PLANS
  INSERT INTO public.group_dining_plans (id, created_by, title, host_name, event_date, event_time, guest_count, estimated_per_person_inr, dietary_summary, candidates, status, linked_booking_code) VALUES
  ('10000000-0000-4000-9b00-000000000001', v_admin, '[DEMO] Goa Coastal Design Retreat', 'RESTORA Showcase Host', to_char(CURRENT_DATE + 12, 'YYYY-MM-DD'), '19:30', 6, 1800, ARRAY['Vegetarian', 'Coastal'], jsonb_build_array(jsonb_build_object('restaurantId', r1, 'restaurantName', 'Solstice Coastal Grill', 'city', 'Panaji', 'votes', 4)), 'voting', NULL),
  ('10000000-0000-4000-9b00-000000000002', v_admin, '[DEMO] Pichola Lakeside Evening', 'RESTORA Showcase Host', to_char(CURRENT_DATE + 14, 'YYYY-MM-DD'), '20:00', 4, 2400, ARRAY['Jain Option'], jsonb_build_array(jsonb_build_object('restaurantId', r2, 'restaurantName', 'Chandni Courtyard Table', 'city', 'Udaipur', 'votes', 3)), 'booked', 'RST-DM102'),
  ('10000000-0000-4000-9b00-000000000003', v_admin, '[STARTER] Bengaluru Lavelle Team Brunch', 'Starter Coordinator', to_char(CURRENT_DATE + 15, 'YYYY-MM-DD'), '12:30', 8, 1500, ARRAY['Vegan', 'Nut-Free'], jsonb_build_array(jsonb_build_object('restaurantId', r3, 'restaurantName', 'Verandah Botanical Conservatory', 'city', 'Bengaluru', 'votes', 6)), 'voting', NULL),
  ('10000000-0000-4000-9b00-000000000004', v_admin, '[STARTER] Deccan Heritage Family Table', 'Starter Coordinator', to_char(CURRENT_DATE + 16, 'YYYY-MM-DD'), '20:30', 10, 1950, ARRAY['Vegetarian', 'Halal'], jsonb_build_array(jsonb_build_object('restaurantId', r4, 'restaurantName', 'Nizami Stone Kitchen', 'city', 'Hyderabad', 'votes', 7)), 'booked', 'RST-ST202'),
  ('10000000-0000-4000-9b00-000000000005', v_admin, '[STARTER] Chennai Architecture Guild Sadya', 'Starter Coordinator', to_char(CURRENT_DATE + 18, 'YYYY-MM-DD'), '13:00', 12, 1350, ARRAY['Traditional Sadya'], jsonb_build_array(jsonb_build_object('restaurantId', r5, 'restaurantName', 'Coromandel Spice Salon', 'city', 'Chennai', 'votes', 9)), 'voting', NULL)
  ON CONFLICT (id) DO NOTHING;

  -- 27. PRIVATE_DINING_EVENTS
  INSERT INTO public.private_dining_events (id, restaurant_id, customer_profile_id, restaurant_name, occasion, guest_name, guest_email, party_size, event_date, event_time, seating_preference, decoration_preference, special_requirements, estimated_package_inr, status) VALUES
  ('10000000-0000-4000-9c00-000000000001', r1, NULL, 'Solstice Coastal Grill', 'Anniversary Showcase', 'Showcase Event Host (Demo)', 'events.demo1@restora.invalid', 14, to_char(CURRENT_DATE + 20, 'YYYY-MM-DD'), '19:30', 'Courtyard Veranda', 'Candlelight & Marigold', '[DEMO] Coastal four-course tasting layout', 32000, 'confirmed'),
  ('10000000-0000-4000-9c00-000000000002', r2, NULL, 'Chandni Courtyard Table', 'Chef Table Showcase', 'Showcase Event Host (Demo)', 'events.demo2@restora.invalid', 10, to_char(CURRENT_DATE + 22, 'YYYY-MM-DD'), '20:00', 'Lakefront Chhatri', 'Brass Lanterns & Rose Petals', '[DEMO] Traditional folk acoustic setup', 45000, 'requested'),
  ('10000000-0000-4000-9c00-000000000003', r3, NULL, 'Verandah Botanical Conservatory', 'Corporate Salon', 'Starter Event Coordinator', 'events.starter1@restora.invalid', 18, to_char(CURRENT_DATE + 25, 'YYYY-MM-DD'), '19:00', 'Glasshouse Conservatory', 'Minimal Botanical Greens', '[STARTER] Projector-free executive dining setup', 54000, 'confirmed'),
  ('10000000-0000-4000-9c00-000000000004', r4, NULL, 'Nizami Stone Kitchen', 'Family Milestone', 'Starter Event Coordinator', 'events.starter2@restora.invalid', 22, to_char(CURRENT_DATE + 28, 'YYYY-MM-DD'), '20:00', 'Jubilee Private Salon', 'Gold & Mocha Floral Runner', '[STARTER] Custom Deccan menu calligraphy cards', 66000, 'requested'),
  ('10000000-0000-4000-9c00-000000000005', r5, NULL, 'Coromandel Spice Salon', 'Birthday Gathering', 'Starter Event Coordinator', 'events.starter3@restora.invalid', 16, to_char(CURRENT_DATE + 30, 'YYYY-MM-DD'), '13:00', 'Teak Brass Alcove', 'Fresh Jasmine Strings', '[STARTER] Traditional banana-leaf seating', 28000, 'completed')
  ON CONFLICT (id) DO NOTHING;

  -- 28. WAITLIST_ENTRIES
  INSERT INTO public.waitlist_entries (id, restaurant_id, customer_profile_id, restaurant_name, guest_name, guest_phone, party_size, preferred_seating, status, requested_date, requested_time, alternative_times, notes) VALUES
  ('10000000-0000-4000-9d00-000000000001', r1, NULL, 'Solstice Coastal Grill', 'Showcase Queue Guest #1 (Demo)', '+91 00000 40101', 2, 'Courtyard', 'waiting', to_char(CURRENT_DATE + 1, 'YYYY-MM-DD'), '19:30', ARRAY['20:15','21:00'], '[DEMO] Evening coastal walk-in queue'),
  ('10000000-0000-4000-9d00-000000000002', r2, NULL, 'Chandni Courtyard Table', 'Showcase Queue Guest #2 (Demo)', '+91 00000 40102', 4, 'Rooftop', 'almost_ready', to_char(CURRENT_DATE + 1, 'YYYY-MM-DD'), '20:00', ARRAY['20:45'], '[DEMO] Table resetting now'),
  ('10000000-0000-4000-9d00-000000000003', r3, NULL, 'Verandah Botanical Conservatory', 'Starter Waitlist Party #1', '+91 00000 40103', 3, 'Garden', 'joined', to_char(CURRENT_DATE + 2, 'YYYY-MM-DD'), '13:15', ARRAY['13:45'], '[STARTER] Conservatory window preference'),
  ('10000000-0000-4000-9d00-000000000004', r4, NULL, 'Nizami Stone Kitchen', 'Starter Waitlist Party #2', '+91 00000 40104', 6, 'AC Hall', 'table_available', to_char(CURRENT_DATE + 2, 'YYYY-MM-DD'), '20:30', ARRAY['21:15'], '[STARTER] Notified via desk'),
  ('10000000-0000-4000-9d00-000000000005', r5, NULL, 'Coromandel Spice Salon', 'Starter Waitlist Party #3', '+91 00000 40105', 4, 'AC Hall', 'seated', to_char(CURRENT_DATE + 3, 'YYYY-MM-DD'), '19:45', ARRAY['20:30'], '[STARTER] Seated cleanly')
  ON CONFLICT (id) DO NOTHING;

  -- 29. VIRTUAL_SEAT_LOCKS
  INSERT INTO public.virtual_seat_locks (id, restaurant_id, seat_id, held_by, holder_session_id, expires_at) VALUES
  ('10000000-0000-4000-9e00-000000000001', r1, 'G01-A', v_admin, 'seed-demo-session-1', timezone('utc', now()) + interval '7 days'),
  ('10000000-0000-4000-9e00-000000000002', r2, 'U02-A', v_admin, 'seed-demo-session-2', timezone('utc', now()) + interval '7 days'),
  ('10000000-0000-4000-9e00-000000000003', r3, 'B01-A', v_admin, 'seed-starter-session-3', timezone('utc', now()) + interval '7 days'),
  ('10000000-0000-4000-9e00-000000000004', r4, 'H04-A', v_admin, 'seed-starter-session-4', timezone('utc', now()) + interval '7 days'),
  ('10000000-0000-4000-9e00-000000000005', r5, 'C08-A', v_admin, 'seed-starter-session-5', timezone('utc', now()) + interval '7 days')
  ON CONFLICT (restaurant_id, seat_id) DO NOTHING;

  -- 30. SAVED_HOTELS & 31. SAVED_RESTAURANTS (Internal Admin bookmark testing, zero impact on real user favorites)
  INSERT INTO public.saved_hotels (id, customer_profile_id, hotel_id) VALUES
  ('10000000-0000-4000-9f00-000000000001', v_admin, h1),
  ('10000000-0000-4000-9f00-000000000002', v_admin, h2),
  ('10000000-0000-4000-9f00-000000000003', v_admin, h3),
  ('10000000-0000-4000-9f00-000000000004', v_admin, h4),
  ('10000000-0000-4000-9f00-000000000005', v_admin, h5)
  ON CONFLICT (customer_profile_id, hotel_id) DO NOTHING;

  INSERT INTO public.saved_restaurants (id, customer_profile_id, restaurant_id) VALUES
  ('10000000-0000-4000-a000-000000000001', v_admin, r1),
  ('10000000-0000-4000-a000-000000000002', v_admin, r2),
  ('10000000-0000-4000-a000-000000000003', v_admin, r3),
  ('10000000-0000-4000-a000-000000000004', v_admin, r4),
  ('10000000-0000-4000-a000-000000000005', v_admin, r5)
  ON CONFLICT (customer_profile_id, restaurant_id) DO NOTHING;

  -- 32. USER_ADDRESSES (Placeholder venue-city hospitality desk addresses on portal accounts)
  INSERT INTO public.user_addresses (id, user_id, label, address_line1, locality, city, district, state, pin_code, latitude, longitude, is_default) VALUES
  ('10000000-0000-4000-a100-000000000001', v_admin, 'Goa Demo Desk', '14 Rue de Ourem', 'Fontainhas', 'Panaji', 'North Goa', 'Goa', '403001', 15.4959, 73.8303, true),
  ('10000000-0000-4000-a100-000000000002', v_admin, 'Udaipur Demo Desk', '28 Pichola Ghat Road', 'Lake Pichola Promenade', 'Udaipur', 'Udaipur', 'Rajasthan', '313001', 24.5764, 73.6815, false),
  ('10000000-0000-4000-a100-000000000003', v_owner, 'Bengaluru Operations Hub', '19 Lavelle Road Cross', 'Lavelle Road', 'Bengaluru', 'Bengaluru Urban', 'Karnataka', '560001', 12.9716, 77.5946, true),
  ('10000000-0000-4000-a100-000000000004', v_owner, 'Hyderabad Culinary Office', '82 Road No 45', 'Jubilee Hills', 'Hyderabad', 'Hyderabad', 'Telangana', '500033', 17.4326, 78.4071, false),
  ('10000000-0000-4000-a100-000000000005', v_staff, 'Chennai Floor Station', '11 Khader Nawaz Khan Lane', 'Nungambakkam', 'Chennai', 'Chennai', 'Tamil Nadu', '600034', 13.0569, 80.2425, true)
  ON CONFLICT (id) DO NOTHING;

  -- 33. CUSTOMER_PREFERENCES (Ensure internal portal test accounts have baseline prefs; preserve Owner's existing row)
  INSERT INTO public.customer_preferences (user_id, dietary_preferences, favorite_cuisines, seating_atmosphere, spice_preference, preferred_city)
  VALUES
  (v_admin, ARRAY['Vegetarian Friendly'], ARRAY['Coastal Goan', 'Rajasthani Royal'], 'courtyard', 'Medium', 'Chennai'),
  (v_staff, ARRAY['Balanced Spice'], ARRAY['Chettinad', 'Hyderabadi'], 'ac_hall', 'Medium', 'Chennai')
  ON CONFLICT (user_id) DO NOTHING;

  -- 34. LOYALTY_LEDGER
  INSERT INTO public.loyalty_ledger (id, user_id, entry_type, title, points_delta, venue_name, voucher_code) VALUES
  ('10000000-0000-4000-a200-000000000001', v_admin, 'bonus', '[DEMO] RESTORA Explorer Welcome Grant', 500, 'Solstice Coastal Grill', NULL),
  ('10000000-0000-4000-a200-000000000002', v_admin, 'earned', '[DEMO] Coastal Showcase Reservation Bonus', 350, 'Chandni Courtyard Table', NULL),
  ('10000000-0000-4000-a200-000000000003', v_owner, 'earned', '[STARTER] Partner Onboarding Milestone', 750, 'Verandah Botanical Conservatory', NULL),
  ('10000000-0000-4000-a200-000000000004', v_owner, 'bonus', '[STARTER] Heritage Hospitality Tier Credit', 1000, 'Nizami Stone Kitchen', NULL),
  ('10000000-0000-4000-a200-000000000005', v_admin, 'redeemed', '[STARTER] Sample Starter Lounge Redemption', -200, 'Coromandel Spice Salon', 'RST-GIFT-STRT03')
  ON CONFLICT (id) DO NOTHING;

  -- 35. NOTIFICATIONS (Append 5 showcase/starter notifications without altering existing 6 auth alerts)
  INSERT INTO public.notifications (id, user_id, restaurant_id, hotel_id, booking_id, type, notification_type, title, message, metadata, is_read) VALUES
  ('10000000-0000-4000-a300-000000000001', v_owner, r1, h1, bk1, 'reservation'::public.notification_type, 'booking_confirmation', '[DEMO] Courtyard Reservation Confirmed (RST-DM101)', 'Table G-01 prepared for coastal showcase dining slot.', '{"seed_origin":"demo","restaurant_name":"Solstice Coastal Grill"}'::jsonb, false),
  ('10000000-0000-4000-a300-000000000002', v_staff, r2, h2, bk2, 'reservation'::public.notification_type, 'reservation', '[DEMO] New Pichola Terrace Request (RST-DM102)', 'Lakeview Canopy U-02 queued for Staff confirmation.', '{"seed_origin":"demo","restaurant_name":"Chandni Courtyard Table"}'::jsonb, false),
  ('10000000-0000-4000-a300-000000000003', v_staff, r3, h3, bk3, 'order'::public.notification_type, 'ready_to_serve', '[STARTER] KOT-ST01 Ready to Serve at B-01', 'Coorg Pepper Mushroom Hopper plated at Conservatory Pass.', '{"seed_origin":"admin_starter","restaurant_name":"Verandah Botanical Conservatory"}'::jsonb, false),
  ('10000000-0000-4000-a300-000000000004', v_owner, r4, h4, bk4, 'approval'::public.notification_type, 'hotel_announcement', '[STARTER] Starter Property Ready for Admin Adoption', 'Deccan Brass Courtyard awaits formal Admin review & adoption.', '{"seed_origin":"admin_starter","restaurant_name":"Nizami Stone Kitchen"}'::jsonb, false),
  ('10000000-0000-4000-a300-000000000005', v_staff, r5, h5, bk5, 'service_request'::public.notification_type, 'service_request', '[STARTER] Service Alert at Private Salon C-08', 'Warm brass tumbler service acknowledged by Floor Captain.', '{"seed_origin":"admin_starter","restaurant_name":"Coromandel Spice Salon"}'::jsonb, true)
  ON CONFLICT (id) DO NOTHING;

  -- 36. SUPPORT_TICKETS
  INSERT INTO public.support_tickets (id, ticket_code, customer_profile_id, customer_name, customer_email, category, subject, priority, status, messages) VALUES
  ('10000000-0000-4000-a400-000000000001', 'TKT-DM-001', NULL, 'Showcase Inquiry · Goa (Demo)', 'support.demo1@restora.invalid', 'Reservation Modification', '[DEMO] Request coastal terrace seating preference check', 'normal', 'open', '[{"id":"m1","sender":"customer","senderName":"Showcase Guest","text":"Can G-01 include step-free courtyard access?","timestamp":"Today · 10:15 AM"}]'::jsonb),
  ('10000000-0000-4000-9001-000000000002', 'TKT-DM-002', NULL, 'Showcase Inquiry · Udaipur (Demo)', 'support.demo2@restora.invalid', 'Accessibility & Seating', '[DEMO] Pichola sunset terrace wheelchair confirmation', 'priority', 'in_progress', '[{"id":"m1","sender":"customer","senderName":"Showcase Guest","text":"Confirming ramp route to Lakeview Canopy U-02.","timestamp":"Today · 11:00 AM"}]'::jsonb),
  ('10000000-0000-4000-9001-000000000003', 'TKT-ST-101', NULL, 'Starter Helpdesk · Bengaluru', 'support.starter1@restora.invalid', 'Dietary & Allergen Info', '[STARTER] Nut-free preparation protocol verification', 'normal', 'open', '[{"id":"m1","sender":"customer","senderName":"Starter Guest","text":"Confirming cashew-free option for mushroom hopper dish.","timestamp":"Today · 11:45 AM"}]'::jsonb),
  ('10000000-0000-4000-9001-000000000004', 'TKT-ST-102', NULL, 'Starter Helpdesk · Hyderabad', 'support.starter2@restora.invalid', 'Private Event Inquiry', '[STARTER] Family salon acoustic isolation inquiry', 'priority', 'resolved', '[{"id":"m1","sender":"customer","senderName":"Starter Guest","text":"Does H-04 family table support private celebration menus?","timestamp":"Yesterday · 4:20 PM"}]'::jsonb),
  ('10000000-0000-4000-9001-000000000005', 'TKT-ST-103', NULL, 'Starter Helpdesk · Chennai', 'support.starter3@restora.invalid', 'Billing & GST Receipt', '[STARTER] GST invoice format clarification for corporate lunch', 'normal', 'open', '[{"id":"m1","sender":"customer","senderName":"Starter Guest","text":"Verify CGST/SGST itemization on brass salon invoices.","timestamp":"Today · 12:15 PM"}]'::jsonb)
  ON CONFLICT (ticket_code) DO NOTHING;

  -- 37. SUPPLIERS
  INSERT INTO public.suppliers (id, restaurant_id, name, category, city, contact_name, phone, lead_time_hours, reliability_pct, last_order_note) VALUES
  (sup1, r1, '[DEMO] Konkan Artisanal Produce Guild', 'Fresh Produce', 'Panaji', 'Starter Vendor Rep #1', '+91 00000 50101', 8, 98, '[DEMO] Kokum & coastal herbs delivery verified'),
  (sup2, r2, '[DEMO] Mewar Heritage Spice Co-op', 'Spices & Dry', 'Udaipur', 'Starter Vendor Rep #2', '+91 00000 50102', 12, 97, '[DEMO] Mathania chillies & saffron allotment'),
  (sup3, r3, '[STARTER] Coorg Estate Roasters & Mushrooms', 'Spices & Dry', 'Bengaluru', 'Starter Vendor Rep #3', '+91 00000 50103', 10, 99, '[STARTER] Specialty coffee beans & oyster mushrooms'),
  (sup4, r4, '[STARTER] Deccan Grain & Saffron Merchants', 'Spices & Dry', 'Hyderabad', 'Starter Vendor Rep #4', '+91 00000 50104', 14, 96, '[STARTER] Aged dum basmati rice batch'),
  (sup5, r5, '[STARTER] Coromandel Farm Creamery', 'Dairy & Cheese', 'Chennai', 'Starter Vendor Rep #5', '+91 00000 50105', 6, 98, '[STARTER] Fresh coconut milk & A2 cultured butter')
  ON CONFLICT (id) DO NOTHING;

  -- 38. INVENTORY_ITEMS
  INSERT INTO public.inventory_items (id, restaurant_id, name, category, quantity, unit, minimum_stock, purchase_price_inr, supplier, status) VALUES
  (inv1, r1, '[DEMO] Fresh Ratnagiri Kokum Concentrate', 'Fresh Produce', 14, 'L', 5, 420, '[DEMO] Konkan Artisanal Produce Guild', 'in_stock'),
  (inv2, r2, '[DEMO] Kashmiri Mongra Saffron Strands', 'Spices & Dry', 2, 'packs', 4, 1950, '[DEMO] Mewar Heritage Spice Co-op', 'low_stock'),
  (inv3, r3, '[STARTER] Estate Coorg Single-Origin Pepper', 'Spices & Dry', 18, 'kg', 6, 680, '[STARTER] Coorg Estate Roasters & Mushrooms', 'in_stock'),
  (inv4, r4, '[STARTER] Aged Basmati Heirloom Reserve', 'Spices & Dry', 0, 'kg', 12, 210, '[STARTER] Deccan Grain & Saffron Merchants', 'out_of_stock'),
  (inv5, r5, '[STARTER] Cold-Pressed Coconut & Curd Cream', 'Dairy & Cheese', 11, 'L', 5, 340, '[STARTER] Coromandel Farm Creamery', 'in_stock')
  ON CONFLICT (id) DO NOTHING;

  -- 39. PURCHASE_REQUESTS
  INSERT INTO public.purchase_requests (id, restaurant_id, po_number, ingredient_id, ingredient_name, supplier_id, supplier_name, quantity, unit, estimated_cost_inr, status, notes) VALUES
  ('10000000-0000-4000-a500-000000000001', r1, 'PO-DM-401', inv1::text, '[DEMO] Fresh Ratnagiri Kokum Concentrate', sup1, '[DEMO] Konkan Artisanal Produce Guild', 10, 'L', 4200, 'received', '[DEMO] Verified cold morning delivery'),
  ('10000000-0000-4000-a500-000000000002', r2, 'PO-DM-402', inv2::text, '[DEMO] Kashmiri Mongra Saffron Strands', sup2, '[DEMO] Mewar Heritage Spice Co-op', 6, 'packs', 11700, 'approved', '[DEMO] Priority low-stock saffron replenishment'),
  ('10000000-0000-4000-a500-000000000003', r3, 'PO-ST-501', inv3::text, '[STARTER] Estate Coorg Single-Origin Pepper', sup3, '[STARTER] Coorg Estate Roasters & Mushrooms', 15, 'kg', 10200, 'ordered', '[STARTER] Weekly conservatory dispatch'),
  ('10000000-0000-4000-a500-000000000004', r4, 'PO-ST-502', inv4::text, '[STARTER] Aged Basmati Heirloom Reserve', sup4, '[STARTER] Deccan Grain & Saffron Merchants', 30, 'kg', 6300, 'requested', '[STARTER] Immediate stockout replenishment'),
  ('10000000-0000-4000-a500-000000000005', r5, 'PO-ST-503', inv5::text, '[STARTER] Cold-Pressed Coconut & Curd Cream', sup5, '[STARTER] Coromandel Farm Creamery', 12, 'L', 4080, 'received', '[STARTER] Delivered for weekend appam prep')
  ON CONFLICT (id) DO NOTHING;

  -- 40. STOCK_MOVEMENTS
  INSERT INTO public.stock_movements (id, restaurant_id, inventory_item_id, item_name, movement_type, quantity_delta, unit, note, created_by) VALUES
  ('10000000-0000-4000-a600-000000000001', r1, inv1, '[DEMO] Fresh Ratnagiri Kokum Concentrate', 'stock_in', 10, 'L', '[DEMO] Received morning cold-chain PO-DM-401', v_owner),
  ('10000000-0000-4000-a600-000000000002', r2, inv2, '[DEMO] Kashmiri Mongra Saffron Strands', 'stock_out', -2, 'packs', '[DEMO] Used for evening saffron handi batch', v_owner),
  ('10000000-0000-4000-a600-000000000003', r3, inv3, '[STARTER] Estate Coorg Single-Origin Pepper', 'stock_in', 18, 'kg', '[STARTER] Initial botanical pantry stocking', v_owner),
  ('10000000-0000-4000-a600-000000000004', r4, inv4, '[STARTER] Aged Basmati Heirloom Reserve', 'stock_out', -12, 'kg', '[STARTER] Banquet service depletion triggering PO-ST-502', v_owner),
  ('10000000-0000-4000-a600-000000000005', r5, inv5, '[STARTER] Cold-Pressed Coconut & Curd Cream', 'stock_in', 11, 'L', '[STARTER] Chilled dairy intake', v_owner)
  ON CONFLICT (id) DO NOTHING;

  -- 41. WASTE_LOGS
  INSERT INTO public.waste_logs (id, restaurant_id, category, quantity_kg, estimated_cost_inr, diverted_to, note) VALUES
  ('10000000-0000-4000-a700-000000000001', r1, 'Prep Trimmings', 2.4, 380, 'Garden Composting', '[DEMO] Coastal vegetable peels diverted to herb beds'),
  ('10000000-0000-4000-a700-000000000002', r2, 'Kitchen Batch Surplus', 1.8, 520, 'Verified Food Rescue', '[DEMO] Surplus unleavened flatbreads donated'),
  ('10000000-0000-4000-a700-000000000003', r3, 'Coffee Grounds & Greens', 3.1, 290, 'Biogas & Mulch', '[STARTER] Espresso grounds repurposed in conservatory'),
  ('10000000-0000-4000-a700-000000000004', r4, 'Plate Return', 1.2, 410, 'Biogas Plant', '[STARTER] Post-service anaerobic digester batch'),
  ('10000000-0000-4000-a700-000000000005', r5, 'Banana Leaf Biowaste', 4.5, 190, 'Garden Composting', '[STARTER] Woven dining leaves composted cleanly')
  ON CONFLICT (id) DO NOTHING;

  -- 42. RESTAURANT_OFFERS
  INSERT INTO public.restaurant_offers (id, restaurant_id, code, title, description, discount_label, restaurant_scope, valid_until, status, redemptions, created_by) VALUES
  ('10000000-0000-4000-a800-000000000001', r1, 'SOLSTICEDEMO10', '[DEMO] Coastal Sunset Dining Privilege', 'Showcase 10% courtesy pairing on Veranda dinner tables.', '10% Off Coastal Menu', 'Solstice Coastal Grill (Goa)', '31 Dec 2027', 'active', 0, v_admin),
  ('10000000-0000-4000-a800-000000000002', r2, 'CHANDNIDEMO15', '[DEMO] Mewari Twilight Showcase Offer', 'Complimentary kesar welcome elixir on pre-booked lake tables.', '15% Off Tasting Flight', 'Chandni Courtyard Table (Udaipur)', '31 Dec 2027', 'active', 0, v_admin),
  ('10000000-0000-4000-a800-000000000003', r3, 'LAVELLECHEF12', '[STARTER] Conservatory Midweek Tasting', 'Starter curated 12% lunch incentive across botanical tables.', '12% Off Weekday Lunch', 'Verandah Botanical Conservatory (Bengaluru)', '31 Dec 2027', 'active', 0, v_admin),
  ('10000000-0000-4000-a800-000000000004', r4, 'NIZAMIFAMILY15', '[STARTER] Jubilee Family Feast Offer', 'Starter group booking advantage for parties of 4 or more.', '15% Off Family Tables', 'Nizami Stone Kitchen (Hyderabad)', '31 Dec 2027', 'active', 0, v_admin),
  ('10000000-0000-4000-a800-000000000005', r5, 'CHETTINADSADYA10', '[STARTER] Weekend Heritage Sadya Benefit', 'Starter complimentary filter kaapi flight with full meal.', '10% Off Sadya Lunch', 'Coromandel Spice Salon (Chennai)', '31 Dec 2027', 'paused', 0, v_admin)
  ON CONFLICT (code) DO NOTHING;

  -- 43. RESTAURANT_INCIDENTS
  INSERT INTO public.restaurant_incidents (id, restaurant_id, branch_name, title, category, severity, assigned_to, status, notes) VALUES
  ('10000000-0000-4000-a900-000000000001', r1, 'Fontainhas Deck', '[DEMO] Coastal awning wind latch preventive tightening', 'Equipment', 'low', 'Facilities Lead', 'resolved', '[DEMO] Latches secured ahead of evening breeze'),
  ('10000000-0000-4000-a900-000000000002', r2, 'Pichola Terrace', '[DEMO] Copper handi burner pressure check before peak dinner', 'Kitchen', 'medium', 'Chef de Cuisine', 'investigating', '[DEMO] Backup regulator staged on secondary station'),
  ('10000000-0000-4000-a900-000000000003', r3, 'Glasshouse Hall', '[STARTER] AC glasshouse humidity calibration check', 'Facilities', 'low', 'Operations Host', 'resolved', '[STARTER] Ideal 22C conservatory balance restored'),
  ('10000000-0000-4000-a900-000000000004', r4, 'Jubilee AC Hall', '[STARTER] QR table placard lamination refresh on Block H', 'Service', 'low', 'Floor Captain', 'open', '[STARTER] 3 brass QR stands scheduled for polish'),
  ('10000000-0000-4000-a900-000000000005', r5, 'Nungambakkam Courtyard', '[STARTER] Cold-storage temperature alarm calibration', 'Safety', 'high', 'Kitchen Lead', 'investigating', '[STARTER] Secondary chiller sensor being verified')
  ON CONFLICT (id) DO NOTHING;

  -- 44. RESTAURANT_IMPORT_JOBS
  INSERT INTO public.restaurant_import_jobs (id, source, state, city, district, locality, cuisine_filter, category_filter, status, discovered_count, imported_count, duplicate_count, missing_photos_count, missing_coords_count, missing_menu_count, created_by) VALUES
  ('10000000-0000-4000-aa00-000000000001', 'restora_demo_seed', 'Goa', 'Panaji', 'North Goa', 'Fontainhas', 'Coastal', 'Heritage Hotel', 'published', 1, 1, 0, 0, 0, 0, v_admin),
  ('10000000-0000-4000-aa00-000000000002', 'restora_demo_seed', 'Rajasthan', 'Udaipur', 'Udaipur', 'Lake Pichola Promenade', 'Rajasthani', 'Heritage Palace', 'published', 1, 1, 0, 0, 0, 0, v_admin),
  ('10000000-0000-4000-aa00-000000000003', 'admin_starter_pack', 'Karnataka', 'Bengaluru', 'Bengaluru Urban', 'Lavelle Road', 'South Indian', 'Luxury Sanctuary', 'validated', 1, 1, 0, 0, 0, 0, v_admin),
  ('10000000-0000-4000-aa00-000000000004', 'admin_starter_pack', 'Telangana', 'Hyderabad', 'Hyderabad', 'Jubilee Hills', 'Deccan', 'Boutique Hotel', 'validated', 1, 1, 0, 0, 0, 0, v_admin),
  ('10000000-0000-4000-aa00-000000000005', 'admin_starter_pack', 'Tamil Nadu', 'Chennai', 'Chennai', 'Nungambakkam', 'Chettinad', 'Heritage Residence', 'queued', 1, 1, 0, 0, 0, 0, v_admin)
  ON CONFLICT (id) DO NOTHING;

  -- 45. PLATFORM_SETTINGS (2 Demo presets + 3 Admin-Style Starter platform configurations)
  INSERT INTO public.platform_settings (setting_key, setting_value, updated_by) VALUES
  ('demo_showcase_banner', '{"enabled":true,"label":"RESTORA Showcase & Curated Discovery","seed_origin":"demo","tagline":"Where Dining Meets Digital."}'::jsonb, v_admin),
  ('demo_feature_flags', '{"enable_3d_virtual_dining":true,"enable_qr_table_menus":true,"simulate_unconfigured_payments":false,"seed_origin":"demo"}'::jsonb, v_admin),
  ('property_categories', '[{"id":"pcat-1","name":"Heritage Palace & Courtyard","scope":"both","description":"Restored royal residences and architectural dining halls.","active":true},{"id":"pcat-2","name":"Oceanfront Luxury Resort","scope":"hotel","description":"Coastal sanctuaries with sunset dining decks.","active":true},{"id":"pcat-3","name":"Skyline & Rooftop Fine Dining","scope":"restaurant","description":"Elevated terraces and twilight chef tasting salons.","active":true},{"id":"pcat-4","name":"Botanical & Vineyard Retreat","scope":"both","description":"Conservatory dining and farm-to-table retreats.","active":true}]'::jsonb, v_admin),
  ('membership_tier_configs', '[{"id":"explorer","name":"Explorer","minPoints":0,"pointsMultiplier":1.0,"illustrativePerks":"Digital dining pass & table reservations","enabled":true},{"id":"silver","name":"Silver","minPoints":1500,"pointsMultiplier":1.25,"illustrativePerks":"Priority waitlist placement","enabled":true},{"id":"gold","name":"Gold","minPoints":4500,"pointsMultiplier":1.5,"illustrativePerks":"Preferred window seating & welcome pairing","enabled":true},{"id":"platinum","name":"Platinum","minPoints":9000,"pointsMultiplier":1.75,"illustrativePerks":"Dedicated hospitality concierge","enabled":true}]'::jsonb, v_admin),
  ('restora_governance_defaults', '{"require_admin_approval":true,"default_cgst_pct":2.5,"default_sgst_pct":2.5,"booking_modification_cutoff_minutes":120,"seed_origin":"admin_starter"}'::jsonb, v_admin)
  ON CONFLICT (setting_key) DO NOTHING;

  -- RECORD COMPLETE SEED MANIFEST (Track exact origin for all seeded rows across all 45 populated tables)
  -- Track hotels/restaurants/etc. deterministically with 2 demo + 3 admin_starter per table:
  INSERT INTO public.seed_manifest (table_name, record_id, seed_origin, description) VALUES
  -- Hotels
  ('hotels', h1::text, 'demo', 'Solstice Courtyard Manor (Demo)'),
  ('hotels', h2::text, 'demo', 'Chandni Baori Pavilion (Demo)'),
  ('hotels', h3::text, 'admin_starter', 'The Verandah on Lavelle (Starter)'),
  ('hotels', h4::text, 'admin_starter', 'Deccan Brass Courtyard (Starter)'),
  ('hotels', h5::text, 'admin_starter', 'Coromandel Stone House (Starter)'),
  -- Hotel Images
  ('hotel_images', '10000000-0000-4000-8e00-000000000001', 'demo', 'Goa laterite facade demo asset'),
  ('hotel_images', '10000000-0000-4000-8e00-000000000002', 'demo', 'Udaipur royal suite demo asset'),
  ('hotel_images', '10000000-0000-4000-8e00-000000000003', 'admin_starter', 'Bengaluru rooftop starter asset'),
  ('hotel_images', '10000000-0000-4000-8e00-000000000004', 'admin_starter', 'Hyderabad lounge starter asset'),
  ('hotel_images', '10000000-0000-4000-8e00-000000000005', 'admin_starter', 'Chennai dining starter asset'),
  -- Restaurants
  ('restaurants', r1::text, 'demo', 'Solstice Coastal Grill (Demo)'),
  ('restaurants', r2::text, 'demo', 'Chandni Courtyard Table (Demo)'),
  ('restaurants', r3::text, 'admin_starter', 'Verandah Botanical Conservatory (Starter)'),
  ('restaurants', r4::text, 'admin_starter', 'Nizami Stone Kitchen (Starter)'),
  ('restaurants', r5::text, 'admin_starter', 'Coromandel Spice Salon (Starter)'),
  -- Branches, Operating Hours, Holidays, Categories, Menu Items, Tables, Layouts, Staff, Memberships, QR, Assignments, Tasks
  ('restaurant_branches', b1::text, 'demo', 'Goa branch'),
  ('restaurant_branches', b2::text, 'demo', 'Udaipur branch'),
  ('restaurant_branches', b3::text, 'admin_starter', 'Bengaluru branch'),
  ('restaurant_branches', b4::text, 'admin_starter', 'Hyderabad branch'),
  ('restaurant_branches', b5::text, 'admin_starter', 'Chennai branch'),
  ('restaurant_operating_hours', '10000000-0000-4000-8f00-000000000001', 'demo', 'Sunday hours'),
  ('restaurant_operating_hours', '10000000-0000-4000-8f00-000000000002', 'demo', 'Monday hours'),
  ('restaurant_operating_hours', '10000000-0000-4000-8f00-000000000003', 'admin_starter', 'Tuesday hours'),
  ('restaurant_operating_hours', '10000000-0000-4000-8f00-000000000004', 'admin_starter', 'Wednesday hours'),
  ('restaurant_operating_hours', '10000000-0000-4000-8f00-000000000005', 'admin_starter', 'Thursday hours'),
  ('restaurant_holidays', '10000000-0000-4000-9000-000000000001', 'demo', '2027 maintenance'),
  ('restaurant_holidays', '10000000-0000-4000-9000-000000000002', 'demo', '2027 maintenance'),
  ('restaurant_holidays', '10000000-0000-4000-9000-000000000003', 'admin_starter', '2027 maintenance'),
  ('restaurant_holidays', '10000000-0000-4000-9000-000000000004', 'admin_starter', '2027 maintenance'),
  ('restaurant_holidays', '10000000-0000-4000-9000-000000000005', 'admin_starter', '2027 maintenance'),
  ('menu_categories', c1::text, 'demo', 'Coastal category'),
  ('menu_categories', c2::text, 'demo', 'Mewari category'),
  ('menu_categories', c3::text, 'admin_starter', 'Glasshouse category'),
  ('menu_categories', c4::text, 'admin_starter', 'Deccan category'),
  ('menu_categories', c5::text, 'admin_starter', 'Chettinad category'),
  ('menu_items', m1::text, 'demo', 'Konkan Cauliflower'),
  ('menu_items', m2::text, 'demo', 'Dal Chandni Handi'),
  ('menu_items', m3::text, 'admin_starter', 'Wild Mushroom Hopper'),
  ('menu_items', m4::text, 'admin_starter', 'Nizami Dum Biryani'),
  ('menu_items', m5::text, 'admin_starter', 'Chettinad Roast & Appam'),
  ('restaurant_tables', t1::text, 'demo', 'Table G-01'),
  ('restaurant_tables', t2::text, 'demo', 'Table U-02'),
  ('restaurant_tables', t3::text, 'admin_starter', 'Table B-01'),
  ('restaurant_tables', t4::text, 'admin_starter', 'Table H-04'),
  ('restaurant_tables', t5::text, 'admin_starter', 'Table C-08'),
  ('virtual_dining_layouts', r1::text, 'demo', 'Coastal layout'),
  ('virtual_dining_layouts', r2::text, 'demo', 'Lakeview layout'),
  ('virtual_dining_layouts', r3::text, 'admin_starter', 'Botanical layout'),
  ('virtual_dining_layouts', r4::text, 'admin_starter', 'Deccan layout'),
  ('virtual_dining_layouts', r5::text, 'admin_starter', 'Coromandel layout'),
  ('restaurant_staff', s1::text, 'demo', 'Staff link Goa'),
  ('restaurant_staff', s2::text, 'demo', 'Staff link Udaipur'),
  ('restaurant_staff', s3::text, 'admin_starter', 'Staff link Bengaluru'),
  ('restaurant_staff', s4::text, 'admin_starter', 'Staff link Hyderabad'),
  ('restaurant_staff', s5::text, 'admin_starter', 'Staff link Chennai'),
  ('restaurant_memberships', '10000000-0000-4000-9100-000000000001', 'demo', 'Membership Goa'),
  ('restaurant_memberships', '10000000-0000-4000-9100-000000000002', 'demo', 'Membership Udaipur'),
  ('restaurant_memberships', '10000000-0000-4000-9100-000000000003', 'admin_starter', 'Membership Bengaluru'),
  ('restaurant_memberships', '10000000-0000-4000-9100-000000000004', 'admin_starter', 'Membership Hyderabad'),
  ('restaurant_memberships', '10000000-0000-4000-9100-000000000005', 'admin_starter', 'Membership Chennai'),
  ('qr_codes', '10000000-0000-4000-9200-000000000001', 'demo', 'QR G-01'),
  ('qr_codes', '10000000-0000-4000-9200-000000000002', 'demo', 'QR U-02'),
  ('qr_codes', '10000000-0000-4000-9200-000000000003', 'admin_starter', 'QR B-01'),
  ('qr_codes', '10000000-0000-4000-9200-000000000004', 'admin_starter', 'QR H-04'),
  ('qr_codes', '10000000-0000-4000-9200-000000000005', 'admin_starter', 'QR C-08'),
  ('table_assignments', '10000000-0000-4000-9300-000000000001', 'demo', 'Assign G-01'),
  ('table_assignments', '10000000-0000-4000-9300-000000000002', 'demo', 'Assign U-02'),
  ('table_assignments', '10000000-0000-4000-9300-000000000003', 'admin_starter', 'Assign B-01'),
  ('table_assignments', '10000000-0000-4000-9300-000000000004', 'admin_starter', 'Assign H-04'),
  ('table_assignments', '10000000-0000-4000-9300-000000000005', 'admin_starter', 'Assign C-08'),
  ('staff_tasks', '10000000-0000-4000-9400-000000000001', 'demo', 'Task Goa'),
  ('staff_tasks', '10000000-0000-4000-9400-000000000002', 'demo', 'Task Udaipur'),
  ('staff_tasks', '10000000-0000-4000-9400-000000000003', 'admin_starter', 'Task Bengaluru'),
  ('staff_tasks', '10000000-0000-4000-9400-000000000004', 'admin_starter', 'Task Hyderabad'),
  ('staff_tasks', '10000000-0000-4000-9400-000000000005', 'admin_starter', 'Task Chennai'),
  ('customers', cu1::text, 'demo', 'CRM Demo 1'),
  ('customers', cu2::text, 'demo', 'CRM Demo 2'),
  ('customers', cu3::text, 'admin_starter', 'CRM Starter 1'),
  ('customers', cu4::text, 'admin_starter', 'CRM Starter 2'),
  ('customers', cu5::text, 'admin_starter', 'CRM Starter 3'),
  ('reservations', bk1::text, 'demo', 'Reservation RST-DM101'),
  ('reservations', bk2::text, 'demo', 'Reservation RST-DM102'),
  ('reservations', bk3::text, 'admin_starter', 'Reservation RST-ST201'),
  ('reservations', bk4::text, 'admin_starter', 'Reservation RST-ST202'),
  ('reservations', bk5::text, 'admin_starter', 'Reservation RST-ST203'),
  ('orders', o1::text, 'demo', 'Order ORD-DM-1001'),
  ('orders', o2::text, 'demo', 'Order ORD-DM-1002'),
  ('orders', o3::text, 'admin_starter', 'Order ORD-ST-2001'),
  ('orders', o4::text, 'admin_starter', 'Order ORD-ST-2002'),
  ('orders', o5::text, 'admin_starter', 'Order ORD-ST-2003'),
  ('order_items', '10000000-0000-4000-9500-000000000001', 'demo', 'Order item 1'),
  ('order_items', '10000000-0000-4000-9500-000000000002', 'demo', 'Order item 2'),
  ('order_items', '10000000-0000-4000-9500-000000000003', 'admin_starter', 'Order item 3'),
  ('order_items', '10000000-0000-4000-9500-000000000004', 'admin_starter', 'Order item 4'),
  ('order_items', '10000000-0000-4000-9500-000000000005', 'admin_starter', 'Order item 5'),
  ('service_requests', '10000000-0000-4000-9600-000000000001', 'demo', 'Service request 1'),
  ('service_requests', '10000000-0000-4000-9600-000000000002', 'demo', 'Service request 2'),
  ('service_requests', '10000000-0000-4000-9600-000000000003', 'admin_starter', 'Service request 3'),
  ('service_requests', '10000000-0000-4000-9600-000000000004', 'admin_starter', 'Service request 4'),
  ('service_requests', '10000000-0000-4000-9600-000000000005', 'admin_starter', 'Service request 5'),
  ('billing_invoices', '10000000-0000-4000-9700-000000000001', 'demo', 'Invoice 1'),
  ('billing_invoices', '10000000-0000-4000-9700-000000000002', 'demo', 'Invoice 2'),
  ('billing_invoices', '10000000-0000-4000-9700-000000000003', 'admin_starter', 'Invoice 3'),
  ('billing_invoices', '10000000-0000-4000-9700-000000000004', 'admin_starter', 'Invoice 4'),
  ('billing_invoices', '10000000-0000-4000-9700-000000000005', 'admin_starter', 'Invoice 5'),
  ('payments', p1::text, 'demo', 'Simulated payment 1'),
  ('payments', p2::text, 'demo', 'Simulated payment 2'),
  ('payments', p3::text, 'admin_starter', 'Simulated payment 3'),
  ('payments', p4::text, 'admin_starter', 'Simulated payment 4'),
  ('payments', p5::text, 'admin_starter', 'Simulated payment 5'),
  ('refunds', '10000000-0000-4000-9800-000000000001', 'demo', 'Simulated refund 1'),
  ('refunds', '10000000-0000-4000-9800-000000000002', 'demo', 'Simulated refund 2'),
  ('refunds', '10000000-0000-4000-9800-000000000003', 'admin_starter', 'Simulated refund 3'),
  ('refunds', '10000000-0000-4000-9800-000000000004', 'admin_starter', 'Simulated refund 4'),
  ('refunds', '10000000-0000-4000-9800-000000000005', 'admin_starter', 'Simulated refund 5'),
  ('reviews', '10000000-0000-4000-9900-000000000001', 'demo', 'Archive note 1'),
  ('reviews', '10000000-0000-4000-9900-000000000002', 'demo', 'Archive note 2'),
  ('reviews', '10000000-0000-4000-9900-000000000003', 'admin_starter', 'Starter note 3'),
  ('reviews', '10000000-0000-4000-9900-000000000004', 'admin_starter', 'Starter note 4'),
  ('reviews', '10000000-0000-4000-9900-000000000005', 'admin_starter', 'Starter note 5'),
  ('gift_cards', '10000000-0000-4000-9a00-000000000001', 'demo', 'Gift card Demo 1'),
  ('gift_cards', '10000000-0000-4000-9a00-000000000002', 'demo', 'Gift card Demo 2'),
  ('gift_cards', '10000000-0000-4000-9a00-000000000003', 'admin_starter', 'Gift card Starter 1'),
  ('gift_cards', '10000000-0000-4000-9a00-000000000004', 'admin_starter', 'Gift card Starter 2'),
  ('gift_cards', '10000000-0000-4000-9a00-000000000005', 'admin_starter', 'Gift card Starter 3'),
  ('group_dining_plans', '10000000-0000-4000-9b00-000000000001', 'demo', 'Group plan Demo 1'),
  ('group_dining_plans', '10000000-0000-4000-9b00-000000000002', 'demo', 'Group plan Demo 2'),
  ('group_dining_plans', '10000000-0000-4000-9b00-000000000003', 'admin_starter', 'Group plan Starter 1'),
  ('group_dining_plans', '10000000-0000-4000-9b00-000000000004', 'admin_starter', 'Group plan Starter 2'),
  ('group_dining_plans', '10000000-0000-4000-9b00-000000000005', 'admin_starter', 'Group plan Starter 3'),
  ('private_dining_events', '10000000-0000-4000-9c00-000000000001', 'demo', 'Private event Demo 1'),
  ('private_dining_events', '10000000-0000-4000-9c00-000000000002', 'demo', 'Private event Demo 2'),
  ('private_dining_events', '10000000-0000-4000-9c00-000000000003', 'admin_starter', 'Private event Starter 1'),
  ('private_dining_events', '10000000-0000-4000-9c00-000000000004', 'admin_starter', 'Private event Starter 2'),
  ('private_dining_events', '10000000-0000-4000-9c00-000000000005', 'admin_starter', 'Private event Starter 3'),
  ('waitlist_entries', '10000000-0000-4000-9d00-000000000001', 'demo', 'Waitlist Demo 1'),
  ('waitlist_entries', '10000000-0000-4000-9d00-000000000002', 'demo', 'Waitlist Demo 2'),
  ('waitlist_entries', '10000000-0000-4000-9d00-000000000003', 'admin_starter', 'Waitlist Starter 1'),
  ('waitlist_entries', '10000000-0000-4000-9d00-000000000004', 'admin_starter', 'Waitlist Starter 2'),
  ('waitlist_entries', '10000000-0000-4000-9d00-000000000005', 'admin_starter', 'Waitlist Starter 3'),
  ('virtual_seat_locks', '10000000-0000-4000-9e00-000000000001', 'demo', 'Seat lock Demo 1'),
  ('virtual_seat_locks', '10000000-0000-4000-9e00-000000000002', 'demo', 'Seat lock Demo 2'),
  ('virtual_seat_locks', '10000000-0000-4000-9e00-000000000003', 'admin_starter', 'Seat lock Starter 1'),
  ('virtual_seat_locks', '10000000-0000-4000-9e00-000000000004', 'admin_starter', 'Seat lock Starter 2'),
  ('virtual_seat_locks', '10000000-0000-4000-9e00-000000000005', 'admin_starter', 'Seat lock Starter 3'),
  ('saved_hotels', '10000000-0000-4000-9f00-000000000001', 'demo', 'Saved hotel 1'),
  ('saved_hotels', '10000000-0000-4000-9f00-000000000002', 'demo', 'Saved hotel 2'),
  ('saved_hotels', '10000000-0000-4000-9f00-000000000003', 'admin_starter', 'Saved hotel 3'),
  ('saved_hotels', '10000000-0000-4000-9f00-000000000004', 'admin_starter', 'Saved hotel 4'),
  ('saved_hotels', '10000000-0000-4000-9f00-000000000005', 'admin_starter', 'Saved hotel 5'),
  ('saved_restaurants', '10000000-0000-4000-a000-000000000001', 'demo', 'Saved rest 1'),
  ('saved_restaurants', '10000000-0000-4000-a000-000000000002', 'demo', 'Saved rest 2'),
  ('saved_restaurants', '10000000-0000-4000-a000-000000000003', 'admin_starter', 'Saved rest 3'),
  ('saved_restaurants', '10000000-0000-4000-a000-000000000004', 'admin_starter', 'Saved rest 4'),
  ('saved_restaurants', '10000000-0000-4000-a000-000000000005', 'admin_starter', 'Saved rest 5'),
  ('user_addresses', '10000000-0000-4000-a100-000000000001', 'demo', 'Address Demo 1'),
  ('user_addresses', '10000000-0000-4000-a100-000000000002', 'demo', 'Address Demo 2'),
  ('user_addresses', '10000000-0000-4000-a100-000000000003', 'admin_starter', 'Address Starter 1'),
  ('user_addresses', '10000000-0000-4000-a100-000000000004', 'admin_starter', 'Address Starter 2'),
  ('user_addresses', '10000000-0000-4000-a100-000000000005', 'admin_starter', 'Address Starter 3'),
  ('customer_preferences', v_admin::text, 'demo', 'Admin demo prefs'),
  ('customer_preferences', v_staff::text, 'admin_starter', 'Staff starter prefs'),
  ('loyalty_ledger', '10000000-0000-4000-a200-000000000001', 'demo', 'Loyalty Demo 1'),
  ('loyalty_ledger', '10000000-0000-4000-a200-000000000002', 'demo', 'Loyalty Demo 2'),
  ('loyalty_ledger', '10000000-0000-4000-a200-000000000003', 'admin_starter', 'Loyalty Starter 1'),
  ('loyalty_ledger', '10000000-0000-4000-a200-000000000004', 'admin_starter', 'Loyalty Starter 2'),
  ('loyalty_ledger', '10000000-0000-4000-a200-000000000005', 'admin_starter', 'Loyalty Starter 3'),
  ('notifications', '10000000-0000-4000-a300-000000000001', 'demo', 'Notif Demo 1'),
  ('notifications', '10000000-0000-4000-a300-000000000002', 'demo', 'Notif Demo 2'),
  ('notifications', '10000000-0000-4000-a300-000000000003', 'admin_starter', 'Notif Starter 1'),
  ('notifications', '10000000-0000-4000-a300-000000000004', 'admin_starter', 'Notif Starter 2'),
  ('notifications', '10000000-0000-4000-a300-000000000005', 'admin_starter', 'Notif Starter 3'),
  ('support_tickets', '10000000-0000-4000-a400-000000000001', 'demo', 'Ticket Demo 1'),
  ('support_tickets', '10000000-0000-4000-9001-000000000002', 'demo', 'Ticket Demo 2'),
  ('support_tickets', '10000000-0000-4000-9001-000000000003', 'admin_starter', 'Ticket Starter 1'),
  ('support_tickets', '10000000-0000-4000-9001-000000000004', 'admin_starter', 'Ticket Starter 2'),
  ('support_tickets', '10000000-0000-4000-9001-000000000005', 'admin_starter', 'Ticket Starter 3'),
  ('suppliers', sup1::text, 'demo', 'Supplier Demo 1'),
  ('suppliers', sup2::text, 'demo', 'Supplier Demo 2'),
  ('suppliers', sup3::text, 'admin_starter', 'Supplier Starter 1'),
  ('suppliers', sup4::text, 'admin_starter', 'Supplier Starter 2'),
  ('suppliers', sup5::text, 'admin_starter', 'Supplier Starter 3'),
  ('inventory_items', inv1::text, 'demo', 'Inventory Demo 1'),
  ('inventory_items', inv2::text, 'demo', 'Inventory Demo 2'),
  ('inventory_items', inv3::text, 'admin_starter', 'Inventory Starter 1'),
  ('inventory_items', inv4::text, 'admin_starter', 'Inventory Starter 2'),
  ('inventory_items', inv5::text, 'admin_starter', 'Inventory Starter 3'),
  ('purchase_requests', '10000000-0000-4000-a500-000000000001', 'demo', 'PO Demo 1'),
  ('purchase_requests', '10000000-0000-4000-a500-000000000002', 'demo', 'PO Demo 2'),
  ('purchase_requests', '10000000-0000-4000-a500-000000000003', 'admin_starter', 'PO Starter 1'),
  ('purchase_requests', '10000000-0000-4000-a500-000000000004', 'admin_starter', 'PO Starter 2'),
  ('purchase_requests', '10000000-0000-4000-a500-000000000005', 'admin_starter', 'PO Starter 3'),
  ('stock_movements', '10000000-0000-4000-a600-000000000001', 'demo', 'Stock move Demo 1'),
  ('stock_movements', '10000000-0000-4000-a600-000000000002', 'demo', 'Stock move Demo 2'),
  ('stock_movements', '10000000-0000-4000-a600-000000000003', 'admin_starter', 'Stock move Starter 1'),
  ('stock_movements', '10000000-0000-4000-a600-000000000004', 'admin_starter', 'Stock move Starter 2'),
  ('stock_movements', '10000000-0000-4000-a600-000000000005', 'admin_starter', 'Stock move Starter 3'),
  ('waste_logs', '10000000-0000-4000-a700-000000000001', 'demo', 'Waste Demo 1'),
  ('waste_logs', '10000000-0000-4000-a700-000000000002', 'demo', 'Waste Demo 2'),
  ('waste_logs', '10000000-0000-4000-a700-000000000003', 'admin_starter', 'Waste Starter 1'),
  ('waste_logs', '10000000-0000-4000-a700-000000000004', 'admin_starter', 'Waste Starter 2'),
  ('waste_logs', '10000000-0000-4000-a700-000000000005', 'admin_starter', 'Waste Starter 3'),
  ('restaurant_offers', '10000000-0000-4000-a800-000000000001', 'demo', 'Offer Demo 1'),
  ('restaurant_offers', '10000000-0000-4000-a800-000000000002', 'demo', 'Offer Demo 2'),
  ('restaurant_offers', '10000000-0000-4000-a800-000000000003', 'admin_starter', 'Offer Starter 1'),
  ('restaurant_offers', '10000000-0000-4000-a800-000000000004', 'admin_starter', 'Offer Starter 2'),
  ('restaurant_offers', '10000000-0000-4000-a800-000000000005', 'admin_starter', 'Offer Starter 3'),
  ('restaurant_incidents', '10000000-0000-4000-a900-000000000001', 'demo', 'Incident Demo 1'),
  ('restaurant_incidents', '10000000-0000-4000-a900-000000000002', 'demo', 'Incident Demo 2'),
  ('restaurant_incidents', '10000000-0000-4000-a900-000000000003', 'admin_starter', 'Incident Starter 1'),
  ('restaurant_incidents', '10000000-0000-4000-a900-000000000004', 'admin_starter', 'Incident Starter 2'),
  ('restaurant_incidents', '10000000-0000-4000-a900-000000000005', 'admin_starter', 'Incident Starter 3'),
  ('restaurant_import_jobs', '10000000-0000-4000-aa00-000000000001', 'demo', 'Import Demo 1'),
  ('restaurant_import_jobs', '10000000-0000-4000-aa00-000000000002', 'demo', 'Import Demo 2'),
  ('restaurant_import_jobs', '10000000-0000-4000-aa00-000000000003', 'admin_starter', 'Import Starter 1'),
  ('restaurant_import_jobs', '10000000-0000-4000-aa00-000000000004', 'admin_starter', 'Import Starter 2'),
  ('restaurant_import_jobs', '10000000-0000-4000-aa00-000000000005', 'admin_starter', 'Import Starter 3'),
  ('platform_settings', 'demo_showcase_banner', 'demo', 'Setting Demo 1'),
  ('platform_settings', 'demo_feature_flags', 'demo', 'Setting Demo 2'),
  ('platform_settings', 'property_categories', 'admin_starter', 'Setting Starter 1'),
  ('platform_settings', 'membership_tier_configs', 'admin_starter', 'Setting Starter 2'),
  ('platform_settings', 'restora_governance_defaults', 'admin_starter', 'Setting Starter 3')
  ON CONFLICT (table_name, record_id) DO NOTHING;

  -- Register the 5 auto-created booking_events into seed_manifest
  INSERT INTO public.seed_manifest (table_name, record_id, seed_origin, description)
  SELECT
    'booking_events',
    be.id::text,
    CASE WHEN be.reservation_id IN (bk1, bk2) THEN 'demo' ELSE 'admin_starter' END,
    'Auto-logged booking lifecycle event for seeded reservation'
  FROM public.booking_events be
  WHERE be.reservation_id IN (bk1, bk2, bk3, bk4, bk5)
  ON CONFLICT (table_name, record_id) DO NOTHING;
END $$;
