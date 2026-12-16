/**
 * ============================================================================
 * RESTORA RECOVERED SHOWCASE CATALOG & SAFE MERGE HELPERS
 * (src/data/showcaseRecovery.ts)
 * ============================================================================
 * Restores the 8 original RESTORA showcase luxury hotels, 8 original Indian
 * heritage & dining restaurants, and digital menu catalogs cleanly tagged as
 * `sourceType: 'showcase'` so they:
 *   1. Always populate Customer Discovery alongside published Admin listings.
 *   2. Remain clearly distinguished from Supabase Admin-managed listings.
 *   3. Cannot be accidentally modified or deleted via Admin CRUD operations.
 *   4. Deduplicate automatically against Supabase rows by normalized identity.
 * ============================================================================
 */

import {
  DEMO_INDIAN_RESTAURANTS,
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
} from './indianDemoData';
import { LUXURY_HOTELS, type LuxuryHotelRecord } from './luxuryHotelsData';
import type { MenuCategory, MenuItem, Restaurant } from '../types';

export const RECOVERED_SHOWCASE_HOTELS: LuxuryHotelRecord[] = LUXURY_HOTELS.map((hotel, index) => ({
  ...hotel,
  slug: hotel.slug ?? hotel.id,
  sourceType: 'showcase',
  listingType: 'hotel',
  isFeatured: index < 4 || Boolean(hotel.isVerified),
  publicationStatus: 'published',
  acceptingReservations: hotel.acceptingReservations ?? true,
}));

export const RECOVERED_SHOWCASE_RESTAURANTS: Restaurant[] = DEMO_INDIAN_RESTAURANTS.map(
  (rest, index) => {
    const categoryFromCuisine =
      rest.price_tier === 4
        ? 'Luxury Hotel Dining'
        : rest.cuisine.includes('South Indian') || rest.cuisine.includes('Kerala')
        ? 'Traditional Regional'
        : rest.cuisine.includes('Goan')
        ? 'Resort Dining'
        : index % 2 === 0
        ? 'Fine Dining'
        : 'Family Restaurant';

    return {
      ...rest,
      restaurant_category: rest.restaurant_category ?? categoryFromCuisine,
      source_type: 'showcase',
      listing_type: 'restaurant',
      publication_status: 'published',
      is_featured: index < 6,
      is_verified: true,
      is_active: true,
    };
  }
);

export const RECOVERED_SHOWCASE_MENU_CATEGORIES: MenuCategory[] =
  RECOVERED_SHOWCASE_RESTAURANTS.flatMap((rest) =>
    DEMO_MENU_CATEGORIES.map((cat) => ({
      ...cat,
      id: rest.id === 'demo-rest-surya-mahal' ? cat.id : `${rest.id}-${cat.id}`,
      restaurant_id: rest.id,
    }))
  );

export const RECOVERED_SHOWCASE_MENU_ITEMS: MenuItem[] =
  RECOVERED_SHOWCASE_RESTAURANTS.flatMap((rest) =>
    DEMO_MENU_ITEMS.map((item) => ({
      ...item,
      id: rest.id === 'demo-rest-surya-mahal' ? item.id : `${rest.id}-${item.id}`,
      restaurant_id: rest.id,
      category_id:
        rest.id === 'demo-rest-surya-mahal' ? item.category_id : `${rest.id}-${item.category_id}`,
    }))
  );

function identityKey(item: { id?: string; slug?: string; name: string; city: string }): string {
  return `${item.name.trim().toLowerCase()}|${item.city.trim().toLowerCase()}`;
}

/**
 * Merges live Supabase published listings (first, preserving admin edits and newly added
 * properties) with recovered RESTORA showcase listings without creating duplicates.
 */
export function mergeShowcaseWithLiveListings<
  T extends { id: string; slug?: string; name: string; city: string }
>(liveListings: T[], showcaseListings: T[]): T[] {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenKeys = new Set<string>();
  const merged: T[] = [];

  for (const item of liveListings) {
    seenIds.add(item.id);
    if (item.slug) seenSlugs.add(item.slug.trim().toLowerCase());
    seenKeys.add(identityKey(item));
    merged.push(item);
  }

  for (const showcase of showcaseListings) {
    const slugKey = showcase.slug?.trim().toLowerCase();
    if (
      seenIds.has(showcase.id) ||
      (slugKey && seenSlugs.has(slugKey)) ||
      seenKeys.has(identityKey(showcase))
    ) {
      continue;
    }
    seenIds.add(showcase.id);
    if (slugKey) seenSlugs.add(slugKey);
    seenKeys.add(identityKey(showcase));
    merged.push(showcase);
  }

  return merged;
}
