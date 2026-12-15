import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import type { Restaurant } from '../../types';
import { computeVenueSeatingStats } from '../virtualDining/virtualDiningRules';
import type { VirtualVenueLayout } from '../virtualDining/virtualDiningTypes';
import type {
  HospitalityDestinationNode,
  HospitalityNetworkService,
  LinkedDiningVenueSummary,
  NetworkOverviewMetrics,
  NetworkPropertyGraphRow,
  OccasionKind,
  OccasionPlanRecommendation,
  OccasionPlanRequest,
  RestoraModuleDescriptor,
} from './hospitalityNetworkTypes';

export const RESTORA_5_MODULES: RestoraModuleDescriptor[] = [
  {
    id: 'discover',
    code: '01',
    name: 'RESTORA Discover',
    headline: 'Hotels, Resorts & Signature Dining',
    description:
      'Editorial discovery across five-star palaces, coastal resorts, regional cuisines, and curated dining rooms.',
    primaryRoute: '/explore',
    ctaLabel: 'Open Discovery Hub',
  },
  {
    id: 'intelligence',
    code: '02',
    name: 'RESTORA Intelligence',
    headline: 'AI Concierge & Occasion Planning',
    description:
      'Taste-aware dining recommendations, occasion itineraries, and instant floor-plan guidance.',
    primaryRoute: '/explore?tab=planner',
    ctaLabel: 'Plan an Occasion',
  },
  {
    id: 'experience',
    code: '03',
    name: 'RESTORA Experience',
    headline: 'Opt-In 3D & WebXR Seat Selection',
    description:
      'Step inside architectural dining rooms on demand, preview views from individual chairs, and reserve exact seats.',
    primaryRoute: '/explore?tab=hotels',
    ctaLabel: 'Browse 3D Venues',
  },
  {
    id: 'reserve',
    code: '04',
    name: 'RESTORA Reserve',
    headline: 'Smart Tables, Waitlist & Group Dining',
    description:
      'Real-time table reservations, digital waitlists, private dining salons, and collaborative group voting.',
    primaryRoute: '/restaurants',
    ctaLabel: 'Reserve a Table',
  },
  {
    id: 'connect',
    code: '05',
    name: 'RESTORA Connect',
    headline: 'Customer Profile, Rewards & Digital Passes',
    description:
      'Unified diner identity with loyalty tiers, gift cards, simulated payment history, and accessibility controls.',
    primaryRoute: '/profile',
    ctaLabel: 'Open Diner Profile',
  },
  {
    id: 'operations',
    code: '06',
    name: 'RESTORA Operations',
    headline: 'Owner, Staff & Live Kitchen Display',
    description:
      'Synchronized floor status, QR table ordering, live Kitchen Order Tickets (KOT), inventory, and smart billing.',
    primaryRoute: '/owner/dashboard',
    ctaLabel: 'Owner Operations',
  },
  {
    id: 'insights',
    code: '07',
    name: 'RESTORA Insights',
    headline: 'Revenue, Demand & Menu Intelligence',
    description:
      'Executive forecasting, dish velocity analytics, sustainability tracking, and conversion reporting.',
    primaryRoute: '/owner/analytics',
    ctaLabel: 'View BI Analytics',
  },
  {
    id: 'network',
    code: '08',
    name: 'RESTORA Network',
    headline: 'Multi-Property Hospitality Graph',
    description:
      'Connect luxury hotels, partner restaurants, virtual twins, and multi-branch teams in one ecosystem.',
    primaryRoute: '/admin/hotels',
    ctaLabel: 'Network Console',
  },
];

export const OCCASION_METADATA: Record<
  OccasionKind,
  {
    label: string;
    seatingGuidance: string;
    preferredCities: string[];
    preferredKeywords: string[];
    basePerGuestInr: number;
  }
