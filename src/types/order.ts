export type TrackedOrderStatus =
  | 'order_placed'
  | 'accepted_by_staff'
  | 'kot_sent'
  | 'preparing'
  | 'ready_to_serve'
  | 'served';

export type KotReceiptStatus =
  | 'not_generated'
  | 'generated'
  | 'received'
  | 'preparing'
  | 'ready_to_serve'
  | 'completed';

export type OrderItemPrepStatus = 'queued' | 'preparing' | 'ready' | 'served';

export interface AssignedStaffInfo {
  id: string;
  name: string;
  role: string;
  shift: string;
  initials: string;
  avatarUrl?: string;
}

export interface TrackedOrderItem {
  id: string;
  dishId: string;
  name: string;
  quantity: number;
  unitPriceInr: number;
  dietary: 'veg' | 'non_veg' | 'vegan';
  thumbnailUrl?: string;
  prepStatus: OrderItemPrepStatus;
}

export interface OrderStageTimestamps {
  order_placed?: string;
  accepted_by_staff?: string;
  kot_sent?: string;
  preparing?: string;
  ready_to_serve?: string;
  served?: string;
}

export interface TrackedFoodOrder {
  id: string;
  orderNumber: string;
  reservationId: string;
  bookingCode: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCoverUrl?: string;
  tableNumber: string;
  section: string;
  customerName: string;
  guestCount: number;
  orderDate: string; // YYYY-MM-DD
  placedAt: string; // ISO string
  status: TrackedOrderStatus;
  kotNumber?: string;
  kotStatus: KotReceiptStatus;
  kotGeneratedAt?: string;
  kotReceivedAt?: string;
  acceptedByStaff?: AssignedStaffInfo;
  assignedStaff: AssignedStaffInfo;
  items: TrackedOrderItem[];
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  estimatedPrepMinutes?: number;
  specialInstructions?: string;
  stageTimestamps: OrderStageTimestamps;
  latestNotificationMessage: string;
  isDemoData: boolean;
}

export type CustomerNotificationCategory =
  | 'order_placed'
  | 'accepted_by_staff'
  | 'order_accepted'
  | 'kot_sent'
  | 'preparing'
  | 'food_preparation_started'
  | 'ready_to_serve'
  | 'served'
  | 'reservation'
  | 'service_request'
  | 'account_registration'
  | 'email_verification'
  | 'mobile_verification'
  | 'booking_confirmation'
  | 'booking_cancellation'
  | 'booking_modification'
  | 'reservation_reminder'
  | 'staff_assignment'
  | 'payment_confirmation'
  | 'refund_update'
  | 'hotel_announcement';

export interface CustomerNotificationItem {
  id: string;
  category: CustomerNotificationCategory;
  title: string;
  description: string;
  restaurantName: string;
  hotelId?: string;
  reservationId?: string;
  bookingCode?: string;
  orderId?: string;
  orderNumber?: string;
  tableNumber?: string;
  notificationType?: string;
  readAt?: string | null;
  timestamp: string; // ISO string
  read: boolean;
}

export interface AssistanceRequestAction {
  type: 'call_waiter' | 'request_water' | 'request_assistance' | 'request_bill';
  label: string;
  reservationId: string;
  restaurantName: string;
  tableNumber: string;
  section: string;
  assignedStaffName: string;
}

export const TRACKED_ORDER_STEPS: Array<{
  status: TrackedOrderStatus;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    status: 'order_placed',
    label: 'Order Placed',
    shortLabel: 'Placed',
    description: 'Order submitted to your dining room',
  },
  {
    status: 'accepted_by_staff',
    label: 'Accepted by Staff',
    shortLabel: 'Accepted',
    description: 'Assigned server confirmed your dishes',
  },
  {
    status: 'kot_sent',
    label: 'KOT Sent to Kitchen',
    shortLabel: 'KOT Sent',
    description: 'Kitchen Order Ticket forwarded to chefs',
  },
  {
    status: 'preparing',
    label: 'Preparing',
    shortLabel: 'Preparing',
    description: 'Chefs are freshly crafting your courses',
  },
  {
    status: 'ready_to_serve',
    label: 'Ready to Serve',
    shortLabel: 'Ready',
    description: 'Plated at the pass for table delivery',
  },
  {
    status: 'served',
    label: 'Served',
    shortLabel: 'Served',
    description: 'Delivered to your table — enjoy your meal',
  },
];
