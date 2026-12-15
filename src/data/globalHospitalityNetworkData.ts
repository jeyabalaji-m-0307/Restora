import { LUXURY_HOTEL_MEDIA, RESTAURANT_MEDIA } from '../config/media';
import type { LuxuryHotelRecord } from './luxuryHotelsData';

export type SupportedCurrencyCode = 'INR' | 'JPY' | 'EUR' | 'AED' | 'USD' | 'GBP';

export type GlobalEntityType =
  | 'hospitality_group'
  | 'hotel'
  | 'resort'
  | 'restaurant'
  | 'independent_dining'
  | 'private_dining'
  | 'event_venue';

export type PartnerPropertyStatus =
  | 'Demo Approved'
  | 'Preview Showcase'
  | 'Pending Verification';

export interface InternationalAddressComponents {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  countryCode: string;
}

export interface MockNativePrice {
  amount: number;
  currency: SupportedCurrencyCode;
  unitLabel: string;
}

export interface HospitalityGroupRecord {
  id: string;
  name: string;
  isDemonstrationEntity: true;
  headquartersCity: string;
  headquartersCountry: string;
  foundedYear: number;
  tagline: string;
  overview: string;
  heroImage: string;
  status: PartnerPropertyStatus;
  propertyIds: string[];
  participatingRestaurantIds: string[];
  eligibleMembershipTiers: Array<'Explorer' | 'Silver' | 'Gold' | 'Platinum' | 'RESTORA Black'>;
  demoBenefitsSummary: string[];
  contactEmail: string;
  conciergePhone: string;
  timeZone: string;
  operatingCountries: string[];
}

export interface DestinationCollectionRecord {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  countries: string[];
  heroImage: string;
}

export interface InternationalLocalePreset {
  id: string;
  label: string;
  locale: string;
  country: string;
  countryCode: string;
  sampleCurrency: SupportedCurrencyCode;
  currencySymbol: string;
  defaultTimeZone: string;
  addressStyle: 'standard' | 'european' | 'japanese';
  phoneExample: string;
}

export interface GlobalNetworkEntity {
  id: string;
  entityType: Exclude<GlobalEntityType, 'hospitality_group'>;
  name: string;
  isDemonstrationProperty: true;
  demoStatus: PartnerPropertyStatus;
  hospitalityGroupId?: string;
  parentPropertyId?: string;
  country: string;
  countryCode: string;
  city: string;
  region: string;
  propertyCategory: string;
  cuisines: string[];
  experienceTypes: string[];
  collectionIds: string[];
  amenities: string[];
  nativePrice?: MockNativePrice;
  priceBand?: 'moderate' | 'upscale' | 'ultra';
  rating: number;
  reviewCount: number;
  tagline: string;
  heroImage: string;
  timeZone: string;
  contactPhone?: string;
  addressComponents: InternationalAddressComponents;
  linkedRestaurantIds: string[];
  route: string;
  reserveRoute: string;
  virtualDiningRoute?: string;
  capacityLabel?: string;
}

