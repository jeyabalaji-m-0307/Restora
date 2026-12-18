import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  ArrowUpDown,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitCompare,
  History,
  IndianRupee,
  Leaf,
  MapPin,
  Sparkles,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  FloatingGlassIconButton,
  GlassCard,
  GlassModal,
  LiquidGlassFilterPanel,
  LiquidGlassMultiSelect,
  LiquidGlassSearchSuggestions,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
  type LiquidSelectOption,
  type SearchSuggestionItem,
} from '../components/crystal';
import { RestaurantCard, useToast } from '../components/ui';
import {
  INDIAN_DISCOVERY_LOCATIONS,
  searchIndianLocations,
} from '../data/indianLocationsData';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { isDemoModeEnabled } from '../config/environment';
import { filterRestaurants } from '../lib/restaurantFilters';
import {
  clearRecentSearches,
  pushRecentSearch,
  readRecentSearches,
} from '../lib/searchHistory';
import {
  buildRestaurantComparison,
  computeTasteMatchScore,
} from '../services/restora3/restora3Rules';

const CUISINE_OPTIONS: LiquidSelectOption[] = [
  { value: 'All Cuisines', label: 'All Cuisines', icon: <Utensils className="h-3.5 w-3.5" /> },
  { value: 'Rajasthani', label: 'Rajasthani Royal', description: 'Heritage palace feasts' },
  { value: 'North Indian', label: 'North Indian & Tandoor', description: 'Live charcoal sigri' },
  { value: 'Coastal', label: 'Coastal Goan & Seafood', description: 'Konkani seafront decks' },
  { value: 'South Indian', label: 'South Indian Thali', description: 'Banana-leaf dining' },
  { value: 'Mughlai', label: 'Mughlai & Awadhi', description: 'Saffron dum handis' },
  { value: 'Modern Indian', label: 'Modern Indian', description: 'Chef degustation' },
  { value: 'Kerala', label: 'Kerala & Malabar', description: 'Spice wharf grills' },
];

const CITY_OPTIONS: LiquidSelectOption[] = [
  { value: 'All Cities', label: 'All Locations', icon: <MapPin className="h-3.5 w-3.5" /> },
  { value: 'Chennai', label: 'Chennai', description: 'Tamil Nadu' },
  { value: 'Coimbatore', label: 'Coimbatore', description: 'Tamil Nadu' },
  { value: 'Madurai', label: 'Madurai', description: 'Tamil Nadu' },
  { value: 'Tiruchirappalli', label: 'Tiruchirappalli', description: 'Tamil Nadu' },
  { value: 'Tirunelveli', label: 'Tirunelveli', description: 'Tamil Nadu' },
  { value: 'Thoothukudi', label: 'Thoothukudi', description: 'Tamil Nadu' },
  { value: 'Bengaluru', label: 'Bengaluru', description: 'Karnataka' },
  { value: 'Kochi', label: 'Kochi', description: 'Kerala' },
  { value: 'Hyderabad', label: 'Hyderabad', description: 'Telangana' },
  { value: 'Mumbai', label: 'Mumbai', description: 'Maharashtra' },
  { value: 'Goa', label: 'Goa', badge: 'Beachside' },
  { value: 'Delhi', label: 'New Delhi', description: 'Delhi NCR' },
  { value: 'Jaipur', label: 'Jaipur', badge: 'Rooftop' },
  { value: 'Kolkata', label: 'Kolkata', description: 'West Bengal' },
  { value: 'Udaipur', label: 'Udaipur', badge: 'Lakefront' },
];

const RATING_OPTIONS: LiquidSelectOption[] = [
  { value: '0', label: 'Any Rating', icon: <Star className="h-3.5 w-3.5" /> },
  { value: '4.5', label: '4.5+ Stars' },
  { value: '4.7', label: '4.7+ Stars' },
  { value: '4.8', label: '4.8+ Stars', badge: 'Top' },
  { value: '4.9', label: '4.9+ Stars', badge: 'Elite' },
];

