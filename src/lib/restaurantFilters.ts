import { isRestaurantOpenNow } from './reservationRules';
import type { Restaurant } from '../types';

export interface RestaurantFilterCriteria {
  query?: string;
  cuisine?: string;
  location?: string;
  category?: string;
  minRating?: number;
  priceTier?: number | null;
  vegetarianOnly?: boolean;
  availableOnly?: boolean;
  openNowOnly?: boolean;
  verifiedOnly?: boolean;
  matchingDishRestaurantIds?: Set<string>;
  sortBy?: 'popular' | 'rating' | 'price_low' | 'price_high' | 'recent';
}

const VEG_FRIENDLY_CUISINES = [
  'south indian',
  'rajasthani',
  'modern indian',
  'north indian',
  'mughlai',
  'hyderabadi',
];

export function hasVegetarianOptions(restaurant: Restaurant): boolean {
  const hay = `${restaurant.cuisine} ${restaurant.description ?? ''}`.toLowerCase();
  if (hay.includes('veg') || hay.includes('thali') || hay.includes('dal') || hay.includes('paneer')) {
    return true;
  }
  return VEG_FRIENDLY_CUISINES.some((term) => hay.includes(term));
}

export function filterRestaurants(
  restaurants: Restaurant[],
  criteria: RestaurantFilterCriteria,
  now: Date = new Date()
): Restaurant[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  const cuisine = (criteria.cuisine ?? '').trim().toLowerCase();
  const location = (criteria.location ?? '').trim().toLowerCase();
  const category = (criteria.category ?? '').trim().toLowerCase();

  const filtered = restaurants.filter((r) => {
    if (q) {
      const hay = `${r.name} ${r.brand_name ?? ''} ${r.branch_name ?? ''} ${r.restaurant_category ?? ''} ${r.cuisine} ${r.city} ${r.district ?? ''} ${r.state ?? ''} ${r.pin_code ?? ''} ${r.neighborhood ?? ''} ${r.address ?? ''} ${r.description ?? ''}`.toLowerCase();
      const dishMatch = criteria.matchingDishRestaurantIds?.has(r.id) ?? false;
      if (!hay.includes(q) && !dishMatch) return false;
    }

    if (category && category !== 'all' && category !== 'all categories') {
      const catHay = `${r.restaurant_category ?? ''} ${r.cuisine} ${r.description ?? ''}`.toLowerCase();
      if (!catHay.includes(category)) return false;
    }

    if (cuisine && cuisine !== 'all' && cuisine !== 'all cuisines') {
      if (!r.cuisine.toLowerCase().includes(cuisine)) return false;
    }

    if (location && location !== 'all' && location !== 'all cities') {
      const cityToken = location.split(',')[0].trim();
      if (!r.city.toLowerCase().includes(cityToken)) return false;
    }

    if (criteria.verifiedOnly && !r.is_verified && r.status !== 'approved') {
      return false;
    }

    if (criteria.minRating && criteria.minRating > 0) {
      if ((r.rating_avg ?? 0) < criteria.minRating) return false;
    }

    if (criteria.priceTier && criteria.priceTier > 0) {
      if (r.price_tier !== criteria.priceTier) return false;
    }

    if (criteria.vegetarianOnly && !hasVegetarianOptions(r)) {
      return false;
    }

    if (criteria.availableOnly && !r.is_accepting_reservations) {
      return false;
    }

    if (criteria.openNowOnly && !isRestaurantOpenNow(r.operating_hours, now)) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (criteria.sortBy === 'rating') {
    sorted.sort((a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0));
  } else if (criteria.sortBy === 'price_low') {
    sorted.sort((a, b) => a.price_tier - b.price_tier);
  } else if (criteria.sortBy === 'price_high') {
    sorted.sort((a, b) => b.price_tier - a.price_tier);
  } else if (criteria.sortBy === 'recent') {
    sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } else {
    sorted.sort((a, b) => (b.review_count ?? 0) - (a.review_count ?? 0));
  }
  return sorted;
}
