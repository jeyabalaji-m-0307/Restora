// ============================================================================
// Supabase Edge Function: create-staff-user
// Uses SUPABASE_SERVICE_ROLE_KEY strictly server-side to provision a staff login
// and link the user to an owner's restaurant.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

interface CreateStaffPayload {
  restaurant_id: string;
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  staff_role: 'manager' | 'host' | 'waiter' | 'kitchen';
  permissions?: Record<string, boolean>;
  table_ids?: string[];
}

const VALID_STAFF_ROLES = new Set(['manager', 'host', 'waiter', 'kitchen']);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server environment is misconfigured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse(req, { error: 'Missing authorization header.' }, 401);
    }

    // Verify caller identity using anon client with caller JWT
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse(req, { error: 'Invalid or expired session.' }, 401);
    }

    const payload = (await req.json()) as Partial<CreateStaffPayload>;
    if (
      !payload.restaurant_id ||
      !payload.email ||
      !payload.password ||
      !payload.full_name ||
      !payload.staff_role ||
      !VALID_STAFF_ROLES.has(payload.staff_role)
    ) {
      return jsonResponse(req, { error: 'Missing or invalid staff fields.' }, 400);
    }

    if (payload.password.length < 8) {
      return jsonResponse(req, { error: 'Temporary password must be at least 8 characters.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Enforce server-side authorization: caller must be super_admin OR owner of restaurant_id
    const [{ data: callerProfile }, { data: restaurant }] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, role, is_active')
        .eq('id', userData.user.id)
        .single(),
      adminClient
        .from('restaurants')
        .select('id, owner_id, name')
        .eq('id', payload.restaurant_id)
        .single(),
    ]);

    if (!callerProfile || !callerProfile.is_active) {
      return jsonResponse(req, { error: 'Account is inactive.' }, 403);
    }

    if (!restaurant) {
      return jsonResponse(req, { error: 'Restaurant not found.' }, 404);
    }

    const isSuperAdmin = callerProfile.role === 'super_admin';
    const isOwner = restaurant.owner_id === callerProfile.id;
    if (!isSuperAdmin && !isOwner) {
      return jsonResponse(
        req,
        { error: 'Only the restaurant owner or a super admin can create staff accounts.' },
        403
      );
    }

    // Create auth user server-side
    const normalizedEmail = payload.email.trim().toLowerCase();
    const { data: createdAuth, error: createAuthError } =
      await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password: payload.password,
        email_confirm: true,
        user_metadata: {
          full_name: payload.full_name.trim(),
        },
      });

    if (createAuthError || !createdAuth.user) {
      return jsonResponse(
        req,
        { error: createAuthError?.message ?? 'Could not create auth account.' },
        400
      );
    }

    const newUserId = createdAuth.user.id;

    // Ensure profile has restaurant_staff role (never self-assigned by client)
    const { error: profileError } = await adminClient.from('profiles').upsert({
      id: newUserId,
      email: normalizedEmail,
      full_name: payload.full_name.trim(),
      phone: payload.phone?.trim() || null,
      role: 'restaurant_staff',
      is_active: true,
    });

    if (profileError) {
      await adminClient.auth.admin.deleteUser(newUserId);
      return jsonResponse(req, { error: profileError.message }, 500);
    }

    // Link staff record to the restaurant
    const { data: staffRow, error: staffError } = await adminClient
      .from('restaurant_staff')
      .insert({
        restaurant_id: restaurant.id,
        user_id: newUserId,
        staff_role: payload.staff_role,
        permissions: payload.permissions ?? {
          manage_orders: true,
          manage_reservations: true,
          manage_service_requests: true,
        },
        is_active: true,
      })
      .select('id, restaurant_id, user_id, staff_role, permissions, is_active, created_at')
      .single();

    if (staffError || !staffRow) {
      await adminClient.auth.admin.deleteUser(newUserId);
      return jsonResponse(req, { error: staffError?.message ?? 'Failed to link staff record.' }, 500);
    }

    // Optional initial table assignments scoped strictly to this restaurant
    if (Array.isArray(payload.table_ids) && payload.table_ids.length > 0) {
      const { data: validTables } = await adminClient
        .from('restaurant_tables')
        .select('id')
        .eq('restaurant_id', restaurant.id)
        .in('id', payload.table_ids);

      if (validTables && validTables.length > 0) {
        const validIds = validTables.map((t) => t.id);
        await adminClient
          .from('table_assignments')
          .update({ is_active: false })
          .eq('restaurant_id', restaurant.id)
          .in('table_id', validIds)
          .eq('is_active', true);

        await adminClient.from('table_assignments').insert(
          validIds.map((tableId) => ({
            restaurant_id: restaurant.id,
            table_id: tableId,
            staff_id: staffRow.id,
            is_active: true,
          }))
        );
      }
    }

    return jsonResponse(req, {
      staff: staffRow,
      email: normalizedEmail,
      full_name: payload.full_name.trim(),
    }, 201);
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
