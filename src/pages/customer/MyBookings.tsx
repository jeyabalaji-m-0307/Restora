import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Armchair,
  Building2,
  Calendar,
  CalendarCheck,
  Clock,
  CreditCard,
  Edit3,
  FileText,
  QrCode,
  ShoppingBag,
  Sparkles,
  Ticket,
  Users,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  CrystalTabNavigation,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
} from '../../components/crystal';
import {
  OrderProgressCard,
  QuickOrderFoodModal,
} from '../../components/orders/OrderStatusCard';
import { DigitalBookingPassModal } from '../../components/reservations/DigitalBookingPassModal';
import { GstInvoiceModal } from '../../components/billing/GstInvoiceModal';
import { useToast } from '../../components/ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import {
  buildGstQrVerificationPayload,
  calculateGstInvoiceTotals,
  inrToPaise,
  type GstInvoiceRecord,
} from '../../services/gst/gstCalculator';
import { isDemoModeEnabled } from '../../config/environment';
import type { DemoReservation } from '../../data/indianDemoData';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import {
  livePlatformService,
  type LiveEmailLogRow,
} from '../../services/livePlatformService';
import {
  categorizeBookings,
  SEATING_PREFERENCE_OPTIONS,
  SPECIAL_OCCASION_OPTIONS,
} from '../../services/reservations/reservationEcosystemRules';
import type { AssistanceRequestAction } from '../../types/order';

