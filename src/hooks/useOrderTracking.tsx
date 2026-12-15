import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEMO_FLOOR_TABLES,
  DEMO_SERVICE_REQUESTS,
  DEMO_STAFF,
  type DemoFloorTable,
  type DemoReservation,
  type DemoServiceRequest,
  type FloorTableCategory,
  type FloorTableStatus,
} from '../data/indianDemoData';
import { mockPlatformService } from '../services/mockPlatformService';
import {
  buildGeneralNotification,
  buildOrderNotification,
  countUnreadNotifications,
} from '../services/notifications/notificationService';
import {
  applyKotStatusUpdate,
  buildSeedNotifications,
  buildSeedTrackedOrders,
  createTrackedFoodOrder,
  getInitials,
  toggleOrderItemPrepStatus,
  transitionOrderStatus,
  type CreateOrderInput,
} from '../services/orders/orderService';
import type {
  AssistanceRequestAction,
  AssignedStaffInfo,
  CustomerNotificationItem,
  KotReceiptStatus,
  TrackedFoodOrder,
  TrackedOrderStatus,
} from '../types/order';

const ORDERS_STORAGE_KEY = 'restora_tracked_orders_v1';
const NOTIFS_STORAGE_KEY = 'restora_customer_notifs_v1';
const REQUESTS_STORAGE_KEY = 'restora_service_requests_v1';
const TABLES_STORAGE_KEY = 'restora_floor_tables_v3';

interface OrderTrackingContextValue {
  bookings: DemoReservation[];
  tables: DemoFloorTable[];
  orders: TrackedFoodOrder[];
  notifications: CustomerNotificationItem[];
  unreadCount: number;
  serviceRequests: DemoServiceRequest[];
  activeStaffId: string;
  activeStaff: AssignedStaffInfo;
  setActiveStaffId: (staffId: string) => void;
  addBooking: (booking: DemoReservation) => void;
  cancelBooking: (reservationId: string) => void;
  modifyBooking: (
    reservationId: string,
    patch: Partial<
      Pick<
        DemoReservation,
        'date' | 'time' | 'partySize' | 'specialRequests' | 'seatingPreference' | 'occasion'
      >
    >
  ) => void;
  updateBookingStatus: (reservationId: string, status: DemoReservation['status']) => void;
  updateTableStatus: (tableId: string, status: FloorTableStatus, unavailableReason?: string) => void;
  updateTableCategory: (tableId: string, tableCategory: FloorTableCategory) => void;
  moveTablePosition: (tableId: string, x: number, y: number) => void;
  rotateTableQr: (tableId: string) => void;
  assignTableWaiter: (tableId: string, waiterName: string) => void;
  getOrderForReservation: (reservationId: string) => TrackedFoodOrder | undefined;
  placeFoodOrder: (input: Omit<CreateOrderInput, 'existingOrders'>) => TrackedFoodOrder;
  updateOrderStatus: (
    orderId: string,
    nextStatus: TrackedOrderStatus,
    staffOverride?: AssignedStaffInfo
  ) => void;
  updateKotStatus: (
    orderId: string,
    kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>
  ) => void;
  cycleItemPrepStatus: (orderId: string, itemId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  clearNotification: (notificationId: string) => void;
  pushNotification: (input: {
    title: string;
    description: string;
    restaurantName?: string;
    reservationId?: string;
    bookingCode?: string;
    tableNumber?: string;
  }) => void;
  sendAssistanceRequest: (action: AssistanceRequestAction) => void;
  updateServiceRequestStatus: (requestId: string, status: DemoServiceRequest['status']) => void;
}

const OrderTrackingContext = createContext<OrderTrackingContextValue | null>(null);

function loadStoredOrders(): TrackedFoodOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TrackedFoodOrder[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to seed
  }
  return buildSeedTrackedOrders();
}

function loadStoredTables(): DemoFloorTable[] {
  try {
    const raw = window.localStorage.getItem(TABLES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoFloorTable[];
      if (Array.isArray(parsed) && parsed.length >= DEMO_FLOOR_TABLES.length) {
        return parsed.map((t) => {
          const fallback = DEMO_FLOOR_TABLES.find((d) => d.id === t.id);
          return {
            ...fallback,
            ...t,
            tableCategory: t.tableCategory ?? fallback?.tableCategory ?? 'four_seater',
            seatingNotes: t.seatingNotes ?? fallback?.seatingNotes ?? '',
          };
        });
      }
    }
  } catch {
    // fallback to seed
  }
  return DEMO_FLOOR_TABLES;
}

