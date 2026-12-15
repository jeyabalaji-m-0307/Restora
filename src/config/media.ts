/**
 * ============================================================================
 * RESTORA CENTRALIZED MEDIA CONFIGURATION (src/config/media.ts)
 * ============================================================================
 * Single source of truth for RESTORA's luxury hospitality architecture,
 * dining rooms, bespoke seating, culinary photography, and ambient scenes.
 *
 * ASSET DELIVERY STANDARDS:
 * 1. All photography is served locally from `/src/assets/images/` using
 *    web-optimized high-resolution editorial renders (no external URLs).
 * 2. Every asset defines responsive `sizes`, descriptive `alt` text,
 *    an inline SVG `blurDataUrl`, and a styled `fallbackGradient`.
 * 3. Optional ambient video hooks (`videoSources`) pause automatically when
 *    off-screen or when `prefers-reduced-motion` is active.
 * ============================================================================
 */

export interface MediaAsset {
  id: string;
  /** Local high-resolution editorial image path */
  src: string;
  /** Optional responsive srcset descriptor */
  srcSet?: string;
  sizes?: string;
  alt: string;
  location:
    | 'Udaipur'
    | 'Jaipur'
    | 'Goa'
    | 'Kochi'
    | 'Mumbai'
    | 'Chennai'
    | 'Delhi'
    | 'Hyderabad'
    | 'Kyoto'
    | 'Lake Como'
    | 'Dubai'
    | 'Paris';
  /** Editorial hospitality venue caption shown on overlays */
  caption: string;
  /** Lightweight base64 SVG blur placeholder shown during lazy load */
  blurDataUrl: string;
  /** Graceful CSS gradient fallback if image fails to load */
  fallbackGradient: string;
  /** Optional ambient looping video (replace undefined with MP4/WebM URLs) */
  videoSources?: {
    mp4?: string;
    webm?: string;
  };
}

