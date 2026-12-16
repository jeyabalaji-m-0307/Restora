import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  Globe2,
  Heart,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  LiquidGlassTabs,
} from '../../components/crystal';
import { VenueMapAndDirections } from '../../components/discovery/VenueMapAndDirections';
import { useToast } from '../../components/ui';
import { LuxuryPicture } from '../../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../../config/environment';
import { resolveVenueGeoProfile } from '../../data/indianLocationsData';
import { getLuxuryHotelById, type LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  formatMockCurrencyDisplay,
  getPropertyNetworkContext,
} from '../../services/globalNetwork/globalNetworkRules';
import { getHotelLinkedRestaurants } from '../../services/hospitalityNetwork/hospitalityNetworkRules';

export const HotelDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { restaurants: liveRestaurants, hotels: liveHotels, favoriteHotelIds, toggleFavoriteHotel: toggleFavHotel } = useLiveCatalog();

  const hotel: LuxuryHotelRecord | undefined = useMemo(() => {
    const matched = liveHotels.find(
      (h) =>
        h.id === id ||
        h.slug === id ||
        h.name.toLowerCase().replace(/\s+/g, '-') === id
    );
    if (matched) return matched;
    return isDemoModeEnabled() ? getLuxuryHotelById(id) : undefined;
  }, [id, liveHotels]);

  const [lightboxImg, setLightboxImg] = useState<{ src: string; title: string } | null>(null);
  const { layouts } = useVirtualDining();

  const hotelRestaurants = useMemo(() => {
    if (!hotel) return [];
    return getHotelLinkedRestaurants(hotel, liveRestaurants, layouts);
  }, [hotel, layouts, liveRestaurants]);

  const networkContext = useMemo(
    () => (hotel ? getPropertyNetworkContext(hotel) : null),
    [hotel]
  );
  const [hotelSectionTab, setHotelSectionTab] = useState<'overview' | 'maps'>('overview');
  const hotelGeo = useMemo(
    () =>
      hotel
        ? resolveVenueGeoProfile({
            id: hotel.id,
            name: hotel.name,
            city: hotel.city,
            state: hotel.state ?? hotel.region,
            pinCode: hotel.pinCode,
            address: hotel.address,
            latitude: hotel.latitude,
            longitude: hotel.longitude,
          })
        : null,
    [hotel]
  );

  if (!hotel || !hotelGeo || !networkContext) {
    return (
      <div className="pt-28 pb-16 max-w-4xl mx-auto px-4 text-center space-y-4">
        <GlassCard className="p-10 space-y-3">
          <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Hotel property not found
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            No verified partner hotel matching this route is currently published in Supabase.
          </p>
          <CrystalPrimaryButton onClick={() => navigate('/explore?tab=hotels')}>
            Browse Verified Properties
          </CrystalPrimaryButton>
        </GlassCard>
      </div>
    );
  }

  const isFavorite = favoriteHotelIds.includes(hotel.id);

  const toggleFavoriteHotel = async () => {
    await toggleFavHotel(hotel.id);
    toast({
      title: isFavorite ? 'Removed from Favorite Hotels' : `Saved ${hotel.name}`,
      description: 'Synced with your RESTORA Diner Profile.',
      variant: 'info',
    });
  };

  const scrollToPropertyShowcase = () => {
    const el = document.getElementById('property-spaces');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const relatedHotels = useMemo(
    () => liveHotels.filter((h) => h.id !== hotel.id).slice(0, 3),
    [hotel.id, liveHotels]
  );

  return (
    <div
      className="pt-4 sm:pt-6 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10"
      data-testid="hotel-detail-page"
    >
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discovery
        </button>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--role-text-muted)]">
          <span>{hotel.propertyCategory}</span>
          <span aria-hidden="true">·</span>
          <span>
            {hotel.city}, {hotel.country ?? 'India'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
            Demonstration Property · {networkContext.demoStatus}
          </span>
        </div>
      </div>

      {/* Immersive Hotel Hero */}
      <section className="relative rounded-[2rem] overflow-hidden min-h-[440px] sm:min-h-[500px] flex items-end shadow-[0_28px_70px_rgba(44,30,21,0.22)]">
        <div className="absolute inset-0">
          <LuxuryPicture
            src={hotel.heroImage}
            alt={`${hotel.name} — ${hotel.tagline}`}
            aspectRatio="auto"
            priority
            parallax
            sizes="100vw"
            className="h-full w-full"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/92 via-[#16100C]/45 to-transparent" />

        <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3 text-white">
            <p className="text-xs font-semibold tracking-wider text-[#E6E0F0]">
              {hotel.propertyCategory} · {hotel.city}, {hotel.country ?? 'India'} · {hotel.region}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">
              {hotel.name}
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              {hotel.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-white/90">
              {hotel.guestScore > 0 ? (
                <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#E5C185] text-[#E5C185]" />
                  {hotel.guestScore.toFixed(1)}
                  {hotel.reviewCount > 0 ? ` (${hotel.reviewCount} verified reviews)` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-[#E6E0F0]">
                  Verified RESTORA Property
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#E6E0F0] tabular-nums">
                {networkContext.nativePriceLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {networkContext.localTimeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {networkContext.formattedAddress}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CrystalPrimaryButton
              size="lg"
              data-testid="hotel-explore-property-btn"
              onClick={scrollToPropertyShowcase}
              leftIcon={<Building2 className="h-4 w-4" />}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Explore Property
            </CrystalPrimaryButton>
            <Link to={`/virtual-dining/${hotel.primaryVirtualRestaurantId}`}>
              <CrystalSecondaryButton
                size="lg"
                data-testid="hotel-enter-virtual-dining-btn"
                leftIcon={<Compass className="h-4 w-4" />}
              >
                Enter Virtual Restaurant
              </CrystalSecondaryButton>
            </Link>
            <CrystalSecondaryButton
              size="lg"
              onClick={toggleFavoriteHotel}
              leftIcon={
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-[#6F4E37] text-[#6F4E37]' : ''}`}
                />
              }
            >
              {isFavorite ? 'Saved' : 'Save'}
            </CrystalSecondaryButton>
          </div>
        </div>
      </section>

      {/* Architectural Highlights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {hotel.highlights.map((item) => (
          <GlassCard key={item.label} variant="strong" className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--role-text-muted)]">{item.label}</p>
            <p className="text-lg sm:text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
              {item.value}
            </p>
          </GlassCard>
        ))}
      </div>

      {/* Property Introduction + Cinematic Gallery */}
      <section
        id="property-spaces"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch scroll-mt-24"
      >
        <GlassCard variant="strong" className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
              Property Introduction · {hotel.architecturalStyle}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Grand Spaces Designed For Unhurried Hospitality
            </h2>
            <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
              {hotel.description}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
              Property Amenities
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {hotel.amenities.map((amenity) => (
                <div key={amenity} className="flex items-center gap-2 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <div className="lg:col-span-6 space-y-3" data-testid="hotel-cinematic-gallery">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
              Cinematic Property Gallery ({hotel.gallery.length} Spaces)
            </p>
            <span className="text-xs text-[var(--role-text-muted)]">Select any frame to expand</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {hotel.gallery.map((photo) => (
              <button
                key={photo.title}
                type="button"
                onClick={() => setLightboxImg({ src: photo.src, title: photo.title })}
                className="group relative rounded-3xl overflow-hidden min-h-[205px] text-left cursor-pointer border border-[#6F4E37]/12 dark:border-white/10"
              >
                <LuxuryPicture
                  src={photo.src}
                  alt={photo.alt}
                  aspectRatio="auto"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="h-full w-full min-h-[205px]"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <p className="text-[11px] text-[#E6E0F0] font-semibold">{photo.category}</p>
                  <p className="text-xs font-extrabold truncate">{photo.title}</p>
                </div>
                <span className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Eye className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Hospitality Group Attribution Bar */}
      {networkContext.group && (
        <GlassCard
          variant="lavender"
          className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          data-testid="hotel-partner-group-card"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Globe2 className="h-3.5 w-3.5" />
              <span>RESTORA Partner Hospitality Group (Demonstration Portfolio)</span>
            </p>
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {networkContext.group.name} · {networkContext.group.status}
            </h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              {networkContext.group.tagline} Illustrative membership access:{' '}
              {networkContext.group.eligibleMembershipTiers.join(' · ')}.
            </p>
          </div>
          <Link to={`/partners/${networkContext.group.id}`} className="shrink-0">
            <CrystalSecondaryButton
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              View Partner Portfolio
            </CrystalSecondaryButton>
          </Link>
        </GlassCard>
      )}

      {/* Location Information + Guest Facilities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="hotel-location-and-facilities">
        <GlassCard variant="lavender" className="lg:col-span-5 p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" />
              <span>Location &amp; International Details</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {hotel.region}, {hotel.city} ({hotel.country ?? 'India'})
            </h2>
          </div>

          <div className="space-y-2.5 text-xs text-[#2C1E15]/90 dark:text-[#F4F1F8]/90 leading-relaxed">
            <p className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
              <span>{networkContext.formattedAddress}</span>
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Clock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span>Local Property Time: {networkContext.localTimeLabel}</span>
            </p>
            <p className="text-[var(--role-text-muted)]">
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Landmark:</strong>{' '}
              {hotel.locationSummary.landmark}
            </p>
            <p className="text-[var(--role-text-muted)]">
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Arrival Transfer:</strong>{' '}
              {hotel.locationSummary.transferTime}
            </p>
            <p className="text-[var(--role-text-muted)]">
              {hotel.locationSummary.neighborhoodNote}
            </p>
          </div>

          <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#4A3323] dark:text-[#E6E0F0] tabular-nums">
              <Phone className="h-3.5 w-3.5" />
              {networkContext.formattedPhone}
            </span>
            <Link
              to={`/reservations`}
              className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              Reserve at Property →
            </Link>
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Guest Facilities &amp; Hospitality Services</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Tailored Arrival, Wellness &amp; Private Hosting
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {hotel.guestFacilities.map((facility) => (
              <div
                key={facility}
                className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{facility}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* Restaurant Collection */}
      <section className="space-y-5" data-testid="hotel-restaurant-collection">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
              Restaurant Collection Inside {hotel.name}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Signature Dining Rooms &amp; Optional 3D Previews
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hotelRestaurants.map(({ restaurant: rest, openVirtualSeats, totalVirtualSeats }) => (
            <GlassCard key={rest.id} variant="strong" className="overflow-hidden flex flex-col">
              <div className="relative h-56 overflow-hidden">
                <img
                  src={rest.cover_image_url ?? hotel.diningHighlightImage}
                  alt={rest.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-xs text-[#E6E0F0] font-semibold">
                    {rest.cuisine} · {rest.city} · {Number(rest.rating_avg ?? 4.8).toFixed(1)}★
                  </p>
                  <h3 className="text-xl font-extrabold mt-0.5">{rest.name}</h3>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {rest.description}
                  </p>
                  {totalVirtualSeats > 0 && (
                    <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                      Simulated 3D Seating: {openVirtualSeats} of {totalVirtualSeats} individual seats open
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Link to={`/restaurant/${rest.id}`}>
                    <CrystalPrimaryButton size="sm" leftIcon={<Utensils className="h-3.5 w-3.5" />}>
                      Menu &amp; Reserve
                    </CrystalPrimaryButton>
                  </Link>
                  <Link to={`/virtual-dining/${rest.id}`}>
                    <CrystalSecondaryButton size="sm" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                      Enter Virtual Dining (3D)
                    </CrystalSecondaryButton>
                  </Link>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Curated Hotel Dining Experiences */}
      <section className="space-y-5" data-testid="hotel-dining-experiences">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Dining Experiences</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Property-Exclusive Culinary Programs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {hotel.diningExperiences.map((exp) => (
            <GlassCard
              key={exp.id}
              variant="strong"
              className="p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6F4E37] dark:text-[#E6E0F0] font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {exp.timing}
                  </span>
                  <span className="font-extrabold tabular-nums">
                    {exp.priceInr > 0
                      ? formatMockCurrencyDisplay({
                          amount: exp.priceInr,
                          currency: hotel.currencyCode ?? 'INR',
                          unitLabel: 'per guest',
                        })
                      : 'Price on inquiry'}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {exp.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--role-text-muted)] leading-relaxed">
                  {exp.highlight}
                </p>
              </div>
              <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-3">
                <Link
                  to={`/restaurant/${exp.venueId}`}
                  className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  View Dining Room
                </Link>
                <Link to={`/restaurant/${exp.venueId}#reserve`}>
                  <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Reserve Experience
                  </CrystalPrimaryButton>
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Linked Private Dining & Event Spaces (if any) */}
        {networkContext.linkedSpaces.length > 0 && (
          <div className="space-y-3 pt-4">
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Linked Private Dining &amp; Event Spaces
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {networkContext.linkedSpaces.map((space) => (
                <GlassCard key={space.id} variant="lavender" className="p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {space.propertyCategory} · {space.capacityLabel ?? 'Private Hosting'}
                    </p>
                    <h4 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {space.name}
                    </h4>
                    <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                      {space.tagline}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 text-xs">
                    <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                      {formatMockCurrencyDisplay(space.nativePrice)}
                    </span>
                    <Link to={space.reserveRoute}>
                      <CrystalSecondaryButton size="sm">Inquire / Reserve</CrystalSecondaryButton>
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Property Tab Switcher: Overview & Maps */}
      <section className="space-y-4">
        <LiquidGlassTabs
          activeId={hotelSectionTab}
          onChange={(id) => setHotelSectionTab(id === 'maps' ? 'maps' : 'overview')}
          layoutGroupId="hotel-detail-section-tabs"
          tabs={[
            { id: 'overview', label: 'Property Overview & Spaces' },
            { id: 'maps', label: 'Maps & Directions' },
          ]}
        />

        {hotelSectionTab === 'maps' && (
          <VenueMapAndDirections
            geo={hotelGeo}
            propertyCategory={`${hotel.propertyCategory} · ${hotel.starRating}-Star Hotel`}
          />
        )}
      </section>

      {/* Guest Impressions */}
      {hotel.reviews.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Verified Guest Reviews
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hotel.reviews.map((rev) => (
              <GlassCard key={rev.id} variant="strong" className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {rev.guestName}
                    </p>
                    <p className="text-xs text-[var(--role-text-muted)]">{rev.date}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {rev.rating.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">{rev.comment}</p>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Related Luxury Hotels */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            More Grand Hotels in the RESTORA Collection
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {relatedHotels.map((rel) => (
            <Link key={rel.id} to={`/hotels/${rel.slug || rel.id}`} className="group block">
              <GlassCard variant="strong" className="overflow-hidden h-full crystal-glass-hover">
                <div className="h-44 overflow-hidden bg-gradient-to-br from-[#2C1E15] via-[#4A3323] to-[#1A110C] flex items-center justify-center">
                  {rel.heroImage ? (
                    <img
                      src={rel.heroImage}
                      alt={rel.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <Building2 className="h-8 w-8 text-[#E6E0F0]/70" />
                  )}
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {rel.city} · {rel.propertyCategory}
                    {rel.guestScore > 0 ? ` · ${rel.guestScore.toFixed(1)}★` : ''}
                  </p>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {rel.name}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] line-clamp-2">
                    {rel.tagline}
                  </p>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      <GlassModal
        open={Boolean(lightboxImg)}
        onClose={() => setLightboxImg(null)}
        title={lightboxImg?.title ?? 'Architectural Gallery'}
        subtitle={hotel.name}
      >
        {lightboxImg && (
          <div className="space-y-3">
            <img
              src={lightboxImg.src}
              alt={lightboxImg.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-cover rounded-2xl"
            />
            <div className="flex justify-end">
              <CrystalSecondaryButton size="sm" onClick={() => setLightboxImg(null)}>
                Close Gallery
              </CrystalSecondaryButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};

