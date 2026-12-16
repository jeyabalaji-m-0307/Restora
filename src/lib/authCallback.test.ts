import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyCallbackError,
  parseAuthCallbackParams,
  runDeduplicatedAuthCallback,
} from './authCallback';

test('parseAuthCallbackParams extracts PKCE code, token_hash, flow, and sanitized next path', () => {
  const pkce = parseAuthCallbackParams('?code=pkce-abc-123&flow=signup&next=%2Fcheckout', '');
  assert.equal(pkce.code, 'pkce-abc-123');
  assert.equal(pkce.flow, 'signup');
  assert.equal(pkce.nextPath, '/checkout');
  assert.equal(pkce.errorCode, null);

  const tokenHash = parseAuthCallbackParams('?token_hash=th_9988&type=email_change&next=https://evil.site', '');
  assert.equal(tokenHash.tokenHash, 'th_9988');
  assert.equal(tokenHash.otpType, 'email_change');
  assert.equal(tokenHash.flow, 'email_change');
  assert.equal(tokenHash.nextPath, null);

  const hashErr = parseAuthCallbackParams('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
  assert.equal(hashErr.errorCode, 'otp_expired');
  assert.match(hashErr.errorDescription ?? '', /expired/i);
});

test('classifyCallbackError categorizes expired, already_used, missing, and network errors accurately', () => {
  assert.equal(classifyCallbackError('otp_expired', 'Link expired').reason, 'expired');
  assert.equal(classifyCallbackError('invalid_request', 'both auth code and code verifier should be non-empty').reason, 'already_used');
  assert.equal(classifyCallbackError(null, 'Missing authorization code').reason, 'missing');
  assert.equal(classifyCallbackError(null, 'Failed to fetch').reason, 'network');
});

test('runDeduplicatedAuthCallback executes once per PKCE code under concurrent/StrictMode calls', async () => {
  let execCount = 0;
  const run = () =>
    runDeduplicatedAuthCallback('pkce:strict-mode-test', async () => {
      execCount += 1;
      await new Promise((r) => setTimeout(r, 10));
      return { ok: true };
    });

  const [r1, r2] = await Promise.all([run(), run()]);
  assert.equal(execCount, 1);
  assert.deepEqual(r1, { ok: true });
  assert.deepEqual(r2, { ok: true });
});
