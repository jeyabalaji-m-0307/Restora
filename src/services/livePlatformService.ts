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
import type { MenuCategory, MenuItem, Restaurant } from '../types';

export interface LiveHotelRow {
  id: string;
  slug: string;
  owner_id: string | null;
  name: string;
  brand_name?: string | null;
  property_category: string | null;
  restaurant_type?: string | null;
  cuisine_types?: string[] | null;
  price_range?: string | null;
  star_rating: number | null;
  description: string | null;
  address: string | null;
  area?: string | null;
  city: string;
  district: string | null;
  state: string;
  country?: string | null;
  pin_code: string | null;
  latitude: number | null;
  longitude: number | null;
  google_place_id?: string | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  social_links?: Record<string, string> | null;
  cover_image_url: string | null;
  logo_url?: string | null;
  gallery_urls: string[];
  gallery_categories?: Record<string, string[]> | null;
  opening_hours?: Record<string, unknown> | null;
  dining_services?: string[] | null;
  table_capacity?: number | null;
  accepting_reservations?: boolean | null;
  amenities: string[];
  special_facilities?: string[] | null;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  verification_status?: 'pending' | 'verified' | 'rejected' | string;
  publication_status?: 'draft' | 'published' | 'unpublished' | string;
  is_verified: boolean;
  is_featured?: boolean;
  source_type?: 'showcase' | 'admin' | 'owner' | string;
  listing_type?: 'hotel' | 'restaurant' | string;
  menu_document_url?: string | null;
  is_active?: boolean;
  data_source: string;
  created_by?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface LiveHotelImageRow {
  id: string;
  hotel_id: string;
  image_category: 'cover' | 'logo' | 'interior' | 'exterior' | 'dining_area' | 'food' | 'menu' | string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_by: string | null;
  created_at: string;
}

export interface LiveEmailLogRow {
  id: string;
  recipient_email: string;
  booking_id: string | null;
  template_type: string;
  idempotency_key: string;
  provider: string;
  provider_message_id: string | null;
  delivery_status: 'queued' | 'sent' | 'failed' | 'blocked_missing_provider' | string;
  attempt_count: number;
  sent_at: string | null;
  failure_reason: string | null;
  created_at: string;
}

export interface AdminHotelUpsertInput {
  id?: string;
  name: string;
  slug?: string;
  brand_name?: string | null;
  property_category?: string | null;
  restaurant_type?: string | null;
  cuisine_types?: string[];
  price_range?: string | null;
  description?: string | null;
  email?: string | null;
  phone?: string | null;
  website_url?: string | null;
  social_links?: Record<string, string>;
  country?: string;
  state: string;
  district?: string | null;
  city: string;
  area?: string | null;
  address?: string | null;
  pin_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  google_place_id?: string | null;
  cover_image_url?: string | null;
  logo_url?: string | null;
  gallery_categories?: Record<string, string[]>;
  opening_hours?: Record<string, unknown>;
  dining_services?: string[];
  table_capacity?: number;
  accepting_reservations?: boolean;
  amenities?: string[];
  special_facilities?: string[];
  verification_status?: 'pending' | 'verified' | 'rejected';
  status?: 'pending' | 'approved' | 'rejected' | 'suspended';
  publication_status?: 'draft' | 'published' | 'unpublished';
  is_active?: boolean;
  is_featured?: boolean;
  source_type?: 'showcase' | 'admin' | 'owner';
  listing_type?: 'hotel' | 'restaurant';
  menu_document_url?: string | null;
  data_source?: string;
  star_rating?: number | null;
  owner_id?: string | null;
}

export interface AdminRestaurantUpsertInput {
  id?: string;
  name: string;
  slug?: string;
  brand_name?: string | null;
  restaurant_category?: string | null;
  cuisine: string;
  price_tier?: 1 | 2 | 3 | 4;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  website_url?: string | null;
  state?: string | null;
  district?: string | null;
  city: string;
  neighborhood?: string | null;
  address?: string | null;
  pin_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  google_place_id?: string | null;
  cover_image_url?: string | null;
  logo_url?: string | null;
  gallery_urls?: string[];
  facilities?: string[];
  dining_options?: string[];
  operating_hours_json?: Record<string, unknown>;
  seating_capacity?: number;
  is_accepting_reservations?: boolean;
  menu_document_url?: string | null;
  status?: 'pending' | 'approved' | 'rejected' | 'suspended';
  publication_status?: 'draft' | 'published' | 'unpublished';
  is_featured?: boolean;
  is_verified?: boolean;
  is_active?: boolean;
  hotel_id?: string | null;
}

export interface CsvHotelImportRow {
  name: string;
  brand_name?: string;
  property_category?: string;
  restaurant_type?: string;
  cuisine_types?: string[];
  price_range?: string;
  city: string;
  state: string;
  district?: string;
  area?: string;
  address?: string;
  pin_code?: string;
  phone?: string;
  email?: string;
  website_url?: string;
  latitude?: number | null;
  longitude?: number | null;
  google_place_id?: string;
  table_capacity?: number;
  description?: string;
}

export interface LiveIndianLocationRow {
  id: string;
  country: string;
  state: string;
  state_code: string;
  is_union_territory: boolean;
  district: string;
  city: string;
  locality: string | null;
  pin_code: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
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
  user_id: string;
  label: string;
  address_line1: string;
  address_line2: string | null;
  locality: string | null;
  city: string;
  district: string | null;
  state: string;
  pin_code: string;
  is_default: boolean;
  created_at: string;
}

export interface LiveNotificationPreferences {
  booking_updates: boolean;
  order_updates: boolean;
  payment_receipts: boolean;
  payment_updates?: boolean;
  email_confirmations: boolean;
  sms_alerts: boolean;
  promotions: boolean;
  hotel_announcements?: boolean;
  whatsapp_concierge?: boolean;
  preferred_channel?: 'email' | 'sms' | 'whatsapp' | 'in_app';
}

export interface LiveCustomerPreferencesRow {
  user_id: string;
  seating_atmosphere: string | null;
  spice_preference: string | null;
  preferred_city: string | null;
  favorite_cuisines: string[];
  dietary_preferences: string[];
  consent_analytics: boolean;
  consent_marketing: boolean;
  notification_preferences?: Partial<LiveNotificationPreferences> | null;
  saved_payment_methods?: Array<Record<string, unknown>> | null;
  updated_at: string;
}

export interface LiveBranchRow {
  id: string;
  restaurant_id: string;
  name: string;
  branch_code: string | null;
  address: string | null;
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
  reason: string | null;
  is_closed: boolean;
}

export interface LiveAuditLogRow {
  id: string;
  actor_user_id: string | null;
  actor_role: string | null;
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
      .eq('status', 'approved')
      .eq('publication_status', 'published')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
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
      .eq('is_active', true)
      .order('city', { ascending: true })
      .limit(filters?.limit ?? 100);

