import type { KotReceiptStatus, TrackedFoodOrder } from '../../types/order';

export type KdsColumnId = 'new_orders' | 'preparing' | 'ready_to_serve' | 'completed';

export type KotPriority = 'standard' | 'rush' | 'vip';

export interface KdsColumnDefinition {
  id: KdsColumnId;
  title: string;
  subtitle: string;
}

export const KDS_COLUMNS: KdsColumnDefinition[] = [
  {
    id: 'new_orders',
    title: 'NEW ORDERS',
    subtitle: 'Incoming & acknowledged KOTs',
  },
  {
    id: 'preparing',
    title: 'PREPARING',
    subtitle: 'Active cooking stations',
  },
  {
    id: 'ready_to_serve',
    title: 'READY TO SERVE',
    subtitle: 'Plated at kitchen pass',
  },
  {
    id: 'completed',
    title: 'COMPLETED',
    subtitle: 'Served & cleared tickets',
  },
];

const VALID_KOT_TRANSITIONS: Record<
  KotReceiptStatus,
  Array<Exclude<KotReceiptStatus, 'not_generated' | 'generated'>>
> = {
  not_generated: [],
  generated: ['received'],
  received: ['preparing'],
  preparing: ['ready_to_serve'],
  ready_to_serve: ['completed'],
  completed: [],
};

/**
 * Prevents invalid status jumps in the Kitchen Display System.
 */
export function canTransitionKotStatus(
  current: KotReceiptStatus,
  next: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>
): boolean {
  return VALID_KOT_TRANSITIONS[current]?.includes(next) ?? false;
}

export function getNextKotAction(
  kotStatus: KotReceiptStatus
): {
  nextStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>;
  label: string;
} | null {
  switch (kotStatus) {
    case 'generated':
      return { nextStatus: 'received', label: 'Accept / Mark Received' };
    case 'received':
      return { nextStatus: 'preparing', label: 'Start Preparing' };
    case 'preparing':
      return { nextStatus: 'ready_to_serve', label: 'Mark Ready to Serve' };
    case 'ready_to_serve':
      return { nextStatus: 'completed', label: 'Mark Served / Completed' };
    default:
      return null;
  }
}

export function getKdsColumn(kotStatus: KotReceiptStatus): KdsColumnId | null {
  switch (kotStatus) {
    case 'generated':
    case 'received':
      return 'new_orders';
    case 'preparing':
      return 'preparing';
    case 'ready_to_serve':
      return 'ready_to_serve';
    case 'completed':
      return 'completed';
    default:
      return null;
  }
}

export function groupKotOrdersByColumn(
  orders: TrackedFoodOrder[]
): Record<KdsColumnId, TrackedFoodOrder[]> {
  const buckets: Record<KdsColumnId, TrackedFoodOrder[]> = {
    new_orders: [],
    preparing: [],
    ready_to_serve: [],
    completed: [],
  };

  for (const order of orders) {
    if (!order.kotNumber || order.kotStatus === 'not_generated') continue;
    const col = getKdsColumn(order.kotStatus);
    if (col) {
      buckets[col].push(order);
    }
  }

  return buckets;
}

/**
 * Elapsed waiting minutes since KOT dispatch (or order placement).
 * Returns a deterministic non-negative integer; never uses fake countdowns.
 */
export function getElapsedMinutes(order: TrackedFoodOrder, nowMs: number = Date.now()): number {
  const startIso = order.kotGeneratedAt ?? order.placedAt;
  const startMs = Date.parse(startIso);
  if (Number.isNaN(startMs)) return 0;

  const timestamps = order.stageTimestamps ?? {};
  if (order.kotStatus === 'completed' && timestamps.served) {
    const endMs = Date.parse(timestamps.served);
    if (!Number.isNaN(endMs)) {
      return Math.max(1, Math.round((endMs - startMs) / 60000));
    }
  }

  return Math.max(0, Math.floor((nowMs - startMs) / 60000));
}

export function getPreparationDurationMinutes(
  order: TrackedFoodOrder,
  nowMs: number = Date.now()
): number | null {
  const timestamps = order.stageTimestamps ?? {};
  const prepStartIso = timestamps.preparing;
  if (!prepStartIso) return null;
  const startMs = Date.parse(prepStartIso);
  if (Number.isNaN(startMs)) return null;

  const endIso = timestamps.ready_to_serve ?? timestamps.served;
  const endMs = endIso ? Date.parse(endIso) : nowMs;
  if (Number.isNaN(endMs)) return null;
  return Math.max(0, Math.round((endMs - startMs) / 60000));
}

