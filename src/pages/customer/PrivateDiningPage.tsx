import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Crown,
  PartyPopper,
  Sparkles,
  Users,
  Wine,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import { LuxuryPicture } from '../../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../../config/environment';
import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA } from '../../config/media';
import { formatINR } from '../../data/indianDemoData';
import { useAuth } from '../../hooks/useAuth';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import {
  useRestoraEcosystem,
  type EventOccasion,
} from '../../hooks/useRestoraEcosystem';

const OCCASIONS: {
  id: EventOccasion;
  subtitle: string;
  perGuestInr: number;
}[] = [
  { id: 'Birthday Celebration', subtitle: 'Artisanal cake, candlelit table & custom menu', perGuestInr: 2800 },
  { id: 'Anniversary', subtitle: 'Lakefront pavilion, floral canopy & tasting flight', perGuestInr: 3600 },
  { id: 'Family Gathering', subtitle: 'Generous heritage sharing platters & private host', perGuestInr: 2400 },
  { id: 'Corporate Dinner', subtitle: 'Executive dining suite, AV support & curated courses', perGuestInr: 3400 },
  { id: 'Private Dining', subtitle: 'Exclusive Chef’s Table with bespoke wine/botanical pairing', perGuestInr: 4200 },
  { id: 'Special Celebration', subtitle: 'Custom decor, acoustic live music & celebratory feast', perGuestInr: 3200 },
];

const SEATING_PREFS = [
  { value: 'Private Lakeside Jharokha Pavilion', label: 'Private Lakeside Jharokha Pavilion' },
  { value: 'Exclusive Rooftop Sigri Deck', label: 'Exclusive Rooftop Sigri Deck' },
  { value: 'Heritage Courtyard Banquet', label: 'Heritage Courtyard Banquet' },
  { value: 'Indoor Velvet Salon (AC)', label: 'Indoor Velvet Salon (AC)' },
];

const DECOR_PREFS = [
  { value: 'Candlelight & Marigold Florals', label: 'Candlelight & Marigold Florals' },
  { value: 'Minimalist Brass Lanterns & Custom Menus', label: 'Minimalist Brass Lanterns & Custom Menus' },
  { value: 'Royal Ivory Drapes & White Roses', label: 'Royal Ivory Drapes & White Roses' },
  { value: 'No Additional Decor (Classic Ambience)', label: 'No Additional Decor (Classic Ambience)' },
];

