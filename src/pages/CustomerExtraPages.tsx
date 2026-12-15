import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Check,
  Clock,
  Compass,
  Copy,
  Crown,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
  Wine,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  CrystalTabNavigation,
  GlassCard,
  GlassStatCard,
  LiquidGlassCheckbox,
  LiquidGlassRadio,
  LiquidGlassSwitch,
} from '../components/crystal';
import { NightModeCard } from '../components/crystal/NightModeCard';
import { RestaurantCard, useToast } from '../components/ui';
import { LuxuryPicture } from '../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../config/environment';
import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA } from '../config/media';
import { useAuth } from '../hooks/useAuth';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../hooks/useRestoraEcosystem';
import { RESTORA_5_MODULES } from '../services/hospitalityNetwork/hospitalityNetworkRules';
import {
  SPECIAL_OFFERS,
} from '../services/mockPlatformService';

export { MyBookingsPage } from './customer/MyBookings';
export { ExploreHubPage as ExplorePage } from './customer/ExploreHubPage';

/* ============================================================================
 * ABOUT PAGE (/about)
 * ========================================================================== */
export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            About RESTORA · Where Dining Meets Digital.
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8] leading-[1.08]">
            The Intelligent Hospitality Network.
          </h1>
          <p className="text-sm sm:text-base text-[var(--role-text-muted)] leading-relaxed">
            RESTORA unites luxury hotels, coastal resorts, signature restaurants, AI occasion
            planning, opt-in 3D virtual seat selection, digital QR menus, loyalty rewards, and
            live multi-property operations inside one calm Liquid Crystal platform.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <CrystalPrimaryButton onClick={() => navigate('/explore')}>
              Explore Discovery Hub
            </CrystalPrimaryButton>
            <CrystalSecondaryButton onClick={() => navigate('/owner')}>
              Hospitality Partner Portals
            </CrystalSecondaryButton>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-7 h-[215px] sm:h-[235px] overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-lg">
              <LuxuryPicture
                src={LUXURY_HOTEL_MEDIA.grand_marble_lobby.src}
                alt={LUXURY_HOTEL_MEDIA.grand_marble_lobby.alt}
                aspectRatio="auto"
                priority
                sizes="(min-width: 1024px) 32vw, 60vw"
                fallbackGradient={LUXURY_HOTEL_MEDIA.grand_marble_lobby.fallbackGradient}
                scrim="subtle"
                className="h-full w-full"
              >
                <span className="absolute bottom-3 left-3 rounded-full bg-[#1C140F]/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                  Grand Arrival
                </span>
              </LuxuryPicture>
            </div>
            <div className="col-span-5 h-[215px] sm:h-[235px] overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-lg">
              <LuxuryPicture
                src={LUXURY_HOTEL_MEDIA.velvet_booths_seating.src}
                alt={LUXURY_HOTEL_MEDIA.velvet_booths_seating.alt}
                aspectRatio="auto"
                priority
                sizes="(min-width: 1024px) 22vw, 40vw"
                fallbackGradient={LUXURY_HOTEL_MEDIA.velvet_booths_seating.fallbackGradient}
                scrim="subtle"
                className="h-full w-full"
              >
                <span className="absolute bottom-3 left-3 rounded-full bg-[#1C140F]/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                  Bespoke Seating
                </span>
              </LuxuryPicture>
            </div>
            <div className="col-span-5 h-[195px] sm:h-[215px] overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-lg">
              <LuxuryPicture
                src={CULINARY_MEDIA.gourmet_tasting_plate.src}
                alt={CULINARY_MEDIA.gourmet_tasting_plate.alt}
                aspectRatio="auto"
                sizes="(min-width: 1024px) 22vw, 40vw"
                fallbackGradient={CULINARY_MEDIA.gourmet_tasting_plate.fallbackGradient}
                scrim="subtle"
                className="h-full w-full"
              >
                <span className="absolute bottom-3 left-3 rounded-full bg-[#1C140F]/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                  Culinary Craft
                </span>
              </LuxuryPicture>
            </div>
            <div className="col-span-7 h-[195px] sm:h-[215px] overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-lg">
              <LuxuryPicture
                src={LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.src}
                alt={LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.alt}
                aspectRatio="auto"
                sizes="(min-width: 1024px) 32vw, 60vw"
                fallbackGradient={LUXURY_HOTEL_MEDIA.panoramic_luxury_suite.fallbackGradient}
                scrim="subtle"
                className="h-full w-full"
              >
                <span className="absolute bottom-3 left-3 rounded-full bg-[#1C140F]/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                  Horizon Suites
                </span>
              </LuxuryPicture>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Architectural Storytelling Strip */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[#6F4E37]/15 shadow-xl">
        <LuxuryPicture
          src={LUXURY_HOTEL_MEDIA.infinity_pool_terrace.src}
          alt={LUXURY_HOTEL_MEDIA.infinity_pool_terrace.alt}
          aspectRatio="21/9"
          parallax
          sizes="100vw"
          fallbackGradient={LUXURY_HOTEL_MEDIA.infinity_pool_terrace.fallbackGradient}
          scrim="cinematic"
          className="min-h-[260px]"
        >
          <div className="absolute inset-0 flex items-end p-6 sm:p-10">
            <div className="max-w-2xl text-white space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#EAD6BE]">
                Spatial Craft &amp; Quiet Luxury
              </p>
              <h2 className="font-serif text-2xl sm:text-4xl font-semibold leading-tight">
                Designed around light, stone, water, and unhurried hospitality.
              </h2>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Every property inside the RESTORA network is curated with original architectural
                imagery, spatial seat mapping, and culinary storytelling.
              </p>
            </div>
          </div>
        </LuxuryPicture>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <GlassStatCard label="Network Modules" value="8" sublabel="Unified hospitality suite" icon={<Compass className="h-5 w-5" />} />
        <GlassStatCard label="Luxury Destinations" value="7+" sublabel="Cities across India" icon={<MapPin className="h-5 w-5" />} />
        <GlassStatCard label="Seat Precision" value="2D · 3D · VR" sublabel="Opt-in spatial walkthrough" icon={<Award className="h-5 w-5" />} />
        <GlassStatCard label="Verified Reviews" value="Guest-Only" sublabel="Confirmed diner feedback" icon={<ShieldCheck className="h-5 w-5" />} />
      </section>

      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Platform Architecture
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Eight Connected Pillars of RESTORA
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {RESTORA_5_MODULES.map((mod) => (
            <Link
              key={mod.id}
              to={mod.primaryRoute}
              className="crystal-glass crystal-glass-hover rounded-3xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  {mod.code} · {mod.name}
                </p>
                <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {mod.headline}
                </h3>
                <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                  {mod.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                {mod.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <GlassCard variant="lavender" className="p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">For Diners &amp; Guests</h2>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
            Discover luxury hotels and restaurants, plan occasions with RESTORA Intelligence,
            preview optional 3D seating, and manage rewards, passes, and bookings effortlessly.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            For Hotel &amp; Restaurant Owners
          </h2>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
            Orchestrate floor plans, 3D Virtual Studio layouts, QR table menus, inventory, smart
            billing, demand forecasts, and multi-branch revenue intelligence in one console.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            For Floor &amp; Kitchen Teams
          </h2>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
            Touch-friendly table status updates, real-time Kitchen Order Tickets (KOT), waitlist
            queues, and instant guest service handoffs engineered for high-tempo service.
          </p>
        </div>
      </GlassCard>
    </div>
  );
};

/* ============================================================================
 * OFFERS PAGE (/offers)
 * ========================================================================== */
export const OffersPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { restaurants } = useLiveCatalog();
  const { platformOffers } = useRestora3Ecosystem();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cityFilter, setCityFilter] = useState('all');

  const liveOffers = useMemo(() => {
    if (isDemoModeEnabled()) return SPECIAL_OFFERS;
    const fromPlatform = platformOffers
      .filter((o) => o.status === 'active')
      .map((o) => ({
        id: o.id,
        restaurantId: restaurants[0]?.id ?? '',
        restaurantName: o.restaurantScope || 'RESTORA Partner Network',
        city: 'All India',
        title: o.title,
        subtitle: `Promo code ${o.code} valid across ${o.restaurantScope}.`,
        discountLabel: o.discountLabel,
        code: o.code,
        validUntil: o.validUntil,
        image: LUXURY_HOTEL_MEDIA.botanical_garden_dining.src,
      }));
    const fromRestaurants = restaurants
      .filter((r) => Boolean(r.special_offer_label))
      .map((r) => ({
        id: `offer-${r.id}`,
        restaurantId: r.id,
        restaurantName: r.name,
        city: r.city,
        title: r.special_offer_label ?? 'Dining Privilege',
        subtitle: r.description ?? `Verified partner privilege at ${r.name}, ${r.city}.`,
        discountLabel: r.special_offer_label ?? 'Member Privilege',
        code: `RESTORA-${r.city.slice(0, 3).toUpperCase()}`,
        validUntil: 'Active Venue Offer',
        image: r.cover_image_url || LUXURY_HOTEL_MEDIA.botanical_garden_dining.src,
      }));
    return [...fromPlatform, ...fromRestaurants];
  }, [platformOffers, restaurants]);

  const filteredOffers = useMemo(
    () =>
      cityFilter === 'all'
        ? liveOffers
        : liveOffers.filter((o) => o.city.toLowerCase() === cityFilter),
    [cityFilter, liveOffers]
  );

  const handleCopy = (id: string, code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedId(id);
    toast({ title: `Promo code ${code} copied`, variant: 'success' });
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Curated Dining Privileges
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Special Offers
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            Copy a privilege code and mention it in your reservation notes when booking a table.
          </p>
        </div>

        <CrystalTabNavigation
          activeId={cityFilter}
          onChange={setCityFilter}
          layoutGroupId="offers-city-tabs"
          tabs={[
            { id: 'all', label: 'All Cities' },
            { id: 'jaipur', label: 'Jaipur' },
            { id: 'udaipur', label: 'Udaipur' },
            { id: 'chennai', label: 'Chennai' },
            { id: 'delhi', label: 'Delhi' },
          ]}
        />
      </div>

      {/* Editorial Dining Privilege Header Visual */}
      <section className="relative overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-lg">
        <LuxuryPicture
          src={LUXURY_HOTEL_MEDIA.botanical_garden_dining.src}
          alt={LUXURY_HOTEL_MEDIA.botanical_garden_dining.alt}
          aspectRatio="21/9"
          priority
          sizes="100vw"
          fallbackGradient={LUXURY_HOTEL_MEDIA.botanical_garden_dining.fallbackGradient}
          scrim="cinematic"
          className="min-h-[200px]"
        >
          <div className="absolute inset-0 flex items-end p-6 sm:p-8">
            <div className="max-w-xl text-white space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAD6BE]">
                Seasonal Member &amp; Diner Privileges
              </p>
              <p className="font-serif text-xl sm:text-2xl font-semibold">
                Curated tasting upgrades, private salon pairings, and celebratory feasts.
              </p>
            </div>
          </div>
        </LuxuryPicture>
      </section>

      {filteredOffers.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-3">
          <Tag className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <p className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No active dining offers yet
          </p>
          <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
            Offers published in the Owner Command Centre or Admin Network Centre appear here automatically in real time.
          </p>
        </GlassCard>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredOffers.map((offer) => (
          <GlassCard key={offer.id} variant="strong" interactive className="overflow-hidden flex flex-col">
            <div className="relative aspect-[16/9]">
              <LuxuryPicture
                src={offer.image}
                alt={`${offer.title} at ${offer.restaurantName}, ${offer.city}`}
                aspectRatio="16/9"
                sizes="(min-width: 768px) 50vw, 100vw"
                scrim="subtle"
                imgClassName="transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute top-3 left-3 px-3 py-1 rounded-xl bg-[#2C1E15]/80 text-white text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-md">
                <Tag className="h-3.5 w-3.5 text-[#E6E0F0]" />
                <span>{offer.discountLabel}</span>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  {offer.restaurantName} · {offer.city} · {offer.validUntil}
                </p>
                <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {offer.title}
                </h2>
                <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                  {offer.subtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#6F4E37]/12 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => handleCopy(offer.id, offer.code)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-mono font-bold text-[#2C1E15] dark:text-[#F4F1F8] cursor-pointer hover:bg-[#E6E0F0]"
                >
                  <span>{offer.code}</span>
                  {copiedId === offer.id ? (
                    <Check className="h-3.5 w-3.5 text-[#6F4E37]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  )}
                </button>
                <CrystalPrimaryButton
                  size="sm"
                  onClick={() =>
                    navigate(
                      offer.restaurantId
                        ? `/restaurant/${offer.restaurantId}#reserve`
                        : '/restaurants'
                    )
                  }
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Reserve with Offer
                </CrystalPrimaryButton>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
      )}
    </div>
  );
};

/* ============================================================================
 * FAVORITES PAGE (/favorites)
 * ========================================================================== */
export const FavoritesPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { restaurants, favoriteIds, toggleFavorite } = useLiveCatalog();

  const savedRestaurants = useMemo(
    () => restaurants.filter((r) => favoriteIds.includes(r.id)),
    [favoriteIds, restaurants]
  );

  const handleToggle = async (id: string) => {
    await toggleFavorite(id);
    toast({ title: 'Updated Favorites', variant: 'info' });
  };

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Personal Shortlist
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Saved Favorites
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            Your saved dining rooms ready for instant table booking.
          </p>
        </div>
        <CrystalSecondaryButton onClick={() => navigate('/restaurants')}>
          Discover More Venues
        </CrystalSecondaryButton>
      </div>

      {savedRestaurants.length === 0 ? (
        <GlassCard variant="lavender" className="p-12 text-center space-y-4">
          <Heart className="h-10 w-10 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No saved favorites yet
          </h2>
          <p className="text-sm text-[var(--role-text-muted)] max-w-md mx-auto">
            Tap the heart icon on any restaurant card to keep your favorite dining rooms here.
          </p>
          <CrystalPrimaryButton onClick={() => navigate('/restaurants')}>
            Browse Restaurants
          </CrystalPrimaryButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedRestaurants.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              isFavorite
              onToggleFavorite={handleToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * CUSTOMER PROFILE PAGE (/profile)
 * ========================================================================== */
export const CustomerProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, isAuthenticated, demoLogin, signOut } = useAuth();
  const { bookings } = useOrderTracking();
  const { favoriteIds } = useLiveCatalog();
  const { availablePoints, tierProgress, waitlistEntries, eventBookings } = useRestoraEcosystem();
  const { toast } = useToast();
  const bookingsCount = bookings.length;
  const favCount = favoriteIds.length;
  const activeWaitlistCount = waitlistEntries.filter(
    (entry) => entry.status !== 'cancelled'
  ).length;
  const [seatingPref, setSeatingPref] = useState('rooftop');
  const [vegPref, setVegPref] = useState(true);
  const [tastingPref, setTastingPref] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [offerEmails, setOfferEmails] = useState(false);

  return (
    <div className="pt-28 pb-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-3xl crystal-mocha-surface text-white flex items-center justify-center text-xl font-extrabold">
            <UserRound className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Diner Profile
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {profile?.full_name ?? 'Guest Diner'}
            </h1>
            <p className="text-xs text-[var(--role-text-muted)]">
              {profile?.email ?? 'Sign in to manage reservations, rewards, and dining preferences'}
            </p>
          </div>
        </div>

        {isAuthenticated ? (
          <CrystalSecondaryButton
            onClick={async () => {
              await signOut();
              toast({ title: 'Signed out', variant: 'info' });
            }}
          >
            Sign Out
          </CrystalSecondaryButton>
        ) : (
          <div className="flex items-center gap-2">
            <CrystalPrimaryButton
              onClick={() => {
                demoLogin('customer');
                toast({ title: 'Signed in as Preview Diner', variant: 'success' });
              }}
            >
              Demo Diner Sign In
            </CrystalPrimaryButton>
            <CrystalSecondaryButton onClick={() => navigate('/login')}>Login</CrystalSecondaryButton>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <GlassStatCard label="Saved Bookings" value={bookingsCount} icon={<CalendarCheck className="h-5 w-5" />} />
        <GlassStatCard label="Favorite Venues" value={favCount} icon={<Heart className="h-5 w-5" />} />
        <Link to="/rewards" className="block">
          <GlassStatCard
            label="RESTORA Rewards"
            value={tierProgress.currentTier}
            sublabel={`${availablePoints.toLocaleString('en-IN')} pts available`}
            icon={<Sparkles className="h-5 w-5" />}
          />
        </Link>
      </div>

      {/* Quick Diner Services */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/rewards" className="crystal-glass crystal-glass-hover rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
              <Crown className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">Rewards &amp; Vouchers</p>
              <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                {availablePoints.toLocaleString('en-IN')} pts · {tierProgress.currentTier}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        </Link>

        <Link to="/waitlist" className="crystal-glass crystal-glass-hover rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">Smart Waitlist</p>
              <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                {activeWaitlistCount} active {activeWaitlistCount === 1 ? 'queue' : 'queues'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        </Link>

        <Link to="/private-dining" className="crystal-glass crystal-glass-hover rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
              <Wine className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">Private Dining</p>
              <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                {eventBookings.length} event {eventBookings.length === 1 ? 'request' : 'requests'}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        </Link>
      </div>

      {/* RESTORA Night Mode Appearance Control */}
      <NightModeCard />

      <GlassCard variant="strong" className="p-6 space-y-6">
        <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          Dining &amp; Notification Preferences
        </h2>

        <LiquidGlassRadio
          label="Preferred Seating Atmosphere"
          value={seatingPref}
          onChange={setSeatingPref}
          options={[
            { value: 'rooftop', label: 'Rooftop Terrace', description: 'Open-air twilight seating' },
            { value: 'courtyard', label: 'Heritage Courtyard', description: 'Candlelit garden ambiance' },
            { value: 'ac_hall', label: 'Indoor AC Hall', description: 'Quiet climate-controlled dining' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <LiquidGlassCheckbox
            checked={vegPref}
            onChange={setVegPref}
            label="Highlight Vegetarian & Thali Menus"
            description="Prioritize venues with dedicated vegetarian tasting options"
            className="crystal-glass"
          />
          <LiquidGlassCheckbox
            checked={tastingPref}
            onChange={setTastingPref}
            label="Chef Tasting Table Invitations"
            description="Show curated multi-course culinary experiences first"
            className="crystal-glass"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <LiquidGlassSwitch
            checked={smsAlerts}
            onChange={setSmsAlerts}
            label="Table Ready Alerts"
            description="Instant confirmation and seating reminders"
          />
          <LiquidGlassSwitch
            checked={offerEmails}
            onChange={setOfferEmails}
            label="Seasonal Dining Privileges"
            description="Weekly curated offers across partner cities"
          />
        </div>

        <CrystalPrimaryButton
          onClick={() =>
            toast({
              title: 'Preferences updated',
              description: 'Saved locally for this frontend preview.',
              variant: 'success',
            })
          }
        >
          Save Preferences
        </CrystalPrimaryButton>
      </GlassCard>
    </div>
  );
};
