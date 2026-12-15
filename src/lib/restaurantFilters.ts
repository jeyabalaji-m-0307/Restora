import { isRestaurantOpenNow } from './reservationRules';
import type { Restaurant } from '../types';

export interface RestaurantFilterCriteria {
  query?: string;
  cuisine?: string;
  location?: string;
  minRating?: number;
  priceTier?: number | null;
  vegetarianOnly?: boolean;
  availableOnly?: boolean;
  openNowOnly?: boolean;
  sortBy?: 'popular' | 'rating' | 'price_low' | 'price_high';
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

  const filtered = restaurants.filter((r) => {
    if (q) {
      const hay = `${r.name} ${r.cuisine} ${r.city} ${r.neighborhood ?? ''} ${r.description ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (cuisine && cuisine !== 'all' && cuisine !== 'all cuisines') {
      if (!r.cuisine.toLowerCase().includes(cuisine)) return false;
    }

    if (location && location !== 'all' && location !== 'all cities') {
      const cityToken = location.split(',')[0].trim();
      if (!r.city.toLowerCase().includes(cityToken)) return false;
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
  } else {
    sorted.sort((a, b) => (b.review_count ?? 0) - (a.review_count ?? 0));
  }
  return sorted;
}
