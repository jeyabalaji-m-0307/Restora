import type { OperatingHours, ReservationStatus } from '../types';

export const MODIFICATION_CUTOFF_HOURS = 2;

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  const hours = Number(parts[0] ?? 0);
  const minutes = Number(parts[1] ?? 0);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatTime12Hour(timeStr: string): string {
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw ?? 0);
  const m = Number(mRaw ?? 0);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatPriceCents(cents: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(cents / 100);
  } catch {
    return `$${(cents / 100).toFixed(2)}`;
  }
}

export function isRestaurantOpenAt(
  hours: OperatingHours[] | undefined,
  dayOfWeek: number,
  timeHHMM: string
): boolean {
  if (!hours || hours.length === 0) return true;
  const entry = hours.find((h) => h.day_of_week === dayOfWeek);
  if (!entry || entry.is_closed) return false;
  const current = parseTimeToMinutes(timeHHMM);
  const open = parseTimeToMinutes(entry.open_time);
  const close = parseTimeToMinutes(entry.close_time);
  return current >= open && current < close;
}

export function isRestaurantOpenNow(
  hours: OperatingHours[] | undefined,
  now: Date = new Date()
): boolean {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return isRestaurantOpenAt(hours, now.getDay(), `${hh}:${mm}`);
}

export function buildTimeSlots(
  openTime = '11:00',
  closeTime = '22:00',
  durationMinutes = 90,
  intervalMinutes = 30
): string[] {
  const start = parseTimeToMinutes(openTime);
  const end = parseTimeToMinutes(closeTime) - durationMinutes;
  if (end < start || intervalMinutes <= 0) return [];

  const slots: string[] = [];
  for (let current = start; current <= end; current += intervalMinutes) {
    slots.push(formatMinutesToHHMM(current));
  }
  return slots;
}

export interface PolicyCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Enforces the customer modification & cancellation cutoff policy (default 2 hours before seating).
 */
export function canCustomerChangeReservation(
  reservationDate: string,
  startTime: string,
  status: ReservationStatus,
  now: Date = new Date(),
  cutoffHours = MODIFICATION_CUTOFF_HOURS
): PolicyCheckResult {
  if (status !== 'pending' && status !== 'confirmed') {
    return {
      allowed: false,
      reason: `Reservations with status "${status}" can no longer be changed.`,
    };
  }

  const normalizedTime = startTime.length === 5 ? `${startTime}:00` : startTime;
  const seatingDate = new Date(`${reservationDate}T${normalizedTime}`);
  if (Number.isNaN(seatingDate.getTime())) {
    return { allowed: false, reason: 'Invalid reservation date or time.' };
  }

  const diffMs = seatingDate.getTime() - now.getTime();
  const cutoffMs = cutoffHours * 60 * 60 * 1000;

  if (diffMs <= cutoffMs) {
    return {
      allowed: false,
      reason: `Changes and cancellations are closed within ${cutoffHours} hours of seating.`,
    };
  }

  return { allowed: true };
}
