/**
 * ============================================================================
 * RESTORA 6.0 LIVE PLATFORM SERVICE (Supabase Authoritative Persistence)
 * (src/services/livePlatformService.ts)
 * ============================================================================
 * Connects frontend modules to real Supabase tables, RPCs, and Edge Functions:
 *   - Hotels, Approved Restaurants, Branches, Holidays
 *   - All-India Location Directory (`indian_locations`) & `places-search`
 *   - Saved Venues, User Addresses, Customer Preferences
 *   - Server-Verified Payments, Refunds, & Indian GST Calculation
 *   - Grounded RESTORA AI (`restora-ai-chat`)
 *   - DPDP Act Data Export & Deletion (`delete-customer-data`)
 *   - Super Admin Audit Logs & Reconciliation Telemetry
 * ============================================================================
 */

import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface LiveHotelRow {
  id: string;
  slug: string;
  owner_id: string | null;
  name: string;
  brand_group: string | null;
  description: string | null;
  address: string;
  city: string;
  district: string | null;
  state: string;
  pin_code: string | null;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  star_rating: number;
  cover_image_url: string | null;
  gallery_urls: string[];
  amenities: string[];
  check_in_time: string | null;
  check_out_time: string | null;
  verification_status: 'pending' | 'verified' | 'rejected' | 'suspended';
  source_type: string;
  is_active: boolean;
  created_at: string;
}

export interface LiveIndianLocationRow {
  id: string;
  country_name: string;
  state_name: string;
  state_code: string;
  is_union_territory: boolean;
  district_name: string;
  city_name: string;
  locality_name: string | null;
  pin_code: string | null;
  latitude: number | null;
  longitude: number | null;
  is_major_hub: boolean;
}

export interface LivePaymentRow {
  id: string;
  transaction_ref: string;
  idempotency_key: string | null;
  order_id: string | null;
  reservation_id: string | null;
  restaurant_id: string;
  customer_profile_id: string;
  gateway: string;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  gateway_signature_verified: boolean;
  method: string;
  status: string;
  currency: string;
  subtotal_cents: number;
  cgst_cents: number;
  sgst_cents: number;
  igst_cents: number;
  service_charge_cents: number;
  total_cents: number;
  invoice_number: string | null;
  paid_at: string | null;
  created_at: string;
  restaurants?: { name?: string; city?: string; gstin?: string | null } | null;
}

export interface LiveRefundRow {
  id: string;
  payment_id: string;
  restaurant_id: string;
  customer_profile_id: string;
  amount_cents: number;
  reason: string;
  status: string;
  gateway_refund_id: string | null;
  created_at: string;
}

export interface LiveUserAddressRow {
  id: string;
  profile_id: string;
  label: string;
  address_line_1: string;
  address_line_2: string | null;
  locality: string | null;
  city: string;
  district: string | null;
  state: string;
  pin_code: string;
  is_default: boolean;
  created_at: string;
}

export interface LiveCustomerPreferencesRow {
  profile_id: string;
  seating_atmosphere: string;
  highlight_vegetarian: boolean;
  chef_tasting_invites: boolean;
  table_ready_alerts: boolean;
  seasonal_offers: boolean;
  favorite_cuisines: string[];
  dietary_preferences: string[];
  dpdp_consent_analytics: boolean;
  dpdp_consent_marketing: boolean;
  consent_updated_at: string;
}

export interface LiveBranchRow {
  id: string;
  restaurant_id: string;
  branch_name: string;
  address: string | null;
  locality: string | null;
  city: string;
  district: string | null;
  state: string;
  pin_code: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  is_primary: boolean;
  is_active: boolean;
}

export interface LiveHolidayRow {
  id: string;
  restaurant_id: string;
  holiday_date: string;
  title: string;
  is_full_day_closed: boolean;
}