const PRICE_OPTIONS: LiquidSelectOption[] = [
  { value: '0', label: 'Any Price', icon: <IndianRupee className="h-3.5 w-3.5" /> },
  { value: '2', label: '₹₹ · Casual Fine' },
  { value: '3', label: '₹₹₹ · Upscale' },
  { value: '4', label: '₹₹₹₹ · Luxury' },
];

const SORT_OPTIONS: LiquidSelectOption[] = [
  { value: 'popular', label: 'Most Popular', icon: <ArrowUpDown className="h-3.5 w-3.5" /> },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'recent', label: 'Recently Added & Verified' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
];

const CATEGORY_TABS = [
  'All Categories',
  'Fine Dining',
  'Luxury Hotel Dining',
  'Family Restaurant',
  'Cafe & Bakery',
  'Resort Dining',
  'Traditional Regional',
] as const;

const FEATURE_OPTIONS: LiquidSelectOption[] = [
  { value: 'veg', label: 'Vegetarian Options', description: 'Dedicated vegetarian & thali menus' },
  { value: 'available', label: 'Tables Available', description: 'Instant table reservations open' },
  { value: 'openNow', label: 'Open Now', description: 'Currently serving guests' },
];

export const RestaurantsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    tasteProfile,
    recentlyViewedIds,
    compareIds,
    accessibility,
    recordRestaurantView,
    toggleCompareRestaurant,
    clearCompare,
  } = useRestora3Ecosystem();
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [stepFreeOnly, setStepFreeOnly] = useState(accessibility.stepFreeOnly);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [cuisine, setCuisine] = useState(searchParams.get('cuisine') ?? 'All Cuisines');
  const [category, setCategory] = useState(searchParams.get('category') ?? 'All Categories');
  const [location, setLocation] = useState(searchParams.get('city') ?? 'All Cities');
  const [minRating, setMinRating] = useState(searchParams.get('rating') ?? '0');
  const [priceTier, setPriceTier] = useState(searchParams.get('price') ?? '0');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified') === 'true');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(() => {
    const initial: string[] = [];
    if (searchParams.get('veg') === 'true') initial.push('veg');
    if (searchParams.get('available') === 'true') initial.push('available');
    if (searchParams.get('openNow') === 'true') initial.push('openNow');
    return initial;
  });
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'price_low' | 'price_high' | 'recent'>('popular');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const {
    restaurants: allApproved,
    hotels: allHotels,
    menuItems,
    regionalSpecialities,
    favoriteIds,
    loading: catalogLoading,
    toggleFavorite,
  } = useLiveCatalog();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 180);
    return () => window.clearTimeout(t);
  }, []);

  const tastePicks = useMemo(() => {
    return allApproved
      .map((venue) => ({
        venue,
        match: computeTasteMatchScore(venue, tasteProfile),
      }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [allApproved, tasteProfile]);

  const recentlyViewedVenues = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => allApproved.find((r) => r.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r)),
    [allApproved, recentlyViewedIds]
  );

  const comparedRestaurants = useMemo(
    () => allApproved.filter((r) => compareIds.includes(r.id)).slice(0, 3),
    [allApproved, compareIds]
  );

  const comparisonData = useMemo(
    () => buildRestaurantComparison(comparedRestaurants),
    [comparedRestaurants]
  );

  const spotlightVenues = useMemo(
    () => [...allApproved].sort((a, b) => (b.rating_avg ?? 0) - (a.rating_avg ?? 0)).slice(0, 5),
    [allApproved]
  );

  const scrollGallery = (direction: 'left' | 'right') => {
    const el = galleryRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -360 : 360;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const searchSuggestions = useMemo<SearchSuggestionItem[]>(() => {
    const venueSugs: SearchSuggestionItem[] = allApproved.map((r) => ({
      id: `sr-${r.id}`,
      label: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      category: 'restaurant',
      value: r.name,
    }));
    const hotelSugs: SearchSuggestionItem[] = allHotels.map((h) => ({
      id: `sh-${h.id}`,
      label: h.name,
      subtitle: `${h.propertyCategory} · ${h.city}`,
      category: 'restaurant',
      value: h.name,
    }));
    const locSugs: SearchSuggestionItem[] = INDIAN_DISCOVERY_LOCATIONS.map((loc) => ({
      id: `loc-${loc.id}`,
      label: `${loc.city}, ${loc.state}`,
      subtitle: `${loc.localities.slice(0, 2).join(', ')} · PIN ${loc.pinCodes[0]}`,
      category: 'location',
      value: loc.city === 'New Delhi' ? 'Delhi' : loc.city,
    }));
    return [...venueSugs, ...hotelSugs, ...locSugs];
  }, [allApproved, allHotels]);

  const matchingIndianLocations = useMemo(
    () => searchIndianLocations(query || (location === 'All Cities' ? '' : location)),
    [location, query]
  );

  const vegetarianOnly = selectedFeatures.includes('veg');
  const availableOnly = selectedFeatures.includes('available');
  const openNowOnly = selectedFeatures.includes('openNow');

  const toggleFeature = (key: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const matchingDishRestaurantIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return undefined;
    const ids = new Set<string>();
    for (const item of menuItems) {
      if (
        item.name.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q)
      ) {
        ids.add(item.restaurant_id);
      }
    }
    return ids;
  }, [menuItems, query]);

  const visibleRegionalFoods = useMemo(() => {
    if (regionalSpecialities.length === 0) return [];
    if (location !== 'All Cities') {
      const cityLower = location.toLowerCase();
      const cityMatches = regionalSpecialities.filter((item) =>
        item.city.toLowerCase().includes(cityLower)
      );
      if (cityMatches.length > 0) return cityMatches.slice(0, 6);
    }
    return regionalSpecialities.slice(0, 8);
  }, [location, regionalSpecialities]);

  const filtered = useMemo(() => {
    const base = filterRestaurants(allApproved, {
      query,
      cuisine,
      location,
      category,
      minRating: Number(minRating) || 0,
      priceTier: Number(priceTier) || null,
      vegetarianOnly,
      availableOnly,
      openNowOnly,
      verifiedOnly,
      matchingDishRestaurantIds,
      sortBy,
    });
    return stepFreeOnly ? base.filter((r) => r.price_tier >= 2) : base;
  }, [
    allApproved,
    query,
    cuisine,
    location,
    category,
    minRating,
    priceTier,
    vegetarianOnly,
    availableOnly,
    openNowOnly,
    verifiedOnly,
    matchingDishRestaurantIds,
    sortBy,
    stepFreeOnly,
  ]);

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (cuisine !== 'All Cuisines' ? 1 : 0) +
    (category !== 'All Categories' ? 1 : 0) +
    (location !== 'All Cities' ? 1 : 0) +
    (minRating !== '0' ? 1 : 0) +
    (priceTier !== '0' ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (stepFreeOnly ? 1 : 0) +
    selectedFeatures.length;

  const resetFilters = () => {
    setQuery('');
    setCuisine('All Cuisines');
    setCategory('All Categories');
    setLocation('All Cities');
    setMinRating('0');
    setPriceTier('0');
    setVerifiedOnly(false);
    setSelectedFeatures([]);
    setStepFreeOnly(false);
    setSortBy('popular');
    setSearchParams({});
  };

  const handleApplyFilters = () => {
    toast({
      title: 'Filters updated',
      description: `Showing ${filtered.length} matching restaurants.`,
      variant: 'info',
    });
  };

  const handleToggleFavorite = async (restaurantId: string) => {
    const next = await toggleFavorite(restaurantId);
    toast({
      title: next.includes(restaurantId) ? 'Saved to Favorites' : 'Removed from Favorites',
      variant: 'info',
    });
  };

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Curated Discovery Marketplace · RESTORA
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Discover Restaurants
          </h1>
          <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
            Filter verified dining rooms by cuisine, city, rating, price range, step-free
            accessibility, and AI Taste Profile compatibility.
          </p>
        </div>

        <div className="w-full lg:w-[420px] space-y-2.5">
          <LiquidGlassSearchSuggestions
            value={query}
            onChange={(val) => setQuery(val)}
            suggestions={searchSuggestions}
            placeholder="Search by State, City, Locality, PIN code, Hotel or Restaurant..."
            onSelectSuggestion={(item) => {
              setRecentSearches((prev) => pushRecentSearch(item.label, prev));
              if (item.category === 'location') {
                setLocation(item.value);
                setQuery('');
              } else if (item.category === 'restaurant') {
                const match = allApproved.find((r) => r.name === item.label);
                if (match) {
                  recordRestaurantView(match.id);
                  navigate(`/restaurant/${match.id}`);
                  return;
                }
                const hotelMatch = allHotels.find((h) => h.name === item.label);
                if (hotelMatch) {
                  navigate(`/hotels/${hotelMatch.id}`);
                }
              }
            }}
          />
          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--role-text-muted)]">
                <History className="h-3 w-3" aria-hidden="true" />
                Recent:
              </span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="px-2.5 py-0.5 rounded-full crystal-glass text-[11px] font-semibold text-[#4A3323] dark:text-[#E6E0F0] hover:border-[#6F4E37]/40 cursor-pointer"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRecentSearches(clearRecentSearches())}
                className="px-2 py-0.5 text-[10px] font-bold text-[var(--role-text-muted)] hover:text-[#6F4E37] dark:hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link to="/group-dining">
              <CrystalSecondaryButton size="sm" leftIcon={<Users className="h-3.5 w-3.5" />}>
                Group Dining Planner
              </CrystalSecondaryButton>
            </Link>
            <CrystalSecondaryButton
              size="sm"
              data-testid="open-compare-modal-btn"
              onClick={() => setCompareOpen(true)}
              leftIcon={<GitCompare className="h-3.5 w-3.5" />}
            >
              Compare ({compareIds.length}/3)
            </CrystalSecondaryButton>
          </div>
        </div>
      </div>

      {/* Indian City, Locality & PIN Code Discovery Directory */}
      <GlassCard variant="strong" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Indian Location Discovery · State, City, Locality &amp; PIN Code
            </p>
            <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Indian Cities, Districts, Localities &amp; PIN Codes
            </h2>
          </div>
          {location !== 'All Cities' && (
            <CrystalSecondaryButton size="sm" onClick={() => setLocation('All Cities')}>
              Show All Cities
            </CrystalSecondaryButton>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {matchingIndianLocations.map((loc) => {
            const filterVal = loc.city === 'New Delhi' ? 'Delhi' : loc.city;
            const isSelected = location.toLowerCase() === filterVal.toLowerCase();
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  if (loc.featuredVenueId) {
                    navigate(`/restaurant/${loc.featuredVenueId}?tab=maps`);
                  } else {
                    setLocation(filterVal);
                  }
                }}
                className={`px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'crystal-mocha-surface text-white border-white/25'
                    : 'bg-white/70 dark:bg-white/6 border-[#6F4E37]/14 hover:border-[#6F4E37]/40 text-[#2C1E15] dark:text-[#F4F1F8]'
                }`}
              >
                <p className="text-xs font-extrabold">{loc.city}</p>
                <p
                  className={`text-[10px] ${
                    isSelected ? 'text-[#E6E0F0]' : 'text-[var(--role-text-muted)]'
                  }`}
                >
                  {loc.state} · {loc.localities[0]} · {loc.pinCodes[0]}
                </p>
              </button>
            );
          })}
        </div>

        {visibleRegionalFoods.length > 0 && (
          <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Regional Food Intelligence {location !== 'All Cities' ? `· ${location}` : '· Signature Dishes Across India'}
            </p>
            <div className="flex flex-wrap gap-2">
              {visibleRegionalFoods.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => {
                    const targetCity = food.city === 'Delhi NCR' ? 'Delhi' : food.city;
                    setLocation(targetCity);
                    setQuery(food.speciality_name);
                    setRecentSearches((prev) => pushRecentSearch(food.speciality_name, prev));
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/75 dark:bg-white/8 border border-[#6F4E37]/15 dark:border-white/15 text-[11px] font-bold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/45 transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Utensils className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span>{food.speciality_name}</span>
                  <span className="text-[10px] font-medium text-[var(--role-text-muted)]">· {food.city}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Personalized AI Taste Profile Strip */}
      <GlassCard
        variant="strong"
        data-testid="taste-profile-recommendations"
        className="p-5 space-y-4 border border-[#6F4E37]/16 dark:border-white/12"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {isDemoModeEnabled()
                ? 'Matched To Your AI Taste Profile (Preview)'
                : 'Matched To Your Dining Taste Profile'}
            </p>
            <h2 className="text-base sm:text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
              Top Dining Picks for {tasteProfile.ambience} ambience · {tasteProfile.spicePreference} spice
            </h2>
          </div>
          <Link
            to="/profile/taste-profile"
            className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Tune Taste Profile →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {tastePicks.map(({ venue, match }) => (
            <Link
              key={venue.id}
              to={`/restaurant/${venue.id}`}
              onClick={() => recordRestaurantView(venue.id)}
              className="group rounded-2xl p-3.5 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/40 transition flex items-center gap-3"
            >
              {venue.cover_image_url && (
                <img
                  src={venue.cover_image_url}
                  alt={venue.name}
                  className="h-16 w-16 rounded-xl object-cover shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {venue.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold crystal-mocha-surface text-white tabular-nums shrink-0">
                    {match.score}% Match
                  </span>
                </div>
                <p className="text-[11px] text-[var(--role-text-muted)] truncate mt-0.5">
                  {venue.city} · {venue.cuisine}
                </p>
                <p className="text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] truncate mt-1">
                  {match.reasons.join(' · ')}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {recentlyViewedVenues.length > 0 && (
          <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--role-text-muted)]">
              <History className="h-3.5 w-3.5" />
              Recently Viewed:
            </span>
            {recentlyViewedVenues.slice(0, 4).map((rv) => (
              <Link
                key={rv.id}
                to={`/restaurant/${rv.id}`}
                className="px-2.5 py-1 rounded-full bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#6F4E37] hover:text-white transition"
              >
                {rv.name}
              </Link>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Smooth Horizontal Curated Discovery Gallery */}
      <section aria-label="Curated restaurant spotlight" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Editor’s Spotlight
            </p>
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Trending Dining Rooms
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <FloatingGlassIconButton
              label="Scroll spotlight left"
              onClick={() => scrollGallery('left')}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </FloatingGlassIconButton>
            <FloatingGlassIconButton
              label="Scroll spotlight right"
              onClick={() => scrollGallery('right')}
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </FloatingGlassIconButton>
          </div>
        </div>

        <div
          ref={galleryRef}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {spotlightVenues.map((venue) => (
            <Link
              key={venue.id}
              to={`/restaurant/${venue.id}`}
              className="group relative snap-start shrink-0 w-[300px] sm:w-[360px] aspect-[16/10] rounded-3xl overflow-hidden crystal-glass border border-white/70 dark:border-white/15"
            >
              {venue.cover_image_url && (
                <img
                  src={venue.cover_image_url}
                  alt={venue.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1E130D]/90 via-[#1E130D]/28 to-transparent" />
              <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/88 dark:bg-[#241A15]/90 backdrop-blur-md text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
                <span>{Number(venue.rating_avg ?? 4.8).toFixed(1)}</span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#E6E0F0] truncate">
                    {venue.city} · {venue.cuisine}
                  </p>
                  <h3 className="text-base font-extrabold text-white truncate">{venue.name}</h3>
                </div>
                <span className="h-8 w-8 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white inline-flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Liquid Crystal Filter Panel (All 7 Filters + MultiSelect + Selection Chips) */}
      <LiquidGlassFilterPanel
        title="Refine Selection"
        activeCount={activeFilterCount}
        resultSummary={`Showing ${filtered.length} of ${allApproved.length} restaurants`}
        onClearAll={resetFilters}
        onApply={handleApplyFilters}
        chipsSlot={
          <>
            <LiquidGlassSelectionChip
              label="Vegetarian Options"
              icon={<Leaf className="h-3.5 w-3.5" />}
              selected={vegetarianOnly}
              onClick={() => toggleFeature('veg')}
            />
            <LiquidGlassSelectionChip
              label="Tables Available"
              icon={<CalendarCheck className="h-3.5 w-3.5" />}
              selected={availableOnly}
              onClick={() => toggleFeature('available')}
            />
            <LiquidGlassSelectionChip
              label="Open Now"
              icon={<Clock className="h-3.5 w-3.5" />}
              selected={openNowOnly}
              onClick={() => toggleFeature('openNow')}
            />
            <LiquidGlassSelectionChip
              label="Top Rated 4.8+"
              icon={<Star className="h-3.5 w-3.5" />}
              selected={minRating === '4.8'}
              onClick={() => setMinRating((r) => (r === '4.8' ? '0' : '4.8'))}
            />
            <LiquidGlassSelectionChip
              label="Step-Free Access"
              icon={<Accessibility className="h-3.5 w-3.5" />}
              selected={stepFreeOnly}
              onClick={() => setStepFreeOnly((v) => !v)}
            />
            <LiquidGlassSelectionChip
              label="Verified Partners"
              icon={<Check className="h-3.5 w-3.5" />}
              selected={verifiedOnly}
              onClick={() => setVerifiedOnly((v) => !v)}
            />
            {CATEGORY_TABS.filter((c) => c !== 'All Categories').map((cat) => (
              <LiquidGlassSelectionChip
                key={cat}
                label={cat}
                selected={category === cat}
                onClick={() => setCategory((prev) => (prev === cat ? 'All Categories' : cat))}
              />
            ))}
            {cuisine !== 'All Cuisines' && (
              <LiquidGlassSelectionChip
                label={cuisine}
                selected
                onRemove={() => setCuisine('All Cuisines')}
              />
            )}
            {location !== 'All Cities' && (
              <LiquidGlassSelectionChip
                label={location}
                icon={<MapPin className="h-3 w-3" />}
                selected
                onRemove={() => setLocation('All Cities')}
              />
            )}
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <LiquidGlassSelect
            label="Cuisine"
            value={cuisine}
            options={CUISINE_OPTIONS}
            onChange={setCuisine}
            searchable
            searchPlaceholder="Filter cuisines..."
          />
          <LiquidGlassSelect
            label="Location"
            value={location}
            options={CITY_OPTIONS}
            onChange={setLocation}
            searchable
            searchPlaceholder="Filter cities..."
          />
          <LiquidGlassSelect
            label="Rating"
            value={minRating}
            options={RATING_OPTIONS}
            onChange={setMinRating}
          />
          <LiquidGlassSelect
            label="Price Range"
            value={priceTier}
            options={PRICE_OPTIONS}
            onChange={setPriceTier}
          />
          <LiquidGlassMultiSelect
            label="Preferences"
            placeholder="Any features"
            options={FEATURE_OPTIONS}
            selectedValues={selectedFeatures}
            onChange={setSelectedFeatures}
          />
          <LiquidGlassSelect
            label="Sort By"
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={(v) => setSortBy(v as typeof sortBy)}
          />
        </div>
      </LiquidGlassFilterPanel>

      {/* Results Grid / Skeleton / Empty State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="crystal-glass rounded-3xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[#E5E4E2] dark:bg-white/10" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-2/3 rounded-lg bg-[#E5E4E2] dark:bg-white/10" />
                <div className="h-3.5 w-1/2 rounded-lg bg-[#E6E0F0] dark:bg-white/8" />
                <div className="h-9 w-full rounded-xl bg-[#E5E4E2] dark:bg-white/10 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard variant="lavender" className="p-12 text-center space-y-4">
          <div className="h-14 w-14 rounded-3xl crystal-mocha-surface text-white flex items-center justify-center mx-auto">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No restaurants match your current filters
          </h2>
          <p className="text-sm text-[var(--role-text-muted)] max-w-md mx-auto">
            Try widening your city, cuisine, or rating selection to discover more curated dining
            rooms across RESTORA.
          </p>
          <CrystalPrimaryButton onClick={resetFilters}>Clear All Filters</CrystalPrimaryButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((restaurant) => {
            const isCompared = compareIds.includes(restaurant.id);
            return (
              <div
                key={restaurant.id}
                className="space-y-2"
                onClick={() => recordRestaurantView(restaurant.id)}
              >
                <RestaurantCard
                  restaurant={restaurant}
                  isFavorite={favoriteIds.includes(restaurant.id)}
                  onToggleFavorite={handleToggleFavorite}
                />
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    data-testid={`compare-toggle-${restaurant.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const res = toggleCompareRestaurant(restaurant.id);
                      if (res.limitReached) {
                        toast({
                          title: 'Comparison limit reached (max 3)',
                          description: 'Remove one venue in Compare to add another.',
                          variant: 'info',
                        });
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-xl transition cursor-pointer ${
                      isCompared
                        ? 'crystal-mocha-surface text-white'
                        : 'bg-white/70 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]'
                    }`}
                  >
                    {isCompared ? <Check className="h-3 w-3" /> : <GitCompare className="h-3 w-3" />}
                    <span>{isCompared ? 'Added to Compare' : 'Compare Venue'}</span>
                  </button>
                  <span className="text-[10px] font-bold text-[var(--role-text-muted)] tabular-nums">
                    {computeTasteMatchScore(restaurant, tasteProfile).score}% Taste Match
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Restaurant Comparison Modal */}
      <GlassModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Venue Comparison"
        subtitle="Compare up to 3 RESTORA dining rooms on rating, price tier, accessibility, and privileges"
        maxWidthClass="max-w-4xl"
      >
        {comparisonData.rows.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <GitCompare className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
              Select up to 3 restaurants to compare side by side.
            </p>
            <CrystalPrimaryButton onClick={() => setCompareOpen(false)}>
              Browse Dining Rooms
            </CrystalPrimaryButton>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#6F4E37]/14 dark:border-white/12">
                  <tr>
                    <th className="py-2.5 pr-3 text-[10px] uppercase tracking-wider text-[var(--role-text-muted)]">
                      Criterion
                    </th>
                    {comparisonData.rows.map((row) => (
                      <th key={row.id} className="py-2.5 px-3 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        <div>{row.name}</div>
                        <div className="text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                          {row.city} · {row.cuisine}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-[var(--role-text-muted)]">Guest Rating</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-2.5 px-3 font-extrabold tabular-nums">
                        ★ {row.rating.toFixed(1)} ({row.reviewCount})
                        {comparisonData.bestRatedId === row.id && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[9px]">
                            Top Rated
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-[var(--role-text-muted)]">Price Tier</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-2.5 px-3 font-bold">
                        {'₹'.repeat(Math.max(1, Math.min(4, row.priceTier)))}
                        {comparisonData.bestValueId === row.id && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#E6E0F0] dark:bg-white/15 text-[#4A3323] dark:text-[#E6E0F0] text-[9px]">
                            Best Value
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-[var(--role-text-muted)]">Distance</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-2.5 px-3 tabular-nums">
                        {row.distanceKm.toFixed(1)} km
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-[var(--role-text-muted)]">Accessibility</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-2.5 px-3">
                        {row.stepFreeAccess ? 'Step-Free Verified' : 'Call Ahead'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-bold text-[var(--role-text-muted)]">Privilege</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-2.5 px-3 text-[#6F4E37] dark:text-[#E6E0F0] font-semibold">
                        {row.specialOffer}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[var(--role-text-muted)]">Action</td>
                    {comparisonData.rows.map((row) => (
                      <td key={row.id} className="py-3 px-3">
                        <CrystalPrimaryButton
                          size="sm"
                          onClick={() => {
                            setCompareOpen(false);
                            navigate(`/restaurant/${row.id}#reserve`);
                          }}
                        >
                          Reserve Table
                        </CrystalPrimaryButton>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex justify-between items-center pt-2">
              <CrystalSecondaryButton size="sm" onClick={clearCompare}>
                Clear Selection
              </CrystalSecondaryButton>
              <CrystalSecondaryButton size="sm" onClick={() => setCompareOpen(false)}>
                Close
              </CrystalSecondaryButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