export const INTERNATIONAL_LOCALE_PRESETS: InternationalLocalePreset[] = [
  {
    id: 'in-en',
    label: 'India · English (INR ₹)',
    locale: 'en-IN',
    country: 'India',
    countryCode: 'IN',
    sampleCurrency: 'INR',
    currencySymbol: '₹',
    defaultTimeZone: 'Asia/Kolkata',
    addressStyle: 'standard',
    phoneExample: '+91 22 4890 2200',
  },
  {
    id: 'ae-en',
    label: 'United Arab Emirates · English (AED)',
    locale: 'en-AE',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    sampleCurrency: 'AED',
    currencySymbol: 'AED',
    defaultTimeZone: 'Asia/Dubai',
    addressStyle: 'standard',
    phoneExample: '+971 4 555 0174',
  },
  {
    id: 'it-it',
    label: 'Italy · Italiano (EUR €)',
    locale: 'it-IT',
    country: 'Italy',
    countryCode: 'IT',
    sampleCurrency: 'EUR',
    currencySymbol: '€',
    defaultTimeZone: 'Europe/Rome',
    addressStyle: 'european',
    phoneExample: '+39 031 555 0148',
  },
  {
    id: 'jp-ja',
    label: 'Japan · 日本語 / EN (JPY ¥)',
    locale: 'ja-JP',
    country: 'Japan',
    countryCode: 'JP',
    sampleCurrency: 'JPY',
    currencySymbol: '¥',
    defaultTimeZone: 'Asia/Tokyo',
    addressStyle: 'japanese',
    phoneExample: '+81 75 555 0192',
  },
  {
    id: 'fr-fr',
    label: 'France · Français (EUR €)',
    locale: 'fr-FR',
    country: 'France',
    countryCode: 'FR',
    sampleCurrency: 'EUR',
    currencySymbol: '€',
    defaultTimeZone: 'Europe/Paris',
    addressStyle: 'european',
    phoneExample: '+33 1 42 68 55 09',
  },
  {
    id: 'gb-en',
    label: 'United Kingdom · English (GBP £)',
    locale: 'en-GB',
    country: 'United Kingdom',
    countryCode: 'GB',
    sampleCurrency: 'GBP',
    currencySymbol: '£',
    defaultTimeZone: 'Europe/London',
    addressStyle: 'standard',
    phoneExample: '+44 20 7946 0921',
  },
  {
    id: 'us-en',
    label: 'United States · English (USD $)',
    locale: 'en-US',
    country: 'United States',
    countryCode: 'US',
    sampleCurrency: 'USD',
    currencySymbol: '$',
    defaultTimeZone: 'America/New_York',
    addressStyle: 'standard',
    phoneExample: '+1 212 555 0198',
  },
];

export const GLOBAL_DESTINATION_COLLECTIONS: DestinationCollectionRecord[] = [
  {
    id: 'col-royal-heritage',
    title: 'Heritage Palaces & Courtyards',
    subtitle: 'India · Architectural Flagships',
    description:
      'Sandstone courtyards, lakeside suites, and monumental marble lobbies celebrating heritage craftsmanship.',
    countries: ['India'],
    heroImage: RESTAURANT_MEDIA.surya_mahal.src,
  },
  {
    id: 'col-waterfront-retreats',
    title: 'Coastal & Lakefront Retreats',
    subtitle: 'India · Italy',
    description:
      'Oceanfront limestone decks on the Arabian Sea paired with neoclassical villa terraces overlooking Lake Como.',
    countries: ['India', 'Italy'],
    heroImage: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.src,
  },
  {
    id: 'col-architectural-sanctuaries',
    title: 'Cedar, Dune & Horizon Sanctuaries',
    subtitle: 'Japan · United Arab Emirates',
    description:
      'Quiet timber pavilions along Kyoto’s cedar valleys and cantilevered desert architecture beneath Dubai skies.',
    countries: ['Japan', 'United Arab Emirates'],
    heroImage: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.src,
  },
  {
    id: 'col-private-gala-salons',
    title: 'Private Dining & Event Conservatories',
    subtitle: 'France · India',
    description:
      'Glass-domed Parisian salons and alabaster executive dining rooms tailored for milestone galas and private tasting menus.',
    countries: ['France', 'India'],
    heroImage: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.src,
  },
];