export const MyBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { restaurants } = useLiveCatalog();
  const { getSettingsForRestaurant, invoices } = useGstBilling();
  const {
    bookings,
    orders,
    cancelBooking,
    modifyBooking,
    getOrderForReservation,
    placeFoodOrder,
    sendAssistanceRequest,
  } = useOrderTracking();

  const [filterTab, setFilterTab] = useState('all');
  const [orderingForBooking, setOrderingForBooking] = useState<DemoReservation | null>(null);
  const [passBooking, setPassBooking] = useState<DemoReservation | null>(null);
  const [editingBooking, setEditingBooking] = useState<DemoReservation | null>(null);
  const [selectedGstInvoice, setSelectedGstInvoice] = useState<GstInvoiceRecord | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editPartySize, setEditPartySize] = useState('2');
  const [editSeating, setEditSeating] = useState('Window Seating');
  const [editOccasion, setEditOccasion] = useState('None');
  const [editRequests, setEditRequests] = useState('');
  const [autoExpandedIds, setAutoExpandedIds] = useState<Record<string, boolean>>({
    'res-1': true,
  });
  const [emailLogByBooking, setEmailLogByBooking] = useState<Record<string, LiveEmailLogRow>>({});

  useEffect(() => {
    const uuidIds = bookings
      .map((b) => b.id)
      .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id));
    if (uuidIds.length === 0) return;
    void livePlatformService.fetchBookingEmailLogs(uuidIds).then((logs) => {
      const next: Record<string, LiveEmailLogRow> = {};
      for (const row of logs) {
        if (row.booking_id && !next[row.booking_id]) {
          next[row.booking_id] = row;
        }
      }
      setEmailLogByBooking(next);
    });
  }, [bookings]);

  const targetBookingId = searchParams.get('booking');
  const shouldTrack = searchParams.get('track') === '1';

  useEffect(() => {
    if (!targetBookingId) return;
    setFilterTab('all');
    if (shouldTrack) {
      setAutoExpandedIds((prev) => ({ ...prev, [targetBookingId]: true }));
    }
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`booking-card-${targetBookingId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [targetBookingId, shouldTrack]);

  const buckets = useMemo(() => categorizeBookings(bookings), [bookings]);

  const visibleBookings = useMemo(() => {
    if (filterTab === 'upcoming') return buckets.upcoming;
    if (filterTab === 'past') return buckets.past;
    if (filterTab === 'cancelled') return buckets.cancelled;
    return bookings;
  }, [bookings, buckets, filterTab]);

  const activeOrderCount = useMemo(
    () =>
      bookings.filter((b) => {
        const order = getOrderForReservation(b.id);
        return order && order.status !== 'served';
      }).length,
    [bookings, getOrderForReservation]
  );

  const handleCancel = (id: string) => {
    cancelBooking(id);
    toast({
      title: 'Reservation cancelled',
      description: 'Updated in your local preview bookings.',
      variant: 'info',
    });
  };

  const openModifyModal = (booking: DemoReservation) => {
    setEditingBooking(booking);
    setEditDate(booking.date);
    setEditTime(booking.time);
    setEditPartySize(String(booking.partySize));
    setEditSeating(booking.seatingPreference ?? 'Window Seating');
    setEditOccasion(booking.occasion ?? 'None');
    setEditRequests(booking.specialRequests ?? '');
  };

  const handleSaveModification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    modifyBooking(editingBooking.id, {
      date: editDate || editingBooking.date,
      time: editTime || editingBooking.time,
      partySize: Math.max(1, Math.min(30, Number(editPartySize) || editingBooking.partySize)),
      seatingPreference: editSeating,
      occasion: editOccasion === 'None' ? undefined : editOccasion,
      specialRequests: editRequests.trim() || undefined,
    });
    toast({
      title: `Updated ${editingBooking.bookingCode}`,
      description: 'Your rescheduled reservation details are synced across portals.',
      variant: 'success',
    });
    setEditingBooking(null);
  };

  const handleAssistance = (action: AssistanceRequestAction) => {
    sendAssistanceRequest(action);
    toast({
      title: `${action.label} Sent`,
      description: `Forwarded to ${action.assignedStaffName} for Table ${action.tableNumber} (demo simulation).`,
      variant: 'success',
    });
  };

  const handlePlaceOrder = (
    booking: DemoReservation,
    payload: {
      items: Array<{
        dishId: string;
        name: string;
        quantity: number;
        unitPriceInr: number;
        dietary: 'veg' | 'non_veg' | 'vegan';
        thumbnailUrl?: string;
      }>;
      specialInstructions?: string;
    }
  ) => {
    const restaurant = restaurants.find((r) => r.id === booking.restaurantId);
    const created = placeFoodOrder({
      reservationId: booking.id,
      bookingCode: booking.bookingCode,
      restaurantId: booking.restaurantId,
      restaurantName: booking.restaurantName,
      restaurantCoverUrl: restaurant?.cover_image_url ?? undefined,
      tableNumber: booking.tableNumber,
      section: booking.section,
      customerName: booking.guestName,
      guestCount: booking.partySize,
      orderDate: booking.date,
      items: payload.items,
      specialInstructions: payload.specialInstructions,
    });
    setAutoExpandedIds((prev) => ({ ...prev, [booking.id]: true }));
    toast({
      title: `Order ${created.orderNumber} Placed`,
      description:
        'Your order has been successfully placed. We are waiting for your assigned staff member to accept it.',
      variant: 'success',
    });
  };

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Diner Itinerary &amp; Live Order Tracker
            </p>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6E0F0]/90 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
              Demo Simulation · {orders.length} Orders Synced
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            My Bookings
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            Manage reservations, place food orders, and track kitchen preparation in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeOrderCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#F4F1F8]">
              <Sparkles className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              {activeOrderCount} active dining {activeOrderCount === 1 ? 'order' : 'orders'}
            </span>
          )}
          <CrystalPrimaryButton onClick={() => navigate('/reservations')}>
            New Reservation
          </CrystalPrimaryButton>
        </div>
      </div>

      <CrystalTabNavigation
        activeId={filterTab}
        onChange={setFilterTab}
        layoutGroupId="my-bookings-tabs"
        tabs={[
          { id: 'all', label: 'All Bookings', count: bookings.length },
          { id: 'upcoming', label: 'Upcoming', count: buckets.upcoming.length },
          { id: 'past', label: 'Past', count: buckets.past.length },
          { id: 'cancelled', label: 'Cancelled', count: buckets.cancelled.length },
        ]}
      />

      {visibleBookings.length === 0 ? (
        <GlassCard variant="lavender" className="p-12 text-center space-y-4">
          <CalendarCheck className="h-10 w-10 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No bookings in this view
          </h2>
          <CrystalPrimaryButton onClick={() => navigate('/reservations')}>
            Reserve a Table
          </CrystalPrimaryButton>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {visibleBookings.map((booking) => {
            const linkedOrder = getOrderForReservation(booking.id);
            const isHighlighted = targetBookingId === booking.id;
            const isLiveBooking = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(booking.id);
            const emailLog = emailLogByBooking[booking.id];
            const canOrderFood =
              !linkedOrder &&
              (booking.status === 'confirmed' || booking.status === 'pending');

            return (
              <GlassCard
                key={booking.id}
                id={`booking-card-${booking.id}`}
                variant="strong"
                className={`p-5 sm:p-6 space-y-4 transition-all ${
                  isHighlighted
                    ? 'ring-2 ring-[#6F4E37] dark:ring-[#E6E0F0]'
                    : ''
                }`}
              >
                {/* Reservation Details Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {booking.bookingCode}
                      </span>
                      <span className="text-[10px] font-semibold text-[#7A6A5F]">
                        · {isDemoModeEnabled() ? 'Simulated Confirmation' : 'Supabase Confirmed Record'}
                      </span>
                      {isLiveBooking && emailLog && (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            emailLog.delivery_status === 'sent'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {emailLog.delivery_status === 'sent'
                            ? 'Confirmation Email Sent'
                            : emailLog.delivery_status === 'blocked_missing_provider'
                            ? 'Email: Provider Setup Required'
                            : `Email: ${emailLog.delivery_status}`}
                        </span>
                      )}
                      {isLiveBooking && (!emailLog || emailLog.delivery_status !== 'sent') && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await livePlatformService.dispatchBookingEmail(booking.id);
                            if (res.emailLog) {
                              setEmailLogByBooking((prev) => ({
                                ...prev,
                                [booking.id]: res.emailLog!,
                              }));
                            }
                            toast({
                              title: res.sent
                                ? 'Booking confirmation email sent'
                                : 'Email dispatch status recorded',
                              description: res.sent
                                ? `Sent to ${res.emailLog?.recipient_email ?? 'your email'}.`
                                : res.error ?? 'Email provider requires configuration.',
                              variant: res.sent ? 'success' : 'info',
                            });
                          }}
                          className="text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] underline cursor-pointer"
                        >
                          Send Confirmation Email
                        </button>
                      )}
                      {booking.propertyName && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E6E0F0]/75 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#5A3E2B] dark:text-[#E6E0F0]">
                          <Building2 className="h-3 w-3" />
                          {booking.propertyName}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                      {booking.restaurantName}
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      {booking.city} · Table {booking.tableNumber} ({booking.section})
                      {booking.occasion ? ` · ${booking.occasion}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {booking.arrivalStatus && booking.arrivalStatus !== 'expected' && (
                      <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-[#6F4E37]/12 text-[#4A3323] dark:bg-white/12 dark:text-[#E6E0F0] capitalize">
                        {booking.arrivalStatus.replace('_', ' ')}
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-bold capitalize ${
                        booking.status === 'cancelled'
                          ? 'bg-rose-100/90 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200'
                          : booking.status === 'completed'
                          ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200'
                          : 'bg-[#E6E0F0]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
                      }`}
                    >
                      {booking.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Reservation Date / Time / Guests */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span className="font-semibold tabular-nums">{booking.date}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span className="font-semibold tabular-nums">{booking.time}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span className="font-semibold">
                      {booking.partySize} Guests
                      {booking.seatingPreference ? ` · ${booking.seatingPreference}` : ''}
                    </span>
                  </div>
                </div>

                {/* 3D Seat Positions & Multi-Table Group Metadata */}
                {(booking.selectedSeatCodes?.length || booking.tableArrangement) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {booking.selectedSeatCodes && booking.selectedSeatCodes.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#6F4E37]/20 bg-[#6F4E37]/8 px-3 py-1 font-semibold text-[#5A3E2B] dark:text-[#E6E0F0]">
                        <Armchair className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                        Seats: {booking.selectedSeatCodes.join(', ')}
                        {booking.selectedSeatType ? ` (${booking.selectedSeatType})` : ''}
                      </span>
                    )}
                    {booking.tableArrangement && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#6F4E37]/20 bg-[#E6E0F0]/60 px-3 py-1 font-semibold text-[#4A3323]">
                        Group Layout: {booking.tableArrangement}
                      </span>
                    )}
                  </div>
                )}

                {booking.specialRequests && (
                  <p className="text-xs text-[var(--role-text-muted)] italic">
                    Note: “{booking.specialRequests}”
                  </p>
                )}

                {/* Your Dining Experience — Live Order Tracking OR Order Food CTA */}
                {linkedOrder ? (
                  <OrderProgressCard
                    key={`${linkedOrder.id}-${autoExpandedIds[booking.id] ? 'open' : 'closed'}`}
                    order={linkedOrder}
                    defaultExpanded={Boolean(autoExpandedIds[booking.id])}
                    onAssistanceRequest={handleAssistance}
                  />
                ) : (
                  canOrderFood && (
                    <div className="mt-2 pt-4 border-t border-[#6F4E37]/12 dark:border-white/10">
                      <div className="rounded-2xl p-4 bg-gradient-to-r from-[#E6E0F0]/70 via-white/75 to-[#E5E4E2]/60 dark:from-[#2E2438]/80 dark:via-[#261E1A]/85 dark:to-[#221A16]/80 border border-[#6F4E37]/18 dark:border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-xl bg-[#6F4E37]/12 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                              Your Dining Experience
                            </p>
                            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                              Pre-order dishes for Table {booking.tableNumber}
                            </p>
                            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
                              Place your food order now to unlock live 6-stage tracking from staff confirmation to table service.
                            </p>
                          </div>
                        </div>

                        <CrystalPrimaryButton
                          size="sm"
                          leftIcon={<ShoppingBag className="h-3.5 w-3.5" />}
                          data-testid={`order-food-btn-${booking.id}`}
                          onClick={() => setOrderingForBooking(booking)}
                        >
                          Order Food
                        </CrystalPrimaryButton>
                      </div>
                    </div>
                  )
                )}

                {/* Existing Footer Links, Digital Pass, Checkout & Cancel */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-testid={`digital-pass-btn-${booking.id}`}
                      onClick={() => setPassBooking(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10 px-2.5 py-1 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:bg-white cursor-pointer"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>Digital Pass &amp; History</span>
                    </button>
                    <Link
                      to={`/restaurant/${booking.restaurantId}`}
                      className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                    >
                      View Venue
                    </Link>
                    <span className="text-[var(--role-text-muted)]">·</span>
                    <Link
                      to="/menu/demo-table-01"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR Menu
                    </Link>
                    <span className="text-[var(--role-text-muted)]">·</span>
                    <button
                      type="button"
                      data-testid={`view-gst-bill-${booking.id}`}
                      onClick={() => {
                        const existing = invoices.find(
                          (inv) =>
                            inv.reservation_id === booking.id ||
                            (linkedOrder && inv.order_number === linkedOrder.orderNumber)
                        );
                        if (existing) {
                          setSelectedGstInvoice(existing);
                          return;
                        }
                        const settings = getSettingsForRestaurant(booking.restaurantId);
                        const lines =
                          linkedOrder && linkedOrder.items.length > 0
                            ? linkedOrder.items.map((it, idx) => ({
                                id: `bk-it-${idx}`,
                                description: it.name,
                                hsn_sac: '996331',
                                quantity: it.quantity,
                                unit_rate_paise: inrToPaise(it.unitPriceInr),
                                gst_rate:
                                  settings.gst_registration_status === 'unregistered' ||
                                  settings.gst_registration_status === 'composition'
                                    ? 0
                                    : settings.default_cgst_rate + settings.default_sgst_rate,
                                supply_category: 'food' as const,
                              }))
                            : [
                                {
                                  id: `bk-res-${booking.id}`,
                                  description: `Table ${booking.tableNumber} Dining Reservation (${booking.partySize} guests)`,
                                  hsn_sac: '996332',
                                  quantity: 1,
                                  unit_rate_paise: 0,
                                  gst_rate: 18,
                                  supply_category: 'table_reservation' as const,
                                },
                              ];
                        const calc = calculateGstInvoiceTotals({
                          settings,
                          lines,
                          applyRoundOff: true,
                        });
                        const previewInv: GstInvoiceRecord = {
                          id: `preview-${booking.id}`,
                          restaurant_id: booking.restaurantId,
                          order_id: linkedOrder?.id || null,
                          reservation_id: booking.id,
                          customer_profile_id: null,
                          created_by: null,
                          approved_by: null,
                          parent_invoice_id: null,
                          invoice_number: linkedOrder?.orderNumber || booking.bookingCode,
                          invoice_type: calc.invoiceType,
                          invoice_status: linkedOrder ? 'draft' : 'draft',
                          payment_status: 'unpaid',
                          financial_year: settings.financial_year,
                          invoice_date: booking.date,
                          place_of_supply_state: calc.placeOfSupplyState,
                          place_of_supply_code: calc.placeOfSupplyCode,
                          supply_type: calc.supplyType,
                          reverse_charge: settings.reverse_charge_applicable,
                          seller_legal_name: settings.legal_business_name || booking.restaurantName,
                          seller_trade_name: settings.trade_name || booking.restaurantName,
                          seller_gstin: settings.gstin,
                          seller_address: settings.registered_address,
                          seller_state: settings.state,
                          seller_state_code: settings.state_code,
                          seller_gst_status: settings.gst_registration_status,
                          seller_gst_verified: settings.is_gst_verified,
                          buyer_name: booking.guestName,
                          buyer_email: booking.guestPhone ? null : booking.guestEmail,
                          buyer_phone: booking.guestPhone || null,
                          buyer_gstin: null,
                          table_number: booking.tableNumber,
                          order_number: linkedOrder?.orderNumber || booking.bookingCode,
                          staff_name: null,
                          subtotal_paise: calc.subtotalPaise,
                          discount_paise: calc.discountPaise,
                          taxable_value_paise: calc.taxableValuePaise,
                          cgst_paise: calc.cgstPaise,
                          sgst_paise: calc.sgstPaise,
                          igst_paise: calc.igstPaise,
                          service_charge_paise: calc.serviceChargePaise,
                          table_charge_paise: calc.tableChargePaise,
                          table_gst_paise: calc.tableGstPaise,
                          round_off_paise: calc.roundOffPaise,
                          grand_total_paise: calc.grandTotalPaise,
                          amount_paid_paise: 0,
                          balance_due_paise: calc.grandTotalPaise,
                          payment_method: null,
                          payment_reference: null,
                          tax_rate_summary: calc.taxRateSummary,
                          e_invoice_irn: null,
                          e_invoice_status: 'not_applicable',
                          e_way_bill_number: null,
                          qr_payload: null,
                          notes: 'Live GST bill estimate generated from reservation & order items.',
                          rejection_reason: null,
                          is_sample: true,
                          finalized_at: null,
                          created_at: new Date().toISOString(),
                          updated_at: new Date().toISOString(),
                          items: calc.items,
                        };
                        previewInv.qr_payload = buildGstQrVerificationPayload(previewInv);
                        setSelectedGstInvoice(previewInv);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      GST Bill (PDF)
                    </button>
                    {(booking.status === 'confirmed' || booking.status === 'pending') && (
                      <>
                        <span className="text-[var(--role-text-muted)]">·</span>
                        <Link
                          to={
                            linkedOrder
                              ? `/checkout/${linkedOrder.id}`
                              : `/checkout?reservation=${booking.id}`
                          }
                          data-testid={`proceed-to-pay-${booking.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl crystal-mocha-surface text-white text-xs font-bold shadow-sm hover:opacity-95"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>Proceed to Pay</span>
                        </Link>
                      </>
                    )}
                  </div>

                  {(booking.status === 'confirmed' || booking.status === 'pending') && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        data-testid={`modify-booking-btn-${booking.id}`}
                        onClick={() => openModifyModal(booking)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Modify Booking
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(booking.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] hover:underline cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Modify Reservation Modal */}
      <GlassModal
        open={Boolean(editingBooking)}
        onClose={() => setEditingBooking(null)}
        title={editingBooking ? `Modify ${editingBooking.bookingCode}` : 'Modify Reservation'}
        subtitle={editingBooking?.restaurantName}
        maxWidthClass="max-w-xl"
      >
        {editingBooking && (
          <form onSubmit={handleSaveModification} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LiquidGlassDatePicker
                label="Dining Date"
                value={editDate}
                onChange={setEditDate}
              />
              <LiquidGlassSelect
                label="Time Slot"
                value={editTime}
                onChange={setEditTime}
                options={[
                  { value: '12:30', label: '12:30 · Lunch' },
                  { value: '13:30', label: '13:30 · Lunch' },
                  { value: '18:00', label: '18:00 · Sunset' },
                  { value: '19:00', label: '19:00 · Dinner' },
                  { value: '19:30', label: '19:30 · Dinner' },
                  { value: '20:00', label: '20:00 · Prime Dinner' },
                  { value: '20:30', label: '20:30 · Dinner' },
                  { value: '21:15', label: '21:15 · Late Dinner' },
                ]}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GlassInput
                label="Number of Guests"
                type="number"
                min={1}
                max={30}
                value={editPartySize}
                onChange={(e) => setEditPartySize(e.target.value)}
                required
              />
              <LiquidGlassSelect
                label="Seating Preference"
                value={editSeating}
                onChange={setEditSeating}
                options={SEATING_PREFERENCE_OPTIONS.map((s) => ({
                  value: s.value,
                  label: s.label,
                }))}
              />
            </div>
            <LiquidGlassSelect
              label="Special Occasion"
              value={editOccasion}
              onChange={setEditOccasion}
              options={SPECIAL_OCCASION_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
            />
            <GlassInput
              label="Special Requests / Dietary Notes"
              placeholder="e.g., Window seating, anniversary dessert, step-free access"
              value={editRequests}
              onChange={(e) => setEditRequests(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <CrystalSecondaryButton type="button" onClick={() => setEditingBooking(null)}>
                Cancel
              </CrystalSecondaryButton>
              <CrystalPrimaryButton type="submit" data-testid="save-modified-booking-btn">
                Save Changes
              </CrystalPrimaryButton>
            </div>
          </form>
        )}
      </GlassModal>

      {/* Digital Booking Pass & Reservation History Modal */}
      <DigitalBookingPassModal
        booking={passBooking}
        isOpen={Boolean(passBooking)}
        onClose={() => setPassBooking(null)}
      />

      {/* Customer GST Invoice & A4 PDF Preview */}
      <GstInvoiceModal
        invoice={selectedGstInvoice}
        settings={
          selectedGstInvoice ? getSettingsForRestaurant(selectedGstInvoice.restaurant_id) : null
        }
        isOpen={Boolean(selectedGstInvoice)}
        onClose={() => setSelectedGstInvoice(null)}
      />

      {/* Quick Order Food Modal */}
      <QuickOrderFoodModal
        open={Boolean(orderingForBooking)}
        onClose={() => setOrderingForBooking(null)}
        reservation={orderingForBooking}
        onSubmitOrder={(payload) => {
          if (orderingForBooking) {
            handlePlaceOrder(orderingForBooking, payload);
          }
        }}
      />
    </div>
  );
};
