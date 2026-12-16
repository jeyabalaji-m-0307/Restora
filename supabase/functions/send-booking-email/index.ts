// ============================================================================
// Supabase Edge Function: send-booking-email
// Sends transactional RESTORA booking confirmation / request-ack / cancellation
// emails via Resend with strict idempotency & audit logging in public.email_logs.
// Never exposes API keys to the browser; reports blocked_missing_provider
// honestly if RESEND_API_KEY is not configured in Supabase secrets.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

function buildCorsHeaders(req: Request): Record<string, string> {
  const configuredOrigin = Deno.env.get('ALLOWED_ORIGIN')?.trim();
  const requestOrigin = req.headers.get('Origin') ?? '';
  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://restora-8a4b9.web.app',
    'https://restora-8a4b9.firebaseapp.com',
    'https://www.restora.in',
  ]);
  if (configuredOrigin) {
    for (const origin of configuredOrigin.split(',')) {
      const trimmed = origin.trim();
      if (trimmed) allowedOrigins.add(trimmed);
    }
  }
  const resolvedOrigin = allowedOrigins.has(requestOrigin)
    ? requestOrigin
    : 'https://restora-8a4b9.web.app';
  return {
    'Access-Control-Allow-Origin': resolvedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function respondJson(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
  });
}

function escapeHtml(raw: string | null | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDirectionsUrl(rest: {
  name: string;
  address: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
}): string {
  if (
    typeof rest.latitude === 'number' &&
    typeof rest.longitude === 'number' &&
    Number.isFinite(rest.latitude) &&
    Number.isFinite(rest.longitude) &&
    !(rest.latitude === 0 && rest.longitude === 0)
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${rest.latitude},${rest.longitude}`
    )}`;
  }
  const dest = [rest.name, rest.address, rest.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

function buildBookingEmailHtml(params: {
  templateType: 'booking_confirmation' | 'booking_request_ack' | 'booking_cancellation';
  guestName: string;
  bookingCode: string;
  restaurantName: string;
  address: string;
  contactPhone: string;
  bookingDate: string;
  bookingTime: string;
  partySize: number;
  tableNumber: string;
  specialRequests: string;
  bookingStatus: string;
  paymentStatus: string;
  directionsUrl: string;
  manageUrl: string;
}): string {
  const headline =
    params.templateType === 'booking_confirmation'
      ? 'Your Table Reservation Is Confirmed'
      : params.templateType === 'booking_cancellation'
      ? 'Reservation Cancelled'
      : 'Reservation Request Received';

  const statusColor =
    params.templateType === 'booking_confirmation'
      ? '#166534'
      : params.templateType === 'booking_cancellation'
      ? '#9E3A33'
      : '#6F4E37';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0;padding:24px;background:#F4F1F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2C1E15;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #E5E4E2;box-shadow:0 12px 32px rgba(44,30,21,0.08);">
      <div style="background:linear-gradient(135deg,#6F4E37,#4A3323);padding:28px 32px;color:#ffffff;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#E6E0F0;font-weight:700;">RESTORA · Where Dining Meets Digital.</p>
        <h1 style="margin:8px 0 0;font-size:24px;font-weight:800;">${escapeHtml(headline)}</h1>
      </div>
      <div style="padding:28px 32px;">
        <p style="margin:0 0 16px;font-size:15px;">Dear <strong>${escapeHtml(params.guestName)}</strong>,</p>
        <p style="margin:0 0 20px;font-size:14px;color:#5A4639;line-height:1.6;">
          Here are your verified booking details for <strong>${escapeHtml(params.restaurantName)}</strong>:
        </p>

        <div style="background:#FAF8FC;border:1px solid #E6E0F0;border-radius:14px;padding:18px 20px;margin-bottom:20px;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr><td style="padding:6px 0;color:#6E5A4F;">Booking Reference</td><td style="padding:6px 0;font-weight:800;text-align:right;font-family:monospace;">${escapeHtml(params.bookingCode)}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Property &amp; Venue</td><td style="padding:6px 0;font-weight:700;text-align:right;">${escapeHtml(params.restaurantName)}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Address</td><td style="padding:6px 0;text-align:right;">${escapeHtml(params.address)}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Date &amp; Time</td><td style="padding:6px 0;font-weight:700;text-align:right;">${escapeHtml(params.bookingDate)} · ${escapeHtml(params.bookingTime)}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Guests</td><td style="padding:6px 0;font-weight:700;text-align:right;">${params.partySize}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Assigned Table</td><td style="padding:6px 0;font-weight:700;text-align:right;">${escapeHtml(params.tableNumber)}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Booking Status</td><td style="padding:6px 0;font-weight:800;text-align:right;color:${statusColor};">${escapeHtml(params.bookingStatus.toUpperCase())}</td></tr>
            <tr><td style="padding:6px 0;color:#6E5A4F;">Payment Status</td><td style="padding:6px 0;font-weight:700;text-align:right;">${escapeHtml(params.paymentStatus)}</td></tr>
            ${params.specialRequests ? `<tr><td style="padding:6px 0;color:#6E5A4F;">Special Requests</td><td style="padding:6px 0;text-align:right;">${escapeHtml(params.specialRequests)}</td></tr>` : ''}
            ${params.contactPhone ? `<tr><td style="padding:6px 0;color:#6E5A4F;">Venue Contact</td><td style="padding:6px 0;text-align:right;">${escapeHtml(params.contactPhone)}</td></tr>` : ''}
          </table>
        </div>

        <div style="text-align:center;margin:24px 0;">
          <a href="${escapeHtml(params.directionsUrl)}" style="display:inline-block;padding:12px 22px;background:#6F4E37;color:#ffffff;text-decoration:none;border-radius:12px;font-weight:700;font-size:13px;margin:0 6px 8px;">Get Directions (Google Maps)</a>
          <a href="${escapeHtml(params.manageUrl)}" style="display:inline-block;padding:12px 22px;background:#E6E0F0;color:#4A3323;text-decoration:none;border-radius:12px;font-weight:700;font-size:13px;margin:0 6px 8px;">Manage / Cancel Booking</a>
        </div>

        <p style="margin:18px 0 0;font-size:11px;color:#827065;line-height:1.5;">
          Modifications or cancellations are supported up to 2 hours prior to seating through your RESTORA Bookings dashboard.
        </p>
      </div>
    </div>
  </body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return respondJson(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim();
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL')?.trim() || 'RESTORA <onboarding@resend.dev>';

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return respondJson(req, { error: 'Server environment is misconfigured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return respondJson(req, { error: 'Authentication required.' }, 401);
    }

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await callerClient.auth.getUser();
    if (userErr || !userData.user) {
      return respondJson(req, { error: 'Invalid or expired session.' }, 401);
    }

    const body = (await req.json()) as {
      reservation_id?: string;
      template_type?: 'booking_confirmation' | 'booking_request_ack' | 'booking_cancellation';
    };

    if (!body.reservation_id) {
      return respondJson(req, { error: 'reservation_id is required.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: reservation, error: resErr } = await adminClient
      .from('reservations')
      .select(`
        id, booking_code, restaurant_id, table_id, customer_profile_id,
        guest_name, guest_email, guest_phone, party_size, reservation_date,
        start_time, status, special_requests
      `)
      .eq('id', body.reservation_id)
      .single();

    if (resErr || !reservation) {
      return respondJson(req, { error: 'Reservation not found.' }, 404);
    }

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('id, role')
      .eq('id', userData.user.id)
      .single();

    const { data: restRow } = await adminClient
      .from('restaurants')
      .select('id, owner_id, name, address, city, state, phone, email, latitude, longitude')
      .eq('id', reservation.restaurant_id)
      .single();

    let isAuthorized =
      callerProfile?.role === 'super_admin' ||
      reservation.customer_profile_id === userData.user.id ||
      restRow?.owner_id === userData.user.id;

    if (!isAuthorized) {
      const { data: staffRow } = await adminClient
        .from('restaurant_staff')
        .select('id')
        .eq('restaurant_id', reservation.restaurant_id)
        .eq('user_id', userData.user.id)
        .eq('is_active', true)
        .maybeSingle();
      isAuthorized = Boolean(staffRow);
    }

    if (!isAuthorized) {
      return respondJson(req, { error: 'Forbidden to dispatch email for this reservation.' }, 403);
    }

    const resolvedTemplate: 'booking_confirmation' | 'booking_request_ack' | 'booking_cancellation' =
      body.template_type ??
      (reservation.status === 'confirmed'
        ? 'booking_confirmation'
        : reservation.status === 'cancelled' || reservation.status === 'rejected'
        ? 'booking_cancellation'
        : 'booking_request_ack');

    const idempotencyKey = `booking:${reservation.id}:${resolvedTemplate}`;
    const { data: existingLog } = await adminClient
      .from('email_logs')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existingLog && existingLog.delivery_status === 'sent') {
      return respondJson(req, {
        sent: true,
        already_sent: true,
        email_log: existingLog,
      });
    }

    const [{ data: tableRow }, { data: payRow }] = await Promise.all([
      adminClient
        .from('restaurant_tables')
        .select('table_number')
        .eq('id', reservation.table_id)
        .maybeSingle(),
      adminClient
        .from('payments')
        .select('status')
        .eq('reservation_id', reservation.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const venueName = restRow?.name ?? 'RESTORA Partner Dining';
    const fullAddress = [restRow?.address, restRow?.city, restRow?.state].filter(Boolean).join(', ');
    const directionsUrl = buildDirectionsUrl({
      name: venueName,
      address: restRow?.address ?? null,
      city: restRow?.city ?? '',
      latitude: typeof restRow?.latitude === 'number' ? restRow.latitude : null,
      longitude: typeof restRow?.longitude === 'number' ? restRow.longitude : null,
    });
    const manageUrl = `https://restora-8a4b9.web.app/my-bookings?booking=${reservation.id}`;

    const subject =
      resolvedTemplate === 'booking_confirmation'
        ? 'RESTORA | Your Table Reservation is Confirmed!'
        : resolvedTemplate === 'booking_cancellation'
        ? 'RESTORA | Reservation Cancellation Update'
        : 'RESTORA | Reservation Request Received';

    const html = buildBookingEmailHtml({
      templateType: resolvedTemplate,
      guestName: reservation.guest_name,
      bookingCode: reservation.booking_code,
      restaurantName: venueName,
      address: fullAddress || venueName,
      contactPhone: restRow?.phone ?? '',
      bookingDate: String(reservation.reservation_date),
      bookingTime: String(reservation.start_time).slice(0, 5),
      partySize: Number(reservation.party_size),
      tableNumber: tableRow?.table_number ?? 'Assigned at arrival',
      specialRequests: reservation.special_requests ?? '',
      bookingStatus: String(reservation.status),
      paymentStatus: payRow?.status ? String(payRow.status).toUpperCase() : 'PAY AT VENUE / PENDING',
      directionsUrl,
      manageUrl,
    });

    if (!resendApiKey) {
      const reason = 'RESEND_API_KEY secret is not configured in Supabase Edge Function secrets.';
      const { data: logRow } = await adminClient
        .from('email_logs')
        .upsert(
          {
            recipient_email: reservation.guest_email,
            booking_id: reservation.id,
            template_type: resolvedTemplate,
            idempotency_key: idempotencyKey,
            provider: 'resend',
            delivery_status: 'blocked_missing_provider',
            attempt_count: (existingLog?.attempt_count ?? 0) + 1,
            failure_reason: reason,
          },
          { onConflict: 'idempotency_key' }
        )
        .select('*')
        .single();

      return respondJson(req, {
        sent: false,
        status: 'blocked_missing_provider',
        error: reason,
        email_log: logRow,
      });
    }

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [reservation.guest_email],
        subject,
        html,
      }),
    });

    const resendJson = (await emailRes.json()) as { id?: string; message?: string };

    if (!emailRes.ok) {
      const errMsg = resendJson.message ?? `Email provider returned HTTP ${emailRes.status}`;
      const { data: failedLog } = await adminClient
        .from('email_logs')
        .upsert(
          {
            recipient_email: reservation.guest_email,
            booking_id: reservation.id,
            template_type: resolvedTemplate,
            idempotency_key: idempotencyKey,
            provider: 'resend',
            delivery_status: 'failed',
            attempt_count: (existingLog?.attempt_count ?? 0) + 1,
            failure_reason: errMsg,
          },
          { onConflict: 'idempotency_key' }
        )
        .select('*')
        .single();

      return respondJson(req, {
        sent: false,
        status: 'failed',
        error: errMsg,
        email_log: failedLog,
      });
    }

    const { data: sentLog } = await adminClient
      .from('email_logs')
      .upsert(
        {
          recipient_email: reservation.guest_email,
          booking_id: reservation.id,
          template_type: resolvedTemplate,
          idempotency_key: idempotencyKey,
          provider: 'resend',
          provider_message_id: resendJson.id ?? null,
          delivery_status: 'sent',
          attempt_count: (existingLog?.attempt_count ?? 0) + 1,
          sent_at: new Date().toISOString(),
          failure_reason: null,
        },
        { onConflict: 'idempotency_key' }
      )
      .select('*')
      .single();

    return respondJson(req, {
      sent: true,
      status: 'sent',
      provider_message_id: resendJson.id ?? null,
      email_log: sentLog,
    });
  } catch (err) {
    return respondJson(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
