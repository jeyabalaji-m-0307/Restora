import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNavPath, resolveActiveNavId, type NavMatchItem } from './navigationMatcher';

const CUSTOMER_NAV_ITEMS: NavMatchItem[] = [
  { id: 'home', to: '/', exact: true, exactPaths: ['/', '/home', '/customer/home'] },
  { id: 'explore', to: '/explore' },
  { id: 'restaurants', to: '/restaurants', matchPaths: ['/restaurants', '/restaurant'] },
  { id: 'direction', to: '/direction', matchPaths: ['/direction', '/directions'] },
  { id: 'reservations', to: '/reservations', matchPaths: ['/reservations', '/customer/reservations'] },
  { id: 'my-bookings', to: '/my-bookings', matchPaths: ['/my-bookings'] },
  { id: 'offers', to: '/offers' },
  { id: 'favorites', to: '/favorites', matchPaths: ['/favorites', '/customer/favorites'] },
  { id: 'about', to: '/about' },
];

const OWNER_PORTAL_ITEMS: NavMatchItem[] = [
  { id: 'owner-dashboard', to: '/owner/dashboard', exact: true, exactPaths: ['/owner'] },
  { id: 'owner-reservations', to: '/owner/reservations' },
  { id: 'owner-orders', to: '/owner/orders' },
  { id: 'owner-menu', to: '/owner/menu' },
  { id: 'owner-settings', to: '/owner/settings' },
];

const STAFF_PORTAL_ITEMS: NavMatchItem[] = [
  { id: 'staff-dashboard', to: '/staff/dashboard', exact: true, exactPaths: ['/staff'] },
  { id: 'staff-tables', to: '/staff/tables' },
  { id: 'staff-orders', to: '/staff/orders' },
  { id: 'staff-kitchen', to: '/staff/kitchen' },
];

const ADMIN_PORTAL_ITEMS: NavMatchItem[] = [
  { id: 'admin-dashboard', to: '/admin/dashboard', exact: true, exactPaths: ['/admin'] },
  { id: 'admin-restaurants', to: '/admin/restaurants' },
  { id: 'admin-analytics', to: '/admin/analytics' },
];

describe('normalizeNavPath', () => {
  it('strips query parameters, hash fragments, and trailing slashes', () => {
    assert.equal(normalizeNavPath('/restaurants/?cuisine=indian#top'), '/restaurants');
    assert.equal(normalizeNavPath('/'), '/');
    assert.equal(normalizeNavPath('///'), '/');
    assert.equal(normalizeNavPath('explore/'), '/explore');
  });
});

describe('resolveActiveNavId - Customer Navigation', () => {
  it('matches primary top-level routes including Direction accurately', () => {
    assert.equal(resolveActiveNavId('/', CUSTOMER_NAV_ITEMS), 'home');
    assert.equal(resolveActiveNavId('/explore', CUSTOMER_NAV_ITEMS), 'explore');
    assert.equal(resolveActiveNavId('/restaurants', CUSTOMER_NAV_ITEMS), 'restaurants');
    assert.equal(resolveActiveNavId('/direction', CUSTOMER_NAV_ITEMS), 'direction');
    assert.equal(resolveActiveNavId('/directions', CUSTOMER_NAV_ITEMS), 'direction');
    assert.equal(resolveActiveNavId('/reservations', CUSTOMER_NAV_ITEMS), 'reservations');
    assert.equal(resolveActiveNavId('/my-bookings', CUSTOMER_NAV_ITEMS), 'my-bookings');
    assert.equal(resolveActiveNavId('/offers', CUSTOMER_NAV_ITEMS), 'offers');
    assert.equal(resolveActiveNavId('/favorites', CUSTOMER_NAV_ITEMS), 'favorites');
    assert.equal(resolveActiveNavId('/about', CUSTOMER_NAV_ITEMS), 'about');
  });

  it('matches nested restaurant detail routes (both plural and singular)', () => {
    assert.equal(
      resolveActiveNavId('/restaurant/demo-rest-surya-mahal', CUSTOMER_NAV_ITEMS),
      'restaurants'
    );
    assert.equal(
      resolveActiveNavId('/restaurants/demo-rest-surya-mahal/reviews', CUSTOMER_NAV_ITEMS),
      'restaurants'
    );
  });

  it('matches customer route aliases and keeps separate Profile routes out of the sliding lens group', () => {
    assert.equal(resolveActiveNavId('/home', CUSTOMER_NAV_ITEMS), 'home');
    assert.equal(resolveActiveNavId('/customer/home', CUSTOMER_NAV_ITEMS), 'home');
    assert.equal(resolveActiveNavId('/customer/reservations', CUSTOMER_NAV_ITEMS), 'reservations');
    assert.equal(resolveActiveNavId('/customer/favorites', CUSTOMER_NAV_ITEMS), 'favorites');
    assert.equal(resolveActiveNavId('/profile', CUSTOMER_NAV_ITEMS), null);
    assert.equal(resolveActiveNavId('/customer/profile', CUSTOMER_NAV_ITEMS), null);
  });

  it('does not falsely match unrelated paths or partial segment prefixes', () => {
    assert.equal(resolveActiveNavId('/login', CUSTOMER_NAV_ITEMS), null);
    assert.equal(resolveActiveNavId('/register', CUSTOMER_NAV_ITEMS), null);
    assert.equal(resolveActiveNavId('/offers-special', CUSTOMER_NAV_ITEMS), null);
  });

  it('stays synchronized through simulated browser back/forward history sequence including Profile', () => {
    const historySequence = [
      '/',
      '/explore',
      '/restaurant/demo-rest-surya-mahal',
      '/reservations',
      '/my-bookings',
      '/about',
      '/profile',
      '/about', // back
      '/my-bookings', // back
      '/reservations', // back
      '/restaurant/demo-rest-surya-mahal', // back
      '/explore', // back
      '/', // back
      '/explore', // forward
    ];
    const resolved = historySequence.map((p) => resolveActiveNavId(p, CUSTOMER_NAV_ITEMS));
    assert.deepEqual(resolved, [
      'home',
      'explore',
      'restaurants',
      'reservations',
      'my-bookings',
      'about',
      null,
      'about',
      'my-bookings',
      'reservations',
      'restaurants',
      'explore',
      'home',
      'explore',
    ]);
  });
});

describe('resolveActiveNavId - Portal Navigations (Owner, Staff, Admin)', () => {
  it('resolves exact dashboard routes and nested portal sub-routes', () => {
    assert.equal(resolveActiveNavId('/owner', OWNER_PORTAL_ITEMS), 'owner-dashboard');
    assert.equal(resolveActiveNavId('/owner/dashboard', OWNER_PORTAL_ITEMS), 'owner-dashboard');
    assert.equal(resolveActiveNavId('/owner/orders/ord-9921', OWNER_PORTAL_ITEMS), 'owner-orders');
    assert.equal(resolveActiveNavId('/staff', STAFF_PORTAL_ITEMS), 'staff-dashboard');
    assert.equal(resolveActiveNavId('/staff/kitchen', STAFF_PORTAL_ITEMS), 'staff-kitchen');
    assert.equal(resolveActiveNavId('/admin', ADMIN_PORTAL_ITEMS), 'admin-dashboard');
    assert.equal(resolveActiveNavId('/admin/restaurants/edit/1', ADMIN_PORTAL_ITEMS), 'admin-restaurants');
  });
});
