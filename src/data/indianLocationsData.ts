/**
 * ============================================================================
 * RESTORA INDIAN LOCATION DISCOVERY & DEMO COORDINATES
 * (src/data/indianLocationsData.ts)
 * ============================================================================
 * Supports discovery across 14 Indian cities with State, Locality, PIN code,
 * landmarks, and clearly identified demonstration coordinates for Google Maps
 * preview and directions links.
 * ============================================================================
 */

import { hasValidCoordinates } from '../lib/googleMapsLoader';

export interface IndianLocationEntry {
  id: string;
  city: string;
  state: string;
  localities: string[];
  pinCodes: string[];
  landmark: string;
  demoLat: number;
  demoLng: number;
  featuredVenueName: string;
  featuredVenueId?: string;
  featuredHotelId?: string;
  isDemoCoordinates: true;
}

export const INDIAN_DISCOVERY_LOCATIONS: IndianLocationEntry[] = [
  {
    id: 'loc-chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    localities: ['Mylapore', 'Adyar', 'Nungambakkam', 'T. Nagar', 'Besant Nagar'],
    pinCodes: ['600004', '600020', '600034'],
    landmark: 'Near Kapaleeshwarar Temple & Marina Promenade',
    demoLat: 13.0338,
    demoLng: 80.2677,
    featuredVenueName: 'Dakshin Mandapam Thali Hall',
    featuredVenueId: 'demo-rest-dakshin-mandapam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-coimbatore',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    localities: ['Race Course Road', 'RS Puram', 'Peelamedu', 'Saibaba Colony'],
    pinCodes: ['641018', '641002', '641004'],
    landmark: 'Race Course Heritage Boulevard',
    demoLat: 11.0018,
    demoLng: 76.9628,
    featuredVenueName: 'Kongu Heritage Courtyard (Partner Network)',
    featuredVenueId: 'demo-rest-dakshin-mandapam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-madurai',
    city: 'Madurai',
    state: 'Tamil Nadu',
    localities: ['KK Nagar', 'Anna Nagar', 'Simmakkal', 'Alagar Kovil Road'],
    pinCodes: ['625020', '625001', '625002'],
    landmark: 'Vaigai Riverfront & Heritage Quarter',
    demoLat: 9.9252,
    demoLng: 78.1198,
    featuredVenueName: 'Pandyan Spice Pavilion (Partner Network)',
    featuredVenueId: 'demo-rest-dakshin-mandapam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-trichy',
    city: 'Tiruchirappalli',
    state: 'Tamil Nadu',
    localities: ['Thillai Nagar', 'Cantonment', 'Srirangam', 'Woraiyur'],
    pinCodes: ['620018', '620001', '620006'],
    landmark: 'Cauvery Heritage Quarter & Cantonment Avenue',
    demoLat: 10.7905,
    demoLng: 78.7047,
    featuredVenueName: 'Cauvery Verandah Dining Room (Partner Network)',
    featuredVenueId: 'demo-rest-dakshin-mandapam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-tirunelveli',
    city: 'Tirunelveli',
    state: 'Tamil Nadu',
    localities: ['Palayamkottai', 'Vannarpettai', 'Tirunelveli Town', 'Maharaja Nagar'],
    pinCodes: ['627002', '627003', '627006'],
    landmark: 'Thamirabarani Riverside Promenade',
    demoLat: 8.7139,
    demoLng: 77.7567,
    featuredVenueName: 'Nellai Brass Hall & Halwa Salon (Partner Network)',
    featuredVenueId: 'demo-rest-dakshin-mandapam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-thoothukudi',
    city: 'Thoothukudi',
    state: 'Tamil Nadu',
    localities: ['Bryant Nagar', 'Beach Road', 'Millerpuram', 'Palayamkottai Road'],
    pinCodes: ['628008', '628001', '628003'],
    landmark: 'Pearl Harbour Coastal Drive',
    demoLat: 8.7642,
    demoLng: 78.1348,
    featuredVenueName: 'Pearl Coast Seafood Deck (Partner Network)',
    featuredVenueId: 'demo-rest-vagator-palms',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    localities: ['Indiranagar', 'Lavelle Road', 'Koramangala', 'Sadashivanagar'],
    pinCodes: ['560001', '560038', '560034'],
    landmark: 'Cubbon Park & Lavelle Canopy',
    demoLat: 12.9716,
    demoLng: 77.5946,
    featuredVenueName: 'The Garden Conservatory Bengaluru',
    featuredVenueId: 'demo-rest-marine-grand',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-kochi',
    city: 'Kochi',
    state: 'Kerala',
    localities: ['Fort Kochi', 'Mattancherry', 'Marine Drive', 'Willingdon Island'],
    pinCodes: ['682001', '682002', '682031'],
    landmark: 'Chinese Fishing Nets & Princess Street',
    demoLat: 9.9658,
    demoLng: 76.2421,
    featuredVenueName: 'Malabar Spice Wharf',
    featuredVenueId: 'demo-rest-malabar-spice',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    localities: ['Banjara Hills', 'Jubilee Hills', 'HITEC City', 'Begumpet'],
    pinCodes: ['500034', '500033', '500081'],
    landmark: 'Banjara Hills Road No. 12 & KBR Park',
    demoLat: 17.4156,
    demoLng: 78.4347,
    featuredVenueName: 'Deccan Nizam Courtyard',
    featuredVenueId: 'demo-rest-deccan-nizam',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    localities: ['Colaba', 'Marine Drive', 'Bandra West', 'Worli Sea Face'],
    pinCodes: ['400001', '400020', '400050'],
    landmark: 'Apollo Bunder & Gateway Promenade',
    demoLat: 18.922,
    demoLng: 72.8347,
    featuredVenueName: 'Marine Grand Conservatory',
    featuredVenueId: 'demo-rest-marine-grand',
    featuredHotelId: 'hotel-marine-drive',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-goa',
    city: 'Goa',
    state: 'Goa',
    localities: ['Vagator', 'Assagao', 'Anjuna', 'Fontainhas Panaji'],
    pinCodes: ['403509', '403507', '403001'],
    landmark: 'Ozran Cliffside & Chapora Fort View',
    demoLat: 15.5989,
    demoLng: 73.7438,
    featuredVenueName: 'Vagator Palms Coastal Deck',
    featuredVenueId: 'demo-rest-vagator-palms',
    featuredHotelId: 'hotel-goa-lagoon',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-delhi',
    city: 'New Delhi',
    state: 'Delhi NCR',
    localities: ['Khan Market', 'Chanakyapuri', 'Mehrauli', 'Lodhi Colony'],
    pinCodes: ['110003', '110021', '110030'],
    landmark: 'Khan Market Middle Lane & Lodhi Gardens',
    demoLat: 28.6001,
    demoLng: 77.227,
    featuredVenueName: 'Zafraan Darbar',
    featuredVenueId: 'demo-rest-zafraan-darbar',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    localities: ['C-Scheme', 'Civil Lines', 'Amer Road', 'Bani Park'],
    pinCodes: ['302001', '302006', '302002'],
    landmark: 'Prithviraj Marg & Central Park',
    demoLat: 26.9069,
    demoLng: 75.8056,
    featuredVenueName: 'Amber Terrace & Haveli Grill',
    featuredVenueId: 'demo-rest-amber-terrace',
    isDemoCoordinates: true,
  },
  {
    id: 'loc-kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    localities: ['Park Street', 'Ballygunge', 'Alipore', 'Salt Lake'],
    pinCodes: ['700016', '700019', '700027'],
    landmark: 'Park Street Heritage Arcade & Victoria Memorial',
    demoLat: 22.5535,
    demoLng: 88.3523,
    featuredVenueName: 'Bengal Presidency Dining Room (Partner Network)',
    featuredVenueId: 'demo-rest-zafraan-darbar',
    isDemoCoordinates: true,
  },
];

