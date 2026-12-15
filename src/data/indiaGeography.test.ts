import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INDIA_STATES_AND_UTS,
  calculateDistanceKm,
  flattenIndiaLocations,
  isValidIndianPinCode,
  normalizeIndianPhoneNumber,
} from './indiaGeography';

test('INDIA_STATES_AND_UTS covers all 28 States and 8 Union Territories (36 divisions)', () => {
  const states = INDIA_STATES_AND_UTS.filter((d) => !d.isUnionTerritory);
  const uts = INDIA_STATES_AND_UTS.filter((d) => d.isUnionTerritory);
  assert.equal(states.length, 28, `Expected 28 states, found ${states.length}`);
  assert.equal(uts.length, 8, `Expected 8 union territories, found ${uts.length}`);
  assert.equal(INDIA_STATES_AND_UTS.length, 36);
});

test('flattenIndiaLocations validates every PIN code and coordinate entry', () => {
  const rows = flattenIndiaLocations();
  assert.ok(rows.length >= 60);
  for (const row of rows) {
    assert.equal(row.country, 'India');
    assert.equal(isValidIndianPinCode(row.pinCode), true, `Invalid PIN: ${row.pinCode}`);
    assert.ok(row.lat > 6 && row.lat < 38, `Latitude out of India bounds: ${row.lat}`);
    assert.ok(row.lng > 68 && row.lng < 98, `Longitude out of India bounds: ${row.lng}`);
  }
});

test('isValidIndianPinCode rejects malformed PIN codes', () => {
  assert.equal(isValidIndianPinCode('600004'), true);
  assert.equal(isValidIndianPinCode('110001'), true);
  assert.equal(isValidIndianPinCode('012345'), false);
  assert.equal(isValidIndianPinCode('60004'), false);
  assert.equal(isValidIndianPinCode('ABC123'), false);
});

test('normalizeIndianPhoneNumber normalizes valid +91 numbers and rejects invalid ones', () => {
  assert.equal(normalizeIndianPhoneNumber('9820411220'), '+91 98204 11220');
  assert.equal(normalizeIndianPhoneNumber('09820411220'), '+91 98204 11220');
  assert.equal(normalizeIndianPhoneNumber('+91 98204-11220'), '+91 98204 11220');
  assert.equal(normalizeIndianPhoneNumber('5123456789'), null);
  assert.equal(normalizeIndianPhoneNumber('12345'), null);
});

test('calculateDistanceKm computes Haversine distance accurately between Chennai and Bengaluru', () => {
  const km = calculateDistanceKm(13.0827, 80.2707, 12.9716, 77.5946);
  assert.ok(km > 280 && km < 310, `Expected ~290km, got ${km}`);
});
