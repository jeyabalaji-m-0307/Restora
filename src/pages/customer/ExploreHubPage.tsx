import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Box,
  Building2,
  Calendar,
  Clock,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Star,
  Users,
  Utensils,
  Wine,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSelect,
  LiquidGlassSwitch,
  LiquidGlassTabs,
  type LiquidSelectOption,
} from '../../components/crystal';
import { CustomerTasteProfileCard } from '../../components/discovery/CustomerTasteProfileCard';
import { GlobalNetworkDiscoverySection } from '../../components/discovery/GlobalNetworkDiscoverySection';
import { LuxuryHotelCard } from '../../components/discovery/LuxuryHotelCard';
import { RecommendationCard } from '../../components/discovery/RecommendationCard';
import { RestaurantCard, useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { CULINARY_MEDIA, CUISINE_MEDIA } from '../../config/media';
import { formatINR } from '../../data/indianDemoData';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  buildNearbyDiscovery,
  buildPersonalizedRecommendations,
  buildSpecialOccasionCards,
  CURATED_DINING_COLLECTIONS,
  getCuratedCollectionItems,
} from '../../services/discovery/intelligentDiscoveryRules';
import {
  buildHospitalityDestinations,
  buildOccasionDiningPlan,
  computeNetworkOverviewMetrics,
  filterDiscoveryCatalog,
  getHotelLinkedRestaurants,
  OCCASION_METADATA,
} from '../../services/hospitalityNetwork/hospitalityNetworkRules';
import type {
  DiscoveryHubTab,
  OccasionKind,
} from '../../services/hospitalityNetwork/hospitalityNetworkTypes';
import { EXCLUSIVE_EXPERIENCES, mockPlatformService } from '../../services/mockPlatformService';

