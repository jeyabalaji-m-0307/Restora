const RECENT_SEARCHES_KEY = 'restora_recent_searches_v1';
const MAX_RECENT_SEARCHES = 5;

/**
 * Reads persisted search history terms safely across SSR and restricted storage environments.
 */
export function readRecentSearches(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

/**
 * Records a validated search query or destination term cleanly with case-insensitive deduplication.
 */
export function pushRecentSearch(term: string, current: string[] = readRecentSearches()): string[] {
  const clean = term.trim();
  if (clean.length < 2) return current;
  const lower = clean.toLowerCase();
  const next = [clean, ...current.filter((item) => item.trim().toLowerCase() !== lower)].slice(
    0,
    MAX_RECENT_SEARCHES
  );
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/storage denial
    }
  }
  return next;
}

/**
 * Clears recent restaurant/destination searches cleanly.
 */
export function clearRecentSearches(): string[] {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
