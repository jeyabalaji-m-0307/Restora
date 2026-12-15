// ============================================================================
// Supabase Edge Function: create-payment-order (Razorpay India)
// Computes final INR subtotal + CGST/SGST/IGST + service charge server-side,
// enforces idempotency, and initiates a Razorpay order when credentials exist.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

interface CreatePaymentOrderPayload {
  order_id?: string;
  reservation_id?: string;
  restaurant_id: string;
  method?: 'upi' | 'upi_qr' | 'card' | 'netbanking' | 'wallet' | 'cash_at_venue' | 'pay_at_counter';
  idempotency_key: string;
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
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')?.trim();
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')?.trim();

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

    const body = (await req.json()) as Partial<CreatePaymentOrderPayload>;
    if (!body.restaurant_id || !body.idempotency_key) {
      return jsonResponse(req, { error: 'restaurant_id and idempotency_key are required.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Idempotency check
    const { data: existingPayment } = await adminClient
      .from('payments')
      .select('*')
      .eq('idempotency_key', body.idempotency_key)
      .maybeSingle();

    if (existingPayment) {
      return jsonResponse(req, {
        payment: existingPayment,
        razorpay_key_id: razorpayKeyId ?? null,
        idempotent_replay: true,
      });
    }

    const { data: restaurant, error: restErr } = await adminClient
      .from('restaurants')
      .select('id, name, cgst_rate, sgst_rate, igst_rate, service_charge_rate, gstin')
      .eq('id', body.restaurant_id)
      .single();

    if (restErr || !restaurant) {
      return jsonResponse(req, { error: 'Restaurant not found.' }, 404);
    }

    // Recalculate authoritative server-side totals from order or reservation cover
    let subtotalCents = 0;
    let cgstCents = 0;
    let sgstCents = 0;
    let igstCents = 0;
    let serviceChargeCents = 0;
    let totalCents = 0;

    if (body.order_id) {
      const { data: orderRow, error: orderErr } = await adminClient
        .from('orders')
        .select('id, subtotal_cents, cgst_cents, sgst_cents, igst_cents, service_charge_cents, total_cents, payment_status')
        .eq('id', body.order_id)
        .eq('restaurant_id', restaurant.id)
        .single();

      if (orderErr || !orderRow) {
        return jsonResponse(req, { error: 'Order not found.' }, 404);
      }
      if (orderRow.payment_status === 'paid') {
        return jsonResponse(req, { error: 'Order is already paid.' }, 409);
      }

      subtotalCents = Number(orderRow.subtotal_cents ?? 0);
      cgstCents = Number(orderRow.cgst_cents ?? 0) || Math.round(subtotalCents * (Number(restaurant.cgst_rate ?? 2.5) / 100));
      sgstCents = Number(orderRow.sgst_cents ?? 0) || Math.round(subtotalCents * (Number(restaurant.sgst_rate ?? 2.5) / 100));
      igstCents = Number(orderRow.igst_cents ?? 0);
      serviceChargeCents = Number(orderRow.service_charge_cents ?? 0);
      totalCents = subtotalCents + cgstCents + sgstCents + igstCents + serviceChargeCents;
    } else if (body.reservation_id) {
      const { data: resRow, error: resErr } = await adminClient
        .from('reservations')
        .select('id, party_size, status')
        .eq('id', body.reservation_id)
        .eq('restaurant_id', restaurant.id)
        .single();

      if (resErr || !resRow) {
        return jsonResponse(req, { error: 'Reservation not found.' }, 404);
      }

      // ₹250 per guest reservation cover deposit (in paise: 25000)
      subtotalCents = Number(resRow.party_size ?? 1) * 25000;
      cgstCents = Math.round(subtotalCents * (Number(restaurant.cgst_rate ?? 2.5) / 100));
      sgstCents = Math.round(subtotalCents * (Number(restaurant.sgst_rate ?? 2.5) / 100));
      totalCents = subtotalCents + cgstCents + sgstCents;
    } else {
      return jsonResponse(req, { error: 'Either order_id or reservation_id is required.' }, 400);
    }

    if (totalCents <= 0) {
      return jsonResponse(req, { error: 'Payable amount must be greater than zero.' }, 400);
    }

    const method = body.method ?? 'upi';
    const isVenueSettlement = method === 'cash_at_venue' || method === 'pay_at_counter';
    const txnRef = `RST-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    if (isVenueSettlement) {
      const { data: paymentRow, error: insErr } = await adminClient
        .from('payments')
        .insert({
          transaction_ref: txnRef,
          idempotency_key: body.idempotency_key,
          order_id: body.order_id ?? null,
          reservation_id: body.reservation_id ?? null,
          restaurant_id: restaurant.id,
          customer_profile_id: userData.user.id,
          gateway: 'venue_settlement',
          method,
          status: 'pending',
          currency: 'INR',
          subtotal_cents: subtotalCents,
          cgst_cents: cgstCents,
          sgst_cents: sgstCents,
          igst_cents: igstCents,
          service_charge_cents: serviceChargeCents,
          total_cents: totalCents,
          receipt_metadata: { gstin: restaurant.gstin ?? null, settlement_mode: method },
        })
        .select('*')
        .single();

      if (insErr) return jsonResponse(req, { error: insErr.message }, 500);
      return jsonResponse(req, { payment: paymentRow, gateway_mode: 'venue_settlement' }, 201);
    }

    // Online gateway requires configured Razorpay server credentials
    if (!razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse(
        req,
        {
          error:
            'Razorpay merchant credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured on Supabase Edge Function secrets yet.',
          code: 'GATEWAY_UNCONFIGURED',
        },
        503
      );
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: totalCents, // Razorpay expects INR in paise (cents)
        currency: 'INR',
        receipt: txnRef,
        notes: {
          restaurant_id: restaurant.id,
          order_id: body.order_id ?? '',
          reservation_id: body.reservation_id ?? '',
          customer_id: userData.user.id,
        },
      }),
    });

    const rzpBody = (await rzpResp.json()) as { id?: string; error?: { description?: string } };
    if (!rzpResp.ok || !rzpBody.id) {
      return jsonResponse(
        req,
        { error: rzpBody.error?.description ?? 'Razorpay order creation failed.' },
        502
      );
    }

    const { data: paymentRow, error: payErr } = await adminClient
      .from('payments')
      .insert({
        transaction_ref: txnRef,
        idempotency_key: body.idempotency_key,
        order_id: body.order_id ?? null,
        reservation_id: body.reservation_id ?? null,
        restaurant_id: restaurant.id,
        customer_profile_id: userData.user.id,
        gateway: 'razorpay',
        gateway_order_id: rzpBody.id,
        method,
        status: 'created',
        currency: 'INR',
        subtotal_cents: subtotalCents,
        cgst_cents: cgstCents,
        sgst_cents: sgstCents,
        igst_cents: igstCents,
        service_charge_cents: serviceChargeCents,
        total_cents: totalCents,
        receipt_metadata: { gstin: restaurant.gstin ?? null, razorpay_order_id: rzpBody.id },
      })
      .select('*')
      .single();

    if (payErr) {
      return jsonResponse(req, { error: payErr.message }, 500);
    }

    return jsonResponse(
      req,
      {
        payment: paymentRow,
        razorpay_order_id: rzpBody.id,
        razorpay_key_id: razorpayKeyId,
        amount_paise: totalCents,
        currency: 'INR',
      },
      201
    );
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected payment initiation error.' },
      500
    );
  }
});