    if (filters?.state) q = q.ilike('state', `%${filters.state}%`);
    if (filters?.city) q = q.ilike('city', `%${filters.city}%`);
    if (filters?.pinCode) q = q.ilike('pin_code', `%${filters.pinCode}%`);
    if (filters?.query?.trim()) {
      const term = filters.query.trim();
      q = q.or(
        `city.ilike.%${term}%,locality.ilike.%${term}%,district.ilike.%${term}%,state.ilike.%${term}%,pin_code.ilike.%${term}%`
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
      .eq('customer_profile_id', profileId);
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
        .upsert({ customer_profile_id: profileId, restaurant_id: restaurantId });
      return { error: error?.message ?? null };
    } else {
      const { error } = await supabase
        .from('saved_restaurants')
        .delete()
        .eq('customer_profile_id', profileId)
        .eq('restaurant_id', restaurantId);
      return { error: error?.message ?? null };
    }
  },

  async fetchUserAddresses(profileId: string): Promise<LiveUserAddressRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', profileId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as LiveUserAddressRow[];
  },

  async saveUserAddress(
    profileId: string,
    address: Omit<LiveUserAddressRow, 'id' | 'user_id' | 'created_at'>
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    if (address.is_default) {
      await supabase.from('user_addresses').update({ is_default: false }).eq('user_id', profileId);
    }
    const { error } = await supabase.from('user_addresses').insert({
      ...address,
      user_id: profileId,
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
      .eq('user_id', profileId)
      .maybeSingle();
    if (error || !data) return null;
    return data as LiveCustomerPreferencesRow;
  },

  async saveCustomerPreferences(
    profileId: string,
    prefs: Partial<Omit<LiveCustomerPreferencesRow, 'user_id'>>
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('customer_preferences').upsert({
      user_id: profileId,
      ...prefs,
      updated_at: new Date().toISOString(),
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
      status: 'requested',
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
    branch: Partial<LiveBranchRow> & { restaurant_id: string; name: string; city: string; state: string }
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
    reason: string;
    is_closed?: boolean;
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
      supabase.from('data_deletion_requests').select('*').order('requested_at', { ascending: false }).limit(20),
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
    status: 'approved' | 'rejected' | 'suspended'
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase
      .from('hotels')
      .update({
        status,
        is_verified: status === 'approved',
        verification_status: status === 'approved' ? 'verified' : status === 'rejected' ? 'rejected' : 'pending',
        publication_status: status === 'approved' ? 'published' : 'unpublished',
        is_active: status !== 'suspended' && status !== 'rejected',
      })
      .eq('id', hotelId);
    return { error: error?.message ?? null };
  },

  async fetchAllHotelsAdmin(): Promise<LiveHotelRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('hotels')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as LiveHotelRow[];
  },

  async fetchHotelImages(hotelId: string): Promise<LiveHotelImageRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('hotel_images')
      .select('*')
      .eq('hotel_id', hotelId)
      .order('sort_order', { ascending: true });
    if (error) return [];
    return (data ?? []) as LiveHotelImageRow[];
  },

  async saveHotelImagesAdmin(
    hotelId: string,
    images: Array<{
      image_category: string;
      image_url: string;
      caption?: string | null;
      sort_order?: number;
    }>
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error: delErr } = await supabase.from('hotel_images').delete().eq('hotel_id', hotelId);
    if (delErr) return { error: delErr.message };
    if (images.length === 0) return { error: null };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase.from('hotel_images').insert(
      images.map((img, idx) => ({
        hotel_id: hotelId,
        image_category: img.image_category,
        image_url: img.image_url,
        caption: img.caption ?? null,
        sort_order: img.sort_order ?? idx,
        created_by: user?.id ?? null,
      }))
    );
    return { error: error?.message ?? null };
  },

  async upsertHotelAdmin(
    input: AdminHotelUpsertInput,
    options?: { syncLinkedRestaurant?: boolean }
  ): Promise<{ hotel: LiveHotelRow | null; linkedRestaurantId?: string | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { hotel: null, error: 'Supabase not configured.' };
    }

    const baseSlug = (input.slug?.trim() || input.name.trim())
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const safeSlug = input.id ? baseSlug : `${baseSlug}-${Date.now().toString(36)}`;

    const categoryUrls = Object.values(input.gallery_categories ?? {}).flat().filter(Boolean);
    const mergedGallery = Array.from(
      new Set([input.cover_image_url, ...categoryUrls].filter((u): u is string => Boolean(u)))
    );

    const status =
      input.status ??
      (input.publication_status === 'published' && input.verification_status === 'verified'
        ? 'approved'
        : 'pending');
    const verificationStatus =
      input.verification_status ?? (status === 'approved' ? 'verified' : 'pending');
    const publicationStatus =
      input.publication_status ?? (status === 'approved' ? 'published' : 'draft');

    if (!input.id && input.google_place_id?.trim()) {
      const { data: dupPlace } = await supabase
        .from('hotels')
        .select('id, name')
        .eq('google_place_id', input.google_place_id.trim())
        .maybeSingle();
      if (dupPlace) {
        return {
          hotel: null,
          error: `A property with this Google Place ID already exists ("${dupPlace.name}").`,
        };
      }
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const payload: Record<string, unknown> = {
      name: input.name.trim(),
      slug: input.slug?.trim() || safeSlug,
      brand_name: input.brand_name?.trim() || null,
      property_category: input.property_category || 'Luxury Hotel & Dining',
      restaurant_type: input.restaurant_type || null,
      cuisine_types: input.cuisine_types ?? [],
      price_range: input.price_range || null,
      description: input.description?.trim() || null,
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
      website_url: input.website_url?.trim() || null,
      social_links: input.social_links ?? {},
      country: input.country?.trim() || 'India',
      state: input.state.trim(),
      district: input.district?.trim() || null,
      city: input.city.trim(),
      area: input.area?.trim() || null,
      address: input.address?.trim() || null,
      pin_code: input.pin_code?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      google_place_id: input.google_place_id?.trim() || null,
      cover_image_url: input.cover_image_url?.trim() || null,
      logo_url: input.logo_url?.trim() || null,
      gallery_urls: mergedGallery,
      gallery_categories: input.gallery_categories ?? {},
      opening_hours: input.opening_hours ?? {},
      dining_services: input.dining_services ?? [],
      table_capacity: input.table_capacity ?? 0,
      accepting_reservations: input.accepting_reservations ?? true,
      amenities: input.amenities ?? [],
      special_facilities: input.special_facilities ?? [],
      status,
      verification_status: verificationStatus,
      publication_status: publicationStatus,
      listing_type: input.listing_type ?? 'hotel',
      is_featured: Boolean(input.is_featured),
      source_type: input.source_type ?? 'admin',
      menu_document_url: input.menu_document_url?.trim() || null,
      is_verified: status === 'approved' || verificationStatus === 'verified',
      is_active: input.is_active ?? true,
      data_source: input.data_source || 'admin_curated',
      star_rating: input.star_rating ?? null,
      owner_id: input.owner_id ?? null,
      updated_at: new Date().toISOString(),
    };

    if (!input.id && user?.id) {
      payload.created_by = user.id;
    }

    const query = input.id
      ? supabase.from('hotels').update(payload).eq('id', input.id).select('*').single()
      : supabase.from('hotels').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      return { hotel: null, error: error?.message ?? 'Failed to save hotel.' };
    }

    const savedHotel = data as LiveHotelRow;

    const imageRows: Array<{
      image_category: string;
      image_url: string;
      caption?: string | null;
      sort_order?: number;
    }> = [];
    if (savedHotel.cover_image_url) {
      imageRows.push({ image_category: 'cover', image_url: savedHotel.cover_image_url, sort_order: 0 });
    }
    if (savedHotel.logo_url) {
      imageRows.push({ image_category: 'logo', image_url: savedHotel.logo_url, sort_order: 1 });
    }
    const categories = savedHotel.gallery_categories ?? {};
    let idx = 2;
    for (const [category, urls] of Object.entries(categories)) {
      if (!Array.isArray(urls)) continue;
      for (const url of urls) {
        if (url) {
          imageRows.push({ image_category: category, image_url: url, sort_order: idx++ });
        }
      }
    }
    await this.saveHotelImagesAdmin(savedHotel.id, imageRows);

    let linkedRestaurantId: string | null = null;
    if (options?.syncLinkedRestaurant) {
      const { data: existingRest } = await supabase
        .from('restaurants')
        .select('id')
        .eq('hotel_id', savedHotel.id)
        .maybeSingle();

      const cuisineList =
        savedHotel.cuisine_types && savedHotel.cuisine_types.length > 0
          ? savedHotel.cuisine_types
          : ['Multi-Cuisine'];

      const priceTier =
        savedHotel.price_range === '₹₹₹₹'
          ? 4
          : savedHotel.price_range === '₹₹₹'
          ? 3
          : savedHotel.price_range === '₹'
          ? 1
          : 2;

      const restPayload = {
        hotel_id: savedHotel.id,
        owner_id: savedHotel.owner_id ?? user?.id ?? null,
        name: savedHotel.name,
        slug: savedHotel.slug,
        brand_name: savedHotel.brand_name || null,
        restaurant_category: savedHotel.restaurant_type || savedHotel.property_category || 'Luxury Hotel Dining',
        description: savedHotel.description || `${savedHotel.name} in ${savedHotel.city}, ${savedHotel.state}.`,
        cuisine: cuisineList.join(', '),
        neighborhood: savedHotel.area || savedHotel.city,
        address: savedHotel.address || `${savedHotel.area ? `${savedHotel.area}, ` : ''}${savedHotel.city}, ${savedHotel.state}`,
        city: savedHotel.city,
        district: savedHotel.district || null,
        state: savedHotel.state,
        pin_code: savedHotel.pin_code || null,
        latitude: savedHotel.latitude,
        longitude: savedHotel.longitude,
        google_place_id: savedHotel.google_place_id || null,
        phone: savedHotel.phone || null,
        email: savedHotel.email || null,
        website_url: savedHotel.website_url || null,
        cover_image_url: savedHotel.cover_image_url || null,
        logo_url: savedHotel.logo_url || null,
        gallery_urls: savedHotel.gallery_urls ?? [],
        facilities: savedHotel.amenities ?? [],
        dining_options: savedHotel.dining_services ?? [],
        operating_hours_json: savedHotel.opening_hours ?? {},
        seating_capacity: savedHotel.table_capacity ?? 0,
        is_accepting_reservations: savedHotel.accepting_reservations ?? true,
        menu_document_url: savedHotel.menu_document_url || null,
        price_tier: priceTier,
        status: savedHotel.status === 'approved' ? 'approved' : savedHotel.status,
        publication_status: savedHotel.publication_status ?? 'published',
        is_featured: Boolean(savedHotel.is_featured),
        is_verified: Boolean(savedHotel.is_verified),
        source_type: savedHotel.source_type ?? 'admin',
        listing_type: 'hotel',
        data_source: savedHotel.data_source || 'admin_curated',
        is_active:
          Boolean(savedHotel.is_active) &&
          savedHotel.publication_status === 'published' &&
          savedHotel.status === 'approved',
      };

      if (existingRest?.id) {
        await supabase.from('restaurants').update(restPayload).eq('id', existingRest.id);
        linkedRestaurantId = existingRest.id;
      } else {
        const { data: insertedRest } = await supabase
          .from('restaurants')
          .insert({
            ...restPayload,
            ...(user?.id ? { created_by: user.id } : {}),
          })
          .select('id')
          .single();
        linkedRestaurantId = insertedRest?.id ?? null;

        if (linkedRestaurantId && (savedHotel.table_capacity ?? 0) > 0) {
          const tblCount = Math.min(8, Math.max(2, Math.ceil((savedHotel.table_capacity ?? 16) / 4)));
          const seedTables = Array.from({ length: tblCount }, (_, i) => ({
            restaurant_id: linkedRestaurantId,
            table_number: `T${String(i + 1).padStart(2, '0')}`,
            label: i === 0 ? 'Window Table' : i === tblCount - 1 ? 'Private Booth' : `Dining Table ${i + 1}`,
            section: i % 2 === 0 ? 'AC Hall' : 'Main Dining',
            capacity: i === tblCount - 1 ? 6 : 4,
            min_party_size: 1,
            status: 'available',
            is_active: true,
          }));
          await supabase.from('restaurant_tables').insert(seedTables);
        }
      }
    }

    return { hotel: savedHotel, linkedRestaurantId, error: null };
  },

