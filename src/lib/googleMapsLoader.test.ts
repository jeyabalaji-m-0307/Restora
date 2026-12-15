import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildVerifiedDirectionsUrl, hasValidCoordinates } from './googleMapsLoader';

describe('hasValidCoordinates', () => {
  it('accepts finite real India latitude/longitude pairs', () => {
    assert.equal(hasValidCoordinates(13.0827, 80.2707), true);
    assert.equal(hasValidCoordinates(24.5764, 73.6835), true);
  });

  it('rejects null, NaN, out-of-range, and 0,0 sentinel coordinates', () => {
    assert.equal(hasValidCoordinates(null, null), false);
    assert.equal(hasValidCoordinates(undefined, 80.27), false);
    assert.equal(hasValidCoordinates(Number.NaN, 80.27), false);
    assert.equal(hasValidCoordinates(0, 0), false);
    assert.equal(hasValidCoordinates(105, 80), false);
  });
});

describe('buildVerifiedDirectionsUrl', () => {
  it('uses exact destination=LAT,LNG format when verified coordinates exist', () => {
    const url = buildVerifiedDirectionsUrl({
      latitude: 13.0338,
      longitude: 80.2677,
      name: 'Dakshin Mandapam',
      address: 'Mylapore',
      city: 'Chennai',
    });
    assert.equal(url, 'https://www.google.com/maps/dir/?api=1&destination=13.0338%2C80.2677');
  });

  it('includes customer origin coordinates when permission was granted', () => {
    const url = buildVerifiedDirectionsUrl({
      latitude: 12.9716,
      longitude: 77.5946,
      name: 'Bengaluru Hotel',
      origin: { lat: 13.0827, lng: 80.2707 },
    });
    assert.equal(
      url,
      'https://www.google.com/maps/dir/?api=1&destination=12.9716%2C77.5946&origin=13.0827%2C80.2707'
    );
  });

  it('falls back to hotel name + complete address + city when coordinates are unavailable', () => {
    const url = buildVerifiedDirectionsUrl({
      latitude: null,
      longitude: null,
      name: 'Royal Heritage Palace',
      address: '14 Civil Lines',
      city: 'Jaipur',
    });
    assert.equal(
      url,
      'https://www.google.com/maps/dir/?api=1&destination=Royal+Heritage+Palace%2C+14+Civil+Lines%2C+Jaipur'
    );
  });
});
