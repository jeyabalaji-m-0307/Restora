import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRouteSeoMetadata } from './seoMeta.ts';

test('resolveRouteSeoMetadata returns indexable metadata and canonical paths for public discovery routes', () => {
  const home = resolveRouteSeoMetadata('/');
  assert.equal(home.title, 'RESTORA — Where Dining Meets Digital.');
  assert.equal(home.canonicalPath, '/');
  assert.equal(home.robots, 'index, follow');

  const homeAlias = resolveRouteSeoMetadata('/home/');
  assert.equal(homeAlias.canonicalPath, '/');
  assert.equal(homeAlias.robots, 'index, follow');

  const detail = resolveRouteSeoMetadata('/restaurants/10000000-0000-4000-8200-000000000001/');
  assert.equal(detail.title, 'Restaurant & Digital Menu | RESTORA');
  assert.equal(detail.canonicalPath, '/restaurants/10000000-0000-4000-8200-000000000001');
  assert.equal(detail.robots, 'index, follow');

  const listing = resolveRouteSeoMetadata('/restaurants');
  assert.equal(listing.title, 'Discover Restaurants Across India | RESTORA');
  assert.equal(listing.robots, 'index, follow');

  const direction = resolveRouteSeoMetadata('/direction');
  assert.equal(direction.robots, 'index, follow');
  assert.match(direction.description, /Google Maps/);
});

test('resolveRouteSeoMetadata sets noindex on protected operator, profile, auth, and setup routes', () => {
  for (const path of [
    '/admin',
    '/admin/dashboard',
    '/owner/orders',
    '/staff/kitchen',
    '/profile',
    '/checkout',
    '/login',
    '/register',
    '/auth/callback',
    '/setup',
  ]) {
    const meta = resolveRouteSeoMetadata(path);
    assert.equal(meta.robots, 'noindex, nofollow', `Expected noindex on ${path}`);
  }
});
