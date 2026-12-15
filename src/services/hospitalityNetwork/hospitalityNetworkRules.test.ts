import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_INDIAN_RESTAURANTS } from '../../data/indianDemoData';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import { generateSeatsForFurniture } from '../virtualDining/virtualDiningRules';
import type { VirtualVenueLayout } from '../virtualDining/virtualDiningTypes';
import {
  buildHospitalityDestinations,
  buildNetworkPropertyGraph,
  buildOccasionDiningPlan,
  computeNetworkOverviewMetrics,
  filterDiscoveryCatalog,
  findParentHotelForRestaurant,
  getHotelLinkedRestaurants,
  RESTORA_5_MODULES,
} from './hospitalityNetworkRules';

const approvedRestaurants = DEMO_INDIAN_RESTAURANTS.filter((r) => r.status === 'approved');

function makeTestLayout(restaurantId: string, name: string): VirtualVenueLayout {
  const seats = generateSeatsForFurniture({
    furnitureId: `${restaurantId}-f1`,
    arrangementCode: 'T01',
    category: 'circular_marble_table',
    seatCount: 4,
    width: 1.5,
    depth: 1.5,
    zoneId: 'ocean_window',
    chairStyle: 'velvet_chair',
    presetStatuses: ['available', 'available', 'reserved', 'available'],
  });
  return {
    restaurantId,
    restaurantName: name,
    hotelName: 'RESTORA Luxury Collection',
    city: 'Goa',
    digitalTwinStatus: 'representative_demo',
    digitalTwinNote: 'Representative 3D architectural layout for test verification.',
    lightingPreset: 'golden_twilight',
    roomWidth: 22,
    roomDepth: 18,
    customEnvironmentImages: [],
    zones: [],
    updatedAt: '2026-12-01T12:00:00.000Z',
    furniture: [
      {
        id: `${restaurantId}-f1`,
        code: 'T01',
        label: 'Ocean Window Table 01',
        category: 'circular_marble_table',
        materialFinish: 'carrara_marble',
        chairStyle: 'velvet_chair',
        zoneId: 'ocean_window',
        x: 0,
        z: -5,
        rotationDeg: 0,
        scale: 1,
        width: 1.5,
        depth: 1.5,
        seats,
      },
    ],
  };
}

const layouts: Record<string, VirtualVenueLayout> = Object.fromEntries(
  approvedRestaurants.map((r) => [r.id, makeTestLayout(r.id, r.name)])
);

test('RESTORA 5.0 defines all 8 unified ecosystem modules with valid routes', () => {
  assert.equal(RESTORA_5_MODULES.length, 8);
  const ids = RESTORA_5_MODULES.map((m) => m.id);
  assert.deepEqual(ids, [
    'discover',
    'intelligence',
    'experience',
    'reserve',
    'connect',
    'operations',
    'insights',
    'network',
  ]);
  for (const mod of RESTORA_5_MODULES) {
    assert.ok(mod.primaryRoute.startsWith('/'), `${mod.id} should have an absolute route`);
  }
});

test('findParentHotelForRestaurant resolves hotel relationship for linked dining rooms', () => {
  const goaHotel = findParentHotelForRestaurant('demo-rest-vagator-palms', LUXURY_HOTELS);
  assert.ok(goaHotel);
  assert.equal(goaHotel.id, 'hotel-aurelia-palace');

  const udaipurHotel = findParentHotelForRestaurant('demo-rest-surya-mahal', LUXURY_HOTELS);
  assert.ok(udaipurHotel);
  assert.equal(udaipurHotel.id, 'hotel-surya-grand-palace');

  const unknownHotel = findParentHotelForRestaurant('non-existent-id', LUXURY_HOTELS);
  assert.equal(unknownHotel, null);
});

test('getHotelLinkedRestaurants returns primary virtual venue and live seat counts', () => {
  const aurelia = LUXURY_HOTELS[0];
  const linked = getHotelLinkedRestaurants(aurelia, approvedRestaurants, layouts);
  assert.ok(linked.length >= 1);
  assert.equal(linked[0].isPrimaryVirtualVenue, true);
  assert.ok(linked[0].totalVirtualSeats > 0);
  assert.ok(linked[0].openVirtualSeats <= linked[0].totalVirtualSeats);
});