export interface VenueGeoProfile {
  venueId: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  locality: string;
  pinCode: string;
  landmarks: string[];
  latitude?: number | null;
  longitude?: number | null;
  hasVerifiedCoordinates?: boolean;
  demoLat: number;
  demoLng: number;
  isDemoCoordinates: boolean;
}

export const VENUE_GEO_MAP: Record<string, VenueGeoProfile> = {
  'demo-rest-surya-mahal': {
    venueId: 'demo-rest-surya-mahal',
    venueName: 'Surya Mahal Lake Courtyard',
    address: '14 Lal Ghat Heritage Lane, Udaipur, Rajasthan 313001',
    city: 'Udaipur',
    state: 'Rajasthan',
    locality: 'Lake Pichola Promenade',
    pinCode: '313001',
    landmarks: ['Lake Pichola Ghat (180m)', 'City Palace Gate (450m)', 'Jagdish Chowk'],
    demoLat: 24.5764,
    demoLng: 73.6815,
    isDemoCoordinates: true,
  },
  'demo-rest-amber-terrace': {
    venueId: 'demo-rest-amber-terrace',
    venueName: 'Amber Terrace & Haveli Grill',
    address: '88 Prithviraj Marg, C-Scheme, Jaipur, Rajasthan 302001',
    city: 'Jaipur',
    state: 'Rajasthan',
    locality: 'C-Scheme Rooftop',
    pinCode: '302001',
    landmarks: ['Central Park Gate 2', 'Statue Circle', 'Rambagh Crossing'],
    demoLat: 26.9069,
    demoLng: 75.8056,
    isDemoCoordinates: true,
  },
  'demo-rest-vagator-palms': {
    venueId: 'demo-rest-vagator-palms',
    venueName: 'Vagator Palms Coastal Deck',
    address: 'Plot 21 Ozran Beach Road, Vagator, North Goa 403509',
    city: 'Goa',
    state: 'Goa',
    locality: 'Vagator Cliffside',
    pinCode: '403509',
    landmarks: ['Ozran Beach Cliffs', 'Chapora Fort Sunset Point'],
    demoLat: 15.5989,
    demoLng: 73.7438,
    isDemoCoordinates: true,
  },
  'demo-rest-dakshin-mandapam': {
    venueId: 'demo-rest-dakshin-mandapam',
    venueName: 'Dakshin Mandapam Thali Hall',
    address: '42 Luz Church Road, Mylapore, Chennai, Tamil Nadu 600004',
    city: 'Chennai',
    state: 'Tamil Nadu',
    locality: 'Mylapore Heritage Quarter',
    pinCode: '600004',
    landmarks: ['Kapaleeshwarar Tank', 'Luz Corner', 'Santhome Promenade'],
    demoLat: 13.0338,
    demoLng: 80.2677,
    isDemoCoordinates: true,
  },
  'demo-rest-zafraan-darbar': {
    venueId: 'demo-rest-zafraan-darbar',
    venueName: 'Zafraan Darbar',
    address: '19 Middle Lane, Khan Market, New Delhi 110003',
    city: 'New Delhi',
    state: 'Delhi NCR',
    locality: 'Khan Market Enclave',
    pinCode: '110003',
    landmarks: ['Khan Market Metro', 'Lodhi Gardens Gate 1', 'India Gate Circle'],
    demoLat: 28.6001,
    demoLng: 77.227,
    isDemoCoordinates: true,
  },
  'demo-rest-marine-grand': {
    venueId: 'demo-rest-marine-grand',
    venueName: 'Marine Grand Conservatory',
    address: '7 Apollo Bunder Promenade, Colaba, Mumbai, Maharashtra 400001',
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: 'Colaba Seafront',
    pinCode: '400001',
    landmarks: ['Apollo Bunder Waterfront', 'Colaba Causeway'],
    demoLat: 18.922,
    demoLng: 72.8347,
    isDemoCoordinates: true,
  },
  'demo-rest-malabar-spice': {
    venueId: 'demo-rest-malabar-spice',
    venueName: 'Malabar Spice Wharf',
    address: '1/310 Princess Street, Fort Kochi, Kerala 682001',
    city: 'Kochi',
    state: 'Kerala',
    locality: 'Fort Kochi',
    pinCode: '682001',
    landmarks: ['Princess Street Heritage Walk', 'Fort Kochi Ferry Jetty'],
    demoLat: 9.9658,
    demoLng: 76.2421,
    isDemoCoordinates: true,
  },
  'demo-rest-deccan-nizam': {
    venueId: 'demo-rest-deccan-nizam',
    venueName: 'Deccan Nizam Courtyard',
    address: 'Road No. 12, Banjara Hills, Hyderabad, Telangana 500034',
    city: 'Hyderabad',
    state: 'Telangana',
    locality: 'Banjara Hills',
    pinCode: '500034',
    landmarks: ['Banjara Hills Road 12', 'KBR National Park'],
    demoLat: 17.4156,
    demoLng: 78.4347,
    isDemoCoordinates: true,
  },
};

