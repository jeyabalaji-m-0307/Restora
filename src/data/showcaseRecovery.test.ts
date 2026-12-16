import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mergeShowcaseWithLiveListings,
  RECOVERED_SHOWCASE_HOTELS,
  RECOVERED_SHOWCASE_MENU_CATEGORIES,
  RECOVERED_SHOWCASE_MENU_ITEMS,
  RECOVERED_SHOWCASE_RESTAURANTS,
} from './showcaseRecovery';

test('recovering original RESTORA showcase restores all 8 hotels, 8 restaurants, and per-venue menus', () => {
  assert.equal(RECOVERED_SHOWCASE_HOTELS.length, 8);
  assert.equal(RECOVERED_SHOWCASE_RESTAURANTS.length, 8);
  assert.ok(RECOVERED_SHOWCASE_HOTELS.every((h) => h.sourceType === 'showcase'));
  assert.ok(RECOVERED_SHOWCASE_RESTAURANTS.every((r) => r.source_type === 'showcase'));

  for (const rest of RECOVERED_SHOWCASE_RESTAURANTS) {
    const cats = RECOVERED_SHOWCASE_MENU_CATEGORIES.filter((c) => c.restaurant_id === rest.id);
    const items = RECOVERED_SHOWCASE_MENU_ITEMS.filter((m) => m.restaurant_id === rest.id);
    assert.ok(cats.length >= 4, `Expected categories for ${rest.name}`);
    assert.ok(items.length >= 8, `Expected menu items for ${rest.name}`);
  }
});

test('mergeShowcaseWithLiveListings keeps Admin listings first and prevents duplicate hotels or restaurants', () => {
  const liveAdmin = [
    {
      id: 'uuid-live-01',
      slug: 'taj-coromandel-chennai',
      name: 'Taj Coromandel',
      city: 'Chennai',
    },
    {
      id: 'uuid-dup-surya',
      slug: 'surya-mahal-udaipur',
      name: 'Surya Mahal Lake Courtyard',
      city: 'Udaipur',
    },
  ];

  const showcaseSubset = RECOVERED_SHOWCASE_RESTAURANTS.slice(0, 3).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    city: r.city,
  }));

  const merged = mergeShowcaseWithLiveListings(liveAdmin, showcaseSubset);
  // liveAdmin had 2 items; showcaseSubset had Surya Mahal (duplicate) + Amber Terrace + Vagator Palms -> 4 unique
  assert.equal(merged.length, 4);
  assert.equal(merged[0].id, 'uuid-live-01');
  assert.equal(merged.filter((m) => m.name === 'Surya Mahal Lake Courtyard').length, 1);
});
