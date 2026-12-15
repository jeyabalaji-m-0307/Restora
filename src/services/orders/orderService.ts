import {
  DEMO_FLOOR_TABLES,
  DEMO_INDIAN_RESTAURANTS,
  DEMO_MENU_ITEMS,
  DEMO_STAFF,
} from '../../data/indianDemoData';
import type {
  AssignedStaffInfo,
  CustomerNotificationItem,
  KotReceiptStatus,
  OrderItemPrepStatus,
  TrackedFoodOrder,
  TrackedOrderItem,
  TrackedOrderStatus,
} from '../../types/order';
import { getOrderNotificationCopy } from '../notifications/notificationService';

export const STATUS_SEQUENCE: TrackedOrderStatus[] = [
  'order_placed',
  'accepted_by_staff',
  'kot_sent',
  'preparing',
  'ready_to_serve',
  'served',
];

export function getStatusIndex(status: TrackedOrderStatus): number {
  return STATUS_SEQUENCE.indexOf(status);
}

export function getStepVisualState(
  currentStatus: TrackedOrderStatus,
  stepStatus: TrackedOrderStatus
): 'completed' | 'current' | 'upcoming' {
  const currentIdx = getStatusIndex(currentStatus);
  const stepIdx = getStatusIndex(stepStatus);
  if (currentStatus === 'served') {
    return 'completed';
  }
  if (stepIdx < currentIdx) return 'completed';
  if (stepIdx === currentIdx) return 'current';
  return 'upcoming';
}

export function getProgressPercentage(status: TrackedOrderStatus): number {
  const idx = getStatusIndex(status);
  if (idx <= 0) return 0;
  return Math.round((idx / (STATUS_SEQUENCE.length - 1)) * 100);
}

export function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function getAssignedStaffForTable(tableNumber: string): AssignedStaffInfo {
  const table = DEMO_FLOOR_TABLES.find((t) => t.tableNumber === tableNumber);
  const staffMember =
    DEMO_STAFF.find((s) => s.fullName === table?.assignedWaiter) ??
    DEMO_STAFF.find((s) => s.role === 'waiter') ??
    DEMO_STAFF[0];

  return {
    id: staffMember.id,
    name: staffMember.fullName,
    role:
      staffMember.role === 'waiter'
        ? 'Senior Floor Captain'
        : staffMember.role === 'host'
        ? 'Dining Host'
        : 'Hospitality Staff',
    shift: staffMember.shift,
    initials: getInitials(staffMember.fullName),
  };
}

export function generateDemoOrderNumber(existingOrders: TrackedFoodOrder[]): string {
  const maxNum = existingOrders.reduce((max, o) => {
    const match = o.orderNumber.match(/(\d+)$/);
    const num = match ? Number(match[1]) : 4000;
    return Math.max(max, num);
  }, 4025);
  return `ORD-${maxNum + 1}`;
}

export function generateDemoKotNumber(existingOrders: TrackedFoodOrder[]): string {
  const maxNum = existingOrders.reduce((max, o) => {
    if (!o.kotNumber) return max;
    const match = o.kotNumber.match(/(\d+)$/);
    const num = match ? Number(match[1]) : 840;
    return Math.max(max, num);
  }, 845);
  return `KOT-${maxNum + 1}`;
}

export interface CreateOrderInput {
  reservationId: string;
  bookingCode: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCoverUrl?: string;
  tableNumber: string;
  section: string;
  customerName: string;
  guestCount: number;
  orderDate?: string;
  items: Array<{
    dishId: string;
    name: string;
    quantity: number;
    unitPriceInr: number;
    dietary: 'veg' | 'non_veg' | 'vegan';
    thumbnailUrl?: string;
  }>;
  specialInstructions?: string;
  estimatedPrepMinutes?: number;
  assignedStaff?: AssignedStaffInfo;
  existingOrders?: TrackedFoodOrder[];
  nowIso?: string;
}

