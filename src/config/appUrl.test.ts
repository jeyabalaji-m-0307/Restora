import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAuthRedirectUrl,
  getAppBaseUrl,
  isAllowedRedirectUrl,
  isLocalhostUrl,
  RESTORA_PRODUCTION_ORIGIN,
} from './appUrl';

test('getAppBaseUrl never emits localhost in production builds', () => {
  assert.equal(
    getAppBaseUrl({
      envAppUrl: 'http://localhost:3000',
      runtimeOrigin: 'http://localhost:3000',
      isProd: true,
    }),
    RESTORA_PRODUCTION_ORIGIN
  );

  assert.equal(
    getAppBaseUrl({
      envAppUrl: 'https://www.restora.in/',
      runtimeOrigin: 'https://restora-8a4b9.web.app',
      isProd: true,
    }),
    'https://www.restora.in'
  );

  assert.equal(
    getAppBaseUrl({
      envAppUrl: '',
      runtimeOrigin: 'https://restora-8a4b9.web.app',
      isProd: true,
    }),
    'https://restora-8a4b9.web.app'
  );
});

test('getAppBaseUrl preserves exact active Vite port or LAN IP in development', () => {
  assert.equal(
    getAppBaseUrl({
      envAppUrl: '',
      runtimeOrigin: 'http://localhost:5173',
      isProd: false,
    }),
    'http://localhost:5173'
  );

  assert.equal(
    getAppBaseUrl({
      envAppUrl: '',
      runtimeOrigin: 'http://192.168.1.42:3000',
      isProd: false,
    }),
    'http://192.168.1.42:3000'
  );

  assert.equal(
    getAppBaseUrl({
      envAppUrl: 'https://my-tunnel.trycloudflare.com/',
      runtimeOrigin: 'http://localhost:3000',
      isProd: false,
    }),
    'https://my-tunnel.trycloudflare.com'
  );
});

test('buildAuthRedirectUrl and isAllowedRedirectUrl enforce strict redirect allowlisting', () => {
  assert.equal(
    buildAuthRedirectUrl('/auth/callback?flow=signup', {
      envAppUrl: '',
      runtimeOrigin: 'https://restora-8a4b9.web.app',
      isProd: true,
    }),
    'https://restora-8a4b9.web.app/auth/callback?flow=signup'
  );

  assert.equal(isLocalhostUrl('http://localhost:3000/auth/callback'), true);
  assert.equal(isLocalhostUrl('https://restora-8a4b9.web.app/auth/callback'), false);
  assert.equal(
    isAllowedRedirectUrl('https://evil-phishing.example/auth/callback', {
      baseUrl: 'https://restora-8a4b9.web.app',
      isProd: true,
    }),
    false
  );
  assert.equal(
    isAllowedRedirectUrl('http://localhost:3000/auth/callback', {
      baseUrl: 'https://restora-8a4b9.web.app',
      isProd: true,
    }),
    false
  );
});
