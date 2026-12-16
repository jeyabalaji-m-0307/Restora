import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isDuplicateEmailResponse,
  isEmailNotConfirmedError,
  mapAuthErrorMessage,
} from './authErrors';

describe('mapAuthErrorMessage', () => {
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
});

describe('isDuplicateEmailResponse', () => {
  it('detects Supabase obfuscated duplicate-email signups via empty identities array', () => {
    assert.equal(isDuplicateEmailResponse({ identities: [] }), true);
    assert.equal(isDuplicateEmailResponse({ identities: [{ id: 'ident-1' }] }), false);
    assert.equal(isDuplicateEmailResponse(null), false);
  });
});