export const HOSPITALITY_GROUPS: HospitalityGroupRecord[] = [
  {
    id: 'group-aurelia-heritage',
    name: 'Aurelia Heritage Collection',
    isDemonstrationEntity: true,
    headquartersCity: 'Mumbai',
    headquartersCountry: 'India',
    foundedYear: 1998,
    tagline: 'Monumental palaces, coastal estates, and signature culinary houses across India.',
    overview:
      'A demonstration luxury hospitality group uniting coastal resorts, royal lakeside palaces, and skyline dining salons with synchronized 3D virtual walkthroughs and concierge reservations.',
    heroImage: LUXURY_HOTEL_MEDIA.azure_palace_exterior.src,
    status: 'Demo Approved',
    propertyIds: [
      'hotel-aurelia-palace',
      'hotel-surya-grand-palace',
      'hotel-imperial-colaba',
      'hotel-amber-crown',
    ],
    participatingRestaurantIds: [
      'demo-rest-vagator-palms',
      'demo-rest-surya-mahal',
      'demo-rest-marine-grand',
      'demo-rest-amber-terrace',
      'demo-rest-dakshin-mandapam',
    ],
    eligibleMembershipTiers: ['Explorer', 'Silver', 'Gold', 'Platinum', 'RESTORA Black'],
    demoBenefitsSummary: [
      'Illustrative priority access to lakefront & sea-glass window tables',
      'Complimentary welcome botanical or artisanal tea tasting (demo benefit)',
      'Dedicated private dining concierge for parties of 8–24 guests',
      'Synchronized 3D virtual seat selection across participating dining rooms',
    ],
    contactEmail: 'partners-demo@aurelia-collection.example',
    conciergePhone: '+91 22 4890 2200',
    timeZone: 'Asia/Kolkata',
    operatingCountries: ['India'],
  },
  {
    id: 'group-solstice-resorts',
    name: 'Solstice Global Resorts',
    isDemonstrationEntity: true,
    headquartersCity: 'Dubai',
    headquartersCountry: 'United Arab Emirates',
    foundedYear: 2014,
    tagline: 'Sunlit alpine lake villas and sculpted desert sanctuaries designed around open-air gastronomy.',
    overview:
      'An illustrative international hospitality portfolio connecting Lake Como’s neoclassical villas with desert conservation pavilions in Dubai, featuring destination tasting rooms and private terrace dining.',
    heroImage: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.src,
    status: 'Demo Approved',
    propertyIds: ['hotel-villa-bellagio-como', 'hotel-al-qamar-dubai'],
    participatingRestaurantIds: ['demo-rest-marine-grand', 'demo-rest-zafraan-darbar'],
    eligibleMembershipTiers: ['Silver', 'Gold', 'Platinum', 'RESTORA Black'],
    demoBenefitsSummary: [
      'Illustrative sunset terrace hold up to 72 hours ahead for Gold+ demo tiers',
      'Private sommelier & zero-proof pairing preview on chef degustations',
      'Multi-property concierge itinerary coordination across Italy & UAE',
    ],
    contactEmail: 'concierge-demo@solstice-resorts.example',
    conciergePhone: '+971 4 555 0174',
    timeZone: 'Asia/Dubai',
    operatingCountries: ['Italy', 'United Arab Emirates'],
  },
  {
    id: 'group-koraku-sanctuary',
    name: 'Kōraku Sanctuary Collective',
    isDemonstrationEntity: true,
    headquartersCity: 'Kyoto',
    headquartersCountry: 'Japan',
    foundedYear: 2009,
    tagline: 'Seasonal kaiseki hospitality and cedar-and-stone riverside sanctuaries.',
    overview:
      'A demonstration Japanese hospitality collective centered on tranquil riverside architecture, artisanal ceramic tablewares, and seasonal multi-course counter dining in Kyoto.',
    heroImage: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.src,
    status: 'Preview Showcase',
    propertyIds: ['hotel-koraku-kyoto'],
    participatingRestaurantIds: ['demo-rest-malabar-spice'],
    eligibleMembershipTiers: ['Gold', 'Platinum', 'RESTORA Black'],
    demoBenefitsSummary: [
      'Illustrative priority seating for 8-seat cedar kaiseki counter',
      'Private river-lantern tea salon access before dinner service',
      'Bilingual menu & dietary accommodation notes synced to booking summary',
    ],
    contactEmail: 'kyoto-demo@koraku-sanctuary.example',
    conciergePhone: '+81 75 555 0192',
    timeZone: 'Asia/Tokyo',
    operatingCountries: ['Japan'],
  },
  {
    id: 'group-maison-lumiere',
    name: 'Maison Lumière Events & Salons',
    isDemonstrationEntity: true,
    headquartersCity: 'Paris',
    headquartersCountry: 'France',
    foundedYear: 2018,
    tagline: 'Architectural glass conservatories, private tasting salons, and milestone event venues.',
    overview:
      'An illustrative European events and private-dining collective curating restored Parisian glasshouses and bespoke chef-table galas for intimate diplomatic, corporate, and family celebrations.',
    heroImage: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.src,
    status: 'Preview Showcase',
    propertyIds: ['hotel-orangerie-lumiere-paris'],
    participatingRestaurantIds: ['demo-rest-surya-mahal'],
    eligibleMembershipTiers: ['Platinum', 'RESTORA Black'],
    demoBenefitsSummary: [
      'Illustrative bespoke floral, lighting, and tasting-menu curation',
      'Private buyout planning for 16 to 90 seated guests',
      'Dedicated multilingual event producer for international guests',
    ],
    contactEmail: 'salons-demo@maison-lumiere.example',
    conciergePhone: '+33 1 42 68 55 09',
    timeZone: 'Europe/Paris',
    operatingCountries: ['France'],
  },
];

