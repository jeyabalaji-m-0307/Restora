import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RESTORA_CONNECT_SETTINGS } from './restoraConnectConfig';
import { detectPortalFromLocation, RESTORA_PORTALS } from './portals';

test('RESTORA Connect defaults stay in transparent demo mode with all 6 platforms', () => {
  assert.equal(
    DEFAULT_RESTORA_CONNECT_SETTINGS.bannerLabel,
    'Demo Mode | Official Social Accounts Coming Soon'
  );
  const ids = DEFAULT_RESTORA_CONNECT_SETTINGS.platforms.map((p) => p.id);
  assert.deepEqual(ids, ['instagram', 'facebook', 'youtube', 'linkedin', 'x', 'whatsapp']);
  for (const p of DEFAULT_RESTORA_CONNECT_SETTINGS.platforms) {
    assert.equal(p.configuredProfileUrl, '');
  }
});

test('detectPortalFromLocation resolves both production subdomains and local route prefixes', () => {
  assert.equal(detectPortalFromLocation('www.restora.in', '/'), 'customer');
  assert.equal(detectPortalFromLocation('owner.restora.in', '/'), 'owner');
  assert.equal(detectPortalFromLocation('admin.restora.in', '/'), 'admin');
  assert.equal(detectPortalFromLocation('staff.restora.in', '/'), 'staff');

  assert.equal(detectPortalFromLocation('localhost', '/'), 'customer');
  assert.equal(detectPortalFromLocation('localhost', '/owner/dashboard'), 'owner');
  assert.equal(detectPortalFromLocation('localhost', '/admin/qr-manager'), 'admin');
  assert.equal(detectPortalFromLocation('localhost', '/staff/kitchen'), 'staff');

  assert.equal(RESTORA_PORTALS.customer.productionOrigin, 'https://www.restora.in');
  assert.equal(RESTORA_PORTALS.owner.productionOrigin, 'https://owner.restora.in');
  assert.equal(RESTORA_PORTALS.admin.productionOrigin, 'https://admin.restora.in');
  assert.equal(RESTORA_PORTALS.staff.productionOrigin, 'https://staff.restora.in');
});