test('buildHospitalityDestinations aggregates hotels, restaurants, and open virtual seats per city', () => {
  const destinations = buildHospitalityDestinations(LUXURY_HOTELS, approvedRestaurants, layouts);
  assert.ok(destinations.length >= 5);

  const goa = destinations.find((d) => d.city === 'Goa');
  assert.ok(goa);
  assert.equal(goa.hotelCount, 1);
  assert.ok(goa.restaurantCount >= 1);
  assert.ok(goa.openSeatsCount > 0);
  assert.equal(goa.primaryHotelId, 'hotel-aurelia-palace');
});

test('buildNetworkPropertyGraph computes readiness and seat totals for every luxury hotel', () => {
  const graph = buildNetworkPropertyGraph(LUXURY_HOTELS, approvedRestaurants, layouts);
  assert.equal(graph.length, LUXURY_HOTELS.length);
  for (const row of graph) {
    assert.ok(row.readinessPercent >= 75 && row.readinessPercent <= 100);
    assert.ok(row.linkedVenues.length >= 1);
    assert.ok(row.totalSeats > 0);
  }
});

test('computeNetworkOverviewMetrics returns accurate aggregate metrics', () => {
  const metrics = computeNetworkOverviewMetrics(LUXURY_HOTELS, approvedRestaurants, layouts);
  assert.equal(metrics.totalHotels, LUXURY_HOTELS.length);
  assert.equal(metrics.totalRestaurants, approvedRestaurants.length);
  assert.ok(metrics.totalDestinations >= 5);
  assert.ok(metrics.totalSeats > 0);
  assert.ok(metrics.occupancyPercent >= 0 && metrics.occupancyPercent <= 100);
  assert.ok(metrics.averageNetworkRating >= 4.5 && metrics.averageNetworkRating <= 5.0);
});

test('buildOccasionDiningPlan matches city, occasion, party size, and budget tier deterministically', () => {
  const goaPlan = buildOccasionDiningPlan(
    {
      occasion: 'coastal_sunset',
      city: 'Goa',
      partySize: 4,
      budgetTier: 'fine',
      preferVirtualPreview: true,
    },
    LUXURY_HOTELS,
    approvedRestaurants,
    layouts
  );

  assert.ok(goaPlan);
  assert.equal(goaPlan.matchedHotel.city, 'Goa');
  assert.equal(goaPlan.matchedRestaurant.city, 'Goa');
  assert.equal(goaPlan.estimatedTotalInr, goaPlan.estimatedPerGuestInr * 4);
  assert.ok(goaPlan.virtualDiningRoute.startsWith('/virtual-dining/'));
  assert.ok(goaPlan.hotelRoute.startsWith('/hotels/'));

  const ultraPlan = buildOccasionDiningPlan(
    {
      occasion: 'romantic_anniversary',
      city: 'Udaipur',
      partySize: 2,
      budgetTier: 'ultra',
      preferVirtualPreview: false,
    },
    LUXURY_HOTELS,
    approvedRestaurants,
    layouts
  );
  assert.ok(ultraPlan);
  assert.equal(ultraPlan.matchedHotel.city, 'Udaipur');
  assert.ok(ultraPlan.estimatedPerGuestInr > goaPlan.estimatedPerGuestInr);

  assert.equal(
    buildOccasionDiningPlan(
      {
        occasion: 'romantic_anniversary',
        city: 'Udaipur',
        partySize: 2,
        budgetTier: 'fine',
        preferVirtualPreview: false,
      },
      [],
      [],
      {}
    ),
    null
  );
});

test('filterDiscoveryCatalog filters accurately by city and search query', () => {
  const goaHotels = filterDiscoveryCatalog(LUXURY_HOTELS, '', 'Goa');
  assert.equal(goaHotels.length, 1);
  assert.equal(goaHotels[0].id, 'hotel-aurelia-palace');

  const queryHotels = filterDiscoveryCatalog(LUXURY_HOTELS, 'sandstone', 'All Cities');
  assert.equal(queryHotels.length, 1);
  assert.equal(queryHotels[0].id, 'hotel-amber-crown');

  const noMatches = filterDiscoveryCatalog(LUXURY_HOTELS, 'nonexistent-keyword', 'All Cities');
  assert.equal(noMatches.length, 0);
});
