import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  INDIAN_DISCOVERY_LOCATIONS,
  searchIndianLocations,
} from './indianLocationsData';

const REQUIRED_CITIES = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Tirunelveli',
  'Thoothukudi',
  'Bengaluru',
  'Kochi',
  'Hyderabad',
  'Mumbai',
  'Goa',
  'New Delhi',
  'Jaipur',
  'Kolkata',
];

test('INDIAN_DISCOVERY_LOCATIONS covers all 14 required Indian cities with demo flag', () => {
  const cities = new Set(INDIAN_DISCOVERY_LOCATIONS.map((c) => c.city));
  for (const required of REQUIRED_CITIES) {
    assert.equal(cities.has(required), true, `Missing required city: ${required}`);
  }
  for (const entry of INDIAN_DISCOVERY_LOCATIONS) {
    assert.equal(entry.isDemoCoordinates, true);
    assert.ok(entry.pinCodes.length > 0);
    assert.ok(entry.localities.length > 0);
  }
});

test('searchIndianLocations matches by state, city, locality, and PIN code', () => {
  assert.ok(searchIndianLocations('Tamil Nadu').length >= 6);
  assert.equal(searchIndianLocations('641018')[0]?.city, 'Coimbatore');
  assert.equal(searchIndianLocations('Palayamkottai')[0]?.city, 'Tirunelveli');
  assert.equal(searchIndianLocations('Park Street')[0]?.city, 'Kolkata');
});

test('buildGoogleMapsDirectionsUrl formats official Google Maps Directions link', () => {
  const withoutOrigin = buildGoogleMapsDirectionsUrl({
    destination: 'Dakshin Mandapam Thali Hall, Chennai',
  });
  assert.ok(withoutOrigin.startsWith('https://www.google.com/maps/dir/?api=1'));
  assert.ok(withoutOrigin.includes('destination=Dakshin+Mandapam+Thali+Hall%2C+Chennai'));

  const withOrigin = buildGoogleMapsDirectionsUrl({
    destination: 'Amber Terrace, Jaipur',
    origin: '26.9124,75.7873',
  });
  assert.ok(withOrigin.includes('origin=26.9124%2C75.7873'));
});
