import {
  DEMO_FLOOR_TABLES,
  DEMO_INDIAN_RESTAURANTS,
  type DemoFloorTable,
  type DemoReservation,
} from '../../data/indianDemoData';
import type { Restaurant } from '../../types';

export type QrRecordStatus = 'active' | 'deactivated' | 'expired';

export interface TableQrRecord {
  id: string;
  restaurantId: string;
  restaurantName: string;
  branchId: string;
  branchName: string;
  tableId: string;
  tableNumber: string;
  tableName: string;
  section: string;
  capacity: number;
  token: string;
  legacyAlias?: string;
  status: QrRecordStatus;
  createdAt: string;
  updatedAt: string;
  lastScannedAt: string | null;
  scanCount: number;
}

export type QrResolutionErrorReason =
  | 'invalid_token'
  | 'expired_session'
  | 'deactivated_qr'
  | 'deactivated_table'
  | 'unavailable_restaurant'
  | 'invalid_table';

export type QrResolutionResult =
  | {
      ok: true;
      restaurant: Restaurant;
      table: DemoFloorTable;
      record: TableQrRecord;
      activeReservation: DemoReservation | null;
    }
  | {
      ok: false;
      reason: QrResolutionErrorReason;
      title: string;
      message: string;
      restaurantName?: string;
      tableNumber?: string;
    };

export const QR_REGISTRY_STORAGE_KEY = 'restora_qr_registry_v1';

/**
 * Generates a non-guessable demo QR token using Web Crypto when available.
 */
