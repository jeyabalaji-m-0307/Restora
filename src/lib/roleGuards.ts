import type { UserRole } from '../types';

export function getDefaultRouteForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case 'super_admin':
      return '/admin/dashboard';
    case 'restaurant_owner':
      return '/owner/dashboard';
    case 'restaurant_staff':
      return '/staff/dashboard';
    case 'customer':
    default:
      return '/my-bookings';
  }
}

export function getLoginRouteForRole(role?: UserRole | null): string {
  switch (role) {
    case 'super_admin':
      return '/admin';
    case 'restaurant_owner':
      return '/owner';
    case 'restaurant_staff':
      return '/staff';
    case 'customer':
    default:
      return '/login';
  }
}

export type AuthPortalKey = 'admin' | 'owner' | 'staff' | 'customer';

export const PORTAL_ALLOWED_ROLES: Record<AuthPortalKey, readonly UserRole[]> = {
  admin: ['super_admin'],
  owner: ['restaurant_owner', 'super_admin'],
  staff: ['restaurant_staff', 'restaurant_owner', 'super_admin'],
  customer: ['customer', 'restaurant_owner', 'super_admin'],
};

export function canAccessPortal(
  userRole: UserRole | null | undefined,
  portal: AuthPortalKey
): boolean {
  return canAccessRole(userRole, PORTAL_ALLOWED_ROLES[portal]);
}

export function canAccessRole(
  userRole: UserRole | null | undefined,
  allowedRoles: readonly UserRole[]
): boolean {
  if (!userRole) return false;
  if (allowedRoles.length === 0) return true;
  return allowedRoles.includes(userRole);
}

/**
 * Prevents open redirects by allowing only relative in-app paths starting with a single '/'.
 */
export function sanitizeRedirectPath(nextPath: string | null | undefined): string | null {
  if (!nextPath) return null;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return null;
  }
  return trimmed;
}

const AUTH_LOOP_PATHS = new Set([
  '/login',
  '/register',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth/callback',
  '/auth/verification-success',
  '/auth/verification-error',
]);

/**
 * Resolves a safe post-login destination path and blocks self-redirect loops
 * back onto login, trailing-slash portal entry routes (e.g. '/admin/'), or
 * auth callback pages.
 */
export function resolveSafeAuthRedirect(
  nextPath: string | null | undefined,
  options: { portal?: AuthPortalKey; fallback: string }
): string {
  const clean = sanitizeRedirectPath(nextPath);
  if (!clean) return options.fallback;

  const pathnameOnly = clean.split(/[?#]/)[0] ?? '/';
  const normalizedPath =
    pathnameOnly.length > 1 ? pathnameOnly.replace(/\/+$/, '') : pathnameOnly;

  if (options.portal && options.portal !== 'customer') {
    const portalBase = `/${options.portal}`;
    if (
      normalizedPath === portalBase ||
      normalizedPath === `${portalBase}/login` ||
      normalizedPath === `/login/${options.portal}` ||
      AUTH_LOOP_PATHS.has(normalizedPath) ||
      !normalizedPath.startsWith(`${portalBase}/`)
    ) {
      return options.fallback;
    }
    return clean;
  }

  if (AUTH_LOOP_PATHS.has(normalizedPath)) {
    return options.fallback;
  }
  return clean;
}

export type SemanticStatusKey =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'no_show'
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'cleaning'
  | 'inactive';

export interface StatusStyleToken {
  label: string;
  hex: string;
  badgeClass: string;
}

/**
 * Unified cross-role status tokens:
 * Pending amber, Confirmed green, Rejected red, Cancelled grey, Completed blue,
 * No-show purple, Available green, Occupied red, Reserved amber, Cleaning sky blue.
 */
export const STATUS_TOKENS: Record<SemanticStatusKey, StatusStyleToken> = {
  pending: {
    label: 'Pending',
    hex: '#D97706',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
  },
  confirmed: {
    label: 'Confirmed',
    hex: '#16A34A',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
  },
  rejected: {
    label: 'Rejected',
    hex: '#DC2626',
    badgeClass: 'bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    hex: '#6B7280',
    badgeClass:
      'bg-neutral-500/15 text-neutral-700 dark:text-neutral-300 border border-neutral-500/30',
  },
  completed: {
    label: 'Completed',
    hex: '#2563EB',
    badgeClass: 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/30',
  },
  no_show: {
    label: 'No-Show',
    hex: '#7C3AED',
    badgeClass:
      'bg-purple-500/15 text-purple-800 dark:text-purple-300 border border-purple-500/30',
  },
  available: {
    label: 'Available',
    hex: '#16A34A',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
  },
  occupied: {
    label: 'Occupied',
    hex: '#DC2626',
    badgeClass: 'bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30',
  },
  reserved: {
    label: 'Reserved',
    hex: '#D97706',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
  },
  cleaning: {
    label: 'Cleaning',
    hex: '#0EA5E9',
    badgeClass: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30',
  },
  inactive: {
    label: 'Inactive',
    hex: '#6B7280',
    badgeClass:
      'bg-neutral-500/15 text-neutral-700 dark:text-neutral-300 border border-neutral-500/30',
  },
};
