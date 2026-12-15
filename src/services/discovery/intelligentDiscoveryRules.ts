import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import type { Restaurant } from '../../types';
import { formatINR } from '../../data/indianDemoData';
import type {
  AmbiencePreference,
  DietaryTag,
  SeatingPreference,
  TasteProfile,
} from '../restora3/restora3Rules';

export interface DiscoveryRecommendationItem {
  id: string;
  entityType: 'hotel' | 'restaurant';
  title: string;
  subtitle: string;
  city: string;
  imageUrl: string;
  priceLabel: string;
  rating: number;
  explanation: string;
  matchScore: number;
  detailRoute: string;
  secondaryRoute?: string;
  secondaryLabel?: string;
  actionLabel: string;
  tags: string[];
}

export interface CuratedCollectionDef {
  id: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface NearbyDiscoveryResult {
  selectedCity: string;
  localHotels: LuxuryHotelRecord[];
  localRestaurants: Restaurant[];
  nearbyCorridors: Array<{
    city: string;
    travelNote: string;
    hotelCount: number;
    restaurantCount: number;
    featuredHotelId?: string;
    featuredRestaurantId?: string;
    heroImage: string;
  }>;
}

export interface SpecialOccasionDiscoveryItem {
  id: string;
  occasion: string;
  headline: string;
  venueName: string;
  hotelName?: string;
  city: string;
  imageUrl: string;
  explanation: string;
  priceLabel: string;
  detailRoute: string;
  actionLabel: string;
}

export const TASTE_CUISINE_OPTIONS = [
  'Rajasthani',
  'North Indian',
  'Coastal',
  'South Indian',
  'Mughlai',
  'Modern Indian',
  'Seafood',
] as const;

export const TASTE_DIETARY_OPTIONS: Array<{ id: DietaryTag; label: string }> = [
  { id: 'veg', label: 'Vegetarian' },
  { id: 'vegan', label: 'Plant-Based' },
  { id: 'jain_friendly', label: 'Jain Friendly' },
  { id: 'gluten_free', label: 'Gluten-Free' },
  { id: 'seafood_lover', label: 'Coastal Seafood' },
  { id: 'halal', label: 'Halal Friendly' },
];

export const TASTE_OCCASION_OPTIONS = [
  'Romantic Anniversary',
  'Birthday Dinner',
  'Business Meeting',
  'Family Milestone',
  'Rooftop Evening',
  'Group Celebration',
] as const;

export const TASTE_DESTINATION_OPTIONS = [
  'Udaipur',
  'Jaipur',
  'Goa',
  'Mumbai',
  'Delhi',
  'Chennai',
  'Kochi',
] as const;

export const CURATED_DINING_COLLECTIONS: CuratedCollectionDef[] = [
  {
    id: 'rooftop_sunset',
    title: 'Rooftop & Sunset Terraces',
    subtitle: 'Open-sky dining',
    description: 'Elevated terraces, clifftop decks, and illuminated skyline lounges built for golden hour.',
  },
  {
    id: 'heritage_palaces',
    title: 'Heritage Palace Dining',
    subtitle: 'Architectural sanctuaries',
    description: 'Five-star palaces and candlelit sandstone courtyards pairing historic architecture with heirloom menus.',
  },
  {
    id: 'vegetarian_thali',
    title: 'Vegetarian & Royal Thali',
    subtitle: 'Plant-forward craft',
    description: 'Celebrated vegetarian tastings, banana-leaf feasts, and slow-cooked regional classics.',
  },
  {
    id: 'business_private',
    title: 'Executive & Private Salons',
    subtitle: 'Quiet acoustics',
    description: 'Conservatories and private alabaster dining suites tailored for executive meetings and client dinners.',
  },
];

const REGIONAL_CORRIDORS: Record<string, Array<{ city: string; travelNote: string }>> = {
  Udaipur: [
    { city: 'Jaipur', travelNote: 'Heritage Rajasthan circuit · 1 hr flight or scenic drive' },
    { city: 'Mumbai', travelNote: 'Direct 1 hr 20 min evening connection' },
    { city: 'Delhi', travelNote: 'Direct 1 hr 15 min capital link' },
  ],
  Jaipur: [
    { city: 'Delhi', travelNote: 'Golden Triangle expressway · 4 hr drive' },
    { city: 'Udaipur', travelNote: 'Royal Mewar circuit · 1 hr flight' },
    { city: 'Mumbai', travelNote: 'Direct 1 hr 45 min flight' },
  ],
  Goa: [
    { city: 'Mumbai', travelNote: 'West Coast hop · 1 hr flight' },
    { city: 'Kochi', travelNote: 'Malabar coastal route · 1 hr 15 min flight' },
    { city: 'Udaipur', travelNote: 'Luxury resort getaway · 1 hr 40 min flight' },
  ],
  Mumbai: [
    { city: 'Goa', travelNote: 'Weekend coastal escape · 1 hr flight' },
    { city: 'Udaipur', travelNote: 'Lakefront palace retreat · 1 hr 20 min flight' },
    { city: 'Jaipur', travelNote: 'Heritage rooftop weekend · 1 hr 45 min flight' },
  ],
  Delhi: [
    { city: 'Jaipur', travelNote: 'Nearest royal gateway · 4 hr expressway' },
    { city: 'Udaipur', travelNote: 'Lake Pichola retreat · 1 hr 15 min flight' },
    { city: 'Mumbai', travelNote: 'Business & culinary corridor · 2 hr flight' },
  ],
  Chennai: [
    { city: 'Kochi', travelNote: 'Southern waterfront escape · 1 hr 10 min flight' },
    { city: 'Goa', travelNote: 'Coastal sunset retreat · 1 hr 30 min flight' },
    { city: 'Mumbai', travelNote: 'Direct metropolitan link · 1 hr 50 min flight' },
  ],
  Kochi: [
    { city: 'Chennai', travelNote: 'South Indian heritage trail · 1 hr 10 min flight' },
    { city: 'Goa', travelNote: 'Arabian Sea coastline · 1 hr 15 min flight' },
    { city: 'Mumbai', travelNote: 'Direct coastal flight · 1 hr 45 min' },
  ],
};

function formatPriceTier(tier: number): string {
  const symbols = '₹'.repeat(Math.max(1, Math.min(4, tier)));
  if (tier <= 2) return `${symbols} · Smart Casual`;
  if (tier === 3) return `${symbols} · Fine Dining`;
  return `${symbols} · Ultra-Luxury`;
}

function getRestaurantSeatingEnvironment(r: Restaurant): Array<'indoor' | 'outdoor'> {
  const hay = `${r.name} ${r.neighborhood ?? ''} ${r.description ?? ''}`.toLowerCase();
  const outdoor =
    hay.includes('courtyard') ||
    hay.includes('terrace') ||
    hay.includes('rooftop') ||
    hay.includes('deck') ||
    hay.includes('waterfront') ||
    hay.includes('cliffside');
  const indoor =
    hay.includes('hall') ||
    hay.includes('conservatory') ||
    hay.includes('darbar') ||
    hay.includes('dining') ||
    hay.includes('salon');
  if (outdoor && indoor) return ['outdoor', 'indoor'];
  if (outdoor) return ['outdoor'];
  return ['indoor'];
}

function matchesAmbience(text: string, ambience: AmbiencePreference): boolean {
  const map: Record<AmbiencePreference, string[]> = {
    heritage: ['palace', 'heritage', 'courtyard', 'royal', 'haveli', 'sandstone', 'mylapore'],
    coastal: ['coastal', 'ocean', 'sea', 'goa', 'waterfront', 'beach', 'vagator', 'kochi'],
    rooftop: ['rooftop', 'terrace', 'sky', 'sunset', 'panoramic', 'deck', 'fort'],
    intimate: ['candlelit', 'intimate', 'private', 'lake', 'conservatory', 'salon'],
    family: ['thali', 'courtyard', 'hall', 'sharing', 'feast', 'heritage', 'garden'],
  };
  return map[ambience].some((kw) => text.includes(kw));
}

function getEffectiveDestinations(profile: TasteProfile): string[] {
  const list = [...(profile.preferredDestinations ?? [])];
  if (
    profile.preferredCity &&
    profile.preferredCity !== 'All Cities' &&
    !list.some((c) => c.toLowerCase() === profile.preferredCity.toLowerCase())
  ) {
    list.unshift(profile.preferredCity);
  }
  return list;
}

/**
 * Deterministic personalization engine blending Luxury Hotels and Approved Restaurants
 * strictly from customer-selected voluntary taste preferences.
 */
export function buildPersonalizedRecommendations(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  profile: TasteProfile,
  limit: number = 6
): DiscoveryRecommendationItem[] {
  const destinations = getEffectiveDestinations(profile);
  const seatingPref: SeatingPreference = profile.seatingPreference ?? 'any';
  const occasions = profile.diningOccasions ?? [];

  const restaurantItems: DiscoveryRecommendationItem[] = restaurants.map((r) => {
    let score = 52;
    const reasons: string[] = [];
    const hay = `${r.name} ${r.cuisine} ${r.city} ${r.neighborhood ?? ''} ${r.description ?? ''}`.toLowerCase();

    const matchedCuisine = profile.favoriteCuisines.find((c) =>
      hay.includes(c.toLowerCase().trim())
    );
    if (matchedCuisine) {
      score += 20;
      reasons.push(`${matchedCuisine} cuisine`);
    }

    if (destinations.some((d) => d.toLowerCase() === r.city.toLowerCase())) {
      score += 14;
      reasons.push(`${r.city} destination`);
    }

    if (matchesAmbience(hay, profile.ambience)) {
      score += 12;
      reasons.push(`${profile.ambience} atmosphere`);
    }

    const envs = getRestaurantSeatingEnvironment(r);
    if (seatingPref !== 'any' && envs.includes(seatingPref)) {
      score += 9;
      reasons.push(`${seatingPref} seating`);
    }

    if (r.price_tier <= profile.maxPriceTier) {
      score += 8;
    } else {
      score -= 10;
    }

    // Dietary alignment
    if (
      profile.dietaryTags.includes('veg') ||
      profile.dietaryTags.includes('jain_friendly') ||
      profile.dietaryTags.includes('vegan')
    ) {
      if (
        hay.includes('thali') ||
        hay.includes('dal') ||
        hay.includes('rajasthani') ||
        hay.includes('south indian') ||
        hay.includes('botanical')
      ) {
        score += 10;
        reasons.push('strong vegetarian selection');
      }
    }
    if (profile.dietaryTags.includes('seafood_lover') && (hay.includes('seafood') || hay.includes('coastal') || hay.includes('crab'))) {
      score += 12;
      reasons.push('fresh coastal seafood');
    }

    // Occasion match
    if (occasions.some((o) => o.toLowerCase().includes('business')) && (hay.includes('conservatory') || hay.includes('darbar') || r.city === 'Mumbai' || r.city === 'Delhi')) {
      score += 8;
      reasons.push('quiet business hospitality');
    }
    if (occasions.some((o) => o.toLowerCase().includes('rooftop') || o.toLowerCase().includes('birthday')) && (hay.includes('rooftop') || hay.includes('terrace') || hay.includes('deck'))) {
      score += 8;
      reasons.push('celebration-ready terrace');
    }

    const rating = Number(r.rating_avg ?? 4.7);
    score += Math.round((rating - 4.5) * 10);

    const explanation =
      reasons.length > 0
        ? `Recommended for your ${reasons.slice(0, 3).join(', ')}.`
        : `Curated ${r.cuisine} dining room in ${r.city} within your selected dining tier.`;

    return {
      id: `rec-rest-${r.id}`,
      entityType: 'restaurant',
      title: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      city: r.city,
      imageUrl: r.cover_image_url ?? r.gallery_urls?.[0] ?? '',
      priceLabel: formatPriceTier(r.price_tier),
      rating,
      explanation,
      matchScore: Math.max(50, Math.min(99, score)),
      detailRoute: `/restaurant/${r.id}`,
      secondaryRoute: `/restaurant/${r.id}#reserve`,
      secondaryLabel: 'Reserve',
      actionLabel: 'View Restaurant',
      tags: [r.cuisine, r.city, ...envs],
    };
  });

  const hotelItems: DiscoveryRecommendationItem[] = hotels.map((h) => {
    let score = 54;
    const reasons: string[] = [];
    const hay = `${h.name} ${h.propertyCategory} ${h.city} ${h.tagline} ${h.description} ${h.amenities.join(' ')}`.toLowerCase();

    if (destinations.some((d) => d.toLowerCase() === h.city.toLowerCase())) {
      score += 18;
      reasons.push(`${h.city} preference`);
    }

    if (h.atmosphereTags.includes(profile.ambience)) {
      score += 14;
      reasons.push(`${profile.ambience} ambience`);
    }

    if (seatingPref !== 'any' && h.seatingEnvironments.includes(seatingPref)) {
      score += 8;
      reasons.push(`${seatingPref} dining spaces`);
    }

    const matchedOccasion = occasions.find((occ) =>
      h.occasions.some((ho) => ho.toLowerCase().includes(occ.toLowerCase().split(' ')[0]))
    );
    if (matchedOccasion) {
      score += 12;
      reasons.push(`ideal for ${matchedOccasion.toLowerCase()}`);
    }

    // Check associated cuisine match via linked restaurants
    const linked = restaurants.filter((r) => h.featuredRestaurantIds.includes(r.id));
    const linkedCuisineMatch = profile.favoriteCuisines.find((c) =>
      linked.some((r) => `${r.cuisine} ${r.description ?? ''}`.toLowerCase().includes(c.toLowerCase()))
    );
    if (linkedCuisineMatch) {
      score += 14;
      reasons.push(`hosts ${linkedCuisineMatch} dining`);
    }

    if (profile.maxPriceTier < 3) {
      score -= 8;
    }

    const explanation =
      reasons.length > 0
        ? `Matched to your taste for ${reasons.slice(0, 3).join(', ')}.`
        : `${h.propertyCategory} in ${h.city} with ${h.featuredRestaurantIds.length} signature restaurants.`;

    return {
      id: `rec-hotel-${h.id}`,
      entityType: 'hotel',
      title: h.name,
      subtitle: `${h.propertyCategory} · ${h.city}`,
      city: h.city,
      imageUrl: h.heroImage,
      priceLabel: h.startingPriceInr ? `From ${formatINR(h.startingPriceInr)} / night` : `${h.starRating}-Star Luxury`,
      rating: h.guestScore,
      explanation,
      matchScore: Math.max(52, Math.min(99, score)),
      detailRoute: `/hotels/${h.id}`,
      secondaryRoute: `/restaurant/${h.primaryVirtualRestaurantId}`,
      secondaryLabel: 'Signature Dining',
      actionLabel: 'View Hotel',
      tags: [h.propertyCategory, h.city],
    };
  });

  // Interleave top hotels and restaurants so personalized feeds stay hotel-and-dining balanced
  const sortedHotels = [...hotelItems].sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);
  const sortedRestaurants = [...restaurantItems].sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);

  const blended: DiscoveryRecommendationItem[] = [];
  let hi = 0;
  let ri = 0;
  while (blended.length < limit && (hi < sortedHotels.length || ri < sortedRestaurants.length)) {
    if (hi < sortedHotels.length && (blended.length % 2 === 0 || ri >= sortedRestaurants.length)) {
      blended.push(sortedHotels[hi++]);
    } else if (ri < sortedRestaurants.length) {
      blended.push(sortedRestaurants[ri++]);
    }
  }

  return blended;
}

