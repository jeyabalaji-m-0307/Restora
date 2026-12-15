import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIndiaGstBreakdown } from './livePlatformService';
import { isDemoModeEnabled } from '../config/environment';

test('computeIndiaGstBreakdown computes exact CGST + SGST in integer paise', () => {
  const result = computeIndiaGstBreakdown({
    subtotalInr: 1200,
    cgstRate: 2.5,
    sgstRate: 2.5,
    igstRate: 0,
    serviceChargeRate: 5,
  });

  assert.equal(result.subtotalPaise, 120000);
  assert.equal(result.cgstPaise, 3000);
  assert.equal(result.sgstPaise, 3000);
  assert.equal(result.igstPaise, 0);
  assert.equal(result.serviceChargePaise, 6000);
  assert.equal(result.totalPaise, 132000);
  assert.equal(result.totalInr, 1320);
});

test('isDemoModeEnabled defaults to false when VITE_ENABLE_DEMO_MODE is unset', () => {
  assert.equal(isDemoModeEnabled(), false);
});
