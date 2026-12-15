import { isDemoModeEnabled } from '../config/environment';
import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA, RESTAURANT_MEDIA } from '../config/media';
import {
  DEMO_INDIAN_RESTAURANTS,
  DEMO_MENU_ITEMS,
  DEMO_RESERVATIONS,
  type DemoReservation,
} from '../data/indianDemoData';
import type { Restaurant } from '../types';

export interface ExclusiveExperience {
  id: string;
  title: string;
  venueId: string;
  venueName: string;
  city: string;
  priceInr: number;
  guestsLabel: string;
  description: string;
  image: string;
}

export interface SpecialOfferItem {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  discountLabel: string;
  restaurantId: string;
  restaurantName: string;
  city: string;
  validUntil: string;
  image: string;
}

export const EXCLUSIVE_EXPERIENCES: ExclusiveExperience[] = [
  {
    id: 'exp-1',
    title: 'Candlelit Botanical Courtyard Table',
    venueId: 'demo-rest-surya-mahal',
    venueName: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    priceInr: 4200,
    guestsLabel: '2–4 Guests · Garden Pergola',
    description:
      'Seven-course royal degustation beneath lantern-lit canopies with bespoke zero-proof pairings at dusk.',
    image: LUXURY_HOTEL_MEDIA.botanical_garden_dining.src,
  },
  {
    id: 'exp-2',
    title: 'Chef’s Charcoal Sigri & Velvet Salon',
    venueId: 'demo-rest-amber-terrace',
    venueName: 'Amber Terrace & Haveli Grill',
    city: 'Jaipur',
    priceInr: 3400,
    guestsLabel: '2–6 Guests · Sculpted Booths',
    description:
      'Interactive rooftop tasting plated tableside in custom mocha velvet banquettes overlooking twilight skylines.',
    image: LUXURY_HOTEL_MEDIA.velvet_booths_seating.src,
  },
  {
    id: 'exp-3',
    title: 'Solstice Infinity Pool Sunset Cabana',
    venueId: 'demo-rest-vagator-palms',
    venueName: 'Vagator Palms Coastal Deck',
    city: 'Goa',
    priceInr: 2950,
    guestsLabel: '4–8 Guests · Poolside Pavilion',
    description:
      'Fresh coastal catch served inside a private woven cabana beside our cliffside limestone infinity pool.',
    image: LUXURY_HOTEL_MEDIA.infinity_pool_terrace.src,
  },
];

export const SPECIAL_OFFERS: SpecialOfferItem[] = [
  {
    id: 'off-1',
    title: '15% Off Chef’s Rooftop Tasting Menu',
    subtitle: 'Complimentary saffron welcome drink included for weekday dinner bookings.',
    code: 'RESTORA15',
    discountLabel: '15% Off Tasting',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    city: 'Jaipur',
    validUntil: 'Valid through Dec 31',
    image: CULINARY_MEDIA.gourmet_tasting_plate.src,
  },
  {
    id: 'off-2',
    title: 'Complimentary Kesar & Botanical Elixir Flight',
    subtitle: 'Served tableside for every reserved lakefront party of two or more.',
    code: 'SURYAROYAL',
    discountLabel: 'Welcome Pairing',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    validUntil: 'Valid all week',
    image: CULINARY_MEDIA.artisan_dessert_cocktail.src,
  },
  {
    id: 'off-3',
    title: 'Weekend Royal Sadya Feast · ₹1,250',
    subtitle: 'Traditional 22-item banana-leaf feast with freshly brewed Mylapore filter kaapi.',
    code: 'DAKSHIN22',
    discountLabel: 'Festive Prix Fixe',
    restaurantId: 'demo-rest-dakshin-mandapam',
    restaurantName: 'Dakshin Mandapam Thali Hall',
    city: 'Chennai',
    validUntil: 'Sat & Sun Lunch',
    image: RESTAURANT_MEDIA.dakshin_mandapam.src,
  },
  {
    id: 'off-4',
    title: 'Private Salon Champagne & Patisserie Upgrade',
    subtitle: 'Reserve any evening private suite at Zafraan Darbar and enjoy our signature royal dessert course.',
    code: 'ZAFRAAN',
    discountLabel: 'Dessert On Us',
    restaurantId: 'demo-rest-zafraan-darbar',
    restaurantName: 'Zafraan Darbar',
    city: 'Delhi',
    validUntil: 'Dinner Service',
    image: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
  },
];

const FAVORITES_KEY = 'restora_favorites';
const HOTEL_FAVORITES_KEY = 'restora_favorite_hotels';
const BOOKINGS_KEY = 'restora_demo_bookings';

/**
 * Frontend-only service layer designed so Supabase can drop in seamlessly later
 * without changing UI components.
 */
export const mockPlatformService = {
  getApprovedRestaurants(): Restaurant[] {
    return DEMO_INDIAN_RESTAURANTS.filter((r) => r.status === 'approved');
  },

  getAllRestaurants(): Restaurant[] {
    return DEMO_INDIAN_RESTAURANTS;
  },

  getRestaurantById(idOrSlug: string): Restaurant | undefined {
    return DEMO_INDIAN_RESTAURANTS.find((r) => r.id === idOrSlug || r.slug === idOrSlug);
  },

  getTrendingDishes() {
    return DEMO_MENU_ITEMS.slice(0, 6);
  },

  getFavoriteIds(): string[] {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      if (!raw) {
        return isDemoModeEnabled() ? ['demo-rest-surya-mahal', 'demo-rest-dakshin-mandapam'] : [];
      }
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  },

  toggleFavoriteId(restaurantId: string): string[] {
    const current = this.getFavoriteIds();
    const next = current.includes(restaurantId)
      ? current.filter((id) => id !== restaurantId)
      : [...current, restaurantId];
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  },

  getFavoriteHotelIds(): string[] {
    try {
      const raw = window.localStorage.getItem(HOTEL_FAVORITES_KEY);
      if (!raw) return isDemoModeEnabled() ? ['hotel-aurelia-palace', 'hotel-surya-grand-palace'] : [];
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  },

  toggleFavoriteHotelId(hotelId: string): string[] {
    const current = this.getFavoriteHotelIds();
    const next = current.includes(hotelId)
      ? current.filter((id) => id !== hotelId)
      : [...current, hotelId];
    try {
      window.localStorage.setItem(HOTEL_FAVORITES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  },

  getDemoBookings(): DemoReservation[] {
    if (!isDemoModeEnabled()) return [];
    try {
      const raw = window.localStorage.getItem(BOOKINGS_KEY);
      if (!raw) return DEMO_RESERVATIONS;
      return JSON.parse(raw) as DemoReservation[];
    } catch {
      return DEMO_RESERVATIONS;
    }
  },

  addDemoBooking(booking: DemoReservation): DemoReservation[] {
    const next = [booking, ...this.getDemoBookings()];
    try {
      window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  },

  updateDemoBookingStatus(id: string, status: DemoReservation['status']): DemoReservation[] {
    const next = this.getDemoBookings().map((b) => (b.id === id ? { ...b, status } : b));
    try {
      window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  },

  modifyDemoBooking(
    id: string,
    patch: Partial<
      Pick<
        DemoReservation,
        | 'date'
        | 'time'
        | 'partySize'
        | 'specialRequests'
        | 'seatingPreference'
        | 'occasion'
        | 'historyLog'
      >
    >
  ): DemoReservation[] {
    const next = this.getDemoBookings().map((b) => (b.id === id ? { ...b, ...patch } : b));
    try {
      window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  },
};