/**
 * Nearby destination discovery using an explicitly selected location.
 * Never infers GPS or silent location; uses explicit city selection + regional corridors.
 */
export function buildNearbyDiscovery(
  selectedCity: string,
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[]
): NearbyDiscoveryResult {
  const normalized = selectedCity.trim();
  const effectiveCity =
    !normalized || normalized.toLowerCase() === 'all cities' ? 'Udaipur' : normalized;

  const localHotels = hotels.filter(
    (h) => h.city.toLowerCase() === effectiveCity.toLowerCase()
  );
  const localRestaurants = restaurants.filter(
    (r) => r.city.toLowerCase() === effectiveCity.toLowerCase()
  );

  const corridors = REGIONAL_CORRIDORS[effectiveCity] ?? REGIONAL_CORRIDORS.Udaipur;

  const nearbyCorridors = corridors.map((corridor) => {
    const cHotels = hotels.filter((h) => h.city.toLowerCase() === corridor.city.toLowerCase());
    const cRests = restaurants.filter((r) => r.city.toLowerCase() === corridor.city.toLowerCase());
    return {
      city: corridor.city,
      travelNote: corridor.travelNote,
      hotelCount: cHotels.length,
      restaurantCount: cRests.length,
      featuredHotelId: cHotels[0]?.id,
      featuredRestaurantId: cRests[0]?.id,
      heroImage: cHotels[0]?.heroImage ?? cRests[0]?.cover_image_url ?? '',
    };
  });

  return {
    selectedCity: effectiveCity,
    localHotels,
    localRestaurants,
    nearbyCorridors,
  };
}

