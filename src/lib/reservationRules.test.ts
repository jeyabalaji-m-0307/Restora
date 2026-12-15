import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTimeSlots,
  canCustomerChangeReservation,
  formatPriceCents,
  formatTime12Hour,
  isRestaurantOpenAt,
} from './reservationRules';
import type { OperatingHours } from '../types';

test('canCustomerChangeReservation allows changes more than 2 hours before seating', () => {
  const now = new Date('2026-12-20T15:00:00');
  const result = canCustomerChangeReservation('2026-12-20', '19:00', 'confirmed', now);
  assert.equal(result.allowed, true);
});

test('canCustomerChangeReservation blocks changes within 2 hours of seating', () => {
  const now = new Date('2026-12-20T17:30:00');
  const result = canCustomerChangeReservation('2026-12-20', '19:00', 'confirmed', now);
  assert.equal(result.allowed, false);
  assert.match(result.reason ?? '', /2 hours/);
});

test('canCustomerChangeReservation blocks non-modifiable statuses', () => {
  const now = new Date('2026-12-19T12:00:00');
  const cancelled = canCustomerChangeReservation('2026-12-20', '19:00', 'cancelled', now);
  const completed = canCustomerChangeReservation('2026-12-20', '19:00', 'completed', now);
  assert.equal(cancelled.allowed, false);
  assert.equal(completed.allowed, false);
});

test('isRestaurantOpenAt evaluates open, closed, and out-of-hours windows accurately', () => {
  const hours: OperatingHours[] = [
    {
      id: '1',
      restaurant_id: 'r1',
      day_of_week: 1, // Monday
      open_time: '11:00:00',
      close_time: '22:00:00',
      is_closed: false,
    },
    {
      id: '2',
      restaurant_id: 'r1',
      day_of_week: 2, // Tuesday closed
      open_time: '11:00:00',
      close_time: '22:00:00',
      is_closed: true,
    },
  ];

  assert.equal(isRestaurantOpenAt(hours, 1, '12:30'), true);
  assert.equal(isRestaurantOpenAt(hours, 1, '10:59'), false);
  assert.equal(isRestaurantOpenAt(hours, 1, '22:00'), false);
  assert.equal(isRestaurantOpenAt(hours, 2, '13:00'), false);
});

test('buildTimeSlots respects closing time minus seating duration', () => {
  const slots = buildTimeSlots('17:00', '20:00', 90, 30);
  assert.deepEqual(slots, ['17:00', '17:30', '18:00', '18:30']);
});

test('formatPriceCents and formatTime12Hour format cleanly', () => {
  assert.equal(formatPriceCents(2450, 'USD'), '$24.50');
  assert.equal(formatTime12Hour('19:30:00'), '7:30 PM');
  assert.equal(formatTime12Hour('00:15'), '12:15 AM');
});