export interface LiveAuditLogRow {
  id: string;
  actor_profile_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface GstBreakdown {
  subtotalPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  serviceChargePaise: number;
  totalPaise: number;
  subtotalInr: number;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  serviceChargeInr: number;
  totalInr: number;
}

/**
 * Computes Indian GST (CGST + SGST for intra-state hospitality, or IGST) + optional service charge
 * consistently in integer paise to avoid floating-point rounding drift.
 */
export function computeIndiaGstBreakdown(params: {
  subtotalInr: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  serviceChargeRate?: number;
}): GstBreakdown {
  const subtotalPaise = Math.max(0, Math.round(params.subtotalInr * 100));
  const cgstRate = params.cgstRate ?? 2.5;
  const sgstRate = params.sgstRate ?? 2.5;
  const igstRate = params.igstRate ?? 0;
  const serviceChargeRate = params.serviceChargeRate ?? 0;

  const cgstPaise = Math.round(subtotalPaise * (cgstRate / 100));
  const sgstPaise = Math.round(subtotalPaise * (sgstRate / 100));
  const igstPaise = Math.round(subtotalPaise * (igstRate / 100));
  const serviceChargePaise = Math.round(subtotalPaise * (serviceChargeRate / 100));
  const totalPaise = subtotalPaise + cgstPaise + sgstPaise + igstPaise + serviceChargePaise;

  return {
    subtotalPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    serviceChargePaise,
    totalPaise,
    subtotalInr: subtotalPaise / 100,
    cgstInr: cgstPaise / 100,
    sgstInr: sgstPaise / 100,
    igstInr: igstPaise / 100,
    serviceChargeInr: serviceChargePaise / 100,
    totalInr: totalPaise / 100,
  };
}

export const livePlatformService = {
  async fetchVerifiedHotels(city?: string): Promise<LiveHotelRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    let q = supabase
      .from('hotels')
      .select('*')
      .eq('verification_status', 'verified')
      .eq('is_active', true)
      .order('star_rating', { ascending: false });
    if (city) q = q.ilike('city', `%${city}%`);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as LiveHotelRow[];
  },

