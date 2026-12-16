import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase as defaultSupabase } from '../lib/supabase';
import { isRestaurantOpenNow } from '../lib/reservationRules';
import type {
  CustomerReview,
  DiscoveryFilters,
  MenuCategory,
  MenuItem,
  OperatingHours,
  Restaurant,
  ServiceResult,
  SpecialOffer,
} from '../types';

function unconfiguredResult<T>(emptyValue: T): ServiceResult<T> {
  return {
    data: emptyValue,
    status: 'unconfigured',
    error: null,
  };
}

export interface RestaurantDetailBundle {
  restaurant: Restaurant;
  hours: OperatingHours[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  reviews: CustomerReview[];
}

export function createRestaurantService(client: SupabaseClient | null) {
  async function listRestaurants(
    filters: DiscoveryFilters = {},
    limit = 12
  ): Promise<ServiceResult<Restaurant[]>> {
    if (!client) {
      return unconfiguredResult<Restaurant[]>([]);
    }

    try {
      let query = client
        .from('restaurants')
        .select(
          `id, owner_id, hotel_id, slug, name, brand_name, branch_name, restaurant_category, description, cuisine,
           city, district, state, pin_code, neighborhood, address, latitude, longitude, phone, email, website_url,
           price_tier, rating_avg, review_count, cover_image_url, logo_url, gallery_urls, facilities, status,
           is_verified, is_featured, source_type, listing_type, publication_status, seating_capacity,
           dining_options, operating_hours_json, menu_document_url, is_active, last_verified_at,
           is_accepting_reservations, default_booking_duration_minutes, special_offer_label, timezone, created_at,
           operating_hours:restaurant_operating_hours(id, restaurant_id, day_of_week, open_time, close_time, is_closed)`
        )
        .eq('status', 'approved')
        .eq('publication_status', 'published')
        .eq('is_active', true)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit);

      if (filters.query && filters.query.trim()) {
        const sanitized = filters.query.trim().replace(/[,%()]/g, '');
        if (sanitized) {
          query = query.or(
            `name.ilike.%${sanitized}%,cuisine.ilike.%${sanitized}%,neighborhood.ilike.%${sanitized}%`
          );
        }
      }

      if (filters.cuisine && filters.cuisine.trim()) {
        query = query.ilike('cuisine', `%${filters.cuisine.trim()}%`);
      }

      if (filters.location && filters.location.trim()) {
        const cityOnly = filters.location.split(',')[0].trim();
        if (cityOnly) {
          query = query.ilike('city', `%${cityOnly}%`);
        }
      }

      if (filters.minRating && filters.minRating > 0) {
        query = query.gte('rating_avg', filters.minRating);
      }

      if (filters.priceTier) {
        query = query.eq('price_tier', filters.priceTier);
      }

      if (filters.availableOnly) {
        query = query.eq('is_accepting_reservations', true);
      }

      if (filters.sort === 'rating') {
        query = query.order('rating_avg', { ascending: false, nullsFirst: false });
      } else if (filters.sort === 'newest') {
        query = query.order('created_at', { ascending: false });
      } else if (filters.sort === 'offers') {
        query = query
          .not('special_offer_label', 'is', null)
          .order('created_at', { ascending: false });
      } else {
        query = query.order('review_count', { ascending: false });
      }

      const { data, error } = await query;

      if (error) {
        return { data: [], status: 'error', error: error.message };
      }

      let rows = (data ?? []) as unknown as Restaurant[];

      if (filters.openNow) {
        rows = rows.filter((r) => isRestaurantOpenNow(r.operating_hours));
      }

      return {
        data: rows,
        status: 'success',
        error: null,
      };
    } catch (err) {
      return {
        data: [],
        status: 'error',
        error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
      };
    }
  }

  return {
    searchRestaurants: (filters: DiscoveryFilters, limit = 30) =>
      listRestaurants(filters, limit),

    getPopular: (limit = 6) => listRestaurants({ sort: 'popular' }, limit),

    getTopRated: (limit = 6) => listRestaurants({ sort: 'rating' }, limit),

    getNearby: (location: string, limit = 6) =>
      listRestaurants({ location, sort: 'nearby' }, limit),

    getNewlyAdded: (limit = 6) => listRestaurants({ sort: 'newest' }, limit),

    async getSpecialOffers(limit = 6): Promise<ServiceResult<SpecialOffer[]>> {
      if (!client) {
        return unconfiguredResult<SpecialOffer[]>([]);
      }
      try {
        const { data, error } = await client
          .from('restaurants')
          .select('id, name, special_offer_label, cover_image_url, description')
          .eq('status', 'approved')
          .not('special_offer_label', 'is', null)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) {
          return { data: [], status: 'error', error: error.message };
        }

        const mapped: SpecialOffer[] = (data ?? []).map((row: Record<string, unknown>) => ({
          id: String(row.id),
          restaurant_id: String(row.id),
          restaurant_name: String(row.name ?? ''),
          title: String(row.special_offer_label ?? ''),
          description: String(row.description ?? 'Available on participating dining reservations.'),
          valid_until: null,
          cover_image_url: row.cover_image_url ? String(row.cover_image_url) : null,
        }));

        return { data: mapped, status: 'success', error: null };
      } catch (err) {
        return {
          data: [],
          status: 'error',
          error: err instanceof Error ? err.message : 'Unable to load offers.',
        };
      }
    },

