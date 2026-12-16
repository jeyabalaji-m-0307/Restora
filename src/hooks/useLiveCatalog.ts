/**
 * ============================================================================
 * RESTORA LIVE CATALOG HOOK (Supabase Production + Controlled Demo Gating)
 * (src/hooks/useLiveCatalog.ts)
 * ============================================================================
 * Single source of truth for approved Restaurants, verified Hotels, Menus,
 * Reviews, and User Favorites across the Customer Portal.
 * In production (`!isDemoModeEnabled()`), NEVER falls back to demo arrays.
 * ============================================================================
 */

import { useCallback, useEffect, useId, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
import {
  DEMO_REVIEWS,
} from '../data/indianDemoData';
import type { LuxuryHotelRecord } from '../data/luxuryHotelsData';
import {
  mergeShowcaseWithLiveListings,
  RECOVERED_SHOWCASE_HOTELS,
  RECOVERED_SHOWCASE_MENU_ITEMS,
  RECOVERED_SHOWCASE_RESTAURANTS,
} from '../data/showcaseRecovery';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { livePlatformService, type LiveHotelRow } from '../services/livePlatformService';
import { mockPlatformService } from '../services/mockPlatformService';
import { createRestaurantService } from '../services/restaurantService';
import type { CustomerReview, MenuItem, RegionalSpeciality, Restaurant } from '../types';
import { useAuth } from './useAuth';

function mapLiveHotelToRecord(row: LiveHotelRow, linkedRestaurantIds: string[]): LuxuryHotelRecord {
  const heroSrc = row.cover_image_url || '';
  const categoryImgs = Object.values(row.gallery_categories ?? {})
    .flat()
    .filter((u): u is string => Boolean(u));
  const mergedUrls = Array.from(
    new Set([...(Array.isArray(row.gallery_urls) ? row.gallery_urls : []), ...categoryImgs].filter(Boolean))
  );
  const gallery = mergedUrls.map((src, i) => ({
    title: `${row.name} View ${i + 1}`,
    category: 'Architecture' as const,
    src,
    alt: `${row.name} in ${row.city}`,
  }));

  const verifiedStar =
    typeof row.star_rating === 'number' && Number.isFinite(row.star_rating) && row.star_rating > 0
      ? row.star_rating
      : 0;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    propertyCategory: row.property_category || 'Verified Hospitality Property',
    priceRange: row.price_range ?? null,
    priceBand:
      row.price_range === '₹₹₹₹'
        ? 'ultra'
        : row.price_range === '₹₹₹'
        ? 'upscale'
        : 'moderate',
    acceptingReservations: row.accepting_reservations ?? true,
    sourceType: row.source_type === 'showcase' ? 'showcase' : row.source_type === 'owner' ? 'owner' : 'admin',
    listingType: row.listing_type === 'restaurant' ? 'restaurant' : 'hotel',
    isFeatured: Boolean(row.is_featured),
    publicationStatus: row.publication_status ?? 'published',
    country: row.country || 'India',
    countryCode: 'IN',
    currencyCode: 'INR',
    timeZone: 'Asia/Kolkata',
    entityKind: 'hotel',
    isDemonstrationProperty: false,
    tagline: row.description || `Verified hospitality & dining in ${row.city}, ${row.state}.`,
    architecturalStyle: row.restaurant_type || 'Indian Heritage & Contemporary Hospitality',
    cuisines: Array.isArray(row.cuisine_types) ? row.cuisine_types : [],
    city: row.city,
    region: row.state,
    state: row.state,
    pinCode: row.pin_code,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    isVerified: Boolean(
      row.is_verified || (row.status === 'approved' && row.verification_status === 'verified')
    ),
    starRating: verifiedStar,
    guestScore: verifiedStar,
    reviewCount: 0,
    heroImage: heroSrc,
    lobbyImage: gallery[0]?.src ?? heroSrc,
    diningHighlightImage: gallery[1]?.src ?? heroSrc,
    gallery:
      gallery.length > 0
        ? gallery
        : heroSrc
        ? [{ title: row.name, category: 'Architecture', src: heroSrc, alt: row.name }]
        : [],
    description: row.description || `Verified partner property in ${row.city}, ${row.state}.`,
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    guestFacilities: Array.isArray(row.special_facilities)
      ? row.special_facilities
      : Array.isArray(row.amenities)
      ? row.amenities
      : [],
    locationSummary: {
      landmark: row.area || row.district || row.city,
      transferTime: row.pin_code ? `PIN ${row.pin_code}` : row.state,
      neighborhoodNote: row.address || `${row.city}, ${row.state}`,
    },
    diningExperiences: [],
    atmosphereTags: ['heritage'],
    seatingEnvironments: ['indoor', 'outdoor'],
    occasions: ['Fine Dining', 'Private Celebration'],
    featuredRestaurantIds: linkedRestaurantIds,
    primaryVirtualRestaurantId: linkedRestaurantIds[0] ?? '',
    address: `${row.address ?? row.city}, ${row.city}, ${row.state}${row.pin_code ? ` ${row.pin_code}` : ''}`,
    conciergePhone: row.phone || 'Contact venue directly',
    highlights: [
      { label: 'Location', value: `${row.city}, ${row.state}` },
      {
        label: 'Verification',
        value:
          row.is_verified || row.status === 'approved'
            ? 'Verified Partner'
            : row.verification_status || row.status,
      },
    ],
    reviews: [],
  };
}

