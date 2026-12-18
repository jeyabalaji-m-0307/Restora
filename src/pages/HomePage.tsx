import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { z } from 'zod';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChefHat,
  Clock,
  Compass,
  MapPin,
  Navigation,
  QrCode,
  Search,
  Sparkles,
  Star,
  Tag,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassButton,
  LiquidGlassDatePicker,
  LiquidGlassSearchSuggestions,
  LiquidGlassSelect,
  LiquidGlassTabs,
  type LiquidSelectOption,
  type SearchSuggestionItem,
} from '../components/crystal';
import { ScrollReveal } from '../components/motion/MotionPrimitives';
import { CustomerTasteProfileCard } from '../components/discovery/CustomerTasteProfileCard';
import { LuxuryHotelCard } from '../components/discovery/LuxuryHotelCard';
import { RecommendationCard } from '../components/discovery/RecommendationCard';
import { RestaurantCard, useToast } from '../components/ui';
import { EditorialVisualShowcase } from '../components/visual/EditorialVisualShowcase';
import { LuxuryPicture } from '../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../config/environment';
import { CULINARY_MEDIA, CUISINE_MEDIA, HERO_SLIDES, RESTAURANT_MEDIA } from '../config/media';
import { formatINR } from '../data/indianDemoData';
import { getUniqueEditorialCollection } from '../services/visualSystem/visualCatalogueRules';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import {
  buildNearbyDiscovery,
  buildPersonalizedRecommendations,
  buildSpecialOccasionCards,
  CURATED_DINING_COLLECTIONS,
  getCuratedCollectionItems,
} from '../services/discovery/intelligentDiscoveryRules';
import { RESTORA_5_MODULES } from '../services/hospitalityNetwork/hospitalityNetworkRules';
import {
  EXCLUSIVE_EXPERIENCES,
  SPECIAL_OFFERS,
} from '../services/mockPlatformService';

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

