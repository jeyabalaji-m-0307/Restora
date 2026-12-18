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
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { createReservationService } from '../services/reservationService';
import { useAuth } from './useAuth';
import { dynamicBackendSync, isUuid } from '../services/dynamicBackendSync';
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
  updateBookingStatus: (
    reservationId: string,
    status: DemoReservation['status'],
    arrivalStatus?: DemoReservation['arrivalStatus']
  ) => void;
  updateTableStatus: (
    tableId: string,
    status: FloorTableStatus,
    unavailableReason?: string
  ) => Promise<boolean>;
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
  ) => Promise<boolean>;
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
  updateServiceRequestStatus: (
    requestId: string,
    status: DemoServiceRequest['status']
  ) => Promise<boolean>;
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
      : supabase
          .from('service_requests')
          .select('*, restaurant_tables(table_number, section)')
          .eq('requested_by', user.id)
          .order('created_at', { ascending: false })
          .limit(40);

    const [resOutcome, ordOutcome, notifOutcome, reqOutcome, liveTables] =
      await Promise.all([
        resQuery,
        ordQuery,
        notifQuery,
        reqQuery,
        dynamicBackendSync.fetchTables(),
      ]);

    const resRows = resOutcome.data;
    const ordRows = ordOutcome.data;
    const notifRows = notifOutcome.data;
    const reqRows = reqOutcome.data;

    if ('error' in resOutcome && resOutcome.error) {
      console.warn('[RESTORA sync] reservations query warning:', resOutcome.error.message);
    }
    if ('error' in ordOutcome && ordOutcome.error) {
      console.warn('[RESTORA sync] orders query warning:', ordOutcome.error.message);
    }
    if ('error' in notifOutcome && notifOutcome.error) {
      console.warn('[RESTORA sync] notifications query warning:', notifOutcome.error.message);
    }

    if (Array.isArray(liveTables)) {
      setTables(
        liveTables.map((t, idx) => {
          const qrRows = Array.isArray(t.qr_codes)
            ? (t.qr_codes as Array<{ token?: string; is_active?: boolean }>)
            : [];
          const activeQr = qrRows.find((q) => q.is_active) ?? qrRows[0];
          const rawStatus = String(t.status ?? 'available');
          const uiStatus: FloorTableStatus =
            rawStatus === 'inactive'
              ? 'unavailable'
              : (['available', 'reserved', 'occupied', 'cleaning', 'unavailable'].includes(rawStatus)
                  ? (rawStatus as FloorTableStatus)
                  : 'available');
          return {
            id: String(t.id),
            tableNumber: String(t.table_number ?? `T${idx + 1}`),
            name: String(t.label ?? `Table ${t.table_number ?? idx + 1}`),
            section: String(t.section ?? 'AC Hall') as DemoFloorTable['section'],
            capacity: Number(t.capacity ?? 4),
            minPartySize: 1,
            status: uiStatus,
            tableCategory: (String(t.table_category ?? 'couple') as FloorTableCategory),
            shape: 'round',
            x: Number(t.x_pos ?? 80 + (idx % 4) * 140),
            y: Number(t.y_pos ?? 80 + Math.floor(idx / 4) * 120),
            assignedWaiter: String(t.assigned_waiter_name ?? 'Unassigned'),
            seatingNotes: '',
            qrToken: activeQr?.token ?? '',
          };
        })
      );
    }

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
            guestName: String(
              r.guest_name ??
                r.customer_name ??
                (isOperator ? 'Guest Diner' : profile?.full_name ?? 'Guest')
            ),
            guestEmail: String(r.guest_email ?? r.customer_email ?? user.email ?? ''),
            guestPhone: String(r.guest_phone ?? r.customer_phone ?? ''),
            date: String(r.reservation_date ?? ''),
            time: String(r.start_time ?? r.reservation_time ?? '').slice(0, 5),
            partySize: Number(r.party_size ?? 2),
            tableNumber: tbl.table_number ?? 'TBD',
            seatNumbers: Array.isArray(r.seat_ids) ? (r.seat_ids as string[]) : [],
            section: tbl.section ?? 'Main Dining',
            seatingPreference: r.seating_preference ? String(r.seating_preference) : '',
            occasion: r.occasion ? String(r.occasion) : undefined,
            specialRequests: r.special_requests ? String(r.special_requests) : undefined,
            status: (r.status as DemoReservation['status']) ?? 'confirmed',
            arrivalStatus: (r.arrival_status as DemoReservation['arrivalStatus']) ?? undefined,
            qrToken: String(r.confirmation_code ?? r.booking_code ?? ''),
            createdAt: String(r.created_at ?? ''),
          };
        })
      );
    }

    if (Array.isArray(ordRows)) {
      const validKotStatuses = new Set<KotReceiptStatus>([
        'not_generated',
        'generated',
        'received',
        'preparing',
        'ready_to_serve',
        'completed',
      ]);
      setOrders(
        ordRows.map((o) => {
          const rest = (o.restaurants ?? {}) as { name?: string };
          const tbl = (o.restaurant_tables ?? {}) as { table_number?: string; section?: string };
          const itemsRaw = (o.order_items ?? []) as Array<Record<string, unknown>>;
          const mappedStatus = mapDbOrderStatus(String(o.status ?? 'pending'));
          const placedAt = String(o.created_at ?? new Date().toISOString());
          const updatedIso = String(o.updated_at ?? placedAt);
          const kotGeneratedAt = o.kot_generated_at ? String(o.kot_generated_at) : undefined;
          const kotReceivedAt = o.kot_received_at ? String(o.kot_received_at) : undefined;

          const rawKot = typeof o.kot_status === 'string' ? o.kot_status : '';
          const kotStatus: KotReceiptStatus = validKotStatuses.has(rawKot as KotReceiptStatus)
            ? (rawKot as KotReceiptStatus)
            : o.kot_number && mappedStatus === 'served'
            ? 'completed'
            : o.kot_number && mappedStatus === 'ready_to_serve'
            ? 'ready_to_serve'
            : o.kot_number && mappedStatus === 'preparing'
            ? 'preparing'
            : o.kot_number && mappedStatus === 'kot_sent'
            ? 'received'
            : o.kot_number
            ? 'generated'
            : 'not_generated';

          const staffIdStr = String(o.assigned_staff_id ?? 'staff-floor-team');
          const orderNum = String(o.order_number ?? o.id);
          const assignedStaff: AssignedStaffInfo = {
            id: staffIdStr,
            name: o.assigned_staff_id ? 'Assigned Floor Specialist' : 'Floor Team',
            role: 'Floor Staff',
            shift: 'Active Shift',
            initials: o.assigned_staff_id ? 'FS' : 'FT',
          };

          const stageTimestamps: TrackedFoodOrder['stageTimestamps'] = {
            order_placed: placedAt,
            ...(mappedStatus !== 'order_placed' ? { accepted_by_staff: updatedIso } : {}),
            ...(kotGeneratedAt ? { kot_sent: kotGeneratedAt } : {}),
            ...(mappedStatus === 'preparing' ||
            mappedStatus === 'ready_to_serve' ||
            mappedStatus === 'served'
              ? { preparing: kotReceivedAt ?? kotGeneratedAt ?? updatedIso }
              : {}),
            ...(mappedStatus === 'ready_to_serve' || mappedStatus === 'served'
              ? { ready_to_serve: updatedIso }
              : {}),
            ...(mappedStatus === 'served' ? { served: updatedIso } : {}),
          };

          return {
            id: String(o.id),
            orderNumber: orderNum,
            reservationId: o.reservation_id ? String(o.reservation_id) : '',
            bookingCode: '',
            restaurantId: String(o.restaurant_id),
            restaurantName: rest.name ?? 'Verified Restaurant',
            tableNumber: tbl.table_number ?? 'Walk-in',
            section: tbl.section ?? 'Dining Hall',
            customerName: String(
              o.guest_name ??
                o.customer_name ??
                (isOperator ? 'Guest Diner' : profile?.full_name ?? 'Guest')
            ),
            guestCount: Number(o.guest_count ?? 2),
            orderDate: placedAt.slice(0, 10),
            placedAt,
            status: mappedStatus,
            kotNumber: o.kot_number ? String(o.kot_number) : undefined,
            kotStatus,
            kotGeneratedAt,
            kotReceivedAt,
            assignedStaff,
            items: itemsRaw.map((it) => {
              const rawPrep = typeof it.prep_status === 'string' ? it.prep_status : null;
              const prepStatus: 'queued' | 'preparing' | 'ready' | 'served' =
                rawPrep === 'served' ||
                rawPrep === 'ready' ||
                rawPrep === 'preparing' ||
                rawPrep === 'queued'
                  ? rawPrep
                  : mappedStatus === 'served'
                  ? 'served'
                  : mappedStatus === 'ready_to_serve'
                  ? 'ready'
                  : mappedStatus === 'preparing'
                  ? 'preparing'
                  : 'queued';
              const dietaryRaw = String(it.dietary ?? 'veg');
              const dietary: 'veg' | 'non_veg' | 'vegan' =
                dietaryRaw === 'non_veg' || dietaryRaw === 'vegan' ? dietaryRaw : 'veg';
              return {
                id: String(it.id),
                dishId: String(it.menu_item_id ?? it.id),
                name: String(it.item_name ?? 'Item'),
                quantity: Number(it.quantity ?? 1),
                unitPriceInr: Number(it.unit_price_cents ?? 0) / 100,
                dietary,
                prepStatus,
              };
            }),
            subtotalInr: Number(o.subtotal_cents ?? 0) / 100,
            gstInr: Number(o.tax_cents ?? 0) / 100,
            totalInr: Number(o.total_cents ?? 0) / 100,
            specialInstructions: o.notes ? String(o.notes) : undefined,
            stageTimestamps,
            latestNotificationMessage: `${orderNum} · ${mappedStatus.replace(/_/g, ' ')}`,
            isDemoData: false,
          };
        })
      );
    }

    if (Array.isArray(notifRows)) {
      const validCategories = new Set<string>([
        'order_placed',
        'accepted_by_staff',
        'order_accepted',
        'kot_sent',
        'preparing',
        'food_preparation_started',
        'ready_to_serve',
        'served',
        'reservation',
        'service_request',
        'account_registration',
        'email_verification',
        'mobile_verification',
        'booking_confirmation',
        'booking_cancellation',
        'booking_modification',
        'reservation_reminder',
        'staff_assignment',
        'payment_confirmation',
        'refund_update',
        'hotel_announcement',
      ]);
      setNotifications(
        notifRows.map((n) => {
          const rawType = String(n.notification_type ?? n.type ?? 'reservation');
          const category = (validCategories.has(rawType) ? rawType : 'reservation') as CustomerNotificationItem['category'];
          const meta = (n.metadata ?? {}) as Record<string, unknown>;
          return {
            id: String(n.id),
            category,
            notificationType: rawType,
            title: String(n.title ?? 'RESTORA Update'),
            description: String(n.message ?? n.body ?? ''),
            restaurantName: String(meta.restaurant_name ?? 'RESTORA'),
            hotelId: n.hotel_id ? String(n.hotel_id) : undefined,
            reservationId: n.booking_id ? String(n.booking_id) : undefined,
            readAt: n.read_at ? String(n.read_at) : null,
            timestamp: String(n.created_at ?? new Date().toISOString()),
            read: Boolean(n.is_read),
          };
        })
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
      return subscribeTablesWithReconnect({
        client: supabase,
        channelName: `restora-live-ops-${user.id}-${opsChannelSuffix}`,
        tables: [
          { table: 'reservations' },
          { table: 'orders' },
          { table: 'order_items' },
          { table: 'restaurant_tables' },
          { table: 'service_requests' },
          { table: 'table_assignments' },
          { table: 'booking_events' },
          { table: 'notifications', filter: `user_id=eq.${user.id}` },
        ],
        onSync: () => {
          void syncLiveOperationsFromSupabase();
        },
      });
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

  const pushSyncError = useCallback((actionTitle: string, errorMessage?: string | null) => {
    const cleanReason =
      errorMessage && errorMessage.trim().length > 0
        ? errorMessage
        : 'Backend synchronization failed. Your previous state was restored.';
    console.warn(`[RESTORA sync] ${actionTitle}: ${cleanReason}`);
    setNotifications((prev) => [
      buildGeneralNotification({
        category: 'service_request',
        title: actionTitle,
        description: cleanReason,
        restaurantName: 'RESTORA System',
      }),
      ...prev,
    ]);
  }, []);

  const updateTableStatus = useCallback(
    async (
      tableId: string,
      status: FloorTableStatus,
      unavailableReason?: string
    ): Promise<boolean> => {
      const prevTables = tables;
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
      if (!demoAllowed && isUuid(tableId)) {
        const dbStatus =
          status === 'cleaning' || status === 'unavailable' ? 'inactive' : status;
        try {
          const { error } = await dynamicBackendSync.updateTableFields(tableId, { status: dbStatus });
          if (error) {
            setTables(prevTables);
            pushSyncError('Table status not saved', error);
            return false;
          }
        } catch (err: unknown) {
          setTables(prevTables);
          pushSyncError(
            'Table status not saved',
            err instanceof Error ? err.message : 'Unable to reach Supabase.'
          );
          return false;
        }
      }
      return true;
    },
    [demoAllowed, pushSyncError, tables]
  );

  const updateTableCategory = useCallback(
    (tableId: string, tableCategory: FloorTableCategory) => {
      const prevTables = tables;
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, tableCategory } : t))
      );
      if (!demoAllowed && isUuid(tableId)) {
        void dynamicBackendSync
          .updateTableFields(tableId, { table_category: tableCategory })
          .then(({ error }) => {
            if (error) {
              setTables(prevTables);
              pushSyncError('Table category not saved', error);
            }
          })
          .catch((err: unknown) => {
            setTables(prevTables);
            pushSyncError(
              'Table category not saved',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [demoAllowed, pushSyncError, tables]
  );

  const moveTablePosition = useCallback(
    (tableId: string, x: number, y: number) => {
      const prevTables = tables;
      setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, x, y } : t)));
      if (!demoAllowed && isUuid(tableId)) {
        void dynamicBackendSync
          .updateTableFields(tableId, {
            x_pos: Math.round(x),
            y_pos: Math.round(y),
          })
          .then(({ error }) => {
            if (error) {
              setTables(prevTables);
              pushSyncError('Floor layout position not saved', error);
            }
          })
          .catch((err: unknown) => {
            setTables(prevTables);
            pushSyncError(
              'Floor layout position not saved',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [demoAllowed, pushSyncError, tables]
  );

  const rotateTableQr = useCallback(
    (tableId: string) => {
      const prevTables = tables;
      if (!demoAllowed && supabase && isUuid(tableId)) {
        void supabase
          .rpc('generate_table_qr_token', { p_table_id: tableId })
          .then(({ error }) => {
            if (error) {
              setTables(prevTables);
              pushSyncError('QR token rotation failed', error.message);
              return;
            }
            void syncLiveOperationsFromSupabase();
          }, (err: unknown) => {
            setTables(prevTables);
            pushSyncError(
              'QR token rotation failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
        return;
      }
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? { ...t, qrToken: `demo-${t.tableNumber.toLowerCase()}-${Date.now().toString().slice(-4)}` }
            : t
        )
      );
    },
    [demoAllowed, pushSyncError, syncLiveOperationsFromSupabase, tables]
  );

  const assignTableWaiter = useCallback(
    (tableId: string, waiterName: string) => {
      const prevTables = tables;
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, assignedWaiter: waiterName } : t))
      );
      if (!demoAllowed && isUuid(tableId)) {
        void dynamicBackendSync
          .updateTableFields(tableId, { assigned_waiter_name: waiterName })
          .then(({ error }) => {
            if (error) {
              setTables(prevTables);
              pushSyncError('Waiter assignment not saved', error);
            }
          })
          .catch((err: unknown) => {
            setTables(prevTables);
            pushSyncError(
              'Waiter assignment not saved',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [demoAllowed, pushSyncError, tables]
  );

  const addBooking = useCallback((booking: DemoReservation) => {
    const next = demoAllowed
      ? mockPlatformService.addDemoBooking(booking)
      : [booking, ...bookings.filter((b) => b.id !== booking.id)];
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
  }, [bookings, demoAllowed]);

  const applyBookingStatusLocally = useCallback(
    (
      reservationId: string,
      status: DemoReservation['status'],
      arrivalStatus?: DemoReservation['arrivalStatus']
    ) => {
      const target = bookings.find((b) => b.id === reservationId);
      const next = demoAllowed
        ? mockPlatformService.updateDemoBookingStatus(reservationId, status)
        : bookings.map((b) =>
            b.id === reservationId
              ? { ...b, status, ...(arrivalStatus ? { arrivalStatus } : {}) }
              : b
          );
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
    [bookings, demoAllowed]
  );

  const updateBookingStatus = useCallback(
    (
      reservationId: string,
      status: DemoReservation['status'],
      arrivalStatus?: DemoReservation['arrivalStatus']
    ) => {
      const prevBookings = bookings;
      const prevTables = tables;
      applyBookingStatusLocally(reservationId, status, arrivalStatus);

      if (!demoAllowed && supabase && isUuid(reservationId)) {
        void supabase
          .from('reservations')
          .update({
            status,
            ...(arrivalStatus ? { arrival_status: arrivalStatus } : {}),
          })
          .eq('id', reservationId)
          .then(({ error }) => {
            if (error) {
              setBookings(prevBookings);
              setTables(prevTables);
              pushSyncError('Booking status update failed', error.message);
              return;
            }
            void syncLiveOperationsFromSupabase();
          }, (err: unknown) => {
            setBookings(prevBookings);
            setTables(prevTables);
            pushSyncError(
              'Booking status update failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [applyBookingStatusLocally, bookings, demoAllowed, pushSyncError, syncLiveOperationsFromSupabase, tables]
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
      const prevBookings = bookings;
      const prevNotifs = notifications;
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
      const next = demoAllowed
        ? mockPlatformService.modifyDemoBooking(reservationId, {
            ...patch,
            historyLog: nextHistory,
          })
        : bookings.map((b) =>
            b.id === reservationId ? { ...b, ...patch, historyLog: nextHistory } : b
          );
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

      if (!demoAllowed && supabase && isUuid(reservationId)) {
        const svc = createReservationService(supabase);
        void svc
          .modifyReservation({
            reservationId,
            reservationDate: patch.date ?? target?.date ?? new Date().toISOString().slice(0, 10),
            startTime: patch.time ?? target?.time ?? '19:30',
            partySize: patch.partySize ?? target?.partySize ?? 2,
            specialRequests: patch.specialRequests,
          })
          .then((res) => {
            if (res.error) {
              setBookings(prevBookings);
              setNotifications(prevNotifs);
              pushSyncError('Reservation modification failed', res.error);
              return;
            }
            void syncLiveOperationsFromSupabase();
          })
          .catch((err: unknown) => {
            setBookings(prevBookings);
            setNotifications(prevNotifs);
            pushSyncError(
              'Reservation modification failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [bookings, demoAllowed, notifications, pushSyncError, syncLiveOperationsFromSupabase]
  );

  const cancelBooking = useCallback(
    (reservationId: string) => {
      const prevBookings = bookings;
      const prevTables = tables;
      const prevNotifs = notifications;
      const target = bookings.find((b) => b.id === reservationId);
      const stamp = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (target && demoAllowed) {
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
      applyBookingStatusLocally(reservationId, 'cancelled');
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

      if (!demoAllowed && supabase && isUuid(reservationId)) {
        const svc = createReservationService(supabase);
        void svc
          .cancelReservation(reservationId, 'Cancelled by customer')
          .then((res) => {
            if (res.error) {
              setBookings(prevBookings);
              setTables(prevTables);
              setNotifications(prevNotifs);
              pushSyncError('Reservation cancellation failed', res.error);
              return;
            }
            void syncLiveOperationsFromSupabase();
          })
          .catch((err: unknown) => {
            setBookings(prevBookings);
            setTables(prevTables);
            setNotifications(prevNotifs);
            pushSyncError(
              'Reservation cancellation failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [
      applyBookingStatusLocally,
      bookings,
      demoAllowed,
      notifications,
      pushSyncError,
      syncLiveOperationsFromSupabase,
      tables,
    ]
  );

  const getOrderForReservation = useCallback(
    (reservationId: string) => orders.find((o) => o.reservationId === reservationId),
    [orders]
  );

  const placeFoodOrder = useCallback(
    (input: Omit<CreateOrderInput, 'existingOrders'>): TrackedFoodOrder => {
      const prevOrders = orders;
      const prevNotifs = notifications;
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

      if (!demoAllowed && isUuid(input.restaurantId)) {
        const matchedTable = tables.find(
          (t) => t.tableNumber.toLowerCase() === input.tableNumber.toLowerCase()
        );
        void dynamicBackendSync
          .createDirectOrder({
            restaurantId: input.restaurantId,
            tableId: matchedTable?.id ?? null,
            reservationId: isUuid(input.reservationId) ? input.reservationId : null,
            customerProfileId: user?.id ?? null,
            guestName: input.customerName,
            notes: input.specialInstructions,
            items: input.items.map((it) => ({
              dishId: it.dishId,
              name: it.name,
              quantity: it.quantity,
              unitPriceInr: it.unitPriceInr,
            })),
          })
          .then(({ error }) => {
            if (error) {
              setOrders(prevOrders);
              setNotifications(prevNotifs);
              pushSyncError('Order submission failed', error);
              return;
            }
            void syncLiveOperationsFromSupabase();
          })
          .catch((err: unknown) => {
            setOrders(prevOrders);
            setNotifications(prevNotifs);
            pushSyncError(
              'Order submission failed',
              err instanceof Error ? err.message : 'Unable to submit order to Supabase.'
            );
          });
      }
      return created;
    },
    [
      activeStaff,
      demoAllowed,
      notifications,
      orders,
      pushSyncError,
      syncLiveOperationsFromSupabase,
      tables,
      user?.id,
    ]
  );

  const updateOrderStatus = useCallback(
    async (
      orderId: string,
      nextStatus: TrackedOrderStatus,
      staffOverride?: AssignedStaffInfo
    ): Promise<boolean> => {
      const prevOrders = orders;
      const prevNotifs = notifications;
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

      if (!demoAllowed && supabase && isUuid(orderId)) {
        try {
          const { error } = await supabase.rpc('advance_order_kot_status', {
            p_order_id: orderId,
            p_next_status: mapUiToDbOrderStatus(nextStatus),
          });
          if (error) {
            setOrders(prevOrders);
            setNotifications(prevNotifs);
            pushSyncError('Order status update failed', error.message);
            return false;
          }
          void syncLiveOperationsFromSupabase();
        } catch (err: unknown) {
          setOrders(prevOrders);
          setNotifications(prevNotifs);
          pushSyncError(
            'Order status update failed',
            err instanceof Error ? err.message : 'Unable to reach Supabase.'
          );
          return false;
        }
      }
      return true;
    },
    [activeStaff, demoAllowed, notifications, orders, pushSyncError, syncLiveOperationsFromSupabase]
  );

  const updateKotStatus = useCallback(
    (orderId: string, kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>) => {
      const prevOrders = orders;
      const prevNotifs = notifications;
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

      if (!demoAllowed && supabase && isUuid(orderId)) {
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
          .then(({ error }) => {
            if (error) {
              setOrders(prevOrders);
              setNotifications(prevNotifs);
              pushSyncError('KOT status update failed', error.message);
              return;
            }
            void syncLiveOperationsFromSupabase();
          }, (err: unknown) => {
            setOrders(prevOrders);
            setNotifications(prevNotifs);
            pushSyncError(
              'KOT status update failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [demoAllowed, notifications, orders, pushSyncError, syncLiveOperationsFromSupabase]
  );

  const cycleItemPrepStatus = useCallback(
    (orderId: string, itemId: string) => {
      const prevOrders = orders;
      let nextItemStatus: string | null = null;
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const updated = toggleOrderItemPrepStatus(order, itemId);
          nextItemStatus = updated.items.find((i) => i.id === itemId)?.prepStatus ?? null;
          return updated;
        })
      );
      if (!demoAllowed && isUuid(itemId) && nextItemStatus) {
        void dynamicBackendSync
          .updateOrderItemPrepStatus(itemId, nextItemStatus)
          .then(({ error }) => {
            if (error) {
              setOrders(prevOrders);
              pushSyncError('Dish prep update failed', error);
            }
          })
          .catch((err: unknown) => {
            setOrders(prevOrders);
            pushSyncError(
              'Dish prep update failed',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [demoAllowed, orders, pushSyncError]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      const nowIso = new Date().toISOString();
      const prevNotifs = notifications;
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true, readAt: nowIso } : n))
      );
      if (!demoAllowed && supabase && isUuid(notificationId)) {
        void supabase
          .from('notifications')
          .update({ is_read: true, read_at: nowIso })
          .eq('id', notificationId)
          .then(({ error }) => {
            if (error) {
              setNotifications(prevNotifs);
              console.warn('[RESTORA sync] markNotificationRead failed:', error.message);
            }
          });
      }
    },
    [demoAllowed, notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    const nowIso = new Date().toISOString();
    const prevNotifs = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true, readAt: nowIso })));
    if (!demoAllowed && supabase && user?.id) {
      void supabase
        .from('notifications')
        .update({ is_read: true, read_at: nowIso })
        .eq('user_id', user.id)
        .eq('is_read', false)
        .then(({ error }) => {
          if (error) {
            setNotifications(prevNotifs);
            pushSyncError('Could not mark notifications read', error.message);
          }
        });
    }
  }, [demoAllowed, notifications, pushSyncError, user?.id]);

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

  const sendAssistanceRequest = useCallback(
    (action: AssistanceRequestAction) => {
      const prevRequests = serviceRequests;
      const prevNotifs = notifications;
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
          description: demoAllowed
            ? `Simulated request forwarded to ${action.assignedStaffName} for Table ${action.tableNumber}.`
            : `Service request sent to ${action.assignedStaffName} for Table ${action.tableNumber}.`,
          restaurantName: action.restaurantName,
          reservationId: action.reservationId,
          tableNumber: action.tableNumber,
          nowIso,
        }),
        ...prev,
      ]);

      if (!demoAllowed) {
        const matchedTable = tables.find(
          (t) => t.tableNumber.toLowerCase() === action.tableNumber.toLowerCase()
        );
        const matchedBooking = bookings.find((b) => b.id === action.reservationId);
        const mappedReqType:
          | 'call_waiter'
          | 'request_water'
          | 'request_bill'
          | 'request_assistance' =
          action.type === 'request_water'
            ? 'request_water'
            : action.type === 'request_bill'
            ? 'request_bill'
            : action.type === 'request_assistance'
            ? 'request_assistance'
            : 'call_waiter';
        void dynamicBackendSync
          .createServiceRequest({
            restaurantId: matchedBooking?.restaurantId ?? null,
            tableId: matchedTable?.id ?? null,
            requestType: mappedReqType,
            notes: `Requested via customer booking (${action.label})`,
          })
          .then(({ error }) => {
            if (error) {
              setServiceRequests(prevRequests);
              setNotifications(prevNotifs);
              pushSyncError('Service request not sent', error);
              return;
            }
            void syncLiveOperationsFromSupabase();
          })
          .catch((err: unknown) => {
            setServiceRequests(prevRequests);
            setNotifications(prevNotifs);
            pushSyncError(
              'Service request not sent',
              err instanceof Error ? err.message : 'Unable to reach Supabase.'
            );
          });
      }
    },
    [
      bookings,
      demoAllowed,
      notifications,
      pushSyncError,
      serviceRequests,
      syncLiveOperationsFromSupabase,
      tables,
    ]
  );

  const updateServiceRequestStatus = useCallback(
    async (requestId: string, status: DemoServiceRequest['status']): Promise<boolean> => {
      const prevRequests = serviceRequests;
      setServiceRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status } : r))
      );
      if (!demoAllowed && supabase && isUuid(requestId)) {
        try {
          const { error } = await supabase
            .from('service_requests')
            .update({ status })
            .eq('id', requestId);
          if (error) {
            setServiceRequests(prevRequests);
            pushSyncError('Service request status failed', error.message);
            return false;
          }
        } catch (err: unknown) {
          setServiceRequests(prevRequests);
          pushSyncError(
            'Service request status failed',
            err instanceof Error ? err.message : 'Unable to reach Supabase.'
          );
          return false;
        }
      }
      return true;
    },
    [demoAllowed, pushSyncError, serviceRequests]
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
