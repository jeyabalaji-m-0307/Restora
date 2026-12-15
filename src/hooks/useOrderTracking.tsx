import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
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
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { createReservationService } from '../services/reservationService';
import { useAuth } from './useAuth';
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
  if (!isDemoModeEnabled()) return [];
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
  if (!isDemoModeEnabled()) return [];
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
  if (!isDemoModeEnabled()) return [];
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
  if (!isDemoModeEnabled()) return [];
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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

function mapDbOrderStatus(dbStatus: string): TrackedOrderStatus {
  switch (dbStatus) {
    case 'accepted':
    case 'confirmed':
      return 'accepted_by_staff';
    case 'kot_sent':
      return 'kot_sent';
    case 'preparing':
      return 'preparing';
    case 'ready':
      return 'ready_to_serve';
    case 'served':
    case 'completed':
      return 'served';
    default:
      return 'order_placed';
  }
}

function mapUiToDbOrderStatus(uiStatus: TrackedOrderStatus): string {
  switch (uiStatus) {
    case 'accepted_by_staff':
      return 'accepted';
    case 'kot_sent':
      return 'kot_sent';
    case 'preparing':
      return 'preparing';
    case 'ready_to_serve':
      return 'ready';
    case 'served':
      return 'served';
    default:
      return 'pending';
  }
}