const CITY_OPTIONS: LiquidSelectOption[] = [
  {
    value: 'All Cities',
    label: 'All Cities',
    description: 'Explore all Indian destinations',
    badge: '7 Venues',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Udaipur',
    label: 'Udaipur',
    description: 'Lake Pichola Heritage',
    badge: 'Lakefront',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Jaipur',
    label: 'Jaipur',
    description: 'C-Scheme & Rooftops',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Goa',
    label: 'Goa',
    description: 'Vagator Coastal Decks',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Chennai',
    label: 'Chennai',
    description: 'Mylapore Heritage Hall',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Delhi',
    label: 'Delhi',
    description: 'Khan Market Enclave',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Mumbai',
    label: 'Mumbai',
    description: 'Colaba Seafront',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
  {
    value: 'Kochi',
    label: 'Kochi',
    description: 'Fort Kochi Waterfront',
    icon: <MapPin className="h-3.5 w-3.5" />,
  },
];

const GUEST_OPTIONS: LiquidSelectOption[] = [
  { value: '1', label: '1 Guest', icon: <Users className="h-3.5 w-3.5" /> },
  { value: '2', label: '2 Guests', badge: 'Popular', icon: <Users className="h-3.5 w-3.5" /> },
  { value: '3', label: '3 Guests', icon: <Users className="h-3.5 w-3.5" /> },
  { value: '4', label: '4 Guests', icon: <Users className="h-3.5 w-3.5" /> },
  { value: '6', label: '6 Guests', icon: <Users className="h-3.5 w-3.5" /> },
  {
    value: '8',
    label: '8+ Guests',
    description: 'Private dining tables',
    icon: <Users className="h-3.5 w-3.5" />,
  },
];

const CUISINE_CARDS = [
  {
    name: 'Chef’s Seasonal Tasting',
    subtitle: 'Stoneware degustation plates & saffron glazes',
    query: 'Rajasthani',
    image: CULINARY_MEDIA.gourmet_tasting_plate.src,
  },
  {
    name: 'South Indian Thali',
    subtitle: 'Banana-leaf feasts & heirloom filter kaapi',
    query: 'South Indian',
    image: CUISINE_MEDIA.southIndian.src,
  },
  {
    name: 'Artisanal Handmade Pasta',
    subtitle: 'Black truffle tagliolini & Lombard cellar pairings',
    query: 'Modern',
    image: CULINARY_MEDIA.italian_trattoria.src,
  },
  {
    name: 'Kaiseki & Omakase',
    subtitle: 'Minimalist hinoki counters & glazed ceramics',
    query: 'Coastal',
    image: CULINARY_MEDIA.japanese_omakase.src,
  },
  {
    name: 'North Indian & Tandoor',
    subtitle: 'Live sigri grills & wood-fired ember plates',
    query: 'Tandoor',
    image: CUISINE_MEDIA.tandoorGrill.src,
  },
  {
    name: 'Patisserie & Mixology',
    subtitle: 'Saffron gold entremets & botanical elixirs',
    query: 'Modern',
    image: CULINARY_MEDIA.artisan_dessert_cocktail.src,
  },
];

const HOME_EDITORIAL_COLLECTION = getUniqueEditorialCollection([
  'luxury_suites',
  'swimming_pools',
  'garden_restaurants',
  'dining_chairs_and_booths',
  'gourmet_food',
  'desserts_and_beverages',
]);

const DINING_DESTINATIONS = [
  {
    city: 'Udaipur',
    tagline: 'Lake Pichola Courtyards',
    venueNote: 'Candlelit heritage lakeside terraces',
    image: RESTAURANT_MEDIA.surya_mahal.src,
  },
  {
    city: 'Jaipur',
    tagline: 'Sandstone Rooftop Grills',
    venueNote: 'Fort-view twilight sigri lounges',
    image: RESTAURANT_MEDIA.amber_terrace.src,
  },
  {
    city: 'Goa',
    tagline: 'Coastal Sunset Decks',
    venueNote: 'Seafront teak pavilions & Konkani spice',
    image: RESTAURANT_MEDIA.vagator_palms.src,
  },
  {
    city: 'Mumbai',
    tagline: 'Colaba Conservatories',
    venueNote: 'Marble lounges & modern tasting menus',
    image: RESTAURANT_MEDIA.marine_grand.src,
  },
  {
    city: 'Delhi',
    tagline: 'Khan Market Enclaves',
    venueNote: 'Royal Mughlai kitchens & brass jali rooms',
    image: RESTAURANT_MEDIA.zafraan_darbar.src,
  },
  {
    city: 'Chennai',
    tagline: 'Mylapore Heritage Halls',
    venueNote: 'Heirloom banana-leaf royal thalis',
    image: RESTAURANT_MEDIA.dakshin_mandapam.src,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Discover Curated Venues',
    description:
      'Explore chef-led dining rooms by city, cuisine, atmosphere, and verified diner reviews.',
    icon: <Compass className="h-5 w-5" />,
  },
  {
    step: '02',
    title: 'Choose Your Exact Table',
    description:
      'Inspect interactive 2D & 3D dining room floor plans to claim lakeside, rooftop, or booth seating.',
    icon: <Calendar className="h-5 w-5" />,
  },
  {
    step: '03',
    title: 'Instant Confirmation',
    description:
      'Receive your booking code, table number, and dietary preferences in seconds with zero guesswork.',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
  {
    step: '04',
    title: 'Scan QR & Track Live',
    description:
      'Order effortlessly from your table’s digital QR menu and follow every dish from kitchen to table.',
    icon: <QrCode className="h-5 w-5" />,
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', prefersReduced ? '0%' : '18%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.02, prefersReduced ? 1.02 : 1.1]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [city, setCity] = useState('All Cities');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guests, setGuests] = useState('2');
  const [searchText, setSearchText] = useState('');
  const [menuShowcaseTab, setMenuShowcaseTab] = useState<'all' | 'veg' | 'signature'>('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [nearbyCity, setNearbyCity] = useState('Chennai');
  const [activeCollectionId, setActiveCollectionId] = useState(CURATED_DINING_COLLECTIONS[0].id);

  const { tasteProfile, platformOffers } = useRestora3Ecosystem();
  const {
    restaurants,
    hotels,
    menuItems,
    reviews,
    regionalSpecialities,
    favoriteIds,
    toggleFavorite,
  } = useLiveCatalog();
  const featured = useMemo(() => restaurants.slice(0, 6), [restaurants]);
  const newlyAddedAdminRestaurants = useMemo(
    () => restaurants.filter((r) => r.source_type === 'admin').slice(0, 3),
    [restaurants]
  );
  const personalizedRecommendations = useMemo(
    () => buildPersonalizedRecommendations(hotels, restaurants, tasteProfile, 3),
    [hotels, restaurants, tasteProfile]
  );
  const nearbyDiscovery = useMemo(
    () => buildNearbyDiscovery(nearbyCity, hotels, restaurants),
    [hotels, nearbyCity, restaurants]
  );
  const curatedCollectionItems = useMemo(
    () => getCuratedCollectionItems(activeCollectionId, hotels, restaurants).slice(0, 3),
    [activeCollectionId, hotels, restaurants]
  );
  const specialOccasionCards = useMemo(
    () => buildSpecialOccasionCards(hotels, restaurants),
    [hotels, restaurants]
  );

  const showcasedDishes = useMemo(() => {
    const available = menuItems.filter((item) => item.is_available);
    if (menuShowcaseTab === 'veg') {
      return available.filter((d) => d.dietary === 'veg').slice(0, 4);
    }
    if (menuShowcaseTab === 'signature') {
      return available.filter((d) => d.is_featured).slice(0, 4);
    }
    return available.slice(0, 4);
  }, [menuItems, menuShowcaseTab]);

  const heroSuggestions = useMemo<SearchSuggestionItem[]>(() => {
    const restItems: SearchSuggestionItem[] = restaurants.map((r) => ({
      id: `rest-${r.id}`,
      label: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      category: 'restaurant',
      value: r.name,
    }));
    const cuisineItems: SearchSuggestionItem[] = CUISINE_CARDS.map((c) => ({
      id: `cuis-${c.query}`,
      label: c.name,
      subtitle: c.subtitle,
      category: 'cuisine',
      value: c.query,
    }));
    return [...restItems, ...cuisineItems];
  }, [restaurants]);

  useEffect(() => {
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [prefersReduced]);

  const activeSlide = HERO_SLIDES[slideIndex] ?? HERO_SLIDES[0];

  const handleToggleFavorite = async (restaurantId: string) => {
    const next = await toggleFavorite(restaurantId);
    toast({
      title: next.includes(restaurantId) ? 'Saved to Favorites' : 'Removed from Favorites',
      variant: 'info',
    });
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city !== 'All Cities') params.set('city', city);
    if (date) params.set('date', date);
    if (guests) params.set('guests', guests);
    if (searchText.trim()) params.set('q', searchText.trim());
    navigate(`/restaurants?${params.toString()}`);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newsletterSchema.safeParse({ email: newsletterEmail });
    if (!parsed.success) {
      setNewsletterError(parsed.error.issues[0]?.message ?? 'Invalid email');
      return;
    }
    setNewsletterError(null);
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
    toast({
      title: 'Subscribed to RESTORA Culinary Dispatch',
      description: 'You will receive seasonal tasting invites and early table releases.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-24 pb-10">
      {/* =====================================================================
          1. FULL-SCREEN CINEMATIC HERO WITH LAYERED PARALLAX DEPTH
         ===================================================================== */}
      <section
        ref={heroSectionRef}
        className="relative isolate min-h-[88vh] bg-[#1A110C] flex items-end pt-28 pb-14 overflow-hidden"
      >
        {/* Parallax Photographic Backdrop */}
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 z-0 will-change-transform"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={activeSlide.id}
              src={activeSlide.src}
              alt={activeSlide.alt}
              initial={{ opacity: 0.3 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.3 }}
              transition={{ duration: prefersReduced ? 0.05 : 1.0, ease: 'easeOut' }}
              className={`h-full w-full object-cover ${!prefersReduced ? 'animate-ken-burns' : ''}`}
            />
          </AnimatePresence>
        </motion.div>

        {/* Measured editorial gradient scrim for legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-gradient-to-b from-[#1E140E]/70 via-[#231710]/45 to-[#170F0B]/90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#E6E0F0]/18 blur-3xl z-10"
        />

        <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 space-y-9">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl space-y-5"
          >
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#E6E0F0]">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full crystal-smoked-glass">
                <Sparkles className="h-3.5 w-3.5 text-[#D9BE96]" aria-hidden="true" />
                <span>RESTORA Crystal Luxury Experience</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#E5E4E2]/88">
                <MapPin className="h-3.5 w-3.5 text-[#E6E0F0]" aria-hidden="true" />
                <span>{activeSlide.caption}</span>
              </span>
            </div>

            <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[4.5rem] font-semibold tracking-tight text-white leading-[1.01]">
              Where Dining Meets Digital.
            </h1>

            <p className="text-base sm:text-lg text-[#E5E4E2]/92 leading-relaxed max-w-2xl">
              Explore iconic luxury hotels, coastal resorts, and chef-led restaurants across India—then
              reserve your exact table or step into optional 3D dining rooms whenever you choose.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/explore" data-testid="hero-explore-destinations-cta">
                <CrystalPrimaryButton
                  size="lg"
                  leftIcon={<Compass className="h-4 w-4" />}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Explore Destinations
                </CrystalPrimaryButton>
              </Link>
              <Link
                to="/restaurants"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-2xl bg-white/14 hover:bg-white/22 backdrop-blur-md border border-white/28 text-sm font-semibold text-white transition-all whitespace-nowrap"
              >
                <span>Browse Restaurants</span>
                <ArrowRight className="h-4 w-4 text-[#E6E0F0]" />
              </Link>
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/22 text-sm font-semibold text-white transition-all whitespace-nowrap"
              >
                <QrCode className="h-4 w-4 text-[#E6E0F0]" />
                <span>QR Digital Menu</span>
              </Link>
              <Link
                to="/direction"
                data-testid="hero-direction-cta"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/22 text-sm font-semibold text-white transition-all whitespace-nowrap"
              >
                <Navigation className="h-4 w-4 text-[#E6E0F0]" />
                <span>Direction</span>
              </Link>
            </div>
          </motion.div>

          {/* Floating Liquid Crystal Reservation Search Panel */}
          <motion.form
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleHeroSearch}
            className="crystal-platinum-surface crystal-specular-surface rounded-3xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3">
              <LiquidGlassSelect
                label="Location"
                value={city}
                options={CITY_OPTIONS}
                onChange={setCity}
                searchable
                searchPlaceholder="Search city..."
              />
            </div>

            <div className="md:col-span-2">
              <LiquidGlassDatePicker
                label="Date"
                value={date}
                onChange={setDate}
                minDate={new Date().toISOString().slice(0, 10)}
              />
            </div>

            <div className="md:col-span-2">
              <LiquidGlassSelect
                label="Guests"
                value={guests}
                options={GUEST_OPTIONS}
                onChange={setGuests}
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
                Restaurant or Cuisine
              </span>
              <LiquidGlassSearchSuggestions
                value={searchText}
                onChange={setSearchText}
                suggestions={heroSuggestions}
                placeholder="Search restaurant, city, or cuisine..."
                onSelectSuggestion={(item) => {
                  if (item.category === 'restaurant') {
                    const match = restaurants.find((r) => r.name === item.label);
                    if (match) navigate(`/restaurant/${match.id}`);
                  } else {
                    setSearchText(item.value);
                  }
                }}
              />
            </div>

            <div className="md:col-span-2">
              <CrystalPrimaryButton
                type="submit"
                size="md"
                className="w-full"
                leftIcon={<Search className="h-4 w-4" />}
              >
                Find Tables
              </CrystalPrimaryButton>
            </div>
          </motion.form>

          {/* Slide switcher & subtle hospitality highlights */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#E5E4E2]/85">
            <div className="flex items-center gap-2">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`View ${s.caption}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIndex ? 'w-10 bg-[#E6E0F0]' : 'w-4 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
              <span className="ml-2 font-medium text-white/80 hidden sm:inline">
                {activeSlide.location} Collection
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span>Exact-table floor selection</span>
              <span aria-hidden="true">·</span>
              <span>Interactive QR digital menus</span>
              <span aria-hidden="true">·</span>
              <span>{isDemoModeEnabled() ? 'Simulated kitchen tracking' : 'Live kitchen tracking'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          1B. ULTRA-LUXURY HOTEL COLLECTION & VIRTUAL DINING (RESTORA 4.0)
         ===================================================================== */}
      <ScrollReveal>
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
          data-testid="luxury-hotels-showcase"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                <span>RESTORA Discover · Luxury Hotels &amp; Resorts</span>
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Iconic Luxury Hotels &amp; Hospitality Destinations
              </h2>
              <p className="text-sm text-[var(--role-text-muted)] max-w-2xl">
                Begin with architectural photography, property stories, and signature culinary
                programs—with optional interactive 3D walkthroughs available inside each hotel and
                dining room page.
              </p>
            </div>
            <Link to="/explore?tab=hotels">
              <CrystalSecondaryButton
                size="md"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Explore All Hotels
              </CrystalSecondaryButton>
            </Link>
          </div>

          {hotels.length === 0 ? (
            <GlassCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                No verified partner hotels published in Supabase yet
              </p>
              <p className="text-xs text-[var(--role-text-muted)]">
                Hospitality operators can register properties in the Owner Command Centre for Super Admin verification.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hotels.map((hotel) => {
                const associated = restaurants.filter((r) =>
                  hotel.featuredRestaurantIds.includes(r.id)
                );
                return (
                  <LuxuryHotelCard
                    key={hotel.id}
                    hotel={hotel}
                    associatedRestaurants={associated}
                  />
                );
              })}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          1C. PERSONALIZED DISCOVERY & CUSTOMER TASTE PROFILE (RESTORA INTELLIGENCE)
         ===================================================================== */}
      <ScrollReveal>
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
          data-testid="home-personalized-discovery"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                <span>RESTORA Intelligence · Personalized Discovery</span>
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Recommended for Your Taste Profile
              </h2>
              <p className="text-sm text-[var(--role-text-muted)] max-w-2xl">
                Adjust your cuisines, atmosphere, price tier, or destinations below to refresh
                these local preview recommendations immediately.
              </p>
            </div>
            <Link to="/explore">
              <CrystalSecondaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Explore Full Hub
              </CrystalSecondaryButton>
            </Link>
          </div>

          <CustomerTasteProfileCard compactHeader />

          {personalizedRecommendations.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                Taste profile ready for live dining matches
              </p>
              <p className="text-xs text-[var(--role-text-muted)] mt-1">
                Verified hospitality venues matching your selections will appear here once published by RESTORA partners.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {personalizedRecommendations.map((item) => (
                <RecommendationCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          2. FEATURED RESTAURANTS
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Editor’s Selection
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Featured Restaurants
              </h2>
              <p className="text-sm text-[var(--role-text-muted)] max-w-xl">
                Handpicked architectural dining rooms celebrated for heirloom recipes, intimate
                lighting, and attentive tableside hospitality.
              </p>
            </div>
            <Link to="/restaurants">
              <LiquidGlassButton rightIcon={<ArrowRight className="h-4 w-4" />}>
                View All Restaurants
              </LiquidGlassButton>
            </Link>
          </div>

          {featured.length === 0 ? (
            <GlassCard className="p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                No featured restaurants published yet
              </p>
              <p className="text-xs text-[var(--role-text-muted)]">
                Partner restaurants approved by RESTORA Super Admin will be showcased here automatically.
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featured.map((rest) => (
                  <RestaurantCard
                    key={rest.id}
                    restaurant={rest}
                    isFavorite={favoriteIds.includes(rest.id)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>

              {newlyAddedAdminRestaurants.length > 0 && (
                <div className="space-y-4 pt-2" data-testid="home-newly-added-restaurants">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Newly Added &amp; Verified Partner Venues
                    </h3>
                    <Link
                      to="/restaurants?sort=recent"
                      className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                    >
                      View Newest →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {newlyAddedAdminRestaurants.map((rest) => (
                      <RestaurantCard
                        key={rest.id}
                        restaurant={rest}
                        isFavorite={favoriteIds.includes(rest.id)}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          2B. REGIONAL FOOD INTELLIGENCE & CATEGORIES ACROSS INDIA
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Regional Food Discovery
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Regional Specialties &amp; Dining Styles
              </h2>
              <p className="text-sm text-[var(--role-text-muted)] max-w-2xl">
                Explore authentic city specialties across India and filter verified restaurants by hospitality category.
              </p>
            </div>
            <Link to="/restaurants">
              <CrystalSecondaryButton rightIcon={<ArrowRight className="h-4 w-4" />}>
                Browse Directory
              </CrystalSecondaryButton>
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'Fine Dining',
              'Luxury Hotel Dining',
              'Family Restaurant',
              'Cafe & Bakery',
              'Resort Dining',
              'Traditional Regional',
            ].map((cat) => (
              <Link
                key={cat}
                to={`/restaurants?category=${encodeURIComponent(cat)}`}
                className="px-4 py-2 rounded-full crystal-glass text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/45 transition"
              >
                {cat}
              </Link>
            ))}
            <Link
              to="/restaurants?verified=true"
              className="px-4 py-2 rounded-full crystal-mocha-surface text-xs font-extrabold text-white"
            >
              Newly Verified
            </Link>
          </div>

          {regionalSpecialities.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {regionalSpecialities.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  to={`/restaurants?city=${encodeURIComponent(item.city === 'Delhi NCR' ? 'Delhi' : item.city)}&q=${encodeURIComponent(item.speciality_name)}`}
                  className="group crystal-glass rounded-3xl p-4 space-y-2 hover:border-[#6F4E37]/40 transition"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#6F4E37] dark:text-[#E6E0F0]">{item.city} · {item.state}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-[10px]">
                      {item.dietary === 'veg' ? 'Veg' : item.dietary === 'vegan' ? 'Vegan' : 'Non-Veg'}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] group-hover:text-[#6F4E37] dark:group-hover:text-[#E6E0F0]">
                    {item.speciality_name}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] line-clamp-2">
                    {item.description || `${item.cuisine_tag} specialty in ${item.city}.`}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          3. EXPLORE BY CUISINE
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Culinary Craft
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Explore by Cuisine
              </h2>
            </div>
            <p className="text-sm text-[var(--role-text-muted)]">
              From royal heritage handis to open-fire coastal seafood grills.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CUISINE_CARDS.map((cuisine) => (
              <Link
                key={cuisine.name}
                to={`/restaurants?cuisine=${encodeURIComponent(cuisine.query)}`}
                className="group relative aspect-[16/10] rounded-3xl overflow-hidden crystal-glass border border-white/70 dark:border-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]"
              >
                <LuxuryPicture
                  src={cuisine.image}
                  alt={`${cuisine.name} — ${cuisine.subtitle}`}
                  aspectRatio="auto"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="h-full w-full"
                  imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#21150F]/88 via-[#21150F]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{cuisine.name}</h3>
                    <p className="text-xs text-[#E5E4E2]/90 mt-0.5">{cuisine.subtitle}</p>
                  </div>
                  <span className="h-9 w-9 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 text-white inline-flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          4. POPULAR DINING DESTINATIONS
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Destination Guides
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Popular Dining Destinations
              </h2>
              <p className="text-sm text-[var(--role-text-muted)]">
                Browse celebrated neighborhoods and book tables across India’s culinary capitals.
              </p>
            </div>
            <Link to="/explore">
              <CrystalSecondaryButton rightIcon={<ArrowRight className="h-4 w-4" />}>
                All Destinations
              </CrystalSecondaryButton>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DINING_DESTINATIONS.map((dest) => {
              const cityCount = restaurants.filter(
                (r) => r.city.toLowerCase() === dest.city.toLowerCase()
              ).length;
              return (
                <Link
                  key={dest.city}
                  to={`/restaurants?city=${encodeURIComponent(dest.city)}`}
                  className="group crystal-glass crystal-glass-hover rounded-3xl p-3 flex items-center gap-4"
                >
                  <div className="h-24 w-24 rounded-2xl overflow-hidden shrink-0 bg-[#E5E4E2] dark:bg-[#2A201B]">
                    <img
                      src={dest.image}
                      alt={`${dest.city} — ${dest.tagline}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] group-hover:text-[#6F4E37] dark:group-hover:text-[#E6E0F0] transition-colors">
                        {dest.city}
                      </h3>
                      <span className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                        {cityCount > 0 ? `${cityCount} Venue${cityCount > 1 ? 's' : ''}` : 'Curated'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0] mt-0.5 truncate">
                      {dest.tagline}
                    </p>
                    <p className="text-xs text-[var(--role-text-muted)] mt-1 line-clamp-1">
                      {dest.venueNote}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Nearby Destination Discovery using an explicitly selected location */}
          <GlassCard
            variant="strong"
            className="p-5 sm:p-6 space-y-4"
            data-testid="home-nearby-discovery"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Nearby Destination Discovery · Explicit City Selector</span>
                </p>
                <h3 className="text-lg sm:text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Exploring from {nearbyDiscovery.selectedCity}
                </h3>
                <p className="text-xs text-[var(--role-text-muted)]">
                  Choose your departure or dining city to view local venues and nearby luxury getaway corridors.
                </p>
              </div>
              <div className="w-full md:w-60 shrink-0">
                <LiquidGlassSelect
                  label="Select Your Location"
                  value={nearbyCity}
                  onChange={setNearbyCity}
                  options={CITY_OPTIONS.filter((c) => c.value !== 'All Cities')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {nearbyDiscovery.nearbyCorridors.map((corridor) => (
                <Link
                  key={corridor.city}
                  to={
                    corridor.featuredHotelId
                      ? `/hotels/${corridor.featuredHotelId}`
                      : `/restaurants?city=${encodeURIComponent(corridor.city)}`
                  }
                  className="group rounded-2xl p-3.5 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 hover:border-[#6F4E37]/35 transition flex items-center gap-3.5"
                >
                  <div className="h-16 w-16 rounded-xl overflow-hidden shrink-0 bg-[#2C1E15]">
                    {corridor.heroImage && (
                      <img
                        src={corridor.heroImage}
                        alt={`${corridor.city} destination`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {corridor.city}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] line-clamp-1">
                      {corridor.travelNote}
                    </p>
                    <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                      {corridor.hotelCount > 0 ? `${corridor.hotelCount} Hotel · ` : ''}
                      {corridor.restaurantCount} Dining Room{corridor.restaurantCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </GlassCard>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          4B. CURATED DINING COLLECTIONS & SPECIAL OCCASIONS
         ===================================================================== */}
      <ScrollReveal>
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
          data-testid="home-curated-collections"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                Curated Dining Collections
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Handpicked Settings for Every Evening
              </h2>
            </div>
            <div className="overflow-x-auto no-scrollbar">
              <LiquidGlassTabs
                layoutGroupId="home-curated-collection-tabs"
                size="sm"
                activeId={activeCollectionId}
                onChange={setActiveCollectionId}
                tabs={CURATED_DINING_COLLECTIONS.map((col) => ({
                  id: col.id,
                  label: col.title,
                }))}
              />
            </div>
          </div>

          {curatedCollectionItems.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                No live collection matches yet
              </p>
              <p className="text-xs text-[var(--role-text-muted)] mt-1">
                Approved partner venues will populate each curated dining collection automatically.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {curatedCollectionItems.map((item) => (
                <RecommendationCard key={item.id} item={item} compact />
              ))}
            </div>
          )}

          {specialOccasionCards.length > 0 && (
          <div className="pt-4 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                  Special Occasion Recommendations
                </p>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Curated Matches for Milestones &amp; Executive Hosting
                </h3>
              </div>
              <Link
                to="/explore?tab=planner"
                className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Occasion Planner</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {specialOccasionCards.map((card) => (
                <Link key={card.id} to={card.detailRoute} className="group block">
                  <GlassCard variant="strong" interactive className="overflow-hidden h-full flex flex-col justify-between">
                    <div>
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#1D1510]">
                        <img
                          src={card.imageUrl}
                          alt={`${card.occasion} — ${card.venueName}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/85 via-transparent to-transparent" />
                        <p className="absolute bottom-2.5 left-3.5 right-3.5 text-xs font-extrabold text-white">
                          {card.occasion} · {card.city}
                        </p>
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {card.venueName}
                        </h4>
                        <p className="text-xs text-[var(--role-text-muted)] line-clamp-2 leading-relaxed">
                          {card.explanation}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      <span className="truncate">{card.priceLabel}</span>
                      <span className="shrink-0 inline-flex items-center gap-1 group-hover:underline">
                        {card.actionLabel}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </GlassCard>
                </Link>
              ))}
            </div>
          </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          5. SIGNATURE DINING EXPERIENCES
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Curated Moments
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Signature Dining Experiences
              </h2>
            </div>
            <Link to="/explore">
              <LiquidGlassButton rightIcon={<ArrowRight className="h-4 w-4" />}>
                Explore All Experiences
              </LiquidGlassButton>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {EXCLUSIVE_EXPERIENCES.map((exp) => (
              <GlassCard
                key={exp.id}
                interactive
                className="overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={exp.image}
                      alt={exp.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#21150F]/72 to-transparent" />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-xl bg-white/88 dark:bg-[#241A15]/90 backdrop-blur-md text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      {exp.guestsLabel}
                    </span>
                    <span className="absolute bottom-3 left-3 text-xs font-semibold text-white inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#E6E0F0]" />
                      {exp.city}
                    </span>
                  </div>
                  <div className="p-6 space-y-2">
                    <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {exp.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {exp.venueName}
                    </p>
                    <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
                      {exp.description}
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6 pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[var(--role-text-muted)]">Per guest</p>
                    <p className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                      {formatINR(exp.priceInr)}
                    </p>
                  </div>
                  <Link to={`/restaurant/${exp.venueId}#reserve`}>
                    <CrystalPrimaryButton size="sm">Reserve Experience</CrystalPrimaryButton>
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          6. SPECIAL OFFERS & PROMOTIONS
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Member Privileges
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Special Offers &amp; Promotions
              </h2>
            </div>
            <Link to="/offers">
              <CrystalSecondaryButton rightIcon={<ArrowRight className="h-4 w-4" />}>
                All Dining Offers
              </CrystalSecondaryButton>
            </Link>
          </div>

          {!isDemoModeEnabled() ? (
            platformOffers.filter((o) => o.status === 'active').length === 0 ? (
              <GlassCard className="p-8 text-center">
                <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Active restaurant dining privileges will appear here
                </p>
                <p className="text-xs text-[var(--role-text-muted)] mt-1">
                  Offers created in Owner Command Centre or Admin Network Centre sync here live.
                </p>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {platformOffers
                  .filter((o) => o.status === 'active')
                  .slice(0, 3)
                  .map((offer) => (
                    <GlassCard
                      key={offer.id}
                      variant="lavender"
                      interactive
                      className="p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl crystal-mocha-surface text-white text-xs font-bold">
                            <Tag className="h-3.5 w-3.5" />
                            {offer.discountLabel}
                          </span>
                          <span className="text-xs font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                            {offer.code}
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {offer.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                          {offer.restaurantScope}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-3">
                        <span className="text-xs text-[var(--role-text-muted)] inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {offer.validUntil}
                        </span>
                        <Link to="/offers">
                          <CrystalPrimaryButton size="sm">View Offer</CrystalPrimaryButton>
                        </Link>
                      </div>
                    </GlassCard>
                  ))}
              </div>
            )
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SPECIAL_OFFERS.map((offer) => (
              <GlassCard
                key={offer.id}
                variant="lavender"
                interactive
                className="p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl crystal-mocha-surface text-white text-xs font-bold">
                      <Tag className="h-3.5 w-3.5" />
                      {offer.discountLabel}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {offer.code}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {offer.title}
                  </h3>
                  <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {offer.restaurantName}
                  </p>
                  <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
                    {offer.subtitle}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--role-text-muted)] inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {offer.validUntil}
                  </span>
                  <Link to={`/restaurant/${offer.restaurantId}#reserve`}>
                    <CrystalPrimaryButton size="sm">Claim &amp; Book</CrystalPrimaryButton>
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          7. HOW RESTORA WORKS
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Effortless Hospitality
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
              How RESTORA Works
            </h2>
            <p className="text-sm text-[var(--role-text-muted)]">
              From discovering the right dining room to tracking your dishes straight from the
              kitchen, every step stays calm and transparent.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <GlassCard key={item.step} interactive className="p-6 space-y-4 relative">
                <div className="flex items-center justify-between">
                  <div className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-2xl font-extrabold text-[#6F4E37]/25 dark:text-[#E6E0F0]/25 font-mono tabular-nums">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          8. FEATURED DIGITAL MENUS (INTERACTIVE QR SHOWCASE)
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <GlassCard variant="strong" className="p-6 sm:p-10 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                  <QrCode className="h-3.5 w-3.5" />
                  Live Table Ordering Preview
                </p>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                  Featured Digital Menus
                </h2>
                <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
                  Preview live partner table menus before you arrive—complete with
                  dietary cues, chef specials, and one-tap QR kitchen ordering.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <LiquidGlassTabs
                  layoutGroupId="home-menu-tabs"
                  activeId={menuShowcaseTab}
                  onChange={(id) => setMenuShowcaseTab(id as typeof menuShowcaseTab)}
                  tabs={[
                    { id: 'all', label: 'All Dishes' },
                    { id: 'signature', label: 'Chef’s Signature' },
                    { id: 'veg', label: 'Vegetarian' },
                  ]}
                />
                <Link to="/menu">
                  <CrystalPrimaryButton
                    size="sm"
                    leftIcon={<QrCode className="h-3.5 w-3.5" />}
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Open Live Menu
                  </CrystalPrimaryButton>
                </Link>
              </div>
            </div>

            {showcasedDishes.length === 0 ? (
              <GlassCard className="p-8 text-center">
                <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Live digital menus will display once partner dishes are published
                </p>
                <p className="text-xs text-[var(--role-text-muted)] mt-1">
                  Open QR Digital Menu to scan or enter a live table token at a partner venue.
                </p>
              </GlassCard>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {showcasedDishes.map((dish) => (
                <div
                  key={dish.id}
                  className="group crystal-glass rounded-3xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#E5E4E2] dark:bg-[#2A201B]">
                      {dish.image_url ? (
                        <LuxuryPicture
                          src={dish.image_url}
                          alt={`${dish.name} — ${dish.description}`}
                          aspectRatio="4/3"
                          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                          imgClassName="transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-[#6F4E37]/20">
                          <Utensils className="h-7 w-7 text-[#6F4E37]" />
                        </div>
                      )}
                      {dish.is_featured && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-[#2C1E15]/80 text-white backdrop-blur-md text-[11px] font-bold">
                          Chef’s Signature
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] line-clamp-1">
                          {dish.name}
                        </h3>
                        <span className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                          {formatINR(dish.price_cents / 100)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--role-text-muted)] line-clamp-2 leading-relaxed">
                        {dish.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 flex items-center justify-between text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    <span className="capitalize">{dish.dietary.replace('_', '-')}</span>
                    <Link
                      to={`/restaurant/${dish.restaurant_id}`}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Order at table
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            )}
          </GlassCard>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          8A. ARCHITECTURAL SPACES, SEATING & CULINARY EDITORIAL ANTHOLOGY
         ===================================================================== */}
      <EditorialVisualShowcase
        eyebrow="RESTORA Visual Anthology"
        heading="Architectural Spaces, Bespoke Seating & Culinary Craft"
        subheading="Preview panoramic residences, cliffside infinity pools, candlelit botanical gardens, sculpted velvet banquettes, and chef’s degustation artistry across the RESTORA network."
        entries={HOME_EDITORIAL_COLLECTION}
        ctaLabel="Explore All Destinations"
        ctaHref="/explore"
      />

      {/* =====================================================================
          8B. RESTORA 5.0 UNIFIED INTELLIGENT HOSPITALITY NETWORK
         ===================================================================== */}
      <ScrollReveal>
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
          data-testid="restora-5-ecosystem-grid"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                One Connected Platform
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                The RESTORA Hospitality Ecosystem
              </h2>
              <p className="text-sm text-[var(--role-text-muted)] max-w-2xl">
                Eight unified modules connecting guest discovery, AI occasion planning, opt-in 3D
                seat selection, reservations, loyalty, live kitchen service, analytics, and
                multi-property governance.
              </p>
            </div>
            <Link to="/explore">
              <CrystalSecondaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Open Central Explore Hub
              </CrystalSecondaryButton>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {RESTORA_5_MODULES.map((mod) => (
              <Link
                key={mod.id}
                to={mod.primaryRoute}
                className="group crystal-glass crystal-glass-hover rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    <span>{mod.name}</span>
                    <span className="font-mono opacity-60 tabular-nums">{mod.code}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {mod.headline}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {mod.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] group-hover:underline">
                  <span>{mod.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* =====================================================================
          9. CUSTOMER TESTIMONIALS
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                {isDemoModeEnabled() ? 'Sample Diner Voices (Demo)' : 'Verified Guest Reviews'}
              </p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                Loved by Diners Across India
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
              <Star className="h-4 w-4 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
              <span>Real guest feedback from Supabase verified reviews</span>
            </div>
          </div>

          {reviews.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <p className="text-sm font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                No verified diner reviews submitted yet.
              </p>
              <p className="text-xs text-[var(--role-text-muted)] mt-1">
                Reviews appear here only from confirmed guest visits in Supabase.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((review) => (
              <GlassCard key={review.id} interactive className="p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-[#6F4E37] dark:text-[#E6E0F0]">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3.5 w-3.5 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]"
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>
                <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {review.author_name}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {new Date(review.created_at).toLocaleDateString('en-IN', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    <ChefHat className="h-3.5 w-3.5" />
                    {isDemoModeEnabled() ? 'Sample Guest Review' : 'Verified Diner'}
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
          )}
        </section>
      </ScrollReveal>

      {/* =====================================================================
          10. FINAL RESERVATION CTA & CULINARY DISPATCH NEWSLETTER
         ===================================================================== */}
      <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="crystal-mocha-surface rounded-[2rem] p-8 sm:p-12 text-[#F7F6F4] border border-white/25 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#E6E0F0]/22 blur-3xl"
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-[#E6E0F0]">
                  Reserve Your Evening
                </p>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Your perfect table is waiting tonight.
                </h2>
                <p className="text-sm text-[#E5E4E2]/90 max-w-xl leading-relaxed">
                  Book lakeside courtyards, heritage rooftops, and intimate chef counters in
                  seconds—or join the Culinary Dispatch for seasonal menu releases.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/restaurants"
                    className="h-11 px-5 rounded-2xl bg-[#F7F6F4] text-[#3B281B] font-bold text-sm inline-flex items-center gap-2 hover:bg-[#E6E0F0] transition-colors"
                  >
                    <span>Reserve a Table Now</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/direction"
                    className="h-11 px-5 rounded-2xl bg-white/14 hover:bg-white/22 border border-white/28 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Explore Direction Map</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-white/12 backdrop-blur-md border border-white/22 p-5 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#E6E0F0]">
                    Culinary Dispatch
                  </p>
                  <p className="text-xs text-[#E5E4E2]/85 leading-relaxed">
                    Early access to chef tastings, holiday reservations, and private dining offers.
                  </p>
                  {newsletterSubscribed ? (
                    <div className="rounded-2xl bg-white/15 border border-white/25 p-3.5 flex items-center gap-2.5 text-sm font-semibold">
                      <CheckCircle2 className="h-5 w-5 text-[#E6E0F0] shrink-0" />
                      <span>You’re on the guest list for seasonal previews.</span>
                    </div>
                  ) : (
                    <form onSubmit={handleNewsletterSubmit} className="space-y-2.5">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          value={newsletterEmail}
                          onChange={(e) => {
                            setNewsletterEmail(e.target.value);
                            setNewsletterError(null);
                          }}
                          placeholder="your.email@domain.com"
                          aria-label="Email address for RESTORA newsletter"
                          className="flex-1 h-11 px-4 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 text-sm text-white placeholder:text-white/70 focus:outline-none focus:ring-2 focus:ring-[#E6E0F0]"
                        />
                        <button
                          type="submit"
                          className="h-11 px-5 rounded-2xl bg-[#E6E0F0] text-[#3B281B] font-bold text-sm hover:bg-white transition-colors cursor-pointer shrink-0"
                        >
                          Subscribe
                        </button>
                      </div>
                      {newsletterError && (
                        <p className="text-xs font-medium text-[#FFDAD6]">{newsletterError}</p>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
};