export function createTrackedFoodOrder(input: CreateOrderInput): TrackedFoodOrder {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const orderNumber = generateDemoOrderNumber(input.existingOrders ?? []);
  const assignedStaff = input.assignedStaff ?? getAssignedStaffForTable(input.tableNumber);

  const items: TrackedOrderItem[] = input.items.map((item, idx) => ({
    id: `${orderNumber.toLowerCase()}-item-${idx + 1}`,
    dishId: item.dishId,
    name: item.name,
    quantity: item.quantity,
    unitPriceInr: item.unitPriceInr,
    dietary: item.dietary,
    thumbnailUrl: item.thumbnailUrl,
    prepStatus: 'queued',
  }));

  const subtotalInr = items.reduce((sum, i) => sum + i.unitPriceInr * i.quantity, 0);
  const gstInr = Math.round(subtotalInr * 0.05);
  const totalInr = subtotalInr + gstInr;

  return {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderNumber,
    reservationId: input.reservationId,
    bookingCode: input.bookingCode,
    restaurantId: input.restaurantId,
    restaurantName: input.restaurantName,
    restaurantCoverUrl:
      input.restaurantCoverUrl ??
      DEMO_INDIAN_RESTAURANTS.find((r) => r.id === input.restaurantId)?.cover_image_url ??
      undefined,
    tableNumber: input.tableNumber,
    section: input.section,
    customerName: input.customerName,
    guestCount: input.guestCount,
    orderDate: input.orderDate ?? nowIso.slice(0, 10),
    placedAt: nowIso,
    status: 'order_placed',
    kotStatus: 'not_generated',
    assignedStaff,
    items,
    subtotalInr,
    gstInr,
    totalInr,
    estimatedPrepMinutes: input.estimatedPrepMinutes ?? 18,
    specialInstructions: input.specialInstructions?.trim() || undefined,
    stageTimestamps: {
      order_placed: nowIso,
    },
    latestNotificationMessage: getOrderNotificationCopy('order_placed', assignedStaff.name),
    isDemoData: true,
  };
}

function itemStatusForOrderStatus(status: TrackedOrderStatus): OrderItemPrepStatus {
  switch (status) {
    case 'order_placed':
    case 'accepted_by_staff':
    case 'kot_sent':
      return 'queued';
    case 'preparing':
      return 'preparing';
    case 'ready_to_serve':
      return 'ready';
    case 'served':
      return 'served';
  }
}

export function transitionOrderStatus(
  order: TrackedFoodOrder,
  nextStatus: TrackedOrderStatus,
  options?: {
    staff?: AssignedStaffInfo;
    kotNumber?: string;
    existingOrders?: TrackedFoodOrder[];
    nowIso?: string;
  }
): TrackedFoodOrder {
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const actingStaff = options?.staff ?? order.acceptedByStaff ?? order.assignedStaff;

  const targetIdx = getStatusIndex(nextStatus);
  const nextTimestamps = { ...order.stageTimestamps };

  // Populate timestamps up to target stage without ever marking future stages
  STATUS_SEQUENCE.forEach((st, idx) => {
    if (idx <= targetIdx) {
      if (!nextTimestamps[st]) {
        nextTimestamps[st] = nowIso;
      }
    } else {
      delete nextTimestamps[st];
    }
  });

  let kotNumber = order.kotNumber;
  let kotStatus: KotReceiptStatus = order.kotStatus;
  let kotGeneratedAt = order.kotGeneratedAt;
  let kotReceivedAt = order.kotReceivedAt;

  if (targetIdx >= getStatusIndex('kot_sent') && !kotNumber) {
    kotNumber = options?.kotNumber ?? generateDemoKotNumber(options?.existingOrders ?? [order]);
    kotGeneratedAt = kotGeneratedAt ?? nowIso;
  }

  if (nextStatus === 'order_placed' || nextStatus === 'accepted_by_staff') {
    kotStatus = 'not_generated';
  } else if (nextStatus === 'kot_sent') {
    kotStatus = kotReceivedAt ? 'received' : 'generated';
  } else if (nextStatus === 'preparing') {
    kotStatus = 'preparing';
    kotReceivedAt = kotReceivedAt ?? nowIso;
  } else if (nextStatus === 'ready_to_serve') {
    kotStatus = 'ready_to_serve';
    kotReceivedAt = kotReceivedAt ?? nowIso;
  } else if (nextStatus === 'served') {
    kotStatus = 'completed';
    kotReceivedAt = kotReceivedAt ?? nowIso;
  }

  const nextItemPrep = itemStatusForOrderStatus(nextStatus);

  return {
    ...order,
    status: nextStatus,
    acceptedByStaff:
      targetIdx >= getStatusIndex('accepted_by_staff') ? actingStaff : order.acceptedByStaff,
    kotNumber,
    kotStatus,
    kotGeneratedAt,
    kotReceivedAt,
    items: order.items.map((item) => ({
      ...item,
      prepStatus: nextItemPrep,
    })),
    stageTimestamps: nextTimestamps,
    latestNotificationMessage: getOrderNotificationCopy(nextStatus, actingStaff.name),
  };
}

