import { supabase } from '../lib/supabase';
import { livePlatformService } from './livePlatformService';
import type {
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  Profile,
  Reservation,
  ReservationStatus,
  Restaurant,
  RestaurantTable,
  ServiceRequest,
  ServiceRequestStatus,
  StaffMember,
  StaffRoleType,
  TableStatus,
  UserRole,
} from '../types';

export interface OwnerOverviewStats {
  totalReservations: number;
  todayReservations: number;
  upcomingReservations: number;
  availableTables: number;
  occupiedTables: number;
  reservedTables: number;
  activeStaff: number;
  menuItems: number;
  pendingOrders: number;
  completedOrders: number;
  paidOrderCount: number;
  paidRevenueCents: number;
}

export interface AnalyticsBundle {
  reservationsByDate: Array<{ date: string; count: number; guests: number }>;
  popularItems: Array<{ name: string; quantity: number }>;
  tableUtilization: Array<{ status: string; count: number }>;
  orderStats: Array<{ status: string; count: number }>;
  paidRevenueTrend: Array<{ date: string; revenueDollars: number }>;
  hasRealPaidData: boolean;
}

export interface AdminOverviewData {
  totalRestaurants: number;
  pendingRestaurants: number;
  totalCustomers: number;
  totalStaff: number;
  restaurants: Restaurant[];
  users: Profile[];
  recentReservationsCount: number;
  recentOrdersCount: number;
}

