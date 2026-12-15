import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import {
  buildHotelEntityFromRecord,
  HOSPITALITY_GROUPS,
  SUPPLEMENTAL_GLOBAL_ENTITIES,
  type GlobalEntityType,
  type GlobalNetworkEntity,
  type HospitalityGroupRecord,
  type InternationalAddressComponents,
  type MockNativePrice,
  type PartnerPropertyStatus,
} from '../../data/globalHospitalityNetworkData';
import type { BranchRecord } from '../../hooks/useRestora3Ecosystem';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';
import type { Restaurant } from '../../types';

export interface GlobalCatalogFilters {
  entityType: 'all' | GlobalEntityType;
  country: string;
  city: string;
  collectionId: string;
  propertyCategory: string;
  cuisine: string;
  experienceType: string;
  priceBand: 'all' | 'moderate' | 'upscale' | 'ultra' | 'on_inquiry';
  amenity: string;
  searchQuery: string;
}

export const DEFAULT_GLOBAL_CATALOG_FILTERS: GlobalCatalogFilters = {
  entityType: 'all',
  country: 'All Countries',
  city: 'All Cities',
  collectionId: 'all',
  propertyCategory: 'All Categories',
  cuisine: 'All Cuisines',
  experienceType: 'All Experiences',
  priceBand: 'all',
  amenity: 'All Amenities',
  searchQuery: '',
};

export interface PartnerGroupPortfolio {
  group: HospitalityGroupRecord;
  properties: LuxuryHotelRecord[];
  participatingRestaurants: Restaurant[];
  supplementalSpaces: GlobalNetworkEntity[];
  availableExperiences: Array<{
    id: string;
    title: string;
    propertyName: string;
    city: string;
    country: string;
    timing: string;
    nativePrice?: MockNativePrice;
    reserveRoute: string;
  }>;
  propertyStatuses: Array<{
    id: string;
    name: string;
    city: string;
    country: string;
    category: string;
    status: PartnerPropertyStatus;
    route: string;
  }>;
  disclaimer: string;
}

export interface PropertyNetworkContext {
  group: HospitalityGroupRecord | null;
  linkedSpaces: GlobalNetworkEntity[];
  formattedAddress: string;
  formattedPhone: string;
  localTimeLabel: string;
  nativePriceLabel: string;
  demoStatus: PartnerPropertyStatus;
}

export interface BranchReservationTrendPoint {
  day: string;
  reservations: number;
  covers: number;
  avgPartySize: number;
}

export interface BranchInventoryAlertItem {
  id: string;
  name: string;
  category: string;
  branchStock: number;
  minimumStock: number;
  unit: string;
  severity: 'critical' | 'low' | 'healthy';
}

export const PARTNER_HONESTY_DISCLAIMER =
  'Demonstration Partner Profile — Illustrative mock portfolio only; does not represent actual commercial partnerships, official affiliations, or live inventory.';

export const INTERNATIONAL_DISPLAY_DISCLAIMER =
  'Mock International Display Configuration — Formatting preview only. Supplied mock prices remain in their native currency with no live FX conversion or cross-border payment processing.';

/**
 * Combines Luxury Hotels/Resorts/Event Venues, Approved Restaurants, and
 * Supplemental Independent/Private Dining/Event Venues into one unified catalog.
 */