export function applyKotStatusUpdate(
  order: TrackedFoodOrder,
  kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>,
  nowIso: string = new Date().toISOString()
): { updated: TrackedFoodOrder; statusChanged: boolean } {
  if (kotStatus === 'received') {
    const ensured =
      getStatusIndex(order.status) < getStatusIndex('kot_sent')
        ? transitionOrderStatus(order, 'kot_sent', { nowIso })
        : order;
    return {
      updated: {
        ...ensured,
        kotStatus: 'received',
        kotReceivedAt: nowIso,
      },
      statusChanged: ensured.status !== order.status,
    };
  }

  const mappedStatus: TrackedOrderStatus =
    kotStatus === 'preparing'
      ? 'preparing'
      : kotStatus === 'ready_to_serve'
      ? 'ready_to_serve'
      : 'served';

  const updated = transitionOrderStatus(order, mappedStatus, { nowIso });
  return {
    updated: {
      ...updated,
      kotStatus,
    },
    statusChanged: updated.status !== order.status,
  };
}

export function toggleOrderItemPrepStatus(
  order: TrackedFoodOrder,
  itemId: string
): TrackedFoodOrder {
  const cycle: Record<OrderItemPrepStatus, OrderItemPrepStatus> = {
    queued: 'preparing',
    preparing: 'ready',
    ready: 'served',
    served: 'queued',
  };
  return {
    ...order,
    items: order.items.map((item) =>
      item.id === itemId ? { ...item, prepStatus: cycle[item.prepStatus] } : item
    ),
  };
}

export function filterStaffAssignedOrders(
  orders: TrackedFoodOrder[],
  staffId: string
): TrackedFoodOrder[] {
  return orders.filter((order) => order.assignedStaff.id === staffId);
}

export interface OwnerOrderMetrics {
  total: number;
  newOrders: number;
  accepted: number;
  preparing: number;
  readyToServe: number;
  completed: number;
}

export function computeOwnerOrderMetrics(orders: TrackedFoodOrder[]): OwnerOrderMetrics {
  return {
    total: orders.length,
    newOrders: orders.filter((o) => o.status === 'order_placed').length,
    accepted: orders.filter(
      (o) => o.status === 'accepted_by_staff' || o.status === 'kot_sent'
    ).length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    readyToServe: orders.filter((o) => o.status === 'ready_to_serve').length,
    completed: orders.filter((o) => o.status === 'served').length,
  };
}

/* ============================================================================
 * INITIAL SEED DATA (Synchronized across Customer, Staff, Kitchen & Owner)
 * ========================================================================== */
function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

