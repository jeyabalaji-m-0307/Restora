import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA, RESTAURANT_MEDIA } from '../config/media';
import type {
  InternationalAddressComponents,
  MockNativePrice,
  PartnerPropertyStatus,
  SupportedCurrencyCode,
} from './globalHospitalityNetworkData';

export interface HotelDiningExperience {
  id: string;
  title: string;
  timing: string;
  priceInr: number;
  highlight: string;
  venueId: string;
}

export interface LuxuryHotelRecord {
  id: string;
  name: string;
  propertyCategory: string;
  startingPriceInr?: number;
  startingPriceNative?: MockNativePrice;
  priceBand?: 'moderate' | 'upscale' | 'ultra';
  city: string;
  region: string;
  country?: string;
  countryCode?: string;
  currencyCode?: SupportedCurrencyCode;
  timeZone?: string;
  hospitalityGroupId?: string;
  entityKind?: 'hotel' | 'resort' | 'private_dining' | 'event_venue';
  demoStatus?: PartnerPropertyStatus;
  isDemonstrationProperty?: boolean;
  addressComponents?: InternationalAddressComponents;
  cuisines?: string[];
  experienceTypes?: string[];
  collectionIds?: string[];
  tagline: string;
  architecturalStyle: string;
  slug?: string;
  priceRange?: string | null;
  acceptingReservations?: boolean;
  sourceType?: 'showcase' | 'admin' | 'owner';
  listingType?: 'hotel' | 'restaurant';
  isFeatured?: boolean;
  publicationStatus?: string;
  starRating: number;
  guestScore: number;
  reviewCount: number;
  latitude?: number | null;
  longitude?: number | null;
  pinCode?: string | null;
  state?: string | null;
  isVerified?: boolean;
  heroImage: string;
  lobbyImage: string;
  diningHighlightImage: string;
  gallery: Array<{
    title: string;
    category:
      | 'Architecture'
      | 'Grand Lobby'
      | 'Luxury Suite'
      | 'Infinity Pool'
      | 'Fine Dining'
      | 'Garden Dining'
      | 'Private Suite'
      | 'Rooftop'
      | 'Bespoke Seating'
      | 'Culinary';
    src: string;
    alt: string;
  }>;
  description: string;
  amenities: string[];
  guestFacilities: string[];
  locationSummary: {
    landmark: string;
    transferTime: string;
    neighborhoodNote: string;
  };
  diningExperiences: HotelDiningExperience[];
  atmosphereTags: Array<'heritage' | 'coastal' | 'rooftop' | 'intimate' | 'family'>;
  seatingEnvironments: Array<'indoor' | 'outdoor'>;
  occasions: string[];
  featuredRestaurantIds: string[];
  primaryVirtualRestaurantId: string;
  address: string;
  conciergePhone: string;
  highlights: Array<{ label: string; value: string }>;
  reviews: Array<{
    id: string;
    guestName: string;
    date: string;
    rating: number;
    comment: string;
  }>;
}

