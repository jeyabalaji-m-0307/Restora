import type {
  CustomerNotificationCategory,
  CustomerNotificationItem,
  TrackedFoodOrder,
  TrackedOrderStatus,
} from '../../types/order';

export function getOrderStatusNotificationTitle(status: TrackedOrderStatus): string {
  switch (status) {
    case 'order_placed':
      return 'Order Placed';
    case 'accepted_by_staff':
      return 'Accepted by Staff';
    case 'kot_sent':
      return 'KOT Sent to Kitchen';
    case 'preparing':
      return 'Kitchen Preparing Your Order';
    case 'ready_to_serve':
      return 'Order Ready to Serve';
    case 'served':
      return 'Order Served';
  }
}

/**
 * Exact customer-facing notification copy for each of the 6 order lifecycle stages.
 */
export function getOrderNotificationCopy(
  status: TrackedOrderStatus,
  staffName?: string
): string {
  switch (status) {
    case 'order_placed':
      return 'Your order has been successfully placed. We are waiting for your assigned staff member to accept it.';
    case 'accepted_by_staff': {
      const resolvedName = staffName?.trim() || 'your assigned staff member';
      return `Your order has been accepted by ${resolvedName}. Your assigned staff member will assist you with your dining experience.`;
    }
    case 'kot_sent':
      return 'Your order has been forwarded to the kitchen. Your food preparation will begin shortly.';
    case 'preparing':
      return 'The kitchen is preparing your order. We will notify you when it is ready.';
    case 'ready_to_serve':
      return 'Your order is ready to serve! Your assigned staff member will bring it to your table shortly.';
    case 'served':
      return 'Your order has been served. Enjoy your meal!';
  }
}

export function buildOrderNotification(
  order: TrackedFoodOrder,
  status: TrackedOrderStatus,
  nowIso: string = new Date().toISOString()
): CustomerNotificationItem {
  const staffName = order.acceptedByStaff?.name ?? order.assignedStaff.name;
  return {
    id: `notif-${order.id}-${status}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: status,
    title: getOrderStatusNotificationTitle(status),
    description: getOrderNotificationCopy(status, staffName),
    restaurantName: order.restaurantName,
    reservationId: order.reservationId,
    bookingCode: order.bookingCode,
    orderId: order.id,
    orderNumber: order.orderNumber,
    tableNumber: order.tableNumber,
    timestamp: nowIso,
    read: false,
  };
}

export function buildGeneralNotification(input: {
  category: CustomerNotificationCategory;
  title: string;
  description: string;
  restaurantName: string;
  reservationId?: string;
  bookingCode?: string;
  orderId?: string;
  orderNumber?: string;
  tableNumber?: string;
  nowIso?: string;
}): CustomerNotificationItem {
  return {
    id: `notif-${input.category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    title: input.title,
    description: input.description,
    restaurantName: input.restaurantName,
    reservationId: input.reservationId,
    bookingCode: input.bookingCode,
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    tableNumber: input.tableNumber,
    timestamp: input.nowIso ?? new Date().toISOString(),
    read: false,
  };
}

export function countUnreadNotifications(items: CustomerNotificationItem[]): number {
  return items.reduce((acc, item) => (item.read ? acc : acc + 1), 0);
}

export function formatRelativeNotificationTime(iso: string, referenceMs: number = Date.now()): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  const diffSec = Math.max(0, Math.floor((referenceMs - parsed) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const d = new Date(parsed);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatShortClock(iso?: string): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
