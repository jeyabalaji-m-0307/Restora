import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_INDIAN_RESTAURANTS, DEMO_RESERVATIONS } from '../../data/indianDemoData';
import { generateSeatsForFurniture, getCatalogSpec } from '../virtualDining/virtualDiningRules';
import type { VirtualFurnitureItem, VirtualVenueLayout } from '../virtualDining/virtualDiningTypes';
import {
  buildBookingHistory,
  buildGroupTableArrangement,
  categorizeBookings,
  extractSelectableSeatsByCategory,
  filterRestaurantsForReservation,
  generateDemoConfirmationCode,
  generateMockTimeSlots,
} from './reservationEcosystemRules';

function makeTestLayout(): VirtualVenueLayout {
  const items: Array<{
    id: string;
    code: string;
    label: string;
    category: VirtualFurnitureItem['category'];
    zoneId: VirtualFurnitureItem['zoneId'];
  }> = [
    { id: 'f-t1', code: 'T01', label: 'Window Marble Table', category: 'circular_marble_table', zoneId: 'ocean_window' },
    { id: 'f-b1', code: 'B01', label: 'Velvet Booth', category: 'private_booth', zoneId: 'rooftop_terrace' },
    { id: 'f-s1', code: 'S01', label: 'Curved Sofa', category: 'curved_lounge_sofa', zoneId: 'luxury_lounge' },
    { id: 'f-p1', code: 'P01', label: 'Executive Private Table', category: 'executive_table', zoneId: 'private_dining' },
    { id: 'f-tr1', code: 'TR01', label: 'Sky Terrace Set', category: 'terrace_lounge_set', zoneId: 'rooftop_terrace' },
  ];

  const furniture: VirtualFurnitureItem[] = items.map((it, idx) => {
    const spec = getCatalogSpec(it.category);
    return {
      id: it.id,
      code: it.code,
      label: it.label,
      category: it.category,
      materialFinish: spec.defaultFinish,
      chairStyle: spec.defaultChairStyle,
      zoneId: it.zoneId,
      x: idx * 2,
      z: 0,
      rotationDeg: 0,
      scale: 1,
      width: spec.width,
      depth: spec.depth,
      seats: generateSeatsForFurniture({
        furnitureId: it.id,
        arrangementCode: it.code,
        category: it.category,
        chairStyle: spec.defaultChairStyle,
        zoneId: it.zoneId,
        width: spec.width,
        depth: spec.depth,
        seatCount: spec.defaultSeats,
      }),
    };
  });

  return {
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    hotelName: 'Surya Grand Heritage Palace',
    city: 'Udaipur',
    digitalTwinStatus: 'representative_demo',
    digitalTwinNote: 'Demo',
    lightingPreset: 'candlelit_royal',
    roomWidth: 20,
    roomDepth: 18,
    customEnvironmentImages: [],
    zones: [
      { id: 'ocean_window', name: 'Window Bay', shortLabel: 'Window', description: '', bounds: [0, 1, 0, 1], accentHex: '#6F4E37' },
      { id: 'luxury_lounge', name: 'Velvet Lounge', shortLabel: 'Lounge', description: '', bounds: [0, 1, 0, 1], accentHex: '#6F4E37' },
      { id: 'rooftop_terrace', name: 'Rooftop & Garden Terrace', shortLabel: 'Terrace', description: '', bounds: [0, 1, 0, 1], accentHex: '#6F4E37' },
      { id: 'private_dining', name: 'Private Suite', shortLabel: 'Private', description: '', bounds: [0, 1, 0, 1], accentHex: '#6F4E37' },
    ],
    furniture,
    updatedAt: '2026-12-12',
  };
}

describe('RESTORA 5.0 intelligent reservation ecosystem rules', () => {
  it('generates deterministic mock availability slots including available and waitlist-only states', () => {
    const slots = generateMockTimeSlots('demo-rest-surya-mahal', '2026-12-15', 4, 'Window Seating');
    assert.equal(slots.length, 8);
    assert.ok(slots.some((s) => s.state === 'available'), 'Should include available slots');
    assert.ok(slots.some((s) => s.state === 'waitlist_only'), 'Should include at least one full slot for waitlist');
    const waitlistSlot = slots.find((s) => s.state === 'waitlist_only')!;
    assert.equal(waitlistSlot.tablesRemaining, 0);
  });

  it('extracts selectable individual seats across all 7 required seat categories with complete metadata', () => {
    const layout = makeTestLayout();
    const allSeats = extractSelectableSeatsByCategory(layout, 'all');
    assert.ok(allSeats.length > 15);
    assert.equal(allSeats[0].restaurantName, 'Surya Mahal Lake Courtyard');
    assert.ok(allSeats[0].seatCode.includes('-'));

    for (const cat of ['chair', 'booth', 'sofa', 'window', 'garden', 'rooftop', 'private_dining'] as const) {
      const matched = extractSelectableSeatsByCategory(layout, cat);
      assert.ok(matched.length > 0, `Category "${cat}" must resolve individual selectable seats`);
    }
  });

  it('computes multi-table group arrangements and shared summaries accurately', () => {
    const smallGroup = buildGroupTableArrangement({
      guestCount: 8,
      preferredZone: 'Rooftop Terrace',
      occasion: 'Birthday Celebration',
      restaurantName: 'Amber Terrace & Haveli Grill',
      date: '2026-12-20',
      time: '20:00',
    });
    assert.equal(smallGroup.tableCount, 2);
    assert.ok(smallGroup.arrangementCode.includes('+'));
    assert.ok(smallGroup.sharedSummary.includes('8 Guests'));
    assert.ok(smallGroup.sharedSummary.includes('Rooftop Terrace'));

    const banquet = buildGroupTableArrangement({
      guestCount: 18,
      preferredZone: 'Private Dining Suite',
    });
    assert.ok(banquet.tableCount >= 3);
  });

  it('filters hotel-associated vs independent restaurants and generates structured confirmation codes', () => {
    const hotelList = filterRestaurantsForReservation({
      restaurants: DEMO_INDIAN_RESTAURANTS,
      mode: 'hotel_restaurant',
      destinationOrProperty: 'hotel-aurelia-palace',
    });
    assert.ok(hotelList.length >= 1);
    assert.ok(hotelList.some((r) => r.id === 'demo-rest-vagator-palms'));

    const code = generateDemoConfirmationCode('private_dining');
    assert.ok(code.startsWith('RST-PRV-'));
  });

  it('categorizes bookings into upcoming, past, and cancelled and builds reservation history', () => {
    const sample = [
      ...DEMO_RESERVATIONS,
      {
        ...DEMO_RESERVATIONS[0],
        id: 'res-cancelled-test',
        bookingCode: 'RST-999111',
        status: 'cancelled' as const,
      },
    ];
    const buckets = categorizeBookings(sample);
    assert.ok(buckets.upcoming.length >= 1);
    assert.ok(buckets.past.length >= 1);
    assert.ok(buckets.cancelled.length >= 1);

    const history = buildBookingHistory(buckets.cancelled[0]);
    assert.ok(history.length >= 2);
    assert.ok(history.some((h) => h.label.toLowerCase().includes('cancelled')));
  });
});
