import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Wine,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  FloatingGlassIconButton,
  GlassCard,
  GlassModal,
  LiquidGlassTabs,
  type TimeSlotOption,
} from '../components/crystal';
import { VenueMapAndDirections } from '../components/discovery/VenueMapAndDirections';
import { LiveRestaurantActivity } from '../components/operations/LiveRestaurantActivity';
import { VerifiedReviewsSection } from '../components/reviews/VerifiedReviewsSection';
import { FloorPlanCanvas } from '../components/tables/FloorPlanCanvas';
import { QuickOrderFoodModal } from '../components/orders/OrderStatusCard';
import { MultiStepReservationPanel } from '../components/reservations/MultiStepReservationPanel';
import { RestaurantCard, useToast } from '../components/ui';
import { isDemoModeEnabled } from '../config/environment';
import {
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
  formatINR,
  type DemoFloorTable,
  type DemoReservation,
} from '../data/indianDemoData';
import { resolveVenueGeoProfile } from '../data/indianLocationsData';
import { useAuth } from '../hooks/useAuth';
import { useBookingDraft } from '../hooks/useBookingDraft';
import { useCustomerPayments } from '../hooks/useCustomerPayments';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useQrRegistry } from '../hooks/useQrRegistry';
import { useRestoraEcosystem } from '../hooks/useRestoraEcosystem';
import { useVirtualDining } from '../hooks/useVirtualDining';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatTime12Hour } from '../lib/reservationRules';
import { getRelatedRestaurants, getVenueFacilities } from '../lib/reservationWizard';
import { createQrMenuService } from '../services/qrMenuService';
import { createReservationService } from '../services/reservationService';
import { createRestaurantService } from '../services/restaurantService';
import { portalService } from '../services/portalService';
import { findParentHotelForRestaurant } from '../services/hospitalityNetwork/hospitalityNetworkRules';
import { computeVenueSeatingStats } from '../services/virtualDining/virtualDiningRules';
import type { MenuCategory, MenuItem } from '../types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS: TimeSlotOption[] = [
  { value: '12:30', label: '12:30', available: true },
  { value: '13:30', label: '13:30', available: true },
  { value: '18:00', label: '18:00', available: false },
  { value: '18:30', label: '18:30', available: true },
  { value: '19:30', label: '19:30', available: true },
  { value: '20:30', label: '20:30', available: true },
  { value: '21:15', label: '21:15', available: true },
  { value: '22:00', label: '22:00', available: false },
  { value: '22:30', label: '22:30', available: true },
];

