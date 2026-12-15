import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_FLOOR_TABLES, DEMO_INDIAN_RESTAURANTS } from '../../data/indianDemoData';
import { buildQrMenuUrl } from '../../config/portals';
import {
  buildSeedQrRegistry,
  formatRestoraTableIdentifier,
  generateNonGuessableDemoToken,
  resolveTableQrSession,
} from './qrRegistryService';

test('buildSeedQrRegistry creates unique non-guessable tokens for every restaurant and table', () => {
  const registry = buildSeedQrRegistry(DEMO_INDIAN_RESTAURANTS, DEMO_FLOOR_TABLES);
  assert.equal(registry.length, DEMO_INDIAN_RESTAURANTS.length * DEMO_FLOOR_TABLES.length);

  const uniqueTokens = new Set(registry.map((r) => r.token));
  assert.equal(uniqueTokens.size, registry.length);
  for (const rec of registry) {
    assert.match(rec.token, /^rst_qr_[a-f0-9]{16}$/);
  }
});

test('generateNonGuessableDemoToken generates unique tokens per call', () => {
  const a = generateNonGuessableDemoToken('rst');
  const b = generateNonGuessableDemoToken('rst');
  assert.notEqual(a, b);
  assert.match(a, /^rst_qr_[a-f0-9]{16}$/);
});

test('resolveTableQrSession resolves canonical restaurantId + tableId + token and links active booking', () => {
  const registry = buildSeedQrRegistry(DEMO_INDIAN_RESTAURANTS, DEMO_FLOOR_TABLES);
  const target = registry.find(
    (r) => r.restaurantId === 'demo-rest-dakshin-mandapam' && r.tableNumber === 'T-02'
  )!;

  const result = resolveTableQrSession({
    registry,
    restaurants: DEMO_INDIAN_RESTAURANTS,
    tables: DEMO_FLOOR_TABLES,
    reservations: [
      {
        id: 'res-dak-1',
        bookingCode: 'RST-991122',
        restaurantId: 'demo-rest-dakshin-mandapam',
        restaurantName: 'Dakshin Mandapam Thali Hall',
        city: 'Chennai',
        guestName: 'Karthik Subramanian',
        guestPhone: '+91 98400 11223',
        guestEmail: 'karthik@chennai.demo',
        date: '2026-12-15',
        time: '19:30',
        partySize: 4,
        tableNumber: 'T-02',
        section: 'AC Hall',
        status: 'confirmed',
      },
    ],
    restaurantId: target.restaurantId,
    tableId: target.tableId,
    token: target.token,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.restaurant.id, 'demo-rest-dakshin-mandapam');
    assert.equal(result.table.tableNumber, 'T-02');
    assert.equal(result.activeReservation?.bookingCode, 'RST-991122');
  }
});

test('resolveTableQrSession rejects invalid, expired, deactivated, and unavailable QR states', () => {
  const registry = buildSeedQrRegistry(DEMO_INDIAN_RESTAURANTS, DEMO_FLOOR_TABLES);
  const first = registry[0];

  const missingToken = resolveTableQrSession({
    registry,
    restaurantId: first.restaurantId,
    tableId: first.tableId,
    token: '',
  });
  assert.equal(missingToken.ok, false);
  if (!missingToken.ok) assert.equal(missingToken.reason, 'invalid_token');

  const wrongToken = resolveTableQrSession({
    registry,
    restaurantId: first.restaurantId,
    tableId: first.tableId,
    token: 'totally-fake-token',
  });
  assert.equal(wrongToken.ok, false);
  if (!wrongToken.ok) assert.equal(wrongToken.reason, 'invalid_token');

  const invalidTable = resolveTableQrSession({
    registry,
    restaurantId: first.restaurantId,
    tableId: 'non-existent-table',
    token: first.token,
  });
  assert.equal(invalidTable.ok, false);
  if (!invalidTable.ok) assert.equal(invalidTable.reason, 'invalid_table');

  const deactivatedRegistry = registry.map((r, i) =>
    i === 0 ? { ...r, status: 'deactivated' as const } : r
  );
  const deactivated = resolveTableQrSession({
    registry: deactivatedRegistry,
    restaurantId: first.restaurantId,
    tableId: first.tableId,
    token: first.token,
  });
  assert.equal(deactivated.ok, false);
  if (!deactivated.ok) assert.equal(deactivated.reason, 'deactivated_qr');

  const expiredRegistry = registry.map((r, i) =>
    i === 0 ? { ...r, status: 'expired' as const } : r
  );
  const expired = resolveTableQrSession({
    registry: expiredRegistry,
    restaurantId: first.restaurantId,
    tableId: first.tableId,
    token: first.token,
  });
  assert.equal(expired.ok, false);
  if (!expired.ok) assert.equal(expired.reason, 'expired_session');

  const unavailableTables = DEMO_FLOOR_TABLES.map((t) =>
    t.id === first.tableId ? { ...t, status: 'unavailable' as const } : t
  );
  const unavailableTableRes = resolveTableQrSession({
    registry,
    tables: unavailableTables,
    restaurantId: first.restaurantId,
    tableId: first.tableId,
    token: first.token,
  });
  assert.equal(unavailableTableRes.ok, false);
  if (!unavailableTableRes.ok) assert.equal(unavailableTableRes.reason, 'deactivated_table');
});

test('buildQrMenuUrl and formatRestoraTableIdentifier format canonical strings', () => {
  const url = buildQrMenuUrl({
    origin: 'https://www.restora.in',
    restaurantId: 'demo-rest-surya-mahal',
    tableId: 'tbl-1',
    token: 'rst_qr_1234',
  });
  assert.equal(
    url,
    'https://www.restora.in/menu/demo-rest-surya-mahal/tbl-1?token=rst_qr_1234'
  );
  assert.equal(
    formatRestoraTableIdentifier('Dakshin Mandapam', 'T-01'),
    'RESTORA / Dakshin Mandapam / Table T01'
  );
});