export function useLiveCatalog() {
  const { profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const catalogChannelSuffix = useId().replace(/:/g, '');

  const [restaurants, setRestaurants] = useState<Restaurant[]>(RECOVERED_SHOWCASE_RESTAURANTS);
  const [hotels, setHotels] = useState<LuxuryHotelRecord[]>(RECOVERED_SHOWCASE_HOTELS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(RECOVERED_SHOWCASE_MENU_ITEMS);
  const [reviews, setReviews] = useState<CustomerReview[]>(() =>
    demoAllowed ? DEMO_REVIEWS : []
  );
  const [regionalSpecialities, setRegionalSpecialities] = useState<RegionalSpeciality[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    demoAllowed ? mockPlatformService.getFavoriteIds() : []
  );
  const [favoriteHotelIds, setFavoriteHotelIds] = useState<string[]>(() =>
    demoAllowed ? mockPlatformService.getFavoriteHotelIds() : []
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadCatalog = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setRestaurants(RECOVERED_SHOWCASE_RESTAURANTS);
      setHotels(RECOVERED_SHOWCASE_HOTELS);
      setMenuItems(RECOVERED_SHOWCASE_MENU_ITEMS);
      setReviews(demoAllowed ? DEMO_REVIEWS : []);
      setRegionalSpecialities([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const restSvc = createRestaurantService(supabase);
      const [liveRestaurantsRes, liveHotels, { data: liveMenus }, liveReviewsRes, { data: liveRegional }] =
        await Promise.all([
          restSvc.searchRestaurants({}, 80),
          livePlatformService.fetchVerifiedHotels(),
          supabase
            .from('menu_items')
            .select('*')
            .eq('is_available', true)
            .or('is_archived.is.null,is_archived.eq.false')
            .limit(200),
          restSvc.getRecentReviews(20),
          supabase
            .from('regional_specialities')
            .select('*')
            .order('is_featured', { ascending: false })
            .limit(60),
        ]);

      const liveRestaurants = (liveRestaurantsRes.data ?? []).filter((r) => {
        const pub = r.publication_status ?? 'published';
        const active = r.is_active ?? true;
        return r.status === 'approved' && pub === 'published' && active;
      });
      const liveReviews = liveReviewsRes.data ?? [];

      const mergedRestaurants = mergeShowcaseWithLiveListings(
        liveRestaurants,
        RECOVERED_SHOWCASE_RESTAURANTS
      ).sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)));
      setRestaurants(mergedRestaurants);

      const mappedLiveHotels = liveHotels.map((h: LiveHotelRow) =>
        mapLiveHotelToRecord(
          h,
          mergedRestaurants
            .filter((r: Restaurant) => r.hotel_id === h.id)
            .map((r: Restaurant) => r.id)
        )
      );
      const mergedHotels = mergeShowcaseWithLiveListings(
        mappedLiveHotels,
        RECOVERED_SHOWCASE_HOTELS
      ).sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      setHotels(mergedHotels);

      const liveMenuArray = (liveMenus ?? []) as MenuItem[];
      const seenMenuIds = new Set(liveMenuArray.map((m) => m.id));
      setMenuItems([
        ...liveMenuArray,
        ...RECOVERED_SHOWCASE_MENU_ITEMS.filter((m) => !seenMenuIds.has(m.id)),
      ]);

      if (!demoAllowed || liveReviews.length > 0) {
        setReviews(liveReviews);
      }

      if (liveRegional) {
        setRegionalSpecialities(liveRegional as RegionalSpeciality[]);
      }
    } finally {
      setLoading(false);
    }
  }, [demoAllowed]);

  useEffect(() => {
    void loadCatalog();
    if (!isSupabaseConfigured || !supabase) return undefined;

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-public-catalog-${catalogChannelSuffix}`,
      tables: [
        { table: 'restaurants' },
        { table: 'hotels' },
        { table: 'hotel_images' },
        { table: 'menu_categories' },
        { table: 'menu_items' },
        { table: 'regional_specialities' },
        { table: 'reviews' },
      ],
      onSync: () => {
        void loadCatalog();
      },
    });
  }, [catalogChannelSuffix, loadCatalog]);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !profile?.id) return undefined;
    const client = supabase;
    const profileId = profile.id;

    const loadFavorites = () => {
      void livePlatformService.fetchSavedRestaurantIds(profileId).then((ids) => {
        setFavoriteIds(ids);
      });
      void client
        .from('saved_hotels')
        .select('hotel_id')
        .eq('customer_profile_id', profileId)
        .then(({ data }) => {
          setFavoriteHotelIds((data ?? []).map((row) => String(row.hotel_id)));
        });
    };

    loadFavorites();

    return subscribeTablesWithReconnect({
      client,
      channelName: `restora-favorites-${profileId}-${catalogChannelSuffix}`,
      tables: [
        { table: 'saved_restaurants', filter: `customer_profile_id=eq.${profileId}` },
        { table: 'saved_hotels', filter: `customer_profile_id=eq.${profileId}` },
      ],
      onSync: loadFavorites,
    });
  }, [catalogChannelSuffix, demoAllowed, profile?.id]);

  const toggleFavorite = useCallback(
    async (restaurantId: string): Promise<string[]> => {
      if (demoAllowed) {
        const next = mockPlatformService.toggleFavoriteId(restaurantId);
        setFavoriteIds(next);
        return next;
      }
      const currentlySaved = favoriteIds.includes(restaurantId);
      const next = currentlySaved
        ? favoriteIds.filter((id) => id !== restaurantId)
        : [...favoriteIds, restaurantId];
      setFavoriteIds(next);
      if (profile?.id) {
        await livePlatformService.toggleSavedRestaurant(profile.id, restaurantId, !currentlySaved);
      }
      return next;
    },
    [demoAllowed, favoriteIds, profile?.id]
  );

  const toggleFavoriteHotel = useCallback(
    async (hotelId: string): Promise<string[]> => {
      if (demoAllowed) {
        const next = mockPlatformService.toggleFavoriteHotelId(hotelId);
        setFavoriteHotelIds(next);
        return next;
      }
      const currentlySaved = favoriteHotelIds.includes(hotelId);
      const next = currentlySaved
        ? favoriteHotelIds.filter((id) => id !== hotelId)
        : [...favoriteHotelIds, hotelId];
      setFavoriteHotelIds(next);
      if (profile?.id && supabase) {
        if (!currentlySaved) {
          await supabase.from('saved_hotels').upsert({ customer_profile_id: profile.id, hotel_id: hotelId });
        } else {
          await supabase
            .from('saved_hotels')
            .delete()
            .eq('customer_profile_id', profile.id)
            .eq('hotel_id', hotelId);
        }
      }
      return next;
    },
    [demoAllowed, favoriteHotelIds, profile?.id]
  );

  return {
    restaurants,
    hotels,
    menuItems,
    reviews,
    regionalSpecialities,
    favoriteIds,
    favoriteHotelIds,
    loading,
    reloadCatalog: loadCatalog,
    toggleFavorite,
    toggleFavoriteHotel,
  };
}
