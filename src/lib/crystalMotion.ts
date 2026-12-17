import { useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

export interface SurfaceRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PointerSurfaceMetrics {
  px: number;
  py: number;
  mxPct: string;
  myPct: string;
  rotateXDeg: number;
  rotateYDeg: number;
  tiltTransform: string;
  magneticX: number;
  magneticY: number;
  magneticTransform: string;
}

const NEUTRAL_METRICS: PointerSurfaceMetrics = {
  px: 0.5,
  py: 0.5,
  mxPct: '50.0%',
  myPct: '50.0%',
  rotateXDeg: 0,
  rotateYDeg: 0,
  tiltTransform: 'perspective(1000px) rotateX(0.00deg) rotateY(0.00deg) scale3d(1, 1, 1)',
  magneticX: 0,
  magneticY: 0,
  magneticTransform: 'translate3d(0.00px, 0.00px, 0)',
};

const clamp01 = (value: number): number => {
  if (!Number.isFinite(value)) return 0.5;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

/**
 * Computes clamped cursor coordinates and optical 3D tilt transforms relative to a glass element.
 */
export function computePointerSurfaceMetrics(
  clientX: number,
  clientY: number,
  rect: SurfaceRect | null | undefined,
  maxTiltDeg = 6,
  maxMagneticPx = 2.5
): PointerSurfaceMetrics {
  if (
    !rect ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return NEUTRAL_METRICS;
  }

  const px = clamp01((clientX - rect.left) / rect.width);
  const py = clamp01((clientY - rect.top) / rect.height);
  const safeMax = Number.isFinite(maxTiltDeg) ? Math.max(0, Math.min(18, maxTiltDeg)) : 0;
  const rotateYDeg = (px - 0.5) * (safeMax * 2);
  const rotateXDeg = (0.5 - py) * (safeMax * 2);
  const tiltTransform = `perspective(1000px) rotateX(${rotateXDeg.toFixed(
    2
  )}deg) rotateY(${rotateYDeg.toFixed(2)}deg) scale3d(1.012, 1.012, 1.012)`;

  const safePull = Number.isFinite(maxMagneticPx) ? Math.max(0, Math.min(6, maxMagneticPx)) : 0;
  const magneticX = (px - 0.5) * 2 * safePull;
  const magneticY = (py - 0.5) * 2 * safePull;
  const magneticTransform = `translate3d(${magneticX.toFixed(2)}px, ${magneticY.toFixed(2)}px, 0)`;

  return {
    px,
    py,
    mxPct: `${(px * 100).toFixed(1)}%`,
    myPct: `${(py * 100).toFixed(1)}%`,
    rotateXDeg,
    rotateYDeg,
    tiltTransform,
    magneticX,
    magneticY,
    magneticTransform,
  };
}

/**
 * Normalizes scroll depth into [0, 1] for subtle refraction scaling.
 */
export function computeScrollDepthProgress(scrollY: number, thresholdPx = 180): number {
  if (!Number.isFinite(scrollY) || !Number.isFinite(thresholdPx) || thresholdPx <= 0) {
    return 0;
  }
  return clamp01(scrollY <= 0 ? 0 : scrollY / thresholdPx);
}

/**
 * Detects whether pointer hover reflections should run cleanly (desktop fine pointer + motion allowed).
 */
export function supportsFinePointerMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    if (document?.documentElement?.classList.contains('restora-reduced-motion')) {
      return false;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  } catch {
    return false;
  }
}

export interface UseCursorGlassReflectionOptions {
  disabled?: boolean;
  maxTiltDeg?: number;
  applyTiltTransform?: boolean;
  magnetic?: boolean;
  maxMagneticPx?: number;
  glowOpacity?: number;
}

/**
 * Attaches a requestAnimationFrame-throttled optical reflection updater to a Liquid Crystal surface.
 * Updates DOM CSS custom properties directly to avoid React state re-renders during pointer movement.
 */
export function useCursorGlassReflection<T extends HTMLElement>({
  disabled = false,
  maxTiltDeg = 6,
  applyTiltTransform = false,
  magnetic = false,
  maxMagneticPx = 2.5,
  glowOpacity = 0.85,
}: UseCursorGlassReflectionOptions = {}) {
  const prefersReducedMotion = useReducedMotion();
  const surfaceRef = useRef<T | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const latestPointerRef = useRef<{ x: number; y: number } | null>(null);

  const cancelPendingFrame = useCallback(() => {
    if (rafIdRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  useEffect(() => cancelPendingFrame, [cancelPendingFrame]);

  const isDisabled = disabled || Boolean(prefersReducedMotion);

  const flushPointerFrame = useCallback(() => {
    rafIdRef.current = null;
    const el = surfaceRef.current;
    const coords = latestPointerRef.current;
    if (!el || !coords) return;

    const metrics = computePointerSurfaceMetrics(
      coords.x,
      coords.y,
      el.getBoundingClientRect(),
      maxTiltDeg,
      maxMagneticPx
    );
    el.style.setProperty('--crystal-mx', metrics.mxPct);
    el.style.setProperty('--crystal-my', metrics.myPct);
    el.style.setProperty('--crystal-glow-opacity', String(glowOpacity));
    if (applyTiltTransform) {
      el.style.transform = metrics.tiltTransform;
    } else if (magnetic) {
      el.style.transform = metrics.magneticTransform;
    }
  }, [applyTiltTransform, glowOpacity, magnetic, maxMagneticPx, maxTiltDeg]);

  const handlePointerEnter = useCallback(
    (clientX: number, clientY: number) => {
      if (isDisabled || !supportsFinePointerMotion()) return;
      latestPointerRef.current = { x: clientX, y: clientY };
      if (rafIdRef.current === null && typeof window !== 'undefined') {
        rafIdRef.current = window.requestAnimationFrame(flushPointerFrame);
      }
    },
    [flushPointerFrame, isDisabled]
  );

  const handlePointerMove = useCallback(
    (clientX: number, clientY: number) => {
      if (isDisabled || !supportsFinePointerMotion()) return;
      latestPointerRef.current = { x: clientX, y: clientY };
      if (rafIdRef.current === null && typeof window !== 'undefined') {
        rafIdRef.current = window.requestAnimationFrame(flushPointerFrame);
      }
    },
    [flushPointerFrame, isDisabled]
  );

  const handlePointerLeave = useCallback(() => {
    cancelPendingFrame();
    latestPointerRef.current = null;
    const el = surfaceRef.current;
    if (!el) return;
    el.style.setProperty('--crystal-glow-opacity', '0');
    if (applyTiltTransform) {
      el.style.transform = NEUTRAL_METRICS.tiltTransform;
    } else if (magnetic) {
      el.style.transform = '';
    }
  }, [applyTiltTransform, cancelPendingFrame, magnetic]);

  return {
    surfaceRef,
    handlePointerEnter,
    handlePointerMove,
    handlePointerLeave,
  };
}
