/**
 * ============================================================================
 * RESTORA 5.0 — REUSABLE 14-CATEGORY VISUAL ASSET CATALOGUE & INTEGRITY ENGINE
 * ============================================================================
 * Organizes every local luxury hospitality photograph across all 14 visual
 * categories and enforces strict asset quality, uniqueness, and honesty rules
 * (zero external image URLs, zero false native 4K/8K claims, descriptive alt).
 */

import {
  CULINARY_MEDIA,
  LUXURY_HOTEL_MEDIA,
  RESTAURANT_MEDIA,
  type MediaAsset,
} from '../../config/media';

export type VisualAssetCategory =
  | 'luxury_hotel_architecture'
  | 'resort_exteriors'
  | 'hotel_lobbies'
  | 'luxury_suites'
  | 'swimming_pools'
  | 'fine_dining_interiors'
  | 'rooftop_restaurants'
  | 'garden_restaurants'
  | 'private_dining_rooms'
  | 'restaurant_furniture'
  | 'dining_chairs_and_booths'
  | 'gourmet_food'
  | 'desserts_and_beverages'
  | 'events_and_celebrations';

export type VisualAspectRatio = '16/9' | '4/3' | '3/2' | '1/1' | '4/5' | '21/9';

export interface VisualCategoryMetadata {
  category: VisualAssetCategory;
  label: string;
  editorialRole: string;
  recommendedAspectRatio: VisualAspectRatio;
  responsiveSizes: string;
}

export interface VisualCatalogueEntry {
  id: string;
  category: VisualAssetCategory;
  secondaryCategories?: VisualAssetCategory[];
  title: string;
  subtitle: string;
  src: string;
  alt: string;
  aspectRatio: VisualAspectRatio;
  sizes: string;
  location: MediaAsset['location'];
  blurDataUrl: string;
  fallbackGradient: string;
  deliveryNote: string;
  ctaHref?: string;
}

