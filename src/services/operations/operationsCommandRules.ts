import type { DemoFloorTable, DemoReservation } from '../../data/indianDemoData';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';
import type { DemoPaymentRecord } from '../payments/paymentRules';
import type { BranchRecord } from '../restora3/restora3Rules';
import type { VirtualVenueLayout } from '../virtualDining/virtualDiningTypes';
import type { MenuItem } from '../../types';
import type { TrackedFoodOrder } from '../../types/order';

export type DateRangePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

export interface OperationsDateFilter {
  preset: DateRangePreset;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export type GuestArrivalStatus =
  | 'expected'
  | 'checked_in'
  | 'seated'
  | 'completed'
  | 'no_show';

export const GUEST_ARRIVAL_LABELS: Record<GuestArrivalStatus, string> = {
  expected: 'Expected',
  checked_in: 'Checked In',
  seated: 'Seated',
  completed: 'Completed',
  no_show: 'No-Show',
};

export function getNextArrivalStatus(current: GuestArrivalStatus): GuestArrivalStatus | null {
  switch (current) {
    case 'expected':
      return 'checked_in';
    case 'checked_in':
      return 'seated';
    case 'seated':
      return 'completed';
    default:
      return null;
  }
}

export type PurchaseRequestStatus = 'requested' | 'approved' | 'received' | 'cancelled';

export interface PurchaseRequestRecord {
  id: string;
  poNumber: string;
  ingredientId?: string;
  ingredientName: string;
  supplierId?: string;
  supplierName: string;
  quantity: number;
  unit: string;
  estimatedCostInr: number;
  status: PurchaseRequestStatus;
  requestedAt: string;
  notes?: string;
}

const PO_TRANSITIONS: Record<PurchaseRequestStatus, PurchaseRequestStatus[]> = {
  requested: ['approved', 'cancelled'],
  approved: ['received', 'cancelled'],
  received: [],
  cancelled: [],
};

export function canTransitionPurchaseRequest(
  current: PurchaseRequestStatus,
  next: PurchaseRequestStatus
): boolean {
  return PO_TRANSITIONS[current]?.includes(next) ?? false;
}

export function getNextPurchaseRequestAction(
  status: PurchaseRequestStatus
): { nextStatus: PurchaseRequestStatus; label: string } | null {
  if (status === 'requested') return { nextStatus: 'approved', label: 'Approve PO' };
  if (status === 'approved') return { nextStatus: 'received', label: 'Mark Received & Restock' };
  return null;
}

export type KdsFiveColumnId =
  | 'new_orders'
  | 'accepted'
  | 'preparing'
  | 'ready_to_serve'
  | 'completed';

export interface KdsFiveColumnDef {
  id: KdsFiveColumnId;
  title: string;
  subtitle: string;
}

export const KDS_FIVE_COLUMNS: KdsFiveColumnDef[] = [
  {
    id: 'new_orders',
    title: 'New Orders',
    subtitle: 'Incoming table & QR orders',
  },
  {
    id: 'accepted',
    title: 'Accepted',
    subtitle: 'KOT dispatched & acknowledged',
  },
  {
    id: 'preparing',
    title: 'Preparing',
    subtitle: 'Active kitchen line stations',
  },
  {
    id: 'ready_to_serve',
    title: 'Ready to Serve',
    subtitle: 'Plated at kitchen pass',
  },
  {
    id: 'completed',
    title: 'Completed',
    subtitle: 'Served & cleared tickets',
  },
];

/**
 * Classifies any tracked food order into the 5 operational KDS columns so
 * kitchen teams see both freshly placed orders and dispatched KOT tickets.
 */
export function classifyOrderIntoFiveKdsColumn(order: TrackedFoodOrder): KdsFiveColumnId {
  if (order.status === 'served' || order.kotStatus === 'completed') {
    return 'completed';
  }
  if (order.status === 'ready_to_serve' || order.kotStatus === 'ready_to_serve') {
    return 'ready_to_serve';
  }
  if (order.status === 'preparing' || order.kotStatus === 'preparing') {
    return 'preparing';
  }
  if (
    order.kotStatus === 'received' ||
    order.status === 'accepted_by_staff' ||
    (order.status === 'kot_sent' && order.kotStatus !== 'generated')
  ) {
    return 'accepted';
  }
  return 'new_orders';
}

export function groupOrdersByFiveKdsColumns(
  orders: TrackedFoodOrder[]
): Record<KdsFiveColumnId, TrackedFoodOrder[]> {
  const buckets: Record<KdsFiveColumnId, TrackedFoodOrder[]> = {
    new_orders: [],
    accepted: [],
    preparing: [],
    ready_to_serve: [],
    completed: [],
  };

  for (const order of orders) {
    buckets[classifyOrderIntoFiveKdsColumn(order)].push(order);
  }

  return buckets;
}

export function parseComparableDate(input?: string | null): Date | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Support YYYY-MM-DD or full ISO string
  const isoDayMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoDayMatch) {
    const year = Number(isoDayMatch[1]);
    const month = Number(isoDayMatch[2]) - 1;
    const day = Number(isoDayMatch[3]);
    return new Date(year, month, day, 12, 0, 0, 0);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
}

