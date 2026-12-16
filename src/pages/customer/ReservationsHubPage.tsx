import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
} from '../../components/crystal';
import { DigitalBookingPassModal } from '../../components/reservations/DigitalBookingPassModal';
import { IndividualSeatSelectorPanel } from '../../components/reservations/IndividualSeatSelectorPanel';
import { LiquidAvailabilityCalendar } from '../../components/reservations/LiquidAvailabilityCalendar';
import { SmartWaitlistDrawerCard } from '../../components/reservations/SmartWaitlistDrawerCard';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import type { DemoReservation } from '../../data/indianDemoData';
import { useAuth } from '../../hooks/useAuth';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem, type EventOccasion } from '../../hooks/useRestoraEcosystem';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import { formatDisplayDate, formatIsoDate } from '../../lib/crystalCalendar';
import { isSupabaseConfigured } from '../../lib/supabase';
import { isUuid } from '../../services/dynamicBackendSync';
import { reservationService } from '../../services/reservationService';
import {
  buildGroupTableArrangement,
  DEMO_PAYMENT_OPTIONS,
  extractSelectableSeatsByCategory,
  filterRestaurantsForReservation,
  findHotelForRestaurant,
  generateDemoConfirmationCode,
  generateMockTimeSlots,
  RESERVATION_MODES,
  SEATING_PREFERENCE_OPTIONS,
  SPECIAL_OCCASION_OPTIONS,
  type ReservationCategoryType,
} from '../../services/reservations/reservationEcosystemRules';

const ELEVEN_STEPS = [
  { num: 1, label: 'Property', stage: 1 },
  { num: 2, label: 'Restaurant', stage: 1 },
  { num: 3, label: 'Date', stage: 1 },
  { num: 4, label: 'Time', stage: 1 },
  { num: 5, label: 'Party Size', stage: 1 },
  { num: 6, label: 'Seating', stage: 2 },
  { num: 7, label: '3D Seats', stage: 2 },
  { num: 8, label: 'Occasion', stage: 2 },
  { num: 9, label: 'Review', stage: 3 },
  { num: 10, label: 'Payment', stage: 3 },
  { num: 11, label: 'Confirmed', stage: 4 },
] as const;

const PARTY_SIZE_PRESETS = [2, 4, 6, 8, 12, 16];