export const LUXURY_HOTELS: LuxuryHotelRecord[] = [
  {
    id: 'hotel-aurelia-palace',
    name: 'The Aurelia Oceanfront Palace',
    propertyCategory: 'Oceanfront Luxury Resort',
    startingPriceInr: 28500,
    country: 'India',
    countryCode: 'IN',
    currencyCode: 'INR',
    timeZone: 'Asia/Kolkata',
    hospitalityGroupId: 'group-aurelia-heritage',
    entityKind: 'resort',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Coastal Goan', 'Modern Indian', 'Seafood'],
    experienceTypes: ['Waterfront Sunset', 'Chef’s Table', '3D Virtual Dining'],
    collectionIds: ['col-waterfront-retreats', 'col-royal-heritage'],
    addressComponents: {
      street: 'Clifftop Marine Boulevard, Vagator Heights',
      city: 'Goa',
      region: 'North Goa',
      postalCode: '403509',
      country: 'India',
      countryCode: 'IN',
    },
    city: 'Goa',
    region: 'North Goa Clifftop Promenade',
    tagline: 'Sweeping travertine arches, tiered infinity pools, and panoramic sea-glass dining.',
    architecturalStyle: 'Coastal Limestone & Panoramic Bronze Glass',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 418,
    heroImage: LUXURY_HOTEL_MEDIA.azure_palace_exterior.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.ocean_glass_dining.src,
    gallery: [
      {
        title: 'Twilight Archway & Reflecting Pools',
        category: 'Architecture',
        src: LUXURY_HOTEL_MEDIA.azure_palace_exterior.src,
        alt: LUXURY_HOTEL_MEDIA.azure_palace_exterior.alt,
      },
      {
        title: 'Solstice Cliffside Infinity Pool',
        category: 'Infinity Pool',
        src: LUXURY_HOTEL_MEDIA.infinity_pool_terrace.src,
        alt: LUXURY_HOTEL_MEDIA.infinity_pool_terrace.alt,
      },
      {
        title: 'Ocean-Glass Panoramic Dining Room',
        category: 'Fine Dining',
        src: LUXURY_HOTEL_MEDIA.ocean_glass_dining.src,
        alt: LUXURY_HOTEL_MEDIA.ocean_glass_dining.alt,
      },
      {
        title: 'Coastal Sunset Teak Deck',
        category: 'Rooftop',
        src: RESTAURANT_MEDIA.vagator_palms.src,
        alt: RESTAURANT_MEDIA.vagator_palms.alt,
      },
    ],
    description:
      'Perched above the Arabian Sea, The Aurelia Oceanfront Palace unites monumental travertine colonnades with floor-to-ceiling oceanfront dining rooms. Guests can enter its interactive 3D Virtual Dining hall to walk the marble floor, inspect sunset views from individual velvet seats, and reserve their exact chair before arrival.',
    amenities: [
      'Panoramic Ocean-View Dining',
      'RESTORA 3D & VR Seat Walkthrough',
      'Private Helipad & Valet Arrival',
      'Infinity Reflecting Pool Terraces',
      'Sommelier Cellar & Zero-Proof Pairings',
      'Step-Free Elevator & Ramp Access',
    ],
    guestFacilities: [
      '24/7 Private Butler & Dining Concierge',
      'Coastal Spa & Saltwater Hydrotherapy Pavilion',
      'Chauffeur Transfers & Electric Valet Lounge',
      'Private Sunset Yacht & Cabana Reservations',
      'High-Speed Suite Workspace & Executive Lounge',
      'Step-Free Clifftop Promenade & Accessible Suites',
    ],
    locationSummary: {
      landmark: 'Overlooking Vagator Headland & Chapora Bay',
      transferTime: '45 min private transfer from Mopa International Airport (GOX)',
      neighborhoodNote: 'Quiet elevated coastal peninsula with direct sunset horizon sightlines.',
    },
    diningExperiences: [
      {
        id: 'exp-aurelia-sunset',
        title: 'Arabian Sea Twilight Degustation',
        timing: 'Daily · 6:30 PM – 9:30 PM',
        priceInr: 3600,
        highlight: 'Five-course coastal seafood & vegetarian tasting paired with botanical infusions on the teak deck.',
        venueId: 'demo-rest-vagator-palms',
      },
      {
        id: 'exp-aurelia-cellar',
        title: 'Alabaster Salon Chef’s Table',
        timing: 'Fri – Sun · 7:30 PM Seating',
        priceInr: 4800,
        highlight: 'Intimate 10-seat chef-hosted menu inside the private ocean-glass tasting room.',
        venueId: 'demo-rest-vagator-palms',
      },
    ],
    atmosphereTags: ['coastal', 'rooftop', 'intimate'],
    seatingEnvironments: ['outdoor', 'indoor'],
    occasions: ['Romantic Anniversary', 'Birthday Dinner', 'Coastal Sunset', 'Group Celebration'],
    featuredRestaurantIds: ['demo-rest-vagator-palms', 'demo-rest-surya-mahal'],
    primaryVirtualRestaurantId: 'demo-rest-vagator-palms',
    address: 'Clifftop Marine Boulevard, Vagator Heights, Goa 403509',
    conciergePhone: '+91 832 490 8800',
    highlights: [
      { label: 'Dining Venues', value: '3 Signature Rooms' },
      { label: 'Virtual Dining', value: '3D + WebXR Ready' },
      { label: 'Private Salons', value: 'Up to 18 Guests' },
      { label: 'Sea Elevation', value: '42m Clifftop View' },
    ],
    reviews: [
      {
        id: 'hr-1',
        guestName: 'Meera & Kabir Oberoi',
        date: 'December 2026',
        rating: 5.0,
        comment:
          'We previewed the exact sunset angle from Seat T01-A inside Virtual Dining before booking our anniversary table. The real view matched the magic.',
      },
      {
        id: 'hr-2',
        guestName: 'Vikramjit Sethi',
        date: 'November 2026',
        rating: 4.9,
        comment:
          'Astonishing travertine architecture and serene service. Selecting our curved lounge sofa seats individually made hosting clients effortless.',
      },
    ],
  },
  {
    id: 'hotel-surya-grand-palace',
    name: 'Surya Grand Heritage Palace',
    propertyCategory: 'Heritage Lakefront Palace',
    startingPriceInr: 34000,
    country: 'India',
    countryCode: 'IN',
    currencyCode: 'INR',
    timeZone: 'Asia/Kolkata',
    hospitalityGroupId: 'group-aurelia-heritage',
    entityKind: 'hotel',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Royal Rajasthani', 'Mughlai', 'Artisanal Vegetarian'],
    experienceTypes: ['Heritage Degustation', 'Private Dining', '3D Virtual Dining'],
    collectionIds: ['col-royal-heritage', 'col-private-gala-salons'],
    addressComponents: {
      street: '14 Royal Lakefront Promenade',
      city: 'Udaipur',
      region: 'Rajasthan',
      postalCode: '313001',
      country: 'India',
      countryCode: 'IN',
    },
    city: 'Udaipur',
    region: 'Lake Pichola Royal Promenade',
    tagline: 'Candlelit royal courtyards, backlit alabaster salons, and lakefront fine dining.',
    architecturalStyle: 'Neo-Mewari Heritage Stone & Alabaster Glass',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 512,
    heroImage: RESTAURANT_MEDIA.surya_mahal.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    gallery: [
      {
        title: 'Lake Pichola Heritage Courtyard',
        category: 'Architecture',
        src: RESTAURANT_MEDIA.surya_mahal.src,
        alt: RESTAURANT_MEDIA.surya_mahal.alt,
      },
      {
        title: 'Royal Panoramic Horizon Suite',
        category: 'Luxury Suite',
        src: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.src,
        alt: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.alt,
      },
      {
        title: 'Alabaster Executive Private Salon',
        category: 'Private Suite',
        src: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
        alt: LUXURY_HOTEL_MEDIA.royal_private_suite.alt,
      },
      {
        title: 'Chef’s Royal Degustation Craft',
        category: 'Culinary',
        src: CULINARY_MEDIA.gourmet_tasting_plate.src,
        alt: CULINARY_MEDIA.gourmet_tasting_plate.alt,
      },
    ],
    description:
      'Set along the tranquil waters of Lake Pichola, Surya Grand Heritage Palace celebrates centuries-old royal hospitality through modern Liquid Crystal spatial planning, private alabaster dining salons, and heirloom Rajasthani culinary artistry.',
    amenities: [
      'Lakefront Candlelit Courtyard',
      'Private 8-Seat Executive Dining Suite',
      'Bespoke Royal Tasting Menus',
      'Live Classical Santoor Evenings',
      'RESTORA Virtual Dining Walkthrough',
      'Chauffeur & Boat Jetty Arrival',
    ],
    guestFacilities: [
      'Private Lake Pichola Shikara Jetty & Arrival Lounge',
      'Royal Courtyard Spa & Ayurvedic Sanctuary',
      'Dedicated Event Concierge & Floral Styling',
      'Climate-Controlled Wine & Artisanal Tea Library',
      'Family-Friendly Heritage Courtyards & Step-Free Ramps',
      '24-Hour In-Suite Royal Thali Service',
    ],
    locationSummary: {
      landmark: 'Steps from Lal Ghat along Lake Pichola’s eastern shore',
      transferTime: '35 min chauffeur drive from Maharana Pratap Airport (UDR)',
      neighborhoodNote: 'Historic lakeside palace promenade with calm evening water reflections.',
    },
    diningExperiences: [
      {
        id: 'exp-surya-lakefront',
        title: 'Candlelit Lakefront Royal Degustation',
        timing: 'Daily · 7:00 PM – 10:30 PM',
        priceInr: 4200,
        highlight: 'Seven-course heirloom Mewari menu with live santoor recital overlooking Lake Pichola.',
        venueId: 'demo-rest-surya-mahal',
      },
      {
        id: 'exp-surya-private',
        title: 'Alabaster Private Suite Celebration',
        timing: 'By Reservation · Lunch or Dinner',
        priceInr: 3900,
        highlight: 'Dedicated butler and customizable vegetarian & royal banquet menu for up to 12 guests.',
        venueId: 'demo-rest-surya-mahal',
      },
    ],
    atmosphereTags: ['heritage', 'intimate', 'family'],
    seatingEnvironments: ['outdoor', 'indoor'],
    occasions: ['Romantic Anniversary', 'Family Milestone', 'Birthday Dinner', 'Business Meeting'],
    featuredRestaurantIds: ['demo-rest-surya-mahal', 'demo-rest-zafraan-darbar'],
    primaryVirtualRestaurantId: 'demo-rest-surya-mahal',
    address: '14 Royal Lakefront Promenade, Udaipur, Rajasthan 313001',
    conciergePhone: '+91 294 248 9100',
    highlights: [
      { label: 'Dining Venues', value: '2 Royal Rooms' },
      { label: 'Virtual Dining', value: '3D First-Person' },
      { label: 'Heritage Wing', value: 'Lakefront Alcoves' },
      { label: 'Guest Rating', value: '4.9 / 5.0' },
    ],
    reviews: [
      {
        id: 'hr-3',
        guestName: 'Ananya Deshpande',
        date: 'December 2026',
        rating: 5.0,
        comment:
          'Walking through the private dining suite digitally helped our family confirm step-free space for my grandmother ahead of our celebration.',
      },
    ],
  },
  {
    id: 'hotel-imperial-colaba',
    name: 'The Imperial Colaba Spire',
    propertyCategory: 'Metropolitan Luxury Hotel',
    startingPriceInr: 24500,
    country: 'India',
    countryCode: 'IN',
    currencyCode: 'INR',
    timeZone: 'Asia/Kolkata',
    hospitalityGroupId: 'group-aurelia-heritage',
    entityKind: 'hotel',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Modern Indian', 'South Indian', 'Skyline Small Plates'],
    experienceTypes: ['Executive Hosting', 'Rooftop Lounge', '3D Virtual Dining'],
    collectionIds: ['col-royal-heritage'],
    addressComponents: {
      street: '88 Apollo Seafront Esplanade, Colaba',
      city: 'Mumbai',
      region: 'Maharashtra',
      postalCode: '400001',
      country: 'India',
      countryCode: 'IN',
    },
    city: 'Mumbai',
    region: 'Colaba Seafront & Marine Drive',
    tagline: 'Monumental marble atrium, cascading crystal chandeliers, and sky-terrace lounge.',
    architecturalStyle: 'Contemporary Beaux-Arts Marble & Sky Glass',
    starRating: 5,
    guestScore: 4.8,
    reviewCount: 389,
    heroImage: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
    lobbyImage: RESTAURANT_MEDIA.marine_grand.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.src,
    gallery: [
      {
        title: 'Monumental Marble Atrium & Chandelier',
        category: 'Grand Lobby',
        src: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
        alt: LUXURY_HOTEL_MEDIA.grand_marble_lobby.alt,
      },
      {
        title: 'Skyline Rooftop Velvet Lounge',
        category: 'Rooftop',
        src: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.src,
        alt: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.alt,
      },
      {
        title: 'Sculpted Mocha Velvet Booths',
        category: 'Bespoke Seating',
        src: LUXURY_HOTEL_MEDIA.velvet_booths_seating.src,
        alt: LUXURY_HOTEL_MEDIA.velvet_booths_seating.alt,
      },
      {
        title: 'Marine Grand Conservatory',
        category: 'Fine Dining',
        src: RESTAURANT_MEDIA.marine_grand.src,
        alt: RESTAURANT_MEDIA.marine_grand.alt,
      },
    ],
    description:
      'Rising over Mumbai’s historic Colaba seafront, The Imperial Colaba Spire blends a cathedral-scale marble lobby with an elevated rooftop skyline lounge and modern Indian tasting conservatory.',
    amenities: [
      'Skyline Infinity Rooftop Lounge',
      'Grand Atrium Velvet Salon',
      'Executive Private Dining Suites',
      'Dedicated Event Sommelier',
      'RESTORA Virtual Dining Walkthrough',
      'Valet & EV Fast Charging',
    ],
    guestFacilities: [
      'Executive Boardrooms & Sound-Treated Client Suites',
      '32nd-Floor Skyline Lounge & Tea Conservatory',
      '24/7 Concierge & Express Airport Chauffeur',
      'Wellness Atelier, Sauna & Indoor Lap Pool',
      'Curated Art Gallery & Private Salon Access',
      'Valet Parking with Dedicated EV Charging Bays',
    ],
    locationSummary: {
      landmark: 'Apollo Seafront Esplanade near Gateway & Marine Drive',
      transferTime: '40 min via Coastal Road from Mumbai International Airport (BOM)',
      neighborhoodNote: 'Premier South Mumbai business and cultural seafront district.',
    },
    diningExperiences: [
      {
        id: 'exp-imperial-exec',
        title: 'Conservatory Executive Tasting Lunch',
        timing: 'Mon – Sat · 12:30 PM – 3:00 PM',
        priceInr: 2800,
        highlight: 'Three-course modern Indian menu paced for 60-minute business meetings in quiet booths.',
        venueId: 'demo-rest-marine-grand',
      },
      {
        id: 'exp-imperial-sky',
        title: '32nd-Floor Skyline Sunset Soirée',
        timing: 'Daily · 6:00 PM – 11:00 PM',
        priceInr: 3500,
        highlight: 'Artisanal small plates and botanical pairings overlooking the Arabian Sea skyline.',
        venueId: 'demo-rest-marine-grand',
      },
    ],
    atmosphereTags: ['rooftop', 'intimate', 'coastal'],
    seatingEnvironments: ['indoor', 'outdoor'],
    occasions: ['Business Meeting', 'Romantic Anniversary', 'Birthday Dinner', 'Group Celebration'],
    featuredRestaurantIds: ['demo-rest-marine-grand', 'demo-rest-dakshin-mandapam'],
    primaryVirtualRestaurantId: 'demo-rest-marine-grand',
    address: '88 Apollo Seafront Esplanade, Colaba, Mumbai 400001',
    conciergePhone: '+91 22 4890 2200',
    highlights: [
      { label: 'Dining Venues', value: '4 Culinary Spaces' },
      { label: 'Sky Terrace', value: '32nd Floor Panorama' },
      { label: 'Virtual Dining', value: '2D · 3D · VR Sync' },
      { label: 'Concierge', value: '24/7 Butler Desk' },
    ],
    reviews: [
      {
        id: 'hr-4',
        guestName: 'Rohan Kulkarni',
        date: 'December 2026',
        rating: 4.8,
        comment:
          'The rooftop skyline lounge at dusk is unforgettable. Booking our 4 curved sectional seats via the interactive 3D walkthrough saved endless back-and-forth.',
      },
    ],
  },
  {
    id: 'hotel-amber-crown',
    name: 'Amber Crown Pavilion & Terraces',
    propertyCategory: 'Sandstone Rooftop Sanctuary',
    startingPriceInr: 21000,
    country: 'India',
    countryCode: 'IN',
    currencyCode: 'INR',
    timeZone: 'Asia/Kolkata',
    hospitalityGroupId: 'group-aurelia-heritage',
    entityKind: 'resort',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Open-Fire Sigri', 'Rajasthani', 'Mughlai'],
    experienceTypes: ['Rooftop Lounge', 'Group Celebration', '3D Virtual Dining'],
    collectionIds: ['col-royal-heritage'],
    addressComponents: {
      street: '21 Prithviraj Terrace Road, C-Scheme',
      city: 'Jaipur',
      region: 'Rajasthan',
      postalCode: '302001',
      country: 'India',
      countryCode: 'IN',
    },
    city: 'Jaipur',
    region: 'C-Scheme & Aravalli Ridge',
    tagline: 'Illuminated sandstone terraces, open-fire sigri gastronomy, and velvet sky pavilions.',
    architecturalStyle: 'Sculpted Pink Sandstone & Contemporary Bronze',
    starRating: 5,
    guestScore: 4.8,
    reviewCount: 294,
    heroImage: RESTAURANT_MEDIA.amber_terrace.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.src,
    gallery: [
      {
        title: 'Twilight Sandstone Rooftop Terrace',
        category: 'Rooftop',
        src: RESTAURANT_MEDIA.amber_terrace.src,
        alt: RESTAURANT_MEDIA.amber_terrace.alt,
      },
      {
        title: 'Skyline Curved Sofa Lounge',
        category: 'Rooftop',
        src: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.src,
        alt: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.alt,
      },
      {
        title: 'Private Dining Salon',
        category: 'Private Suite',
        src: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
        alt: LUXURY_HOTEL_MEDIA.royal_private_suite.alt,
      },
    ],
    description:
      'Overlooking Jaipur’s illuminated forts, Amber Crown Pavilion pairs timeless sandstone craftsmanship with candlelit rooftop dining decks, live sigri theater, and luxury lounge seating.',
    amenities: [
      'Fort-View Rooftop Terrace',
      'Live Charcoal Sigri Kitchen',
      'Private Celebration Salons',
      'RESTORA Virtual Dining Walkthrough',
      'Heated Winter Outdoor Lounges',
    ],
    guestFacilities: [
      'Fort-View Heated Rooftop Pavilions & Fire Pits',
      'Private Group Celebration Salons (Up to 20 Guests)',
      'Heritage Craft Gallery & Curated City Concierge',
      'Heated Courtyard Pool & Terraced Gardens',
      'Complimentary Valet & Chauffeur Desk',
    ],
    locationSummary: {
      landmark: 'Prithviraj Terrace overlooking Nahargarh & Aravalli Ridge',
      transferTime: '25 min private transfer from Jaipur International Airport (JAI)',
      neighborhoodNote: 'Leafy central C-Scheme enclave known for rooftop heritage lounges.',
    },
    diningExperiences: [
      {
        id: 'exp-amber-sigri',
        title: 'Chef’s Charcoal Sigri Rooftop Counter',
        timing: 'Daily · 7:00 PM – 11:00 PM',
        priceInr: 3400,
        highlight: 'Live fruitwood ember grills with heirloom millet breads and seasonal vegetarian specialties.',
        venueId: 'demo-rest-amber-terrace',
      },
      {
        id: 'exp-amber-birthday',
        title: 'Starlit Velvet Pavilion Celebration',
        timing: 'Evenings · Groups of 4 – 14',
        priceInr: 2600,
        highlight: 'Reserved skyline sectional seating with custom celebration dessert service.',
        venueId: 'demo-rest-amber-terrace',
      },
    ],
    atmosphereTags: ['rooftop', 'heritage', 'family'],
    seatingEnvironments: ['outdoor', 'indoor'],
    occasions: ['Birthday Dinner', 'Group Celebration', 'Family Milestone', 'Rooftop Evening'],
    featuredRestaurantIds: ['demo-rest-amber-terrace', 'demo-rest-zafraan-darbar'],
    primaryVirtualRestaurantId: 'demo-rest-amber-terrace',
    address: '21 Prithviraj Terrace Road, C-Scheme, Jaipur 302001',
    conciergePhone: '+91 141 409 7700',
    highlights: [
      { label: 'Dining Venues', value: '2 Rooftop Decks' },
      { label: 'Virtual Dining', value: 'Individual Seat Pick' },
      { label: 'Horizon View', value: 'Illuminated Forts' },
      { label: 'Guest Rating', value: '4.8 / 5.0' },
    ],
    reviews: [
      {
        id: 'hr-5',
        guestName: 'Devika Singhania',
        date: 'November 2026',
        rating: 4.9,
        comment:
          'Incredible golden-hour ambience and effortless reservation flow from the virtual room preview straight to our table.',
      },
    ],
  },
  {
    id: 'hotel-koraku-kyoto',
    name: 'Kōraku River Sanctuary (Demo)',
    propertyCategory: 'Cedar River Ryokan Resort',
    startingPriceNative: { amount: 145000, currency: 'JPY', unitLabel: 'per night (demo)' },
    priceBand: 'ultra',
    country: 'Japan',
    countryCode: 'JP',
    currencyCode: 'JPY',
    timeZone: 'Asia/Tokyo',
    hospitalityGroupId: 'group-koraku-sanctuary',
    entityKind: 'resort',
    demoStatus: 'Preview Showcase',
    isDemonstrationProperty: true,
    cuisines: ['Japanese Kaiseki', 'Seasonal Tasting', 'Artisanal Tea'],
    experienceTypes: ['Chef’s Table', 'Intimate Evening', 'Private Dining'],
    collectionIds: ['col-architectural-sanctuaries'],
    addressComponents: {
      street: '18 Sagatenryuji Susukinobabacho, Ukyo-ku',
      city: 'Kyoto',
      region: 'Kyoto Prefecture',
      postalCode: '616-8385',
      country: 'Japan',
      countryCode: 'JP',
    },
    city: 'Kyoto',
    region: 'Arashiyama Cedar Valley',
    tagline: 'Lantern-lit cedar pavilions cantilevered over a tranquil Kyoto river gorge with seasonal kaiseki dining.',
    architecturalStyle: 'Hinoki Timber Joinery & River Stone',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 216,
    heroImage: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.ocean_glass_dining.src,
    gallery: [
      {
        title: 'Twilight Cedar River Pavilion',
        category: 'Architecture',
        src: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.src,
        alt: LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion.alt,
      },
      {
        title: 'Seasonal Hinoki Kaiseki Counter',
        category: 'Culinary',
        src: CULINARY_MEDIA.japanese_omakase.src,
        alt: CULINARY_MEDIA.japanese_omakase.alt,
      },
      {
        title: 'Private Lantern Tasting Salon',
        category: 'Private Suite',
        src: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
        alt: LUXURY_HOTEL_MEDIA.royal_private_suite.alt,
      },
    ],
    description:
      'A demonstration Japanese architectural sanctuary nestled along Kyoto’s misty Arashiyama river valley. Kōraku River Sanctuary pairs hinoki timber craftsmanship with seasonal kaiseki counter dining, private river-deck tea salons, and multilingual concierge hosting.',
    amenities: [
      'Riverside Lantern Kaiseki Deck',
      'Private Hinoki Tea Pavilion',
      'Bilingual Dietary Concierge',
      'Step-Free Cedar Walkways',
      'Zero-Proof Uji Tea Pairings',
      'Private Boat & Chauffeur Arrival',
    ],
    guestFacilities: [
      'Private Onsen Mineral Bath Suites & River Verandas',
      '8-Seat Seasonal Kaiseki Chef Counter',
      'Uji Matcha & Artisanal Ceramic Salon',
      'Dedicated Chauffeur Transfers from Kyoto Station',
    ],
    locationSummary: {
      landmark: 'Along the tranquil upper Katsura River bend in Arashiyama',
      transferTime: '30 min private transfer from Kyoto Shinkansen Station',
      neighborhoodNote: 'Protected cedar valley celebrated for quiet evening water reflections.',
    },
    diningExperiences: [
      {
        id: 'exp-koraku-kaiseki',
        title: 'Twilight Cedar Kaiseki Counter (Demo)',
        timing: 'Daily · 6:00 PM & 8:30 PM Seatings',
        priceInr: 28000,
        highlight: 'Nine-course seasonal Kyoto kaiseki served on hand-thrown Raku ceramics overlooking the river.',
        venueId: 'demo-rest-malabar-spice',
      },
      {
        id: 'exp-koraku-tea',
        title: 'Lantern River Tea & Wagashi Salon (Demo)',
        timing: 'Daily · 3:30 PM – 5:30 PM',
        priceInr: 9500,
        highlight: 'Single-estate Uji gyokuro pairing accompanied by handcrafted seasonal confections.',
        venueId: 'demo-rest-malabar-spice',
      },
    ],
    atmosphereTags: ['heritage', 'intimate'],
    seatingEnvironments: ['indoor', 'outdoor'],
    occasions: ['Romantic Anniversary', 'Chef’s Table', 'Intimate Evening'],
    featuredRestaurantIds: ['demo-rest-malabar-spice'],
    primaryVirtualRestaurantId: 'demo-rest-malabar-spice',
    address: '〒616-8385 Kyoto Prefecture, Kyoto, 18 Sagatenryuji Susukinobabacho, Japan',
    conciergePhone: '+81 75 555 0192',
    highlights: [
      { label: 'Destination', value: 'Kyoto, Japan' },
      { label: 'Demo Status', value: 'Preview Showcase' },
      { label: 'Time Zone', value: 'JST (UTC+9)' },
      { label: 'Guest Rating', value: '4.9 / 5.0' },
    ],
    reviews: [
      {
        id: 'hr-jp-1',
        guestName: 'Haruka Takahashi (Demo Review)',
        date: 'December 2026',
        rating: 5.0,
        comment:
          'Serene riverside lanterns and attentive seasonal kaiseki hospitality — a seamless international preview inside RESTORA.',
      },
    ],
  },
  {
    id: 'hotel-villa-bellagio-como',
    name: 'Villa Bellagio Lago (Demo)',
    propertyCategory: 'Neoclassical Lakefront Villa Resort',
    startingPriceNative: { amount: 980, currency: 'EUR', unitLabel: 'per night (demo)' },
    priceBand: 'ultra',
    country: 'Italy',
    countryCode: 'IT',
    currencyCode: 'EUR',
    timeZone: 'Europe/Rome',
    hospitalityGroupId: 'group-solstice-resorts',
    entityKind: 'resort',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Northern Italian', 'Mediterranean Seafood', 'Alpine Cellar'],
    experienceTypes: ['Waterfront Sunset', 'Romantic Anniversary', 'Fine Dining'],
    collectionIds: ['col-waterfront-retreats'],
    addressComponents: {
      street: 'Via Regina 40, Promenade del Lago',
      city: 'Lake Como',
      region: 'Lombardy',
      postalCode: '22021',
      country: 'Italy',
      countryCode: 'IT',
    },
    city: 'Lake Como',
    region: 'Bellagio Alpine Shore',
    tagline: 'Neoclassical limestone colonnades, cypress gardens, and golden-hour lakefront fine dining.',
    architecturalStyle: '18th-Century Lombard Limestone & Glass Terrace',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 304,
    heroImage: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.ocean_glass_dining.src,
    gallery: [
      {
        title: 'Golden-Hour Lakefront Dining Terrace',
        category: 'Architecture',
        src: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.src,
        alt: LUXURY_HOTEL_MEDIA.lake_como_villa_terrace.alt,
      },
      {
        title: 'Orangerie Botanical Olive Courtyard',
        category: 'Garden Dining',
        src: LUXURY_HOTEL_MEDIA.botanical_garden_dining.src,
        alt: LUXURY_HOTEL_MEDIA.botanical_garden_dining.alt,
      },
      {
        title: 'Handmade Black Truffle Tagliolini',
        category: 'Culinary',
        src: CULINARY_MEDIA.italian_trattoria.src,
        alt: CULINARY_MEDIA.italian_trattoria.alt,
      },
    ],
    description:
      'A demonstration Italian lakefront villa perched among cypress terraces on Lake Como. Guests enjoy private wooden Riva boat arrivals, white-linen sunset terraces facing the Alps, and curated Lombard tasting menus.',
    amenities: [
      'Infinity Lakefront Dining Terrace',
      'Private Wooden Launch Jetty',
      'Historic Alpine Wine Cellar',
      'Cypress Botanical Gardens',
      'Step-Free Villa Elevators',
      'Dedicated Multilingual Concierge',
    ],
    guestFacilities: [
      'Private Lakefront Pier & Riva Boat Transfers',
      'Limestone Terrace Fine Dining & Aperitivo Salon',
      'Botanical Thermal Spa & Conservatory Pool',
      'Private Villa Celebration Courtyards',
    ],
    locationSummary: {
      landmark: 'Bellagio headland promenade facing the Grigne alpine range',
      transferTime: '65 min private chauffeur from Milan Malpensa Airport (MXP)',
      neighborhoodNote: 'Sunlit lakefront gardens lined with historic villas and water promenades.',
    },
    diningExperiences: [
      {
        id: 'exp-como-sunset',
        title: 'Alpine Sunset Lakefront Degustation (Demo)',
        timing: 'Daily · 7:00 PM – 10:30 PM',
        priceInr: 220,
        highlight: 'Five-course Lombard lake-fish and handmade pasta menu served above the water.',
        venueId: 'demo-rest-marine-grand',
      },
    ],
    atmosphereTags: ['coastal', 'heritage', 'intimate'],
    seatingEnvironments: ['outdoor', 'indoor'],
    occasions: ['Romantic Anniversary', 'Coastal Sunset', 'Family Milestone'],
    featuredRestaurantIds: ['demo-rest-marine-grand'],
    primaryVirtualRestaurantId: 'demo-rest-marine-grand',
    address: 'Via Regina 40, 22021 Bellagio (Lombardy), Italy',
    conciergePhone: '+39 031 555 0148',
    highlights: [
      { label: 'Destination', value: 'Lake Como, Italy' },
      { label: 'Demo Status', value: 'Demo Approved' },
      { label: 'Time Zone', value: 'CET (UTC+1)' },
      { label: 'Guest Rating', value: '4.9 / 5.0' },
    ],
    reviews: [
      {
        id: 'hr-it-1',
        guestName: 'Elena Rossi (Demo Review)',
        date: 'November 2026',
        rating: 4.9,
        comment:
          'Golden light on the limestone terrace and effortless reservation details across time zones.',
      },
    ],
  },
  {
    id: 'hotel-al-qamar-dubai',
    name: 'Al Qamar Dune Pavilion (Demo)',
    propertyCategory: 'Architectural Desert Sanctuary',
    startingPriceNative: { amount: 3400, currency: 'AED', unitLabel: 'per night (demo)' },
    priceBand: 'ultra',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    currencyCode: 'AED',
    timeZone: 'Asia/Dubai',
    hospitalityGroupId: 'group-solstice-resorts',
    entityKind: 'hotel',
    demoStatus: 'Demo Approved',
    isDemonstrationProperty: true,
    cuisines: ['Contemporary Levantine', 'Open-Fire Grill', 'Artisanal Spice'],
    experienceTypes: ['Desert Sunset', 'Private Dining', 'Rooftop Lounge'],
    collectionIds: ['col-architectural-sanctuaries'],
    addressComponents: {
      street: 'Al Marmoom Conservation Reserve, Pavilion Way',
      city: 'Dubai',
      region: 'Dubai Emirate',
      postalCode: '00000',
      country: 'United Arab Emirates',
      countryCode: 'AE',
    },
    city: 'Dubai',
    region: 'Al Marmoom Conservation Dunes',
    tagline: 'Sculpted travertine pavilions, cantilevered reflection pools, and fire-lit desert gastronomy.',
    architecturalStyle: 'Minimalist Desert Travertine & Brushed Bronze',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 278,
    heroImage: LUXURY_HOTEL_MEDIA.dubai_desert_pavilion.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    gallery: [
      {
        title: 'Cantilevered Dune Reflection Pool',
        category: 'Architecture',
        src: LUXURY_HOTEL_MEDIA.dubai_desert_pavilion.src,
        alt: LUXURY_HOTEL_MEDIA.dubai_desert_pavilion.alt,
      },
      {
        title: 'Horizon Limestone Infinity Terrace',
        category: 'Infinity Pool',
        src: LUXURY_HOTEL_MEDIA.infinity_pool_terrace.src,
        alt: LUXURY_HOTEL_MEDIA.infinity_pool_terrace.alt,
      },
      {
        title: 'Panoramic Horizon Residence',
        category: 'Luxury Suite',
        src: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.src,
        alt: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.alt,
      },
    ],
    description:
      'A demonstration luxury desert sanctuary set amid protected golden dunes outside Dubai. Al Qamar Dune Pavilion blends quiet travertine monoliths with cantilevered reflection pools, contemporary Levantine wood-fire dining, and private stargazing majlis terraces.',
    amenities: [
      'Cantilevered Sunset Reflection Pool',
      'Open-Fire Levantine Dining Terrace',
      'Private Desert Stargazing Majlis',
      'Zero-Proof Botanical Sommelier',
      'Chauffeur 4x4 Reserve Arrival',
      'Step-Free Pavilion Access',
    ],
    guestFacilities: [
      'Private Dune Pool Suites & Shade Pergolas',
      'Desert Astronomy Deck & Hospitality Host',
      'Hammam & Sandstone Thermal Sanctuary',
      '45-Minute Private Chauffeur from DXB',
    ],
    locationSummary: {
      landmark: 'Protected red-gold dunes of the Al Marmoom Reserve',
      transferTime: '45 min chauffeur drive from Dubai International Airport (DXB)',
      neighborhoodNote: 'Uninterrupted desert horizon with dramatic sunset reflections.',
    },
    diningExperiences: [
      {
        id: 'exp-dubai-dune',
        title: 'Dune Horizon Wood-Fire Tasting (Demo)',
        timing: 'Daily · 6:30 PM – 10:30 PM',
        priceInr: 680,
        highlight: 'Contemporary Levantine ember-roasted specialties served beside the cantilevered pool.',
        venueId: 'demo-rest-zafraan-darbar',
      },
    ],
    atmosphereTags: ['rooftop', 'intimate'],
    seatingEnvironments: ['outdoor', 'indoor'],
    occasions: ['Romantic Anniversary', 'Group Celebration', 'Executive Hosting'],
    featuredRestaurantIds: ['demo-rest-zafraan-darbar'],
    primaryVirtualRestaurantId: 'demo-rest-zafraan-darbar',
    address: 'Al Marmoom Conservation Reserve, Pavilion Way, Dubai, United Arab Emirates',
    conciergePhone: '+971 4 555 0174',
    highlights: [
      { label: 'Destination', value: 'Dubai, UAE' },
      { label: 'Demo Status', value: 'Demo Approved' },
      { label: 'Time Zone', value: 'GST (UTC+4)' },
      { label: 'Guest Rating', value: '4.9 / 5.0' },
    ],
    reviews: [
      {
        id: 'hr-ae-1',
        guestName: 'Tariq Al Mansoor (Demo Review)',
        date: 'December 2026',
        rating: 5.0,
        comment:
          'Remarkable desert stillness and warm architectural lighting across the sunset dining terrace.',
      },
    ],
  },
  {
    id: 'hotel-orangerie-lumiere-paris',
    name: 'L’Orangerie Lumière Conservatory (Demo)',
    propertyCategory: 'Glass Conservatory & Event Venue',
    startingPriceNative: undefined,
    priceBand: undefined,
    country: 'France',
    countryCode: 'FR',
    currencyCode: 'EUR',
    timeZone: 'Europe/Paris',
    hospitalityGroupId: 'group-maison-lumiere',
    entityKind: 'event_venue',
    demoStatus: 'Preview Showcase',
    isDemonstrationProperty: true,
    cuisines: ['Contemporary French', 'Bespoke Banquet', 'Pastry Atelier'],
    experienceTypes: ['Gala & Events', 'Private Dining', 'Milestone Celebration'],
    collectionIds: ['col-private-gala-salons'],
    addressComponents: {
      street: '24 Rue du Faubourg-Saint-Honoré, Cour Jardin',
      city: 'Paris',
      region: 'Île-de-France',
      postalCode: '75008',
      country: 'France',
      countryCode: 'FR',
    },
    city: 'Paris',
    region: '8th Arrondissement · Faubourg Gardens',
    tagline: 'Restored iron-and-glass domed conservatory for candlelit private banquets and architectural galas.',
    architecturalStyle: 'Belle Époque Cast-Iron Dome & Limestone Arches',
    starRating: 5,
    guestScore: 4.9,
    reviewCount: 142,
    heroImage: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.src,
    lobbyImage: LUXURY_HOTEL_MEDIA.grand_marble_lobby.src,
    diningHighlightImage: LUXURY_HOTEL_MEDIA.royal_private_suite.src,
    gallery: [
      {
        title: 'Domed Glass Gala Conservatory',
        category: 'Architecture',
        src: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.src,
        alt: LUXURY_HOTEL_MEDIA.paris_glass_conservatory.alt,
      },
      {
        title: 'Patisserie & Botanical Mixology Salon',
        category: 'Culinary',
        src: CULINARY_MEDIA.artisan_dessert_cocktail.src,
        alt: CULINARY_MEDIA.artisan_dessert_cocktail.alt,
      },
      {
        title: 'Sculpted Velvet Dining Salons',
        category: 'Bespoke Seating',
        src: LUXURY_HOTEL_MEDIA.velvet_booths_seating.src,
        alt: LUXURY_HOTEL_MEDIA.velvet_booths_seating.alt,
      },
    ],
    description:
      'A demonstration Parisian event conservatory and private dining estate set within a walled courtyard in the 8th Arrondissement. Designed for bespoke milestone banquets, executive dinners, and seasonal tasting buyouts with custom floral and lighting curation.',
    amenities: [
      'Soaring Cast-Iron & Glass Dome',
      'Private Walled Garden Courtyard',
      'Bespoke Tasting Menu Atelier',
      'Dedicated Event Producer & Florist',
      'Step-Free Limestone Atrium',
      'Acoustic Chamber Ensemble Staging',
    ],
    guestFacilities: [
      'Full Conservatory Private Buyouts (24 – 90 Seated)',
      'Adjacent Private Salon for Pre-Dinner Champagne & Zero-Proof Cocktails',
      'Dedicated Coat Check, Valet & Private Courtyard Entry',
      'Bespoke Printed Menus & Multilingual Service Brigade',
    ],
    locationSummary: {
      landmark: 'Steps from Rue du Faubourg-Saint-Honoré private courtyard gardens',
      transferTime: '35 min chauffeur from Paris Charles de Gaulle Airport (CDG)',
      neighborhoodNote: 'Historic diplomatic and couture quarter in central Paris.',
    },
    diningExperiences: [
      {
        id: 'exp-paris-gala',
        title: 'Candlelit Glass Dome Private Banquet (Demo)',
        timing: 'By Private Inquiry · Lunch or Evening Gala',
        priceInr: 0,
        highlight: 'Custom multi-course French seasonal banquet with live chamber acoustics beneath the glass dome.',
        venueId: 'demo-rest-surya-mahal',
      },
    ],
    atmosphereTags: ['heritage', 'intimate'],
    seatingEnvironments: ['indoor'],
    occasions: ['Group Celebration', 'Business Meeting', 'Family Milestone'],
    featuredRestaurantIds: ['demo-rest-surya-mahal'],
    primaryVirtualRestaurantId: 'demo-rest-surya-mahal',
    address: '24 Rue du Faubourg-Saint-Honoré, 75008 Paris (Île-de-France), France',
    conciergePhone: '+33 1 42 68 55 09',
    highlights: [
      { label: 'Destination', value: 'Paris, France' },
      { label: 'Event Capacity', value: '24 – 90 Guests' },
      { label: 'Pricing', value: 'On Inquiry' },
      { label: 'Time Zone', value: 'CET (UTC+1)' },
    ],
    reviews: [
      {
        id: 'hr-fr-1',
        guestName: 'Camille Laurent (Demo Review)',
        date: 'December 2026',
        rating: 5.0,
        comment:
          'Breathtaking evening glow beneath the glass dome — ideal for hosting international guests.',
      },
    ],
  },
];

export function getLuxuryHotelById(id?: string): LuxuryHotelRecord {
  return LUXURY_HOTELS.find((h) => h.id === id) ?? LUXURY_HOTELS[0];
}

