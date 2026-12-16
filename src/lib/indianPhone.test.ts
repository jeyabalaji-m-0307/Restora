import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeToE164Phone, splitPhoneCountryCode } from './indianPhone';

describe('normalizeToE164Phone (India +91 E.164)', () => {
  it('normalizes 10-digit and spaced +91 numbers into +91XXXXXXXXXX without double prefixing', () => {
    assert.equal(normalizeToE164Phone('9876543210', '+91').e164, '+919876543210');
    assert.equal(normalizeToE164Phone('+91 98765 43210', '+91').e164, '+919876543210');
    assert.equal(normalizeToE164Phone('919876543210', '+91').e164, '+919876543210');
    assert.equal(normalizeToE164Phone('09876543210', '+91').e164, '+919876543210');
  });

  it('rejects too-short, too-long, alphabetic, and invalid starting Indian digits', () => {
    assert.equal(normalizeToE164Phone('987654321', '+91').valid, false);
    assert.equal(normalizeToE164Phone('98765432101', '+91').valid, false);
    assert.equal(normalizeToE164Phone('98765abc10', '+91').valid, false);
    assert.equal(normalizeToE164Phone('1234567890', '+91').valid, false);
  });

  it('splits stored +91 numbers cleanly for UI controls', () => {
    assert.deepEqual(splitPhoneCountryCode('+919876543210'), {
      countryCode: '+91',
      nationalNumber: '9876543210',
    });
  });
});