    async getRecentReviews(limit = 6): Promise<ServiceResult<CustomerReview[]>> {
      if (!client) {
        return unconfiguredResult<CustomerReview[]>([]);
      }
      try {
        const { data, error } = await client
          .from('reviews')
          .select('id, restaurant_id, author_name, rating, comment, created_at, restaurants!inner(name, status)')
          .eq('is_visible', true)
          .eq('restaurants.status', 'approved')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) {
          return { data: [], status: 'error', error: error.message };
        }

        const mapped: CustomerReview[] = (data ?? []).map((row: Record<string, unknown>) => {
          const restaurantRel = row.restaurants as { name?: string } | null;
          return {
            id: String(row.id),
            restaurant_id: String(row.restaurant_id),
            restaurant_name: restaurantRel?.name ?? 'Restaurant',
            author_name: String(row.author_name ?? 'Verified Diner'),
            rating: Number(row.rating ?? 0),
            comment: String(row.comment ?? ''),
            created_at: String(row.created_at ?? ''),
          };
        });

        return { data: mapped, status: 'success', error: null };
      } catch (err) {
        return {
          data: [],
          status: 'error',
          error: err instanceof Error ? err.message : 'Unable to load reviews.',
        };
      }
    },

    async getRestaurantById(id: string): Promise<ServiceResult<Restaurant | null>> {
      if (!client) {
        return unconfiguredResult<Restaurant | null>(null);
      }
      try {
        const { data, error } = await client
          .from('restaurants')
          .select(
            `id, owner_id, hotel_id, slug, name, brand_name, branch_name, restaurant_category, description, cuisine,
             city, district, state, pin_code, neighborhood, address, latitude, longitude, phone, email, website_url,
             price_tier, rating_avg, review_count, cover_image_url, logo_url, gallery_urls, facilities, status,
             is_verified, last_verified_at, is_accepting_reservations, default_booking_duration_minutes,
             special_offer_label, timezone, created_at`
          )
          .eq('id', id)
          .eq('status', 'approved')
          .maybeSingle();

        if (error) {
          return { data: null, status: 'error', error: error.message };
        }

        return { data: (data as Restaurant) ?? null, status: 'success', error: null };
      } catch (err) {
        return {
          data: null,
          status: 'error',
          error: err instanceof Error ? err.message : 'Unable to load restaurant.',
        };
      }
    },

    async getRestaurantDetailBundle(
      id: string
    ): Promise<ServiceResult<RestaurantDetailBundle | null>> {
      if (!client) {
        return unconfiguredResult<RestaurantDetailBundle | null>(null);
      }

      try {
        const { data: restaurantData, error: restError } = await client
          .from('restaurants')
          .select(
            `id, owner_id, hotel_id, slug, name, brand_name, branch_name, restaurant_category, description, cuisine,
             city, district, state, pin_code, neighborhood, address, latitude, longitude, phone, email, website_url,
             price_tier, rating_avg, review_count, cover_image_url, logo_url, gallery_urls, facilities, status,
             is_verified, last_verified_at, is_accepting_reservations, default_booking_duration_minutes,
             special_offer_label, timezone, created_at`
          )
          .eq('id', id)
          .eq('status', 'approved')
          .maybeSingle();

        if (restError) {
          return { data: null, status: 'error', error: restError.message };
        }
        if (!restaurantData) {
          return { data: null, status: 'success', error: null };
        }

        const [hoursRes, catRes, itemRes, reviewRes] = await Promise.all([
          client
            .from('restaurant_operating_hours')
            .select('id, restaurant_id, day_of_week, open_time, close_time, is_closed')
            .eq('restaurant_id', id)
            .order('day_of_week', { ascending: true }),
          client
            .from('menu_categories')
            .select('id, restaurant_id, name, description, sort_order, is_active')
            .eq('restaurant_id', id)
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          client
            .from('menu_items')
            .select(
              'id, restaurant_id, category_id, name, description, price_cents, currency, image_url, dietary, allergens, is_available, is_featured, is_archived, preparation_time_mins, popular_order_count, sort_order'
            )
            .eq('restaurant_id', id)
            .or('is_archived.is.null,is_archived.eq.false')
            .order('sort_order', { ascending: true }),
          client
            .from('reviews')
            .select('id, restaurant_id, author_name, rating, comment, created_at')
            .eq('restaurant_id', id)
            .eq('is_visible', true)
            .order('created_at', { ascending: false })
            .limit(20),
        ]);

        const restaurant = restaurantData as Restaurant;
        const reviews: CustomerReview[] = (reviewRes.data ?? []).map((r: Record<string, unknown>) => ({
          id: String(r.id),
          restaurant_id: String(r.restaurant_id),
          restaurant_name: restaurant.name,
          author_name: String(r.author_name ?? 'Verified Diner'),
          rating: Number(r.rating ?? 0),
          comment: String(r.comment ?? ''),
          created_at: String(r.created_at ?? ''),
        }));

        return {
          data: {
            restaurant,
            hours: (hoursRes.data ?? []) as OperatingHours[],
            categories: (catRes.data ?? []) as MenuCategory[],
            menuItems: (itemRes.data ?? []) as MenuItem[],
            reviews,
          },
          status: 'success',
          error: null,
        };
      } catch (err) {
        return {
          data: null,
          status: 'error',
          error: err instanceof Error ? err.message : 'Unable to load restaurant details.',
        };
      }
    },

    async submitReview(payload: {
      restaurantId: string;
      customerProfileId: string;
      authorName: string;
      rating: number;
      comment: string;
    }): Promise<{ error: string | null }> {
      if (!client) {
        return { error: 'Supabase is not configured.' };
      }

      const { error } = await client.from('reviews').insert({
        restaurant_id: payload.restaurantId,
        customer_profile_id: payload.customerProfileId,
        author_name: payload.authorName.trim(),
        rating: payload.rating,
        comment: payload.comment.trim(),
      });

      return { error: error ? error.message : null };
    },
  };
}

export const restaurantService = createRestaurantService(defaultSupabase);