/**
 * Resolves curated dining collections into rich RecommendationCard items.
 */
export function getCuratedCollectionItems(
  collectionId: string,
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[]
): DiscoveryRecommendationItem[] {
  if (collectionId === 'rooftop_sunset') {
    const rooftopRests = restaurants.filter((r) => {
      const hay = `${r.name} ${r.neighborhood ?? ''} ${r.description ?? ''}`.toLowerCase();
      return hay.includes('rooftop') || hay.includes('terrace') || hay.includes('deck') || hay.includes('cliffside') || hay.includes('waterfront');
    });
    const rooftopHotels = hotels.filter((h) => h.atmosphereTags.includes('rooftop') || h.atmosphereTags.includes('coastal'));
    return [
      ...rooftopHotels.slice(0, 2).map((h): DiscoveryRecommendationItem => ({
        id: `col-rot-h-${h.id}`,
        entityType: 'hotel',
        title: h.name,
        subtitle: `${h.propertyCategory} · ${h.city}`,
        city: h.city,
        imageUrl: h.diningHighlightImage || h.heroImage,
        priceLabel: h.startingPriceInr ? `From ${formatINR(h.startingPriceInr)} / night` : `${h.starRating}-Star`,
        rating: h.guestScore,
        explanation: `${h.tagline} Ideal for twilight cocktails and elevated open-air dining.`,
        matchScore: 95,
        detailRoute: `/hotels/${h.id}`,
        actionLabel: 'View Hotel',
        tags: ['Rooftop', h.city],
      })),
      ...rooftopRests.slice(0, 2).map((r): DiscoveryRecommendationItem => ({
        id: `col-rot-r-${r.id}`,
        entityType: 'restaurant',
        title: r.name,
        subtitle: `${r.cuisine} · ${r.city}`,
        city: r.city,
        imageUrl: r.cover_image_url ?? '',
        priceLabel: formatPriceTier(r.price_tier),
        rating: Number(r.rating_avg ?? 4.8),
        explanation: `Open-sky ${r.neighborhood ?? r.city} seating celebrated for golden-hour views and live grills.`,
        matchScore: 94,
        detailRoute: `/restaurant/${r.id}`,
        secondaryRoute: `/restaurant/${r.id}#reserve`,
        secondaryLabel: 'Reserve',
        actionLabel: 'View Restaurant',
        tags: ['Sunset Deck', r.city],
      })),
    ];
  }

  if (collectionId === 'heritage_palaces') {
    return hotels.map((h): DiscoveryRecommendationItem => ({
      id: `col-pal-${h.id}`,
      entityType: 'hotel',
      title: h.name,
      subtitle: `${h.propertyCategory} · ${h.city}`,
      city: h.city,
      imageUrl: h.heroImage,
      priceLabel: h.startingPriceInr ? `From ${formatINR(h.startingPriceInr)} / night` : `${h.starRating}-Star`,
      rating: h.guestScore,
      explanation: `${h.architecturalStyle} sanctuary hosting ${h.featuredRestaurantIds.length} signature dining rooms.`,
      matchScore: 96,
      detailRoute: `/hotels/${h.id}`,
      secondaryRoute: `/restaurant/${h.primaryVirtualRestaurantId}`,
      secondaryLabel: 'Dining Room',
      actionLabel: 'View Hotel',
      tags: [h.propertyCategory, h.city],
    }));
  }

  if (collectionId === 'vegetarian_thali') {
    const vegForward = restaurants.filter((r) => {
      const hay = `${r.name} ${r.cuisine} ${r.description ?? ''}`.toLowerCase();
      return (
        hay.includes('thali') ||
        hay.includes('rajasthani') ||
        hay.includes('south indian') ||
        hay.includes('dal') ||
        hay.includes('tandoor')
      );
    });
    return (vegForward.length > 0 ? vegForward : restaurants).slice(0, 4).map((r): DiscoveryRecommendationItem => ({
      id: `col-veg-${r.id}`,
      entityType: 'restaurant',
      title: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      city: r.city,
      imageUrl: r.cover_image_url ?? '',
      priceLabel: formatPriceTier(r.price_tier),
      rating: Number(r.rating_avg ?? 4.8),
      explanation: `Renowned vegetarian & regional thali dishes crafted with seasonal heirloom produce in ${r.city}.`,
      matchScore: 93,
      detailRoute: `/restaurant/${r.id}`,
      secondaryRoute: `/restaurant/${r.id}#reserve`,
      secondaryLabel: 'Reserve',
      actionLabel: 'View Restaurant',
      tags: ['Vegetarian Friendly', r.city],
    }));
  }

  // Executive & Private Salons
  const execHotels = hotels.filter((h) => h.occasions.includes('Business Meeting')).slice(0, 2);
  const execRests = restaurants.filter((r) => r.price_tier >= 3).slice(0, 2);
  return [
    ...execHotels.map((h): DiscoveryRecommendationItem => ({
      id: `col-exec-h-${h.id}`,
      entityType: 'hotel',
      title: h.name,
      subtitle: `${h.propertyCategory} · ${h.city}`,
      city: h.city,
      imageUrl: h.lobbyImage || h.heroImage,
      priceLabel: h.startingPriceInr ? `From ${formatINR(h.startingPriceInr)} / night` : `${h.starRating}-Star`,
      rating: h.guestScore,
      explanation: `Quiet private dining salons, valet arrival, and dedicated concierge service in ${h.city}.`,
      matchScore: 95,
      detailRoute: `/hotels/${h.id}`,
      actionLabel: 'View Hotel',
      tags: ['Executive Salon', h.city],
    })),
    ...execRests.map((r): DiscoveryRecommendationItem => ({
      id: `col-exec-r-${r.id}`,
      entityType: 'restaurant',
      title: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      city: r.city,
      imageUrl: r.cover_image_url ?? '',
      priceLabel: formatPriceTier(r.price_tier),
      rating: Number(r.rating_avg ?? 4.8),
      explanation: `Uninterrupted acoustics and curated tasting courses suited for executive client hosting.`,
      matchScore: 92,
      detailRoute: `/restaurant/${r.id}`,
      secondaryRoute: `/restaurant/${r.id}#reserve`,
      secondaryLabel: 'Reserve',
      actionLabel: 'View Restaurant',
      tags: ['Business Dining', r.city],
    })),
  ];
}