export function isDateWithinOperationsFilter(
  dateStr: string | undefined | null,
  filter: OperationsDateFilter,
  nowDate: Date = new Date()
): boolean {
  if (filter.preset === 'all') return true;
  const candidate = parseComparableDate(dateStr);
  if (!candidate) return false;

  const todayNoon = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
    12,
    0,
    0,
    0
  );

  if (filter.preset === 'today') {
    return candidate.getTime() === todayNoon.getTime();
  }

  if (filter.preset === '7d' || filter.preset === '30d') {
    const spanDays = filter.preset === '7d' ? 6 : 29;
    const minDay = new Date(todayNoon);
    minDay.setDate(todayNoon.getDate() - spanDays);
    // Include upcoming 7-day reservations inside 7d/30d operational windows
    const maxDay = new Date(todayNoon);
    maxDay.setDate(todayNoon.getDate() + (filter.preset === '7d' ? 7 : 30));
    return candidate.getTime() >= minDay.getTime() && candidate.getTime() <= maxDay.getTime();
  }

  if (filter.preset === 'custom') {
    const start = parseComparableDate(filter.startDate);
    const end = parseComparableDate(filter.endDate);
    if (start && candidate.getTime() < start.getTime()) return false;
    if (end && candidate.getTime() > end.getTime()) return false;
    return true;
  }

  return true;
}

export interface OwnerCommandMetrics {
  mockTransactionRevenueInr: number;
  completedPaymentsCount: number;
  refundedPaymentsCount: number;
  totalReservations: number;
  confirmedReservations: number;
  pendingReservations: number;
  cancelledReservations: number;
  totalTables: number;
  availableTables: number;
  occupiedTables: number;
  reservedTables: number;
  cleaningTables: number;
  tableOccupancyPct: number;
  total3DSeats: number;
  available3DSeats: number;
  seatOccupancyPct: number;
  activeOrdersCount: number;
  kdsNewCount: number;
  kdsPreparingCount: number;
  kdsReadyCount: number;
  lowStockAlertCount: number;
  outOfStockCount: number;
  topMenuItems: Array<{ name: string; ordersCount: number; revenueInr: number; dietary: string }>;
}