const CUISINE_COLLECTION = [
  {
    name: 'Chef’s Seasonal Tasting',
    subtitle: 'Stoneware degustation plates & saffron reductions',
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

const VALID_TABS: DiscoveryHubTab[] = [
  'all',
  'global',
  'destinations',
  'hotels',
  'restaurants',
  'cuisines',
  'experiences',
  'planner',
];

export const ExploreHubPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { layouts } = useVirtualDining();
  const { tasteProfile } = useRestora3Ecosystem();

  const initialTabParam = searchParams.get('tab') as DiscoveryHubTab | null;
  const [activeTab, setActiveTab] = useState<DiscoveryHubTab>(
    initialTabParam && VALID_TABS.includes(initialTabParam) ? initialTabParam : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [nearbyCity, setNearbyCity] = useState('Chennai');
  const [activeCollectionId, setActiveCollectionId] = useState(CURATED_DINING_COLLECTIONS[0].id);
  const { restaurants, hotels, favoriteIds, toggleFavorite } = useLiveCatalog();

  // RESTORA Intelligence Occasion Planner state
  const [occasion, setOccasion] = useState<OccasionKind>('romantic_anniversary');
  const [plannerCity, setPlannerCity] = useState('All Cities');
  const [plannerGuests, setPlannerGuests] = useState('2');
  const [plannerBudget, setPlannerBudget] = useState<'moderate' | 'fine' | 'ultra'>('fine');
  const [preferVirtualPreview, setPreferVirtualPreview] = useState(true);

  useEffect(() => {
    const param = searchParams.get('tab') as DiscoveryHubTab | null;
    if (param && VALID_TABS.includes(param)) {
      setActiveTab(param);
    }
  }, [searchParams]);

  const destinations = useMemo(
    () => buildHospitalityDestinations(hotels, restaurants, layouts),
    [hotels, layouts, restaurants]
  );

  const networkMetrics = useMemo(
    () => computeNetworkOverviewMetrics(hotels, restaurants, layouts),
    [hotels, layouts, restaurants]
  );

  const cityOptions = useMemo<LiquidSelectOption[]>(() => {
    return [
      {
        value: 'All Cities',
        label: 'All Destinations',
        badge: `${destinations.length} Cities`,
        icon: <MapPin className="h-3.5 w-3.5" />,
      },
      ...destinations.map((d) => ({
        value: d.city,
        label: d.city,
        description: d.regionLabel,
        badge: `${d.hotelCount + d.restaurantCount}`,
        icon: <MapPin className="h-3.5 w-3.5" />,
      })),
    ];
  }, [destinations]);

  const [hotelCuisineFilter, setHotelCuisineFilter] = useState('All');
  const [hotelPriceFilter, setHotelPriceFilter] = useState('All');
  const [hotelAmenityFilter, setHotelAmenityFilter] = useState('All');
  const [hotelOpenOnly, setHotelOpenOnly] = useState(false);
  const [hotelSortBy, setHotelSortBy] = useState<'relevance' | 'rating' | 'name'>('relevance');

  const baseFilteredHotels = useMemo(
    () => filterDiscoveryCatalog(hotels, searchQuery, selectedCity),
    [hotels, searchQuery, selectedCity]
  );

  const hotelCuisineOptions = useMemo(
    () =>
      Array.from(
        new Set(hotels.flatMap((h) => h.cuisines ?? []).map((c) => c.trim()).filter(Boolean))
      ).sort(),
    [hotels]
  );

  const hotelAmenityOptions = useMemo(
    () =>
      Array.from(
        new Set(hotels.flatMap((h) => h.amenities ?? []).map((a) => a.trim()).filter(Boolean))
      ).sort(),
    [hotels]
  );

  const filteredHotels = useMemo(() => {
    const list = baseFilteredHotels.filter((h) => {
      if (hotelCuisineFilter !== 'All' && !(h.cuisines ?? []).includes(hotelCuisineFilter)) {
        return false;
      }
      if (hotelPriceFilter !== 'All' && (h.priceRange || '') !== hotelPriceFilter) {
        return false;
      }
      if (hotelAmenityFilter !== 'All' && !(h.amenities ?? []).includes(hotelAmenityFilter)) {
        return false;
      }
      if (hotelOpenOnly && h.acceptingReservations === false) {
        return false;
      }
      return true;
    });
    if (hotelSortBy === 'rating') {
      return [...list].sort((a, b) => b.guestScore - a.guestScore);
    }
    if (hotelSortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [baseFilteredHotels, hotelAmenityFilter, hotelCuisineFilter, hotelOpenOnly, hotelPriceFilter, hotelSortBy]);

  const filteredRestaurants = useMemo(
    () => filterDiscoveryCatalog(restaurants, searchQuery, selectedCity),
    [restaurants, searchQuery, selectedCity]
  );

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return destinations.filter((dest) => {
      if (selectedCity !== 'All Cities' && dest.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return `${dest.city} ${dest.regionLabel} ${dest.headline}`.toLowerCase().includes(q);
    });
  }, [destinations, searchQuery, selectedCity]);

  const filteredExperiences = useMemo(() => {
    if (!isDemoModeEnabled()) return [];
    const q = searchQuery.trim().toLowerCase();
    return EXCLUSIVE_EXPERIENCES.filter((exp) => {
      if (selectedCity !== 'All Cities' && exp.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return `${exp.title} ${exp.city} ${exp.venueName} ${exp.description}`.toLowerCase().includes(q);
    });
  }, [searchQuery, selectedCity]);

  const personalizedRecommendations = useMemo(
    () => buildPersonalizedRecommendations(hotels, restaurants, tasteProfile, 6),
    [hotels, restaurants, tasteProfile]
  );

  const nearbyDiscovery = useMemo(
    () => buildNearbyDiscovery(nearbyCity, hotels, restaurants),
    [hotels, nearbyCity, restaurants]
  );

  const curatedCollectionItems = useMemo(
    () => getCuratedCollectionItems(activeCollectionId, hotels, restaurants),
    [activeCollectionId, hotels, restaurants]
  );

  const specialOccasionCards = useMemo(
    () => buildSpecialOccasionCards(hotels, restaurants),
    [hotels, restaurants]
  );

  const occasionPlan = useMemo(
    () =>
      buildOccasionDiningPlan(
        {
          occasion,
          city: plannerCity,
          partySize: Number(plannerGuests) || 2,
          budgetTier: plannerBudget,
          preferVirtualPreview,
        },
        hotels,
        restaurants,
        layouts
      ),
    [hotels, layouts, occasion, plannerBudget, plannerCity, plannerGuests, preferVirtualPreview, restaurants]
  );

  const handleTabChange = (nextTab: string) => {
    const typed = nextTab as DiscoveryHubTab;
    setActiveTab(typed);
    if (typed === 'all') {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ tab: typed }, { replace: true });
    }
  };

  const handleToggleFavorite = async (restaurantId: string) => {
    const next = await toggleFavorite(restaurantId);
    toast({
      title: next.includes(restaurantId) ? 'Saved to Favorites' : 'Removed from Favorites',
      variant: 'info',
    });
  };

  const showSection = (key: Exclude<DiscoveryHubTab, 'all'>) =>
    activeTab === 'all' || activeTab === key;

  return (
    <div
      className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12"
      data-testid="explore-discovery-hub"
    >
      {/* Editorial Discovery Hub Header */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" />
              <span>RESTORA · Central Discovery Hub</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
              Discover Destinations, Hotels &amp; Dining
            </h1>
            <p className="text-sm sm:text-base text-[var(--role-text-muted)] leading-relaxed">
              Navigate RESTORA’s global and Indian luxury hospitality network from one calm
              workspace—explore five-star hotels, international demonstration sanctuaries, curated
              dining rooms, intelligent occasion plans, and opt-in 3D architectural previews.
            </p>
          </div>

          {/* Clean Tabular Network Summary Strip */}
          <div className="crystal-glass-strong rounded-3xl px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 shrink-0">
            <div>
              <p className="text-[11px] font-semibold text-[var(--role-text-muted)]">Destinations</p>
              <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {networkMetrics.totalDestinations}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--role-text-muted)]">Luxury Hotels</p>
              <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {networkMetrics.totalHotels}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--role-text-muted)]">Restaurants</p>
              <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {networkMetrics.totalRestaurants}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[var(--role-text-muted)]">Open 3D Seats</p>
              <p className="text-xl font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                {networkMetrics.totalOpenSeats}
              </p>
            </div>
          </div>
        </div>

        {/* Unified Discovery Search + City Filter + Category Tabs */}
        <GlassCard variant="strong" className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-7 relative">
              <Search className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search destinations, luxury hotels, restaurants, cuisines..."
                aria-label="Search RESTORA discovery hub"
                data-testid="explore-search-input"
                className="w-full h-11 pl-11 pr-4 rounded-2xl bg-white/75 dark:bg-white/8 border border-[#6F4E37]/16 dark:border-white/15 text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[var(--role-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
              />
            </div>

            <div className="md:col-span-3">
              <LiquidGlassSelect
                ariaLabel="Filter discovery by destination city"
                value={selectedCity}
                options={cityOptions}
                onChange={setSelectedCity}
                searchable
                searchPlaceholder="Filter city..."
              />
            </div>

            <div className="md:col-span-2 flex justify-end">
              {(searchQuery || selectedCity !== 'All Cities') ? (
                <CrystalSecondaryButton
                  size="md"
                  className="w-full"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCity('All Cities');
                  }}
                >
                  Reset Filters
                </CrystalSecondaryButton>
              ) : (
                <Link to="/restaurants" className="w-full">
                  <CrystalPrimaryButton
                    size="md"
                    className="w-full"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Reserve Now
                  </CrystalPrimaryButton>
                </Link>
              )}
            </div>
          </div>

          <div className="max-w-full overflow-x-auto pb-0.5 no-scrollbar">
            <LiquidGlassTabs
              layoutGroupId="explore-hub-category-tabs"
              size="sm"
              activeId={activeTab}
              onChange={handleTabChange}
              tabs={[
                { id: 'all', label: 'All Discovery' },
                { id: 'global', label: 'Global Network' },
                { id: 'destinations', label: 'Destinations', count: filteredDestinations.length },
                { id: 'hotels', label: 'Hotels & Resorts', count: filteredHotels.length },
                { id: 'restaurants', label: 'Restaurants', count: filteredRestaurants.length },
                { id: 'cuisines', label: 'Cuisines', count: CUISINE_COLLECTION.length },
                { id: 'experiences', label: 'Experiences', count: filteredExperiences.length },
                { id: 'planner', label: 'Occasion Planner' },
              ]}
            />
          </div>
        </GlassCard>
      </section>

      {/* GLOBAL HOSPITALITY NETWORK EXPLORER */}
      {showSection('global') && (
        <GlobalNetworkDiscoverySection
          restaurants={restaurants}
          externalSearchQuery={searchQuery}
        />
      )}

      {/* 0. PERSONALIZED FOR YOU & CUSTOMER TASTE PROFILE */}
      {(activeTab === 'all' || activeTab === 'planner') && (
        <section className="space-y-6" data-testid="explore-personalized-section">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Personalized Discovery · Deterministic Local Recommendations</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Recommended Hotels &amp; Dining Rooms For You
              </h2>
            </div>
            <p className="text-xs text-[var(--role-text-muted)]">
              Updates immediately when you adjust your taste profile
            </p>
          </div>

          <CustomerTasteProfileCard defaultExpanded={activeTab === 'planner'} />

          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            data-testid="explore-personalized-grid"
          >
            {personalizedRecommendations.slice(0, activeTab === 'all' ? 3 : 6).map((item) => (
              <RecommendationCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* 1. RESTORA INTELLIGENCE — INTERACTIVE OCCASION PLANNER */}
      {showSection('planner') && (
        <section className="space-y-5" data-testid="explore-occasion-planner">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                <span>RESTORA Intelligence · Occasion Planner</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Tailor an Evening Across Hotels &amp; Dining Rooms
              </h2>
            </div>
            <p className="text-xs text-[var(--role-text-muted)]">
              Instant local recommendation engine · Zero waiting
            </p>
          </div>

          <GlassCard variant="lavender" className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-4">
              <LiquidGlassSelect
                label="Occasion"
                value={occasion}
                onChange={(val) => setOccasion(val as OccasionKind)}
                options={(Object.keys(OCCASION_METADATA) as OccasionKind[]).map((key) => ({
                  value: key,
                  label: OCCASION_METADATA[key].label,
                }))}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <LiquidGlassSelect
                  label="Preferred City"
                  value={plannerCity}
                  onChange={setPlannerCity}
                  options={cityOptions}
                />
                <LiquidGlassSelect
                  label="Party Size"
                  value={plannerGuests}
                  onChange={setPlannerGuests}
                  options={[
                    { value: '2', label: '2 Guests' },
                    { value: '4', label: '4 Guests' },
                    { value: '6', label: '6 Guests' },
                    { value: '8', label: '8 Guests' },
                    { value: '12', label: '12 Guests' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
                  Dining Budget Style
                </span>
                <LiquidGlassTabs
                  layoutGroupId="explore-planner-budget"
                  size="sm"
                  activeId={plannerBudget}
                  onChange={(v) => setPlannerBudget(v as 'moderate' | 'fine' | 'ultra')}
                  tabs={[
                    { id: 'moderate', label: 'Smart Luxury' },
                    { id: 'fine', label: 'Fine Dining' },
                    { id: 'ultra', label: 'Ultra-Bespoke' },
                  ]}
                />
              </div>

              <LiquidGlassSwitch
                checked={preferVirtualPreview}
                onChange={setPreferVirtualPreview}
                label="Include opt-in 3D seat preview"
                description="Show live individual chair availability inside the matched dining room."
              />
            </div>

            <div className="lg:col-span-7 crystal-glass-strong rounded-3xl overflow-hidden flex flex-col justify-between">
              {!occasionPlan ? (
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[240px] space-y-2">
                  <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Occasion Planner awaiting verified hotels &amp; restaurants
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)] max-w-md">
                    Once hospitality properties and approved dining venues are published in Supabase, RESTORA Intelligence matches bespoke occasion itineraries here.
                  </p>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative min-h-[210px] bg-[#1D1510]">
                  <img
                    src={occasionPlan.matchedHotel.heroImage}
                    alt={occasionPlan.matchedHotel.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A110C]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                    <p className="text-[11px] font-semibold text-[#E6E0F0]">
                      {occasionPlan.occasionLabel}
                    </p>
                    <p className="text-sm font-extrabold leading-tight">
                      {occasionPlan.matchedHotel.name}
                    </p>
                  </div>
                </div>

                <div className="sm:col-span-7 p-5 space-y-3.5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                          Matched Dining Itinerary
                        </p>
                        <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {occasionPlan.matchedRestaurant.name}
                        </h3>
                        <p className="text-xs text-[var(--role-text-muted)]">
                          {occasionPlan.matchedRestaurant.cuisine} · {occasionPlan.matchedRestaurant.city}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] uppercase tracking-wider text-[var(--role-text-muted)] font-bold">
                          Est. Total
                        </p>
                        <p className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                          {formatINR(occasionPlan.estimatedTotalInr)}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                          ~{formatINR(occasionPlan.estimatedPerGuestInr)} / guest
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed bg-[#E6E0F0]/55 dark:bg-white/6 rounded-2xl p-3">
                      <strong>Seating Recommendation:</strong> {occasionPlan.seatingGuidance}
                    </p>

                    <ul className="space-y-1 text-xs text-[var(--role-text-muted)]">
                      {occasionPlan.highlights.map((line) => (
                        <li key={line}>· {line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
                    <Link to={occasionPlan.hotelRoute}>
                      <CrystalSecondaryButton size="sm">Hotel Details</CrystalSecondaryButton>
                    </Link>
                    <Link to={occasionPlan.restaurantRoute}>
                      <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        View Restaurant &amp; Reserve
                      </CrystalPrimaryButton>
                    </Link>
                    {preferVirtualPreview && (
                      <Link
                        to={occasionPlan.virtualDiningRoute}
                        className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1 ml-auto"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>Explore in 3D</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              )}
            </div>
          </GlassCard>
        </section>
      )}

      {/* 2. DESTINATION NETWORK GUIDES + NEARBY EXPLICIT LOCATION DISCOVERY */}
      {showSection('destinations') && (
        <section className="space-y-6" data-testid="explore-destinations-section">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                RESTORA Discover · Destinations &amp; Regional Corridors
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Hospitality Destinations Across India
              </h2>
            </div>
            <div className="w-full sm:w-64">
              <LiquidGlassSelect
                label="Nearby Discovery From"
                value={nearbyCity}
                onChange={setNearbyCity}
                options={cityOptions.filter((o) => o.value !== 'All Cities')}
              />
            </div>
          </div>

          {/* Nearby corridor highlights for explicitly selected city */}
          <GlassCard variant="lavender" className="p-4 sm:p-5 space-y-3" data-testid="explore-nearby-corridors">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                Nearby Destinations &amp; Weekend Corridors from {nearbyDiscovery.selectedCity}
              </p>
              <span className="text-xs text-[var(--role-text-muted)] tabular-nums">
                {nearbyDiscovery.localHotels.length} local hotel{nearbyDiscovery.localHotels.length !== 1 ? 's' : ''} ·{' '}
                {nearbyDiscovery.localRestaurants.length} local dining room{nearbyDiscovery.localRestaurants.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {nearbyDiscovery.nearbyCorridors.map((corridor) => (
                <Link
                  key={corridor.city}
                  to={
                    corridor.featuredHotelId
                      ? `/hotels/${corridor.featuredHotelId}`
                      : `/restaurants?city=${encodeURIComponent(corridor.city)}`
                  }
                  className="p-3 rounded-2xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 hover:border-[#6F4E37]/35 transition flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {corridor.city}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                      {corridor.travelNote}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                </Link>
              ))}
            </div>
          </GlassCard>

          {filteredDestinations.length === 0 ? (
            <GlassCard className="p-8 text-center text-sm text-[var(--role-text-muted)]">
              No destinations match your current search filter.
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDestinations.map((dest) => (
                <GlassCard
                  key={dest.city}
                  variant="strong"
                  interactive
                  className="overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    <div className="relative aspect-[16/9] overflow-hidden bg-[#1D1510]">
                      {dest.heroImage && (
                        <img
                          src={dest.heroImage}
                          alt={`${dest.city} hospitality destination`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A110C]/85 via-[#1A110C]/20 to-transparent" />
                      <div className="absolute bottom-3.5 left-4 right-4 text-white flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#E6E0F0]">
                            {dest.regionLabel}
                          </p>
                          <h3 className="text-xl font-extrabold">{dest.city}</h3>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-[#E6E0F0] text-[#E6E0F0]" />
                          {dest.averageRating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 space-y-2">
                      <p className="text-xs text-[var(--role-text-muted)] line-clamp-2 leading-relaxed">
                        {dest.headline}
                      </p>
                      <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                        {dest.hotelCount > 0 ? `${dest.hotelCount} Luxury Hotel · ` : ''}
                        {dest.restaurantCount} Dining Venue{dest.restaurantCount !== 1 ? 's' : ''}
                        {dest.openSeatsCount > 0 ? ` · ${dest.openSeatsCount} open 3D seats` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-2">
                    {dest.primaryHotelId ? (
                      <Link
                        to={`/hotels/${dest.primaryHotelId}`}
                        className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                      >
                        Explore Hotel
                      </Link>
                    ) : (
                      <span className="text-xs text-[var(--role-text-muted)]">Dining Destination</span>
                    )}
                    <Link
                      to={`/restaurants?city=${encodeURIComponent(dest.city)}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] hover:text-[#6F4E37] dark:hover:text-[#E6E0F0]"
                    >
                      <span>View Venues</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. LUXURY HOTELS & RESORTS */}
      {showSection('hotels') && (
        <section className="space-y-5" data-testid="explore-hotels-section">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" />
                <span>Luxury Hotels &amp; Resorts</span>
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Flagship Properties &amp; Linked Dining Rooms
              </h2>
            </div>
            <p className="text-xs text-[var(--role-text-muted)]">
              Live published properties in Supabase with direct booking and Google Maps navigation
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <select
              value={hotelCuisineFilter}
              onChange={(e) => setHotelCuisineFilter(e.target.value)}
              aria-label="Filter hotels by cuisine"
              className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
            >
              <option value="All">Cuisine: All</option>
              {hotelCuisineOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={hotelPriceFilter}
              onChange={(e) => setHotelPriceFilter(e.target.value)}
              aria-label="Filter hotels by price range"
              className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
            >
              <option value="All">Price: All</option>
              <option value="₹">₹ Value</option>
              <option value="₹₹">₹₹ Moderate</option>
              <option value="₹₹₹">₹₹₹ Upscale</option>
              <option value="₹₹₹₹">₹₹₹₹ Luxury</option>
            </select>
            <select
              value={hotelAmenityFilter}
              onChange={(e) => setHotelAmenityFilter(e.target.value)}
              aria-label="Filter hotels by amenities"
              className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
            >
              <option value="All">Amenities: All</option>
              {hotelAmenityOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <select
              value={hotelSortBy}
              onChange={(e) => setHotelSortBy(e.target.value as 'relevance' | 'rating' | 'name')}
              aria-label="Sort hotels"
              className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="rating">Sort: Verified Rating</option>
              <option value="name">Sort: Name A–Z</option>
            </select>
            <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={hotelOpenOnly}
                onChange={(e) => setHotelOpenOnly(e.target.checked)}
              />
              Accepting Bookings
            </label>
          </div>

          {filteredHotels.length === 0 ? (
            <GlassCard className="p-8 text-center text-sm text-[var(--role-text-muted)]">
              {hotels.length === 0
                ? 'No verified partner hotels published in Supabase yet.'
                : 'No published hotels match your active filters.'}
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredHotels.map((hotel) => {
                const linkedVenues = getHotelLinkedRestaurants(hotel, restaurants, layouts);
                const openSeats = linkedVenues.reduce((sum, v) => sum + v.openVirtualSeats, 0);
                return (
                  <LuxuryHotelCard
                    key={hotel.id}
                    hotel={hotel}
                    associatedRestaurants={linkedVenues.map((v) => v.restaurant)}
                    openVirtualSeats={openSeats}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3B. CURATED DINING COLLECTIONS */}
      {(activeTab === 'all' || activeTab === 'restaurants' || activeTab === 'hotels') && (
        <section className="space-y-5" data-testid="explore-curated-collections">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                Curated Dining Collections
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Explore by Atmosphere &amp; Setting
              </h2>
            </div>
            <div className="overflow-x-auto no-scrollbar">
              <LiquidGlassTabs
                layoutGroupId="explore-curated-collections-tabs"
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {curatedCollectionItems.map((item) => (
              <RecommendationCard key={item.id} item={item} compact />
            ))}
          </div>
        </section>
      )}

      {/* 4. CURATED RESTAURANTS */}
      {showSection('restaurants') && (
        <section className="space-y-5" data-testid="explore-restaurants-section">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Signature Dining Rooms
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Curated Restaurants Ready to Reserve
              </h2>
            </div>
            <Link to="/restaurants">
              <CrystalSecondaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Full Restaurant Directory
              </CrystalSecondaryButton>
            </Link>
          </div>

          {filteredRestaurants.length === 0 ? (
            <GlassCard className="p-8 text-center text-sm text-[var(--role-text-muted)]">
              No restaurants match your current filter.
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRestaurants.slice(0, activeTab === 'all' ? 3 : 12).map((rest) => (
                <RestaurantCard
                  key={rest.id}
                  restaurant={rest}
                  isFavorite={favoriteIds.includes(rest.id)}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. CUISINES COLLECTION */}
      {showSection('cuisines') && (
        <section className="space-y-5" data-testid="explore-cuisines-section">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Culinary Heritage
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Explore by Cuisine
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CUISINE_COLLECTION.map((cuisine) => (
              <Link
                key={cuisine.name}
                to={`/restaurants?cuisine=${encodeURIComponent(cuisine.query)}`}
                className="group relative aspect-[16/10] rounded-3xl overflow-hidden crystal-glass border border-white/70 dark:border-white/15"
              >
                <img
                  src={cuisine.image}
                  alt={cuisine.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#21150F]/88 via-[#21150F]/28 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{cuisine.name}</h3>
                    <p className="text-xs text-[#E5E4E2]/90 mt-0.5">{cuisine.subtitle}</p>
                  </div>
                  <span className="h-9 w-9 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 text-white inline-flex items-center justify-center shrink-0">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. SIGNATURE EXPERIENCES & HOSPITALITY SERVICES */}
      {showSection('experiences') && (
        <section className="space-y-6" data-testid="explore-experiences-section">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Curated Hospitality Programs
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Signature Experiences &amp; Guest Services
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/rewards" className="group">
              <GlassCard variant="lavender" interactive className="p-5 h-full flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center">
                    <Award className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    RESTORA Rewards
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    Earn loyalty points on bookings and redeem privileges across partner properties.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] group-hover:underline">
                  Open Loyalty Wallet →
                </span>
              </GlassCard>
            </Link>

            <Link to="/waitlist" className="group">
              <GlassCard variant="strong" interactive className="p-5 h-full flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center">
                    <Clock className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Smart Waitlist
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    Join live floor queues with estimated wait countdowns and table-ready alerts.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] group-hover:underline">
                  Join Live Waitlist →
                </span>
              </GlassCard>
            </Link>

            <Link to="/private-dining" className="group">
              <GlassCard variant="strong" interactive className="p-5 h-full flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center">
                    <Wine className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Private Dining Salons
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    Reserve bespoke suites for executive dinners, proposals, and family milestones.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] group-hover:underline">
                  Plan Private Event →
                </span>
              </GlassCard>
            </Link>

            <Link to="/group-dining" className="group">
              <GlassCard variant="strong" interactive className="p-5 h-full flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center">
                    <Users className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Group Dining Planner
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    Shortlist venues, vote with friends, and calculate split per-person estimates.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] group-hover:underline">
                  Coordinate Group →
                </span>
              </GlassCard>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredExperiences.map((exp) => (
              <GlassCard key={exp.id} variant="strong" interactive className="overflow-hidden flex flex-col justify-between">
                <div>
                  <img src={exp.image} alt={exp.title} className="h-48 w-full object-cover" loading="lazy" />
                  <div className="p-5 space-y-2">
                    <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {exp.city} · {exp.guestsLabel}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {exp.title}
                    </h3>
                    <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                      {exp.description}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                    {formatINR(exp.priceInr)} / guest
                  </span>
                  <Link to={`/restaurant/${exp.venueId}#reserve`}>
                    <CrystalPrimaryButton size="sm">Reserve</CrystalPrimaryButton>
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>

          {/* Special Occasion Highlights */}
          <div className="space-y-4 pt-2" data-testid="explore-special-occasions">
            <h3 className="text-lg sm:text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Special Occasion Recommendations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {specialOccasionCards.map((card) => (
                <Link key={card.id} to={card.detailRoute} className="group block">
                  <GlassCard variant="strong" interactive className="overflow-hidden h-full flex flex-col justify-between">
                    <div>
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#1D1510]">
                        <img
                          src={card.imageUrl}
                          alt={`${card.occasion} at ${card.venueName}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/85 via-transparent to-transparent" />
                        <p className="absolute bottom-2.5 left-3 right-3 text-xs font-extrabold text-white">
                          {card.occasion} · {card.city}
                        </p>
                      </div>
                      <div className="p-4 space-y-1">
                        <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {card.venueName}
                        </h4>
                        <p className="text-xs text-[var(--role-text-muted)] line-clamp-2">
                          {card.explanation}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      <span className="truncate">{card.priceLabel}</span>
                      <span className="shrink-0 group-hover:underline">{card.actionLabel} →</span>
                    </div>
                  </GlassCard>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. OPT-IN 3D VIRTUAL EXPLORATION SHOWCASE (EXPLICIT ENTRY POINT ONLY) */}
      {(activeTab === 'all' || activeTab === 'hotels' || activeTab === 'restaurants') && (
        <section data-testid="explore-optional-virtual-section">
          <GlassCard variant="strong" className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                  <Box className="h-3.5 w-3.5" />
                  <span>RESTORA Experience · Optional 3D Walkthrough</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Preview Dining Rooms in Interactive 3D When You’re Ready
                </h2>
                <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
                  Want to inspect sightlines, lighting mood, or exact individual chairs before you
                  confirm? Launch any dining room’s interactive 3D and WebXR-ready space on demand.
                </p>
              </div>
              <Link to="/restaurants">
                <CrystalSecondaryButton size="sm" leftIcon={<Calendar className="h-3.5 w-3.5" />}>
                  Standard 2D Reservations
                </CrystalSecondaryButton>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {hotels.map((hotel) => {
                const linked = getHotelLinkedRestaurants(hotel, restaurants, layouts);
                const primary = linked[0];
                if (!primary) return null;
                return (
                  <div
                    key={hotel.id}
                    className="rounded-3xl p-4 bg-white/70 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {hotel.city} · {hotel.name}
                      </p>
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {primary.restaurant.name}
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)] tabular-nums">
                        {primary.openVirtualSeats} of {primary.totalVirtualSeats} individual seats open
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                      <Link
                        to={`/restaurant/${primary.restaurant.id}`}
                        className="text-xs font-semibold text-[var(--role-text-muted)] hover:text-[#6F4E37] dark:hover:text-[#E6E0F0]"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/virtual-dining/${primary.restaurant.id}`}
                        data-testid={`explore-3d-btn-${primary.restaurant.id}`}
                      >
                        <CrystalPrimaryButton size="sm" leftIcon={<Box className="h-3.5 w-3.5" />}>
                          Explore in 3D
                        </CrystalPrimaryButton>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </section>
      )}
    </div>
  );
};
