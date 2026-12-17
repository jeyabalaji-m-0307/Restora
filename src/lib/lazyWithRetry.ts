import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const CHUNK_RELOAD_STORAGE_KEY = 'restora_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
      ? error
      : '';
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('loading chunk') ||
    lower.includes('strict mime type checking') ||
    lower.includes('text/html')
  );
}

/**
 * Wraps React.lazy dynamic imports to automatically recover once via a clean
 * reload when a browser hits a stale chunk hash after a new deployment.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const mod = await importer();
      return mod;
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        try {
          const lastAttempt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY) || '0');
          const now = Date.now();
          if (!lastAttempt || now - lastAttempt > CHUNK_RELOAD_COOLDOWN_MS) {
            window.sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
            if ('caches' in window) {
              const keys = await window.caches.keys().catch(() => []);
              await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
            }
            window.location.reload();
            return await new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Ignore storage/cache cleanup errors and fall through to ErrorBoundary
        }
      }
      throw error;
    }
  });
}