export function resolveVenueGeoProfile(params: {
  id: string;
  name: string;
  city: string;
  state?: string | null;
  pin_code?: string | null;
  pinCode?: string | null;
  neighborhood?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): VenueGeoProfile {
  const hasReal = hasValidCoordinates(params.latitude, params.longitude);
  const cityMatch =
    INDIAN_DISCOVERY_LOCATIONS.find(
      (loc) =>
        loc.city.toLowerCase() === params.city.toLowerCase() ||
        params.city.toLowerCase().includes(loc.city.toLowerCase())
    ) ?? INDIAN_DISCOVERY_LOCATIONS[0];

  if (hasReal) {
    return {
      venueId: params.id,
      venueName: params.name,
      address:
        params.address ||
        `${params.neighborhood || cityMatch.localities[0]}, ${params.city || cityMatch.city}`,
      city: params.city || cityMatch.city,
      state: params.state || cityMatch.state,
      locality: params.neighborhood || cityMatch.localities[0],
      pinCode: params.pin_code || params.pinCode || cityMatch.pinCodes[0],
      landmarks: [cityMatch.landmark],
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
      hasVerifiedCoordinates: true,
      demoLat: Number(params.latitude),
      demoLng: Number(params.longitude),
      isDemoCoordinates: false,
    };
  }

  const exact = VENUE_GEO_MAP[params.id];
  if (exact) return exact;

  return {
    venueId: params.id,
    venueName: params.name,
    address:
      params.address ||
      `${params.neighborhood || cityMatch.localities[0]}, ${params.city || cityMatch.city}, ${params.state || cityMatch.state}`,
    city: params.city || cityMatch.city,
    state: params.state || cityMatch.state,
    locality: params.neighborhood || cityMatch.localities[0],
    pinCode: params.pin_code || params.pinCode || cityMatch.pinCodes[0],
    landmarks: [cityMatch.landmark],
    latitude: null,
    longitude: null,
    hasVerifiedCoordinates: false,
    demoLat: cityMatch.demoLat,
    demoLng: cityMatch.demoLng,
    isDemoCoordinates: true,
  };
}

/**
 * Searches Indian location discovery entries by state, city, locality, PIN code,
 * or featured venue name.
 */
export function searchIndianLocations(query: string): IndianLocationEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDIAN_DISCOVERY_LOCATIONS;

  return INDIAN_DISCOVERY_LOCATIONS.filter((entry) => {
    const haystack = [
      entry.city,
      entry.state,
      entry.landmark,
      entry.featuredVenueName,
      ...entry.localities,
      ...entry.pinCodes,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

/**
 * Builds Google's supported Directions URL (`https://www.google.com/maps/dir/?api=1&...`).
 */
export function buildGoogleMapsDirectionsUrl(params: {
  destination: string;
  origin?: string | null;
}): string {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', params.destination.trim());
  if (params.origin && params.origin.trim()) {
    url.searchParams.set('origin', params.origin.trim());
  }
  return url.toString();
}