function loadStoredNotifications(seedOrders: TrackedFoodOrder[]): CustomerNotificationItem[] {
  try {
    const raw = window.localStorage.getItem(NOTIFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomerNotificationItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to seed
  }
  return buildSeedNotifications(seedOrders);
}

function loadStoredServiceRequests(): DemoServiceRequest[] {
  try {
    const raw = window.localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoServiceRequest[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback
  }
  return DEMO_SERVICE_REQUESTS;
}

export const OrderTrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bookings, setBookings] = useState<DemoReservation[]>(() =>
    mockPlatformService.getDemoBookings()
  );
  const [tables, setTables] = useState<DemoFloorTable[]>(() => loadStoredTables());
  const [orders, setOrders] = useState<TrackedFoodOrder[]>(() => loadStoredOrders());
  const [notifications, setNotifications] = useState<CustomerNotificationItem[]>(() =>
    loadStoredNotifications(loadStoredOrders())
  );
  const [serviceRequests, setServiceRequests] = useState<DemoServiceRequest[]>(() =>
    loadStoredServiceRequests()
  );
  const [activeStaffId, setActiveStaffId] = useState<string>(DEMO_STAFF[0]?.id ?? 'st-1');

  useEffect(() => {
    try {
      window.localStorage.setItem(TABLES_STORAGE_KEY, JSON.stringify(tables));
    } catch {
      // ignore storage quota errors
    }
  }, [tables]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(serviceRequests));
    } catch {
      // ignore
    }
  }, [serviceRequests]);

  const activeStaff = useMemo<AssignedStaffInfo>(() => {
    const found = DEMO_STAFF.find((s) => s.id === activeStaffId) ?? DEMO_STAFF[0];
    return {
      id: found.id,
      name: found.fullName,
      role:
        found.role === 'waiter'
          ? 'Senior Floor Captain'
          : found.role === 'host'
          ? 'Dining Host'
          : 'Kitchen Lead',
      shift: found.shift,
      initials: getInitials(found.fullName),
    };
  }, [activeStaffId]);

  const unreadCount = useMemo(
    () => countUnreadNotifications(notifications),
    [notifications]
  );

  const updateTableStatus = useCallback(
    (tableId: string, status: FloorTableStatus, unavailableReason?: string) => {
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status,
                unavailableReason:
                  status === 'unavailable'
                    ? unavailableReason ?? t.unavailableReason ?? 'Temporarily held by host desk'
                    : undefined,
              }
            : t
        )
      );
    },
    []
  );

  const updateTableCategory = useCallback(
    (tableId: string, tableCategory: FloorTableCategory) => {
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, tableCategory } : t))
      );
    },
    []
  );

  const moveTablePosition = useCallback((tableId: string, x: number, y: number) => {
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, x, y } : t)));
  }, []);

  const rotateTableQr = useCallback((tableId: string) => {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? { ...t, qrToken: `demo-${t.tableNumber.toLowerCase()}-${Date.now().toString().slice(-4)}` }
          : t
      )
    );
  }, []);

  const assignTableWaiter = useCallback((tableId: string, waiterName: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, assignedWaiter: waiterName } : t))
    );
  }, []);

  const addBooking = useCallback((booking: DemoReservation) => {
    const next = mockPlatformService.addDemoBooking(booking);
    setBookings(next);
    // Synchronize table status to 'reserved' across Customer, Owner, and Staff floor plans
    setTables((prev) =>
      prev.map((t) =>
        t.tableNumber === booking.tableNumber ? { ...t, status: 'reserved' } : t
      )
    );
    setNotifications((prev) => [
      buildGeneralNotification({
        category: 'reservation',
        title: 'Reservation Confirmed',
        description: `Table ${booking.tableNumber} (${booking.section}) reserved for ${booking.partySize} guests on ${booking.date} at ${booking.time}.`,
        restaurantName: booking.restaurantName,
        reservationId: booking.id,
        bookingCode: booking.bookingCode,
        tableNumber: booking.tableNumber,
      }),
      ...prev,
    ]);
  }, []);

  const updateBookingStatus = useCallback(
    (reservationId: string, status: DemoReservation['status']) => {
      const target = bookings.find((b) => b.id === reservationId);
      const next = mockPlatformService.updateDemoBookingStatus(reservationId, status);
      setBookings(next);
      if (target) {
        if (status === 'cancelled' || status === 'completed') {
          setTables((prev) =>
            prev.map((t) =>
              t.tableNumber === target.tableNumber && t.status === 'reserved'
                ? { ...t, status: 'available' }
                : t
            )
          );
        } else if (status === 'confirmed') {
          setTables((prev) =>
            prev.map((t) =>
              t.tableNumber === target.tableNumber ? { ...t, status: 'reserved' } : t
            )
          );
        }
      }
    },
    [bookings]
  );

  const modifyBooking = useCallback(
    (
      reservationId: string,
      patch: Partial<
        Pick<
          DemoReservation,
          'date' | 'time' | 'partySize' | 'specialRequests' | 'seatingPreference' | 'occasion'
        >
      >
    ) => {
      const target = bookings.find((b) => b.id === reservationId);
      const stamp = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const existingHistory = target?.historyLog ?? (
        target
          ? [
              {
                label: `Reservation ${target.bookingCode} created for ${target.partySize} guests (${target.tableNumber})`,
                timestamp: `${target.date} · Confirmed`,
              },
            ]
          : []
      );
      const nextHistory = [
        ...existingHistory,
        {
          label: `Modified to ${patch.date ?? target?.date ?? ''} · ${patch.time ?? target?.time ?? ''} · ${patch.partySize ?? target?.partySize ?? 2} guests${patch.seatingPreference ? ` (${patch.seatingPreference})` : ''}`,
          timestamp: `Updated ${stamp}`,
        },
      ];
      const next = mockPlatformService.modifyDemoBooking(reservationId, {
        ...patch,
        historyLog: nextHistory,
      });
      setBookings(next);
      if (target) {
        setNotifications((prev) => [
          buildGeneralNotification({
            category: 'reservation',
            title: 'Reservation Modified',
            description: `Updated ${target.bookingCode}: ${patch.date ?? target.date} at ${patch.time ?? target.time} for ${patch.partySize ?? target.partySize} guests.`,
            restaurantName: target.restaurantName,
            reservationId: target.id,
            bookingCode: target.bookingCode,
            tableNumber: target.tableNumber,
          }),
          ...prev,
        ]);
      }
    },
    [bookings]
  );

  const cancelBooking = useCallback(
    (reservationId: string) => {
      const target = bookings.find((b) => b.id === reservationId);
      const stamp = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (target) {
        const existingHistory = target.historyLog ?? [
          {
            label: `Reservation ${target.bookingCode} created for ${target.partySize} guests (${target.tableNumber})`,
            timestamp: `${target.date} · Booking Requested`,
          },
        ];
        mockPlatformService.modifyDemoBooking(reservationId, {
          historyLog: [
            ...existingHistory,
            {
              label: `Reservation cancelled · Table ${target.tableNumber} released`,
              timestamp: `Cancelled ${stamp}`,
            },
          ],
        });
      }
      updateBookingStatus(reservationId, 'cancelled');
      if (target) {
        setNotifications((prev) => [
          buildGeneralNotification({
            category: 'reservation',
            title: 'Reservation Cancelled',
            description: `Booking ${target.bookingCode} for Table ${target.tableNumber} has been cancelled.`,
            restaurantName: target.restaurantName,
            reservationId: target.id,
            bookingCode: target.bookingCode,
            tableNumber: target.tableNumber,
          }),
          ...prev,
        ]);
      }
    },
    [bookings, updateBookingStatus]
  );

  const getOrderForReservation = useCallback(
    (reservationId: string) => orders.find((o) => o.reservationId === reservationId),
    [orders]
  );

  const placeFoodOrder = useCallback(
    (input: Omit<CreateOrderInput, 'existingOrders'>): TrackedFoodOrder => {
      // Assign newly created customer orders to active staff (Rohan Nair by default) if not specified,
      // so the complete Staff -> Kitchen -> Customer demo loop works immediately across portals.
      const created = createTrackedFoodOrder({
        ...input,
        assignedStaff: input.assignedStaff ?? activeStaff,
        existingOrders: orders,
      });
      setOrders((prev) => [created, ...prev]);
      setNotifications((prev) => [
        buildOrderNotification(created, 'order_placed', created.placedAt),
        ...prev,
      ]);
      return created;
    },
    [activeStaff, orders]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: TrackedOrderStatus, staffOverride?: AssignedStaffInfo) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: TrackedFoodOrder | null = null;

      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          updatedOrder = transitionOrderStatus(order, nextStatus, {
            staff: staffOverride ?? activeStaff,
            existingOrders: prev,
            nowIso,
          });
          return updatedOrder;
        })
      );

      if (updatedOrder) {
        const finalOrder = updatedOrder as TrackedFoodOrder;
        setNotifications((prev) => [
          buildOrderNotification(finalOrder, nextStatus, nowIso),
          ...prev,
        ]);
      }
    },
    [activeStaff]
  );

  const updateKotStatus = useCallback(
    (orderId: string, kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>) => {
      const nowIso = new Date().toISOString();
      let updatedOrder: TrackedFoodOrder | null = null;
      let statusChanged = false;

      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const result = applyKotStatusUpdate(order, kotStatus, nowIso);
          updatedOrder = result.updated;
          statusChanged = result.statusChanged;
          return result.updated;
        })
      );

      if (updatedOrder) {
        const finalOrder = updatedOrder as TrackedFoodOrder;
        if (kotStatus === 'received' && !statusChanged) {
          setNotifications((prev) => [
            buildGeneralNotification({
              category: 'kot_sent',
              title: `Kitchen Received ${finalOrder.kotNumber ?? 'KOT'}`,
              description: `The kitchen team acknowledged ticket ${finalOrder.kotNumber ?? ''} for Table ${finalOrder.tableNumber}.`,
              restaurantName: finalOrder.restaurantName,
              reservationId: finalOrder.reservationId,
              bookingCode: finalOrder.bookingCode,
              orderId: finalOrder.id,
              orderNumber: finalOrder.orderNumber,
              tableNumber: finalOrder.tableNumber,
              nowIso,
            }),
            ...prev,
          ]);
        } else {
          setNotifications((prev) => [
            buildOrderNotification(finalOrder, finalOrder.status, nowIso),
            ...prev,
          ]);
        }
      }
    },
    []
  );

  const cycleItemPrepStatus = useCallback((orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? toggleOrderItemPrepStatus(order, itemId) : order
      )
    );
  }, []);

  const markNotificationRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotification = useCallback((notificationId: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  }, []);

  const pushNotification = useCallback(
    (input: {
      title: string;
      description: string;
      restaurantName?: string;
      reservationId?: string;
      bookingCode?: string;
      tableNumber?: string;
    }) => {
      setNotifications((prev) => [
        buildGeneralNotification({
          category: 'reservation',
          title: input.title,
          description: input.description,
          restaurantName: input.restaurantName ?? 'RESTORA Dining',
          reservationId: input.reservationId,
          bookingCode: input.bookingCode,
          tableNumber: input.tableNumber,
        }),
        ...prev,
      ]);
    },
    []
  );

  const sendAssistanceRequest = useCallback((action: AssistanceRequestAction) => {
    const nowIso = new Date().toISOString();
    const newReq: DemoServiceRequest = {
      id: `sr-${Date.now()}`,
      tableNumber: action.tableNumber,
      section: action.section,
      type: action.type,
      status: 'open',
      assignedWaiter: action.assignedStaffName,
      createdAgo: 'Just now',
      note: `Requested via customer booking (${action.label})`,
    };
    setServiceRequests((prev) => [newReq, ...prev]);
    setNotifications((prev) => [
      buildGeneralNotification({
        category: 'service_request',
        title: `${action.label} Sent`,
        description: `Simulated request forwarded to ${action.assignedStaffName} for Table ${action.tableNumber}.`,
        restaurantName: action.restaurantName,
        reservationId: action.reservationId,
        tableNumber: action.tableNumber,
        nowIso,
      }),
      ...prev,
    ]);
  }, []);

  const updateServiceRequestStatus = useCallback(
    (requestId: string, status: DemoServiceRequest['status']) => {
      setServiceRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );
    },
    []
  );

  const value = useMemo<OrderTrackingContextValue>(
    () => ({
      bookings,
      tables,
      orders,
      notifications,
      unreadCount,
      serviceRequests,
      activeStaffId,
      activeStaff,
      setActiveStaffId,
      addBooking,
      cancelBooking,
      modifyBooking,
      updateBookingStatus,
      updateTableStatus,
      updateTableCategory,
      moveTablePosition,
      rotateTableQr,
      assignTableWaiter,
      getOrderForReservation,
      placeFoodOrder,
      updateOrderStatus,
      updateKotStatus,
      cycleItemPrepStatus,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotification,
      pushNotification,
      sendAssistanceRequest,
      updateServiceRequestStatus,
    }),
    [
      activeStaff,
      activeStaffId,
      addBooking,
      assignTableWaiter,
      bookings,
      cancelBooking,
      clearNotification,
      cycleItemPrepStatus,
      getOrderForReservation,
      markAllNotificationsRead,
      markNotificationRead,
      modifyBooking,
      moveTablePosition,
      notifications,
      orders,
      placeFoodOrder,
      pushNotification,
      rotateTableQr,
      sendAssistanceRequest,
      serviceRequests,
      tables,
      unreadCount,
      updateBookingStatus,
      updateKotStatus,
      updateOrderStatus,
      updateServiceRequestStatus,
      updateTableCategory,
      updateTableStatus,
    ]
  );

  return (
    <OrderTrackingContext.Provider value={value}>
      {children}
    </OrderTrackingContext.Provider>
  );
};

export function useOrderTracking(): OrderTrackingContextValue {
  const ctx = useContext(OrderTrackingContext);
  if (!ctx) {
    throw new Error('useOrderTracking must be used within OrderTrackingProvider');
  }
  return ctx;
}
