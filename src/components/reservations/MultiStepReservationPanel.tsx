import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
  LiquidGlassTimePicker,
  type TimeSlotOption,
} from '../crystal';
import { isDemoModeEnabled } from '../../config/environment';
import { formatINR, type DemoFloorTable, type DemoReservation } from '../../data/indianDemoData';
import { useOptionalGstBilling } from '../../hooks/useGstBilling';
import { isUuid } from '../../services/dynamicBackendSync';
import type { DraftFoodLine } from '../../hooks/useBookingDraft';
import type { PaymentMethodCategory } from '../../services/payments/paymentRules';
import type { Restaurant } from '../../types';
import {
  RESERVATION_WIZARD_STEPS,
  getNextReservationStep,
  getPreviousReservationStep,
  validateReservationStep,
  type ReservationWizardStepId,
} from '../../lib/reservationWizard';

export interface MultiStepReservationPanelProps {
  restaurant: Restaurant;
  tables: DemoFloorTable[];
  timeSlots: TimeSlotOption[];
  date: string;
  onDateChange: (date: string) => void;
  time: string;
  onTimeChange: (time: string) => void;
  durationMinutes: number;
  onDurationChange: (mins: number) => void;
  partySize: number;
  onPartySizeChange: (size: number) => void;
  selectedTable: DemoFloorTable | null;
  onSelectTable: (table: DemoFloorTable) => void;
  selectedSeatIds: string[];
  onToggleSeat: (seatCode: string) => void;
  step: ReservationWizardStepId;
  onStepChange: (step: ReservationWizardStepId) => void;
  guestName: string;
  onGuestNameChange: (v: string) => void;
  guestEmail: string;
  onGuestEmailChange: (v: string) => void;
  guestPhone: string;
  onGuestPhoneChange: (v: string) => void;
  specialRequests: string;
  onSpecialRequestsChange: (v: string) => void;
  foodCart: DraftFoodLine[];
  onUpdateFoodQty: (lineKey: string, delta: number) => void;
  paymentProvider: string;
  paymentCategory: PaymentMethodCategory;
  onPaymentMethodChange: (category: PaymentMethodCategory, provider: string) => void;
  isAuthenticated: boolean;
  loginNextUrl: string;
  registerNextUrl: string;
  tableQrPath?: string;
  confirmedBooking: DemoReservation | null;
  onConfirmBooking: (booking: DemoReservation) => Promise<boolean | void> | boolean | void;
  onResetBooking: () => void;
  onOrderFoodNow: () => void;
  onGoToMyBookings: (bookingId: string) => void;
}

const DEMO_PAYMENT_CHOICES: Array<{
  id: string;
  label: string;
  category: PaymentMethodCategory;
  provider: string;
  hint: string;
}> = [
  { id: 'upi', label: 'UPI Demo', category: 'upi', provider: 'Google Pay', hint: 'Instant simulated UPI approval' },
  { id: 'card', label: 'Debit / Credit Card Demo', category: 'card', provider: 'Visa Platinum Demo', hint: 'No real card number needed' },
  { id: 'netbanking', label: 'Net Banking Demo', category: 'netbanking', provider: 'HDFC NetBanking Demo', hint: 'Simulated bank portal' },
  { id: 'wallet', label: 'Wallet Demo', category: 'wallet', provider: 'RESTORA Wallet Demo', hint: 'Preloaded demo balance' },
  { id: 'cash', label: 'Cash at Restaurant', category: 'other', provider: 'Cash at Restaurant', hint: 'Settle at table after dining' },
  { id: 'counter', label: 'Pay at Counter', category: 'other', provider: 'Pay at Counter', hint: 'Pay host desk at checkout' },
  { id: 'giftcard', label: 'Gift Cards', category: 'other', provider: 'RESTORA Gift Card', hint: 'Redeem demo gift balance' },
  { id: 'rewards', label: 'Reward Points', category: 'other', provider: 'RESTORA Reward Points', hint: 'Redeem dining points' },
];