export function getTargetPrepMinutes(order: TrackedFoodOrder): number {
  if (order.estimatedPrepMinutes && order.estimatedPrepMinutes > 0) {
    return order.estimatedPrepMinutes;
  }
  const items = Array.isArray(order.items) ? order.items : [];
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  return Math.max(12, Math.min(35, 10 + totalQty * 3));
}

/**
 * Flags active (non-completed) tickets whose elapsed wait exceeds their prep target.
 */
export function isOrderDelayed(order: TrackedFoodOrder, nowMs: number = Date.now()): boolean {
  if (order.kotStatus === 'completed' || order.kotStatus === 'not_generated') {
    return false;
  }
  return getElapsedMinutes(order, nowMs) > getTargetPrepMinutes(order);
}

export function getOrderPriority(order: TrackedFoodOrder, nowMs: number = Date.now()): KotPriority {
  const notes = (order.specialInstructions ?? '').toLowerCase();
  if (notes.includes('vip') || notes.includes('anniversary') || order.guestCount >= 6) {
    return 'vip';
  }
  if (isOrderDelayed(order, nowMs) || notes.includes('rush') || notes.includes('urgent')) {
    return 'rush';
  }
  return 'standard';
}

export interface KitchenOperationsMetrics {
  activeKotCount: number;
  pendingCount: number;
  preparingCount: number;
  readyCount: number;
  completedCount: number;
  delayedCount: number;
  averagePrepMinutes: number;
}

export function computeKitchenMetrics(
  orders: TrackedFoodOrder[],
  nowMs: number = Date.now()
): KitchenOperationsMetrics {
  const kots = orders.filter((o) => Boolean(o.kotNumber) && o.kotStatus !== 'not_generated');
  const pendingCount = kots.filter(
    (o) => o.kotStatus === 'generated' || o.kotStatus === 'received'
  ).length;
  const preparingCount = kots.filter((o) => o.kotStatus === 'preparing').length;
  const readyCount = kots.filter((o) => o.kotStatus === 'ready_to_serve').length;
  const completedCount = kots.filter((o) => o.kotStatus === 'completed').length;
  const activeKotCount = pendingCount + preparingCount + readyCount;
  const delayedCount = kots.filter((o) => isOrderDelayed(o, nowMs)).length;

  const prepSamples = kots
    .map((o) => getPreparationDurationMinutes(o, nowMs))
    .filter((v): v is number => v !== null && v > 0);

  const averagePrepMinutes =
    prepSamples.length > 0
      ? Math.round(prepSamples.reduce((a, b) => a + b, 0) / prepSamples.length)
      : 16;

  return {
    activeKotCount,
    pendingCount,
    preparingCount,
    readyCount,
    completedCount,
    delayedCount,
    averagePrepMinutes,
  };
}

export type KdsSixStageId =
  | 'new_orders'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed';

export interface KdsSixStageColumn {
  id: KdsSixStageId;
  title: string;
  subtitle: string;
}

export const KDS_SIX_STAGE_COLUMNS: KdsSixStageColumn[] = [
  { id: 'new_orders', title: 'NEW ORDERS', subtitle: 'Freshly dispatched KOTs' },
  { id: 'accepted', title: 'ACCEPTED', subtitle: 'Kitchen acknowledged' },
  { id: 'preparing', title: 'PREPARING', subtitle: 'Active cooking stations' },
  { id: 'ready', title: 'READY', subtitle: 'Plated at kitchen pass' },
  { id: 'served', title: 'SERVED', subtitle: 'Delivered to dining table' },
  { id: 'completed', title: 'COMPLETED', subtitle: 'Settled & archived' },
];

export function groupOrdersBySixStages(
  orders: TrackedFoodOrder[]
): Record<KdsSixStageId, TrackedFoodOrder[]> {
  const buckets: Record<KdsSixStageId, TrackedFoodOrder[]> = {
    new_orders: [],
    accepted: [],
    preparing: [],
    ready: [],
    served: [],
    completed: [],
  };

  for (const order of orders) {
    if (!order.kotNumber || order.kotStatus === 'not_generated') continue;
    if (order.kotStatus === 'generated') {
      buckets.new_orders.push(order);
    } else if (order.kotStatus === 'received') {
      buckets.accepted.push(order);
    } else if (order.kotStatus === 'preparing') {
      buckets.preparing.push(order);
    } else if (order.kotStatus === 'ready_to_serve') {
      buckets.ready.push(order);
    } else if (order.kotStatus === 'completed') {
      // Recently served orders show in Served; older archived ones show in Completed
      if (order.status === 'served' && !(order.stageTimestamps ?? {}).served) {
        buckets.served.push(order);
      } else {
        buckets.completed.push(order);
      }
    }
  }

  return buckets;
}

