/**
 * ============================================================================
 * RESTORA AUTH CLIENT COOLDOWN & RATE-LIMIT GUARD
 * (src/lib/authRateLimit.ts)
 * ============================================================================
 * Tracks per-action email cooldown timestamps across route transitions and reloads
 * so users see live countdown timers instead of triggering repeat HTTP 429s.
 * ============================================================================
 */

export type AuthCooldownScope = 'signup' | 'resend' | 'recovery';

const STORAGE_PREFIX = 'restora_auth_cd_v1';
const memoryFallback = new Map<string, number>();

function buildKey(scope: AuthCooldownScope, identifier: string): string {
  const clean = identifier.trim().toLowerCase() || 'global';
  return `${STORAGE_PREFIX}:${scope}:${clean}`;
}

export function recordAuthCooldown(
  scope: AuthCooldownScope,
  identifier: string,
  seconds: number,
  nowMs = Date.now()
): number {
  const clamped = Math.max(0, Math.min(900, Math.ceil(seconds)));
  const expiresAt = nowMs + clamped * 1000;
  const key = buildKey(scope, identifier);
  memoryFallback.set(key, expiresAt);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, String(expiresAt));
    }
  } catch {
    // ignore storage errors in private frames
  }
  return clamped;
}

export function getRemainingCooldownSeconds(
  scope: AuthCooldownScope,
  identifier: string,
  nowMs = Date.now()
): number {
  const key = buildKey(scope, identifier);
  let expiresAt = memoryFallback.get(key) ?? 0;

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > expiresAt) {
          expiresAt = parsed;
        }
      }
    }
  } catch {
    // ignore
  }

  if (!expiresAt || expiresAt <= nowMs) {
    return 0;
  }
  return Math.ceil((expiresAt - nowMs) / 1000);
}

export function clearAuthCooldown(scope: AuthCooldownScope, identifier: string): void {
  const key = buildKey(scope, identifier);
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}
