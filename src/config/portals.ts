/**
 * ============================================================================
 * RESTORA FOUR-PORTAL CONFIGURATION (src/config/portals.ts)
 * ============================================================================
 * Defines the four independent RESTORA portals, their local development route
 * prefixes, and their target production subdomains.
 *
 * Local development uses path prefixes so all four portals run inside one Vite
 * dev server without DNS setup. Production deployments can map each subdomain
 * (www, owner, admin, staff) to the corresponding portal entry route via CDN
 * or reverse-proxy rewrites (see docs/PORTAL_DEPLOYMENT.md).
 * ============================================================================
 */

import type { UserRole } from '../types';

export type PortalId = 'customer' | 'owner' | 'admin' | 'staff';

export interface PortalDefinition {
  id: PortalId;
  name: string;
  shortName: string;
  productionOrigin: string;
  productionDomain: string;
  localBasePath: string;
  loginPath: string;
  dashboardPath: string;
  requiredRole: UserRole;
  description: string;
}

export const RESTORA_PORTALS: Record<PortalId, PortalDefinition> = {
  customer: {
    id: 'customer',
    name: 'Customer Website',
    shortName: 'Customer',
    productionOrigin: 'https://www.restora.in',
    productionDomain: 'www.restora.in',
    localBasePath: '/',
    loginPath: '/login',
    dashboardPath: '/my-bookings',
    requiredRole: 'customer',
    description:
      'Hotel discovery, restaurant exploration, table selection, food ordering, reservations, payments, digital menus and customer services.',
  },
  owner: {
    id: 'owner',
    name: 'Owner Command Centre',
    shortName: 'Owner',
    productionOrigin: 'https://owner.restora.in',
    productionDomain: 'owner.restora.in',
    localBasePath: '/owner/',
    loginPath: '/owner',
    dashboardPath: '/owner/dashboard',
    requiredRole: 'restaurant_owner',
    description:
      'Restaurant and hotel management, tables, reservations, menus, QR generation, staff, orders, kitchen operations, inventory and analytics.',
  },
  admin: {
    id: 'admin',
    name: 'Admin Network Centre',
    shortName: 'Admin',
    productionOrigin: 'https://admin.restora.in',
    productionDomain: 'admin.restora.in',
    localBasePath: '/admin/',
    loginPath: '/admin',
    dashboardPath: '/admin/dashboard',
    requiredRole: 'super_admin',
    description:
      'Global RESTORA platform management, hospitality network, property approvals, customers, owners, staff, reports and platform configuration.',
  },
  staff: {
    id: 'staff',
    name: 'Staff Portal',
    shortName: 'Staff',
    productionOrigin: 'https://staff.restora.in',
    productionDomain: 'staff.restora.in',
    localBasePath: '/staff/',
    loginPath: '/staff',
    dashboardPath: '/staff/dashboard',
    requiredRole: 'restaurant_staff',
    description:
      'Reservations, table assignments, incoming orders, KOT, kitchen communication, customer requests and service operations.',
  },
};

export const PORTAL_LIST: PortalDefinition[] = [
  RESTORA_PORTALS.customer,
  RESTORA_PORTALS.owner,
  RESTORA_PORTALS.admin,
  RESTORA_PORTALS.staff,
];

/**
 * Detects which portal a given hostname or pathname belongs to.
 * Supports both production subdomains (owner.restora.in) and local path prefixes (/owner/).
 */
export function detectPortalFromLocation(hostname: string, pathname: string): PortalId {
  const host = hostname.toLowerCase();
  if (host.startsWith('owner.')) return 'owner';
  if (host.startsWith('admin.')) return 'admin';
  if (host.startsWith('staff.')) return 'staff';

  if (pathname === '/owner' || pathname.startsWith('/owner/')) return 'owner';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin';
  if (pathname === '/staff' || pathname.startsWith('/staff/')) return 'staff';
  return 'customer';
}

/**
 * Builds a canonical QR menu URL for a restaurant table.
 * Uses the customer production domain when in production on restora.in, or the current origin locally.
 */
export function buildQrMenuUrl(params: {
  restaurantId: string;
  tableId: string;
  token: string;
  origin?: string;
}): string {
  const baseOrigin =
    params.origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : RESTORA_PORTALS.customer.productionOrigin);
  const cleanOrigin = baseOrigin.replace(/\/+$/, '');
  return `${cleanOrigin}/menu/${encodeURIComponent(params.restaurantId)}/${encodeURIComponent(
    params.tableId
  )}?token=${encodeURIComponent(params.token)}`;
}