export function computeOwnerCommandMetrics(input: {
  payments: DemoPaymentRecord[];
  reservations: DemoReservation[];
  tables: DemoFloorTable[];
  orders: TrackedFoodOrder[];
  inventoryItems: InventoryItem[];
  menuItems: MenuItem[];
  layout?: VirtualVenueLayout;
}): OwnerCommandMetrics {
  const { payments, reservations, tables, orders, inventoryItems, menuItems, layout } = input;

  const completedPayments = payments.filter(
    (p) => p.status === 'paid_demo' || p.status === 'partially_paid_demo'
  );
  const refundedPayments = payments.filter((p) => p.status === 'refunded_demo');
  const mockTransactionRevenueInr = completedPayments.reduce((sum, p) => sum + p.amount, 0);

  const confirmedReservations = reservations.filter((r) => r.status === 'confirmed').length;
  const pendingReservations = reservations.filter((r) => r.status === 'pending').length;
  const cancelledReservations = reservations.filter((r) => r.status === 'cancelled').length;

  const availableTables = tables.filter((t) => t.status === 'available').length;
  const occupiedTables = tables.filter((t) => t.status === 'occupied').length;
  const reservedTables = tables.filter((t) => t.status === 'reserved').length;
  const cleaningTables = tables.filter((t) => t.status === 'cleaning').length;
  const totalTables = tables.length;
  const tableOccupancyPct =
    totalTables > 0 ? Math.round(((occupiedTables + reservedTables) / totalTables) * 100) : 0;

  let total3DSeats = 0;
  let available3DSeats = 0;
  if (layout && Array.isArray(layout.furniture)) {
    for (const f of layout.furniture) {
      const seats = Array.isArray(f?.seats) ? f.seats : [];
      total3DSeats += seats.length;
      available3DSeats += seats.filter((s) => s.status === 'available').length;
    }
  }
  const seatOccupancyPct =
    total3DSeats > 0 ? Math.round(((total3DSeats - available3DSeats) / total3DSeats) * 100) : 0;

  const kdsBuckets = groupOrdersByFiveKdsColumns(orders);
  const activeOrdersCount = orders.filter((o) => o.status !== 'served').length;

  const lowStockAlertCount = inventoryItems.filter((i) => i.status === 'low_stock').length;
  const outOfStockCount = inventoryItems.filter((i) => i.status === 'out_of_stock').length;

  // Menu performance aggregated from tracked orders + catalog fallback
  const dishStats = new Map<string, { ordersCount: number; revenueInr: number; dietary: string }>();
  for (const order of orders) {
    for (const item of Array.isArray(order.items) ? order.items : []) {
      const prev = dishStats.get(item.name) ?? { ordersCount: 0, revenueInr: 0, dietary: 'veg' };
      const catalogMatch = menuItems.find((m) => m.name === item.name);
      dishStats.set(item.name, {
        ordersCount: prev.ordersCount + item.quantity,
        revenueInr: prev.revenueInr + item.quantity * item.unitPriceInr,
        dietary: catalogMatch?.dietary ?? item.dietary ?? prev.dietary,
      });
    }
  }

  for (const item of menuItems.slice(0, 6)) {
    if (!dishStats.has(item.name)) {
      dishStats.set(item.name, {
        ordersCount: item.is_featured ? 6 : 3,
        revenueInr: (item.is_featured ? 6 : 3) * Math.round(item.price_cents / 100),
        dietary: item.dietary,
      });
    }
  }

  const topMenuItems = Array.from(dishStats.entries())
    .map(([name, val]) => ({ name, ...val }))
    .sort((a, b) => b.revenueInr - a.revenueInr)
    .slice(0, 5);

  return {
    mockTransactionRevenueInr,
    completedPaymentsCount: completedPayments.length,
    refundedPaymentsCount: refundedPayments.length,
    totalReservations: reservations.length,
    confirmedReservations,
    pendingReservations,
    cancelledReservations,
    totalTables,
    availableTables,
    occupiedTables,
    reservedTables,
    cleaningTables,
    tableOccupancyPct,
    total3DSeats,
    available3DSeats,
    seatOccupancyPct,
    activeOrdersCount,
    kdsNewCount: kdsBuckets.new_orders.length + kdsBuckets.accepted.length,
    kdsPreparingCount: kdsBuckets.preparing.length,
    kdsReadyCount: kdsBuckets.ready_to_serve.length,
    lowStockAlertCount,
    outOfStockCount,
    topMenuItems,
  };
}

/**
 * Privacy-safe email masking for Admin consoles so sensitive customer details
 * are never exposed raw in platform directories.
 */