  async setHotelPublicationAdmin(
    hotelId: string,
    params: {
      status?: 'pending' | 'approved' | 'rejected' | 'suspended';
      publication_status?: 'draft' | 'published' | 'unpublished';
      verification_status?: 'pending' | 'verified' | 'rejected';
      is_active?: boolean;
      is_featured?: boolean;
    }
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const patch: Record<string, unknown> = {
      ...params,
      updated_at: new Date().toISOString(),
    };
    if (params.verification_status !== undefined) {
      patch.is_verified = params.verification_status === 'verified';
    }
    const { error } = await supabase.from('hotels').update(patch).eq('id', hotelId);
    if (
      !error &&
      (params.publication_status !== undefined ||
        params.is_active !== undefined ||
        params.status !== undefined ||
        params.is_featured !== undefined)
    ) {
      const restPatch: Record<string, unknown> = {};
      if (params.status) restPatch.status = params.status;
      if (params.publication_status) restPatch.publication_status = params.publication_status;
      if (params.is_featured !== undefined) restPatch.is_featured = params.is_featured;
      if (params.publication_status || params.is_active !== undefined) {
        restPatch.is_active =
          (params.is_active ?? true) &&
          params.publication_status !== 'unpublished' &&
          params.publication_status !== 'draft';
      }
      if (Object.keys(restPatch).length > 0) {
        await supabase.from('restaurants').update(restPatch).eq('hotel_id', hotelId);
      }
    }
    return { error: error?.message ?? null };
  },

