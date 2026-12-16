import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planSuperAdminProvisioning,
  SUPER_ADMIN_REQUIRED_PORTALS,
  validateSuperAdminCredentials,
} from '../superAdminProvisioningRules';

test('validateSuperAdminCredentials rejects weak passwords and malformed emails', () => {
  const bad = validateSuperAdminCredentials('not-an-email', 'short');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 2);

  const ok = validateSuperAdminCredentials('  Admin@Restora.IN ', 'RestoraStrong#2026');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedEmail, 'admin@restora.in');
  assert.deepEqual(ok.errors, []);
});

test('planSuperAdminProvisioning enforces idempotent non-duplication rules', () => {
  const firstRun = planSuperAdminProvisioning({
    targetEmail: 'admin@restora.in',
    existingSuperAdmins: [],
    existingAuthUserId: null,
  });
  assert.equal(firstRun.kind, 'create_new_admin');

  const rerunSameEmail = planSuperAdminProvisioning({
    targetEmail: 'ADMIN@RESTORA.IN',
    existingSuperAdmins: [{ id: 'uid-1', email: 'admin@restora.in', role: 'super_admin' }],
    existingAuthUserId: 'uid-1',
  });
  assert.equal(rerunSameEmail.kind, 'update_existing_admin');

  const duplicateBlocked = planSuperAdminProvisioning({
    targetEmail: 'other@restora.in',
    existingSuperAdmins: [{ id: 'uid-1', email: 'admin@restora.in', role: 'super_admin' }],
    existingAuthUserId: null,
  });
  assert.equal(duplicateBlocked.kind, 'reject_duplicate_admin');

  const promoteExisting = planSuperAdminProvisioning({
    targetEmail: 'existing.user@restora.in',
    existingSuperAdmins: [],
    existingAuthUserId: 'uid-99',
  });
  assert.equal(promoteExisting.kind, 'promote_existing_auth_user');
});

test('SUPER_ADMIN_REQUIRED_PORTALS covers all four RESTORA portals', () => {
  assert.deepEqual([...SUPER_ADMIN_REQUIRED_PORTALS], ['admin', 'owner', 'staff', 'customer']);
});
