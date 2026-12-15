/**
 * ============================================================================
 * RESTORA ENVIRONMENT & PRODUCTION MODE CONFIGURATION
 * (src/config/environment.ts)
 * ============================================================================
 * Separates development, staging, and production configurations.
 * Production mode NEVER automatically loads demonstration datasets or fake
 * authentication bypasses.
 * ============================================================================
 */

export type AppEnvironment = 'development' | 'staging' | 'production';

function readMetaEnv(): Record<string, string | boolean | undefined> {
  try {
    return (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env ?? {};
  } catch {
    return {};
  }
}

const env = readMetaEnv();

export const APP_ENV: AppEnvironment = (() => {
  const explicit = String(env.VITE_APP_ENV ?? '').trim().toLowerCase();
  if (explicit === 'development' || explicit === 'staging' || explicit === 'production') {
    return explicit;
  }
  return env.PROD ? 'production' : 'development';
})();

export const IS_PRODUCTION = APP_ENV === 'production';

/**
 * Demo datasets and preview logins are strictly disabled in production and off
 * by default unless VITE_ENABLE_DEMO_MODE="true" in a non-production env.
 */
export function isDemoModeEnabled(): boolean {
  if (IS_PRODUCTION) return false;
  return String(env.VITE_ENABLE_DEMO_MODE ?? 'false').toLowerCase() === 'true';
}

export const RAZORPAY_PUBLIC_KEY = String(env.VITE_RAZORPAY_KEY_ID ?? '').trim();
export const IS_RAZORPAY_CLIENT_CONFIGURED =
  Boolean(RAZORPAY_PUBLIC_KEY) && !RAZORPAY_PUBLIC_KEY.includes('YOUR_');

export const GOOGLE_MAPS_API_KEY = String(env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
export const IS_GOOGLE_MAPS_CONFIGURED =
  Boolean(GOOGLE_MAPS_API_KEY) && !GOOGLE_MAPS_API_KEY.includes('YOUR_');