  async deleteHotelAdmin(hotelId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { data: existing } = await supabase
      .from('hotels')
      .select('source_type')
      .eq('id', hotelId)
      .maybeSingle();
    if (existing?.source_type === 'showcase') {
      return { error: 'RESTORA Showcase listings are protected and cannot be deleted.' };
    }
    const { error } = await supabase.from('hotels').delete().eq('id', hotelId);
    return { error: error?.message ?? null };
  },

  async fetchAllRestaurantsAdmin(): Promise<Restaurant[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as Restaurant[];
  },

  async upsertRestaurantAdmin(
    input: AdminRestaurantUpsertInput
  ): Promise<{ restaurant: Restaurant | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { restaurant: null, error: 'Supabase not configured.' };
    }
    const baseSlug = (input.slug?.trim() || input.name.trim())
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const safeSlug = input.id ? baseSlug : `${baseSlug}-${Date.now().toString(36)}`;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const pubStatus = input.publication_status ?? 'published';
    const derivedStatus =
      input.status ?? (pubStatus === 'published' ? 'approved' : 'pending');

    const payload: Record<string, unknown> = {
      name: input.name.trim(),
      slug: input.slug?.trim() || safeSlug,
      brand_name: input.brand_name?.trim() || null,
      restaurant_category: input.restaurant_category?.trim() || 'Fine Dining',
      cuisine: input.cuisine.trim() || 'Multi-Cuisine',
      price_tier: input.price_tier ?? 3,
      description: input.description?.trim() || null,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      website_url: input.website_url?.trim() || null,
      state: input.state?.trim() || null,
      district: input.district?.trim() || null,
      city: input.city.trim(),
      neighborhood: input.neighborhood?.trim() || input.city.trim(),
      address: input.address?.trim() || `${input.city.trim()}${input.state ? `, ${input.state.trim()}` : ''}`,
      pin_code: input.pin_code?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      google_place_id: input.google_place_id?.trim() || null,
      cover_image_url: input.cover_image_url?.trim() || null,
      logo_url: input.logo_url?.trim() || null,
      gallery_urls: input.gallery_urls ?? [],
      facilities: input.facilities ?? [],
      dining_options: input.dining_options ?? [],
      operating_hours_json: input.operating_hours_json ?? {},
      seating_capacity: input.seating_capacity ?? 0,
      is_accepting_reservations: input.is_accepting_reservations ?? true,
      menu_document_url: input.menu_document_url?.trim() || null,
      status: derivedStatus,
      publication_status: pubStatus,
      is_featured: Boolean(input.is_featured),
      is_verified: input.is_verified ?? derivedStatus === 'approved',
      is_active: (input.is_active ?? true) && pubStatus === 'published',
      source_type: 'admin',
      listing_type: 'restaurant',
      data_source: 'admin_curated',
      hotel_id: input.hotel_id ?? null,
      updated_at: new Date().toISOString(),
    };

