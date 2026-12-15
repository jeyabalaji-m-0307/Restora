import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_INDIAN_RESTAURANTS } from '../data/indianDemoData';
import { filterRestaurants, hasVegetarianOptions } from './restaurantFilters';

const approved = DEMO_INDIAN_RESTAURANTS.filter((r) => r.status === 'approved');

test('filterRestaurants filters by cuisine and city location accurately', () => {
  const byCity = filterRestaurants(approved, { location: 'Jaipur' });
  assert.equal(byCity.length, 1);
  assert.equal(byCity[0].city, 'Jaipur');

  const byCuisine = filterRestaurants(approved, { cuisine: 'South Indian' });
  assert.equal(byCuisine.length, 1);
  assert.equal(byCuisine[0].city, 'Chennai');
});

test('filterRestaurants supports rating, price tier, and vegetarian filters', () => {
  const highRated = filterRestaurants(approved, { minRating: 4.9 });
  assert.ok(highRated.length >= 2);
  assert.ok(highRated.every((r) => (r.rating_avg ?? 0) >= 4.9));

  const luxury = filterRestaurants(approved, { priceTier: 4 });
  assert.ok(luxury.length >= 2);
  assert.ok(luxury.every((r) => r.price_tier === 4));

  const vegFriendly = filterRestaurants(approved, { vegetarianOnly: true });
  assert.ok(vegFriendly.length >= 3);
  assert.ok(vegFriendly.every((r) => hasVegetarianOptions(r)));
});

test('filterRestaurants supports openNowOnly and sorting', () => {
  // 20:00 local time falls inside 12:00-23:30 operating hours
  const dinnerTime = new Date(2026, 11, 10, 20, 0, 0);
  const openAtDinner = filterRestaurants(approved, { openNowOnly: true }, dinnerTime);
  assert.equal(openAtDinner.length, approved.length);

  // 04:00 local time falls outside operating hours
  const earlyMorning = new Date(2026, 11, 10, 4, 0, 0);
  const openAtDawn = filterRestaurants(approved, { openNowOnly: true }, earlyMorning);
  assert.equal(openAtDawn.length, 0);

  const lowToHigh = filterRestaurants(approved, { sortBy: 'price_low' });
  for (let i = 1; i < lowToHigh.length; i++) {
    assert.ok(lowToHigh[i].price_tier >= lowToHigh[i - 1].price_tier);
  }
});
