import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessRole,
  getDefaultRouteForRole,
  getLoginRouteForRole,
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