export const RestaurantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated, profile } = useAuth();
  const {
    getRestaurantDraft,
    updateRestaurantDraft,
    addDishToRestaurantDraft,
    updateDishQtyInRestaurantDraft,
    clearRestaurantDraft,
  } = useBookingDraft();
  const { processDemoPayment } = useCustomerPayments();
  const { tables, addBooking, placeFoodOrder } = useOrderTracking();
  const { getQrForRestaurantTable } = useQrRegistry();
  const { verifiedReviews } = useRestoraEcosystem();
  const { getLayout } = useVirtualDining();

  const { restaurants: allRestaurants, hotels, menuItems: catalogMenuItems, favoriteIds, toggleFavorite } =
    useLiveCatalog();
  const restaurant = useMemo(
    () =>
      (id ? allRestaurants.find((r) => r.id === id || r.slug === id) : undefined) ??
      allRestaurants[0],
    [allRestaurants, id]
  );

  const [liveMenuCategories, setLiveMenuCategories] = useState<MenuCategory[]>(() =>
    isDemoModeEnabled() ? DEMO_MENU_CATEGORIES : []
  );
  const [liveVenueMenu, setLiveVenueMenu] = useState<MenuItem[]>(() =>
    isDemoModeEnabled() ? DEMO_MENU_ITEMS : []
  );
  const [liveFloorTables, setLiveFloorTables] = useState<DemoFloorTable[]>(tables);

  useEffect(() => {
    if (isDemoModeEnabled() || !isSupabaseConfigured || !supabase || !restaurant?.id) return;
    let active = true;
    const svc = createRestaurantService(supabase);
    void Promise.all([
      svc.getRestaurantDetailBundle(restaurant.id),
      portalService.getRestaurantTables(restaurant.id),
    ]).then(([bundleRes, tablesRes]) => {
      if (!active) return;
      const bundle = bundleRes.data;
      if (bundle?.categories?.length) setLiveMenuCategories(bundle.categories);
      if (bundle?.menuItems?.length) setLiveVenueMenu(bundle.menuItems);
      if (tablesRes.data?.length) {
        setLiveFloorTables(
          tablesRes.data.map((t, idx) => ({
            id: t.id,
            tableNumber: t.table_number,
            name: t.label ?? `Table ${t.table_number}`,
            section: (t.section === 'Courtyard' || t.section === 'Garden' || t.section === 'Rooftop'
              ? t.section
              : 'AC Hall') as DemoFloorTable['section'],
            capacity: t.capacity,
            minPartySize: t.min_party_size ?? 1,
            status: t.status === 'inactive' ? 'unavailable' : t.status,
            x: 16 + (idx % 4) * 22,
            y: 22 + Math.floor(idx / 4) * 26,
            shape: (t.capacity >= 6 ? 'rectangular' : 'round') as DemoFloorTable['shape'],
            qrToken: t.qr_code?.token ?? t.id,
            tableCategory: t.capacity >= 6 ? 'six_seater' : t.capacity <= 2 ? 'two_seater' : 'four_seater',
            assignedWaiter: t.assigned_staff_name ?? 'Floor Host',
            seatingNotes: `${t.section} · Seats ${t.capacity}`,
          }))
        );
      }
    });
    return () => {
      active = false;
    };
  }, [restaurant?.id]);

  if (!restaurant) {
    return (
      <div className="pt-28 pb-16 max-w-4xl mx-auto px-4 text-center space-y-4">
        <GlassCard className="p-10 space-y-3">
          <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Restaurant Not Found or Not Yet Published
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            No approved restaurant matching this address exists in Supabase yet.
          </p>
          <CrystalPrimaryButton onClick={() => navigate('/restaurants')}>
            Browse Verified Restaurants
          </CrystalPrimaryButton>
        </GlassCard>
      </div>
    );
  }

  const venueGeo = useMemo(() => resolveVenueGeoProfile(restaurant), [restaurant]);
  const draft = getRestaurantDraft(restaurant.id);

  const virtualLayout = useMemo(() => getLayout(restaurant.id), [getLayout, restaurant.id]);
  const virtualStats = useMemo(() => computeVenueSeatingStats(virtualLayout), [virtualLayout]);
  const parentHotel = useMemo(
    () => findParentHotelForRestaurant(restaurant.id, hotels),
    [hotels, restaurant.id]
  );

  const venueReviewCount = useMemo(
    () => verifiedReviews.filter((r) => r.restaurantId === restaurant.id).length,
    [restaurant.id, verifiedReviews]
  );

  const facilities = useMemo(() => getVenueFacilities(restaurant), [restaurant]);
  const relatedRestaurants = useMemo(
    () => getRelatedRestaurants(restaurant, allRestaurants, 3),
    [allRestaurants, restaurant]
  );

  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get('tab') === 'maps' ? 'maps' : 'menu'
  );
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const effectiveTables = !isDemoModeEnabled() && liveFloorTables.length > 0 ? liveFloorTables : tables;

  const selectedTable = useMemo<DemoFloorTable | null>(() => {
    if (draft.selectedTableId) {
      const found = effectiveTables.find((t) => t.id === draft.selectedTableId);
      if (found) return found;
    }
    return effectiveTables.find((t) => t.status === 'available' && t.capacity >= draft.partySize) ?? null;
  }, [draft.partySize, draft.selectedTableId, effectiveTables]);

  const activeTableQr = useMemo(() => {
    const tbl = selectedTable ?? effectiveTables[0];
    if (!tbl) return undefined;
    return getQrForRestaurantTable(restaurant.id, tbl.id);
  }, [effectiveTables, getQrForRestaurantTable, restaurant.id, selectedTable]);

  const activeTableQrPath = activeTableQr
    ? `/menu/${restaurant.id}/${activeTableQr.tableId}?token=${encodeURIComponent(
        activeTableQr.token
      )}`
    : `/menu/${restaurant.id}/${(selectedTable ?? effectiveTables[0])?.id ?? 'tbl-1'}`;

  const [confirmedBooking, setConfirmedBooking] = useState<DemoReservation | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  // Sync authenticated customer profile defaults & scroll back to booking panel when returning from login
  useEffect(() => {
    if (profile && isAuthenticated) {
      if (draft.guestName === 'Ananya Sharma' && profile.full_name !== 'Ananya Sharma') {
        updateRestaurantDraft(restaurant.id, {
          guestName: profile.full_name,
          guestEmail: profile.email,
          guestPhone: profile.phone || draft.guestPhone,
        });
      }
    }
  }, [draft.guestName, draft.guestPhone, isAuthenticated, profile, restaurant.id, updateRestaurantDraft]);

  useEffect(() => {
    if (searchParams.get('resumeBooking') === '1') {
      updateRestaurantDraft(restaurant.id, { step: 'review' });
      const timer = window.setTimeout(() => {
        document
          .getElementById('reservation-panel')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [restaurant.id, searchParams, updateRestaurantDraft]);

  const isFavorite = favoriteIds.includes(restaurant.id);

  const gallery = useMemo(() => {
    const urls = restaurant.gallery_urls?.length
      ? restaurant.gallery_urls
      : restaurant.cover_image_url
      ? [restaurant.cover_image_url]
      : [];
    return urls;
  }, [restaurant]);

  const sourceMenuItems = isDemoModeEnabled()
    ? DEMO_MENU_ITEMS
    : liveVenueMenu.length > 0
    ? liveVenueMenu
    : catalogMenuItems.filter((m) => m.restaurant_id === restaurant.id);

  const menuItems = useMemo(() => {
    if (selectedCategory === 'all') return sourceMenuItems;
    return sourceMenuItems.filter((item) => item.category_id === selectedCategory);
  }, [selectedCategory, sourceMenuItems]);

  const popularDishes = useMemo(
    () => sourceMenuItems.filter((item) => item.is_featured).slice(0, 4),
    [sourceMenuItems]
  );

  const handleToggleFavorite = async (targetId: string = restaurant.id) => {
    const next = await toggleFavorite(targetId);
    toast({
      title: next.includes(targetId) ? 'Saved to Favorites' : 'Removed from Favorites',
      variant: 'info',
    });
  };

  const handleAddMenuDish = (item: (typeof DEMO_MENU_ITEMS)[number]) => {
    const priceInr = Math.round(item.price_cents / 100);
    addDishToRestaurantDraft(restaurant.id, {
      dishId: item.id,
      name: item.name,
      unitPriceInr: priceInr,
      dietary: item.dietary,
      thumbnailUrl: item.image_url ?? undefined,
      spiceLevel: item.dietary === 'non_veg' ? 'Medium' : 'Mild',
    });
    toast({
      title: `Added ${item.name}`,
      description: 'Saved to your booking pre-order selection.',
      variant: 'success',
    });
  };

  const handleBookingConfirmed = async (newBooking: DemoReservation) => {
    if (!isDemoModeEnabled() && isSupabaseConfigured && supabase) {
      if (!selectedTable?.id) {
        toast({ title: 'Select an available table first', variant: 'error' });
        return;
      }
      const resSvc = createReservationService(supabase);
      const created = await resSvc.createReservation({
        restaurantId: restaurant.id,
        tableId: selectedTable.id,
        reservationDate: newBooking.date,
        startTime: newBooking.time,
        partySize: newBooking.partySize,
        guestName: newBooking.guestName,
        guestEmail: newBooking.guestEmail,
        guestPhone: newBooking.guestPhone,
        specialRequests: newBooking.specialRequests,
      });

      if (!created.data) {
        toast({
          title: 'Could not confirm reservation in Supabase',
          description: created.error ?? 'Selected table may no longer be available.',
          variant: 'error',
        });
        return;
      }

      if (draft.foodCart.length > 0 && activeTableQr?.token) {
        const qrSvc = createQrMenuService(supabase);
        await qrSvc.submitQrOrder({
          token: activeTableQr.token,
          guestName: newBooking.guestName,
          notes: newBooking.specialRequests,
          items: draft.foodCart.map((line) => ({
            menu_item_id: line.dishId,
            quantity: line.quantity,
            notes: line.customizations,
          })),
        });
      }

      setConfirmedBooking({
        ...newBooking,
        id: created.data.id,
        bookingCode: created.data.booking_code,
        status: created.data.status,
      });
      clearRestaurantDraft(restaurant.id);
      toast({
        title: 'Reservation saved in Supabase',
        description: `Table ${newBooking.tableNumber} confirmed (${created.data.booking_code}).`,
        variant: 'success',
      });
      return;
    }

    addBooking(newBooking);

    // If customer pre-ordered dishes, create a live linked order in shared state (Staff/KDS/Customer)
    if (draft.foodCart.length > 0) {
      const subtotalInr = draft.foodCart.reduce(
        (sum, line) => sum + line.unitPriceInr * line.quantity,
        0
      );
      const gstInr = Math.round(subtotalInr * 0.05);
      const createdOrder = placeFoodOrder({
        reservationId: newBooking.id,
        bookingCode: newBooking.bookingCode,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantCoverUrl: restaurant.cover_image_url ?? undefined,
        tableNumber: newBooking.tableNumber,
        section: newBooking.section,
        customerName: newBooking.guestName,
        guestCount: newBooking.partySize,
        orderDate: newBooking.date,
        items: draft.foodCart.map((line) => ({
          dishId: line.dishId,
          name: line.name,
          quantity: line.quantity,
          unitPriceInr: line.unitPriceInr,
          dietary: line.dietary,
          thumbnailUrl: line.thumbnailUrl,
        })),
        specialInstructions: newBooking.specialRequests,
      });

      processDemoPayment({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        orderId: createdOrder.orderNumber,
        reservationId: newBooking.bookingCode,
        tableNumber: newBooking.tableNumber,
        items: draft.foodCart.map((line) => ({
          name: line.name,
          quantity: line.quantity,
          unitPriceInr: line.unitPriceInr,
        })),
        subtotalInr,
        taxInr: gstInr,
        serviceChargeInr: 0,
        discountInr: 0,
        amount: subtotalInr + gstInr,
        paymentMethod: draft.paymentMethodCategory,
        provider: draft.paymentProvider,
        maskedIdentifier: 'Demo Checkout',
        outcome: 'paid_demo',
      });
    }

    setConfirmedBooking(newBooking);
    clearRestaurantDraft(restaurant.id);
    toast({
      title: isDemoModeEnabled()
        ? 'Reservation confirmed (Simulated Demo)'
        : 'Reservation Confirmed',
      description: `Table ${newBooking.tableNumber} reserved under code ${newBooking.bookingCode}.`,
      variant: 'success',
    });
  };

  return (
    <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Restaurants</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/virtual-dining/${restaurant.id}`}
            data-testid="enter-virtual-restaurant-btn"
            className="h-10 px-4 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center gap-2 shadow-md hover:opacity-95 transition-opacity"
          >
            <Box className="h-4 w-4 text-[#E6E0F0]" />
            <span>Enter Virtual Restaurant (3D)</span>
          </Link>
          <Link
            to="/waitlist"
            className="h-10 px-3.5 rounded-2xl crystal-glass text-xs font-semibold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center gap-2 hover:border-[#6F4E37]/40 transition-colors"
          >
            <Users className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Join Waitlist</span>
          </Link>
          <Link
            to="/private-dining"
            className="h-10 px-3.5 rounded-2xl crystal-glass text-xs font-semibold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center gap-2 hover:border-[#6F4E37]/40 transition-colors"
          >
            <Wine className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Private Dining</span>
          </Link>
          <Link
            to={activeTableQrPath}
            className="h-10 px-4 rounded-2xl crystal-glass text-xs font-semibold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center gap-2 hover:border-[#6F4E37]/40 transition-colors"
          >
            <QrCode className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Open Table QR Menu</span>
          </Link>
          <FloatingGlassIconButton
            label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            active={isFavorite}
            onClick={() => handleToggleFavorite(restaurant.id)}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </FloatingGlassIconButton>
        </div>
      </div>

      {/* Hero Photo Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <button
          type="button"
          onClick={() => setLightboxImage(gallery[0] ?? null)}
          className="lg:col-span-8 relative rounded-3xl overflow-hidden aspect-[16/10] cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]"
        >
          {gallery[0] && (
            <img
              src={gallery[0]}
              alt={restaurant.name}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#241811]/82 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-left text-white flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#E6E0F0]">
                {restaurant.cuisine} · {restaurant.neighborhood || restaurant.city}
              </p>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1">
                {restaurant.name}
              </h1>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 text-sm font-bold tabular-nums">
              <Star className="h-4 w-4 fill-[#E6E0F0] text-[#E6E0F0]" />
              <span>{Number(restaurant.rating_avg ?? 4.8).toFixed(1)}</span>
              <span className="text-xs font-normal opacity-80">({restaurant.review_count})</span>
            </div>
          </div>
        </button>

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
          {gallery.slice(1, 3).map((imgUrl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setLightboxImage(imgUrl)}
              className="relative rounded-3xl overflow-hidden aspect-[16/10] lg:aspect-auto lg:h-full cursor-pointer group"
            >
              <img
                src={imgUrl}
                alt={`${restaurant.name} gallery ${idx + 2}`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* Main Content + Sticky Multi-Step Reservation Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* RESTORA 5.0 Host Luxury Hotel Property Relationship */}
          {parentHotel && (
            <GlassCard
              variant="strong"
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              data-testid="restaurant-host-hotel-card"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={parentHotel.heroImage}
                  alt={parentHotel.name}
                  className="h-14 w-20 rounded-2xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    <span>RESTORA Network · Hosted Inside {parentHotel.starRating}-Star Property</span>
                  </p>
                  <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {parentHotel.name}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)] truncate">
                    {parentHotel.region}, {parentHotel.city} · {parentHotel.guestScore.toFixed(1)}★
                  </p>
                </div>
              </div>
              <Link
                to={`/hotels/${parentHotel.id}`}
                className="h-9 px-4 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center shrink-0 hover:border-[#6F4E37]/40 transition-colors"
              >
                View Hotel Property →
              </Link>
            </GlassCard>
          )}

          {/* About & Key Info */}
          <GlassCard variant="strong" className="p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                About This Dining Room
              </h2>
              {restaurant.special_offer_label && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {restaurant.special_offer_label}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
              {restaurant.description}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6">
                <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Location</p>
                <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                  {restaurant.address}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6">
                <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Concierge</p>
                <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                  {restaurant.phone}
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                  {restaurant.email}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6">
                <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  Dining Duration
                </p>
                <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                  {restaurant.default_booking_duration_minutes ?? 90} mins ·{' '}
                  {'₹'.repeat(restaurant.price_tier)}
                </p>
              </div>
            </div>

            {/* Available Facilities Strip */}
            <div className="pt-4 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Available Facilities &amp; Highlights
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {facilities.map((facility) => (
                  <div
                    key={facility.id}
                    className="p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-[#6F4E37]/10 dark:border-white/10 flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {facility.label}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5 leading-snug">
                        {facility.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>

          {/* Live Restaurant Activity Preview */}
          <LiveRestaurantActivity compact restaurantId={restaurant.id} />

          {/* Tabs: Menu Preview / Popular Dishes / Maps / Reviews / Operating Hours */}
          <div className="space-y-5" id="menu">
            <LiquidGlassTabs
              activeId={activeTab}
              onChange={setActiveTab}
              layoutGroupId="restaurant-detail-tabs"
              tabs={[
                { id: 'menu', label: 'Menu & Pre-Order', count: DEMO_MENU_ITEMS.length },
                { id: 'popular', label: 'Popular Dishes', count: popularDishes.length },
                { id: 'maps', label: 'Maps & Directions' },
                { id: 'reviews', label: 'Verified Reviews', count: venueReviewCount },
                { id: 'hours', label: 'Operating Hours' },
              ]}
            />

            {activeTab === 'menu' && (
              <GlassCard className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <LiquidGlassTabs
                    activeId={selectedCategory}
                    onChange={setSelectedCategory}
                    layoutGroupId="restaurant-menu-categories"
                    size="sm"
                    tabs={[
                      { id: 'all', label: 'All Courses', count: DEMO_MENU_ITEMS.length },
                      ...DEMO_MENU_CATEGORIES.map((cat) => ({
                        id: cat.id,
                        label: cat.name,
                      })),
                    ]}
                  />
                  {draft.foodCart.length > 0 && (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<ShoppingBag className="h-3.5 w-3.5" />}
                      onClick={() => {
                        updateRestaurantDraft(restaurant.id, { step: 'review' });
                        document
                          .getElementById('reservation-panel')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      Review Order ({draft.foodCart.reduce((s, i) => s + i.quantity, 0)})
                    </CrystalPrimaryButton>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {menuItems.map((item) => {
                    const existingLine = draft.foodCart.find((l) => l.dishId === item.id);
                    const qty = existingLine?.quantity ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10 flex gap-3.5 group"
                      >
                        {item.image_url && (
                          <div className="h-18 w-18 rounded-2xl overflow-hidden shrink-0">
                            <img
                              src={item.image_url}
                              alt={item.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {item.name}
                              </h3>
                              <span className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                                {formatINR(item.price_cents / 100)}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--role-text-muted)] mt-1 line-clamp-2">
                              {item.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                              {item.dietary === 'veg'
                                ? 'Vegetarian'
                                : item.dietary === 'vegan'
                                ? 'Plant-Based'
                                : 'Non-Vegetarian'}
                            </p>
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleAddMenuDish(item)}
                                className="h-8 px-3 rounded-xl crystal-glass text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:border-[#6F4E37]/45 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                                <span>Add</span>
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1 rounded-xl bg-[#6F4E37] text-white px-1.5 py-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    existingLine &&
                                    updateDishQtyInRestaurantDraft(
                                      restaurant.id,
                                      existingLine.lineKey,
                                      -1
                                    )
                                  }
                                  aria-label={`Remove ${item.name}`}
                                  className="h-5 w-5 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-5 text-center text-xs font-bold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAddMenuDish(item)}
                                  aria-label={`Add another ${item.name}`}
                                  className="h-5 w-5 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {activeTab === 'maps' && (
              <VenueMapAndDirections
                geo={venueGeo}
                propertyCategory={`${restaurant.cuisine} · RESTORA Venue`}
              />
            )}

            {activeTab === 'popular' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {popularDishes.map((dish) => (
                  <GlassCard key={dish.id} variant="lavender" className="p-4 flex gap-4 items-center">
                    {dish.image_url && (
                      <img
                        src={dish.image_url}
                        alt={dish.name}
                        className="h-20 w-20 rounded-2xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        Chef Signature
                      </p>
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {dish.name}
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)] mt-0.5 line-clamp-2">
                        {dish.description}
                      </p>
                      <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5 tabular-nums">
                        {formatINR(dish.price_cents / 100)}
                      </p>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}

            {activeTab === 'reviews' && (
              <VerifiedReviewsSection
                restaurantId={restaurant.id}
                restaurantName={restaurant.name}
              />
            )}

            {activeTab === 'hours' && (
              <GlassCard className="p-6 space-y-3">
                {(restaurant.operating_hours ?? []).map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between py-2 border-b last:border-b-0 border-[#6F4E37]/10 dark:border-white/10 text-sm"
                  >
                    <span className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {DAY_NAMES[h.day_of_week]}
                    </span>
                    <span className="text-xs font-medium text-[var(--role-text-muted)] tabular-nums">
                      {h.is_closed
                        ? 'Closed'
                        : `${formatTime12Hour(h.open_time)} – ${formatTime12Hour(h.close_time)}`}
                    </span>
                  </div>
                ))}
              </GlassCard>
            )}
          </div>

          {/* RESTORA 4.0 Virtual Dining 3D Walkthrough Card */}
          <GlassCard variant="lavender" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Box className="h-3.5 w-3.5" />
                <span>RESTORA Virtual Dining · 3D &amp; Individual Seat Selection</span>
              </p>
              <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Walk Through {restaurant.name} Before You Book
              </h3>
              <p className="text-xs text-[var(--role-text-muted)] max-w-xl">
                {virtualStats.availableSeats} of {virtualStats.totalSeats} individual seats are
                currently open across {virtualLayout.furniture.length} luxury tables, booths, and
                sofas. Preview the exact eye-level view from any seat in 3D or 2D.
              </p>
            </div>
            <Link
              to={`/virtual-dining/${restaurant.id}`}
              className="h-11 px-5 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center gap-2 shrink-0 hover:opacity-95 transition-opacity"
            >
              <Eye className="h-4 w-4 text-[#E6E0F0]" />
              <span>Enter 3D Walkthrough</span>
            </Link>
          </GlassCard>

          {/* Interactive Table Selection Map */}
          <div id="reserve" className="space-y-4 pt-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Interactive Floor Map
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                Choose Your Preferred Table
              </h2>
            <p className="text-xs text-[var(--role-text-muted)] mt-1">
              Tables fitting {draft.partySize} guests glow in Mocha crystal. Selecting a table here
              syncs directly with your reservation panel.
            </p>
            </div>
            <FloorPlanCanvas
              tables={tables}
              mode="customer"
              selectedTableId={selectedTable?.id ?? null}
              guestCount={draft.partySize}
              reservationDate={draft.date}
              reservationTime={draft.time}
              onSelectTable={(tbl) =>
                updateRestaurantDraft(restaurant.id, {
                  selectedTableId: tbl.id,
                  selectedSeatIds: [],
                })
              }
              onContinueReservation={() => {
                document
                  .getElementById('reservation-panel')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          </div>
        </div>

        {/* Sticky Multi-Step Reservation Wizard */}
        <aside id="reservation-panel" className="lg:col-span-4 lg:sticky lg:top-24">
          <MultiStepReservationPanel
            restaurant={restaurant}
            tables={tables}
            timeSlots={TIME_SLOTS}
            date={draft.date}
            onDateChange={(date) => updateRestaurantDraft(restaurant.id, { date })}
            time={draft.time}
            onTimeChange={(time) => updateRestaurantDraft(restaurant.id, { time })}
            durationMinutes={draft.durationMinutes}
            onDurationChange={(durationMinutes) =>
              updateRestaurantDraft(restaurant.id, { durationMinutes })
            }
            partySize={draft.partySize}
            onPartySizeChange={(partySize) => updateRestaurantDraft(restaurant.id, { partySize })}
            selectedTable={selectedTable}
            onSelectTable={(tbl) =>
              updateRestaurantDraft(restaurant.id, {
                selectedTableId: tbl.id,
                selectedSeatIds: [],
              })
            }
            selectedSeatIds={draft.selectedSeatIds}
            onToggleSeat={(seatCode) => {
              const exists = draft.selectedSeatIds.includes(seatCode);
              updateRestaurantDraft(restaurant.id, {
                selectedSeatIds: exists
                  ? draft.selectedSeatIds.filter((c) => c !== seatCode)
                  : [...draft.selectedSeatIds, seatCode],
              });
            }}
            step={draft.step}
            onStepChange={(step) => updateRestaurantDraft(restaurant.id, { step })}
            guestName={draft.guestName}
            onGuestNameChange={(guestName) => updateRestaurantDraft(restaurant.id, { guestName })}
            guestEmail={draft.guestEmail}
            onGuestEmailChange={(guestEmail) => updateRestaurantDraft(restaurant.id, { guestEmail })}
            guestPhone={draft.guestPhone}
            onGuestPhoneChange={(guestPhone) => updateRestaurantDraft(restaurant.id, { guestPhone })}
            specialRequests={draft.specialRequests}
            onSpecialRequestsChange={(specialRequests) =>
              updateRestaurantDraft(restaurant.id, { specialRequests })
            }
            foodCart={draft.foodCart}
            onUpdateFoodQty={(lineKey, delta) =>
              updateDishQtyInRestaurantDraft(restaurant.id, lineKey, delta)
            }
            paymentProvider={draft.paymentProvider}
            paymentCategory={draft.paymentMethodCategory}
            onPaymentMethodChange={(paymentMethodCategory, paymentProvider) =>
              updateRestaurantDraft(restaurant.id, { paymentMethodCategory, paymentProvider })
            }
            isAuthenticated={isAuthenticated}
            loginNextUrl={`/login?next=${encodeURIComponent(
              `/restaurant/${restaurant.id}?resumeBooking=1`
            )}`}
            registerNextUrl={`/register?next=${encodeURIComponent(
              `/restaurant/${restaurant.id}?resumeBooking=1`
            )}`}
            tableQrPath={activeTableQrPath}
            confirmedBooking={confirmedBooking}
            onConfirmBooking={handleBookingConfirmed}
            onResetBooking={() => setConfirmedBooking(null)}
            onOrderFoodNow={() => setOrderModalOpen(true)}
            onGoToMyBookings={(bookingId) =>
              navigate(`/my-bookings?booking=${bookingId}&track=1`)
            }
          />

          {/* Contact summary */}
          <GlassCard className="p-5 mt-4 space-y-2.5 text-xs text-[var(--role-text-muted)]">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span>{restaurant.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span>Open daily 12:00 PM – 11:30 PM</span>
            </p>
          </GlassCard>
        </aside>
      </div>

      {/* Related Restaurants */}
      {relatedRestaurants.length > 0 && (
        <section className="space-y-6 pt-4 border-t border-[#6F4E37]/12 dark:border-white/10">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Continue Exploring
            </p>
            <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Similar Dining Rooms You May Enjoy
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedRestaurants.map((rel) => (
              <RestaurantCard
                key={rel.id}
                restaurant={rel}
                isFavorite={favoriteIds.includes(rel.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      <GlassModal
        open={Boolean(lightboxImage)}
        onClose={() => setLightboxImage(null)}
        title={restaurant.name}
        subtitle={`${restaurant.cuisine} · ${restaurant.city}`}
        maxWidthClass="max-w-3xl"
      >
        {lightboxImage && (
          <img
            src={lightboxImage}
            alt={restaurant.name}
            className="w-full rounded-2xl object-cover max-h-[68vh]"
          />
        )}
      </GlassModal>

      {/* Order Food Now Modal */}
      <QuickOrderFoodModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        reservation={confirmedBooking}
        onSubmitOrder={(payload) => {
          if (!confirmedBooking) return;
          const created = placeFoodOrder({
            reservationId: confirmedBooking.id,
            bookingCode: confirmedBooking.bookingCode,
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            restaurantCoverUrl: restaurant.cover_image_url ?? undefined,
            tableNumber: confirmedBooking.tableNumber,
            section: confirmedBooking.section,
            customerName: confirmedBooking.guestName,
            guestCount: confirmedBooking.partySize,
            orderDate: confirmedBooking.date,
            items: payload.items,
            specialInstructions: payload.specialInstructions,
          });
          toast({
            title: `Order ${created.orderNumber} Placed`,
            description:
              'Your order has been successfully placed. We are waiting for your assigned staff member to accept it.',
            variant: 'success',
          });
          navigate(`/my-bookings?booking=${confirmedBooking.id}&track=1`);
        }}
      />
    </div>
  );
};