export const OrderTrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const opsChannelSuffix = useId().replace(/:/g, '');

  const [bookings, setBookings] = useState<DemoReservation[]>(() =>
    demoAllowed ? mockPlatformService.getDemoBookings() : []
  );
  const [tables, setTables] = useState<DemoFloorTable[]>(() => loadStoredTables());
  const [orders, setOrders] = useState<TrackedFoodOrder[]>(() => loadStoredOrders());
  const [notifications, setNotifications] = useState<CustomerNotificationItem[]>(() =>
    loadStoredNotifications(demoAllowed ? loadStoredOrders() : [])
  );
  const [serviceRequests, setServiceRequests] = useState<DemoServiceRequest[]>(() =>
    loadStoredServiceRequests()
  );
  const [activeStaffId, setActiveStaffId] = useState<string>(DEMO_STAFF[0]?.id ?? 'st-1');

  const syncLiveOperationsFromSupabase = useCallback(async () => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return;
    const role = profile?.role ?? 'customer';
    const isOperator =
      role === 'restaurant_staff' || role === 'restaurant_owner' || role === 'super_admin';

    const resQuery = isOperator
      ? supabase
          .from('reservations')
          .select('*, restaurants(name, city, cover_image_url), restaurant_tables(table_number, section, capacity)')
          .order('reservation_date', { ascending: false })
          .limit(60)
      : supabase
          .from('reservations')
          .select('*, restaurants(name, city, cover_image_url), restaurant_tables(table_number, section, capacity)')
          .eq('customer_profile_id', user.id)
          .order('reservation_date', { ascending: false })
          .limit(60);

    const ordQuery = isOperator
      ? supabase
          .from('orders')
          .select('*, restaurants(name), restaurant_tables(table_number, section), order_items(*)')
          .order('created_at', { ascending: false })
          .limit(60)
      : supabase
          .from('orders')
          .select('*, restaurants(name), restaurant_tables(table_number, section), order_items(*)')
          .eq('customer_profile_id', user.id)
          .order('created_at', { ascending: false })
          .limit(60);

    const notifQuery = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(40);

    const reqQuery = isOperator
      ? supabase
          .from('service_requests')
          .select('*, restaurant_tables(table_number, section)')
          .order('created_at', { ascending: false })
          .limit(40)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> });

    const [{ data: resRows }, { data: ordRows }, { data: notifRows }, { data: reqRows }] =
      await Promise.all([resQuery, ordQuery, notifQuery, reqQuery]);

    if (Array.isArray(resRows)) {
      setBookings(
        resRows.map((r) => {
          const rest = (r.restaurants ?? {}) as { name?: string; city?: string; cover_image_url?: string };
          const tbl = (r.restaurant_tables ?? {}) as { table_number?: string; section?: string };
          return {
            id: String(r.id),
            bookingCode: String(r.confirmation_code ?? r.booking_code ?? ''),
            restaurantId: String(r.restaurant_id),
            restaurantName: rest.name ?? 'Verified Restaurant',
            restaurantImage: rest.cover_image_url ?? '',
            city: rest.city ?? '',
            guestName: String(r.guest_name ?? r.customer_name ?? profile?.full_name ?? 'Guest'),
            guestEmail: String(r.guest_email ?? r.customer_email ?? user.email ?? ''),
            guestPhone: String(r.guest_phone ?? r.customer_phone ?? ''),
            date: String(r.reservation_date ?? ''),
            time: String(r.start_time ?? r.reservation_time ?? '').slice(0, 5),
            partySize: Number(r.party_size ?? 2),
            tableNumber: tbl.table_number ?? 'TBD',
            seatNumbers: Array.isArray(r.seat_ids) ? (r.seat_ids as string[]) : [],
            section: tbl.section ?? 'Main Dining',
            seatingPreference: '',
            specialRequests: r.special_requests ? String(r.special_requests) : undefined,
            status: (r.status as DemoReservation['status']) ?? 'confirmed',
            qrToken: String(r.confirmation_code ?? r.booking_code ?? ''),
            createdAt: String(r.created_at ?? ''),
          };
        })
      );
    }

    if (Array.isArray(ordRows)) {
      setOrders(
        ordRows.map((o) => {
          const rest = (o.restaurants ?? {}) as { name?: string };
          const tbl = (o.restaurant_tables ?? {}) as { table_number?: string; section?: string };
          const itemsRaw = (o.order_items ?? []) as Array<Record<string, unknown>>;
          const mappedStatus = mapDbOrderStatus(String(o.status ?? 'pending'));
          return {
            id: String(o.id),
            orderNumber: String(o.order_number ?? o.id),
            restaurantId: String(o.restaurant_id),
            restaurantName: rest.name ?? 'Verified Restaurant',
            reservationId: o.reservation_id ? String(o.reservation_id) : undefined,
            tableNumber: tbl.table_number ?? 'Walk-in',
            section: tbl.section ?? 'Dining Hall',
            customerName: profile?.full_name ?? 'Customer',
            customerEmail: user.email ?? '',
            items: itemsRaw.map((it) => ({
              id: String(it.id),
              name: String(it.item_name ?? 'Item'),
              quantity: Number(it.quantity ?? 1),
              unitPriceInr: Number(it.unit_price_cents ?? 0) / 100,
              prepStatus:
                mappedStatus === 'ready_to_serve' || mappedStatus === 'served'
                  ? 'ready'
                  : mappedStatus === 'preparing'
                  ? 'preparing'
                  : 'queued',
            })),
            subtotalInr: Number(o.subtotal_cents ?? 0) / 100,
            taxInr: Number(o.tax_cents ?? 0) / 100,
            serviceChargeInr: Number(o.service_charge_cents ?? 0) / 100,
            totalInr: Number(o.total_cents ?? 0) / 100,
            status: mappedStatus,
            kotStatus:
              o.kot_number && mappedStatus === 'kot_sent'
                ? 'received'
                : o.kot_number
                ? 'generated'
                : 'not_generated',
            kotNumber: o.kot_number ? String(o.kot_number) : undefined,
            placedAt: String(o.created_at ?? new Date().toISOString()),
            timeline: [],
            isDemoData: false,
          } as unknown as TrackedFoodOrder;
        })
      );
    }

    if (Array.isArray(notifRows)) {
      setNotifications(
        notifRows.map((n) => ({
          id: String(n.id),
          category: 'order_placed',
          title: String(n.title ?? 'Update'),
          description: String(n.body ?? n.message ?? ''),
          restaurantName: 'RESTORA',
          timestamp: String(n.created_at ?? new Date().toISOString()),
          read: Boolean(n.is_read),
        }))
      );
    }

    if (Array.isArray(reqRows)) {
      setServiceRequests(
        reqRows.map((sr) => {
          const tbl = (sr.restaurant_tables ?? {}) as { table_number?: string; section?: string };
          return {
            id: String(sr.id),
            tableNumber: tbl.table_number ?? 'T01',
            section: tbl.section ?? 'Dining',
            type: (sr.request_type as DemoServiceRequest['type']) ?? 'call_waiter',
            status: (sr.status as DemoServiceRequest['status']) ?? 'open',
            assignedWaiter: 'Assigned Staff',
            createdAgo: new Date(String(sr.created_at ?? Date.now())).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            note: String(sr.notes ?? ''),
          };
        })
      );
    }
  }, [demoAllowed, profile?.full_name, profile?.role, user?.email, user?.id]);

  useEffect(() => {
    if (!demoAllowed && user?.id && isSupabaseConfigured && supabase) {
      void syncLiveOperationsFromSupabase();
      const channel = supabase
        .channel(`restora-live-ops-${user.id}-${opsChannelSuffix}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, () => {
          void syncLiveOperationsFromSupabase();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          void syncLiveOperationsFromSupabase();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, () => {
          void syncLiveOperationsFromSupabase();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
          void syncLiveOperationsFromSupabase();
        })
        .subscribe();

      return () => {
        void supabase?.removeChannel(channel);
      };
    } else if (!demoAllowed && !user?.id) {
      setBookings([]);
      setOrders([]);
      setNotifications([]);
      setServiceRequests([]);
    }
    return undefined;
  }, [demoAllowed, opsChannelSuffix, syncLiveOperationsFromSupabase, user?.id]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(TABLES_STORAGE_KEY, JSON.stringify(tables));
    } catch {
      // ignore storage quota errors
    }
  }, [demoAllowed, tables]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [demoAllowed, orders]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [demoAllowed, notifications]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(serviceRequests));
    } catch {
      // ignore
    }
  }, [demoAllowed, serviceRequests]);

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
      if (!demoAllowed && supabase && UUID_REGEX.test(reservationId)) {
        const svc = createReservationService(supabase);
        void svc.cancelReservation(reservationId, 'Cancelled by customer').then(() => {
          void syncLiveOperationsFromSupabase();
        });
      }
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
    [bookings, demoAllowed, syncLiveOperationsFromSupabase, updateBookingStatus]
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
      if (!demoAllowed && supabase && UUID_REGEX.test(orderId)) {
        void supabase
          .rpc('advance_order_kot_status', {
            p_order_id: orderId,
            p_next_status: mapUiToDbOrderStatus(nextStatus),
          })
          .then(() => syncLiveOperationsFromSupabase());
      }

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
    [activeStaff, demoAllowed, syncLiveOperationsFromSupabase]
  );

  const updateKotStatus = useCallback(
    (orderId: string, kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>) => {
      if (!demoAllowed && supabase && UUID_REGEX.test(orderId)) {
        const mapped =
          kotStatus === 'preparing'
            ? 'preparing'
            : kotStatus === 'ready_to_serve' || kotStatus === 'completed'
            ? 'ready'
            : 'kot_sent';
        void supabase
          .rpc('advance_order_kot_status', {
            p_order_id: orderId,
            p_next_status: mapped,
          })
          .then(() => syncLiveOperationsFromSupabase());
      }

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
    [demoAllowed, syncLiveOperationsFromSupabase]
  );

  const cycleItemPrepStatus = useCallback((orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? toggleOrderItemPrepStatus(order, itemId) : order
      )
    );
  }, []);

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      if (!demoAllowed && supabase && UUID_REGEX.test(notificationId)) {
        void supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
    },
    [demoAllowed]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!demoAllowed && supabase && user?.id) {
      void supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id);
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [demoAllowed, user?.id]);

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
      if (!demoAllowed && supabase && UUID_REGEX.test(requestId)) {
        void supabase.from('service_requests').update({ status }).eq('id', requestId);
      }
      setServiceRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );
    },
    [demoAllowed]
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
