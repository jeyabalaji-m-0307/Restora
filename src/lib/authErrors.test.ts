import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isDuplicateEmailResponse,
  isEmailNotConfirmedError,
  mapAuthErrorMessage,
} from './authErrors';

describe('mapAuthErrorMessage', () => {
  it('maps core Supabase auth failures into clear guest messages without raw internals', () => {
    assert.ok(mapAuthErrorMessage('Invalid login credentials').includes('Incorrect email address or password'));
    assert.ok(mapAuthErrorMessage('Email not confirmed').includes('not verified yet'));
    assert.ok(mapAuthErrorMessage('User already registered').includes('already exists'));
    assert.ok(mapAuthErrorMessage('Password should be at least 6 characters').includes('at least 8 characters'));
    assert.ok(mapAuthErrorMessage('Failed to fetch').includes('connect'));
    assert.ok(mapAuthErrorMessage('Auth session missing!').includes('expired'));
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