> = {
  romantic_anniversary: {
    label: 'Romantic Anniversary',
    seatingGuidance: 'Window-side or candlelit lakefront 2-seat table with sunset horizon sightline',
    preferredCities: ['Udaipur', 'Goa'],
    preferredKeywords: ['lake', 'sunset', 'candlelit', 'ocean', 'courtyard'],
    basePerGuestInr: 2600,
  },
  executive_dinner: {
    label: 'Executive Client Dinner',
    seatingGuidance: 'Quiet alabaster private dining salon or corner banquette for uninterrupted conversation',
    preferredCities: ['Mumbai', 'Delhi', 'Udaipur'],
    preferredKeywords: ['colaba', 'conservatory', 'darbar', 'private', 'tasting'],
    basePerGuestInr: 3100,
  },
  family_celebration: {
    label: 'Family Milestone Celebration',
    seatingGuidance: 'Step-free heritage courtyard booth or round 6–8 seat sharing table near gentle acoustics',
    preferredCities: ['Udaipur', 'Jaipur', 'Chennai'],
    preferredKeywords: ['heritage', 'thali', 'courtyard', 'royal', 'haveli'],
    basePerGuestInr: 1850,
  },
  coastal_sunset: {
    label: 'Coastal Sunset Tasting',
    seatingGuidance: 'Panoramic clifftop sea-glass deck or curved lounge sofa facing the western horizon',
    preferredCities: ['Goa', 'Mumbai', 'Kochi'],
    preferredKeywords: ['coastal', 'vagator', 'seafront', 'goa', 'ocean'],
    basePerGuestInr: 2400,
  },
  group_feast: {
    label: 'Group Feast & Social Evening',
    seatingGuidance: 'Curved lounge sectional or connected rooftop sigri tables with shared-bill checkout',
    preferredCities: ['Jaipur', 'Goa', 'Mumbai'],
    preferredKeywords: ['terrace', 'rooftop', 'grill', 'lounge', 'deck'],
    basePerGuestInr: 2100,
  },
};

export function findParentHotelForRestaurant(
  restaurantId: string,
  hotels: LuxuryHotelRecord[]
): LuxuryHotelRecord | null {
  const directPrimary = hotels.find((h) => h.primaryVirtualRestaurantId === restaurantId);
  if (directPrimary) return directPrimary;
  const featured = hotels.find((h) => h.featuredRestaurantIds.includes(restaurantId));
  return featured ?? null;
}

export function getHotelLinkedRestaurants(
  hotel: LuxuryHotelRecord,
  restaurants: Restaurant[],
  layouts: Record<string, VirtualVenueLayout>
): LinkedDiningVenueSummary[] {
  const linkedIds = Array.from(
    new Set([hotel.primaryVirtualRestaurantId, ...hotel.featuredRestaurantIds])
  );

  return linkedIds
    .map((rid) => restaurants.find((r) => r.id === rid))
    .filter((r): r is Restaurant => Boolean(r))
    .map((restaurant) => {
      const layout = layouts[restaurant.id];
      const stats = layout ? computeVenueSeatingStats(layout) : { availableSeats: 0, totalSeats: 0 };
      return {
        restaurant,
        isPrimaryVirtualVenue: restaurant.id === hotel.primaryVirtualRestaurantId,
        openVirtualSeats: stats.availableSeats,
        totalVirtualSeats: stats.totalSeats,
        digitalTwinStatus: layout?.digitalTwinStatus ?? 'representative_demo',
      };
    });
}

export function buildNetworkPropertyGraph(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  layouts: Record<string, VirtualVenueLayout>
): NetworkPropertyGraphRow[] {
  return hotels.map((hotel) => {
    const linkedVenues = getHotelLinkedRestaurants(hotel, restaurants, layouts);
    const totalOpenSeats = linkedVenues.reduce((sum, v) => sum + v.openVirtualSeats, 0);
    const totalSeats = linkedVenues.reduce((sum, v) => sum + v.totalVirtualSeats, 0);
    const customizedTwinsCount = linkedVenues.filter(
      (v) => v.digitalTwinStatus === 'owner_customized'
    ).length;

    const hasVirtual = linkedVenues.some((v) => v.totalVirtualSeats > 0);
    const hasGallery = hotel.gallery.length >= 3;
    const hasDining = linkedVenues.length > 0;
    const readinessPercent =
      (hasDining ? 40 : 0) + (hasVirtual ? 35 : 0) + (hasGallery ? 25 : 0);

    return {
      hotel,
      linkedVenues,
      totalOpenSeats,
      totalSeats,
      readinessPercent,
      customizedTwinsCount,
    };
  });
}