export const PrivateDiningPage: React.FC = () => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { restaurants } = useLiveCatalog();
  const { eventBookings, createEventBooking } = useRestoraEcosystem();
  const demoAllowed = isDemoModeEnabled();

  const [occasion, setOccasion] = useState<EventOccasion>('Anniversary');
  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.id ?? '');
  const [guestName, setGuestName] = useState(
    profile?.full_name ?? (demoAllowed ? 'Ananya Sharma' : '')
  );
  const [guestEmail, setGuestEmail] = useState(
    profile?.email ?? (demoAllowed ? 'ananya.sharma@restora.demo' : '')
  );
  const [guestCount, setGuestCount] = useState('16');
  const [date, setDate] = useState('2026-12-26');
  const [time, setTime] = useState('20:00');
  const [seatingPreference, setSeatingPreference] = useState(SEATING_PREFS[0].value);
  const [decorationPreference, setDecorationPreference] = useState(DECOR_PREFS[0].value);
  const [specialRequirements, setSpecialRequirements] = useState('');

  const restaurantOptions = useMemo(
    () =>
      restaurants.map((r) => ({
        value: r.id,
        label: r.name,
        description: `${r.city} · ${r.cuisine}`,
      })),
    [restaurants]
  );

  const selectedOccasionMeta =
    OCCASIONS.find((o) => o.id === occasion) ?? OCCASIONS[0];
  const numericGuests = Math.max(6, Math.min(80, Number(guestCount) || 12));
  const estimatedPackageInr = numericGuests * selectedOccasionMeta.perGuestInr;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim() || !date) {
      toast({
        title: 'Complete required fields',
        description: 'Please enter guest name, email, and preferred event date.',
        variant: 'info',
      });
      return;
    }

    const venue = restaurants.find((r) => r.id === restaurantId) ?? restaurants[0];
    if (!venue) {
      toast({
        title: 'No restaurant selected',
        description: 'No live partner venue is currently available for private dining.',
        variant: 'error',
      });
      return;
    }

    const created = createEventBooking({
      restaurantId: venue.id,
      restaurantName: venue.name,
      occasion,
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      guestCount: numericGuests,
      date,
      time,
      seatingPreference,
      decorationPreference,
      specialRequirements:
        specialRequirements.trim() || 'Curated multi-course menu with dedicated host.',
      estimatedPackageInr,
    });

    setSpecialRequirements('');
    toast({
      title: `Event Request ${created.referenceCode} Submitted`,
      description: `${created.occasion} for ${created.guestCount} guests at ${created.restaurantName} (Synced to Owner Events portal).`,
      variant: 'success',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16 space-y-8">
      {/* Cinematic Private Salon Hero */}
      <section className="relative rounded-3xl overflow-hidden border border-white/20 shadow-2xl min-h-[300px] sm:min-h-[360px] flex items-end">
        <div className="absolute inset-0">
          <LuxuryPicture
            src={LUXURY_HOTEL_MEDIA.royal_private_suite.src}
            alt={LUXURY_HOTEL_MEDIA.royal_private_suite.alt}
            aspectRatio="auto"
            priority
            parallax
            sizes="100vw"
            fallbackGradient={LUXURY_HOTEL_MEDIA.royal_private_suite.fallbackGradient}
            className="h-full w-full"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E130D]/92 via-[#241811]/72 to-[#1E130D]/35" />
        <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl text-white space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] font-extrabold uppercase tracking-wider text-[#E6E0F0]">
            <Crown className="h-3.5 w-3.5" />
            Private Dining &amp; Bespoke Celebrations
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Host Unforgettable Evenings in Private Salons.
          </h1>
          <p className="text-sm sm:text-base text-[#E5E4E2]/90 leading-relaxed">
            Reserve domed glass conservatories, botanical olive courtyards, sculpted velvet salons,
            and curated Chef&apos;s Table suites for anniversaries, family milestones, and corporate
            galas.
          </p>
        </div>
      </section>

      {/* Editorial Private Spaces & Celebration Gallery */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Curated Event Architecture
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Signature Private Salons, Gardens &amp; Celebrations
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Domed Glass Conservatory',
              caption: 'Candlelit galas · Up to 90 guests',
              asset: LUXURY_HOTEL_MEDIA.paris_glass_conservatory,
            },
            {
              title: 'Botanical Olive Courtyard',
              caption: 'Al fresco garden buyouts · Pergola dining',
              asset: LUXURY_HOTEL_MEDIA.botanical_garden_dining,
            },
            {
              title: 'Sculpted Velvet Banquettes',
              caption: 'Intimate executive & milestone seating',
              asset: LUXURY_HOTEL_MEDIA.velvet_booths_seating,
            },
            {
              title: 'Patisserie & Botanical Pairings',
              caption: 'Custom celebration desserts & elixirs',
              asset: CULINARY_MEDIA.artisan_dessert_cocktail,
            },
          ].map((space) => (
            <div
              key={space.title}
              className="group relative overflow-hidden rounded-2xl border border-[#6F4E37]/15 shadow-md"
            >
              <LuxuryPicture
                src={space.asset.src}
                alt={space.asset.alt}
                aspectRatio="4/3"
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                fallbackGradient={space.asset.fallbackGradient}
                scrim="bottom"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              >
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-sm font-extrabold text-white">{space.title}</p>
                  <p className="text-[11px] text-white/80 mt-0.5">{space.caption}</p>
                </div>
              </LuxuryPicture>
            </div>
          ))}
        </div>
      </section>

      {/* Occasion Selector Grid */}
      <section className="space-y-3">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
          Step 1 · Select Your Occasion
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {OCCASIONS.map((item) => {
            const active = occasion === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOccasion(item.id)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'crystal-mocha-surface text-white border-transparent shadow-lg'
                    : 'crystal-glass-strong border-[#6F4E37]/14 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold">{item.id}</span>
                  <span
                    className={`text-xs font-extrabold tabular-nums ${
                      active ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                    }`}
                  >
                    {formatINR(item.perGuestInr)}/guest
                  </span>
                </div>
                <p
                  className={`text-xs mt-1 ${
                    active ? 'text-white/85' : 'text-[var(--role-text-muted)]'
                  }`}
                >
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Booking Form + Live Estimate & Saved Event Inquiries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Step 2 · Event Specifications
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Customize Your Private Event
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <LiquidGlassSelect
              label="Preferred Restaurant Venue"
              value={restaurantId}
              options={restaurantOptions}
              onChange={setRestaurantId}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <GlassInput
                label="Guest Count (6–80)"
                type="number"
                min={6}
                max={80}
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                required
              />
              <LiquidGlassDatePicker
                label="Preferred Date"
                value={date}
                onChange={setDate}
              />
              <LiquidGlassSelect
                label="Event Start Time"
                value={time}
                options={[
                  { value: '13:00', label: '13:00 (Lunch)' },
                  { value: '18:30', label: '18:30 (Sunset)' },
                  { value: '19:30', label: '19:30 (Dinner)' },
                  { value: '20:00', label: '20:00 (Prime Dinner)' },
                  { value: '21:00', label: '21:00 (Late Evening)' },
                ]}
                onChange={setTime}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LiquidGlassSelect
                label="Seating & Space Preference"
                value={seatingPreference}
                options={SEATING_PREFS}
                onChange={setSeatingPreference}
              />
              <LiquidGlassSelect
                label="Decoration & Ambience"
                value={decorationPreference}
                options={DECOR_PREFS}
                onChange={setDecorationPreference}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GlassInput
                label="Host Name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
              />
              <GlassInput
                label="Contact Email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="event-special-reqs"
                className="text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]"
              >
                Special Culinary, Acoustic, or Dietary Requirements
              </label>
              <textarea
                id="event-special-reqs"
                rows={3}
                value={specialRequirements}
                onChange={(e) => setSpecialRequirements(e.target.value)}
                placeholder="e.g., Jain tasting menu for 4 guests, custom anniversary cake message, live sitar duo..."
                className="w-full rounded-2xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/16 dark:border-white/14 px-4 py-3 text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[var(--role-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
              />
            </div>

            {/* Live Package Estimate Box */}
            <div className="p-4 rounded-2xl bg-[#E6E0F0]/65 dark:bg-white/8 border border-[#6F4E37]/16 dark:border-white/12 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                  Estimated Private Package
                </p>
                <p className="text-xs text-[var(--role-text-muted)]">
                  {occasion} · {numericGuests} guests × {formatINR(selectedOccasionMeta.perGuestInr)}
                </p>
              </div>
              <p className="text-2xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                {formatINR(estimatedPackageInr)}
              </p>
            </div>

            <CrystalPrimaryButton
              type="submit"
              data-testid="submit-private-event-btn"
              className="w-full"
              leftIcon={<PartyPopper className="h-4 w-4" />}
            >
              Submit Private Event Request
            </CrystalPrimaryButton>
          </form>
        </GlassCard>

        {/* Saved Event Bookings */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Your Private Event Requests
            </h2>
            <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
              {eventBookings.length} total
            </span>
          </div>

          <div className="space-y-3">
            {eventBookings.map((ev) => (
              <GlassCard key={ev.id} variant="strong" className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {ev.referenceCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      ev.status === 'confirmed'
                        ? 'bg-emerald-600 text-white'
                        : ev.status === 'completed'
                        ? 'bg-[#6F4E37] text-white'
                        : ev.status === 'cancelled'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-[#E6E0F0] dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {ev.occasion} · {ev.restaurantName}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
                    {ev.guestName} · {ev.guestCount} guests · {ev.date} at {ev.time}
                  </p>
                </div>

                <div className="text-[11px] text-[var(--role-text-muted)] space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Wine className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span>{ev.seatingPreference}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span>{ev.decorationPreference}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--role-text-muted)]">
                    <Calendar className="h-3.5 w-3.5" />
                    Requested {ev.createdAt}
                  </span>
                  <span className="font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                    Est. {formatINR(ev.estimatedPackageInr)}
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
