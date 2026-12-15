// ============================================================================
// Supabase Edge Function: payment-webhook (Razorpay Webhook Verification)
// Verifies x-razorpay-signature against RAZORPAY_WEBHOOK_SECRET and reconciles
// captured, failed, and refunded payment events idempotently.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

async function hmacSha256Hex(secret: string, rawBody: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')?.trim();

    if (!supabaseUrl || !serviceRoleKey || !webhookSecret) {
      return new Response(JSON.stringify({ error: 'Webhook secret not configured.' }), { status: 503 });
    }

    const signature = req.headers.get('x-razorpay-signature')?.trim();
    const rawBody = await req.text();
    if (!signature) {
      return new Response(JSON.stringify({ error: 'Missing webhook signature.' }), { status: 401 });
    }

    const expected = await hmacSha256Hex(webhookSecret, rawBody);
    if (expected !== signature) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature.' }), { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string; method?: string } };
        refund?: { entity?: { id?: string; payment_id?: string; amount?: number } };
      };
    };

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const paymentEntity = event.payload?.payment?.entity;
    if (event.event === 'payment.captured' && paymentEntity?.order_id) {
      const nowIso = new Date().toISOString();
      const { data: updated } = await adminClient
        .from('payments')
        .update({
          status: 'paid',
          gateway_payment_id: paymentEntity.id ?? null,
          gateway_signature_verified: true,
          method: paymentEntity.method ?? 'upi',
          paid_at: nowIso,
        })
        .eq('gateway_order_id', paymentEntity.order_id)
        .select('id, order_id, reservation_id')
        .maybeSingle();

      if (updated?.order_id) {
        await adminClient
          .from('orders')
          .update({ payment_status: 'paid', paid_at: nowIso })
          .eq('id', updated.order_id);
      }
    } else if (event.event === 'payment.failed' && paymentEntity?.order_id) {
      await adminClient
        .from('payments')
        .update({ status: 'failed', gateway_payment_id: paymentEntity.id ?? null })
        .eq('gateway_order_id', paymentEntity.order_id);
    } else if (event.event === 'refund.processed' && event.payload?.refund?.entity?.payment_id) {
      const refEnt = event.payload.refund.entity;
      const { data: payRow } = await adminClient
        .from('payments')
        .update({ status: 'refunded' })
        .eq('gateway_payment_id', refEnt.payment_id)
        .select('id, order_id')
        .maybeSingle();

      if (payRow?.order_id) {
        await adminClient.from('orders').update({ payment_status: 'refunded' }).eq('id', payRow.order_id);
      }
      if (payRow?.id) {
        await adminClient
          .from('refunds')
          .update({ status: 'refunded', gateway_refund_id: refEnt.id ?? null })
          .eq('payment_id', payRow.id);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Webhook error.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
