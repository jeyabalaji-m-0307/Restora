export interface NavMatchItem {
  id: string;
  to: string;
  exact?: boolean;
  /** Additional exact paths that should activate this item (e.g. '/home', '/customer/home') */
  exactPaths?: string[];
  /** Additional path prefixes (matched as exact or prefix + '/') that activate this item (e.g. '/restaurant') */
  matchPaths?: string[];
}

/**
 * Normalizes a router pathname by stripping query/hash segments and trailing slashes
 * while preserving root '/'.
 */
export function normalizeNavPath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] ?? '';
  const withoutQuery = withoutHash.split('?')[0] ?? '';
  const trimmed = withoutQuery.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const cleaned = withLeadingSlash.replace(/\/+$/, '');
  return (cleaned || '/').toLowerCase();
}

function scoreExactMatch(currentPath: string, targetPath: string): number {
  const normalizedTarget = normalizeNavPath(targetPath);
  if (currentPath === normalizedTarget) {
    return 1000 + normalizedTarget.length;
  }
  return 0;
}

function scorePrefixMatch(currentPath: string, prefixPath: string): number {
  const normalizedPrefix = normalizeNavPath(prefixPath);
  if (normalizedPrefix === '/') {
    return currentPath === '/' ? 1001 : 0;
  }
  if (currentPath === normalizedPrefix) {
    return 1000 + normalizedPrefix.length;
  }
  if (currentPath.startsWith(`${normalizedPrefix}/`)) {
    return normalizedPrefix.length;
  }
  return 0;
}

/**
 * Resolves the single active navigation item id for a given pathname.
 *
 * Uses specificity scoring so exact matches win over prefix matches, and longer
 * nested prefixes win over shorter parent prefixes (e.g. '/owner/orders' over '/owner').
 */
export function resolveActiveNavId(
  pathname: string,
  items: readonly NavMatchItem[]
): string | null {
  const currentPath = normalizeNavPath(pathname);

  let bestId: string | null = null;
  let bestScore = 0;

  for (const item of items) {
    let itemScore = item.exact
      ? scoreExactMatch(currentPath, item.to)
      : scorePrefixMatch(currentPath, item.to);

    if (item.exactPaths) {
      for (const alias of item.exactPaths) {
        itemScore = Math.max(itemScore, scoreExactMatch(currentPath, alias));
      }
    }

    if (item.matchPaths) {
      for (const prefix of item.matchPaths) {
        itemScore = Math.max(itemScore, scorePrefixMatch(currentPath, prefix));
      }
    }

    if (itemScore > bestScore) {
      bestScore = itemScore;
      bestId = item.id;
    }
  }

  return bestId;
}
