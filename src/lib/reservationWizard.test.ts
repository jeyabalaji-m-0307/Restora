import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterPortalQuickLinks,
  getNextReservationStep,
  getPreviousReservationStep,
  getRelatedRestaurants,
  getVenueFacilities,
  validateReservationStep,
  type ReservationWizardDraft,
} from './reservationWizard';
import type { Restaurant } from '../types';

function makeRestaurant(overrides: Partial<Restaurant>): Restaurant {
  return {
    id: 'r-1',
    owner_id: 'o-1',
    name: 'Surya Mahal Lake Courtyard',
    slug: 'surya-mahal',
    description: 'Candlelit lakefront courtyard dining.',
    cuisine: 'Royal Rajasthani',
    price_tier: 4,
    address: 'Lake Pichola Rd',
    city: 'Udaipur',
    neighborhood: 'Lake Pichola',
    phone: '+91 294 243 1100',
    email: 'hello@suryamahal.in',
    cover_image_url: '/img.jpg',
    rating_avg: 4.9,
    review_count: 340,
    special_offer_label: null,
    status: 'approved',
    is_accepting_reservations: true,
    created_at: '2026-01-01',
    ...overrides,
  };
}

describe('reservationWizard', () => {
  const baseDraft: ReservationWizardDraft = {
    restaurantId: 'demo-rest-surya-mahal',
    date: '2026-12-20',
    partySize: 4,
    timeSlot: '19:30',
    tableId: 't-1',
    guestName: 'Aarav Sharma',
    guestEmail: 'aarav@example.com',
    guestPhone: '+91 98201 44510',
  };

  it('validates schedule, seating, and review steps cleanly', () => {
    assert.equal(validateReservationStep('schedule', baseDraft).valid, true);
    assert.equal(validateReservationStep('seating', baseDraft).valid, true);
    assert.equal(validateReservationStep('review', baseDraft).valid, true);

    assert.equal(
      validateReservationStep('schedule', { ...baseDraft, partySize: 0 }).valid,
      false
    );
    assert.equal(
      validateReservationStep('seating', { ...baseDraft, timeSlot: '' }).valid,
      false
    );
    assert.equal(
      validateReservationStep('review', { ...baseDraft, guestEmail: 'invalid-email' }).valid,
      false
    );
  });

  it('transitions forward and backward across wizard steps safely', () => {
    assert.equal(getNextReservationStep('schedule'), 'seating');
    assert.equal(getNextReservationStep('seating'), 'review');
    assert.equal(getNextReservationStep('review'), 'confirmed');
    assert.equal(getNextReservationStep('confirmed'), 'confirmed');

    assert.equal(getPreviousReservationStep('review'), 'seating');
    assert.equal(getPreviousReservationStep('seating'), 'schedule');
    assert.equal(getPreviousReservationStep('schedule'), 'schedule');
  });

  it('ranks related restaurants by cuisine, city, and rating excluding current venue', () => {
    const current = makeRestaurant({ id: 'r-current', cuisine: 'Royal Rajasthani', city: 'Udaipur' });
    const all: Restaurant[] = [
      current,
      makeRestaurant({ id: 'r-same-cuisine', name: 'Heritage Haveli', cuisine: 'Royal Rajasthani', city: 'Jaipur', rating_avg: 4.8 }),
      makeRestaurant({ id: 'r-same-city', name: 'Pichola Terrace', cuisine: 'Mughlai', city: 'Udaipur', rating_avg: 4.7 }),
      makeRestaurant({ id: 'r-other-high', name: 'Marine Grand', cuisine: 'Coastal', city: 'Mumbai', rating_avg: 4.95 }),
      makeRestaurant({ id: 'r-other-low', name: 'City Bistro', cuisine: 'Cafe', city: 'Delhi', rating_avg: 4.2, price_tier: 1 }),
    ];

    const related = getRelatedRestaurants(current, all, 3);
    assert.equal(related.length, 3);
    assert.equal(related.some((r) => r.id === current.id), false);
    assert.equal(related[0]?.id, 'r-same-cuisine');
    assert.equal(related[1]?.id, 'r-same-city');
  });

  it('returns relevant venue facilities including scenic terrace when applicable', () => {
    const lakefront = makeRestaurant({ name: 'Surya Mahal Lake Courtyard', price_tier: 4 });
    const facilities = getVenueFacilities(lakefront);
    assert.equal(facilities.length, 6);
    assert.equal(facilities[0]?.id, 'scenic-terrace');
  });

  it('filters portal quick links by label, path, or keyword', () => {
    const links = [
      { label: 'Floor Plan', to: '/owner/floor-plan', keywords: ['tables', 'seating'] },
      { label: 'Kitchen Orders', to: '/owner/orders', keywords: ['kot', 'food'] },
      { label: 'Analytics', to: '/owner/analytics', keywords: ['revenue', 'reports'] },
    ];
    assert.equal(filterPortalQuickLinks('', links).length, 3);
    assert.equal(filterPortalQuickLinks('kot', links)[0]?.to, '/owner/orders');
    assert.equal(filterPortalQuickLinks('floor', links)[0]?.to, '/owner/floor-plan');
    assert.equal(filterPortalQuickLinks('nonexistent', links).length, 0);
  });
});
