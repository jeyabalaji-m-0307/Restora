import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAuthCooldown,
  getRemainingCooldownSeconds,
  recordAuthCooldown,
} from '../authRateLimit';

test('authRateLimit records, decrements, and clears cooldowns accurately', () => {
  const email = 'diner@restora.in';
  const baseMs = 1_700_000_000_000;

  clearAuthCooldown('resend', email);
  assert.equal(getRemainingCooldownSeconds('resend', email, baseMs), 0);

  recordAuthCooldown('resend', ' DINER@RESTORA.IN ', 60, baseMs);
  assert.equal(getRemainingCooldownSeconds('resend', email, baseMs + 10_000), 50);
  assert.equal(getRemainingCooldownSeconds('resend', email, baseMs + 61_000), 0);

  recordAuthCooldown('signup', email, 45, baseMs);
  assert.equal(getRemainingCooldownSeconds('signup', email, baseMs + 5_000), 40);
  clearAuthCooldown('signup', email);
  assert.equal(getRemainingCooldownSeconds('signup', email, baseMs + 5_000), 0);
});
