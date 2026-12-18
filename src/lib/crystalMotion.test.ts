import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePointerSurfaceMetrics,
  computeScrollDepthProgress,
  supportsFinePointerMotion,
} from './crystalMotion.ts';

test('computePointerSurfaceMetrics calculates center, bounds clamping, and 3D tilt accurately', () => {
  const rect = { left: 100, top: 200, width: 200, height: 100 };

  const center = computePointerSurfaceMetrics(200, 250, rect, 7, 2.5);
  assert.equal(center.mxPct, '50.0%');
  assert.equal(center.myPct, '50.0%');
  assert.equal(center.rotateXDeg, 0);
  assert.equal(center.rotateYDeg, 0);
  assert.equal(center.magneticX, 0);
  assert.equal(center.magneticY, 0);

  const topLeft = computePointerSurfaceMetrics(50, 100, rect, 6, 2.5);
  assert.equal(topLeft.mxPct, '0.0%');
  assert.equal(topLeft.myPct, '0.0%');
  assert.equal(topLeft.rotateXDeg, 6);
  assert.equal(topLeft.rotateYDeg, -6);
  assert.equal(topLeft.magneticX, -2.5);
  assert.equal(topLeft.magneticY, -2.5);
  assert.match(topLeft.tiltTransform, /perspective\(1000px\) rotateX\(6\.00deg\) rotateY\(-6\.00deg\)/);

  const bottomRight = computePointerSurfaceMetrics(999, 999, rect, 6, 2.5);
  assert.equal(bottomRight.mxPct, '100.0%');
  assert.equal(bottomRight.myPct, '100.0%');
  assert.equal(bottomRight.rotateXDeg, -6);
  assert.equal(bottomRight.rotateYDeg, 6);
  assert.equal(bottomRight.magneticX, 2.5);
  assert.equal(bottomRight.magneticY, 2.5);
});

test('computePointerSurfaceMetrics returns safe neutral fallback on zero or invalid rect', () => {
  const zeroRect = computePointerSurfaceMetrics(120, 40, { left: 0, top: 0, width: 0, height: 100 }, 7);
  assert.equal(zeroRect.mxPct, '50.0%');
  assert.equal(zeroRect.myPct, '50.0%');
  assert.equal(zeroRect.rotateXDeg, 0);
  assert.equal(zeroRect.rotateYDeg, 0);

  const missingRect = computePointerSurfaceMetrics(10, 20, null, 7);
  assert.equal(missingRect.tiltTransform, 'perspective(1000px) rotateX(0.00deg) rotateY(0.00deg) scale3d(1, 1, 1)');
});

test('computeScrollDepthProgress clamps scroll depth into [0, 1]', () => {
  assert.equal(computeScrollDepthProgress(0, 180), 0);
  assert.equal(computeScrollDepthProgress(-25, 180), 0);
  assert.equal(computeScrollDepthProgress(90, 180), 0.5);
  assert.equal(computeScrollDepthProgress(500, 180), 1);
  assert.equal(computeScrollDepthProgress(Number.NaN, 180), 0);
});

test('supportsFinePointerMotion returns false safely in SSR / Node test environments', () => {
  assert.equal(supportsFinePointerMotion(), false);
});