export const portalService = {
  // ---------------- OWNER ----------------
  async getOwnerRestaurants(ownerId: string): Promise<{ data: Restaurant[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });
    return { data: (data ?? []) as Restaurant[], error: error?.message ?? null };
  },

  async registerRestaurant(
    ownerId: string,
    payload: {
      name: string;
      cuisine: string;
      city: string;
      neighborhood?: string;
      address: string;
      phone?: string;
      email?: string;
      price_tier: number;
      description?: string;
      special_offer_label?: string;
    }
  ): Promise<{ data: Restaurant | null; error: string | null }> {
    if (!supabase) return { data: null, error: 'Supabase is not configured.' };
    const slugBase = payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);
    const slug = `${slugBase || 'restaurant'}-${Math.random().toString(36).slice(2, 6)}`;

    const { data, error } = await supabase
      .from('restaurants')
      .insert({
        owner_id: ownerId,
        slug,
        name: payload.name.trim(),
        cuisine: payload.cuisine.trim(),
        city: payload.city.trim(),
        neighborhood: payload.neighborhood?.trim() || null,
        address: payload.address.trim(),
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        price_tier: payload.price_tier,
        description: payload.description?.trim() || null,
        special_offer_label: payload.special_offer_label?.trim() || null,
        status: 'pending',
      })
      .select('*')
      .single();

    return { data: (data as Restaurant) ?? null, error: error?.message ?? null };
  },

  async getOwnerStats(restaurantId: string): Promise<{ data: OwnerOverviewStats | null; error: string | null }> {
    if (!supabase) return { data: null, error: 'Supabase is not configured.' };
    const today = new Date().toISOString().slice(0, 10);

    const [resQ, tablesQ, staffQ, menuQ, ordersQ] = await Promise.all([
      supabase
        .from('reservations')
        .select('id, reservation_date, status')
        .eq('restaurant_id', restaurantId),
      supabase
        .from('restaurant_tables')
        .select('id, status, is_active')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true),
      supabase
        .from('restaurant_staff')
        .select('id')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true),
      supabase.from('menu_items').select('id').eq('restaurant_id', restaurantId),
      supabase
        .from('orders')
        .select('id, status, payment_status, total_cents')
        .eq('restaurant_id', restaurantId),
    ]);

    const firstError = resQ.error || tablesQ.error || staffQ.error || menuQ.error || ordersQ.error;
    if (firstError) return { data: null, error: firstError.message };

    const reservations = resQ.data ?? [];
    const tables = tablesQ.data ?? [];
    const orders = ordersQ.data ?? [];
    const paidOrders = orders.filter((o) => o.payment_status === 'paid');

    return {
      data: {
        totalReservations: reservations.length,
        todayReservations: reservations.filter((r) => r.reservation_date === today).length,
        upcomingReservations: reservations.filter(
          (r) => r.reservation_date >= today && (r.status === 'pending' || r.status === 'confirmed')
        ).length,
        availableTables: tables.filter((t) => t.status === 'available').length,
        occupiedTables: tables.filter((t) => t.status === 'occupied').length,
        reservedTables: tables.filter((t) => t.status === 'reserved').length,
        activeStaff: (staffQ.data ?? []).length,
        menuItems: (menuQ.data ?? []).length,
        pendingOrders: orders.filter(
          (o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'preparing'
        ).length,
        completedOrders: orders.filter((o) => o.status === 'served').length,
        paidOrderCount: paidOrders.length,
        paidRevenueCents: paidOrders.reduce((acc, o) => acc + Number(o.total_cents ?? 0), 0),
      },
      error: null,
    };
  },

  async getRestaurantReservations(
    restaurantId: string
  ): Promise<{ data: Reservation[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('reservations')
      .select(
        `id, booking_code, restaurant_id, table_id, customer_profile_id, guest_name, guest_email,
         guest_phone, party_size, reservation_date, start_time, duration_minutes, status,
         special_requests, cancellation_reason, created_at,
         table:restaurant_tables(id, table_number, label, section, capacity)`
      )
      .eq('restaurant_id', restaurantId)
      .order('reservation_date', { ascending: false })
      .order('start_time', { ascending: true });

    return { data: (data ?? []) as unknown as Reservation[], error: error?.message ?? null };
  },

  async updateReservationStatus(
    reservationId: string,
    status: ReservationStatus,
    tableId?: string
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const updatePayload: Record<string, unknown> = { status };
    if (tableId) updatePayload.table_id = tableId;
    const { error } = await supabase
      .from('reservations')
      .update(updatePayload)
      .eq('id', reservationId);
    if (!error) {
      if (status === 'confirmed') {
        void livePlatformService.dispatchBookingEmail(reservationId, 'booking_confirmation');
      } else if (status === 'cancelled' || status === 'rejected') {
        void livePlatformService.dispatchBookingEmail(reservationId, 'booking_cancellation');
      }
    }
    return { error: error?.message ?? null };
  },

  async getRestaurantTables(
    restaurantId: string
  ): Promise<{ data: RestaurantTable[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };

    const [tablesRes, qrRes, assignRes] = await Promise.all([
      supabase
        .from('restaurant_tables')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('table_number', { ascending: true }),
      supabase.from('qr_codes').select('*').eq('restaurant_id', restaurantId),
      supabase
        .from('table_assignments')
        .select('table_id, staff_id, staff:restaurant_staff(id, user_id, profile:profiles(full_name))')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true),
    ]);

    if (tablesRes.error) return { data: [], error: tablesRes.error.message };

    const qrMap = new Map<string, Record<string, unknown>>();
    for (const q of qrRes.data ?? []) {
      qrMap.set(String(q.table_id), q);
    }

    const assignMap = new Map<string, { staffId: string; staffName: string }>();
    for (const a of assignRes.data ?? []) {
      const staffRel = a.staff as unknown as {
        id?: string;
        profile?: { full_name?: string } | null;
      } | null;
      assignMap.set(String(a.table_id), {
        staffId: String(a.staff_id),
        staffName: staffRel?.profile?.full_name ?? 'Assigned Waiter',
      });
    }

    const enriched: RestaurantTable[] = (tablesRes.data ?? []).map((row) => {
      const qr = qrMap.get(String(row.id));
      const assignment = assignMap.get(String(row.id));
      return {
        ...(row as RestaurantTable),
        qr_code: qr ? (qr as unknown as RestaurantTable['qr_code']) : null,
        assigned_staff_id: assignment?.staffId ?? null,
        assigned_staff_name: assignment?.staffName ?? null,
      };
    });

    return { data: enriched, error: null };
  },

  async upsertTable(
    restaurantId: string,
    payload: {
      id?: string;
      table_number: string;
      label?: string;
      section: string;
      capacity: number;
      min_party_size: number;
      status: TableStatus;
    }
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    if (payload.id) {
      const { error } = await supabase
        .from('restaurant_tables')
        .update({
          table_number: payload.table_number.trim(),
          label: payload.label?.trim() || null,
          section: payload.section.trim(),
          capacity: payload.capacity,
          min_party_size: payload.min_party_size,
          status: payload.status,
        })
        .eq('id', payload.id)
        .eq('restaurant_id', restaurantId);
      return { error: error?.message ?? null };
    }

    const { error } = await supabase.from('restaurant_tables').insert({
      restaurant_id: restaurantId,
      table_number: payload.table_number.trim(),
      label: payload.label?.trim() || null,
      section: payload.section.trim(),
      capacity: payload.capacity,
      min_party_size: payload.min_party_size,
      status: payload.status,
    });
    return { error: error?.message ?? null };
  },

  async deleteTable(tableId: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('restaurant_tables').delete().eq('id', tableId);
    return { error: error?.message ?? null };
  },

  async assignWaiterToTable(
    restaurantId: string,
    tableId: string,
    staffId: string | null
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    await supabase
      .from('table_assignments')
      .update({ is_active: false })
      .eq('restaurant_id', restaurantId)
      .eq('table_id', tableId)
      .eq('is_active', true);

    if (!staffId) return { error: null };

    const { error } = await supabase.from('table_assignments').insert({
      restaurant_id: restaurantId,
      table_id: tableId,
      staff_id: staffId,
      is_active: true,
    });
    return { error: error?.message ?? null };
  },

  async getRestaurantMenu(
    restaurantId: string
  ): Promise<{ categories: MenuCategory[]; items: MenuItem[]; error: string | null }> {
    if (!supabase) return { categories: [], items: [], error: 'Supabase is not configured.' };
    const [catRes, itemRes] = await Promise.all([
      supabase
        .from('menu_categories')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('sort_order', { ascending: true }),
    ]);
    return {
      categories: (catRes.data ?? []) as MenuCategory[],
      items: (itemRes.data ?? []) as MenuItem[],
      error: catRes.error?.message || itemRes.error?.message || null,
    };
  },

  async createMenuCategory(
    restaurantId: string,
    payload: { name: string; description?: string; sort_order: number }
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('menu_categories').insert({
      restaurant_id: restaurantId,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      sort_order: payload.sort_order,
    });
    return { error: error?.message ?? null };
  },

  async upsertMenuItem(
    restaurantId: string,
    payload: {
      id?: string;
      category_id: string;
      name: string;
      description?: string;
      price_cents: number;
      dietary: 'veg' | 'non_veg' | 'vegan';
      is_available: boolean;
      image_url?: string | null;
    }
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    if (payload.id) {
      const { error } = await supabase
        .from('menu_items')
        .update({
          category_id: payload.category_id,
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          price_cents: payload.price_cents,
          dietary: payload.dietary,
          is_available: payload.is_available,
          ...(payload.image_url !== undefined ? { image_url: payload.image_url } : {}),
        })
        .eq('id', payload.id)
        .eq('restaurant_id', restaurantId);
      return { error: error?.message ?? null };
    }

    const { error } = await supabase.from('menu_items').insert({
      restaurant_id: restaurantId,
      category_id: payload.category_id,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      price_cents: payload.price_cents,
      dietary: payload.dietary,
      is_available: payload.is_available,
      image_url: payload.image_url ?? null,
    });
    return { error: error?.message ?? null };
  },

  async toggleMenuItemAvailability(itemId: string, isAvailable: boolean): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase
      .from('menu_items')
      .update({ is_available: isAvailable })
      .eq('id', itemId);
    return { error: error?.message ?? null };
  },

  async getRestaurantStaff(restaurantId: string): Promise<{ data: StaffMember[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('restaurant_staff')
      .select('id, restaurant_id, user_id, staff_role, permissions, is_active, created_at, profile:profiles(full_name, email, phone)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false });

    return { data: (data ?? []) as unknown as StaffMember[], error: error?.message ?? null };
  },

  async createStaffAccountViaEdgeFunction(payload: {
    restaurant_id: string;
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    staff_role: StaffRoleType;
  }): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { data, error } = await supabase.functions.invoke('create-staff-user', {
      body: payload,
    });
    if (error) return { error: error.message };
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      return { error: String(data.error) };
    }
    return { error: null };
  },

  async updateStaffMember(
    staffId: string,
    updates: { staff_role?: StaffRoleType; is_active?: boolean; permissions?: Record<string, boolean> }
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('restaurant_staff').update(updates).eq('id', staffId);
    return { error: error?.message ?? null };
  },

  // ---------------- STAFF ----------------
  async getStaffMembership(userId: string): Promise<{
    staffRecord: StaffMember | null;
    restaurant: Restaurant | null;
    error: string | null;
  }> {
    if (!supabase) return { staffRecord: null, restaurant: null, error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('restaurant_staff')
      .select('*, restaurant:restaurants(*)')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      return { staffRecord: null, restaurant: null, error: error?.message ?? null };
    }

    const row = data as unknown as StaffMember & { restaurant: Restaurant };
    return { staffRecord: row, restaurant: row.restaurant, error: null };
  },

  async getRestaurantOrders(restaurantId: string): Promise<{ data: Order[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('orders')
      .select(
        `id, order_number, restaurant_id, table_id, assigned_staff_id, guest_name, status,
         payment_status, subtotal_cents, tax_cents, total_cents, paid_at, notes, created_at,
         table:restaurant_tables(table_number, section),
         items:order_items(id, order_id, menu_item_id, item_name, unit_price_cents, quantity, line_total_cents, notes)`
      )
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .limit(50);

    return { data: (data ?? []) as unknown as Order[], error: error?.message ?? null };
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    return { error: error?.message ?? null };
  },

  async getServiceRequests(restaurantId: string): Promise<{ data: ServiceRequest[]; error: string | null }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('service_requests')
      .select(
        'id, restaurant_id, table_id, assigned_staff_id, request_type, status, notes, resolved_at, created_at, table:restaurant_tables(table_number, section)'
      )
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .limit(50);

    return { data: (data ?? []) as unknown as ServiceRequest[], error: error?.message ?? null };
  },

  async updateServiceRequestStatus(
    requestId: string,
    status: ServiceRequestStatus
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase
      .from('service_requests')
      .update({
        status,
        resolved_at: status === 'resolved' ? new Date().toISOString() : null,
      })
      .eq('id', requestId);
    return { error: error?.message ?? null };
  },

  // ---------------- ANALYTICS (REAL QUERIES ONLY) ----------------
  async getRestaurantAnalytics(
    restaurantId: string,
    rangeDays: 7 | 30 | 90 = 30
  ): Promise<{ data: AnalyticsBundle | null; error: string | null }> {
    if (!supabase) return { data: null, error: 'Supabase is not configured.' };

    const since = new Date();
    since.setDate(since.getDate() - rangeDays);
    const sinceDate = since.toISOString().slice(0, 10);
    const sinceIso = since.toISOString();

    const [resQ, tablesQ, ordersQ, itemsQ] = await Promise.all([
      supabase
        .from('reservations')
        .select('reservation_date, party_size, status')
        .eq('restaurant_id', restaurantId)
        .gte('reservation_date', sinceDate),
      supabase
        .from('restaurant_tables')
        .select('status')
        .eq('restaurant_id', restaurantId)
        .eq('is_active', true),
      supabase
        .from('orders')
        .select('id, status, payment_status, total_cents, paid_at, created_at')
        .eq('restaurant_id', restaurantId)
        .gte('created_at', sinceIso),
      supabase
        .from('order_items')
        .select('item_name, quantity, orders!inner(restaurant_id, created_at)')
        .eq('orders.restaurant_id', restaurantId)
        .gte('orders.created_at', sinceIso),
    ]);

    const firstError = resQ.error || tablesQ.error || ordersQ.error || itemsQ.error;
    if (firstError) return { data: null, error: firstError.message };

    // Group reservations by date
    const resMap = new Map<string, { count: number; guests: number }>();
    for (const r of resQ.data ?? []) {
      const key = String(r.reservation_date);
      const prev = resMap.get(key) ?? { count: 0, guests: 0 };
      resMap.set(key, { count: prev.count + 1, guests: prev.guests + Number(r.party_size ?? 0) });
    }

    // Popular items
    const itemMap = new Map<string, number>();
    for (const row of itemsQ.data ?? []) {
      const name = String(row.item_name ?? 'Item');
      itemMap.set(name, (itemMap.get(name) ?? 0) + Number(row.quantity ?? 0));
    }

    // Table utilization breakdown
    const tableMap = new Map<string, number>();
    for (const t of tablesQ.data ?? []) {
      const key = String(t.status);
      tableMap.set(key, (tableMap.get(key) ?? 0) + 1);
    }

    // Order statuses & real paid revenue
    const orderStatusMap = new Map<string, number>();
    const paidMap = new Map<string, number>();
    let hasRealPaidData = false;
    for (const o of ordersQ.data ?? []) {
      const statusKey = String(o.status);
      orderStatusMap.set(statusKey, (orderStatusMap.get(statusKey) ?? 0) + 1);
      if (o.payment_status === 'paid' && Number(o.total_cents ?? 0) > 0) {
        hasRealPaidData = true;
        const dayKey = String(o.paid_at ?? o.created_at).slice(0, 10);
        paidMap.set(dayKey, (paidMap.get(dayKey) ?? 0) + Number(o.total_cents) / 100);
      }
    }

    return {
      data: {
        reservationsByDate: Array.from(resMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, val]) => ({ date, count: val.count, guests: val.guests })),
        popularItems: Array.from(itemMap.entries())
          .sort(([, a], [, b]) => b - a)
          .slice(0, 8)
          .map(([name, quantity]) => ({ name, quantity })),
        tableUtilization: Array.from(tableMap.entries()).map(([status, count]) => ({
          status,
          count,
        })),
        orderStats: Array.from(orderStatusMap.entries()).map(([status, count]) => ({
          status,
          count,
        })),
        paidRevenueTrend: Array.from(paidMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, revenueDollars]) => ({
            date,
            revenueDollars: Math.round(revenueDollars * 100) / 100,
          })),
        hasRealPaidData,
      },
      error: null,
    };
  },

  // ---------------- SUPER ADMIN ----------------
  async getAdminOverview(): Promise<{ data: AdminOverviewData | null; error: string | null }> {
    if (!supabase) return { data: null, error: 'Supabase is not configured.' };
    const [restQ, profQ, resCountQ, ordCountQ] = await Promise.all([
      supabase.from('restaurants').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('reservations').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
    ]);

    const firstError = restQ.error || profQ.error || resCountQ.error || ordCountQ.error;
    if (firstError) return { data: null, error: firstError.message };

    const restaurants = (restQ.data ?? []) as Restaurant[];
    const users = (profQ.data ?? []) as Profile[];

    return {
      data: {
        totalRestaurants: restaurants.length,
        pendingRestaurants: restaurants.filter((r) => r.status === 'pending').length,
        totalCustomers: users.filter((u) => u.role === 'customer').length,
        totalStaff: users.filter((u) => u.role === 'restaurant_staff').length,
        restaurants,
        users,
        recentReservationsCount: resCountQ.count ?? 0,
        recentOrdersCount: ordCountQ.count ?? 0,
      },
      error: null,
    };
  },

  async adminReviewRestaurant(payload: {
    restaurant_id: string;
    decision: 'approved' | 'rejected' | 'suspended';
    rejection_reason?: string;
  }): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { data, error } = await supabase.functions.invoke('admin-manage-platform', {
      body: { action: 'review_restaurant', ...payload },
    });
    if (error) return { error: error.message };
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      return { error: String(data.error) };
    }
    return { error: null };
  },

  async updateRestaurantProfile(
    restaurantId: string,
    updates: Partial<{
      name: string;
      cuisine: string;
      city: string;
      neighborhood: string | null;
      address: string;
      phone: string | null;
      email: string | null;
      price_tier: number;
      description: string | null;
      special_offer_label: string | null;
      cover_image_url: string | null;
      logo_url: string | null;
      is_accepting_reservations: boolean;
      default_booking_duration_minutes: number;
    }>
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase
      .from('restaurants')
      .update(updates)
      .eq('id', restaurantId);
    return { error: error?.message ?? null };
  },

  async getOperatingHours(restaurantId: string): Promise<{
    data: Array<{
      id?: string;
      day_of_week: number;
      open_time: string;
      close_time: string;
      is_closed: boolean;
    }>;
    error: string | null;
  }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('restaurant_operating_hours')
      .select('id, day_of_week, open_time, close_time, is_closed')
      .eq('restaurant_id', restaurantId)
      .order('day_of_week', { ascending: true });
    return { data: data ?? [], error: error?.message ?? null };
  },

  async saveOperatingHours(
    restaurantId: string,
    hours: Array<{
      day_of_week: number;
      open_time: string;
      close_time: string;
      is_closed: boolean;
    }>
  ): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const payload = hours.map((h) => ({
      restaurant_id: restaurantId,
      day_of_week: h.day_of_week,
      open_time: h.open_time.length === 5 ? `${h.open_time}:00` : h.open_time,
      close_time: h.close_time.length === 5 ? `${h.close_time}:00` : h.close_time,
      is_closed: h.is_closed,
    }));
    const { error } = await supabase
      .from('restaurant_operating_hours')
      .upsert(payload, { onConflict: 'restaurant_id,day_of_week' });
    return { error: error?.message ?? null };
  },

  async updateTableStatus(tableId: string, status: TableStatus): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase
      .from('restaurant_tables')
      .update({ status })
      .eq('id', tableId);
    return { error: error?.message ?? null };
  },

  async deleteMenuCategory(categoryId: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('menu_categories').delete().eq('id', categoryId);
    return { error: error?.message ?? null };
  },

  async deleteMenuItem(itemId: string): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase.from('menu_items').delete().eq('id', itemId);
    return { error: error?.message ?? null };
  },

  async getAdminReviews(): Promise<{
    data: Array<{
      id: string;
      restaurant_id: string;
      author_name: string;
      rating: number;
      comment: string;
      is_visible: boolean;
      created_at: string;
      restaurant?: { name: string } | null;
    }>;
    error: string | null;
  }> {
    if (!supabase) return { data: [], error: 'Supabase is not configured.' };
    const { data, error } = await supabase
      .from('reviews')
      .select('id, restaurant_id, author_name, rating, comment, is_visible, created_at, restaurant:restaurants(name)')
      .order('created_at', { ascending: false })
      .limit(100);
    return {
      data: (data ?? []) as unknown as Array<{
        id: string;
        restaurant_id: string;
        author_name: string;
        rating: number;
        comment: string;
        is_visible: boolean;
        created_at: string;
        restaurant?: { name: string } | null;
      }>,
      error: error?.message ?? null,
    };
  },

  async toggleReviewVisibility(reviewId: string, isVisible: boolean): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { error } = await supabase
      .from('reviews')
      .update({ is_visible: isVisible })
      .eq('id', reviewId);
    return { error: error?.message ?? null };
  },

  async adminUpdateUser(payload: {
    target_user_id: string;
    role?: UserRole;
    is_active?: boolean;
  }): Promise<{ error: string | null }> {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { data, error } = await supabase.functions.invoke('admin-manage-platform', {
      body: { action: 'update_user', ...payload },
    });
    if (error) return { error: error.message };
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      return { error: String(data.error) };
    }
    return { error: null };
  },
};