export function buildHospitalityDestinations(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  layouts: Record<string, VirtualVenueLayout>
): HospitalityDestinationNode[] {
  const cityNames = Array.from(
    new Set([
      ...hotels.map((h) => h.city),
      ...restaurants.map((r) => r.city),
    ])
  );

  return cityNames
    .map((city) => {
      const cityHotels = hotels.filter((h) => h.city.toLowerCase() === city.toLowerCase());
      const cityRestaurants = restaurants.filter(
        (r) => r.city.toLowerCase() === city.toLowerCase()
      );
      const primaryHotel = cityHotels[0] ?? null;
      const primaryRestaurant = cityRestaurants[0] ?? null;

      let virtualRoomCount = 0;
      let openSeatsCount = 0;
      for (const rest of cityRestaurants) {
        const layout = layouts[rest.id];
        if (layout) {
          virtualRoomCount += 1;
          openSeatsCount += computeVenueSeatingStats(layout).availableSeats;
        }
      }

      const ratingPool = [
        ...cityHotels.map((h) => h.guestScore),
        ...cityRestaurants.map((r) => Number(r.rating_avg ?? 4.7)),
      ];
      const averageRating =
        ratingPool.length > 0
          ? Number((ratingPool.reduce((s, n) => s + n, 0) / ratingPool.length).toFixed(1))
          : 4.8;

      const heroImage =
        primaryHotel?.heroImage ??
        primaryRestaurant?.cover_image_url ??
        primaryRestaurant?.gallery_urls?.[0] ??
        '';

      const regionLabel =
        primaryHotel?.region ?? primaryRestaurant?.neighborhood ?? `${city} Culinary District`;

      const headline =
        primaryHotel?.tagline ??
        primaryRestaurant?.description ??
        `Curated hospitality & signature dining rooms in ${city}.`;

      return {
        city,
        regionLabel,
        headline,
        heroImage,
        hotelCount: cityHotels.length,
        restaurantCount: cityRestaurants.length,
        virtualRoomCount,
        openSeatsCount,
        averageRating,
        primaryHotelId: primaryHotel?.id ?? null,
        primaryRestaurantId: primaryRestaurant?.id ?? null,
      };
    })
    .sort((a, b) => b.hotelCount - a.hotelCount || b.restaurantCount - a.restaurantCount);
}