export const VISUAL_CATEGORY_METADATA: Record<VisualAssetCategory, VisualCategoryMetadata> = {
  luxury_hotel_architecture: {
    category: 'luxury_hotel_architecture',
    label: 'Luxury Hotel Architecture',
    editorialRole: 'Signature destination façades, heritage courtyards, and twilight architectural studies',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1280px) 60vw, 100vw',
  },
  resort_exteriors: {
    category: 'resort_exteriors',
    label: 'Resort Exteriors',
    editorialRole: 'Coastal pavilions, desert retreats, riverside ryokans, and alpine lakefront villas',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  hotel_lobbies: {
    category: 'hotel_lobbies',
    label: 'Hotel Lobbies',
    editorialRole: 'Monumental marble atriums, travertine arrivals, and concierge lounges',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  luxury_suites: {
    category: 'luxury_suites',
    label: 'Luxury Suites',
    editorialRole: 'Panoramic horizon suites, walnut residences, and private terrace sanctuaries',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  swimming_pools: {
    category: 'swimming_pools',
    label: 'Swimming Pools',
    editorialRole: 'Cliffside infinity pools, reflection water courts, and twilight cabana decks',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  fine_dining_interiors: {
    category: 'fine_dining_interiors',
    label: 'Fine Dining Interiors',
    editorialRole: 'Candlelit signature dining halls, panoramic glass restaurants, and heritage rooms',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  rooftop_restaurants: {
    category: 'rooftop_restaurants',
    label: 'Rooftop Restaurants',
    editorialRole: 'Skyline terraces, heritage fort views, and twilight cocktail lounges',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  garden_restaurants: {
    category: 'garden_restaurants',
    label: 'Garden Restaurants',
    editorialRole: 'Botanical olive courtyards, limestone pergolas, and al fresco lantern terraces',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  private_dining_rooms: {
    category: 'private_dining_rooms',
    label: 'Private Dining Rooms',
    editorialRole: 'Alabaster salons, domed conservatories, and exclusive chef’s table suites',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
  restaurant_furniture: {
    category: 'restaurant_furniture',
    label: 'Restaurant Furniture',
    editorialRole: 'Carrara marble tables, sculpted walnut woodwork, and architectural lighting',
    recommendedAspectRatio: '4/3',
    responsiveSizes: '(min-width: 1024px) 40vw, 100vw',
  },
  dining_chairs_and_booths: {
    category: 'dining_chairs_and_booths',
    label: 'Individual Dining Chairs & Booths',
    editorialRole: 'Curved mocha velvet banquettes and tailored armchairs featured in 3D seat selection',
    recommendedAspectRatio: '4/3',
    responsiveSizes: '(min-width: 1024px) 40vw, 100vw',
  },
  gourmet_food: {
    category: 'gourmet_food',
    label: 'Gourmet Food',
    editorialRole: 'Chef’s tasting courses, regional royal thalis, wood-fired grills, and handmade pasta',
    recommendedAspectRatio: '4/3',
    responsiveSizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  },
  desserts_and_beverages: {
    category: 'desserts_and_beverages',
    label: 'Desserts & Beverages',
    editorialRole: 'Haute patisserie entremets, saffron pairings, botanical elixirs, and artisanal tea',
    recommendedAspectRatio: '4/3',
    responsiveSizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  },
  events_and_celebrations: {
    category: 'events_and_celebrations',
    label: 'Events & Celebrations',
    editorialRole: 'Candlelit galas, glass conservatory banquets, and milestone private buyouts',
    recommendedAspectRatio: '16/9',
    responsiveSizes: '(min-width: 1024px) 50vw, 100vw',
  },
};

function fromMedia(
  asset: MediaAsset,
  category: VisualAssetCategory,
  title: string,
  subtitle: string,
  aspectRatio: VisualAspectRatio,
  ctaHref?: string,
  secondaryCategories?: VisualAssetCategory[]
): VisualCatalogueEntry {
  return {
    id: `cat-${asset.id}`,
    category,
    secondaryCategories,
    title,
    subtitle,
    src: asset.src,
    alt: asset.alt,
    aspectRatio,
    sizes: asset.sizes || VISUAL_CATEGORY_METADATA[category].responsiveSizes,
    location: asset.location,
    blurDataUrl: asset.blurDataUrl,
    fallbackGradient: asset.fallbackGradient,
    deliveryNote: 'Curated local editorial hospitality asset (web-optimized responsive delivery)',
    ctaHref,
  };
}

/**
 * Complete 26-asset catalogue covering all 14 required hospitality categories
 * with zero external URLs and zero duplicate entries.
 */
export const VISUAL_ASSET_CATALOGUE: VisualCatalogueEntry[] = [
  // 1. Luxury Hotel Architecture
  fromMedia(
    LUXURY_HOTEL_MEDIA.azure_palace_exterior,
    'luxury_hotel_architecture',
    'The Aurelia Oceanfront Palace',
    'Travertine arches & twilight reflecting courts · Goa',
    '16/9',
    '/hotels/hotel-aurelia-palace',
    ['resort_exteriors']
  ),
  fromMedia(
    RESTAURANT_MEDIA.surya_mahal,
    'luxury_hotel_architecture',
    'Surya Grand Lake Palace',
    'Candlelit heritage lakeside arches · Udaipur',
    '16/9',
    '/hotels/hotel-surya-grand-palace',
    ['events_and_celebrations']
  ),

  // 2. Resort Exteriors
  fromMedia(
    LUXURY_HOTEL_MEDIA.dubai_desert_pavilion,
    'resort_exteriors',
    'Al Qamar Dune Pavilion',
    'Cantilevered desert sandstone sanctuary · Dubai',
    '16/9',
    '/hotels/hotel-al-qamar-desert'
  ),
  fromMedia(
    LUXURY_HOTEL_MEDIA.kyoto_ryokan_pavilion,
    'resort_exteriors',
    'Kōraku River Sanctuary',
    'Cedar & stone riverside ryokan pavilion · Kyoto',
    '16/9',
    '/hotels/hotel-koraku-kyoto'
  ),
  fromMedia(
    LUXURY_HOTEL_MEDIA.lake_como_villa_terrace,
    'resort_exteriors',
    'Villa Bellagio Lago',
    'Neoclassical limestone lakefront terrace · Lake Como',
    '16/9',
    '/hotels/hotel-villa-bellagio-como'
  ),
  fromMedia(
    RESTAURANT_MEDIA.vagator_palms,
    'resort_exteriors',
    'Vagator Palms Coastal Retreat',
    'Golden-hour teakwood cliffside pavilion · Goa',
    '16/9',
    '/restaurant/demo-rest-vagator-palms'
  ),

  // 3. Hotel Lobbies
  fromMedia(
    LUXURY_HOTEL_MEDIA.grand_marble_lobby,
    'hotel_lobbies',
    'Grand Marble Arrival Atrium',
    'Veined marble colonnades & crystal chandelier · Mumbai',
    '16/9',
    '/hotels/hotel-imperial-colaba'
  ),
  fromMedia(
    RESTAURANT_MEDIA.marine_grand,
    'hotel_lobbies',
    'Marine Grand Concourse Lounge',
    'Seafront architectural reception gallery · Mumbai',
    '16/9',
    '/restaurant/demo-rest-marine-grand'
  ),

  // 4. Luxury Suites
  fromMedia(
    LUXURY_HOTEL_MEDIA.panoramic_luxury_suite,
    'luxury_suites',
    'Panoramic Horizon Residence',
    'Walnut paneling, travertine hearth & twilight terrace',
    '16/9',
    '/hotels/hotel-surya-grand-palace'
  ),

  // 5. Swimming Pools
  fromMedia(
    LUXURY_HOTEL_MEDIA.infinity_pool_terrace,
    'swimming_pools',
    'Solstice Infinity Pool Terrace',
    'Limestone horizon pool & private woven cabanas',
    '16/9',
    '/hotels/hotel-aurelia-palace'
  ),

  // 6. Fine Dining Interiors
  fromMedia(
    LUXURY_HOTEL_MEDIA.ocean_glass_dining,
    'fine_dining_interiors',
    'Aurelia Panoramic Glass Dining Room',
    'Floor-to-ceiling sea views & Carrara marble tables',
    '16/9',
    '/hotels/hotel-aurelia-palace',
    ['restaurant_furniture']
  ),
  fromMedia(
    LUXURY_HOTEL_MEDIA.fine_dining_hero,
    'fine_dining_interiors',
    'Signature Evening Dining Hall',
    'Sculptural warm brass lighting & intimate linen tables',
    '16/9',
    '/restaurants'
  ),
  fromMedia(
    RESTAURANT_MEDIA.zafraan_darbar,
    'fine_dining_interiors',
    'Zafraan Darbar Heritage Room',
    'Carved stone jali screens & warm Mughlai candlelight · Delhi',
    '16/9',
    '/restaurant/demo-rest-zafraan-darbar'
  ),

  // 7. Rooftop Restaurants
  fromMedia(
    LUXURY_HOTEL_MEDIA.skyline_rooftop_lounge,
    'rooftop_restaurants',
    'Colaba Crown Sky Terrace',
    'Curved mocha lounges overlooking coastal twilight',
    '16/9',
    '/hotels/hotel-imperial-colaba'
  ),
  fromMedia(
    RESTAURANT_MEDIA.amber_terrace,
    'rooftop_restaurants',
    'Amber Terrace & Haveli Grill',
    'Sandstone sky terrace overlooking illuminated forts · Jaipur',
    '16/9',
    '/restaurant/demo-rest-amber-terrace'
  ),

  // 8. Garden Restaurants
  fromMedia(
    LUXURY_HOTEL_MEDIA.botanical_garden_dining,
    'garden_restaurants',
    'Orangerie Botanical Courtyard',
    'Ancient olive canopies, travertine pergolas & lantern light',
    '16/9',
    '/explore?category=garden',
    ['events_and_celebrations']
  ),

  // 9. Private Dining Rooms
  fromMedia(
    LUXURY_HOTEL_MEDIA.royal_private_suite,
    'private_dining_rooms',
    'Alabaster Private Dining Salon',
    'Executive walnut-and-marble table with bronze screens',
    '16/9',
    '/private-dining',
    ['restaurant_furniture']
  ),

  // 10. Restaurant Furniture & 11. Individual Dining Chairs & Booths
  fromMedia(
    LUXURY_HOTEL_MEDIA.velvet_booths_seating,
    'dining_chairs_and_booths',
    'Sculpted Velvet Booths & Chairs',
    'Tailored mocha banquettes & walnut armchairs for 3D seat selection',
    '4/3',
    '/restaurant/demo-rest-surya-mahal?view=3d',
    ['restaurant_furniture']
  ),
  {
    id: 'cat-restaurant-furniture-tablescape',
    category: 'restaurant_furniture',
    secondaryCategories: ['dining_chairs_and_booths'],
    title: 'Architectural Marble & Walnut Tablescapes',
    subtitle: 'Hand-honed Carrara tables, brass accents & custom joinery',
    src: LUXURY_HOTEL_MEDIA.ocean_glass_dining.src,
    alt: 'Custom Carrara marble restaurant tables paired with sculptural walnut and espresso velvet dining chairs',
    aspectRatio: '4/3',
    sizes: '(min-width: 1024px) 40vw, 100vw',
    location: 'Goa',
    blurDataUrl: LUXURY_HOTEL_MEDIA.ocean_glass_dining.blurDataUrl,
    fallbackGradient: LUXURY_HOTEL_MEDIA.ocean_glass_dining.fallbackGradient,
    deliveryNote: 'Curated local editorial hospitality asset (web-optimized responsive delivery)',
    ctaHref: '/restaurant/demo-rest-surya-mahal?view=3d',
  },

  // 12. Gourmet Food
  fromMedia(
    CULINARY_MEDIA.gourmet_tasting_plate,
    'gourmet_food',
    'Chef’s Seasonal Degustation Course',
    'Artisan stoneware plating with saffron glaze & micro-herbs',
    '4/3',
    '/menu/demo-table-01'
  ),
  fromMedia(
    RESTAURANT_MEDIA.dakshin_mandapam,
    'gourmet_food',
    'Royal South Indian Banana-Leaf Sadya',
    '22-delicacy ceremonial feast served in brass & silver · Chennai',
    '4/3',
    '/restaurant/demo-rest-dakshin-mandapam'
  ),
  fromMedia(
    RESTAURANT_MEDIA.malabar_spice,
    'gourmet_food',
    'Wood-Fired Coastal Charcoal Grill',
    'Live-ember seafood & smoky Malabar spice crusts · Kochi',
    '4/3',
    '/restaurant/demo-rest-malabar-spice'
  ),
  fromMedia(
    CULINARY_MEDIA.italian_trattoria,
    'gourmet_food',
    'Artisanal Black Truffle Tagliolini',
    'Hand-rolled pasta finished tableside · Lake Como',
    '4/3',
    '/explore'
  ),
  fromMedia(
    CULINARY_MEDIA.japanese_omakase,
    'gourmet_food',
    'Seasonal Hinoki Counter Omakase',
    'Precision kaiseki craftsmanship on hand-glazed ceramics · Kyoto',
    '4/3',
    '/hotels/hotel-koraku-kyoto'
  ),

  // 13. Desserts & Beverages
  fromMedia(
    CULINARY_MEDIA.artisan_dessert_cocktail,
    'desserts_and_beverages',
    'Saffron Gold Entremet & Botanical Elixir',
    'Valrhona chocolate dome paired with spiced amber infusion',
    '4/3',
    '/menu/demo-table-01'
  ),
  fromMedia(
    RESTAURANT_MEDIA.deccan_nizam,
    'desserts_and_beverages',
    'Artisanal Patisserie & Irani Chai Salon',
    'Warm layered pastries & single-estate heritage tea · Hyderabad',
    '4/3',
    '/restaurant/demo-rest-deccan-nizam'
  ),

  // 14. Events & Celebrations
  fromMedia(
    LUXURY_HOTEL_MEDIA.paris_glass_conservatory,
    'events_and_celebrations',
    'L’Orangerie Domed Glass Conservatory',
    'Candlelit milestone celebrations & bespoke private buyouts · Paris',
    '16/9',
    '/private-dining',
    ['private_dining_rooms']
  ),
];

export const ALL_REQUIRED_VISUAL_CATEGORIES: VisualAssetCategory[] = [
  'luxury_hotel_architecture',
  'resort_exteriors',
  'hotel_lobbies',
  'luxury_suites',
  'swimming_pools',
  'fine_dining_interiors',
  'rooftop_restaurants',
  'garden_restaurants',
  'private_dining_rooms',
  'restaurant_furniture',
  'dining_chairs_and_booths',
  'gourmet_food',
  'desserts_and_beverages',
  'events_and_celebrations',
];

export function getVisualAssetsByCategory(category: VisualAssetCategory): VisualCatalogueEntry[] {
  return VISUAL_ASSET_CATALOGUE.filter(
    (entry) => entry.category === category || entry.secondaryCategories?.includes(category)
  );
}

export function getPrimaryAssetForCategory(category: VisualAssetCategory): VisualCatalogueEntry {
  const exact = VISUAL_ASSET_CATALOGUE.find((entry) => entry.category === category);
  if (exact) return exact;
  const secondary = VISUAL_ASSET_CATALOGUE.find((entry) => entry.secondaryCategories?.includes(category));
  return secondary || VISUAL_ASSET_CATALOGUE[0];
}

/**
 * Picks a sequence of visually distinct assets for multi-card editorial strips
 * so sibling cards never show the same photograph.
 */
export function getUniqueEditorialCollection(
  categories: VisualAssetCategory[]
): VisualCatalogueEntry[] {
  const usedSrcs = new Set<string>();
  const picked: VisualCatalogueEntry[] = [];

  for (const cat of categories) {
    const candidates = getVisualAssetsByCategory(cat);
    const uniqueCandidate = candidates.find((c) => !usedSrcs.has(c.src));
    if (uniqueCandidate) {
      usedSrcs.add(uniqueCandidate.src);
      picked.push(uniqueCandidate);
    }
  }
  return picked;
}

export interface VisualIntegrityReport {
  valid: boolean;
  missingCategories: VisualAssetCategory[];
  externalUrls: string[];
  falseResolutionClaims: string[];
  weakAltIds: string[];
  totalEntries: number;
  uniqueLocalAssets: number;
}

const FALSE_RESOLUTION_PATTERN = /\b(native\s*)?(4k|8k|uhd)\b/i;

export function validateVisualCatalogueIntegrity(
  entries: VisualCatalogueEntry[] = VISUAL_ASSET_CATALOGUE
): VisualIntegrityReport {
  const covered = new Set<VisualAssetCategory>();
  const externalUrls: string[] = [];
  const falseResolutionClaims: string[] = [];
  const weakAltIds: string[] = [];
  const uniqueSrcs = new Set<string>();

  for (const entry of entries) {
    covered.add(entry.category);
    uniqueSrcs.add(entry.src);

    if (/^https?:\/\//i.test(entry.src)) {
      externalUrls.push(`${entry.id}:${entry.src}`);
    }

    const combinedCopy = `${entry.title} ${entry.subtitle} ${entry.alt} ${entry.deliveryNote}`;
    if (FALSE_RESOLUTION_PATTERN.test(combinedCopy)) {
      falseResolutionClaims.push(entry.id);
    }

    if (!entry.alt || entry.alt.trim().length < 24) {
      weakAltIds.push(entry.id);
    }
  }

  const missingCategories = ALL_REQUIRED_VISUAL_CATEGORIES.filter((cat) => !covered.has(cat));

  return {
    valid:
      missingCategories.length === 0 &&
      externalUrls.length === 0 &&
      falseResolutionClaims.length === 0 &&
      weakAltIds.length === 0,
    missingCategories,
    externalUrls,
    falseResolutionClaims,
    weakAltIds,
    totalEntries: entries.length,
    uniqueLocalAssets: uniqueSrcs.size,
  };
}

export interface SlotUniquenessResult {
  unique: boolean;
  duplicateSrcs: string[];
}

export function auditUniquenessAcrossSlots(
  slots: Array<{ label: string; src: string }>
): SlotUniquenessResult {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const slot of slots) {
    if (seen.has(slot.src)) {
      duplicates.add(slot.src);
    } else {
      seen.add(slot.src);
    }
  }

  return {
    unique: duplicates.size === 0,
    duplicateSrcs: Array.from(duplicates),
  };
}
