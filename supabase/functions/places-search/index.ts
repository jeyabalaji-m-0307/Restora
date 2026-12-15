// ============================================================================
// Supabase Edge Function: places-search
// Queries Supabase verified restaurants + indian_locations, and optionally
// enriches with Google Places API (New) when GOOGLE_MAPS_SERVER_KEY is set.
// Never fabricates Google Places data if no API key is configured.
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
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const googleServerKey = Deno.env.get('GOOGLE_MAPS_SERVER_KEY')?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server environment misconfigured.' }, 500);
    }

    const body = (await req.json()) as {
      query?: string;
      city?: string;
      state?: string;
      pin_code?: string;
      include_google_places?: boolean;
    };

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    let locQuery = adminClient
      .from('indian_locations')
      .select('id, state_name, state_code, is_union_territory, district_name, city_name, locality_name, pin_code, latitude, longitude')
      .limit(25);

    if (body.state) locQuery = locQuery.ilike('state_name', `%${body.state}%`);
    if (body.city) locQuery = locQuery.ilike('city_name', `%${body.city}%`);
    if (body.pin_code) locQuery = locQuery.ilike('pin_code', `%${body.pin_code}%`);
    if (body.query) {
      const q = body.query.trim();
      locQuery = locQuery.or(
        `city_name.ilike.%${q}%,locality_name.ilike.%${q}%,district_name.ilike.%${q}%,state_name.ilike.%${q}%,pin_code.ilike.%${q}%`
      );
    }

    let restQuery = adminClient
      .from('restaurants')
      .select('id, name, cuisine_type, address, city, state, pin_code, latitude, longitude, cover_image_url, rating_avg, is_open')
      .eq('status', 'approved')
      .limit(20);
    if (body.city) restQuery = restQuery.ilike('city', `%${body.city}%`);
    if (body.query) {
      const q = body.query.trim();
      restQuery = restQuery.or(`name.ilike.%${q}%,city.ilike.%${q}%,address.ilike.%${q}%`);
    }

    const [{ data: locations }, { data: restaurants }] = await Promise.all([locQuery, restQuery]);

    let googlePlaces: unknown[] = [];
    let googlePlacesStatus: 'configured' | 'unconfigured' | 'error' = googleServerKey ? 'configured' : 'unconfigured';

    if (body.include_google_places && googleServerKey && body.query) {
      try {
        const textQuery = `${body.query} ${body.city ?? ''} India`.trim();
        const placesResp = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': googleServerKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.nationalPhoneNumber',
          },
          body: JSON.stringify({
            textQuery,
            regionCode: 'IN',
            maxResultCount: 8,
          }),
        });
        if (placesResp.ok) {
          const placesJson = (await placesResp.json()) as { places?: unknown[] };
          googlePlaces = placesJson.places ?? [];
        } else {
          googlePlacesStatus = 'error';
        }
      } catch {
        googlePlacesStatus = 'error';
      }
    }

    return jsonResponse(req, {
      locations: locations ?? [],
      restaurants: restaurants ?? [],
      google_places: googlePlaces,
      google_places_status: googlePlacesStatus,
    });
  } catch (err) {
    return jsonResponse(
      req,
      { error: err instanceof Error ? err.message : 'Unexpected places search error.' },
      500
    );
  }
});
