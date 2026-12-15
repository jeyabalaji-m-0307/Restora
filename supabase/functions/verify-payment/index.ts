// ============================================================================
// Supabase Edge Function: verify-payment (Razorpay Signature Verification)
// Verifies HMAC-SHA256(razorpay_order_id|razorpay_payment_id, RAZORPAY_KEY_SECRET)
// server-side before marking payments and orders as paid.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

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
    const razorpaySecret = Deno.env.get('RAZORPAY_KEY_SECRET')?.trim();

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server environment misconfigured.' }, 500);
    }
    if (!razorpaySecret) {
      return jsonResponse(req, { error: 'RAZORPAY_KEY_SECRET is not configured.' }, 503);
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

    const body = (await req.json()) as {
      payment_id?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    if (!body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
      return jsonResponse(req, { error: 'Missing Razorpay verification parameters.' }, 400);
    }

    const expectedSig = await hmacSha256Hex(
      razorpaySecret,
      `${body.razorpay_order_id}|${body.razorpay_payment_id}`
    );

    if (expectedSig !== body.razorpay_signature) {
      return jsonResponse(req, { error: 'Invalid payment signature.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const invoiceNumber = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomUUID()
      .slice(0, 5)
      .toUpperCase()}`;
    const nowIso = new Date().toISOString();

    const { data: paymentRow, error: payErr } = await adminClient
      .from('payments')
      .update({
        gateway_payment_id: body.razorpay_payment_id,
        gateway_signature_verified: true,
        status: 'paid',
        invoice_number: invoiceNumber,
        paid_at: nowIso,
      })
      .eq('gateway_order_id', body.razorpay_order_id)
      .eq('customer_profile_id', userData.user.id)
      .select('*')
      .single();

    if (payErr || !paymentRow) {
      return jsonResponse(req, { error: payErr?.message ?? 'Payment record not found.' }, 404);
    }

    if (paymentRow.order_id) {
      await adminClient
        .from('orders')
        .update({
          payment_status: 'paid',
          paid_at: nowIso,
          invoice_number: invoiceNumber,
        })
        .eq('id', paymentRow.order_id);
    }

    if (paymentRow.reservation_id) {
      await adminClient
        .from('reservations')
        .update({ status: 'confirmed' })
        .eq('id', paymentRow.reservation_id)
        .eq('status', 'pending');
    }

    return jsonResponse(req, { verified: true, payment: paymentRow, invoice_number: invoiceNumber });
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected verification error.' },
      500
    );
  }
});