  async fetchHotelByIdOrSlug(idOrSlug: string): Promise<LiveHotelRow | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(idOrSlug);
    const { data, error } = await supabase
      .from('hotels')
      .select('*')
      .eq(isUuid ? 'id' : 'slug', idOrSlug)
      .maybeSingle();
    if (error || !data) return null;
    return data as LiveHotelRow;
  },

  async fetchIndianLocations(filters?: {
    state?: string;
    city?: string;
    pinCode?: string;
    query?: string;
    limit?: number;
  }): Promise<LiveIndianLocationRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    let q = supabase
      .from('indian_locations')
      .select('*')
      .order('is_major_hub', { ascending: false })
      .order('city_name', { ascending: true })
      .limit(filters?.limit ?? 100);

    if (filters?.state) q = q.ilike('state_name', `%${filters.state}%`);
    if (filters?.city) q = q.ilike('city_name', `%${filters.city}%`);
    if (filters?.pinCode) q = q.ilike('pin_code', `%${filters.pinCode}%`);
    if (filters?.query?.trim()) {
      const term = filters.query.trim();
      q = q.or(
        `city_name.ilike.%${term}%,locality_name.ilike.%${term}%,district_name.ilike.%${term}%,state_name.ilike.%${term}%,pin_code.ilike.%${term}%`
      );
    }
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as LiveIndianLocationRow[];
  },

  async searchPlaces(params: {
    query?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    includeGooglePlaces?: boolean;
  }): Promise<{
    locations: LiveIndianLocationRow[];
    restaurants: Array<Record<string, unknown>>;
    googlePlaces: Array<Record<string, unknown>>;
    googlePlacesStatus: 'configured' | 'unconfigured' | 'error';
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        locations: [],
        restaurants: [],
        googlePlaces: [],
        googlePlacesStatus: 'unconfigured',
      };
    }

    const { data, error } = await supabase.functions.invoke('places-search', {
      body: {
        query: params.query,
        city: params.city,
        state: params.state,
        pin_code: params.pinCode,
        include_google_places: params.includeGooglePlaces ?? false,
      },
    });

    if (error || !data) {
      const fallbackLocations = await this.fetchIndianLocations({
        state: params.state,
        city: params.city,
        pinCode: params.pinCode,
        query: params.query,
        limit: 25,
      });
      return {
        locations: fallbackLocations,
        restaurants: [],
        googlePlaces: [],
        googlePlacesStatus: 'error',
      };
    }

    const parsed = data as {
      locations?: LiveIndianLocationRow[];
      restaurants?: Array<Record<string, unknown>>;
      google_places?: Array<Record<string, unknown>>;
      google_places_status?: 'configured' | 'unconfigured' | 'error';
    };

    return {
      locations: parsed.locations ?? [],
      restaurants: parsed.restaurants ?? [],
      googlePlaces: parsed.google_places ?? [],
      googlePlacesStatus: parsed.google_places_status ?? 'unconfigured',
    };
  },

  async fetchSavedRestaurantIds(profileId: string): Promise<string[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('saved_restaurants')
      .select('restaurant_id')
      .eq('profile_id', profileId);
    if (error) return [];
    return (data ?? []).map((r) => String(r.restaurant_id));
  },

  async toggleSavedRestaurant(
    profileId: string,
    restaurantId: string,
    shouldSave: boolean
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured.' };
    }
    if (shouldSave) {
      const { error } = await supabase
        .from('saved_restaurants')
        .upsert({ profile_id: profileId, restaurant_id: restaurantId });
      return { error: error?.message ?? null };
    } else {
      const { error } = await supabase
        .from('saved_restaurants')
        .delete()
        .eq('profile_id', profileId)
        .eq('restaurant_id', restaurantId);
      return { error: error?.message ?? null };
    }
  },

  async fetchUserAddresses(profileId: string): Promise<LiveUserAddressRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('profile_id', profileId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as LiveUserAddressRow[];
  },

  async saveUserAddress(
    profileId: string,
    address: Omit<LiveUserAddressRow, 'id' | 'profile_id' | 'created_at'>
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    if (address.is_default) {
      await supabase.from('user_addresses').update({ is_default: false }).eq('profile_id', profileId);
    }
    const { error } = await supabase.from('user_addresses').insert({
      ...address,
      profile_id: profileId,
    });
    return { error: error?.message ?? null };
  },

  async deleteUserAddress(addressId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('user_addresses').delete().eq('id', addressId);
    return { error: error?.message ?? null };
  },

  async fetchCustomerPreferences(profileId: string): Promise<LiveCustomerPreferencesRow | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase
      .from('customer_preferences')
      .select('*')
      .eq('profile_id', profileId)
      .maybeSingle();
    if (error || !data) return null;
    return data as LiveCustomerPreferencesRow;
  },

  async saveCustomerPreferences(
    profileId: string,
    prefs: Partial<Omit<LiveCustomerPreferencesRow, 'profile_id'>>
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('customer_preferences').upsert({
      profile_id: profileId,
      ...prefs,
      consent_updated_at: new Date().toISOString(),
    });
    return { error: error?.message ?? null };
  },

  async fetchCustomerPayments(profileId: string): Promise<LivePaymentRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('payments')
      .select('*, restaurants(name, city, gstin)')
      .eq('customer_profile_id', profileId)
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as LivePaymentRow[];
  },

  async initiateRazorpayPaymentOrder(payload: {
    restaurantId: string;
    orderId?: string;
    reservationId?: string;
    method: 'upi' | 'upi_qr' | 'card' | 'netbanking' | 'wallet' | 'cash_at_venue' | 'pay_at_counter';
    idempotencyKey: string;
  }): Promise<{
    payment: LivePaymentRow | null;
    razorpayOrderId: string | null;
    razorpayKeyId: string | null;
    amountPaise: number | null;
    gatewayMode?: string;
    gatewayUnconfigured?: boolean;
    error: string | null;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        payment: null,
        razorpayOrderId: null,
        razorpayKeyId: null,
        amountPaise: null,
        error: 'Supabase is not configured.',
      };
    }

    const { data, error } = await supabase.functions.invoke('create-payment-order', {
      body: {
        restaurant_id: payload.restaurantId,
        order_id: payload.orderId,
        reservation_id: payload.reservationId,
        method: payload.method,
        idempotency_key: payload.idempotencyKey,
      },
    });

    if (error) {
      const msg = error.message ?? 'Payment initiation failed.';
      const unconfigured =
        msg.includes('GATEWAY_UNCONFIGURED') ||
        msg.includes('503') ||
        msg.toLowerCase().includes('not configured');
      return {
        payment: null,
        razorpayOrderId: null,
        razorpayKeyId: null,
        amountPaise: null,
        gatewayUnconfigured: unconfigured,
        error: msg,
      };
    }

    const body = data as {
      payment?: LivePaymentRow;
      razorpay_order_id?: string;
      razorpay_key_id?: string;
      amount_paise?: number;
      gateway_mode?: string;
      code?: string;
      error?: string;
    };

    if (body.code === 'GATEWAY_UNCONFIGURED' || body.error) {
      return {
        payment: null,
        razorpayOrderId: null,
        razorpayKeyId: null,
        amountPaise: null,
        gatewayUnconfigured: body.code === 'GATEWAY_UNCONFIGURED',
        error: body.error ?? 'Payment gateway not configured.',
      };
    }

    return {
      payment: body.payment ?? null,
      razorpayOrderId: body.razorpay_order_id ?? null,
      razorpayKeyId: body.razorpay_key_id ?? null,
      amountPaise: body.amount_paise ?? null,
      gatewayMode: body.gateway_mode,
      error: null,
    };
  },

  async verifyRazorpayPayment(payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<{ verified: boolean; payment: LivePaymentRow | null; invoiceNumber: string | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { verified: false, payment: null, invoiceNumber: null, error: 'Supabase is not configured.' };
    }
    const { data, error } = await supabase.functions.invoke('verify-payment', {
      body: {
        razorpay_order_id: payload.razorpayOrderId,
        razorpay_payment_id: payload.razorpayPaymentId,
        razorpay_signature: payload.razorpaySignature,
      },
    });

    if (error || !data) {
      return {
        verified: false,
        payment: null,
        invoiceNumber: null,
        error: error?.message ?? 'Payment signature verification failed.',
      };
    }

    const parsed = data as {
      verified?: boolean;
      payment?: LivePaymentRow;
      invoice_number?: string;
      error?: string;
    };
    return {
      verified: Boolean(parsed.verified),
      payment: parsed.payment ?? null,
      invoiceNumber: parsed.invoice_number ?? null,
      error: parsed.error ?? null,
    };
  },

  async requestRefund(payload: {
    paymentId: string;
    restaurantId: string;
    customerProfileId: string;
    amountCents: number;
    reason: string;
  }): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('refunds').insert({
      payment_id: payload.paymentId,
      restaurant_id: payload.restaurantId,
      customer_profile_id: payload.customerProfileId,
      amount_cents: payload.amountCents,
      reason: payload.reason,
      status: 'refund_pending',
    });
    return { error: error?.message ?? null };
  },

  async askRestoraAi(params: {
    message: string;
    city?: string;
    restaurantId?: string;
  }): Promise<{ reply: string; providerMode: string; groundedRestaurantCount: number }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        reply: 'Supabase backend is not connected in this environment.',
        providerMode: 'unconfigured',
        groundedRestaurantCount: 0,
      };
    }
    const { data, error } = await supabase.functions.invoke('restora-ai-chat', {
      body: {
        message: params.message,
        city: params.city,
        restaurant_id: params.restaurantId,
      },
    });

    if (error || !data) {
      return {
        reply:
          'RESTORA AI Concierge could not reach the live Supabase Edge Function right now. Please browse verified venues directly.',
        providerMode: 'error_fallback',
        groundedRestaurantCount: 0,
      };
    }

    const parsed = data as {
      reply?: string;
      provider_mode?: string;
      grounded_restaurant_count?: number;
    };
    return {
      reply: parsed.reply ?? 'No grounded response available.',
      providerMode: parsed.provider_mode ?? 'database_grounded_fallback',
      groundedRestaurantCount: parsed.grounded_restaurant_count ?? 0,
    };
  },

  async exportCustomerData(): Promise<{ data: unknown | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { data: null, error: 'Supabase not configured.' };
    const { data, error } = await supabase.functions.invoke('delete-customer-data', {
      body: { action: 'export' },
    });
    if (error) return { data: null, error: error.message };
    return { data, error: null };
  },

  async requestCustomerDeletion(reason: string): Promise<{ note: string | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { note: null, error: 'Supabase not configured.' };
    const { data, error } = await supabase.functions.invoke('delete-customer-data', {
      body: { action: 'request_deletion', reason },
    });
    if (error) return { note: null, error: error.message };
    const parsed = data as { note?: string };
    return { note: parsed.note ?? 'Deletion request submitted.', error: null };
  },

  async fetchRestaurantBranches(restaurantId: string): Promise<LiveBranchRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('restaurant_branches')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('is_primary', { ascending: false });
    if (error) return [];
    return (data ?? []) as LiveBranchRow[];
  },

  async upsertRestaurantBranch(
    branch: Partial<LiveBranchRow> & { restaurant_id: string; branch_name: string; city: string; state: string }
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('restaurant_branches').upsert(branch);
    return { error: error?.message ?? null };
  },

  async fetchRestaurantHolidays(restaurantId: string): Promise<LiveHolidayRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('restaurant_holidays')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('holiday_date', { ascending: true });
    if (error) return [];
    return (data ?? []) as LiveHolidayRow[];
  },

  async addRestaurantHoliday(payload: {
    restaurant_id: string;
    holiday_date: string;
    title: string;
    is_full_day_closed?: boolean;
  }): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('restaurant_holidays').insert(payload);
    return { error: error?.message ?? null };
  },

  async deleteRestaurantHoliday(holidayId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('restaurant_holidays').delete().eq('id', holidayId);
    return { error: error?.message ?? null };
  },

  async fetchAdminTelemetry(): Promise<{
    auditLogs: LiveAuditLogRow[];
    payments: LivePaymentRow[];
    refunds: LiveRefundRow[];
    hotels: LiveHotelRow[];
    locationCount: number;
    deletionRequests: Array<Record<string, unknown>>;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return { auditLogs: [], payments: [], refunds: [], hotels: [], locationCount: 0, deletionRequests: [] };
    }
    const [
      { data: auditLogs },
      { data: payments },
      { data: refunds },
      { data: hotels },
      { count: locationCount },
      { data: deletionRequests },
    ] = await Promise.all([
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
      supabase
        .from('payments')
        .select('*, restaurants(name, city, gstin)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('refunds').select('*').order('created_at', { ascending: false }).limit(30),
      supabase.from('hotels').select('*').order('created_at', { ascending: false }).limit(30),
      supabase.from('indian_locations').select('*', { count: 'exact', head: true }),
      supabase.from('data_deletion_requests').select('*').order('created_at', { ascending: false }).limit(20),
    ]);

    return {
      auditLogs: (auditLogs ?? []) as LiveAuditLogRow[],
      payments: (payments ?? []) as LivePaymentRow[],
      refunds: (refunds ?? []) as LiveRefundRow[],
      hotels: (hotels ?? []) as LiveHotelRow[],
      locationCount: locationCount ?? 0,
      deletionRequests: (deletionRequests ?? []) as Array<Record<string, unknown>>,
    };
  },

  async adminUpdateHotelStatus(
    hotelId: string,
    status: 'verified' | 'rejected' | 'suspended'
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase
      .from('hotels')
      .update({ verification_status: status })
      .eq('id', hotelId);
    return { error: error?.message ?? null };
  },
};