export function buildSeedTrackedOrders(): TrackedFoodOrder[] {
  const surya = DEMO_INDIAN_RESTAURANTS[0];
  const dakshin = DEMO_INDIAN_RESTAURANTS[3];
  const rohan = getAssignedStaffForTable('T-01'); // st-1 Rohan Nair
  const meera = getAssignedStaffForTable('C-02'); // st-2 Meera Joshi
  const arjun = getAssignedStaffForTable('R-01'); // st-3 Arjun Verma

  const dish1 = DEMO_MENU_ITEMS[0]; // Smoked Paneer Angara Tikka (540)
  const dish2 = DEMO_MENU_ITEMS[1]; // Galouti Lamb Kebabs (760)
  const dish3 = DEMO_MENU_ITEMS[2]; // Dal Makhani (620)
  const dish4 = DEMO_MENU_ITEMS[3]; // Mewari Lal Maas (890)
  const dish6 = DEMO_MENU_ITEMS[5]; // Nizami Subz Biryani (680)
  const dish7 = DEMO_MENU_ITEMS[6]; // Kesar Pistachio Rasmalai (380)
  const dish8 = DEMO_MENU_ITEMS[7]; // Kokum Spritz (260)

  const today = new Date().toISOString().slice(0, 10);

  // 1. Linked to Ananya Sharma's confirmed reservation res-1 (RST-849201, Surya Mahal, Table R-01)
  // Currently PREPARING with KOT-842
  const ord1Subtotal = 890 + 620 + 260 * 2; // 2030
  const ord1Gst = Math.round(ord1Subtotal * 0.05);
  const ord1: TrackedFoodOrder = {
    id: 'ord-seed-1',
    orderNumber: 'ORD-4021',
    reservationId: 'res-1',
    bookingCode: 'RST-849201',
    restaurantId: surya.id,
    restaurantName: surya.name,
    restaurantCoverUrl: surya.cover_image_url ?? undefined,
    tableNumber: 'R-01',
    section: 'Rooftop',
    customerName: 'Ananya Sharma',
    guestCount: 4,
    orderDate: '2026-12-12',
    placedAt: minutesAgoIso(22),
    status: 'preparing',
    kotNumber: 'KOT-842',
    kotStatus: 'preparing',
    kotGeneratedAt: minutesAgoIso(16),
    kotReceivedAt: minutesAgoIso(14),
    assignedStaff: rohan, // Assigned to Rohan Nair so Staff Portal demo can drive it live immediately
    acceptedByStaff: rohan,
    items: [
      {
        id: 'ord-4021-i1',
        dishId: dish4.id,
        name: dish4.name,
        quantity: 1,
        unitPriceInr: 890,
        dietary: 'non_veg',
        thumbnailUrl: dish4.image_url ?? undefined,
        prepStatus: 'preparing',
      },
      {
        id: 'ord-4021-i2',
        dishId: dish3.id,
        name: dish3.name,
        quantity: 1,
        unitPriceInr: 620,
        dietary: 'veg',
        thumbnailUrl: dish3.image_url ?? undefined,
        prepStatus: 'ready',
      },
      {
        id: 'ord-4021-i3',
        dishId: dish8.id,
        name: dish8.name,
        quantity: 2,
        unitPriceInr: 260,
        dietary: 'vegan',
        thumbnailUrl: dish8.image_url ?? undefined,
        prepStatus: 'ready',
      },
    ],
    subtotalInr: ord1Subtotal,
    gstInr: ord1Gst,
    totalInr: ord1Subtotal + ord1Gst,
    estimatedPrepMinutes: 12,
    specialInstructions: 'Anniversary candlelit setup — serve drinks first, medium spice on Lal Maas.',
    stageTimestamps: {
      order_placed: minutesAgoIso(22),
      accepted_by_staff: minutesAgoIso(19),
      kot_sent: minutesAgoIso(16),
      preparing: minutesAgoIso(11),
    },
    latestNotificationMessage: getOrderNotificationCopy('preparing', rohan.name),
    isDemoData: true,
  };

  // 2. Newly placed order assigned to Rohan Nair (Table T-02, AC Hall) — ready for Staff to Accept -> Generate KOT
  const ord2Subtotal = 540 * 2 + 260 * 2;
  const ord2Gst = Math.round(ord2Subtotal * 0.05);
  const ord2: TrackedFoodOrder = {
    id: 'ord-seed-2',
    orderNumber: 'ORD-4024',
    reservationId: 'res-walkin-t02',
    bookingCode: 'RST-884120',
    restaurantId: surya.id,
    restaurantName: surya.name,
    restaurantCoverUrl: surya.cover_image_url ?? undefined,
    tableNumber: 'T-02',
    section: 'AC Hall',
    customerName: 'Aarav Singhania',
    guestCount: 4,
    orderDate: today,
    placedAt: minutesAgoIso(4),
    status: 'order_placed',
    kotStatus: 'not_generated',
    assignedStaff: rohan,
    items: [
      {
        id: 'ord-4024-i1',
        dishId: dish1.id,
        name: dish1.name,
        quantity: 2,
        unitPriceInr: 540,
        dietary: 'veg',
        thumbnailUrl: dish1.image_url ?? undefined,
        prepStatus: 'queued',
      },
      {
        id: 'ord-4024-i2',
        dishId: dish8.id,
        name: dish8.name,
        quantity: 2,
        unitPriceInr: 260,
        dietary: 'vegan',
        thumbnailUrl: dish8.image_url ?? undefined,
        prepStatus: 'queued',
      },
    ],
    subtotalInr: ord2Subtotal,
    gstInr: ord2Gst,
    totalInr: ord2Subtotal + ord2Gst,
    estimatedPrepMinutes: 16,
    specialInstructions: 'Extra mint chutney and mild charcoal char on Paneer Tikka.',
    stageTimestamps: {
      order_placed: minutesAgoIso(4),
    },
    latestNotificationMessage: getOrderNotificationCopy('order_placed', rohan.name),
    isDemoData: true,
  };

  // 3. Ready to Serve order assigned to Rohan Nair (Table C-01, Courtyard)
  const ord3Subtotal = 680 * 2 + 760;
  const ord3Gst = Math.round(ord3Subtotal * 0.05);
  const ord3: TrackedFoodOrder = {
    id: 'ord-seed-3',
    orderNumber: 'ORD-4022',
    reservationId: 'res-courtyard-c01',
    bookingCode: 'RST-861904',
    restaurantId: surya.id,
    restaurantName: surya.name,
    restaurantCoverUrl: surya.cover_image_url ?? undefined,
    tableNumber: 'C-01',
    section: 'Courtyard',
    customerName: 'Siddharth Nair',
    guestCount: 3,
    orderDate: today,
    placedAt: minutesAgoIso(29),
    status: 'ready_to_serve',
    kotNumber: 'KOT-840',
    kotStatus: 'ready_to_serve',
    kotGeneratedAt: minutesAgoIso(24),
    kotReceivedAt: minutesAgoIso(22),
    assignedStaff: rohan,
    acceptedByStaff: rohan,
    items: [
      {
        id: 'ord-4022-i1',
        dishId: dish6.id,
        name: dish6.name,
        quantity: 2,
        unitPriceInr: 680,
        dietary: 'vegan',
        thumbnailUrl: dish6.image_url ?? undefined,
        prepStatus: 'ready',
      },
      {
        id: 'ord-4022-i2',
        dishId: dish2.id,
        name: dish2.name,
        quantity: 1,
        unitPriceInr: 760,
        dietary: 'non_veg',
        thumbnailUrl: dish2.image_url ?? undefined,
        prepStatus: 'ready',
      },
    ],
    subtotalInr: ord3Subtotal,
    gstInr: ord3Gst,
    totalInr: ord3Subtotal + ord3Gst,
    estimatedPrepMinutes: 0,
    specialInstructions: 'Serve biryani sealed in handi at table.',
    stageTimestamps: {
      order_placed: minutesAgoIso(29),
      accepted_by_staff: minutesAgoIso(26),
      kot_sent: minutesAgoIso(24),
      preparing: minutesAgoIso(18),
      ready_to_serve: minutesAgoIso(2),
    },
    latestNotificationMessage: getOrderNotificationCopy('ready_to_serve', rohan.name),
    isDemoData: true,
  };

  // 4. Linked to completed reservation res-3 (RST-661042, Dakshin Mandapam, Table C-02)
  const ord4Subtotal = 380 * 3 + 620;
  const ord4Gst = Math.round(ord4Subtotal * 0.05);
  const ord4: TrackedFoodOrder = {
    id: 'ord-seed-4',
    orderNumber: 'ORD-4018',
    reservationId: 'res-3',
    bookingCode: 'RST-661042',
    restaurantId: dakshin.id,
    restaurantName: dakshin.name,
    restaurantCoverUrl: dakshin.cover_image_url ?? undefined,
    tableNumber: 'C-02',
    section: 'Courtyard',
    customerName: 'Karthik Subramanian',
    guestCount: 4,
    orderDate: '2026-12-10',
    placedAt: minutesAgoIso(75),
    status: 'served',
    kotNumber: 'KOT-836',
    kotStatus: 'completed',
    kotGeneratedAt: minutesAgoIso(70),
    kotReceivedAt: minutesAgoIso(68),
    assignedStaff: meera,
    acceptedByStaff: meera,
    items: [
      {
        id: 'ord-4018-i1',
        dishId: dish7.id,
        name: dish7.name,
        quantity: 3,
        unitPriceInr: 380,
        dietary: 'veg',
        thumbnailUrl: dish7.image_url ?? undefined,
        prepStatus: 'served',
      },
      {
        id: 'ord-4018-i2',
        dishId: dish3.id,
        name: dish3.name,
        quantity: 1,
        unitPriceInr: 620,
        dietary: 'veg',
        thumbnailUrl: dish3.image_url ?? undefined,
        prepStatus: 'served',
      },
    ],
    subtotalInr: ord4Subtotal,
    gstInr: ord4Gst,
    totalInr: ord4Subtotal + ord4Gst,
    stageTimestamps: {
      order_placed: minutesAgoIso(75),
      accepted_by_staff: minutesAgoIso(72),
      kot_sent: minutesAgoIso(70),
      preparing: minutesAgoIso(62),
      ready_to_serve: minutesAgoIso(49),
      served: minutesAgoIso(45),
    },
    latestNotificationMessage: getOrderNotificationCopy('served', meera.name),
    isDemoData: true,
  };

  // 5. KOT Sent order assigned to Arjun Verma (Table R-02)
  const ord5Subtotal = 760 * 2 + 540;
  const ord5Gst = Math.round(ord5Subtotal * 0.05);
  const ord5: TrackedFoodOrder = {
    id: 'ord-seed-5',
    orderNumber: 'ORD-4023',
    reservationId: 'res-rooftop-r02',
    bookingCode: 'RST-875310',
    restaurantId: surya.id,
    restaurantName: surya.name,
    restaurantCoverUrl: surya.cover_image_url ?? undefined,
    tableNumber: 'R-02',
    section: 'Rooftop',
    customerName: 'Priya Menon',
    guestCount: 6,
    orderDate: today,
    placedAt: minutesAgoIso(12),
    status: 'kot_sent',
    kotNumber: 'KOT-844',
    kotStatus: 'generated',
    kotGeneratedAt: minutesAgoIso(7),
    assignedStaff: arjun,
    acceptedByStaff: arjun,
    items: [
      {
        id: 'ord-4023-i1',
        dishId: dish2.id,
        name: dish2.name,
        quantity: 2,
        unitPriceInr: 760,
        dietary: 'non_veg',
        thumbnailUrl: dish2.image_url ?? undefined,
        prepStatus: 'queued',
      },
      {
        id: 'ord-4023-i2',
        dishId: dish1.id,
        name: dish1.name,
        quantity: 1,
        unitPriceInr: 540,
        dietary: 'veg',
        thumbnailUrl: dish1.image_url ?? undefined,
        prepStatus: 'queued',
      },
    ],
    subtotalInr: ord5Subtotal,
    gstInr: ord5Gst,
    totalInr: ord5Subtotal + ord5Gst,
    estimatedPrepMinutes: 20,
    specialInstructions: 'No peanuts on garnish.',
    stageTimestamps: {
      order_placed: minutesAgoIso(12),
      accepted_by_staff: minutesAgoIso(9),
      kot_sent: minutesAgoIso(7),
    },
    latestNotificationMessage: getOrderNotificationCopy('kot_sent', arjun.name),
    isDemoData: true,
  };

  return [ord2, ord1, ord5, ord3, ord4];
}

