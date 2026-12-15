-- ============================================================================
-- RESTORA Migration 006: QR Digital Menu, Ordering & Service Request RPCs
-- Run Order: 6 of 6
-- Enables secure, least-privilege anonymous guest access via opaque QR tokens
-- ============================================================================

-- 1. Resolve QR token -> restaurant, table, categories, and menu items (no login needed)
CREATE OR REPLACE FUNCTION public.resolve_qr_menu(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_qr public.qr_codes%ROWTYPE;
  v_restaurant jsonb;
  v_table jsonb;
  v_categories jsonb;
  v_items jsonb;
BEGIN
  IF p_token IS NULL OR char_length(trim(p_token)) < 6 THEN
    RAISE EXCEPTION 'Invalid QR menu token.';
  END IF;

  SELECT q.* INTO v_qr
  FROM public.qr_codes q
  JOIN public.restaurants r ON r.id = q.restaurant_id
  JOIN public.restaurant_tables t ON t.id = q.table_id
  WHERE q.token = trim(p_token)
    AND q.is_active = true
    AND r.status = 'approved'
    AND t.is_active = true;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE public.qr_codes
  SET last_scanned_at = timezone('utc', now())
  WHERE id = v_qr.id;

  SELECT jsonb_build_object(
    'id', r.id,
    'slug', r.slug,
    'name', r.name,
    'cuisine', r.cuisine,
    'description', r.description,
    'address', r.address,
    'city', r.city,
    'logo_url', r.logo_url,
    'cover_image_url', r.cover_image_url
  ) INTO v_restaurant
  FROM public.restaurants r
  WHERE r.id = v_qr.restaurant_id;

  SELECT jsonb_build_object(
    'id', t.id,
    'table_number', t.table_number,
    'label', t.label,
    'section', t.section,
    'capacity', t.capacity
  ) INTO v_table
  FROM public.restaurant_tables t
  WHERE t.id = v_qr.table_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'description', c.description,
        'sort_order', c.sort_order
      ) ORDER BY c.sort_order ASC, c.name ASC
    ),
    '[]'::jsonb
  ) INTO v_categories
  FROM public.menu_categories c
  WHERE c.restaurant_id = v_qr.restaurant_id
    AND c.is_active = true;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'category_id', m.category_id,
        'name', m.name,
        'description', m.description,
        'price_cents', m.price_cents,
        'currency', m.currency,
        'image_url', m.image_url,
        'dietary', m.dietary,
        'allergens', m.allergens,
        'is_available', m.is_available,
        'is_featured', m.is_featured
      ) ORDER BY m.sort_order ASC, m.name ASC
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.menu_items m
  WHERE m.restaurant_id = v_qr.restaurant_id;

  RETURN jsonb_build_object(
    'restaurant', v_restaurant,
    'table', v_table,
    'categories', v_categories,
    'items', v_items
  );
END;
$$;