export function buildSpecialOccasionCards(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[]
): SpecialOccasionDiscoveryItem[] {
  if (restaurants.length === 0 && hotels.length === 0) {
    return [];
  }

  const byId = (id: string, fallbackIndex = 0) =>
    restaurants.find((r) => r.id === id) ?? restaurants[fallbackIndex] ?? restaurants[0];
  const hotelById = (id: string, fallbackIndex = 0) =>
    hotels.find((h) => h.id === id) ?? hotels[fallbackIndex] ?? hotels[0];

  const surya = byId('demo-rest-surya-mahal', 0);
  const amber = byId('demo-rest-amber-terrace', 1);
  const marine = byId('demo-rest-marine-grand', 2);
  const vagator = byId('demo-rest-vagator-palms', 3);

  const suryaHotel = hotelById('hotel-surya-grand-palace', 0);
  const amberHotel = hotelById('hotel-amber-crown', 1);
  const imperialHotel = hotelById('hotel-imperial-colaba', 2);
  const aureliaHotel = hotelById('hotel-aurelia-palace', 3);

  const candidates: Array<{
    id: string;
    occasion: string;
    headline: string;
    venue?: Restaurant;
    hotel?: LuxuryHotelRecord;
    explanation: string;
    preferHotelRoute?: boolean;
  }> = [
    {
      id: 'occ-birthday',
      occasion: 'Birthday Dinner',
      headline: 'Starlit Sandstone Rooftop Celebration',
      venue: amber,
      hotel: amberHotel,
      explanation:
        'Curved skyline lounges, live charcoal sigri theater, and group-friendly celebration tables.',
    },
    {
      id: 'occ-anniversary',
      occasion: 'Romantic Anniversary',
      headline: 'Candlelit Lake Courtyard',
      venue: surya,
      hotel: suryaHotel,
      explanation:
        'Intimate lakeside tables with live acoustic ambience and curated multi-course royal tasting.',
      preferHotelRoute: true,
    },
    {
      id: 'occ-business',
      occasion: 'Business Meeting',
      headline: 'Seafront Executive Conservatory',
      venue: marine,
      hotel: imperialHotel,
      explanation:
        'Sound-treated marble booths, crisp pacing for working lunches, and dedicated concierge access.',
    },
    {
      id: 'occ-sunset',
      occasion: 'Coastal Group Escape',
      headline: 'Clifftop Sunset Pavilion',
      venue: vagator,
      hotel: aureliaHotel,
      explanation:
        'Panoramic coastal deck ideal for sunset seafood platters and private group cabanas.',
      preferHotelRoute: true,
    },
  ];

  const cards: SpecialOccasionDiscoveryItem[] = [];
  for (const item of candidates) {
    const venue = item.venue;
    const hotel = item.hotel;
    if (!venue && !hotel) continue;

    const city = venue?.city ?? hotel?.city ?? 'India';
    const venueName = venue?.name ?? hotel?.name ?? 'RESTORA Partner Venue';
    const hotelName = hotel?.name ?? venue?.city ?? 'Partner Property';
    const imageUrl =
      item.preferHotelRoute
        ? (hotel?.diningHighlightImage || hotel?.heroImage || venue?.cover_image_url || '')
        : (venue?.cover_image_url ?? hotel?.heroImage ?? '');
    const priceLabel =
      item.preferHotelRoute && hotel?.startingPriceInr
        ? `From ${formatINR(hotel.startingPriceInr)} / night`
        : formatPriceTier(venue?.price_tier ?? 3);
    const detailRoute =
      item.preferHotelRoute && hotel
        ? `/hotels/${hotel.id}`
        : venue
        ? `/restaurant/${venue.id}`
        : `/hotels/${hotel!.id}`;

    cards.push({
      id: item.id,
      occasion: item.occasion,
      headline: item.headline,
      venueName,
      hotelName,
      city,
      imageUrl,
      explanation: item.explanation,
      priceLabel,
      detailRoute,
      actionLabel: item.preferHotelRoute && hotel ? 'View Hotel' : 'Explore Venue',
    });
  }

  return cards;
}
