import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { Badge, Button, ButtonLink, Card, Input, useToast } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { buildTimeSlots, formatTime12Hour } from '../../lib/reservationRules';
import { reservationSchema, type ReservationFormValues } from '../../lib/validation';
import { reservationService } from '../../services/reservationService';
import type { AvailableTableOption, OperatingHours, Reservation, Restaurant } from '../../types';

interface ReservationBookingPanelProps {
  restaurant: Restaurant;
  hours: OperatingHours[];
}

function getTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const ReservationBookingPanel: React.FC<ReservationBookingPanelProps> = ({
  restaurant,
  hours,
}) => {
  const { isAuthenticated, profile } = useAuth();
  const { toast } = useToast();

  const [availableTables, setAvailableTables] = useState<AvailableTableOption[]>([]);
  const [checkingTables, setCheckingTables] = useState(false);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Reservation | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      reservationDate: getTomorrowDate(),
      startTime: '19:00',
      partySize: 2,
      tableId: '',
      guestName: profile?.full_name ?? '',
      guestEmail: profile?.email ?? '',
      guestPhone: profile?.phone ?? '',
      specialRequests: '',
    },
  });

  useEffect(() => {
    if (profile) {
      setValue('guestName', profile.full_name || '');
      setValue('guestEmail', profile.email || '');
      if (profile.phone) setValue('guestPhone', profile.phone);
    }
  }, [profile, setValue]);

  const selectedDate = watch('reservationDate');
  const selectedTime = watch('startTime');
  const partySize = watch('partySize');
  const selectedTableId = watch('tableId');

  const timeSlots = useMemo(() => {
    const parsed = new Date(`${selectedDate}T12:00:00`);
    const dow = Number.isNaN(parsed.getTime()) ? 0 : parsed.getDay();
    const dayHours = hours.find((h) => h.day_of_week === dow);
    if (dayHours?.is_closed) return [];
    return buildTimeSlots(
      dayHours?.open_time ?? '11:00',
      dayHours?.close_time ?? '22:00',
      restaurant.default_booking_duration_minutes ?? 90,
      30
    );
  }, [hours, restaurant.default_booking_duration_minutes, selectedDate]);

  useEffect(() => {
    if (timeSlots.length > 0 && !timeSlots.includes(selectedTime)) {
      setValue('startTime', timeSlots[Math.min(Math.floor(timeSlots.length / 2), timeSlots.length - 1)]);
    }
  }, [selectedTime, setValue, timeSlots]);

  const handleCheckAvailability = async () => {
    setCheckingTables(true);
    setAvailabilityError(null);
    setValue('tableId', '');

    const res = await reservationService.getAvailableTables({
      restaurantId: restaurant.id,
      reservationDate: selectedDate,
      startTime: selectedTime,
      partySize: Number(partySize) || 2,
      durationMinutes: restaurant.default_booking_duration_minutes ?? 90,
    });

    setCheckingTables(false);
    setAvailabilityChecked(true);

    if (res.status === 'error') {
      setAvailabilityError(res.error);
      setAvailableTables([]);
      return;
    }

    setAvailableTables(res.data);
    if (res.data.length > 0) {
      setValue('tableId', res.data[0].table_id, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: ReservationFormValues) => {
    const { data, error } = await reservationService.createReservation({
      restaurantId: restaurant.id,
      tableId: values.tableId,
      reservationDate: values.reservationDate,
      startTime: values.startTime,
      partySize: values.partySize,
      guestName: values.guestName,
      guestEmail: values.guestEmail,
      guestPhone: values.guestPhone,
      specialRequests: values.specialRequests,
      durationMinutes: restaurant.default_booking_duration_minutes ?? 90,
    });

    if (error || !data) {
      toast({
        title: 'Reservation could not be completed',
        description: error ?? 'Please try selecting another table or time.',
        variant: 'error',
      });
      await handleCheckAvailability();
      return;
    }

    setConfirmedBooking(data);
    toast({
      title: 'Reservation requested',
      description: `Booking ID ${data.booking_code} created.`,
      variant: 'success',
    });
  };

  if (!restaurant.is_accepting_reservations) {
    return (
      <Card id="reserve" padding="md">
        <h2 className="text-base font-bold text-[var(--role-text)]">Walk-in seating only</h2>
        <p className="text-sm text-[var(--role-text-muted)] mt-1">
          {restaurant.name} is not currently accepting online table bookings.
        </p>
      </Card>
    );
  }

  if (confirmedBooking) {
    return (
      <Card id="reserve" padding="lg" className="space-y-4">
        <div className="flex items-center gap-2.5 text-[#287A61] dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[var(--role-text)]">Booking Created</h2>
        </div>

        <div className="rounded-xl bg-[#ECF5F2] dark:bg-emerald-500/15 border border-[#287A61]/25 dark:border-emerald-400/25 p-4 space-y-1.5">
          <p className="text-xs font-medium text-[#216650] dark:text-emerald-200">Unique Booking Reference</p>
          <p className="font-mono text-xl font-bold text-[var(--role-text)] tracking-wide">
            {confirmedBooking.booking_code}
          </p>
          <p className="text-xs text-[var(--role-text-muted)]">
            {confirmedBooking.reservation_date} at {formatTime12Hour(confirmedBooking.start_time)} ·{' '}
            {confirmedBooking.party_size} guests · Status: {confirmedBooking.status}
          </p>
        </div>

        <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
          You can modify or cancel this booking up to 2 hours before seating in My Reservations.
        </p>

        <div className="flex flex-col gap-2">
          <ButtonLink to="/reservations" fullWidth>
            View My Reservations
          </ButtonLink>
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              setConfirmedBooking(null);
              setAvailabilityChecked(false);
            }}
          >
            Book another table
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card id="reserve" padding="md" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-[var(--role-text)]">Reserve a Table</h2>
        <Badge variant="forest">Instant check</Badge>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="res-date" className="block text-xs font-semibold text-[var(--role-text-muted)] mb-1">
              Date
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--role-text-muted)]" />
              <input
                id="res-date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                className="w-full h-10 pl-8 pr-2 rounded-xl border border-[var(--role-border)] text-xs font-medium text-[var(--role-text)] bg-white/85 dark:bg-[#0F172A]/85 focus:outline-none focus:border-[#6F4E37] dark:focus:border-cyan-300/60"
                {...register('reservationDate')}
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-guests" className="block text-xs font-semibold text-[var(--role-text-muted)] mb-1">
              Guests
            </label>
            <div className="relative">
              <Users className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--role-text-muted)]" />
              <select
                id="res-guests"
                className="w-full h-10 pl-8 pr-2 rounded-xl border border-[var(--role-border)] text-xs font-medium text-[var(--role-text)] bg-white/85 dark:bg-[#0F172A]/85 focus:outline-none focus:border-[#6F4E37] dark:focus:border-cyan-300/60"
                {...register('partySize', { valueAsNumber: true })}
              >
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'guest' : 'guests'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="res-time" className="block text-xs font-semibold text-[var(--role-text-muted)] mb-1">
            Seating time
          </label>
          {timeSlots.length === 0 ? (
            <p className="text-xs text-[#DC2626] dark:text-red-400 font-medium">
              The restaurant is closed on the selected date.
            </p>
          ) : (
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--role-text-muted)]" />
              <select
                id="res-time"
                className="w-full h-10 pl-8 pr-3 rounded-xl border border-[var(--role-border)] text-xs font-medium text-[var(--role-text)] bg-white/85 dark:bg-[#0F172A]/85 focus:outline-none focus:border-[#6F4E37] dark:focus:border-cyan-300/60"
                {...register('startTime')}
              >
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {formatTime12Hour(slot)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          size="sm"
          isLoading={checkingTables}
          disabled={timeSlots.length === 0}
          onClick={() => void handleCheckAvailability()}
        >
          Check Available Tables
        </Button>

        {availabilityError && (
          <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-red-400">
            {availabilityError}
          </p>
        )}

        {availabilityChecked && (
          <div className="space-y-2.5 pt-2 border-t border-[var(--role-border)]">
            <p className="text-xs font-semibold text-[var(--role-text)]">
              Select an available table ({availableTables.length})
            </p>

            {availableTables.length === 0 ? (
              <p className="text-xs text-[var(--role-text-muted)] rounded-xl bg-[#6F4E37]/8 dark:bg-white/5 p-3">
                No tables match your party size at that time. Try another seating slot.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto">
                {availableTables.map((t) => {
                  const active = selectedTableId === t.table_id;
                  return (
                    <button
                      key={t.table_id}
                      type="button"
                      onClick={() => setValue('tableId', t.table_id, { shouldValidate: true })}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#6F4E37] dark:border-cyan-300/55 bg-[#E6E0F0]/75 dark:bg-cyan-400/12'
                          : 'border-[var(--role-border)] bg-white/75 dark:bg-white/[0.04] hover:border-[#6F4E37]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[var(--role-text)]">
                        <span>
                          Table {t.table_number}
                          {t.label ? ` · ${t.label}` : ''}
                        </span>
                        <span className="tabular-nums text-[#287A61] dark:text-emerald-300">Seats {t.capacity}</span>
                      </div>
                      <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">{t.section}</p>
                    </button>
                  );
                })}
              </div>
            )}
            {errors.tableId?.message && (
              <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-red-400">
                {errors.tableId.message}
              </p>
            )}
          </div>
        )}

        {availableTables.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-[var(--role-border)]">
            <Input
              label="Guest name"
              placeholder="Your full name"
              error={errors.guestName?.message}
              {...register('guestName')}
            />
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              error={errors.guestEmail?.message}
              {...register('guestEmail')}
            />
            <Input
              label="Phone (optional)"
              type="tel"
              placeholder="(555) 123-4567"
              error={errors.guestPhone?.message}
              {...register('guestPhone')}
            />
            <div>
              <label htmlFor="res-notes" className="block text-xs font-semibold text-[var(--role-text-muted)] mb-1">
                Special requests (optional)
              </label>
              <textarea
                id="res-notes"
                rows={2}
                placeholder="Allergies, celebrations, high chair..."
                className="w-full rounded-xl bg-white/85 dark:bg-[#0F172A]/85 border border-[var(--role-border)] p-3 text-sm text-[var(--role-text)] placeholder:text-[var(--role-text-muted)]/60 focus:outline-none focus:border-[#6F4E37] dark:focus:border-cyan-300/60"
                {...register('specialRequests')}
              />
            </div>

            {isAuthenticated ? (
              <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
                Confirm Reservation
              </Button>
            ) : (
              <div className="rounded-xl bg-[#6F4E37]/8 dark:bg-white/[0.05] p-3.5 space-y-2.5 text-xs text-[var(--role-text-muted)]">
                <p className="font-medium text-[var(--role-text)]">Sign in to finalize your booking</p>
                <p>
                  Reservations are protected by PostgreSQL Row Level Security and transactional
                  double-booking prevention.
                </p>
                <Link
                  to={`/login?next=${encodeURIComponent(`/restaurants/${restaurant.id}`)}`}
                  className="inline-block font-semibold text-[#6F4E37] dark:text-cyan-300 hover:underline"
                >
                  Log in to reserve →
                </Link>
              </div>
            )}
          </div>
        )}
      </form>
    </Card>
  );
};