export function computeNetworkOverviewMetrics(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  layouts: Record<string, VirtualVenueLayout>
): NetworkOverviewMetrics {
  const destinations = new Set([
    ...hotels.map((h) => h.city.toLowerCase()),
    ...restaurants.map((r) => r.city.toLowerCase()),
  ]);

  const layoutValues = Object.values(layouts);
  let totalOpenSeats = 0;
  let totalSeats = 0;
  for (const layout of layoutValues) {
    const stats = computeVenueSeatingStats(layout);
    totalOpenSeats += stats.availableSeats;
    totalSeats += stats.totalSeats;
  }

  const occupiedOrReserved = Math.max(0, totalSeats - totalOpenSeats);
  const occupancyPercent =
    totalSeats > 0 ? Math.round((occupiedOrReserved / totalSeats) * 100) : 0;

  const scores = [
    ...hotels.map((h) => h.guestScore),
    ...restaurants.map((r) => Number(r.rating_avg ?? 4.7)),
  ];
  const averageNetworkRating =
    scores.length > 0
      ? Number((scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(2))
      : 4.85;

  return {
    totalHotels: hotels.length,
    totalRestaurants: restaurants.length,
    totalDestinations: destinations.size,
    totalVirtualRooms: layoutValues.length,
    totalOpenSeats,
    totalSeats,
    occupancyPercent,
    averageNetworkRating,
  };
}

export function buildOccasionDiningPlan(
  request: OccasionPlanRequest,
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  layouts: Record<string, VirtualVenueLayout>
): OccasionPlanRecommendation | null {
  if (hotels.length === 0 || restaurants.length === 0) {
    return null;
  }
  const meta = OCCASION_METADATA[request.occasion];
  const clampedParty = Math.max(1, Math.min(20, Math.round(request.partySize || 2)));
  const requestedCity = request.city.trim();
  const hasSpecificCity = requestedCity.length > 0 && requestedCity.toLowerCase() !== 'all cities';

  // Score hotels by city preference + occasion affinity
  const rankedHotels = [...hotels].sort((a, b) => {
    const scoreHotel = (h: LuxuryHotelRecord) => {
      let s = h.guestScore * 10;
      if (hasSpecificCity && h.city.toLowerCase() === requestedCity.toLowerCase()) s += 50;
      if (meta.preferredCities.some((c) => c.toLowerCase() === h.city.toLowerCase())) s += 20;
      const hay = `${h.name} ${h.tagline} ${h.description} ${h.architecturalStyle}`.toLowerCase();
      for (const kw of meta.preferredKeywords) {
        if (hay.includes(kw)) s += 8;
      }
      return s;
    };
    return scoreHotel(b) - scoreHotel(a);
  });

  const matchedHotel = rankedHotels[0] ?? hotels[0];
  if (!matchedHotel) return null;

  // Match best restaurant linked to the hotel or in the requested city
  const hotelPrimaryRest = restaurants.find(
    (r) => r.id === matchedHotel.primaryVirtualRestaurantId
  );
  const cityRest = hasSpecificCity
    ? restaurants.find((r) => r.city.toLowerCase() === requestedCity.toLowerCase())
    : undefined;

  const matchedRestaurant =
    (hasSpecificCity &&
    hotelPrimaryRest &&
    hotelPrimaryRest.city.toLowerCase() === requestedCity.toLowerCase()
      ? hotelPrimaryRest
      : cityRest ?? hotelPrimaryRest ?? restaurants[0]);
  if (!matchedRestaurant) return null;

  const layout = layouts[matchedRestaurant.id] ?? layouts[matchedHotel.primaryVirtualRestaurantId];
  const stats = layout
    ? computeVenueSeatingStats(layout)
    : { availableSeats: 14, totalSeats: 20 };

  const tierMultiplier =
    request.budgetTier === 'moderate' ? 0.78 : request.budgetTier === 'ultra' ? 1.38 : 1.0;
  const estimatedPerGuestInr = Math.round((meta.basePerGuestInr * tierMultiplier) / 50) * 50;
  const estimatedTotalInr = estimatedPerGuestInr * clampedParty;

  const highlights: string[] = [
    `${matchedHotel.name} (${matchedHotel.city}) · ${matchedHotel.starRating}-Star Hospitality`,
    `${matchedRestaurant.name} · ${matchedRestaurant.cuisine}`,
    request.preferVirtualPreview
      ? `${stats.availableSeats} of ${stats.totalSeats} individual seats available for opt-in 3D preview`
      : `Instant floor-plan table reservation for ${clampedParty} guests`,
  ];

  return {
    occasion: request.occasion,
    occasionLabel: meta.label,
    matchedHotel,
    matchedRestaurant,
    seatingGuidance: meta.seatingGuidance,
    estimatedPerGuestInr,
    estimatedTotalInr,
    openVirtualSeats: stats.availableSeats,
    totalVirtualSeats: stats.totalSeats,
    hotelRoute: `/hotels/${matchedHotel.id}`,
    restaurantRoute: `/restaurant/${matchedRestaurant.id}`,
    virtualDiningRoute: `/virtual-dining/${matchedRestaurant.id}`,
    reserveRoute: `/restaurant/${matchedRestaurant.id}#reserve`,
    highlights,
  };
}

export function filterDiscoveryCatalog<
  T extends {
    name: string;
    city?: string | null;
    cuisine?: string | null;
    description?: string | null;
    tagline?: string | null;
  },
>(items: T[], query: string, cityFilter: string): T[] {
  const q = query.trim().toLowerCase();
  const cityNormalized = cityFilter.trim().toLowerCase();
  const useCity = cityNormalized.length > 0 && cityNormalized !== 'all cities' && cityNormalized !== 'all';

  return items.filter((item) => {
    if (useCity && (item.city ?? '').toLowerCase() !== cityNormalized) {
      return false;
    }
    if (!q) return true;
    const hay = `${item.name} ${item.city ?? ''} ${item.cuisine ?? ''} ${item.description ?? ''} ${item.tagline ?? ''}`.toLowerCase();
    return hay.includes(q);
  });
}

export const localHospitalityNetworkService: HospitalityNetworkService = {
  getDestinations: buildHospitalityDestinations,
  planOccasion: buildOccasionDiningPlan,
  getOverviewMetrics: computeNetworkOverviewMetrics,
};