export function buildSeatCodesForTable(table: DemoFloorTable | null): string[] {
  if (!table) return [];
  const cleanPrefix = table.tableNumber.replace(/[^A-Za-z0-9]/g, '');
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return Array.from({ length: Math.min(table.capacity, letters.length) }, (_, idx) => {
    return `${cleanPrefix}-${letters[idx]}`;
  });
}

export const MultiStepReservationPanel: React.FC<MultiStepReservationPanelProps> = ({
  restaurant,
  tables,
  timeSlots,
  date,
  onDateChange,
  time,
  onTimeChange,
  durationMinutes,
  onDurationChange,
  partySize,
  onPartySizeChange,
  selectedTable,
  onSelectTable,
  selectedSeatIds,
  onToggleSeat,
  step,
  onStepChange,
  guestName,
  onGuestNameChange,
  guestEmail,
  onGuestEmailChange,
  guestPhone,
  onGuestPhoneChange,
  specialRequests,
  onSpecialRequestsChange,
  foodCart,
  onUpdateFoodQty,
  paymentProvider,
  onPaymentMethodChange,
  isAuthenticated,
  loginNextUrl,
  registerNextUrl,
  tableQrPath,
  confirmedBooking,
  onConfirmBooking,
  onResetBooking,
  onOrderFoodNow,
  onGoToMyBookings,
}) => {
  const prefersReduced = useReducedMotion();
  const gstCtx = useOptionalGstBilling();
  const [error, setError] = useState<string | null>(null);
  const isLiveVenue = isUuid(restaurant.id);
  const demoAllowed = isDemoModeEnabled();
  const [simulatingPayment, setSimulatingPayment] = useState(false);

  const activeStep: ReservationWizardStepId = confirmedBooking ? 'confirmed' : step;
  const activeIndex = RESERVATION_WIZARD_STEPS.findIndex((s) => s.id === activeStep);

  const fittingTables = tables.filter(
    (t) => t.status === 'available' && t.capacity >= partySize
  );

  const availableSeats = buildSeatCodesForTable(selectedTable);
  const venueGstSettings = gstCtx ? gstCtx.getSettingsForRestaurant(restaurant.id) : null;
  const effectiveFoodGstRate =
    !venueGstSettings
      ? 5
      : venueGstSettings.gst_registration_status === 'unregistered' ||
          venueGstSettings.gst_registration_status === 'composition'
        ? 0
        : venueGstSettings.default_cgst_rate + venueGstSettings.default_sgst_rate;

  const foodSubtotalInr = foodCart.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
  const foodGstInr = Math.round((foodSubtotalInr * effectiveFoodGstRate) / 100);

  // Only charge a table reservation fee when explicitly configured (> 0) for that table
  const configuredTableFee = gstCtx?.sampleTables.find(
    (t) => selectedTable && t.table_number === selectedTable.tableNumber && !isLiveVenue
  );
  const tableChargeInr = configuredTableFee
    ? configuredTableFee.reservation_charge_cents / 100
    : 0;
  const tableChargeGstInr =
    tableChargeInr > 0 && effectiveFoodGstRate > 0 && configuredTableFee
      ? Math.round((tableChargeInr * configuredTableFee.charge_gst_rate) / 100)
      : 0;

  const bookingCoverDepositInr = tableChargeInr + tableChargeGstInr;
  const totalAmountInr = foodSubtotalInr + foodGstInr + bookingCoverDepositInr;

  useEffect(() => {
    setError(null);
  }, [activeStep]);

  const buildDraft = () => ({
    restaurantId: restaurant.id,
    date,
    partySize,
    timeSlot: time,
    tableId: selectedTable?.id ?? null,
    guestName,
    guestEmail,
    guestPhone,
    specialRequests,
  });

  const handleAdvance = () => {
    const validation = validateReservationStep(activeStep, buildDraft());
    if (!validation.valid) {
      setError(validation.reason ?? 'Please complete the required details.');
      return;
    }
    if (activeStep === 'seating' && !selectedTable) {
      setError('Select an available table below or on the interactive floor map.');
      return;
    }
    setError(null);
    onStepChange(getNextReservationStep(activeStep));
  };

  const handleBack = () => {
    setError(null);
    onStepChange(getPreviousReservationStep(activeStep));
  };

  const handleFinalize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setError('Please sign in or create a demo account below to confirm your reservation.');
      return;
    }

    const validation = validateReservationStep('review', buildDraft());
    if (!validation.valid) {
      setError(validation.reason ?? 'Please verify your guest details.');
      return;
    }
    if (!selectedTable) {
      setError('Select an available table to confirm.');
      return;
    }

    setError(null);
    setSimulatingPayment(true);

    window.setTimeout(async () => {
      const code = `RST-${Math.floor(100000 + Math.random() * 900000)}`;
      const paymentOption: DemoReservation['paymentOption'] = paymentProvider
        .toLowerCase()
        .includes('upi')
        ? 'demo_upi'
        : paymentProvider.toLowerCase().includes('card')
        ? 'demo_card'
        : paymentProvider.toLowerCase().includes('wallet')
        ? 'demo_wallet'
        : 'pay_at_venue';

      const newBooking: DemoReservation = {
        id: `res-${Date.now()}`,
        bookingCode: code,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        city: restaurant.city,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        date,
        time,
        partySize,
        tableNumber: selectedTable.tableNumber,
        section: selectedTable.section,
        status: 'confirmed',
        specialRequests: specialRequests.trim() || undefined,
        selectedSeatCodes:
          selectedSeatIds.length > 0 ? selectedSeatIds : availableSeats.slice(0, partySize),
        paymentOption,
        depositAmountInr: totalAmountInr,
      };
      try {
        const confirmed = await onConfirmBooking(newBooking);
        setSimulatingPayment(false);
        if (confirmed !== false) {
          onStepChange('confirmed');
        } else {
          setError('Unable to confirm reservation. Please check table availability or try again.');
        }
      } catch (err) {
        setSimulatingPayment(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to confirm reservation. Please try again.'
        );
      }
    }, 320);
  };

  return (
    <GlassCard variant="strong" className="p-6 space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
            Instant Table Reservation
          </p>
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
            {RESERVATION_WIZARD_STEPS[activeIndex]?.title ?? 'Reserve Your Table'}
          </h2>
          <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
            {RESERVATION_WIZARD_STEPS[activeIndex]?.subtitle}
          </p>
        </div>
        {foodCart.length > 0 && activeStep !== 'confirmed' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#6F4E37]/12 dark:bg-white/12 text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{foodCart.reduce((s, i) => s + i.quantity, 0)}</span>
          </span>
        )}
      </div>

      {/* Multi-Step Liquid Crystal Progress Rail */}
      <ol aria-label="Reservation progress" className="grid grid-cols-4 gap-1.5">
        {RESERVATION_WIZARD_STEPS.map((item, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <li key={item.id} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  isCompleted || isCurrent
                    ? 'bg-[#6F4E37] dark:bg-[#E6E0F0]'
                    : 'bg-[#6F4E37]/16 dark:bg-white/12'
                }`}
              />
              <p
                className={`text-[10px] font-bold truncate ${
                  isCurrent
                    ? 'text-[#2C1E15] dark:text-[#F4F1F8]'
                    : isCompleted
                    ? 'text-[#6F4E37] dark:text-[#E6E0F0]'
                    : 'text-[var(--role-text-muted)]/70'
                }`}
              >
                {item.number}. {item.shortLabel}
              </p>
            </li>
          );
        })}
      </ol>

      <AnimatePresence mode="wait">
        {activeStep === 'confirmed' && confirmedBooking ? (
          <motion.div
            key="step-confirmed"
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 p-5 space-y-2.5 border border-[#6F4E37]/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#6F4E37] dark:text-[#E6E0F0]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-extrabold">
                    {!demoAllowed && isLiveVenue
                      ? 'Booking Confirmed'
                      : demoAllowed
                      ? 'Booking Confirmed (Demo)'
                      : 'Showcase Reservation Preview'}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  {!demoAllowed && isLiveVenue
                    ? 'Verified'
                    : demoAllowed
                    ? 'Simulated'
                    : 'Showcase Preview'}
                </span>
              </div>
              <p className="font-mono text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {confirmedBooking.bookingCode}
              </p>
              <div className="space-y-1 text-xs text-[var(--role-text-muted)]">
                <p className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {restaurant.name}
                </p>
                <p>
                  Table {confirmedBooking.tableNumber} ({confirmedBooking.section}) ·{' '}
                  {confirmedBooking.partySize} guests
                </p>
                {confirmedBooking.selectedSeatCodes && confirmedBooking.selectedSeatCodes.length > 0 && (
                  <p className="font-mono text-[11px] text-[#6F4E37] dark:text-[#E6E0F0]">
                    Seats: {confirmedBooking.selectedSeatCodes.join(', ')}
                  </p>
                )}
                <p>
                  {confirmedBooking.date} at {confirmedBooking.time}
                </p>
              </div>
            </div>

            {tableQrPath && (
              <Link
                to={tableQrPath}
                className="w-full h-10 px-4 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center gap-2 hover:border-[#6F4E37]/40 transition-colors"
              >
                <QrCode className="h-4 w-4" />
                <span>Open Table {confirmedBooking.tableNumber} QR Digital Menu</span>
              </Link>
            )}

            <CrystalPrimaryButton className="w-full" onClick={onOrderFoodNow}>
              Order Food Now
            </CrystalPrimaryButton>

            <div className="grid grid-cols-2 gap-2.5">
              <CrystalSecondaryButton onClick={() => onGoToMyBookings(confirmedBooking.id)}>
                My Bookings
              </CrystalSecondaryButton>
              <CrystalSecondaryButton
                onClick={() => {
                  onResetBooking();
                  onStepChange('schedule');
                }}
              >
                New Booking
              </CrystalSecondaryButton>
            </div>
          </motion.div>
        ) : activeStep === 'schedule' ? (
          <motion.div
            key="step-schedule"
            initial={prefersReduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/14 text-xs">
              <p className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Selected Venue</p>
              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5 truncate">
                {restaurant.name}
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5 flex items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{restaurant.neighborhood || restaurant.city}</span>
              </p>
            </div>

            <LiquidGlassDatePicker
              label="Reservation Date"
              value={date}
              onChange={onDateChange}
              minDate={new Date().toISOString().slice(0, 10)}
            />

            <LiquidGlassSelect
              label="Number of Guests"
              value={String(partySize)}
              onChange={(v) => onPartySizeChange(Number(v))}
              leftIcon={<Users className="h-4 w-4" />}
              options={[
                { value: '2', label: '2 Guests', badge: 'Intimate' },
                { value: '4', label: '4 Guests', badge: 'Popular' },
                { value: '6', label: '6 Guests', description: 'Booths & pavilions' },
                { value: '8', label: '8 Guests', description: 'Banquet table' },
              ]}
            />

            {foodCart.length > 0 && (
              <div className="rounded-2xl p-3 bg-white/60 dark:bg-white/6 border border-[#6F4E37]/14 text-xs flex items-center justify-between">
                <span className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Pre-selected dishes ({foodCart.reduce((s, i) => s + i.quantity, 0)})
                </span>
                <span className="font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                  {formatINR(foodSubtotalInr)}
                </span>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
            )}

            <CrystalPrimaryButton
              size="lg"
              className="w-full"
              onClick={handleAdvance}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Continue to Time &amp; Table
            </CrystalPrimaryButton>
          </motion.div>
        ) : activeStep === 'seating' ? (
          <motion.div
            key="step-seating"
            initial={prefersReduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <LiquidGlassTimePicker
              label="Available Time Slots"
              value={time}
              slots={timeSlots}
              onChange={onTimeChange}
              durationMinutes={durationMinutes}
              onDurationChange={onDurationChange}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
                  Choose Table ({fittingTables.length} open for {partySize})
                </span>
                <a
                  href="#reserve"
                  className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  View Floor Map
                </a>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {fittingTables.slice(0, 6).map((tbl) => {
                  const isSelected = selectedTable?.id === tbl.id;
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      onClick={() => onSelectTable(tbl)}
                      className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'crystal-mocha-surface text-white border-white/25'
                          : 'bg-white/65 dark:bg-white/6 border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold">{tbl.tableNumber}</span>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          isSelected ? 'text-[#E6E0F0]' : 'text-[var(--role-text-muted)]'
                        }`}
                      >
                        {tbl.section} · up to {tbl.capacity}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Seat Selection (T01-A, T01-B...) */}
            {selectedTable && availableSeats.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                  Individual Seats at {selectedTable.tableNumber} (Optional)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableSeats.map((code) => {
                    const active = selectedSeatIds.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onToggleSeat(code)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'crystal-mocha-surface text-white border-white/25'
                            : 'bg-white/70 dark:bg-white/8 border-[#6F4E37]/16 text-[#4A3323] dark:text-[#E6E0F0]'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <CrystalSecondaryButton
                onClick={handleBack}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Back
              </CrystalSecondaryButton>
              <CrystalPrimaryButton
                onClick={handleAdvance}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Review
              </CrystalPrimaryButton>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="step-review"
            initial={prefersReduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleFinalize}
            className="space-y-3.5"
            noValidate
          >
            {/* Booking & Table Summary */}
            <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/18 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  Booking Summary
                </span>
                <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {selectedTable ? `Table ${selectedTable.tableNumber}` : 'Auto-assign'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--role-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {time} ({durationMinutes}m)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {partySize} guests
                </span>
              </div>
              {selectedSeatIds.length > 0 && (
                <p className="text-[11px] font-mono text-[#6F4E37] dark:text-[#E6E0F0]">
                  Seats: {selectedSeatIds.join(', ')}
                </p>
              )}
            </div>

            {/* Pre-ordered Food Selection Summary */}
            <div className="rounded-2xl p-3.5 bg-white/65 dark:bg-white/6 border border-[#6F4E37]/14 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Food Pre-Order ({foodCart.reduce((s, i) => s + i.quantity, 0)})</span>
                </span>
                <a
                  href="#menu"
                  className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  Browse Menu
                </a>
              </div>

              {foodCart.length === 0 ? (
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  No dishes pre-selected yet. You can add dishes from the Menu tab or order at the
                  table via QR.
                </p>
              ) : (
                <div className="space-y-2">
                  {foodCart.map((line) => (
                    <div key={line.lineKey} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                          {line.name}
                        </p>
                        <p className="text-[10px] text-[var(--role-text-muted)] tabular-nums">
                          {formatINR(line.unitPriceInr)} × {line.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateFoodQty(line.lineKey, -1)}
                          aria-label={`Remove one ${line.name}`}
                          className="h-6 w-6 rounded-lg bg-[#6F4E37]/10 hover:bg-[#6F4E37]/20 flex items-center justify-center cursor-pointer"
                        >
                          {line.quantity === 1 ? (
                            <Trash2 className="h-3 w-3" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                        </button>
                        <span className="w-5 text-center font-bold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateFoodQty(line.lineKey, 1)}
                          aria-label={`Add one ${line.name}`}
                          className="h-6 w-6 rounded-lg bg-[#6F4E37]/10 hover:bg-[#6F4E37]/20 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-1 text-[11px]">
                    <div className="flex justify-between text-[var(--role-text-muted)]">
                      <span>
                        Food Subtotal + {effectiveFoodGstRate}% GST
                      </span>
                      <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {formatINR(foodSubtotalInr)} + {formatINR(foodGstInr)}
                      </span>
                    </div>
                    {bookingCoverDepositInr > 0 && (
                      <div className="flex justify-between text-[var(--role-text-muted)]">
                        <span>Table Charge (SAC 996332 + GST)</span>
                        <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                          {formatINR(tableChargeInr)} + {formatINR(tableChargeGstInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-[#6F4E37] dark:text-[#E6E0F0] pt-1">
                      <span>Estimated Payable</span>
                      <span className="tabular-nums">{formatINR(totalAmountInr)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Guest Sign-In Request Gate (Customer-First Browse -> Auth before confirmation) */}
            {!isAuthenticated ? (
              <div className="rounded-2xl p-4 bg-gradient-to-br from-[#E6E0F0]/85 to-white/80 dark:from-[#3A2B3D]/55 dark:to-[#241A16]/85 border border-[#6F4E37]/25 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Lock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Sign in to continue your booking
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] leading-relaxed">
                      Your selected restaurant, date, time, table ({selectedTable?.tableNumber}),
                      seats, and {foodCart.reduce((s, i) => s + i.quantity, 0)} food item(s) are
                      saved and will resume right here.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Link
                    to={loginNextUrl}
                    className="h-10 px-3 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    to={registerNextUrl}
                    className="h-10 px-3 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center gap-1.5 hover:border-[#6F4E37]/40"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Register</span>
                  </Link>
                </div>

                <CrystalSecondaryButton
                  size="sm"
                  className="w-full"
                  onClick={handleBack}
                  leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                >
                  Modify Time or Table
                </CrystalSecondaryButton>
              </div>
            ) : (
              <>
                <GlassInput
                  label="Guest Name"
                  value={guestName}
                  onChange={(e) => onGuestNameChange(e.target.value)}
                />
                <GlassInput
                  label="Email"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => onGuestEmailChange(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4" />}
                />
                <GlassInput
                  label="Phone"
                  value={guestPhone}
                  onChange={(e) => onGuestPhoneChange(e.target.value)}
                  leftIcon={<Phone className="h-4 w-4" />}
                />
                <GlassInput
                  label="Special Requests (Optional)"
                  value={specialRequests}
                  onChange={(e) => onSpecialRequestsChange(e.target.value)}
                  placeholder="Anniversary, window seat, allergies..."
                />

                {/* Settlement / Payment Option */}
                {(demoAllowed || !isLiveVenue || foodCart.length > 0) && (
                  <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/16 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                        <span>
                          {!demoAllowed && isLiveVenue
                            ? 'Order Settlement Preference'
                            : 'Simulated Payment Option'}
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {!demoAllowed && isLiveVenue ? 'Pay in Checkout or Venue' : 'Demo Only'}
                      </span>
                    </div>
                    {demoAllowed ? (
                      <>
                        <LiquidGlassSelect
                          value={paymentProvider}
                          onChange={(val) => {
                            const found =
                              DEMO_PAYMENT_CHOICES.find((c) => c.provider === val) ??
                              DEMO_PAYMENT_CHOICES[0];
                            onPaymentMethodChange(found.category, found.provider);
                          }}
                          options={DEMO_PAYMENT_CHOICES.map((c) => ({
                            value: c.provider,
                            label: c.label,
                            description: c.hint,
                          }))}
                        />
                        <p className="text-[10px] text-[var(--role-text-muted)] flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3 shrink-0 text-[#6F4E37] dark:text-[#E6E0F0]" />
                          <span>
                            Simulated demo transaction — no real card numbers, UPI PINs, or charges.
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="text-[10px] text-[var(--role-text-muted)] flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3 shrink-0 text-[#6F4E37] dark:text-[#E6E0F0]" />
                        <span>
                          {isLiveVenue
                            ? 'Your table & pre-order are saved in Supabase. Settle online later via RESTORA Checkout (Razorpay) or directly at the restaurant.'
                            : 'Showcase preview reservation — no payment is charged or faked.'}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {error && (
                  <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <CrystalSecondaryButton
                    onClick={handleBack}
                    leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                  >
                    Back
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton
                    type="submit"
                    className="col-span-2"
                    isLoading={simulatingPayment}
                  >
                    {!demoAllowed && isLiveVenue
                      ? totalAmountInr > 0
                        ? `Confirm Table & Pre-Order (${formatINR(totalAmountInr)})`
                        : 'Confirm Reservation'
                      : demoAllowed
                      ? totalAmountInr > 0
                        ? `Confirm & Pay ${formatINR(totalAmountInr)} (Demo)`
                        : 'Confirm Booking (Demo)'
                      : 'Confirm Showcase Preview'}
                  </CrystalPrimaryButton>
                </div>
                <p className="text-[11px] text-center text-[var(--role-text-muted)]">
                  {!demoAllowed && isLiveVenue
                    ? 'Table booking saves directly to Supabase with real-time host confirmation.'
                    : 'Showcase & preview mode — no real payment gateway charge occurs.'}
                </p>
              </>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </GlassCard>
  );
};