export function buildSeedNotifications(orders: TrackedFoodOrder[]): CustomerNotificationItem[] {
  const ord1 = orders.find((o) => o.orderNumber === 'ORD-4021');
  const ord3 = orders.find((o) => o.orderNumber === 'ORD-4022');
  const ord4 = orders.find((o) => o.orderNumber === 'ORD-4018');

  const list: CustomerNotificationItem[] = [];

  if (ord1) {
    list.push({
      id: 'seed-notif-1',
      category: 'preparing',
      title: 'Kitchen Preparing Your Order',
      description: getOrderNotificationCopy('preparing', ord1.assignedStaff.name),
      restaurantName: ord1.restaurantName,
      reservationId: ord1.reservationId,
      bookingCode: ord1.bookingCode,
      orderId: ord1.id,
      orderNumber: ord1.orderNumber,
      tableNumber: ord1.tableNumber,
      timestamp: ord1.stageTimestamps.preparing ?? minutesAgoIso(11),
      read: false,
    });
    list.push({
      id: 'seed-notif-2',
      category: 'kot_sent',
      title: 'KOT Sent to Kitchen',
      description: getOrderNotificationCopy('kot_sent', ord1.assignedStaff.name),
      restaurantName: ord1.restaurantName,
      reservationId: ord1.reservationId,
      bookingCode: ord1.bookingCode,
      orderId: ord1.id,
      orderNumber: ord1.orderNumber,
      tableNumber: ord1.tableNumber,
      timestamp: ord1.stageTimestamps.kot_sent ?? minutesAgoIso(16),
      read: false,
    });
    list.push({
      id: 'seed-notif-3',
      category: 'accepted_by_staff',
      title: 'Accepted by Staff',
      description: getOrderNotificationCopy('accepted_by_staff', ord1.assignedStaff.name),
      restaurantName: ord1.restaurantName,
      reservationId: ord1.reservationId,
      bookingCode: ord1.bookingCode,
      orderId: ord1.id,
      orderNumber: ord1.orderNumber,
      tableNumber: ord1.tableNumber,
      timestamp: ord1.stageTimestamps.accepted_by_staff ?? minutesAgoIso(19),
      read: true,
    });
  }

  if (ord3) {
    list.push({
      id: 'seed-notif-4',
      category: 'ready_to_serve',
      title: 'Order Ready to Serve',
      description: getOrderNotificationCopy('ready_to_serve', ord3.assignedStaff.name),
      restaurantName: ord3.restaurantName,
      reservationId: ord3.reservationId,
      bookingCode: ord3.bookingCode,
      orderId: ord3.id,
      orderNumber: ord3.orderNumber,
      tableNumber: ord3.tableNumber,
      timestamp: ord3.stageTimestamps.ready_to_serve ?? minutesAgoIso(2),
      read: false,
    });
  }

  if (ord4) {
    list.push({
      id: 'seed-notif-5',
      category: 'served',
      title: 'Order Served',
      description: getOrderNotificationCopy('served', ord4.assignedStaff.name),
      restaurantName: ord4.restaurantName,
      reservationId: ord4.reservationId,
      bookingCode: ord4.bookingCode,
      orderId: ord4.id,
      orderNumber: ord4.orderNumber,
      tableNumber: ord4.tableNumber,
      timestamp: ord4.stageTimestamps.served ?? minutesAgoIso(45),
      read: true,
    });
  }

  list.push({
    id: 'seed-notif-6',
    category: 'reservation',
    title: 'Reservation Confirmed',
    description: 'Table R-01 (Rooftop) is reserved for 4 guests under booking RST-849201.',
    restaurantName: 'Surya Mahal Lake Courtyard',
    reservationId: 'res-1',
    bookingCode: 'RST-849201',
    tableNumber: 'R-01',
    timestamp: minutesAgoIso(58),
    read: true,
  });

  return list;
}
