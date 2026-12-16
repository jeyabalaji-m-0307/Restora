/**
 * ============================================================================
 * RESTORA CENTRALIZED APPLICATION URL & REDIRECT ALLOWLIST CONFIG
 * (src/config/appUrl.ts)
 * ============================================================================
 * Single source of truth for resolving RESTORA's origin across:
 *   - Vite development servers (:3000, :5173, LAN IPs, or HTTPS tunnels)
 *   - Firebase Hosting / custom production domains (https://restora-8a4b9.web.app,
 *     https://www.restora.in)
 *
 * Guarantees production builds NEVER generate `http://localhost` redirect URLs
 * in authentication emails or mobile QR flows.
 * ============================================================================
 */

import { IS_PRODUCTION } from './environment';

export const RESTORA_PRODUCTION_ORIGIN = 'https://restora-8a4b9.web.app';

const TRUSTED_PRODUCTION_HOSTS = new Set<string>([
  'restora-8a4b9.web.app',
  'restora-8a4b9.firebaseapp.com',
  'www.restora.in',
  'restora.in',
  'owner.restora.in',
  'admin.restora.in',
  'staff.restora.in',
]);

function readConfiguredAppUrl(): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
    return String(env.VITE_APP_URL ?? '').trim();
  } catch {
    return '';
  }
}

function normalizeHttpOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function isLocalhostUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '[::1]' ||
      host === '::1'
    );
  } catch {
    return false;
  }
}

function isPrivateLanHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
  );
}

/**
 * Resolves the active RESTORA base URL without hardcoding `localhost` inside UI
 * components or sending `localhost` links in production environments.
 */
export function getAppBaseUrl(options?: {
  envAppUrl?: string;
  runtimeOrigin?: string;
  isProd?: boolean;
}): string {
  const isProd = options?.isProd ?? IS_PRODUCTION;
  const rawEnv = options?.envAppUrl ?? readConfiguredAppUrl();
  const envOrigin = rawEnv ? normalizeHttpOrigin(rawEnv) : null;

  if (envOrigin) {
    if (!isProd || !isLocalhostUrl(envOrigin)) {
      return envOrigin;
    }
  }

  const runtimeRaw =
    options?.runtimeOrigin ??
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');
  const runtimeOrigin = runtimeRaw ? normalizeHttpOrigin(runtimeRaw) : null;

  if (runtimeOrigin) {
    if (!isProd || !isLocalhostUrl(runtimeOrigin)) {
      return runtimeOrigin;
    }
  }

  return RESTORA_PRODUCTION_ORIGIN;
}

/**
 * Validates that an outgoing auth redirect destination points strictly to
 * RESTORA's active origin, trusted RESTORA domains, or (in non-production)
 * local Vite dev servers / LAN testing origins.
 */
export function isAllowedRedirectUrl(
  targetUrl: string,
  options?: { baseUrl?: string; isProd?: boolean }
): boolean {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const isProd = options?.isProd ?? IS_PRODUCTION;
    if (isProd && isLocalhostUrl(parsed.origin)) {
      return false;
    }

    const host = parsed.hostname.toLowerCase();
    if (TRUSTED_PRODUCTION_HOSTS.has(host)) {
      return parsed.protocol === 'https:';
    }

    const activeBase = normalizeHttpOrigin(options?.baseUrl ?? getAppBaseUrl({ isProd }));
    if (activeBase && parsed.origin === activeBase) {
      return true;
    }

    if (!isProd && (isLocalhostUrl(parsed.origin) || isPrivateLanHost(host))) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Builds a validated absolute callback/redirect URL for Supabase Authentication.
 */
export function buildAuthRedirectUrl(
  relativePath: string,
  options?: { envAppUrl?: string; runtimeOrigin?: string; isProd?: boolean }
): string {
  const base = getAppBaseUrl(options);
  const cleanPath = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  const candidate = `${base}${cleanPath}`;
  if (isAllowedRedirectUrl(candidate, { baseUrl: base, isProd: options?.isProd })) {
    return candidate;
  }
  return `${RESTORA_PRODUCTION_ORIGIN}${cleanPath}`;
}
