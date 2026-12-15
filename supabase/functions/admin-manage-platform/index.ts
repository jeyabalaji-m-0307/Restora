// ============================================================================
// Supabase Edge Function: admin-manage-platform
// Enforces super_admin verification server-side for restaurant approvals,
// rejections, and user role/status governance.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

type AdminAction =
  | {
      action: 'review_restaurant';
      restaurant_id: string;
      decision: 'approved' | 'rejected' | 'suspended';
      rejection_reason?: string;
    }
  | {
      action: 'update_user';
      target_user_id: string;
      role?: 'super_admin' | 'restaurant_owner' | 'restaurant_staff' | 'customer';
      is_active?: boolean;
    };

const VALID_ROLES = new Set(['super_admin', 'restaurant_owner', 'restaurant_staff', 'customer']);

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

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse(req, { error: 'Invalid or expired session.' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Strict server-side Super Admin verification
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('id, role, is_active')
      .eq('id', userData.user.id)
      .single();

    if (!callerProfile || callerProfile.role !== 'super_admin' || !callerProfile.is_active) {
      return jsonResponse(req, { error: 'Super Admin privileges required.' }, 403);
    }

    const body = (await req.json()) as AdminAction;

    if (body.action === 'review_restaurant') {
      if (!body.restaurant_id || !['approved', 'rejected', 'suspended'].includes(body.decision)) {
        return jsonResponse(req, { error: 'Invalid restaurant review payload.' }, 400);
      }

      const { data: restaurant, error: updateErr } = await adminClient
        .from('restaurants')
        .update({
          status: body.decision,
          approved_at: body.decision === 'approved' ? new Date().toISOString() : null,
          approved_by: callerProfile.id,
          rejection_reason: body.decision === 'approved' ? null : body.rejection_reason?.trim() || null,
        })
        .eq('id', body.restaurant_id)
        .select('id, name, owner_id, status')
        .single();

      if (updateErr || !restaurant) {
        return jsonResponse(req, { error: updateErr?.message ?? 'Restaurant not found.' }, 400);
      }

      // Promote applicant profile to restaurant_owner upon approval (if currently customer)
      if (body.decision === 'approved') {
        await adminClient
          .from('profiles')
          .update({ role: 'restaurant_owner' })
          .eq('id', restaurant.owner_id)
          .eq('role', 'customer');
      }

      await adminClient.from('notifications').insert({
        user_id: restaurant.owner_id,
        restaurant_id: restaurant.id,
        type: 'approval',
        title: `Restaurant ${body.decision}`,
        message:
          body.decision === 'approved'
            ? `${restaurant.name} is now approved and live on RESTORA.`
            : `${restaurant.name} status changed to ${body.decision}.${body.rejection_reason ? ` Note: ${body.rejection_reason}` : ''}`,
        metadata: { restaurant_id: restaurant.id, status: body.decision },
      });

      return jsonResponse(req, { restaurant });
    }

    if (body.action === 'update_user') {
      if (!body.target_user_id) {
        return jsonResponse(req, { error: 'target_user_id is required.' }, 400);
      }
      if (body.target_user_id === callerProfile.id && body.is_active === false) {
        return jsonResponse(req, { error: 'Super Admins cannot deactivate their own account.' }, 400);
      }

      const updates: Record<string, unknown> = {};
      if (body.role) {
        if (!VALID_ROLES.has(body.role)) {
          return jsonResponse(req, { error: 'Invalid role.' }, 400);
        }
        updates.role = body.role;
      }
      if (typeof body.is_active === 'boolean') {
        updates.is_active = body.is_active;
      }

      const { data: updatedProfile, error: profErr } = await adminClient
        .from('profiles')
        .update(updates)
        .eq('id', body.target_user_id)
        .select('id, email, full_name, role, is_active, created_at')
        .single();

      if (profErr || !updatedProfile) {
        return jsonResponse(req, { error: profErr?.message ?? 'Profile not found.' }, 400);
      }

      return jsonResponse(req, { profile: updatedProfile });
    }

    return jsonResponse(req, { error: 'Unsupported action.' }, 400);
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