/**
 * Additional non-hotel mock entities (Independent Dining Venues, Private Dining Spaces,
 * and Event Venues) that combine with LUXURY_HOTELS and approved DEMO_RESTAURANTS
 * to form the complete 7-entity Global Hospitality Network catalog.
 */
export const SUPPLEMENTAL_GLOBAL_ENTITIES: GlobalNetworkEntity[] = [
  {
    id: 'indep-kuroshio-counter',
    entityType: 'independent_dining',
    name: 'Kuroshio Cedar Counter (Demo)',
    isDemonstrationProperty: true,
    demoStatus: 'Demo Approved',
    hospitalityGroupId: 'group-koraku-sanctuary',
    country: 'Japan',
    countryCode: 'JP',
    city: 'Kyoto',
    region: 'Higashiyama Lantern Alley',
    propertyCategory: 'Independent Kaiseki Counter',
    cuisines: ['Japanese Kaiseki', 'Seasonal Tasting'],
    experienceTypes: ['Chef’s Table', 'Fine Dining', 'Intimate Evening'],
    collectionIds: ['col-architectural-sanctuaries'],
    amenities: [
      '10-Seat Hinoki Counter',
      'Zero-Proof Tea Pairing',
      'Bilingual Dietary Concierge',
      'Private Garden Entrance',
    ],
    nativePrice: { amount: 28000, currency: 'JPY', unitLabel: 'tasting menu' },
    priceBand: 'ultra',
    rating: 4.9,
    reviewCount: 164,
    tagline: 'Independent ten-seat hinoki wood counter celebrating Kyoto river fish and mountain botanicals.',
    heroImage: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.src,
    timeZone: 'Asia/Tokyo',
    contactPhone: '+81 75 555 0144',
    addressComponents: {
      street: '412 Shimokawara-dori, Higashiyama-ku',
      city: 'Kyoto',
      region: 'Kyoto Prefecture',
      postalCode: '605-0825',
      country: 'Japan',
      countryCode: 'JP',
    },
    linkedRestaurantIds: ['demo-rest-malabar-spice'],
    route: '/hotels/hotel-koraku-kyoto',
    reserveRoute: '/reservations?city=Kyoto&venue=Kuroshio%20Cedar%20Counter',
    capacityLabel: '10 Counter Seats',
  },
  {
    id: 'indep-osteria-riva-como',
    entityType: 'independent_dining',
    name: 'Osteria della Riva (Demo)',
    isDemonstrationProperty: true,
    demoStatus: 'Demo Approved',
    hospitalityGroupId: 'group-solstice-resorts',
    country: 'Italy',
    countryCode: 'IT',
    city: 'Lake Como',
    region: 'Varenna Stone Quay',
    propertyCategory: 'Independent Lakefront Osteria',
    cuisines: ['Northern Italian', 'Mediterranean Seafood'],
    experienceTypes: ['Waterfront Sunset', 'Fine Dining', 'Romantic Evening'],
    collectionIds: ['col-waterfront-retreats'],
    amenities: [
      'Private Boat Mooring',
      'Lakefront Linen Terrace',
      'Alpine Wine Cellar',
      'Step-Free Quay Access',
    ],
    nativePrice: { amount: 165, currency: 'EUR', unitLabel: 'per guest' },
    priceBand: 'upscale',
    rating: 4.8,
    reviewCount: 229,
    tagline: 'Candlelit stone-terrace osteria serving hand-rolled Lombardy pasta right above Lake Como.',
    heroImage: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.src,
    timeZone: 'Europe/Rome',
    contactPhone: '+39 0341 555 0183',
    addressComponents: {
      street: 'Via Riva Grande 19',
      city: 'Varenna',
      region: 'Lombardy',
      postalCode: '23829',
      country: 'Italy',
      countryCode: 'IT',
    },
    linkedRestaurantIds: ['demo-rest-marine-grand'],
    route: '/hotels/hotel-villa-bellagio-como',
    reserveRoute: '/reservations?city=Lake%20Como&venue=Osteria%20della%20Riva',
    capacityLabel: '42 Terrace & Salon Seats',
  },
  {
    id: 'pdr-alabaster-udaipur',
    entityType: 'private_dining',
    name: 'Alabaster Lakefront Salon (Demo)',
    isDemonstrationProperty: true,
    demoStatus: 'Demo Approved',
    hospitalityGroupId: 'group-aurelia-heritage',
    parentPropertyId: 'hotel-surya-grand-palace',
    country: 'India',
    countryCode: 'IN',
    city: 'Udaipur',
    region: 'Lake Pichola Eastern Promenade',
    propertyCategory: 'Private Dining Salon',
    cuisines: ['Royal Rajasthani', 'Modern Indian'],
    experienceTypes: ['Private Dining', 'Executive Hosting', 'Family Celebration'],
    collectionIds: ['col-royal-heritage', 'col-private-gala-salons'],
    amenities: [
      'Dedicated Butler Team',
      'Backlit Alabaster Acoustic Walls',
      'Custom Tasting Menu Printing',
      '3D Virtual Seat Preview',
    ],
    nativePrice: { amount: 45000, currency: 'INR', unitLabel: 'private salon minimum' },
    priceBand: 'ultra',
    rating: 4.9,
    reviewCount: 94,
    tagline: 'Sound-isolated marble and walnut private salon for up to 14 guests inside Surya Grand Heritage Palace.',
    heroImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    timeZone: 'Asia/Kolkata',
    contactPhone: '+91 294 248 9100',
    addressComponents: {
      street: '14 Royal Lakefront Promenade, Heritage Wing',
      city: 'Udaipur',
      region: 'Rajasthan',
      postalCode: '313001',
      country: 'India',
      countryCode: 'IN',
    },
    linkedRestaurantIds: ['demo-rest-surya-mahal'],
    route: '/hotels/hotel-surya-grand-palace',
    reserveRoute: '/private-dining',
    virtualDiningRoute: '/virtual-dining/demo-rest-surya-mahal',
    capacityLabel: 'Up to 14 Seated Guests',
  },
  {
    id: 'pdr-dune-starlight-dubai',
    entityType: 'private_dining',
    name: 'Qamar Starlight Desert Majlis (Demo)',
    isDemonstrationProperty: true,
    demoStatus: 'Preview Showcase',
    hospitalityGroupId: 'group-solstice-resorts',
    parentPropertyId: 'hotel-al-qamar-dubai',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    city: 'Dubai',
    region: 'Al Marmoom Conservation Dunes',
    propertyCategory: 'Private Desert Dining Majlis',
    cuisines: ['Contemporary Levantine', 'Open-Fire Grill'],
    experienceTypes: ['Private Dining', 'Desert Sunset', 'Group Celebration'],
    collectionIds: ['col-architectural-sanctuaries', 'col-private-gala-salons'],
    amenities: [
      'Private Cantilevered Reflection Pool',
      'Dedicated Open-Fire Chef',
      'Chauffeur Dune Transfer',
      'Starlight Acoustic Soundscape',
    ],
    nativePrice: { amount: 6800, currency: 'AED', unitLabel: 'private evening' },
    priceBand: 'ultra',
    rating: 4.9,
    reviewCount: 72,
    tagline: 'Secluded sandstone majlis overlooking untouched Dubai dunes with dedicated fire-hearth culinary service.',
    heroImage: LUXURY_HOTEL_MEDIA.dubai_desert_pavilion.src,
    timeZone: 'Asia/Dubai',
    contactPhone: '+971 4 555 0174',
    addressComponents: {
      street: 'Dune Reserve Pavilion Road, Sector 4',
      city: 'Dubai',
      region: 'Dubai Emirate',
      postalCode: '00000',
      country: 'United Arab Emirates',
      countryCode: 'AE',
    },
    linkedRestaurantIds: ['demo-rest-zafraan-darbar'],
    route: '/hotels/hotel-al-qamar-dubai',
    reserveRoute: '/private-dining',
    capacityLabel: 'Up to 18 Guests',
  },
  {
    id: 'event-grand-dome-paris',
    entityType: 'event_venue',
    name: 'Grand Dome Gala Hall at L’Orangerie (Demo)',
    isDemonstrationProperty: true,
    demoStatus: 'Preview Showcase',
    hospitalityGroupId: 'group-maison-lumiere',
    parentPropertyId: 'hotel-orangerie-lumiere-paris',
    country: 'France',
    countryCode: 'FR',
    city: 'Paris',
    region: '8th Arrondissement · Faubourg Gardens',
    propertyCategory: 'Architectural Gala & Event Venue',
    cuisines: ['Contemporary French', 'Bespoke Banquet'],
    experienceTypes: ['Gala & Events', 'Private Dining', 'Milestone Celebration'],
    collectionIds: ['col-private-gala-salons'],
    amenities: [
      'Soaring Iron-and-Glass Dome',
      'Private Courtyard Reception Lawn',
      'Dedicated Event Sommelier & Florist',
      'Step-Free Limestone Atrium',
    ],
    // Price intentionally omitted to demonstrate graceful "Price on Inquiry" behavior
    nativePrice: undefined,
    priceBand: undefined,
    rating: 4.9,
    reviewCount: 81,
    tagline: 'Candlelit 19th-century Parisian glasshouse tailored for architectural galas, summits, and milestone banquets.',
    heroImage: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.src,
    timeZone: 'Europe/Paris',
    contactPhone: '+33 1 42 68 55 09',
    addressComponents: {
      street: '24 Rue du Faubourg-Saint-Honoré, Cour Jardin',
      city: 'Paris',
      region: 'Île-de-France',
      postalCode: '75008',
      country: 'France',
      countryCode: 'FR',
    },
    linkedRestaurantIds: ['demo-rest-surya-mahal'],
    route: '/hotels/hotel-orangerie-lumiere-paris',
    reserveRoute: '/private-dining',
    capacityLabel: '24 – 90 Banquet Guests',
  },
];

