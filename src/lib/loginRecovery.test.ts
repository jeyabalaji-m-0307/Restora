import test from 'node:test';
import assert from 'node:assert/strict';
import { readCredentialFieldsFromForm } from './formAutofill';
import { isChunkLoadError } from './lazyWithRetry';

test('readCredentialFieldsFromForm prefers DOM input ref values over stale React state', () => {
  const result = readCredentialFieldsFromForm(null, {
    email: {
      ref: { current: { value: 'studiolove.jeyabalaji.m@gmail.com' } as HTMLInputElement },
      fallback: '',
    },
    password: {
      ref: { current: { value: 'SavedPassword123' } as HTMLInputElement },
      fallback: '',
    },
  });

  assert.equal(result.email, 'studiolove.jeyabalaji.m@gmail.com');
  assert.equal(result.password, 'SavedPassword123');
});

test('readCredentialFieldsFromForm falls back cleanly when DOM ref is empty', () => {
  const result = readCredentialFieldsFromForm(null, {
    email: {
      ref: { current: { value: '' } as HTMLInputElement },
      fallback: 'typed@restora.in',
    },
    password: {
      ref: { current: null },
      fallback: 'TypedSecret!9',
    },
  });

  assert.equal(result.email, 'typed@restora.in');
  assert.equal(result.password, 'TypedSecret!9');
});

test('isChunkLoadError identifies dynamic chunk and MIME HTML rewrite failures', () => {
  assert.equal(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://restora-8a4b9.web.app/assets/AdminDashboardPage-old.js')),
    true
  );
  assert.equal(
    isChunkLoadError(new Error('Refused to execute script because MIME type ("text/html") is not executable, Strict MIME type checking is enforced.')),
    true
  );
  assert.equal(isChunkLoadError(new Error('Invalid login credentials')), false);
});
