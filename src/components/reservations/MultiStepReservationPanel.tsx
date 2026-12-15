import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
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
import type { DemoFloorTable, DemoReservation } from '../../data/indianDemoData';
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
  partySize: number;
  onPartySizeChange: (size: number) => void;
  selectedTable: DemoFloorTable | null;
  onSelectTable: (table: DemoFloorTable) => void;
  confirmedBooking: DemoReservation | null;
  onConfirmBooking: (booking: DemoReservation) => void;
  onResetBooking: () => void;
  onOrderFoodNow: () => void;
  onGoToMyBookings: (bookingId: string) => void;
}

export const MultiStepReservationPanel: React.FC<MultiStepReservationPanelProps> = ({
  restaurant,
  tables,
  timeSlots,
  partySize,
  onPartySizeChange,
  selectedTable,
  onSelectTable,
  confirmedBooking,
  onConfirmBooking,
  onResetBooking,
  onOrderFoodNow,
  onGoToMyBookings,
}) => {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = useState<ReservationWizardStepId>('schedule');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('19:30');
  const [durationMinutes, setDurationMinutes] = useState(
    restaurant.default_booking_duration_minutes ?? 90
  );
  const [guestName, setGuestName] = useState('Ananya Sharma');
  const [guestEmail, setGuestEmail] = useState('ananya.sharma@restora.demo');
  const [guestPhone, setGuestPhone] = useState('+91 98201 44120');
  const [specialRequests, setSpecialRequests] = useState('');
  const [error, setError] = useState<string | null>(null);

  const activeStep: ReservationWizardStepId = confirmedBooking ? 'confirmed' : step;
  const activeIndex = RESERVATION_WIZARD_STEPS.findIndex((s) => s.id === activeStep);

  const fittingTables = tables.filter(
    (t) => t.status === 'available' && t.capacity >= partySize
  );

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
    setStep(getNextReservationStep(activeStep));
  };

  const handleBack = () => {
    setError(null);
    setStep(getPreviousReservationStep(activeStep));
  };

  const handleFinalize = (e: React.FormEvent) => {
    e.preventDefault();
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
    const code = `RST-${Math.floor(100000 + Math.random() * 900000)}`;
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
    };
    onConfirmBooking(newBooking);
    setStep('confirmed');
  };

  return (
    <GlassCard variant="strong" className="p-6 space-y-5">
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
              <div className="flex items-center gap-2 text-[#6F4E37] dark:text-[#E6E0F0]">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-extrabold">Booking Confirmed</span>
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
                <p>
                  {confirmedBooking.date} at {confirmedBooking.time}
                </p>
              </div>
            </div>

            <CrystalPrimaryButton className="w-full" onClick={onOrderFoodNow}>
              Order Food Now
            </CrystalPrimaryButton>

            <div className="grid grid-cols-2 gap-2.5">
              <CrystalSecondaryButton
                onClick={() => onGoToMyBookings(confirmedBooking.id)}
              >
                My Bookings
              </CrystalSecondaryButton>
              <CrystalSecondaryButton
                onClick={() => {
                  onResetBooking();
                  setStep('schedule');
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
              onChange={setDate}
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
              onChange={setTime}
              durationMinutes={durationMinutes}
              onDurationChange={setDurationMinutes}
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
            {/* Compact Review Summary */}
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
            </div>

            <GlassInput
              label="Guest Name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
            <GlassInput
              label="Email"
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <GlassInput
              label="Phone"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              leftIcon={<Phone className="h-4 w-4" />}
            />
            <GlassInput
              label="Special Requests (Optional)"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Anniversary, window seat, allergies..."
            />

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
              <CrystalPrimaryButton type="submit" className="col-span-2">
                Confirm Reservation
              </CrystalPrimaryButton>
            </div>
            <p className="text-[11px] text-center text-[var(--role-text-muted)]">
              Frontend preview booking — saved locally to My Bookings.
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </GlassCard>
  );
};
