// ============================================================================
// Supabase Edge Function: restora-ai-chat
// Grounded RESTORA AI Concierge using live Supabase restaurants, menu items,
// Indian locations, and authenticated caller reservations/orders.
// Uses server-side GEMINI_API_KEY when set; otherwise returns an honest,
// strictly database-grounded structured answer without fabricating facts.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';

interface ChatRequestBody {
  message: string;
  city?: string;
  restaurant_id?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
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
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server environment misconfigured.' }, 500);
    }

    const body = (await req.json()) as Partial<ChatRequestBody>;
    const userMessage = String(body.message ?? '').trim();
    if (!userMessage) {
      return jsonResponse(req, { error: 'message is required.' }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Optional authentication check so guests can discover public venues safely,
    // while authenticated customers/owners get their own reservations/orders grounded.
    let callerId: string | null = null;
    let callerRole: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData } = await callerClient.auth.getUser();
      if (userData?.user) {
        callerId = userData.user.id;
        const { data: profileRow } = await adminClient
          .from('profiles')
          .select('role')
          .eq('id', callerId)
          .maybeSingle();
        callerRole = (profileRow?.role as string | undefined) ?? 'customer';
      }
    }

    // Fetch verified approved restaurants from Supabase
    let restQuery = adminClient
      .from('restaurants')
      .select('id, name, cuisine_type, city, state, address, price_tier, rating_avg, review_count, opening_hours, is_open')
      .eq('status', 'approved')
      .limit(15);
    if (body.city) {
      restQuery = restQuery.ilike('city', `%${body.city}%`);
    }
    const { data: restaurants } = await restQuery;

    // Fetch menu items if a restaurant_id is provided or top items otherwise
    let menuQuery = adminClient
      .from('menu_items')
      .select('name, price_cents, is_vegetarian, is_vegan, is_available, restaurant_id')
      .eq('is_available', true)
      .limit(20);
    if (body.restaurant_id) {
      menuQuery = menuQuery.eq('restaurant_id', body.restaurant_id);
    }
    const { data: menuItems } = await menuQuery;

    // If caller is logged in, fetch ONLY their reservations & orders
    let callerReservations: unknown[] = [];
    let callerOrders: unknown[] = [];
    if (callerId) {
      const [{ data: resRows }, { data: ordRows }] = await Promise.all([
        adminClient
          .from('reservations')
          .select('confirmation_code, status, reservation_date, reservation_time, party_size, restaurants(name, city)')
          .eq('customer_profile_id', callerId)
          .order('reservation_date', { ascending: false })
          .limit(5),
        adminClient
          .from('orders')
          .select('order_number, status, payment_status, total_cents, created_at, restaurants(name)')
          .eq('customer_profile_id', callerId)
          .order('created_at', { ascending: false })
          .limit(5),
      ]);
      callerReservations = resRows ?? [];
      callerOrders = ordRows ?? [];
    }

    const dbContext = {
      verified_restaurants: restaurants ?? [],
      available_menu_samples: menuItems ?? [],
      caller_authenticated: Boolean(callerId),
      caller_role: callerRole,
      caller_reservations: callerReservations,
      caller_orders: callerOrders,
    };

    if (!geminiApiKey) {
      // Honest grounded database fallback when GEMINI_API_KEY is not configured
      const restCount = (restaurants ?? []).length;
      const lowerMsg = userMessage.toLowerCase();
      let reply = '';

      if (lowerMsg.includes('booking') || lowerMsg.includes('reservation') || lowerMsg.includes('order')) {
        if (!callerId) {
          reply =
            'Please sign in to view your live reservation or food order status. I cannot access private bookings for unauthenticated guests.';
        } else if (callerReservations.length === 0 && callerOrders.length === 0) {
          reply =
            'You do not have any live reservations or active food orders recorded in Supabase yet.';
        } else {
          reply = `Here is your live RESTORA account summary from Supabase: ${callerReservations.length} recent reservation(s) and ${callerOrders.length} recent order(s). Please check My Bookings or Order Tracking for real-time status.`;
        }
      } else if (restCount === 0) {
        reply =
          'No approved restaurants are currently registered in this environment in Supabase. Restaurant owners can onboard properties through the Restaurant Admin portal.';
      } else {
        const names = (restaurants ?? [])
          .slice(0, 5)
          .map((r) => `${r.name} (${r.city}${r.cuisine_type ? ` · ${r.cuisine_type}` : ''})`)
          .join(', ');
        reply = `Found ${restCount} verified restaurant(s) in RESTORA: ${names}. Use the table selector on a venue page to check live seat availability. (Note: Server-side GEMINI_API_KEY is not configured yet, so responses use direct database grounding.)`;
      }

      return jsonResponse(req, {
        reply,
        provider_mode: 'database_grounded_fallback',
        grounded_restaurant_count: restCount,
      });
    }

    const systemInstruction = [
      'You are RESTORA AI Concierge for an Indian hospitality and dining platform.',
      'STRICT RULES:',
      '1. Ground EVERY fact in the JSON database context provided below.',
      '2. NEVER invent restaurants, menus, prices, ratings, availability, or payment/booking confirmations.',
      '3. If verified_restaurants is empty, explicitly inform the user that no verified restaurants are currently onboarded in the database.',
      '4. Prices are in INR (divide price_cents or total_cents by 100).',
      '5. Keep responses concise, helpful, and transparent.',
    ].join('\n');

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      geminiApiKey
    )}`;

    const geminiResp = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `DATABASE_CONTEXT:\n${JSON.stringify(dbContext)}\n\nUSER_QUERY:\n${userMessage}`,
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.2, maxOutputTokens: 450 },
      }),
    });

    if (!geminiResp.ok) {
      const errTxt = await geminiResp.text();
      return jsonResponse(req, {
        reply:
          'RESTORA AI service is temporarily unavailable. Please browse verified venues directly or check My Bookings for live status.',
        provider_mode: 'error_fallback',
        details: errTxt.slice(0, 200),
      });
    }

    const geminiData = (await geminiResp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      'No grounded response generated.';

    return jsonResponse(req, {
      reply,
      provider_mode: 'gemini_grounded',
      grounded_restaurant_count: (restaurants ?? []).length,
    });
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected AI service error.' },
      500
    );
  }
});
