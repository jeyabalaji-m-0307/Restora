import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessPortal,
  canAccessRole,
  getDefaultRouteForRole,
  getLoginRouteForRole,
  resolveSafeAuthRedirect,
  sanitizeRedirectPath,
} from './roleGuards';

test('getDefaultRouteForRole routes each role to its canonical dashboard', () => {
  assert.equal(getDefaultRouteForRole('super_admin'), '/admin/dashboard');
  assert.equal(getDefaultRouteForRole('restaurant_owner'), '/owner/dashboard');
  assert.equal(getDefaultRouteForRole('restaurant_staff'), '/staff/dashboard');
  assert.equal(getDefaultRouteForRole('customer'), '/my-bookings');
  assert.equal(getDefaultRouteForRole(null), '/my-bookings');
});

test('getLoginRouteForRole returns dedicated per-role login pages', () => {
  assert.equal(getLoginRouteForRole('super_admin'), '/admin');
  assert.equal(getLoginRouteForRole('restaurant_owner'), '/owner');
  assert.equal(getLoginRouteForRole('restaurant_staff'), '/staff');
  assert.equal(getLoginRouteForRole('customer'), '/login');
  assert.equal(getLoginRouteForRole(null), '/login');
});

test('canAccessRole enforces strict role allowlists', () => {
  assert.equal(canAccessRole('customer', ['restaurant_owner', 'super_admin']), false);
  assert.equal(canAccessRole('restaurant_staff', ['super_admin']), false);
  assert.equal(canAccessRole('restaurant_owner', ['restaurant_owner', 'super_admin']), true);
  assert.equal(canAccessRole('super_admin', ['super_admin']), true);
  assert.equal(canAccessRole(null, ['customer']), false);
});

test('canAccessPortal enforces exact enterprise portal isolation hierarchy', () => {
  // Super Admin has access to all four portals
  assert.equal(canAccessPortal('super_admin', 'admin'), true);
  assert.equal(canAccessPortal('super_admin', 'owner'), true);
  assert.equal(canAccessPortal('super_admin', 'staff'), true);
  assert.equal(canAccessPortal('super_admin', 'customer'), true);

  // Restaurant Owner has Owner + Staff + Customer (NO Admin)
  assert.equal(canAccessPortal('restaurant_owner', 'admin'), false);
  assert.equal(canAccessPortal('restaurant_owner', 'owner'), true);
  assert.equal(canAccessPortal('restaurant_owner', 'staff'), true);
  assert.equal(canAccessPortal('restaurant_owner', 'customer'), true);

  // Restaurant Staff has ONLY Staff portal access
  assert.equal(canAccessPortal('restaurant_staff', 'admin'), false);
  assert.equal(canAccessPortal('restaurant_staff', 'owner'), false);
  assert.equal(canAccessPortal('restaurant_staff', 'staff'), true);
  assert.equal(canAccessPortal('restaurant_staff', 'customer'), false);

  // Customer has ONLY Customer portal access
  assert.equal(canAccessPortal('customer', 'admin'), false);
  assert.equal(canAccessPortal('customer', 'owner'), false);
  assert.equal(canAccessPortal('customer', 'staff'), false);
  assert.equal(canAccessPortal('customer', 'customer'), true);

  assert.equal(canAccessPortal(null, 'customer'), false);
});

test('sanitizeRedirectPath blocks open redirects and allows relative app paths', () => {
  assert.equal(sanitizeRedirectPath('/owner/reservations'), '/owner/reservations');
  assert.equal(
    sanitizeRedirectPath('/restaurants?cuisine=Rajasthani'),
    '/restaurants?cuisine=Rajasthani'
  );
  assert.equal(sanitizeRedirectPath('https://evil.example.com/phish'), null);
  assert.equal(sanitizeRedirectPath('//evil.example.com'), null);
  assert.equal(sanitizeRedirectPath('javascript:alert(1)'), null);
  assert.equal(sanitizeRedirectPath(null), null);
});

test('resolveSafeAuthRedirect breaks portal login self-loops and trailing slash traps', () => {
  // Trailing slash or /login paths inside a portal must resolve to dashboard, never back to login
  assert.equal(
    resolveSafeAuthRedirect('/admin/', { portal: 'admin', fallback: '/admin/dashboard' }),
    '/admin/dashboard'
  );
  assert.equal(
    resolveSafeAuthRedirect('/admin/login', { portal: 'admin', fallback: '/admin/dashboard' }),
    '/admin/dashboard'
  );
  assert.equal(
    resolveSafeAuthRedirect('/owner/', { portal: 'owner', fallback: '/owner/dashboard' }),
    '/owner/dashboard'
  );
  assert.equal(
    resolveSafeAuthRedirect('/staff/login?foo=1', { portal: 'staff', fallback: '/staff/dashboard' }),
    '/staff/dashboard'
  );
  // Genuine sub-routes are preserved
  assert.equal(
    resolveSafeAuthRedirect('/admin/dashboard?tab=hotels', { portal: 'admin', fallback: '/admin/dashboard' }),
    '/admin/dashboard?tab=hotels'
  );
  // Cross-portal or external redirects fall back cleanly
  assert.equal(
    resolveSafeAuthRedirect('/owner/dashboard', { portal: 'admin', fallback: '/admin/dashboard' }),
    '/admin/dashboard'
  );
  assert.equal(
    resolveSafeAuthRedirect('//evil.example.com', { portal: 'customer', fallback: '/' }),
    '/'
  );
  assert.equal(
    resolveSafeAuthRedirect('/login?next=/profile', { portal: 'customer', fallback: '/' }),
    '/'
  );
  assert.equal(
    resolveSafeAuthRedirect('/my-bookings', { portal: 'customer', fallback: '/' }),
    '/my-bookings'
  );
});