export const ReservationsHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const { restaurants, hotels } = useLiveCatalog();
  const { toast } = useToast();
  const { addBooking, tables } = useOrderTracking();
  const { createEventBooking } = useRestoraEcosystem();
  const { logActivity } = useRestora3Ecosystem();
  const {
    getLayout,
    getSelectedSeatIds,
    toggleSeatForVenue,
    clearSelectedSeats,
    reserveSelectedSeats,
  } = useVirtualDining();

  const initialModeParam = searchParams.get('mode') as ReservationCategoryType | null;
  const initialRestaurantParam = searchParams.get('restaurant');
  const initialStageParam = Number(searchParams.get('stage') || '1');

  const [mode, setMode] = useState<ReservationCategoryType>(
    RESERVATION_MODES.some((m) => m.id === initialModeParam)
      ? (initialModeParam as ReservationCategoryType)
      : 'hotel_restaurant'
  );
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(
    initialStageParam === 2 ? 2 : initialStageParam === 3 ? 3 : 1
  );

  const [selectedPropertyOrCity, setSelectedPropertyOrCity] = useState<string>('all');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>(
    initialRestaurantParam &&
      restaurants.some((r) => r.id === initialRestaurantParam)
      ? initialRestaurantParam
      : restaurants[0]?.id ?? ''
  );

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedTime, setSelectedTime] = useState<string>('19:30');
  const [waitlistSlotTime, setWaitlistSlotTime] = useState<string | null>(null);
  const [partySize, setPartySize] = useState<number>(4);
  const [seatingPreference, setSeatingPreference] = useState<string>('Window Seating');
  const [occasion, setOccasion] = useState<string>('None');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [guestName, setGuestName] = useState<string>(
    profile?.full_name || (demoAllowed ? 'Ananya Sharma' : '')
  );
  const [guestPhone, setGuestPhone] = useState<string>(
    profile?.phone || (demoAllowed ? '+91 98201 44120' : '')
  );
  const [guestEmail, setGuestEmail] = useState<string>(
    profile?.email || (demoAllowed ? 'ananya.sharma@restora.demo' : '')
  );
  const [paymentOption, setPaymentOption] =
    useState<NonNullable<DemoReservation['paymentOption']>>('pay_at_venue');

  const [confirmedBooking, setConfirmedBooking] = useState<DemoReservation | null>(null);
  const [passModalOpen, setPassModalOpen] = useState(false);

  // Sync property selection if restaurant query param provided
  useEffect(() => {
    if (!initialRestaurantParam) return;
    const hotel = findHotelForRestaurant(initialRestaurantParam);
    if (hotel) {
      setSelectedPropertyOrCity(`hotel:${hotel.id}`);
    }
  }, [initialRestaurantParam]);

  // Property & Destination options
  const propertyOrCityOptions = useMemo(() => {
    const cities = Array.from(new Set(restaurants.map((r) => r.city)));
    return [
      {
        value: 'all',
        label: 'All Luxury Properties & Destinations',
        description: `${hotels.length} hotels · ${restaurants.length} restaurants`,
      },
      ...hotels.map((h) => ({
        value: `hotel:${h.id}`,
        label: `${h.name} (${h.city})`,
        description: h.propertyCategory,
      })),
      ...cities.map((c) => ({
        value: `city:${c}`,
        label: `${c} — Citywide Collection`,
        description: 'All curated dining rooms in destination',
      })),
    ];
  }, [hotels, restaurants]);

  const filteredRestaurants = useMemo(() => {
    const normalizedDest =
      selectedPropertyOrCity === 'all'
        ? 'all'
        : selectedPropertyOrCity.replace(/^(hotel:|city:)/, '');
    return filterRestaurantsForReservation({
      restaurants,
      mode,
      destinationOrProperty: normalizedDest,
    });
  }, [mode, restaurants, selectedPropertyOrCity]);

  // Keep selectedRestaurantId valid whenever filters narrow the list
  useEffect(() => {
    if (
      filteredRestaurants.length > 0 &&
      !filteredRestaurants.some((r) => r.id === selectedRestaurantId)
    ) {
      setSelectedRestaurantId(filteredRestaurants[0].id);
    }
  }, [filteredRestaurants, selectedRestaurantId]);

  const activeRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedRestaurantId) ?? restaurants[0],
    [restaurants, selectedRestaurantId]
  );

  const associatedHotel = useMemo(
    () => (activeRestaurant ? findHotelForRestaurant(activeRestaurant.id) : undefined),
    [activeRestaurant]
  );

  const timeSlots = useMemo(
    () =>
      generateMockTimeSlots(
        activeRestaurant?.id ?? '',
        selectedDate,
        partySize,
        seatingPreference
      ),
    [activeRestaurant?.id, partySize, seatingPreference, selectedDate]
  );

  // Sync selectedTime if current time became waitlist_only on date switch
  useEffect(() => {
    const match = timeSlots.find((s) => s.value === selectedTime);
    if (!match || match.state === 'waitlist_only') {
      const firstOpen = timeSlots.find((s) => s.state !== 'waitlist_only');
      if (firstOpen) setSelectedTime(firstOpen.value);
    }
  }, [selectedTime, timeSlots]);

  // Live 3D Seat state from shared Virtual Dining context
  const venueLayout = useMemo(
    () => getLayout(activeRestaurant?.id ?? 'unassigned'),
    [activeRestaurant?.id, getLayout]
  );
  const selectedSeatIds = getSelectedSeatIds(activeRestaurant?.id ?? '');
  const allVenueSeats = useMemo(
    () => extractSelectableSeatsByCategory(venueLayout, 'all'),
    [venueLayout]
  );
  const selectedSeatDescriptors = useMemo(
    () => allVenueSeats.filter((s) => selectedSeatIds.includes(s.seatId)),
    [allVenueSeats, selectedSeatIds]
  );

  const groupArrangement = useMemo(
    () =>
      (partySize >= 6 || mode === 'group_dining') && activeRestaurant
        ? buildGroupTableArrangement({
            guestCount: partySize,
            preferredZone: seatingPreference,
            occasion: occasion === 'None' ? 'Group Celebration' : occasion,
            restaurantName: activeRestaurant.name,
            date: selectedDate,
            time: selectedTime,
          })
        : null,
    [activeRestaurant, mode, occasion, partySize, seatingPreference, selectedDate, selectedTime]
  );

  const handleModeSwitch = (nextMode: ReservationCategoryType) => {
    setMode(nextMode);
    const cfg = RESERVATION_MODES.find((m) => m.id === nextMode);
    if (cfg) {
      if (nextMode === 'group_dining' && partySize < 6) {
        setPartySize(cfg.defaultPartySize);
      } else if (nextMode === 'private_dining' && partySize < 6) {
        setPartySize(cfg.defaultPartySize);
        setSeatingPreference('Private Dining Suite');
      } else if (nextMode === 'event' && partySize < 8) {
        setPartySize(cfg.defaultPartySize);
        setSeatingPreference('Private Dining Suite');
      } else if (nextMode === 'special_occasion') {
        setOccasion('Romantic Anniversary');
      }
    }
    if (stage === 4) setStage(1);
  };

  const handleToggleSeat = (seatId: string) => {
    if (!activeRestaurant) return;
    const res = toggleSeatForVenue(activeRestaurant.id, seatId);
    if (!res.ok) {
      toast({
        title: 'Seat Unavailable',
        description: res.reason ?? 'This seat cannot be selected right now.',
        variant: 'info',
      });
    }
  };

  const handleCopyGroupSummary = () => {
    if (!groupArrangement) return;
    try {
      navigator.clipboard?.writeText(groupArrangement.sharedSummary);
    } catch {
      // ignore clipboard restrictions inside iframes
    }
    toast({
      title: 'Shared Group Summary Ready',
      description: 'Copied multi-table arrangement details for your guests.',
      variant: 'success',
    });
  };

  const handleConfirmReservation = async () => {
    if (!activeRestaurant) {
      toast({
        title: 'No restaurant selected',
        description: 'Please select an approved restaurant first.',
        variant: 'error',
      });
      return;
    }

    if (!demoAllowed && (!guestName.trim() || !guestEmail.trim())) {
      toast({
        title: 'Guest details required',
        description: 'Please enter your name and email address to confirm your reservation.',
        variant: 'info',
      });
      return;
    }

    const availableFloorTable =
      tables.find((t) => t.status === 'available' && t.capacity >= Math.min(partySize, 8)) ??
      tables.find((t) => t.status === 'available') ??
      tables[0];

    let bookingCode = generateDemoConfirmationCode(mode);
    let persistedBookingId = `res-${Date.now()}`;

    if (!demoAllowed && isSupabaseConfigured && isUuid(activeRestaurant.id)) {
      if (!profile?.id) {
        toast({
          title: 'Sign in required to complete reservation',
          description: 'Redirecting you to sign in so we can confirm your booking securely.',
          variant: 'info',
        });
        navigate('/login?next=%2Freservations');
        return;
      }
      const availRes = await reservationService.getAvailableTables({
        restaurantId: activeRestaurant.id,
        reservationDate: selectedDate,
        startTime: selectedTime,
        partySize,
      });
      const liveTable = availRes.data?.[0];
      if (!liveTable?.table_id) {
        toast({
          title: 'No available table found',
          description:
            availRes.error ?? 'No bookable dining tables match this date, time, and party size in Supabase.',
          variant: 'error',
        });
        return;
      }
      const rpcRes = await reservationService.createReservation({
        restaurantId: activeRestaurant.id,
        tableId: liveTable.table_id,
        reservationDate: selectedDate,
        startTime: selectedTime,
        partySize,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim() || undefined,
        specialRequests: specialRequests.trim() || undefined,
      });
      if (rpcRes.error || !rpcRes.data) {
        toast({
          title: 'Reservation could not be confirmed',
          description: rpcRes.error ?? 'Table is no longer available for this slot.',
          variant: 'error',
        });
        return;
      }
      bookingCode = rpcRes.data.booking_code ?? bookingCode;
      persistedBookingId = rpcRes.data.id ?? persistedBookingId;
      if (rpcRes.emailDispatch?.sent) {
        toast({
          title: 'Booking Confirmation Email Sent',
          description: `Dispatched to ${guestEmail.trim()} (${bookingCode}).`,
          variant: 'success',
        });
      }
    }

    const primarySeat = selectedSeatDescriptors[0];
    const resolvedTableNumber =
      primarySeat?.tableCode ??
      groupArrangement?.arrangementCode ??
      availableFloorTable?.tableNumber ??
      'T-01';

    const resolvedSection =
      primarySeat?.zoneName ?? seatingPreference ?? availableFloorTable?.section ?? 'Main Hall';

    const chosenPayment =
      DEMO_PAYMENT_OPTIONS.find((p) => p.id === paymentOption) ?? DEMO_PAYMENT_OPTIONS[0];

    const createdAtLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newBooking: DemoReservation = {
      id: persistedBookingId,
      bookingCode,
      restaurantId: activeRestaurant.id,
      restaurantName: activeRestaurant.name,
      city: activeRestaurant.city,
      guestName: guestName.trim() || 'RESTORA Guest',
      guestPhone: guestPhone.trim() || '',
      guestEmail: guestEmail.trim() || '',
      date: selectedDate,
      time: selectedTime,
      partySize,
      tableNumber: resolvedTableNumber,
      section: resolvedSection,
      status: 'confirmed',
      specialRequests: specialRequests.trim() || undefined,
      reservationType: mode,
      propertyId: associatedHotel?.id,
      propertyName: associatedHotel?.name,
      seatingPreference,
      selectedSeatCodes:
        selectedSeatDescriptors.length > 0
          ? selectedSeatDescriptors.map((s) => s.seatCode)
          : undefined,
      selectedSeatType: primarySeat?.seatingTypeLabel,
      occasion: occasion === 'None' ? undefined : occasion,
      paymentOption,
      depositAmountInr: chosenPayment.depositInr,
      tableArrangement: groupArrangement?.arrangementLabel,
      historyLog: [
        {
          label: `Reservation ${bookingCode} submitted for ${partySize} guests at ${activeRestaurant.name}`,
          timestamp: `${selectedDate} · ${createdAtLabel}`,
        },
        ...(selectedSeatDescriptors.length > 0
          ? [
              {
                label: `3D Individual seats locked: ${selectedSeatDescriptors
                  .map((s) => `${s.seatCode} (${s.tableCode})`)
                  .join(', ')}`,
                timestamp: 'Virtual Dining Sync',
              },
            ]
          : []),
        {
          label: `Simulated confirmation issued (${chosenPayment.label}) · Synced to Host & Owner Portals`,
          timestamp: 'Confirmed',
        },
      ],
    };

    addBooking(newBooking);

    if (selectedSeatIds.length > 0) {
      reserveSelectedSeats(activeRestaurant.id, bookingCode, newBooking.guestName);
    }

    if (mode === 'private_dining' || mode === 'event') {
      const mappedOccasion: EventOccasion =
        mode === 'private_dining'
          ? 'Private Dining'
          : occasion.includes('Birthday')
          ? 'Birthday Celebration'
          : occasion.includes('Anniversary')
          ? 'Anniversary'
          : occasion.includes('Corporate')
          ? 'Corporate Dinner'
          : 'Special Celebration';

      createEventBooking({
        restaurantId: activeRestaurant.id,
        restaurantName: activeRestaurant.name,
        occasion: mappedOccasion,
        guestName: newBooking.guestName,
        guestEmail: newBooking.guestEmail,
        guestCount: partySize,
        date: selectedDate,
        time: selectedTime,
        seatingPreference,
        decorationPreference:
          occasion !== 'None'
            ? `${occasion} bespoke floral & candle setup`
            : 'Signature architectural candle styling',
        specialRequirements:
          specialRequests.trim() || 'Curated hospitality setup via RESTORA Reservations Hub',
        estimatedPackageInr: partySize * 3200,
      });
    }

    logActivity({
      portal: 'customer',
      category: 'reservation',
      actor: newBooking.guestName,
      title: `Confirmed ${bookingCode} at ${activeRestaurant.name}`,
      detail: `${selectedDate} at ${selectedTime} · ${partySize} guests · ${seatingPreference}`,
    });

    setConfirmedBooking(newBooking);
    setStage(4);
    toast({
      title: `Reservation Confirmed · ${bookingCode}`,
      description: demoAllowed
        ? 'Synced across My Bookings, 3D Seating, and Management Portals (Preview).'
        : 'Saved in Supabase and synced across your bookings.',
      variant: 'success',
    });
  };

  const handleStartNew = () => {
    setConfirmedBooking(null);
    setWaitlistSlotTime(null);
    setSpecialRequests('');
    setStage(1);
  };

  if (!activeRestaurant) {
    return (
      <div className="min-h-[65vh] max-w-3xl mx-auto px-4 py-16 flex items-center justify-center">
        <GlassCard variant="strong" className="p-8 sm:p-10 text-center space-y-4 w-full">
          <Sparkles className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Reservations Hub Ready
          </h1>
          <p className="text-sm text-[var(--role-text-muted)] max-w-md mx-auto leading-relaxed">
            No live partner restaurants are published in Supabase yet. Once a restaurant partner registers and receives approval, live dining tables and slots appear here.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/restaurants">
              <CrystalPrimaryButton size="sm">Browse Directory</CrystalPrimaryButton>
            </Link>
            <Link to="/signup/restaurant">
              <CrystalSecondaryButton size="sm">Register a Restaurant</CrystalSecondaryButton>
            </Link>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 pt-6 sm:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Hero Header */}
        <section className="rounded-[28px] border border-white/80 bg-gradient-to-br from-white/85 via-[#F7F3FB]/80 to-[#EAE2F2]/80 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_18px_50px_-18px_rgba(44,30,22,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6F4E37]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>RESTORA · Intelligent Reservation Ecosystem</span>
              </div>
              <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2A1D15]">
                Reserve Tables, Suites &amp; Individual 3D Seats
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#5E4A3D]">
                One seamless flow for luxury hotel dining, independent restaurants, private suites, group arrangements, and special events — live-synced with Virtual Dining and host portals.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#6F4E37]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  Simulated availability, demo waitlist alerts &amp; instant simulated booking confirmations
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/my-bookings"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/90 bg-white/80 px-4 py-2.5 text-xs font-semibold text-[#3C2A1E] shadow-sm transition hover:bg-white"
              >
                <Ticket className="h-3.5 w-3.5 text-[#6F4E37]" />
                <span>My Bookings</span>
              </Link>
              <Link
                to="/group-dining"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/90 bg-white/80 px-4 py-2.5 text-xs font-semibold text-[#3C2A1E] shadow-sm transition hover:bg-white"
              >
                <Users className="h-3.5 w-3.5 text-[#6F4E37]" />
                <span>Group Planner</span>
              </Link>
              <Link
                to="/waitlist"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/90 bg-white/80 px-4 py-2.5 text-xs font-semibold text-[#3C2A1E] shadow-sm transition hover:bg-white"
              >
                <Clock className="h-3.5 w-3.5 text-[#6F4E37]" />
                <span>Smart Waitlist</span>
              </Link>
            </div>
          </div>

          {/* 6 Reservation Experience Modes */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {RESERVATION_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeSwitch(item.id)}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? 'border-[#6F4E37] bg-[#6F4E37] text-white shadow-[0_12px_26px_-10px_rgba(111,78,55,0.7)]'
                      : 'border-white/85 bg-white/65 text-[#3B2A20] hover:bg-white'
                  }`}
                >
                  <span className="text-xs font-bold leading-snug">{item.shortLabel}</span>
                  <span
                    className={`mt-1 line-clamp-2 text-[11px] leading-relaxed ${
                      active ? 'text-white/85' : 'text-[#736257]'
                    }`}
                  >
                    {item.description}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 11-Step Transparent Journey Rail */}
          <div className="mt-5 overflow-x-auto pb-1">
            <div className="flex min-w-max items-center gap-1.5">
              {ELEVEN_STEPS.map((step) => {
                const completed = step.stage < stage || stage === 4;
                const current = step.stage === stage && stage !== 4;
                return (
                  <button
                    key={step.num}
                    type="button"
                    disabled={step.stage === 4 && !confirmedBooking}
                    onClick={() => {
                      if (step.stage <= 3) setStage(step.stage as 1 | 2 | 3);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all ${
                      completed
                        ? 'bg-emerald-50/90 text-emerald-800 border border-emerald-200/80'
                        : current
                        ? 'bg-[#6F4E37]/12 text-[#6F4E37] border border-[#6F4E37]/30'
                        : 'bg-white/55 text-[#7A6A5F] border border-white/75'
                    }`}
                  >
                    <span className="font-mono text-[10px]">{step.num}.</span>
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main 2-Column Interactive Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Flow Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {stage === 1 && (
              <GlassCard className="p-5 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E4E2]/80 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
                      Steps 1 – 5 · Property, Venue &amp; Availability
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#2A1D15]">
                      Select destination, restaurant, date, time &amp; party size
                    </h2>
                  </div>
                </div>

                {/* Steps 1 & 2: Property / Destination & Restaurant */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <LiquidGlassSelect
                    label="1. Destination or Luxury Property"
                    value={selectedPropertyOrCity}
                    onChange={setSelectedPropertyOrCity}
                    options={propertyOrCityOptions}
                    searchable
                  />

                  <LiquidGlassSelect
                    label="2. Restaurant Venue"
                    value={activeRestaurant.id}
                    onChange={(val) => {
                      setSelectedRestaurantId(val);
                      setWaitlistSlotTime(null);
                    }}
                    options={filteredRestaurants.map((r) => ({
                      value: r.id,
                      label: r.name,
                      description: `${r.city} · ${r.cuisine}`,
                    }))}
                    searchable
                  />
                </div>

                {/* Selected Restaurant Snapshot Strip */}
                <div className="flex flex-col gap-3 rounded-2xl border border-white/85 bg-white/70 p-3.5 sm:flex-row sm:items-center">
                  {activeRestaurant.cover_image_url && (
                    <img
                      src={activeRestaurant.cover_image_url}
                      alt={activeRestaurant.name}
                      className="h-16 w-full rounded-xl object-cover sm:w-24 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#2A1D15] truncate">
                        {activeRestaurant.name}
                      </h3>
                      {associatedHotel && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E6E0F0]/80 px-2 py-0.5 text-[11px] font-semibold text-[#5A3E2B]">
                          <Building2 className="h-3 w-3" />
                          {associatedHotel.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6B5A4E]">
                      <MapPin className="h-3.5 w-3.5 text-[#6F4E37]" />
                      <span>
                        {activeRestaurant.neighborhood ? `${activeRestaurant.neighborhood}, ` : ''}
                        {activeRestaurant.city} · {activeRestaurant.cuisine} · {'₹'.repeat(activeRestaurant.price_tier)}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Step 3: Calendar & Quick Date Picker */}
                <div className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                        3. Choose Date
                      </p>
                      <p className="text-xs text-[#6B5A4E]">
                        Tap any date on the Liquid Glass calendar or pick directly below.
                      </p>
                    </div>
                    <div className="w-full sm:w-60">
                      <LiquidGlassDatePicker
                        value={selectedDate}
                        onChange={(iso) => {
                          setSelectedDate(iso);
                          setWaitlistSlotTime(null);
                        }}
                        minDate={todayIso}
                      />
                    </div>
                  </div>
                  <LiquidAvailabilityCalendar
                    restaurantId={activeRestaurant.id}
                    selectedDate={selectedDate}
                    onSelectDate={(iso) => {
                      setSelectedDate(iso);
                      setWaitlistSlotTime(null);
                    }}
                    minDate={todayIso}
                  />
                </div>

                {/* Step 4: Time Slot Selector with Clear Availability States */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                        4. Choose Available Time
                      </p>
                      <p className="text-xs text-[#6B5A4E]">
                        Select an open time slot, or tap a full peak slot to join the Smart Waitlist.
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-[#7A6A5F]">
                      Simulated real-time dining slots
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {timeSlots.map((slot) => {
                      const isSelected =
                        selectedTime === slot.value && waitlistSlotTime !== slot.value;
                      const isWaitlistSelected = waitlistSlotTime === slot.value;
                      const stateBadge =
                        slot.state === 'available'
                          ? 'text-emerald-700 bg-emerald-50/90'
                          : slot.state === 'limited'
                          ? 'text-amber-700 bg-amber-50/90'
                          : 'text-rose-700 bg-rose-50/90';

                      return (
                        <button
                          key={slot.value}
                          type="button"
                          onClick={() => {
                            if (slot.state === 'waitlist_only') {
                              setWaitlistSlotTime(slot.value);
                            } else {
                              setWaitlistSlotTime(null);
                              setSelectedTime(slot.value);
                            }
                          }}
                          className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                            isSelected
                              ? 'border-[#6F4E37] bg-[#6F4E37] text-white shadow-[0_10px_24px_-8px_rgba(111,78,55,0.65)]'
                              : isWaitlistSelected
                              ? 'border-amber-500 bg-amber-50/90 text-[#2A1D15] ring-2 ring-amber-300/60'
                              : 'border-white/85 bg-white/70 text-[#2A1D15] hover:bg-white hover:border-[#6F4E37]/35'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-sm font-bold">{slot.value}</span>
                            <span
                              className={`text-[10px] font-semibold uppercase ${
                                isSelected ? 'text-white/80' : 'text-[#7A6A5F]'
                              }`}
                            >
                              {slot.period}
                            </span>
                          </div>
                          <span
                            className={`mt-1.5 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              isSelected ? 'bg-white/20 text-white' : stateBadge
                            }`}
                          >
                            {slot.note}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {waitlistSlotTime && (
                    <SmartWaitlistDrawerCard
                      restaurantId={activeRestaurant.id}
                      restaurantName={activeRestaurant.name}
                      date={selectedDate}
                      requestedTime={waitlistSlotTime}
                      partySize={partySize}
                      seatingPreference={seatingPreference}
                      guestName={guestName}
                      guestPhone={guestPhone}
                      onClaimAvailableSlot={(claimedTime) => {
                        setSelectedTime(claimedTime);
                        setWaitlistSlotTime(null);
                      }}
                    />
                  )}
                </div>

                {/* Step 5: Party Size & Automatic Multi-Table Group Preview */}
                <div className="space-y-3 border-t border-[#E5E4E2]/80 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                        5. Enter Party Size
                      </p>
                      <p className="text-xs text-[#6B5A4E]">
                        Parties of 6+ automatically generate a multi-table group arrangement.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-white/85 bg-white/80 px-2 py-1">
                      <button
                        type="button"
                        aria-label="Decrease guests"
                        onClick={() => setPartySize((p) => Math.max(1, p - 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E6E0F0]/70 text-sm font-bold text-[#3C2A1E] hover:bg-[#E6E0F0]"
                      >
                        −
                      </button>
                      <span className="min-w-[68px] text-center text-sm font-bold text-[#2A1D15]">
                        {partySize} Guests
                      </span>
                      <button
                        type="button"
                        aria-label="Increase guests"
                        onClick={() => setPartySize((p) => Math.min(30, p + 1))}
                        className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#6F4E37] text-sm font-bold text-white hover:bg-[#5E402C]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {PARTY_SIZE_PRESETS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPartySize(n)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          partySize === n
                            ? 'bg-[#6F4E37] text-white shadow-sm'
                            : 'border border-white/85 bg-white/70 text-[#4A3528] hover:bg-white'
                        }`}
                      >
                        {n} Guests
                      </button>
                    ))}
                  </div>

                  {groupArrangement && (
                    <div className="rounded-2xl border border-[#6F4E37]/25 bg-gradient-to-r from-[#F7F3FB]/90 to-white/85 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6F4E37]">
                            Multi-Table Group Arrangement ({groupArrangement.tableCount} Tables)
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#2A1D15]">
                            {groupArrangement.arrangementLabel} · Code {groupArrangement.arrangementCode}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B5A4E]">
                            {groupArrangement.layoutNotes}
                          </p>
                        </div>
                        <CrystalSecondaryButton
                          type="button"
                          size="sm"
                          onClick={handleCopyGroupSummary}
                        >
                          <Copy className="h-3.5 w-3.5 mr-1.5" />
                          Copy Shared Summary
                        </CrystalSecondaryButton>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <CrystalPrimaryButton type="button" onClick={() => setStage(2)}>
                    <span>Continue to Seating &amp; 3D Seats</span>
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </CrystalPrimaryButton>
                </div>
              </GlassCard>
            )}

            {stage === 2 && (
              <GlassCard className="p-5 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E4E2]/80 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
                      Steps 6 – 8 · Seating, Individual 3D Seats &amp; Occasion
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#2A1D15]">
                      Personalize your seating environment &amp; celebration notes
                    </h2>
                  </div>
                </div>

                {/* Step 6: Seating Preference */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                    6. Select Seating Preference
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {SEATING_PREFERENCE_OPTIONS.map((opt) => {
                      const active = seatingPreference === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSeatingPreference(opt.value)}
                          className={`rounded-2xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#6F4E37] bg-[#6F4E37] text-white shadow-[0_10px_24px_-8px_rgba(111,78,55,0.65)]'
                              : 'border-white/85 bg-white/70 text-[#2A1D15] hover:bg-white'
                          }`}
                        >
                          <p className="text-sm font-bold">{opt.label}</p>
                          <p
                            className={`mt-1 text-[11px] leading-relaxed ${
                              active ? 'text-white/85' : 'text-[#6B5A4E]'
                            }`}
                          >
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 7: Optional Individual Seat Selection (Connected to 3D Virtual Dining) */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                    7. Optional Individual Seat Selection
                  </p>
                  <IndividualSeatSelectorPanel
                    restaurantId={activeRestaurant.id}
                    restaurantName={activeRestaurant.name}
                    partySize={partySize}
                    selectedSeatIds={selectedSeatIds}
                    onToggleSeat={handleToggleSeat}
                    onClearSeats={() => clearSelectedSeats(activeRestaurant.id)}
                  />
                </div>

                {/* Step 8: Occasion, Special Requests & Guest Contact */}
                <div className="space-y-4 border-t border-[#E5E4E2]/80 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                    8. Occasion, Special Requests &amp; Guest Details
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <LiquidGlassSelect
                      label="Special Occasion"
                      value={occasion}
                      onChange={setOccasion}
                      options={SPECIAL_OCCASION_OPTIONS.map((o) => ({
                        value: o.value,
                        label: o.label,
                      }))}
                    />
                    <GlassInput
                      label="Primary Guest Name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Full name for host desk"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <GlassInput
                      label="Mobile Phone"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+91 98201 44120"
                    />
                    <GlassInput
                      label="Confirmation Email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="guest@restora.demo"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4A3528] mb-1.5">
                      Special Requests (Dietary preferences, floral setup, accessibility)
                    </label>
                    <textarea
                      rows={3}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="e.g., Jain tasting menu for 2 guests, quiet lakeside view, celebration cake note..."
                      className="w-full rounded-2xl border border-white/85 bg-white/75 px-4 py-3 text-sm text-[#2A1D15] outline-none transition focus:border-[#6F4E37] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <CrystalSecondaryButton type="button" onClick={() => setStage(1)}>
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Back to Date &amp; Time
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton type="button" onClick={() => setStage(3)}>
                    <span>Review Booking &amp; Payment</span>
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </CrystalPrimaryButton>
                </div>
              </GlassCard>
            )}

            {stage === 3 && (
              <GlassCard className="p-5 sm:p-7 space-y-6">
                <div className="border-b border-[#E5E4E2]/80 pb-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
                    Steps 9 – 10 · Review Summary &amp; Demo Payment Choice
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#2A1D15]">
                    Verify your reservation details and confirm
                  </h2>
                </div>

                {/* Step 9: Review Summary */}
                <div className="rounded-2xl border border-white/90 bg-white/75 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6F4E37]">
                        9. Booking Summary
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-[#2A1D15]">
                        {activeRestaurant.name}
                      </h3>
                      <p className="text-xs text-[#6B5A4E]">
                        {associatedHotel ? `${associatedHotel.name} · ` : ''}
                        {activeRestaurant.neighborhood ? `${activeRestaurant.neighborhood}, ` : ''}
                        {activeRestaurant.city}
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#E6E0F0]/80 px-3 py-1 text-xs font-semibold text-[#5A3E2B]">
                      {RESERVATION_MODES.find((m) => m.id === mode)?.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
                    <div className="rounded-xl bg-[#FAF8FC] p-3">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">Date</p>
                      <p className="mt-0.5 text-sm font-bold text-[#2A1D15]">
                        {formatDisplayDate(selectedDate)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAF8FC] p-3">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">Time</p>
                      <p className="mt-0.5 text-sm font-bold text-[#2A1D15]">{selectedTime}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF8FC] p-3">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                        Party Size
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#2A1D15]">
                        {partySize} Guests
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAF8FC] p-3">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                        Seating
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#2A1D15] truncate">
                        {seatingPreference}
                      </p>
                    </div>
                  </div>

                  {selectedSeatDescriptors.length > 0 && (
                    <div className="rounded-xl border border-[#6F4E37]/20 bg-[#6F4E37]/5 px-3.5 py-2.5 text-xs text-[#3C2A1E]">
                      <span className="font-bold text-[#6F4E37]">Selected 3D Seats: </span>
                      {selectedSeatDescriptors
                        .map((s) => `${s.seatCode} (Table ${s.tableCode} · ${s.seatingTypeLabel})`)
                        .join(', ')}
                    </div>
                  )}

                  {groupArrangement && (
                    <div className="rounded-xl border border-[#6F4E37]/20 bg-[#F4EFF9]/80 px-3.5 py-2.5 text-xs text-[#3C2A1E]">
                      <span className="font-bold text-[#6F4E37]">Group Arrangement: </span>
                      {groupArrangement.arrangementLabel} ({groupArrangement.arrangementCode})
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-xs text-[#5E4A3D]">
                    <span>
                      <strong>Guest:</strong> {guestName} ({guestPhone})
                    </span>
                    {occasion !== 'None' && (
                      <span>
                        <strong>Occasion:</strong> {occasion}
                      </span>
                    )}
                    {specialRequests.trim() && (
                      <span>
                        <strong>Notes:</strong> {specialRequests}
                      </span>
                    )}
                  </div>
                </div>

                {/* Step 10: Demo Payment Method or Pay-at-Venue */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                      10. Select Demo Payment Method or Pay-at-Venue
                    </p>
                    <span className="text-[11px] font-medium text-[#7A6A5F]">
                      Demo only · No real payment is charged
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {DEMO_PAYMENT_OPTIONS.map((opt) => {
                      const active = paymentOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentOption(opt.id)}
                          className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? 'border-[#6F4E37] bg-[#6F4E37]/10 ring-2 ring-[#6F4E37]/25'
                              : 'border-white/85 bg-white/70 hover:bg-white'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#2A1D15]">
                              <CreditCard className="h-4 w-4 text-[#6F4E37]" />
                              {opt.label}
                            </span>
                            <span className="rounded-lg bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#6F4E37]">
                              {opt.depositInr === 0 ? '₹0 Now' : `₹${opt.depositInr} Demo`}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#6B5A4E]">{opt.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <CrystalSecondaryButton type="button" onClick={() => setStage(2)}>
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Back to Seating
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton type="button" onClick={handleConfirmReservation}>
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                    Confirm Simulated Reservation
                  </CrystalPrimaryButton>
                </div>
              </GlassCard>
            )}

            {stage === 4 && confirmedBooking && (
              <GlassCard className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E4E2]/80 pb-5">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                        Step 11 · Simulated Booking Confirmed
                      </p>
                      <h2 className="mt-1 text-2xl font-extrabold text-[#2A1D15]">
                        Your Table at {confirmedBooking.restaurantName} is Reserved
                      </h2>
                      <p className="mt-1 text-xs text-[#6B5A4E]">
                        Demo Confirmation{' '}
                        <span className="font-mono font-bold text-[#6F4E37]">
                          {confirmedBooking.bookingCode}
                        </span>{' '}
                        has been synced to My Bookings, 3D Seating, Staff Floor Command, and Owner Portal.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-white/90 bg-white/75 p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                      Confirmation No.
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#6F4E37]">
                      {confirmedBooking.bookingCode}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/90 bg-white/75 p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                      Date &amp; Time
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#2A1D15]">
                      {confirmedBooking.date} · {confirmedBooking.time}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/90 bg-white/75 p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                      Table &amp; Zone
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#2A1D15]">
                      {confirmedBooking.tableNumber} · {confirmedBooking.section}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/90 bg-white/75 p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A6A5F]">
                      Party Size
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#2A1D15]">
                      {confirmedBooking.partySize} Guests
                    </p>
                  </div>
                </div>

                {confirmedBooking.selectedSeatCodes &&
                  confirmedBooking.selectedSeatCodes.length > 0 && (
                    <div className="rounded-2xl border border-[#6F4E37]/20 bg-[#6F4E37]/5 p-4 text-xs text-[#3C2A1E]">
                      <span className="font-bold text-[#6F4E37]">Locked 3D Seats: </span>
                      {confirmedBooking.selectedSeatCodes.join(', ')}
                      {confirmedBooking.selectedSeatType
                        ? ` (${confirmedBooking.selectedSeatType})`
                        : ''}
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <CrystalPrimaryButton
                    type="button"
                    onClick={() => setPassModalOpen(true)}
                  >
                    <QrCode className="h-4 w-4 mr-1.5" />
                    Open Digital Booking Pass
                  </CrystalPrimaryButton>
                  <Link
                    to="/my-bookings"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#6F4E37]/25 bg-white/85 px-5 py-2.5 text-sm font-semibold text-[#3C2A1E] transition hover:bg-white"
                  >
                    <Ticket className="h-4 w-4 text-[#6F4E37]" />
                    Manage in My Bookings
                  </Link>
                  <CrystalSecondaryButton type="button" onClick={handleStartNew}>
                    Create Another Reservation
                  </CrystalSecondaryButton>
                </div>
              </GlassCard>
            )}
          </div>

          {/* Right Sticky Live Concierge Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <GlassCard className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E4E2]/80 pb-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
                    Live Booking Brief
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-[#2A1D15]">
                    {activeRestaurant.name}
                  </h3>
                </div>
                <UtensilsCrossed className="h-5 w-5 text-[#6F4E37]" />
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#7A6A5F]">Experience</dt>
                  <dd className="font-semibold text-[#2A1D15]">
                    {RESERVATION_MODES.find((m) => m.id === mode)?.shortLabel}
                  </dd>
                </div>
                {associatedHotel && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#7A6A5F]">Property</dt>
                    <dd className="font-semibold text-[#2A1D15] text-right">
                      {associatedHotel.name}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1 text-[#7A6A5F]">
                    <Calendar className="h-3.5 w-3.5" /> Date
                  </dt>
                  <dd className="font-semibold text-[#2A1D15]">
                    {formatDisplayDate(selectedDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1 text-[#7A6A5F]">
                    <Clock className="h-3.5 w-3.5" /> Time
                  </dt>
                  <dd className="font-semibold text-[#2A1D15]">{selectedTime}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1 text-[#7A6A5F]">
                    <Users className="h-3.5 w-3.5" /> Party Size
                  </dt>
                  <dd className="font-semibold text-[#2A1D15]">{partySize} Guests</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="flex items-center gap-1 text-[#7A6A5F]">
                    <Armchair className="h-3.5 w-3.5" /> Seating
                  </dt>
                  <dd className="font-semibold text-[#2A1D15]">{seatingPreference}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#7A6A5F]">3D Seats</dt>
                  <dd className="font-semibold text-[#6F4E37] text-right">
                    {selectedSeatDescriptors.length > 0
                      ? selectedSeatDescriptors.map((s) => s.seatCode).join(', ')
                      : 'Host Assigned'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#7A6A5F]">Occasion</dt>
                  <dd className="font-semibold text-[#2A1D15] text-right">
                    {occasion === 'None' ? 'Standard Dining' : occasion}
                  </dd>
                </div>
              </dl>

              <div className="rounded-2xl border border-[#E5E4E2]/80 bg-white/70 p-3 text-[11px] text-[#6B5A4E]">
                All bookings sync instantly across Customer My Bookings, 3D Virtual Seat maps, Staff Floor Command, and Owner Operations.
              </div>
            </GlassCard>
          </aside>
        </div>
      </div>

      <DigitalBookingPassModal
        booking={confirmedBooking}
        isOpen={passModalOpen}
        onClose={() => setPassModalOpen(false)}
      />
    </div>
  );
};