export function buildHotelEntityFromRecord(hotel: LuxuryHotelRecord): GlobalNetworkEntity {
  const country = hotel.country ?? 'India';
  const countryCode = hotel.countryCode ?? 'IN';
  const entityType: GlobalNetworkEntity['entityType'] =
    hotel.entityKind ??
    (hotel.propertyCategory.toLowerCase().includes('resort') ? 'resort' : 'hotel');

  const nativePrice: MockNativePrice | undefined =
    hotel.startingPriceNative ??
    (hotel.startingPriceInr
      ? { amount: hotel.startingPriceInr, currency: 'INR', unitLabel: 'per night (preview)' }
      : undefined);

  const priceBand: GlobalNetworkEntity['priceBand'] = !nativePrice
    ? undefined
    : hotel.priceBand ??
      (hotel.startingPriceInr && hotel.startingPriceInr >= 26000
        ? 'ultra'
        : hotel.startingPriceInr && hotel.startingPriceInr >= 18000
          ? 'upscale'
          : 'upscale');

  return {
    id: hotel.id,
    entityType,
    name: hotel.name,
    isDemonstrationProperty: true,
    demoStatus: hotel.demoStatus ?? 'Demo Approved',
    hospitalityGroupId: hotel.hospitalityGroupId ?? 'group-aurelia-heritage',
    country,
    countryCode,
    city: hotel.city,
    region: hotel.region,
    propertyCategory: hotel.propertyCategory,
    cuisines: hotel.cuisines ?? ['Fine Dining', 'Contemporary Regional'],
    experienceTypes: hotel.experienceTypes ?? hotel.occasions.slice(0, 3),
    collectionIds: hotel.collectionIds ?? ['col-royal-heritage'],
    amenities: hotel.amenities,
    nativePrice,
    priceBand,
    rating: hotel.guestScore,
    reviewCount: hotel.reviewCount,
    tagline: hotel.tagline,
    heroImage: hotel.heroImage,
    timeZone: hotel.timeZone ?? 'Asia/Kolkata',
    contactPhone: hotel.conciergePhone,
    addressComponents: hotel.addressComponents ?? {
      street: hotel.address,
      city: hotel.city,
      region: hotel.region,
      postalCode: '',
      country,
      countryCode,
    },
    linkedRestaurantIds: Array.from(
      new Set([hotel.primaryVirtualRestaurantId, ...hotel.featuredRestaurantIds])
    ),
    route: `/hotels/${hotel.id}`,
    reserveRoute: `/restaurant/${hotel.primaryVirtualRestaurantId}#reserve`,
    virtualDiningRoute: `/virtual-dining/${hotel.primaryVirtualRestaurantId}`,
  };
}
