import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPlayerPosition,
  computeSeatWorldTransform,
  computeVenueSeatingStats,
  generateSeatsForFurniture,
  toggleSeatSelection,
} from './virtualDiningRules';
import type { VirtualFurnitureItem, VirtualVenueLayout } from './virtualDiningTypes';

describe('RESTORA 4.0 Virtual Dining pure seating & spatial rules', () => {
  it('generates 4 independently addressable seats (T01-A..D) around a circular marble table', () => {
    const seats = generateSeatsForFurniture({
      furnitureId: 'furn-t01',
      arrangementCode: 'T01',
      category: 'circular_marble_table',
      chairStyle: 'velvet_chair',
      zoneId: 'ocean_window',
      width: 1.5,
      depth: 1.5,
      seatCount: 4,
    });

    assert.equal(seats.length, 4);
    assert.deepEqual(
      seats.map((s) => s.seatCode),
      ['T01-A', 'T01-B', 'T01-C', 'T01-D']
    );
    assert.equal(seats[0].viewPreference.includes('Ocean'), true);
  });

  it('computes rotated world coordinates and seated eye-level camera perspective deterministically', () => {
    const seats = generateSeatsForFurniture({
      furnitureId: 'furn-s01',
      arrangementCode: 'S01',
      category: 'two_seater_sofa',
      chairStyle: 'sofa_cushion',
      zoneId: 'luxury_lounge',
      width: 1.8,
      depth: 0.9,
      seatCount: 2,
    });

    const sofa: VirtualFurnitureItem = {
      id: 'furn-s01',
      code: 'S01',
      label: 'Velvet Lounge Sofa',
      category: 'two_seater_sofa',
      materialFinish: 'mocha_velvet',
      chairStyle: 'sofa_cushion',
      zoneId: 'luxury_lounge',
      x: 4,
      z: 2,
      rotationDeg: 90,
      scale: 1,
      width: 1.8,
      depth: 0.9,
      seats,
    };

    const tf = computeSeatWorldTransform(sofa, seats[0]);
    assert.equal(tf.eyePosition[1], 1.18);
    assert.ok(Math.abs(tf.x - 4) < 0.25);
    assert.ok(tf.z < 2);
  });

  it('enforces seat availability and multi-seat group limits during selection', () => {
    const available = { id: 's1', status: 'available' as const };
    const reserved = { id: 's2', status: 'reserved' as const };

    const r1 = toggleSeatSelection([], available, 2);
    assert.deepEqual(r1.nextSelectedIds, ['s1']);

    const r2 = toggleSeatSelection(r1.nextSelectedIds, reserved, 2);
    assert.deepEqual(r2.nextSelectedIds, ['s1']);
    assert.ok(r2.rejectedReason?.includes('reserved'));

    // Deselecting toggles off cleanly
    const r3 = toggleSeatSelection(r1.nextSelectedIds, available, 2);
    assert.deepEqual(r3.nextSelectedIds, []);
  });

  it('aggregates live seating statistics across furniture and clamps player walk bounds', () => {
    const seats = generateSeatsForFurniture({
      furnitureId: 'furn-t02',
      arrangementCode: 'T02',
      category: 'circular_marble_table',
      chairStyle: 'velvet_chair',
      zoneId: 'main_dining',
      width: 1.5,
      depth: 1.5,
      seatCount: 4,
      presetStatuses: { 1: 'reserved', 2: 'occupied' },
    });

    const furn: VirtualFurnitureItem = {
      id: 'furn-t02',
      code: 'T02',
      label: 'Center Table',
      category: 'circular_marble_table',
      materialFinish: 'carrara_marble',
      chairStyle: 'velvet_chair',
      zoneId: 'main_dining',
      x: 0,
      z: 0,
      rotationDeg: 0,
      scale: 1,
      width: 1.5,
      depth: 1.5,
      seats,
    };

    const layout: VirtualVenueLayout = {
      restaurantId: 'demo-rest-surya-mahal',
      restaurantName: 'Surya Mahal',
      hotelName: 'Surya Grand Palace',
      city: 'Udaipur',
      digitalTwinStatus: 'representative_demo',
      digitalTwinNote: 'Demo',
      lightingPreset: 'golden_twilight',
      roomWidth: 20,
      roomDepth: 18,
      customEnvironmentImages: [],
      zones: [],
      furniture: [furn],
      updatedAt: '2026-12-11',
    };

    const stats = computeVenueSeatingStats(layout);
    assert.equal(stats.totalSeats, 4);
    assert.equal(stats.availableSeats, 2);
    assert.equal(stats.reservedSeats, 1);
    assert.equal(stats.occupiedSeats, 1);

    const clampedWall = clampPlayerPosition(50, -50, 20, 18, [furn]);
    assert.ok(clampedWall.x <= 9.15 && clampedWall.z >= -8.15);

    const clampedFurn = clampPlayerPosition(0.1, 0.1, 20, 18, [furn]);
    const dist = Math.hypot(clampedFurn.x - furn.x, clampedFurn.z - furn.z);
    assert.ok(dist >= 0.95);
  });

  it('generates garden dining seating and builds complete seat display metadata', async () => {
    const {
      getSeatDisplayInfo,
      getZoneCameraWaypoint,
    } = await import('./virtualDiningRules');

    const seats = generateSeatsForFurniture({
      furnitureId: 'furn-g01',
      arrangementCode: 'G01',
      category: 'garden_dining_set',
      chairStyle: 'terrace_chair',
      zoneId: 'garden_pavilion',
      width: 1.85,
      depth: 1.25,
      seatCount: 4,
    });

    assert.equal(seats.length, 4);
    assert.deepEqual(
      seats.map((s) => s.seatCode),
      ['G01-A', 'G01-B', 'G01-C', 'G01-D']
    );
    assert.equal(seats[0].viewPreference.includes('Botanical'), true);

    const furn: VirtualFurnitureItem = {
      id: 'furn-g01',
      code: 'G01',
      label: 'Botanical Courtyard Garden Table',
      category: 'garden_dining_set',
      materialFinish: 'ivory_travertine',
      chairStyle: 'terrace_chair',
      zoneId: 'garden_pavilion',
      x: 3.1,
      z: 6.4,
      rotationDeg: 0,
      scale: 1,
      width: 1.85,
      depth: 1.25,
      seats,
    };

    const gardenZone = {
      id: 'garden_pavilion' as const,
      name: 'Botanical Garden Courtyard',
      shortLabel: 'Garden',
      description: 'Olive planters and warm lantern garden tables.',
      bounds: [1.5, 5.4, 4.5, 8.2] as [number, number, number, number],
      accentHex: '#4E6B4F',
    };

    const info = getSeatDisplayInfo({
      furniture: furn,
      seat: seats[0],
      zones: [gardenZone],
    });
    assert.equal(info.seatCode, 'G01-A');
    assert.equal(info.tableCode, 'G01');
    assert.equal(info.capacity, 1);
    assert.equal(info.zoneName, 'Botanical Garden Courtyard');
    assert.equal(info.availability, 'available');

    const waypoint = getZoneCameraWaypoint(gardenZone, 20, 18);
    assert.equal(waypoint.zoneId, 'garden_pavilion');
    assert.equal(waypoint.position[1], 1.65);
  });

  it('prevents two customer demo sessions from selecting the same seat simultaneously', async () => {
    const { toggleSeatWithConflictCheck, pruneExpiredSeatLocks } = await import(
      './virtualDiningRules'
    );
    const now = 1_700_000_000_000;
    const locks = {
      'seat-t01-a': {
        seatId: 'seat-t01-a',
        seatCode: 'T01-A',
        holderSessionId: 'guest-session-other',
        holderLabel: 'Guest Session #2',
        lockedAt: now - 5_000,
        expiresAt: now + 120_000,
      },
      'seat-expired': {
        seatId: 'seat-expired',
        seatCode: 'T01-B',
        holderSessionId: 'guest-session-old',
        holderLabel: 'Expired Guest',
        lockedAt: now - 200_000,
        expiresAt: now - 1_000,
      },
    };

    const pruned = pruneExpiredSeatLocks(locks, now);
    assert.equal(Object.keys(pruned).length, 1);
    assert.ok(pruned['seat-t01-a']);

    // Second customer attempts to pick a seat held by another session -> conflict!
    const conflictRes = toggleSeatWithConflictCheck({
      currentSelectedIds: [],
      seat: { id: 'seat-t01-a', seatCode: 'T01-A', status: 'available' },
      seatLocks: pruned,
      currentSessionId: 'guest-session-me',
      nowMs: now,
    });
    assert.equal(conflictRes.conflictDetected, true);
    assert.equal(conflictRes.conflictHolder, 'Guest Session #2');
    assert.deepEqual(conflictRes.nextSelectedIds, []);
    assert.ok(conflictRes.rejectedReason?.includes('T01-A'));

    // Expired lock allows selection cleanly
    const okRes = toggleSeatWithConflictCheck({
      currentSelectedIds: [],
      seat: { id: 'seat-expired', seatCode: 'T01-B', status: 'available' },
      seatLocks: locks,
      currentSessionId: 'guest-session-me',
      nowMs: now,
    });
    assert.equal(okRes.conflictDetected, undefined);
    assert.deepEqual(okRes.nextSelectedIds, ['seat-expired']);
  });

  it('normalizes compact Supabase virtual_dining_layouts.furniture JSON without seats into valid 3D items & seats', async () => {
    const {
      normalizeEnvironmentImages,
      normalizeLightingPreset,
      normalizeVirtualFurnitureList,
    } = await import('./virtualDiningRules');

    const normalized = normalizeVirtualFurnitureList(
      [
        {
          x: 120,
          y: 140,
          shape: 'round',
          section: 'Courtyard',
          capacity: 2,
          tableNumber: 'G-01',
        },
        {
          x: 420,
          y: 190,
          shape: 'booth',
          section: 'AC Hall',
          capacity: 8,
          tableNumber: 'C-08',
        },
      ],
      '10000000-0000-4000-8200-000000000001'
    );

    assert.equal(normalized.length, 2);
    assert.equal(normalized[0].code, 'G-01');
    assert.equal(normalized[0].zoneId, 'garden_pavilion');
    assert.equal(normalized[0].category, 'circular_marble_table');
    assert.equal(normalized[0].seats.length, 2);
    assert.equal(normalized[0].seats[0].seatCode, 'G-01-A');
    assert.ok(Math.abs(normalized[0].x) <= 10 && Math.abs(normalized[0].z) <= 9);

    assert.equal(normalized[1].code, 'C-08');
    assert.equal(normalized[1].category, 'private_booth');
    assert.equal(normalized[1].seats.length, 8);

    const stats = computeVenueSeatingStats({
      restaurantId: '10000000-0000-4000-8200-000000000001',
      restaurantName: 'Test Venue',
      hotelName: 'Test Hotel',
      city: 'Goa',
      digitalTwinStatus: 'owner_customized',
      digitalTwinNote: '',
      lightingPreset: normalizeLightingPreset('Coastal Sunset Glow'),
      roomWidth: 20,
      roomDepth: 18,
      customEnvironmentImages: normalizeEnvironmentImages({ hero: '/src/assets/images/indian_goa_beachside_1796885996346.jpg' }),
      zones: [],
      furniture: normalized,
      updatedAt: '2026-12-17',
    });

    assert.equal(stats.totalFurniture, 2);
    assert.equal(stats.totalSeats, 10);
    assert.equal(stats.availableSeats, 10);
  });
});