export function generateNonGuessableDemoToken(prefix = 'rst'): string {
  const bytes = new Uint8Array(8);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_qr_${hex}`;
}

function deterministicSeedToken(restaurantSlug: string, tableNumber: string): string {
  const input = `${restaurantSlug}:${tableNumber}:restora-v5`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `rst_qr_${part1}${part2}`;
}

export function formatRestoraTableIdentifier(
  restaurantName: string,
  tableNumber: string
): string {
  return `RESTORA / ${restaurantName} / Table ${tableNumber.replace('-', '')}`;
}

export function getBranchesForRestaurant(restaurant: Restaurant): Array<{
  id: string;
  name: string;
  city: string;
}> {
  return [
    {
      id: `${restaurant.id}-main`,
      name: `${restaurant.neighborhood || restaurant.city} Flagship`,
      city: restaurant.city,
    },
    {
      id: `${restaurant.id}-terrace`,
      name: `${restaurant.city} Courtyard & Annex`,
      city: restaurant.city,
    },
  ];
}

export function buildSeedQrRegistry(
  restaurants: Restaurant[] = DEMO_INDIAN_RESTAURANTS,
  tables: DemoFloorTable[] = DEMO_FLOOR_TABLES
): TableQrRecord[] {
  const now = '2026-03-10T10:00:00.000Z';
  const records: TableQrRecord[] = [];

  for (const restaurant of restaurants) {
    const branches = getBranchesForRestaurant(restaurant);
    const primaryBranch = branches[0];
    for (const tbl of tables) {
      const token = deterministicSeedToken(restaurant.slug, tbl.tableNumber);
      records.push({
        id: `qr-${restaurant.id}-${tbl.id}`,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        branchId: primaryBranch.id,
        branchName: primaryBranch.name,
        tableId: tbl.id,
        tableNumber: tbl.tableNumber,
        tableName: tbl.name,
        section: tbl.section,
        capacity: tbl.capacity,
        token,
        legacyAlias: restaurant.id === 'demo-rest-surya-mahal' ? tbl.qrToken : undefined,
        status: 'active',
        createdAt: now,
        updatedAt: now,
        lastScannedAt: null,
        scanCount: restaurant.id === 'demo-rest-surya-mahal' ? 14 : 4,
      });
    }
  }

  return records;
}

export function loadQrRegistry(): TableQrRecord[] {
  const seeded = buildSeedQrRegistry();
  if (typeof window === 'undefined') return seeded;
  try {
    const raw = window.localStorage.getItem(QR_REGISTRY_STORAGE_KEY);
    if (!raw) return seeded;
    const parsed = JSON.parse(raw) as TableQrRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return seeded;
    return parsed;
  } catch {
    return seeded;
  }
}

export function saveQrRegistry(records: TableQrRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QR_REGISTRY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage errors
  }
}

/**
 * Resolves a scanned QR route strictly by (restaurantId, tableId, token) or legacy token.
 * Rejects invalid, expired, or deactivated QR codes, tables, or unavailable restaurants.
 */
export function resolveTableQrSession(params: {
  registry: TableQrRecord[];
  restaurants?: Restaurant[];
  tables?: DemoFloorTable[];
  reservations?: DemoReservation[];
  restaurantId?: string;
  tableId?: string;
  token?: string | null;
}): QrResolutionResult {
  const restaurants = params.restaurants ?? DEMO_INDIAN_RESTAURANTS;
  const tables = params.tables ?? DEMO_FLOOR_TABLES;
  const reservations = params.reservations ?? [];

  const cleanToken = (params.token ?? '').trim();
  if (!cleanToken) {
    return {
      ok: false,
      reason: 'invalid_token',
      title: 'Missing QR Verification Token',
      message:
        'This dining link does not contain a valid table QR token. Please scan the physical QR tent on your table or request assistance from our host desk.',
    };
  }

  // Match either canonical (restaurantId + tableId + token) or legacy single-param token
  let record: TableQrRecord | undefined;

  if (params.restaurantId && params.tableId) {
    const restaurant = restaurants.find(
      (r) => r.id === params.restaurantId || r.slug === params.restaurantId
    );
    if (!restaurant) {
      return {
        ok: false,
        reason: 'unavailable_restaurant',
        title: 'Restaurant Not Found',
        message:
          'We could not locate the restaurant linked to this QR code. Please verify the code or browse active RESTORA venues.',
      };
    }

    const matchingTable = tables.find(
      (t) =>
        t.id === params.tableId ||
        t.tableNumber.toLowerCase() === params.tableId?.toLowerCase()
    );
    if (!matchingTable) {
      return {
        ok: false,
        reason: 'invalid_table',
        title: 'Invalid Table Identifier',
        message: `Table "${params.tableId}" is not registered at ${restaurant.name}.`,
        restaurantName: restaurant.name,
      };
    }

    record = params.registry.find(
      (rec) =>
        rec.restaurantId === restaurant.id &&
        (rec.tableId === matchingTable.id || rec.tableNumber === matchingTable.tableNumber) &&
        (rec.token === cleanToken || rec.legacyAlias === cleanToken)
    );
  } else {
    record = params.registry.find(
      (rec) => rec.token === cleanToken || rec.legacyAlias === cleanToken
    );
  }

  if (!record) {
    return {
      ok: false,
      reason: 'invalid_token',
      title: 'Invalid or Rotated QR Code',
      message:
        'This QR token is unrecognized or has been rotated by restaurant management. Please scan the updated QR code at your table.',
    };
  }

  const restaurant = restaurants.find((r) => r.id === record.restaurantId);
  if (!restaurant || restaurant.status === 'suspended' || restaurant.status === 'rejected') {
    return {
      ok: false,
      reason: 'unavailable_restaurant',
      title: 'Restaurant Currently Unavailable',
      message: `${record.restaurantName} is temporarily unavailable for QR dining orders.`,
      restaurantName: record.restaurantName,
      tableNumber: record.tableNumber,
    };
  }

  if (record.status === 'expired') {
    return {
      ok: false,
      reason: 'expired_session',
      title: 'QR Session Expired',
      message: `The table QR session for ${record.restaurantName} · Table ${record.tableNumber} has expired. Ask your floor captain for a fresh table code.`,
      restaurantName: record.restaurantName,
      tableNumber: record.tableNumber,
    };
  }

  if (record.status === 'deactivated') {
    return {
      ok: false,
      reason: 'deactivated_qr',
      title: 'Table QR Code Deactivated',
      message: `The QR menu for ${record.restaurantName} · Table ${record.tableNumber} has been deactivated by venue management.`,
      restaurantName: record.restaurantName,
      tableNumber: record.tableNumber,
    };
  }

  const floorTable =
    tables.find((t) => t.id === record.tableId) ??
    tables.find((t) => t.tableNumber === record.tableNumber);

  if (!floorTable) {
    return {
      ok: false,
      reason: 'invalid_table',
      title: 'Table Configuration Unavailable',
      message: `Table ${record.tableNumber} could not be resolved on the floor plan.`,
      restaurantName: restaurant.name,
      tableNumber: record.tableNumber,
    };
  }

  if (floorTable.status === 'unavailable') {
    return {
      ok: false,
      reason: 'deactivated_table',
      title: 'Table Currently Unavailable',
      message:
        floorTable.unavailableReason ||
        `Table ${floorTable.tableNumber} at ${restaurant.name} is temporarily closed for maintenance or private hold.`,
      restaurantName: restaurant.name,
      tableNumber: floorTable.tableNumber,
    };
  }

  const activeReservation =
    reservations.find(
      (res) =>
        res.restaurantId === restaurant.id &&
        res.tableNumber === floorTable.tableNumber &&
        (res.status === 'confirmed' || res.status === 'pending')
    ) ?? null;

  return {
    ok: true,
    restaurant,
    table: floorTable,
    record,
    activeReservation,
  };
}