    if (!input.id && user?.id) {
      payload.created_by = user.id;
    }

    const query = input.id
      ? supabase.from('restaurants').update(payload).eq('id', input.id).select('*').single()
      : supabase.from('restaurants').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      return { restaurant: null, error: error?.message ?? 'Failed to save restaurant.' };
    }

    const saved = data as Restaurant;
    if (!input.id && (input.seating_capacity ?? 0) > 0) {
      const tblCount = Math.min(8, Math.max(2, Math.ceil((input.seating_capacity ?? 16) / 4)));
      const seedTables = Array.from({ length: tblCount }, (_, i) => ({
        restaurant_id: saved.id,
        table_number: `T${String(i + 1).padStart(2, '0')}`,
        label: i === 0 ? 'Window Table' : `Table ${i + 1}`,
        section: i % 2 === 0 ? 'Main Dining' : 'AC Hall',
        capacity: 4,
        min_party_size: 1,
        status: 'available',
        is_active: true,
      }));
      await supabase.from('restaurant_tables').insert(seedTables);
    }

    return { restaurant: saved, error: null };
  },

  async setRestaurantPublicationAdmin(
    restaurantId: string,
    params: {
      status?: 'pending' | 'approved' | 'rejected' | 'suspended';
      publication_status?: 'draft' | 'published' | 'unpublished';
      is_featured?: boolean;
      is_active?: boolean;
      is_verified?: boolean;
    }
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const patch: Record<string, unknown> = {
      ...params,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('restaurants').update(patch).eq('id', restaurantId);
    return { error: error?.message ?? null };
  },

  async deleteRestaurantAdmin(restaurantId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { data: existing } = await supabase
      .from('restaurants')
      .select('source_type')
      .eq('id', restaurantId)
      .maybeSingle();
    if (existing?.source_type === 'showcase') {
      return { error: 'RESTORA Showcase restaurants are protected and cannot be deleted.' };
    }
    const { error } = await supabase.from('restaurants').delete().eq('id', restaurantId);
    return { error: error?.message ?? null };
  },

  async fetchRestaurantMenuAdmin(
    restaurantId: string
  ): Promise<{ categories: MenuCategory[]; items: MenuItem[]; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { categories: [], items: [], error: 'Supabase not configured.' };
    }
    const [catRes, itemRes] = await Promise.all([
      supabase
        .from('menu_categories')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('sort_order', { ascending: true }),
    ]);
    return {
      categories: (catRes.data ?? []) as MenuCategory[],
      items: (itemRes.data ?? []) as MenuItem[],
      error: catRes.error?.message || itemRes.error?.message || null,
    };
  },

  async upsertMenuCategoryAdmin(
    restaurantId: string,
    category: { id?: string; name: string; description?: string | null; sort_order?: number; is_active?: boolean }
  ): Promise<{ category: MenuCategory | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { category: null, error: 'Supabase not configured.' };
    const payload = {
      restaurant_id: restaurantId,
      name: category.name.trim(),
      description: category.description?.trim() || null,
      sort_order: category.sort_order ?? 1,
      is_active: category.is_active ?? true,
    };
    const q = category.id
      ? supabase.from('menu_categories').update(payload).eq('id', category.id).select('*').single()
      : supabase.from('menu_categories').insert(payload).select('*').single();
    const { data, error } = await q;
    return { category: (data as MenuCategory) ?? null, error: error?.message ?? null };
  },

  async deleteMenuCategoryAdmin(categoryId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('menu_categories').delete().eq('id', categoryId);
    return { error: error?.message ?? null };
  },

  async upsertMenuItemAdmin(
    restaurantId: string,
    item: {
      id?: string;
      category_id: string | null;
      name: string;
      description?: string | null;
      priceInr: number;
      image_url?: string | null;
      dietary: 'veg' | 'non_veg' | 'vegan';
      is_available?: boolean;
      is_featured?: boolean;
      sort_order?: number;
    }
  ): Promise<{ item: MenuItem | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { item: null, error: 'Supabase not configured.' };
    const payload = {
      restaurant_id: restaurantId,
      category_id: item.category_id,
      name: item.name.trim(),
      description: item.description?.trim() || null,
      price_cents: Math.max(0, Math.round(item.priceInr * 100)),
      currency: 'INR',
      image_url: item.image_url?.trim() || null,
      dietary: item.dietary,
      is_available: item.is_available ?? true,
      is_featured: Boolean(item.is_featured),
      sort_order: item.sort_order ?? 1,
    };
    const q = item.id
      ? supabase.from('menu_items').update(payload).eq('id', item.id).select('*').single()
      : supabase.from('menu_items').insert(payload).select('*').single();
    const { data, error } = await q;
    return { item: (data as MenuItem) ?? null, error: error?.message ?? null };
  },

  async deleteMenuItemAdmin(itemId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('menu_items').delete().eq('id', itemId);
    return { error: error?.message ?? null };
  },

  async importHotelsBatchCsv(
    rows: CsvHotelImportRow[]
  ): Promise<{ importedCount: number; skippedDuplicates: number; errors: string[] }> {
    if (!isSupabaseConfigured || !supabase) {
      return { importedCount: 0, skippedDuplicates: 0, errors: ['Supabase not configured.'] };
    }
    const { data: existingRows } = await supabase
      .from('hotels')
      .select('id, name, city, address, google_place_id');
    const existingList = (existingRows ?? []) as Array<{
      name: string;
      city: string;
      address: string | null;
      google_place_id: string | null;
    }>;

    const placeIdSet = new Set(
      existingList.map((r) => r.google_place_id?.trim().toLowerCase()).filter(Boolean)
    );
    const compositeSet = new Set(
      existingList.map((r) =>
        `${r.name.trim().toLowerCase()}|${r.city.trim().toLowerCase()}|${(r.address ?? '').trim().toLowerCase()}`
      )
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    let importedCount = 0;
    let skippedDuplicates = 0;
    const errors: string[] = [];

    for (const [idx, row] of rows.entries()) {
      const name = row.name?.trim();
      const city = row.city?.trim();
      const state = row.state?.trim();
      if (!name || !city || !state) {
        errors.push(`Row ${idx + 1}: Missing required name, city, or state.`);
        continue;
      }
      if (row.pin_code && !/^\d{6}$/.test(row.pin_code.trim())) {
        errors.push(`Row ${idx + 1} (${name}): Invalid 6-digit Indian PIN code "${row.pin_code}".`);
        continue;
      }

      const placeKey = row.google_place_id?.trim().toLowerCase();
      const compositeKey = `${name.toLowerCase()}|${city.toLowerCase()}|${(row.address ?? '').trim().toLowerCase()}`;
      if ((placeKey && placeIdSet.has(placeKey)) || compositeSet.has(compositeKey)) {
        skippedDuplicates++;
        continue;
      }

      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}-${idx}`;
      const { error } = await supabase.from('hotels').insert({
        name,
        slug,
        brand_name: row.brand_name?.trim() || null,
        property_category: row.property_category?.trim() || 'Hotel & Dining',
        restaurant_type: row.restaurant_type?.trim() || null,
        cuisine_types: row.cuisine_types ?? [],
        price_range: row.price_range?.trim() || null,
        city,
        state,
        country: 'India',
        district: row.district?.trim() || null,
        area: row.area?.trim() || null,
        address: row.address?.trim() || null,
        pin_code: row.pin_code?.trim() || null,
        phone: row.phone?.trim() || null,
        email: row.email?.trim() || null,
        website_url: row.website_url?.trim() || null,
        latitude: row.latitude ?? null,
        longitude: row.longitude ?? null,
        google_place_id: row.google_place_id?.trim() || null,
        table_capacity: row.table_capacity ?? 0,
        description: row.description?.trim() || null,
        status: 'pending',
        verification_status: 'pending',
        publication_status: 'draft',
        is_verified: false,
        is_active: true,
        data_source: 'csv_import',
        created_by: user?.id ?? null,
      });

      if (error) {
        errors.push(`Row ${idx + 1} (${name}): ${error.message}`);
      } else {
        importedCount++;
        if (placeKey) placeIdSet.add(placeKey);
        compositeSet.add(compositeKey);
      }
    }

    return { importedCount, skippedDuplicates, errors };
  },

  async dispatchBookingEmail(
    reservationId: string,
    templateType?: 'booking_confirmation' | 'booking_request_ack' | 'booking_cancellation'
  ): Promise<{ sent: boolean; status: string; emailLog: LiveEmailLogRow | null; error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return { sent: false, status: 'unconfigured', emailLog: null, error: 'Supabase not configured.' };
    }
    try {
      const { data, error } = await supabase.functions.invoke('send-booking-email', {
        body: {
          reservation_id: reservationId,
          ...(templateType ? { template_type: templateType } : {}),
        },
      });
      if (error) {
        return { sent: false, status: 'failed', emailLog: null, error: error.message };
      }
      const parsed = (data ?? {}) as {
        sent?: boolean;
        status?: string;
        email_log?: LiveEmailLogRow | null;
        error?: string;
      };
      return {
        sent: Boolean(parsed.sent),
        status: parsed.status ?? 'unknown',
        emailLog: parsed.email_log ?? null,
        error: parsed.error ?? null,
      };
    } catch (err) {
      return {
        sent: false,
        status: 'failed',
        emailLog: null,
        error: err instanceof Error ? err.message : 'Email dispatch failed.',
      };
    }
  },

  async fetchBookingEmailLogs(bookingIds: string[]): Promise<LiveEmailLogRow[]> {
    if (!isSupabaseConfigured || !supabase || bookingIds.length === 0) return [];
    const { data, error } = await supabase
      .from('email_logs')
      .select('*')
      .in('booking_id', bookingIds)
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as LiveEmailLogRow[];
  },

  async saveNotificationPreferences(
    profileId: string,
    notificationPreferences: LiveNotificationPreferences
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const { error } = await supabase.from('customer_preferences').upsert({
      user_id: profileId,
      notification_preferences: notificationPreferences,
      updated_at: new Date().toISOString(),
    });
    return { error: error?.message ?? null };
  },

  async adoptStarterHotelAdmin(
    hotelId: string,
    linkedRestaurantId?: string | null
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const nowIso = new Date().toISOString();

    const { error: hotelErr } = await supabase
      .from('hotels')
      .update({
        source_type: 'admin',
        data_source: 'admin_curated',
        is_verified: true,
        verification_status: 'verified',
        verified_by: user?.id ?? null,
        verified_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', hotelId);

    if (hotelErr) return { error: hotelErr.message };

    if (linkedRestaurantId) {
      await supabase
        .from('restaurants')
        .update({
          source_type: 'admin',
          data_source: 'admin_curated',
          is_verified: true,
          approved_by: user?.id ?? null,
          approved_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', linkedRestaurantId);
    }

    await supabase
      .from('seed_manifest')
      .update({
        seed_origin: 'adopted_admin',
        adopted_by: user?.id ?? null,
        adopted_at: nowIso,
      })
      .in('record_id', linkedRestaurantId ? [hotelId, linkedRestaurantId] : [hotelId]);

    return { error: null };
  },

  async adoptStarterRestaurantAdmin(restaurantId: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const nowIso = new Date().toISOString();

    const { error } = await supabase
      .from('restaurants')
      .update({
        source_type: 'admin',
        data_source: 'admin_curated',
        is_verified: true,
        approved_by: user?.id ?? null,
        approved_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', restaurantId);

    if (error) return { error: error.message };

    await supabase
      .from('seed_manifest')
      .update({
        seed_origin: 'adopted_admin',
        adopted_by: user?.id ?? null,
        adopted_at: nowIso,
      })
      .eq('table_name', 'restaurants')
      .eq('record_id', restaurantId);

    return { error: null };
  },

  async moderateReviewAdmin(
    reviewId: string,
    isVisible: boolean,
    moderationStatus?: 'approved' | 'flagged' | 'hidden'
  ): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) return { error: 'Supabase not configured.' };
    const resolvedStatus = moderationStatus ?? (isVisible ? 'approved' : 'hidden');
    const { error } = await supabase
      .from('reviews')
      .update({
        is_visible: isVisible,
        moderation_status: resolvedStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);
    return { error: error?.message ?? null };
  },
};
