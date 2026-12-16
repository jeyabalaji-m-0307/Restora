/**
 * ============================================================================
 * RESTORA SUPABASE AUTH CALLBACK PARSER & DEDUPLICATION
 * (src/lib/authCallback.ts)
 * ============================================================================
 * Handles PKCE authorization codes (`?code=...`), Email/Token-Hash OTP callbacks
 * (`?token_hash=...&type=...`), error query/hash parameters, and prevents double
 * exchange under React StrictMode remounts.
 * ============================================================================
 */

import { sanitizeRedirectPath } from './roleGuards';

export type CallbackOtpType = 'signup' | 'email' | 'email_change' | 'recovery' | 'invite' | 'magiclink';

export type CallbackErrorReason = 'expired' | 'already_used' | 'invalid' | 'missing' | 'network';

export interface ParsedAuthCallback {
  code: string | null;
  tokenHash: string | null;
  otpType: CallbackOtpType | null;
  flow: 'signup' | 'recovery' | 'email_change' | null;
  nextPath: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  hasImplicitTokens: boolean;
}

const ALLOWED_OTP_TYPES = new Set<string>([
  'signup',
  'email',
  'email_change',
  'recovery',
  'invite',
  'magiclink',
]);

export function parseAuthCallbackParams(search: string, hash: string): ParsedAuthCallback {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(cleanHash);

  const rawCode = queryParams.get('code')?.trim() || null;
  const rawTokenHash = queryParams.get('token_hash')?.trim() || null;
  const rawType = (queryParams.get('type') ?? hashParams.get('type') ?? '').trim().toLowerCase();
  const otpType = ALLOWED_OTP_TYPES.has(rawType) ? (rawType as CallbackOtpType) : null;

  const rawFlow = (queryParams.get('flow') ?? '').trim().toLowerCase();
  const flow =
    rawFlow === 'signup' || rawFlow === 'recovery' || rawFlow === 'email_change'
      ? rawFlow
      : otpType === 'recovery'
      ? 'recovery'
      : otpType === 'email_change'
      ? 'email_change'
      : otpType === 'signup' || otpType === 'email'
      ? 'signup'
      : null;

  const nextPath = sanitizeRedirectPath(queryParams.get('next'));
  const errorCode =
    queryParams.get('error_code')?.trim() ||
    queryParams.get('error')?.trim() ||
    hashParams.get('error_code')?.trim() ||
    hashParams.get('error')?.trim() ||
    null;

  const errorDescription =
    queryParams.get('error_description')?.trim() ||
    hashParams.get('error_description')?.trim() ||
    null;

  const hasImplicitTokens = Boolean(
    hashParams.get('access_token') && hashParams.get('refresh_token')
  );

  return {
    code: rawCode,
    tokenHash: rawTokenHash,
    otpType,
    flow,
    nextPath,
    errorCode,
    errorDescription,
    hasImplicitTokens,
  };
}

export function classifyCallbackError(
  rawCode: string | null | undefined,
  rawMessage: string | null | undefined
): { reason: CallbackErrorReason; headline: string; message: string } {
  const combined = `${rawCode ?? ''} ${rawMessage ?? ''}`.toLowerCase();

  if (combined.includes('expired') || combined.includes('otp_expired')) {
    return {
      reason: 'expired',
      headline: 'Verification Link Expired',
      message:
        'This confirmation link has timed out for your security. Request a fresh verification email below and open the newest link.',
    };
  }
  if (
    combined.includes('already') ||
    combined.includes('used') ||
    combined.includes('code verifier') ||
    combined.includes('invalid flow state')
  ) {
    return {
      reason: 'already_used',
      headline: 'Link Already Used or Opened in a Different Browser',
      message:
        'This verification link was already used or requires the same browser session. Try signing in directly or request a fresh confirmation email below.',
    };
  }
  if (combined.includes('network') || combined.includes('failed to fetch') || combined.includes('timeout')) {
    return {
      reason: 'network',
      headline: 'Connection Interrupted',
      message:
        'Could not reach RESTORA authentication servers. Check your internet connection and reload or request a new email.',
    };
  }
  if (combined.includes('missing')) {
    return {
      reason: 'missing',
      headline: 'Missing Verification Parameters',
      message:
        'No verification token or authorization code was found in the URL. Open the full confirmation link directly from your email inbox.',
    };
  }
  return {
    reason: 'invalid',
    headline: 'Verification Could Not Be Completed',
    message:
      'The verification link appears malformed or invalid. Request a new confirmation email below to activate your RESTORA account.',
  };
}

const inFlightCallbacks = new Map<string, Promise<unknown>>();

/**
 * Ensures React StrictMode double-mounts never exchange the same PKCE code or
 * OTP token hash twice against Supabase Auth.
 */
export function runDeduplicatedAuthCallback<T>(
  dedupeKey: string,
  task: () => Promise<T>
): Promise<T> {
  const existing = inFlightCallbacks.get(dedupeKey) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }
  const promise = task();
  inFlightCallbacks.set(dedupeKey, promise);
  return promise;
}

export function clearCallbackUrlState(nextPathWithoutHash?: string): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const cleanTarget = nextPathWithoutHash ?? window.location.pathname;
  window.history.replaceState({}, document.title, cleanTarget);
}