export function buildUnifiedGlobalCatalog(
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[]
): GlobalNetworkEntity[] {
  const hotelEntities = hotels.map(buildHotelEntityFromRecord);

  const restaurantEntities: GlobalNetworkEntity[] = restaurants.map((rest) => {
    const parentHotel = hotels.find(
      (h) =>
        h.city.toLowerCase() === rest.city.toLowerCase() &&
        (h.primaryVirtualRestaurantId === rest.id || h.featuredRestaurantIds.includes(rest.id))
    );
    const cuisines = rest.cuisine
      .split(/[&·,/]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const priceTier = rest.price_tier ?? 3;
    const priceBand: GlobalNetworkEntity['priceBand'] =
      priceTier >= 4 ? 'ultra' : priceTier === 3 ? 'upscale' : 'moderate';

    return {
      id: `entity-${rest.id}`,
      entityType: 'restaurant',
      name: rest.name,
      isDemonstrationProperty: true,
      demoStatus: 'Demo Approved',
      hospitalityGroupId: parentHotel?.hospitalityGroupId ?? 'group-aurelia-heritage',
      parentPropertyId: parentHotel?.id,
      country: parentHotel?.country ?? 'India',
      countryCode: parentHotel?.countryCode ?? 'IN',
      city: rest.city,
      region: rest.neighborhood ?? `${rest.city} Dining District`,
      propertyCategory: parentHotel ? 'Hotel Signature Restaurant' : 'Destination Restaurant',
      cuisines: cuisines.length > 0 ? cuisines : ['Fine Dining'],
      experienceTypes: ['Fine Dining', 'Interactive 3D Preview', 'Table Reservation'],
      collectionIds: parentHotel?.collectionIds ?? ['col-royal-heritage'],
      amenities: [
        'Table Reservation',
        'Digital Menu',
        'Dietary Preference Support',
        ...(parentHotel ? ['RESTORA 3D Seat Walkthrough'] : []),
      ],
      nativePrice: {
        amount: Math.max(1200, priceTier * 950),
        currency: 'INR',
        unitLabel: 'estimated for two',
      },
      priceBand,
      rating: Number(rest.rating_avg ?? 4.7),
      reviewCount: rest.review_count ?? 120,
      tagline: rest.description ?? `Curated ${rest.cuisine} dining room in ${rest.city}.`,
      heroImage: rest.cover_image_url ?? rest.gallery_urls?.[0] ?? '',
      timeZone: parentHotel?.timeZone ?? 'Asia/Kolkata',
      contactPhone: rest.phone ?? parentHotel?.conciergePhone,
      addressComponents: {
        street: rest.address ?? `${rest.city} Hospitality Quarter`,
        city: rest.city,
        region: rest.neighborhood ?? rest.city,
        postalCode: '',
        country: parentHotel?.country ?? 'India',
        countryCode: parentHotel?.countryCode ?? 'IN',
      },
      linkedRestaurantIds: [rest.id],
      route: `/restaurant/${rest.id}`,
      reserveRoute: `/restaurant/${rest.id}#reserve`,
      virtualDiningRoute: `/virtual-dining/${rest.id}`,
    };
  });

  return [...hotelEntities, ...SUPPLEMENTAL_GLOBAL_ENTITIES, ...restaurantEntities];
}

export function filterGlobalHospitalityCatalog(
  entities: GlobalNetworkEntity[],
  filters: GlobalCatalogFilters
): GlobalNetworkEntity[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return entities.filter((item) => {
    if (
      filters.entityType !== 'all' &&
      filters.entityType !== 'hospitality_group' &&
      item.entityType !== filters.entityType
    ) {
      return false;
    }

    if (
      filters.country !== 'All Countries' &&
      item.country.toLowerCase() !== filters.country.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.city !== 'All Cities' &&
      item.city.toLowerCase() !== filters.city.toLowerCase()
    ) {
      return false;
    }

    if (filters.collectionId !== 'all' && !item.collectionIds.includes(filters.collectionId)) {
      return false;
    }

    if (
      filters.propertyCategory !== 'All Categories' &&
      item.propertyCategory.toLowerCase() !== filters.propertyCategory.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.cuisine !== 'All Cuisines' &&
      !item.cuisines.some((c) => c.toLowerCase() === filters.cuisine.toLowerCase())
    ) {
      return false;
    }

    if (
      filters.experienceType !== 'All Experiences' &&
      !item.experienceTypes.some((e) => e.toLowerCase() === filters.experienceType.toLowerCase())
    ) {
      return false;
    }

    if (filters.priceBand !== 'all') {
      if (filters.priceBand === 'on_inquiry') {
        if (item.nativePrice !== undefined) return false;
      } else if (item.priceBand !== filters.priceBand) {
        return false;
      }
    }

    if (
      filters.amenity !== 'All Amenities' &&
      !item.amenities.some((a) => a.toLowerCase().includes(filters.amenity.toLowerCase()))
    ) {
      return false;
    }

    if (q) {
      const haystack = [
        item.name,
        item.country,
        item.city,
        item.region,
        item.propertyCategory,
        item.tagline,
        ...item.cuisines,
        ...item.experienceTypes,
        ...item.amenities,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Formats a supplied mock price strictly in its own native currency without
 * performing real or synthetic FX conversion.
 */
export function formatMockCurrencyDisplay(
  nativePrice: MockNativePrice | undefined,
  locale?: string
): string {
  if (!nativePrice || !Number.isFinite(nativePrice.amount)) {
    return 'Price on inquiry (not supplied)';
  }

  const effectiveLocale =
    locale && !(locale === 'en-IN' && nativePrice.currency !== 'INR')
      ? locale
      : nativePrice.currency === 'INR'
        ? 'en-IN'
        : nativePrice.currency === 'JPY'
          ? 'ja-JP'
          : nativePrice.currency === 'EUR'
            ? 'en-IE'
            : nativePrice.currency === 'GBP'
              ? 'en-GB'
              : 'en-US';

  try {
    const formatted = new Intl.NumberFormat(effectiveLocale, {
      style: 'currency',
      currency: nativePrice.currency,
      maximumFractionDigits: 0,
    }).format(nativePrice.amount);
    return `${formatted} · ${nativePrice.unitLabel}`;
  } catch {
    return `${nativePrice.currency} ${Math.round(nativePrice.amount).toLocaleString()} · ${nativePrice.unitLabel}`;
  }
}

export function formatInternationalPhone(phone?: string | null): string {
  if (!phone || !phone.trim()) {
    return 'Concierge contact on request';
  }
  const cleaned = phone.trim().replace(/\s+/g, ' ');
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export function formatInternationalAddress(
  components: InternationalAddressComponents,
  style: 'standard' | 'european' | 'japanese' = 'standard'
): string {
  const postal = components.postalCode.trim();
  const effectiveStyle =
    style !== 'standard'
      ? style
      : components.countryCode === 'JP'
        ? 'japanese'
        : components.countryCode === 'IT' || components.countryCode === 'FR'
          ? 'european'
          : 'standard';

  if (effectiveStyle === 'japanese') {
    const zip = postal ? `〒${postal} ` : '';
    return `${zip}${components.region}, ${components.city}, ${components.street}, ${components.country}`;
  }

  if (effectiveStyle === 'european') {
    const cityLine = postal ? `${postal} ${components.city}` : components.city;
    return `${components.street}, ${cityLine} (${components.region}), ${components.country}`;
  }

  const tail = [components.region, postal].filter(Boolean).join(' ');
  return [components.street, components.city, tail, components.country].filter(Boolean).join(', ');
}

export function formatPropertyLocalTime(
  timeZone: string,
  locale = 'en-IN',
  referenceDate: Date = new Date()
): string {
  try {
    const timePart = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
      timeZoneName: 'short',
    }).format(referenceDate);
    return `${timePart} (${timeZone})`;
  } catch {
    return `Local time (${timeZone})`;
  }
}

export function buildPartnerGroupPortfolio(
  groupId: string | undefined,
  hotels: LuxuryHotelRecord[],
  restaurants: Restaurant[],
  groups: HospitalityGroupRecord[] = HOSPITALITY_GROUPS
): PartnerGroupPortfolio {
  const group = groups.find((g) => g.id === groupId) ?? groups[0];

  const properties = hotels.filter(
    (h) => group.propertyIds.includes(h.id) || h.hospitalityGroupId === group.id
  );

  const restaurantIdSet = new Set<string>(group.participatingRestaurantIds);
  for (const prop of properties) {
    restaurantIdSet.add(prop.primaryVirtualRestaurantId);
    for (const rid of prop.featuredRestaurantIds) {
      restaurantIdSet.add(rid);
    }
  }

  const participatingRestaurants = restaurants.filter((r) => restaurantIdSet.has(r.id));
  const supplementalSpaces = SUPPLEMENTAL_GLOBAL_ENTITIES.filter(
    (e) => e.hospitalityGroupId === group.id
  );

  const availableExperiences = properties.flatMap((prop) =>
    prop.diningExperiences.map((exp) => ({
      id: `${prop.id}-${exp.id}`,
      title: exp.title,
      propertyName: prop.name,
      city: prop.city,
      country: prop.country ?? 'India',
      timing: exp.timing,
      nativePrice:
        exp.priceInr > 0
          ? {
              amount: exp.priceInr,
              currency: prop.currencyCode ?? 'INR',
              unitLabel: 'per guest (demo)',
            }
          : undefined,
      reserveRoute: `/restaurant/${exp.venueId}#reserve`,
    }))
  );

  const propertyStatuses = [
    ...properties.map((p) => ({
      id: p.id,
      name: p.name,
      city: p.city,
      country: p.country ?? 'India',
      category: p.propertyCategory,
      status: p.demoStatus ?? group.status,
      route: `/hotels/${p.id}`,
    })),
    ...supplementalSpaces.map((s) => ({
      id: s.id,
      name: s.name,
      city: s.city,
      country: s.country,
      category: s.propertyCategory,
      status: s.demoStatus,
      route: s.route,
    })),
  ];

  return {
    group,
    properties,
    participatingRestaurants,
    supplementalSpaces,
    availableExperiences,
    propertyStatuses,
    disclaimer: PARTNER_HONESTY_DISCLAIMER,
  };
}

export function getPropertyNetworkContext(
  hotel: LuxuryHotelRecord,
  locale = 'en-IN',
  referenceDate: Date = new Date()
): PropertyNetworkContext {
  const group =
    HOSPITALITY_GROUPS.find(
      (g) => g.id === hotel.hospitalityGroupId || g.propertyIds.includes(hotel.id)
    ) ?? null;

  const linkedSpaces = SUPPLEMENTAL_GLOBAL_ENTITIES.filter(
    (e) => e.parentPropertyId === hotel.id
  );

  const addressComponents: InternationalAddressComponents = hotel.addressComponents ?? {
    street: hotel.address,
    city: hotel.city,
    region: hotel.region,
    postalCode: '',
    country: hotel.country ?? 'India',
    countryCode: hotel.countryCode ?? 'IN',
  };

  const nativePrice: MockNativePrice | undefined =
    hotel.startingPriceNative ??
    (hotel.startingPriceInr
      ? { amount: hotel.startingPriceInr, currency: 'INR', unitLabel: 'per night (preview)' }
      : undefined);

  return {
    group,
    linkedSpaces,
    formattedAddress: formatInternationalAddress(addressComponents),
    formattedPhone: formatInternationalPhone(hotel.conciergePhone),
    localTimeLabel: formatPropertyLocalTime(hotel.timeZone ?? 'Asia/Kolkata', locale, referenceDate),
    nativePriceLabel: formatMockCurrencyDisplay(nativePrice, locale),
    demoStatus: hotel.demoStatus ?? 'Demo Approved',
  };
}

/**
 * Deterministic 7-day reservation volume & covers trend for Multi-Property Owner Tools.
 */
export function buildBranchReservationTrends(branch: BranchRecord): BranchReservationTrendPoint[] {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const curve = [0.72, 0.78, 0.84, 0.92, 1.18, 1.32, 1.14];
  const baseReservations = Math.max(10, Math.round(branch.dailyCovers / 3.1));

  return days.map((day, idx) => {
    const reservations = Math.max(6, Math.round(baseReservations * curve[idx]));
    const avgPartySize = Number((2.8 + (idx >= 4 ? 0.6 : 0.2)).toFixed(1));
    const covers = Math.round(reservations * avgPartySize);
    return {
      day,
      reservations,
      covers,
      avgPartySize,
    };
  });
}

/**
 * Maps live inventory items into branch-scoped mock stock alerts so owners can
 * review branch inventory thresholds across properties.
 */
export function getBranchInventoryAlerts(
  branch: BranchRecord,
  inventoryItems: InventoryItem[]
): BranchInventoryAlertItem[] {
  const hashOffset = branch.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return inventoryItems
    .map((item, idx) => {
      const varianceFactor = ((hashOffset + idx * 7) % 5) * 0.14;
      const adjusted = Math.max(
        1,
        Math.round(item.quantity * (0.72 + varianceFactor))
      );
      const severity: BranchInventoryAlertItem['severity'] =
        adjusted <= Math.max(2, Math.floor(item.minimumStock * 0.6))
          ? 'critical'
          : adjusted <= item.minimumStock
            ? 'low'
            : 'healthy';

      return {
        id: `${branch.id}-${item.id}`,
        name: item.name,
        category: item.category,
        branchStock: adjusted,
        minimumStock: item.minimumStock,
        unit: item.unit,
        severity,
      };
    })
    .sort((a, b) => {
      const rank = { critical: 0, low: 1, healthy: 2 };
      return rank[a.severity] - rank[b.severity];
    });
}