-- 2. Submit table order via QR token (recalculates prices server-side from menu_items)
CREATE OR REPLACE FUNCTION public.submit_qr_order(
  p_token text,
  p_guest_name text,
  p_notes text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_qr public.qr_codes%ROWTYPE;
  v_restaurant public.restaurants%ROWTYPE;
  v_table public.restaurant_tables%ROWTYPE;
  v_assigned_staff_id uuid;
  v_assigned_staff_user_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_subtotal integer := 0;
  v_item jsonb;
  v_menu_item public.menu_items%ROWTYPE;
  v_qty integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your order cart is empty.';
  END IF;

  SELECT q.* INTO v_qr
  FROM public.qr_codes q
  JOIN public.restaurants r ON r.id = q.restaurant_id
  JOIN public.restaurant_tables t ON t.id = q.table_id
  WHERE q.token = trim(p_token)
    AND q.is_active = true
    AND r.status = 'approved'
    AND t.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QR table token is invalid or inactive.';
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants WHERE id = v_qr.restaurant_id;
  SELECT * INTO v_table FROM public.restaurant_tables WHERE id = v_qr.table_id;

  -- Resolve assigned waiter if any
  SELECT ta.staff_id, rs.user_id
  INTO v_assigned_staff_id, v_assigned_staff_user_id
  FROM public.table_assignments ta
  JOIN public.restaurant_staff rs ON rs.id = ta.staff_id
  WHERE ta.table_id = v_qr.table_id AND ta.is_active = true AND rs.is_active = true
  LIMIT 1;

  v_order_number := 'ORD-' || UPPER(SUBSTRING(encode(gen_random_bytes(4), 'hex') FROM 1 FOR 6));

  INSERT INTO public.orders (
    order_number,
    restaurant_id,
    table_id,
    assigned_staff_id,
    customer_profile_id,
    guest_name,
    status,
    payment_status,
    notes
  )
  VALUES (
    v_order_number,
    v_qr.restaurant_id,
    v_qr.table_id,
    v_assigned_staff_id,
    auth.uid(),
    NULLIF(TRIM(COALESCE(p_guest_name, '')), ''),
    'pending',
    'unpaid',
    NULLIF(TRIM(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::integer, 0);
    IF v_qty < 1 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    SELECT * INTO v_menu_item
    FROM public.menu_items
    WHERE id = (v_item->>'menu_item_id')::uuid
      AND restaurant_id = v_qr.restaurant_id
      AND is_available = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One or more menu items are no longer available.';
    END IF;

    INSERT INTO public.order_items (
      order_id,
      menu_item_id,
      item_name,
      unit_price_cents,
      quantity,
      line_total_cents,
      notes
    )
    VALUES (
      v_order_id,
      v_menu_item.id,
      v_menu_item.name,
      v_menu_item.price_cents,
      v_qty,
      v_menu_item.price_cents * v_qty,
      NULLIF(TRIM(COALESCE(v_item->>'notes', '')), '')
    );

    v_subtotal := v_subtotal + (v_menu_item.price_cents * v_qty);
  END LOOP;

  UPDATE public.orders
  SET
    subtotal_cents = v_subtotal,
    tax_cents = 0,
    total_cents = v_subtotal
  WHERE id = v_order_id;

  -- Mark table occupied when an order arrives
  UPDATE public.restaurant_tables
  SET status = 'occupied'
  WHERE id = v_qr.table_id AND status = 'available';

  -- Notify assigned waiter or restaurant owner
  INSERT INTO public.notifications (user_id, restaurant_id, type, title, message, metadata)
  VALUES (
    COALESCE(v_assigned_staff_user_id, v_restaurant.owner_id),
    v_qr.restaurant_id,
    'order',
    format('New QR order %s', v_order_number),
    format('Table %s placed an order (%s items).', v_table.table_number, jsonb_array_length(p_items)),
    jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'table_id', v_qr.table_id)
  );

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_subtotal,
    'status', 'pending'
  );
END;
$$;

-- 3. Submit table service request routed to assigned waiter
CREATE OR REPLACE FUNCTION public.submit_service_request(
  p_token text,
  p_request_type public.service_request_type,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_qr public.qr_codes%ROWTYPE;
  v_restaurant public.restaurants%ROWTYPE;
  v_table public.restaurant_tables%ROWTYPE;
  v_assigned_staff_id uuid;
  v_assigned_staff_user_id uuid;
  v_request_id uuid;
BEGIN
  SELECT q.* INTO v_qr
  FROM public.qr_codes q
  JOIN public.restaurants r ON r.id = q.restaurant_id
  JOIN public.restaurant_tables t ON t.id = q.table_id
  WHERE q.token = trim(p_token)
    AND q.is_active = true
    AND r.status = 'approved'
    AND t.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QR table token is invalid or inactive.';
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants WHERE id = v_qr.restaurant_id;
  SELECT * INTO v_table FROM public.restaurant_tables WHERE id = v_qr.table_id;

  SELECT ta.staff_id, rs.user_id
  INTO v_assigned_staff_id, v_assigned_staff_user_id
  FROM public.table_assignments ta
  JOIN public.restaurant_staff rs ON rs.id = ta.staff_id
  WHERE ta.table_id = v_qr.table_id AND ta.is_active = true AND rs.is_active = true
  LIMIT 1;

  INSERT INTO public.service_requests (
    restaurant_id,
    table_id,
    assigned_staff_id,
    request_type,
    status,
    notes
  )
  VALUES (
    v_qr.restaurant_id,
    v_qr.table_id,
    v_assigned_staff_id,
    p_request_type,
    'open',
    NULLIF(TRIM(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_request_id;

  INSERT INTO public.notifications (user_id, restaurant_id, type, title, message, metadata)
  VALUES (
    COALESCE(v_assigned_staff_user_id, v_restaurant.owner_id),
    v_qr.restaurant_id,
    'service_request',
    format('Table %s service request', v_table.table_number),
    format('Guest requested: %s', replace(p_request_type::text, '_', ' ')),
    jsonb_build_object('service_request_id', v_request_id, 'table_id', v_qr.table_id, 'request_type', p_request_type)
  );

  RETURN jsonb_build_object(
    'service_request_id', v_request_id,
    'status', 'open',
    'routed_to_waiter', v_assigned_staff_id IS NOT NULL
  );
END;
$$;

-- 4. Owner/Admin RPC to generate or rotate an unguessable QR token for a table
CREATE OR REPLACE FUNCTION public.generate_table_qr_token(p_table_id uuid)
RETURNS public.qr_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_table public.restaurant_tables%ROWTYPE;
  v_qr public.qr_codes%ROWTYPE;
  v_token text;
BEGIN
  SELECT * INTO v_table FROM public.restaurant_tables WHERE id = p_table_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Table not found.';
  END IF;

  IF NOT (public.is_restaurant_owner(v_table.restaurant_id) OR public.is_super_admin()) THEN
    RAISE EXCEPTION 'Only the restaurant owner or a super admin can manage table QR codes.';
  END IF;

  v_token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.qr_codes (restaurant_id, table_id, token, is_active)
  VALUES (v_table.restaurant_id, v_table.id, v_token, true)
  ON CONFLICT (table_id)
  DO UPDATE SET
    token = EXCLUDED.token,
    is_active = true,
    updated_at = timezone('utc', now())
  RETURNING * INTO v_qr;

  RETURN v_qr;
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_qr_menu(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_qr_order(text, text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_service_request(text, public.service_request_type, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_table_qr_token(uuid) TO authenticated;
