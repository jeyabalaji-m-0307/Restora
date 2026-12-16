import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAuthError,
  extractRetryAfterSeconds,
  isDuplicateEmailResponse,
  isEmailNotConfirmedError,
  mapAuthErrorMessage,
} from './authErrors';

describe('mapAuthErrorMessage & classifyAuthError', () => {
  it('maps core Supabase auth failures into clear guest messages without raw internals', () => {
    assert.equal(
      mapAuthErrorMessage('Invalid login credentials'),
      'Your email or password is incorrect. Please try again.'
    );
    assert.ok(mapAuthErrorMessage('Email not confirmed').includes('not verified yet'));
    assert.ok(mapAuthErrorMessage('User already registered').includes('already exists'));
    assert.ok(mapAuthErrorMessage('Password should be at least 6 characters').includes('at least 8 characters'));
    assert.equal(
      mapAuthErrorMessage('Failed to fetch'),
      'Unable to connect securely. Please check your internet connection.'
    );
    assert.equal(
      mapAuthErrorMessage('Auth session missing!'),
      'Your session has expired. Please sign in again.'
    );
    assert.equal(
      mapAuthErrorMessage('Account is suspended'),
      'Your account is currently inactive. Contact your administrator.'
    );
    assert.equal(isEmailNotConfirmedError('Email not confirmed'), true);
  });

  it('classifies every rate-limit, OTP, invalid email, and server error code individually', () => {
    const emailQuota = classifyAuthError({
      code: 'over_email_send_rate_limit',
      status: 429,
      message: 'email rate limit exceeded',
    });
    assert.equal(emailQuota.category, 'over_email_send_rate_limit');
    assert.equal(emailQuota.isRateLimit, true);
    assert.equal(emailQuota.isEmailRateLimit, true);
    assert.ok(emailQuota.retryAfterSeconds >= 60);
    assert.match(emailQuota.message, /Resend/i);

    const cooldownHit = classifyAuthError({
      code: 'over_email_send_rate_limit',
      status: 429,
      message: 'For security purposes, you can only request this after 33 seconds.',
    });
    assert.equal(cooldownHit.retryAfterSeconds, 33);
    assert.match(cooldownHit.message, /33 seconds/);

    const reqLimit = classifyAuthError({ code: 'over_request_rate_limit', status: 429, message: 'Too many requests' });
    assert.equal(reqLimit.category, 'over_request_rate_limit');
    assert.equal(reqLimit.isRateLimit, true);
    assert.equal(reqLimit.isEmailRateLimit, false);

    assert.equal(
      classifyAuthError({ code: 'email_address_invalid', message: 'Email address invalid' }).category,
      'email_address_invalid'
    );
    assert.equal(
      classifyAuthError({ code: 'user_already_exists', message: 'already exists' }).category,
      'user_already_exists'
    );
    assert.equal(
      classifyAuthError({ code: 'invalid_credentials', message: 'bad pass' }).category,
      'invalid_credentials'
    );
    assert.equal(
      classifyAuthError({ code: 'email_not_confirmed', message: 'confirm' }).category,
      'email_not_confirmed'
    );
    assert.equal(
      classifyAuthError({ code: 'otp_expired', message: 'expired' }).category,
      'otp_expired'
    );
    assert.equal(
      classifyAuthError({ code: 'otp_disabled', message: 'Signups not allowed for otp' }).category,
      'otp_disabled'
    );
    assert.equal(
      classifyAuthError({ status: 500, message: 'unexpected internal panic' }).category,
      'server_error'
    );
    assert.equal(extractRetryAfterSeconds('after 45 seconds'), 45);
  });
});

describe('isDuplicateEmailResponse', () => {
  it('detects Supabase obfuscated duplicate-email signups via empty identities array', () => {
    assert.equal(isDuplicateEmailResponse({ identities: [] }), true);
    assert.equal(isDuplicateEmailResponse({ identities: [{ id: 'ident-1' }] }), false);
    assert.equal(isDuplicateEmailResponse(null), false);
  });
});