function makeBlurPlaceholder(c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="16" height="9" fill="url(#g)"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Local curated editorial photography stored in /src/assets/images/
const IMG_UDAIPUR = '/src/assets/images/indian_palace_udaipur_1796885993097.jpg';
const IMG_JAIPUR = '/src/assets/images/indian_rooftop_jaipur_1796885994253.jpg';
const IMG_GOA = '/src/assets/images/indian_goa_beachside_1796885996346.jpg';
const IMG_CHENNAI = '/src/assets/images/indian_south_thali_chennai_1796885997427.jpg';
const IMG_DELHI = '/src/assets/images/indian_mughlai_delhi_1796885998105.jpg';
const IMG_MUMBAI = '/src/assets/images/indian_lobby_mumbai_1796885997642.jpg';
const IMG_WOODFIRE = '/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg';
const IMG_BAKERY = '/src/assets/images/cuisine_artisan_bakery_1796883396315.jpg';
const IMG_HERO_FINE_DINING = '/src/assets/images/hero_restora_dining_1796883397396.jpg';
const IMG_ITALIAN_TRATTORIA = '/src/assets/images/cuisine_italian_trattoria_1796883396978.jpg';
const IMG_JAPANESE_OMAKASE = '/src/assets/images/cuisine_japanese_omakase_1796883395964.jpg';

// RESTORA Architectural Hotel & Dining Photography
const IMG_HOTEL_AZURE_EXTERIOR = '/src/assets/images/hotel_azure_palace_exterior_1796976999911.jpg';
const IMG_HOTEL_GRAND_LOBBY = '/src/assets/images/hotel_grand_marble_lobby_1796976997989.jpg';
const IMG_HOTEL_OCEAN_DINING = '/src/assets/images/hotel_ocean_glass_dining_1796976999113.jpg';
const IMG_HOTEL_PRIVATE_SUITE = '/src/assets/images/hotel_royal_private_suite_1796976999558.jpg';
const IMG_HOTEL_ROOFTOP_LOUNGE = '/src/assets/images/hotel_skyline_rooftop_lounge_1796976999407.jpg';

// RESTORA 5.0 Global Hospitality Network Architectural Photography (Demonstration Properties)
const IMG_GLOBAL_KYOTO_RYOKAN = '/src/assets/images/kyoto_ryokan_pavilion_1797268309168.jpg';
const IMG_GLOBAL_LAKE_COMO = '/src/assets/images/lake_como_villa_terrace_1797268310064.jpg';
const IMG_GLOBAL_DUBAI_DESERT = '/src/assets/images/dubai_desert_pavilion_1797268309077.jpg';
const IMG_GLOBAL_PARIS_CONSERVATORY = '/src/assets/images/paris_glass_conservatory_1797268329058.jpg';

// RESTORA 5.0 Ultra-Luxury Visual System Additions (Suites, Pools, Garden Dining, Seating, Culinary)
const IMG_LUXURY_SUITE = '/src/assets/images/luxury_panoramic_hotel_suite_1797270528683.jpg';
const IMG_INFINITY_POOL = '/src/assets/images/luxury_infinity_pool_terrace_1797270531086.jpg';
const IMG_BOTANICAL_GARDEN = '/src/assets/images/luxury_botanical_garden_dining_1797270531735.jpg';
const IMG_VELVET_BOOTHS = '/src/assets/images/luxury_velvet_booths_chairs_1797270532083.jpg';
const IMG_GOURMET_PLATING = '/src/assets/images/gourmet_fine_dining_plating_1797270532241.jpg';
const IMG_DESSERT_COCKTAIL = '/src/assets/images/luxury_dessert_botanical_cocktail_1797270535076.jpg';

export const LUXURY_HOTEL_MEDIA: Record<string, MediaAsset> = {
  azure_palace_exterior: {
    id: 'hotel-azure-exterior',
    src: IMG_HOTEL_AZURE_EXTERIOR,
    sizes: '100vw',
    alt: 'The Aurelia Oceanfront Palace exterior with glowing travertine arches and infinity water pools at twilight',
    location: 'Goa',
    caption: 'The Aurelia Oceanfront Palace · Arabian Sea Coastline',
    blurDataUrl: makeBlurPlaceholder('#1B2430', '#C99B63'),
    fallbackGradient: 'linear-gradient(135deg, #1A2332 0%, #5F4332 55%, #D3A368 100%)',
  },
  grand_marble_lobby: {
    id: 'hotel-grand-lobby',
    src: IMG_HOTEL_GRAND_LOBBY,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Monumental luxury hotel grand atrium lobby with veined marble columns, crystal chandelier, and velvet lounge sofas',
    location: 'Mumbai',
    caption: 'The Imperial Colaba Spire · Grand Marble Atrium',
    blurDataUrl: makeBlurPlaceholder('#2B211A', '#C8AF94'),
    fallbackGradient: 'linear-gradient(135deg, #2B211A 0%, #6F4E37 55%, #E5E4E2 100%)',
  },
  ocean_glass_dining: {
    id: 'hotel-ocean-glass-dining',
    src: IMG_HOTEL_OCEAN_DINING,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Floor-to-ceiling panoramic glass ocean-view restaurant with Carrara marble tables and espresso velvet chairs',
    location: 'Goa',
    caption: 'Aurelia Panoramic Glass Dining Room · Ocean Horizon',
    blurDataUrl: makeBlurPlaceholder('#141E2E', '#6F4E37'),
    fallbackGradient: 'linear-gradient(135deg, #101A2B 0%, #4A3323 55%, #C99B63 100%)',
  },
  royal_private_suite: {
    id: 'hotel-royal-private-suite',
    src: IMG_HOTEL_PRIVATE_SUITE,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Ultra-luxury private dining suite with walnut-and-marble executive table, backlit alabaster panels, and bronze screens',
    location: 'Udaipur',
    caption: 'Surya Grand Palace · Alabaster Private Dining Salon',
    blurDataUrl: makeBlurPlaceholder('#261A13', '#CFA87A'),
    fallbackGradient: 'linear-gradient(135deg, #241811 0%, #6F4E37 55%, #E2C69C 100%)',
  },
  skyline_rooftop_lounge: {
    id: 'hotel-skyline-rooftop',
    src: IMG_HOTEL_ROOFTOP_LOUNGE,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Elevated rooftop luxury dining lounge with curved cream and mocha sofas, brass lanterns, and coastal skyline view',
    location: 'Mumbai',
    caption: 'Colaba Crown Sky Terrace · Twilight Lounge',
    blurDataUrl: makeBlurPlaceholder('#152034', '#9A7455'),
    fallbackGradient: 'linear-gradient(135deg, #121D31 0%, #5B3E2B 55%, #C6A47E 100%)',
  },
  kyoto_ryokan_pavilion: {
    id: 'global-kyoto-ryokan',
    src: IMG_GLOBAL_KYOTO_RYOKAN,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Architectural cedar and stone riverside ryokan pavilion illuminated with warm paper lanterns in a misty Kyoto valley',
    location: 'Kyoto',
    caption: 'Kōraku River Sanctuary (Demo) · Arashiyama Valley, Kyoto',
    blurDataUrl: makeBlurPlaceholder('#132234', '#C68A47'),
    fallbackGradient: 'linear-gradient(135deg, #132234 0%, #2B3B45 55%, #C68A47 100%)',
  },
  lake_como_villa_terrace: {
    id: 'global-lake-como-villa',
    src: IMG_GLOBAL_LAKE_COMO,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Neoclassical Italian limestone lakefront villa and fine-dining terrace overlooking Lake Como and alpine peaks at golden hour',
    location: 'Lake Como',
    caption: 'Villa Bellagio Lago (Demo) · Bellagio Promenade, Lake Como',
    blurDataUrl: makeBlurPlaceholder('#2A3439', '#D9A76A'),
    fallbackGradient: 'linear-gradient(135deg, #2A3439 0%, #6F4E37 55%, #E4B97F 100%)',
  },
  dubai_desert_pavilion: {
    id: 'global-dubai-desert',
    src: IMG_GLOBAL_DUBAI_DESERT,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Sandstone and bronze cantilevered desert resort pavilion with reflection pool and sunset dining terrace in Dubai',
    location: 'Dubai',
    caption: 'Al Qamar Dune Pavilion (Demo) · Desert Conservation Reserve, Dubai',
    blurDataUrl: makeBlurPlaceholder('#3A251B', '#D98E54'),
    fallbackGradient: 'linear-gradient(135deg, #3A251B 0%, #8C5633 55%, #E5A56E 100%)',
  },
  paris_glass_conservatory: {
    id: 'global-paris-conservatory',
    src: IMG_GLOBAL_PARIS_CONSERVATORY,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Parisian iron-and-glass domed conservatory private dining salon illuminated with warm candlelight at twilight',
    location: 'Paris',
    caption: 'L’Orangerie Lumière Conservatory (Demo) · 8th Arrondissement, Paris',
    blurDataUrl: makeBlurPlaceholder('#1A2033', '#CFA064'),
    fallbackGradient: 'linear-gradient(135deg, #1A2033 0%, #4E3B2C 55%, #D9AE73 100%)',
  },
  panoramic_luxury_suite: {
    id: 'hotel-panoramic-suite',
    src: IMG_LUXURY_SUITE,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Panoramic penthouse hotel suite with walnut wall paneling, linen canopy bed, travertine fireplace, and twilight balcony',
    location: 'Udaipur',
    caption: 'Royal Presidential Sanctuary · Panoramic Horizon Suite',
    blurDataUrl: makeBlurPlaceholder('#2B2018', '#D1AC82'),
    fallbackGradient: 'linear-gradient(135deg, #2B2018 0%, #7A583E 55%, #DFC39F 100%)',
  },
  infinity_pool_terrace: {
    id: 'hotel-infinity-pool',
    src: IMG_INFINITY_POOL,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Luxury cliffside limestone infinity swimming pool reflecting golden sunset skies with private woven cabanas',
    location: 'Goa',
    caption: 'Solstice Infinity Pool Terrace · Coastal Cabana Deck',
    blurDataUrl: makeBlurPlaceholder('#1E2A38', '#D89B5B'),
    fallbackGradient: 'linear-gradient(135deg, #1E2A38 0%, #5F4A3A 55%, #E3AA6B 100%)',
  },
  botanical_garden_dining: {
    id: 'dining-botanical-garden',
    src: IMG_BOTANICAL_GARDEN,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Candlelit luxury botanical garden restaurant courtyard beneath ancient olive trees, limestone pergolas, and warm string lanterns',
    location: 'Lake Como',
    caption: 'Orangerie Courtyard · Botanical Garden Dining',
    blurDataUrl: makeBlurPlaceholder('#1C281E', '#C49A62'),
    fallbackGradient: 'linear-gradient(135deg, #1C281E 0%, #4B402D 55%, #D3AC73 100%)',
  },
  velvet_booths_seating: {
    id: 'seating-velvet-booths',
    src: IMG_VELVET_BOOTHS,
    sizes: '(min-width: 1024px) 40vw, 100vw',
    alt: 'Architectural close-up of curved mocha velvet dining booths, sculptural walnut chairs, brass table lamps, and veined marble tables',
    location: 'Mumbai',
    caption: 'Bespoke Dining Furniture · Sculpted Velvet Booths & Chairs',
    blurDataUrl: makeBlurPlaceholder('#281C16', '#BFA17E'),
    fallbackGradient: 'linear-gradient(135deg, #281C16 0%, #6F4E37 55%, #D5B895 100%)',
  },
  fine_dining_hero: {
    id: 'dining-signature-hall',
    src: IMG_HERO_FINE_DINING,
    sizes: '(min-width: 1024px) 50vw, 100vw',
    alt: 'Architectural fine dining room with dramatic warm pendant lighting, sculptural tables, and intimate evening ambience',
    location: 'Mumbai',
    caption: 'RESTORA Signature Dining Atelier · Evening Service',
    blurDataUrl: makeBlurPlaceholder('#1D1612', '#AE7F52'),
    fallbackGradient: 'linear-gradient(135deg, #1D1612 0%, #5E3D27 55%, #C89B6E 100%)',
  },
};

export const CULINARY_MEDIA: Record<string, MediaAsset> = {
  gourmet_tasting_plate: {
    id: 'culinary-gourmet-plating',
    src: IMG_GOURMET_PLATING,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Haute cuisine tasting course plated on handmade matte stoneware with micro-herbs, gold leaf accent, and glossy reduction',
    location: 'Mumbai',
    caption: 'Chef’s Signature Degustation · Seasonal Tasting Plate',
    blurDataUrl: makeBlurPlaceholder('#231C18', '#C6955E'),
    fallbackGradient: 'linear-gradient(135deg, #231C18 0%, #6A4933 55%, #D5AA75 100%)',
  },
  artisan_dessert_cocktail: {
    id: 'culinary-dessert-cocktail',
    src: IMG_DESSERT_COCKTAIL,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Sculptural dark chocolate and saffron gold entremet paired with an amber botanical elixir in cut crystal glassware',
    location: 'Paris',
    caption: 'Patisserie & Mixology · Saffron Entremet & Botanical Elixir',
    blurDataUrl: makeBlurPlaceholder('#241813', '#CE9454'),
    fallbackGradient: 'linear-gradient(135deg, #241813 0%, #6E4226 55%, #DFA35E 100%)',
  },
  italian_trattoria: {
    id: 'culinary-italian-trattoria',
    src: IMG_ITALIAN_TRATTORIA,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Handmade artisanal pasta finished with aged Parmigiano and black truffle on warm travertine linen',
    location: 'Lake Como',
    caption: 'Lombardy Table · Handmade Truffle Tagliolini',
    blurDataUrl: makeBlurPlaceholder('#2D2016', '#CFA263'),
    fallbackGradient: 'linear-gradient(135deg, #2D2016 0%, #7C5633 55%, #DFB77B 100%)',
  },
  japanese_omakase: {
    id: 'culinary-japanese-omakase',
    src: IMG_JAPANESE_OMAKASE,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Minimalist hinoki counter omakase course arranged on glazed ceramic vessels with seasonal sashimi and botanicals',
    location: 'Kyoto',
    caption: 'Kaiseki & Omakase Counter · Seasonal Hinoki Service',
    blurDataUrl: makeBlurPlaceholder('#1B2129', '#B99268'),
    fallbackGradient: 'linear-gradient(135deg, #1B2129 0%, #4F453B 55%, #CBA882 100%)',
  },
};

export const HERO_SLIDES: MediaAsset[] = [
  {
    id: 'hero-aurelia-palace',
    src: IMG_HOTEL_AZURE_EXTERIOR,
    srcSet: `${IMG_HOTEL_AZURE_EXTERIOR} 1920w`,
    sizes: '100vw',
    alt: 'The Aurelia Oceanfront Palace twilight travertine arches and reflecting pools overlooking the sea',
    location: 'Goa',
    caption: 'The Aurelia Oceanfront Palace · Virtual Dining Available',
    blurDataUrl: makeBlurPlaceholder('#1B2430', '#C99B63'),
    fallbackGradient: 'linear-gradient(135deg, #1A2332 0%, #5F4332 55%, #D3A368 100%)',
    videoSources: undefined,
  },
  {
    id: 'hero-udaipur-palace',
    src: IMG_UDAIPUR,
    srcSet: `${IMG_UDAIPUR} 1920w`,
    sizes: '100vw',
    alt: 'Candlelit lakefront heritage palace courtyard dining terrace in Udaipur at dusk',
    location: 'Udaipur',
    caption: 'Surya Mahal Lake Courtyard · Udaipur',
    blurDataUrl: makeBlurPlaceholder('#2B1D16', '#C98A4B'),
    fallbackGradient: 'linear-gradient(135deg, #241612 0%, #5B3221 50%, #C87F42 100%)',
    // Optional ambient video hook — supply your licensed MP4/WebM URLs:
    videoSources: undefined,
  },
  {
    id: 'hero-jaipur-rooftop',
    src: IMG_JAIPUR,
    srcSet: `${IMG_JAIPUR} 1920w`,
    sizes: '100vw',
    alt: 'Twilight rooftop sandstone terrace overlooking illuminated forts in Jaipur',
    location: 'Jaipur',
    caption: 'Amber Terrace Dining · Jaipur',
    blurDataUrl: makeBlurPlaceholder('#131E33', '#B4693E'),
    fallbackGradient: 'linear-gradient(135deg, #101A2E 0%, #3E2A2B 55%, #C97642 100%)',
    videoSources: undefined,
  },
  {
    id: 'hero-goa-beachside',
    src: IMG_GOA,
    srcSet: `${IMG_GOA} 1920w`,
    sizes: '100vw',
    alt: 'Golden-hour teakwood coastal dining pavilion overlooking the sea in Goa',
    location: 'Goa',
    caption: 'Vagator Palms Coastal Deck · Goa',
    blurDataUrl: makeBlurPlaceholder('#2A1E15', '#E89B4F'),
    fallbackGradient: 'linear-gradient(135deg, #221710 0%, #7C4421 55%, #E79B4C 100%)',
    videoSources: undefined,
  },
];

export const LOGIN_SCENES: Record<'chooser' | 'customer' | 'owner' | 'staff' | 'admin', MediaAsset> = {
  chooser: {
    id: 'login-chooser-udaipur',
    src: IMG_UDAIPUR,
    sizes: '100vw',
    alt: 'Heritage lakeside dining courtyard illuminated with brass lanterns in Udaipur',
    location: 'Udaipur',
    caption: 'Chandni Heritage Courtyard · Udaipur',
    blurDataUrl: makeBlurPlaceholder('#241812', '#BA7B3C'),
    fallbackGradient: 'linear-gradient(135deg, #1F1410 0%, #4E2C1E 50%, #A96A38 100%)',
  },
  customer: {
    id: 'login-customer-goa',
    src: IMG_GOA,
    sizes: '(min-width: 1024px) 55vw, 100vw',
    alt: 'Sunset beachside dining pavilion in Goa with swaying palms and warm lights',
    location: 'Goa',
    caption: 'Baga Sunset Pavilion · Goa',
    blurDataUrl: makeBlurPlaceholder('#301B14', '#F05A45'),
    fallbackGradient: 'linear-gradient(135deg, #2C1810 0%, #9E3E2A 55%, #F5A524 100%)',
  },
  owner: {
    id: 'login-owner-jaipur',
    src: IMG_JAIPUR,
    sizes: '(min-width: 1024px) 55vw, 100vw',
    alt: 'Upscale sandstone rooftop terrace overlooking heritage hills in Jaipur',
    location: 'Jaipur',
    caption: 'Haveli Sky Lounge · Jaipur',
    blurDataUrl: makeBlurPlaceholder('#0F231D', '#287A61'),
    fallbackGradient: 'linear-gradient(135deg, #0D1E19 0%, #1F5B48 55%, #C9A24B 100%)',
  },
  staff: {
    id: 'login-staff-delhi',
    src: IMG_DELHI,
    sizes: '(min-width: 1024px) 55vw, 100vw',
    alt: 'Warm candlelit Mughlai fine dining table with carved jali screen in New Delhi',
    location: 'Delhi',
    caption: 'Zafraan Copper Kitchen · New Delhi',
    blurDataUrl: makeBlurPlaceholder('#171717', '#B86A35'),
    fallbackGradient: 'linear-gradient(135deg, #171717 0%, #3A251B 60%, #F05A45 100%)',
  },
  admin: {
    id: 'login-admin-mumbai',
    src: IMG_MUMBAI,
    sizes: '(min-width: 1024px) 55vw, 100vw',
    alt: 'Grand marble-column luxury hotel lobby lounge overlooking Mumbai skyline',
    location: 'Mumbai',
    caption: 'Marine Grand Concourse · Mumbai',
    blurDataUrl: makeBlurPlaceholder('#090B12', '#3B2F63'),
    fallbackGradient: 'linear-gradient(135deg, #090B12 0%, #241D4A 55%, #0F3547 100%)',
  },
};

export const RESTAURANT_MEDIA: Record<string, MediaAsset> = {
  surya_mahal: {
    id: 'rest-surya-mahal',
    src: IMG_UDAIPUR,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Surya Mahal Lake Courtyard heritage dining room in Udaipur',
    location: 'Udaipur',
    caption: 'Lake Pichola Promenade · Udaipur',
    blurDataUrl: makeBlurPlaceholder('#2B1D16', '#C98A4B'),
    fallbackGradient: 'linear-gradient(135deg, #2B1D16, #A86B38)',
  },
  amber_terrace: {
    id: 'rest-amber-terrace',
    src: IMG_JAIPUR,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Amber Terrace rooftop dining in Jaipur',
    location: 'Jaipur',
    caption: 'C-Scheme Rooftop · Jaipur',
    blurDataUrl: makeBlurPlaceholder('#131E33', '#B4693E'),
    fallbackGradient: 'linear-gradient(135deg, #152238, #B4693E)',
  },
  vagator_palms: {
    id: 'rest-vagator-palms',
    src: IMG_GOA,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Vagator Palms coastal deck restaurant in Goa',
    location: 'Goa',
    caption: 'North Goa Coastline · Goa',
    blurDataUrl: makeBlurPlaceholder('#2A1E15', '#E89B4F'),
    fallbackGradient: 'linear-gradient(135deg, #2A1E15, #D9833C)',
  },
  dakshin_mandapam: {
    id: 'rest-dakshin-mandapam',
    src: IMG_CHENNAI,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Dakshin Mandapam royal South Indian banana-leaf thali in Chennai',
    location: 'Chennai',
    caption: 'Mylapore Heritage Hall · Chennai',
    blurDataUrl: makeBlurPlaceholder('#27351B', '#C9963A'),
    fallbackGradient: 'linear-gradient(135deg, #1E3224, #B88732)',
  },
  zafraan_darbar: {
    id: 'rest-zafraan-darbar',
    src: IMG_DELHI,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Zafraan Darbar Mughlai fine dining in New Delhi',
    location: 'Delhi',
    caption: 'Khan Market Enclave · Delhi',
    blurDataUrl: makeBlurPlaceholder('#24140D', '#B66F2F'),
    fallbackGradient: 'linear-gradient(135deg, #24140D, #9E5922)',
  },
  marine_grand: {
    id: 'rest-marine-grand',
    src: IMG_MUMBAI,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Marine Grand Conservatory luxury dining lounge in Mumbai',
    location: 'Mumbai',
    caption: 'Colaba Seafront · Mumbai',
    blurDataUrl: makeBlurPlaceholder('#1B1D24', '#B59B6B'),
    fallbackGradient: 'linear-gradient(135deg, #1B1D24, #8D7448)',
  },
  malabar_spice: {
    id: 'rest-malabar-spice',
    src: IMG_WOODFIRE,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Malabar Spice Wharf open-fire coastal grill in Kochi',
    location: 'Kochi',
    caption: 'Fort Kochi Waterfront · Kochi',
    blurDataUrl: makeBlurPlaceholder('#211715', '#B94A2F'),
    fallbackGradient: 'linear-gradient(135deg, #211715, #B94A2F)',
  },
  deccan_nizam: {
    id: 'rest-deccan-nizam',
    src: IMG_BAKERY,
    sizes: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    alt: 'Deccan Nizam Chai & Artisanal Dining House in Hyderabad',
    location: 'Hyderabad',
    caption: 'Banjara Hills · Hyderabad',
    blurDataUrl: makeBlurPlaceholder('#2A1E17', '#C88D55'),
    fallbackGradient: 'linear-gradient(135deg, #2A1E17, #C88D55)',
  },
};

export const CUISINE_MEDIA = {
  southIndian: RESTAURANT_MEDIA.dakshin_mandapam,
  mughlai: RESTAURANT_MEDIA.zafraan_darbar,
  coastalGoan: RESTAURANT_MEDIA.vagator_palms,
  rajasthaniRoyal: RESTAURANT_MEDIA.surya_mahal,
  tandoorGrill: RESTAURANT_MEDIA.malabar_spice,
  artisanalChai: RESTAURANT_MEDIA.deccan_nizam,
} as const;