export function maskCustomerEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 1) return '***@masked.demo';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visiblePrefix = local.slice(0, Math.min(2, local.length));
  const visibleSuffix = local.length > 3 ? local.slice(-1) : '';
  return `${visiblePrefix}***${visibleSuffix}@${domain}`;
}

export function maskCustomerId(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length <= 4) return `RST-${clean || 'USER'}`;
  return `RST-${clean.slice(0, 2)}••${clean.slice(-2)}`;
}

export interface BranchOperationsSnapshot {
  branch: BranchRecord;
  occupancyPct: number;
  avgCheckInr: number;
  reservations: Array<{
    code: string;
    guestName: string;
    time: string;
    partySize: number;
    zone: string;
    status: 'confirmed' | 'pending' | 'seated';
  }>;
  signatureMenu: Array<{
    name: string;
    category: string;
    priceInr: number;
    availability: 'Available' | 'Limited';
  }>;
  staffRoster: Array<{
    name: string;
    role: string;
    shift: string;
    status: 'On Floor' | 'Kitchen Line' | 'Host Desk';
  }>;
}

export function buildBranchOperationsSnapshot(branch: BranchRecord): BranchOperationsSnapshot {
  const occupancyPct = Math.round((branch.activeTables / Math.max(1, branch.totalTables)) * 100);
  const avgCheckInr = Math.round(branch.dailyRevenueInr / Math.max(1, branch.dailyCovers));

  const cityPrefix = branch.city.slice(0, 3).toUpperCase();
  const reservations: BranchOperationsSnapshot['reservations'] = [
    {
      code: `RST-${cityPrefix}-201`,
      guestName: 'Ananya & Kabir Kapoor',
      time: '19:30',
      partySize: 4,
      zone: 'Panoramic Terrace',
      status: 'seated',
    },
    {
      code: `RST-${cityPrefix}-204`,
      guestName: 'Mehta Executive Table',
      time: '20:15',
      partySize: 6,
      zone: 'Private Dining Alcove',
      status: 'confirmed',
    },
    {
      code: `RST-${cityPrefix}-209`,
      guestName: 'Dr. Siddharth Rao',
      time: '21:00',
      partySize: 2,
      zone: 'Main Chandelier Hall',
      status: 'pending',
    },
  ];

  const signatureMenu: BranchOperationsSnapshot['signatureMenu'] = [
    {
      name: `${branch.city} Royal Tasting Platter`,
      category: 'Chef Signatures',
      priceInr: 1850,
      availability: 'Available',
    },
    {
      name: 'Smoked Saffron Paneer Angara',
      category: 'Clay Oven Starters',
      priceInr: 780,
      availability: 'Available',
    },
    {
      name: 'Slow-Braised Heritage Dum Biryani',
      category: 'Main Course',
      priceInr: 1120,
      availability: 'Available',
    },
    {
      name: 'Rosewater & Pistachio Kulfi Terrine',
      category: 'Desserts',
      priceInr: 490,
      availability: branch.status === 'busy' ? 'Limited' : 'Available',
    },
  ];

  const staffRoster: BranchOperationsSnapshot['staffRoster'] = [
    {
      name: branch.managerName,
      role: 'Branch Operations Lead',
      shift: '16:00 – 00:00',
      status: 'Host Desk',
    },
    {
      name: `Chef Arjun (${branch.city})`,
      role: 'Executive Sous Chef',
      shift: '15:30 – 23:30',
      status: 'Kitchen Line',
    },
    {
      name: 'Kavya Nair',
      role: 'Senior Floor Captain',
      shift: '17:00 – 23:30',
      status: 'On Floor',
    },
    {
      name: 'Rohan Malhotra',
      role: 'Sommelier & Guest Relations',
      shift: '17:30 – 23:30',
      status: 'On Floor',
    },
  ];

  return {
    branch,
    occupancyPct,
    avgCheckInr,
    reservations,
    signatureMenu,
    staffRoster,
  };
}
