// ============================================================================
// Supabase Edge Function: delete-customer-data (DPDP Act Compliance Workflow)
// Allows an authenticated user to:
//   1. Export all their persisted RESTORA data (JSON portability).
//   2. Submit a formal DPDP deletion / anonymization request, removing non-ledger
//      preferences/saved items and logging the audit trail while preserving
//      statutory GST payment invoices as required by Indian tax law.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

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
      return jsonResponse(req, { error: 'Server environment misconfigured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse(req, { error: 'Authentication required.' }, 401);
    }

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser();
    if (userErr || !userData.user) {
      return jsonResponse(req, { error: 'Invalid or expired session.' }, 401);
    }

    const userId = userData.user.id;
    const body = (await req.json()) as {
      action: 'export' | 'request_deletion';
      reason?: string;
    };

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (body.action === 'export') {
      const [
        { data: profile },
        { data: addresses },
        { data: preferences },
        { data: savedRestaurants },
        { data: reservations },
        { data: orders },
        { data: payments },
      ] = await Promise.all([
        adminClient.from('profiles').select('*').eq('id', userId).maybeSingle(),
        adminClient.from('user_addresses').select('*').eq('profile_id', userId),
        adminClient.from('customer_preferences').select('*').eq('profile_id', userId).maybeSingle(),
        adminClient.from('saved_restaurants').select('*').eq('profile_id', userId),
        adminClient.from('reservations').select('*').eq('customer_profile_id', userId),
        adminClient.from('orders').select('*, order_items(*)').eq('customer_profile_id', userId),
        adminClient.from('payments').select('*').eq('customer_profile_id', userId),
      ]);

      await adminClient.rpc('log_audit_event', {
        p_action: 'dpdp.data_export',
        p_entity_type: 'profiles',
        p_entity_id: userId,
        p_metadata: { email: userData.user.email ?? null },
      });

      return jsonResponse(req, {
        exported_at: new Date().toISOString(),
        data: {
          profile,
          addresses: addresses ?? [],
          preferences,
          saved_restaurants: savedRestaurants ?? [],
          reservations: reservations ?? [],
          orders: orders ?? [],
          payments: payments ?? [],
        },
      });
    }

    if (body.action === 'request_deletion') {
      // Remove optional customer personalization tables immediately
      await Promise.all([
        adminClient.from('saved_restaurants').delete().eq('profile_id', userId),
        adminClient.from('saved_hotels').delete().eq('profile_id', userId),
        adminClient.from('user_addresses').delete().eq('profile_id', userId),
        adminClient.from('customer_preferences').delete().eq('profile_id', userId),
      ]);

      const { data: reqRow, error: insErr } = await adminClient
        .from('data_deletion_requests')
        .insert({
          profile_id: userId,
          email: userData.user.email ?? 'unknown',
          reason: body.reason ?? 'Customer requested deletion under DPDP Act.',
          status: 'pending',
        })
        .select('*')
        .single();

      if (insErr) {
        return jsonResponse(req, { error: insErr.message }, 500);
      }

      await adminClient.rpc('log_audit_event', {
        p_action: 'dpdp.deletion_requested',
        p_entity_type: 'data_deletion_requests',
        p_entity_id: reqRow.id,
        p_metadata: { cleared_personalization: true },
      });

      return jsonResponse(req, {
        deletion_request: reqRow,
        note:
          'Personalization, saved venues, and saved addresses have been erased. Statutory GST/payment ledger records are retained as required by Indian tax law while account closure is processed.',
      });
    }

    return jsonResponse(req, { error: 'Unsupported action. Use export or request_deletion.' }, 400);
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected DPDP handler error.' },
      500
    );
  }
});
