/**
 * ============================================================================
 * RESTORA DYNAMIC BACKEND SYNC SERVICE
 * (src/services/dynamicBackendSync.ts)
 * ============================================================================
 * Centralizes bidirectional Supabase persistence & hydration across all hooks
 * so every frontend mutation (Customer, Staff, Kitchen, Owner, Admin) persists
 * to Postgres and syncs dynamically across portals via Realtime.
 * ============================================================================
 */

import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(val?: string | null): val is string {
  return Boolean(val && UUID_RE.test(val));
}

export function canSyncBackend(demoAllowed: boolean): boolean {
  return !demoAllowed && isSupabaseConfigured && Boolean(supabase);
}

/**
 * Resolves the active restaurant UUID for the current authenticated operator or first approved venue.
 */
export async function resolveOperatorRestaurantId(
  userId?: string | null,
  role?: string | null
): Promise<string | null> {
  if (!supabase) return null;

  if (userId && (role === 'restaurant_owner' || role === 'super_admin')) {
    const { data } = await supabase
      .from('restaurants')
      .select('id')
      .eq('owner_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (data?.id) return String(data.id);
  }

  if (userId && role === 'restaurant_staff') {
    const { data } = await supabase
      .from('restaurant_staff')
      .select('restaurant_id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();
    if (data?.restaurant_id) return String(data.restaurant_id);
  }

  const { data: fallback } = await supabase
    .from('restaurants')
    .select('id')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return fallback?.id ? String(fallback.id) : null;
}

export const dynamicBackendSync = {
  // ---------------- TABLES ----------------
  async fetchTables(restaurantId?: string | null) {
    if (!supabase) return [];
    let q = supabase
      .from('restaurant_tables')
      .select('id, restaurant_id, table_number, label, section, capacity, status, table_category, x_pos, y_pos, assigned_waiter_name, is_active, qr_codes(token, is_active)')
      .eq('is_active', true)
      .order('table_number', { ascending: true });
    if (isUuid(restaurantId)) {
      q = q.eq('restaurant_id', restaurantId);
    }
    const { data } = await q.limit(120);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async updateTableFields(
    tableId: string,
    patch: {
      status?: string;
      table_category?: string;
      x_pos?: number;
      y_pos?: number;
      assigned_waiter_name?: string;
    }
  ) {
    if (!supabase || !isUuid(tableId)) return { error: null };
    const { error } = await supabase.from('restaurant_tables').update(patch).eq('id', tableId);
    return { error: error?.message ?? null };
  },

  // ---------------- ORDERS & SERVICE REQUESTS ----------------
  async createDirectOrder(params: {
    restaurantId: string;
    tableId?: string | null;
    reservationId?: string | null;
    customerProfileId?: string | null;
    guestName: string;
    notes?: string;
    items: Array<{
      dishId: string;
      name: string;
      quantity: number;
      unitPriceInr: number;
    }>;
  }) {
    if (!supabase || !isUuid(params.restaurantId)) return { data: null, error: null };
    const subtotalCents = params.items.reduce(
      (s, i) => s + Math.round(i.unitPriceInr * 100) * i.quantity,
      0
    );
    const cgstCents = Math.round(subtotalCents * 0.025);
    const sgstCents = Math.round(subtotalCents * 0.025);
    const taxCents = cgstCents + sgstCents;
    const totalCents = subtotalCents + taxCents;
    const orderNumber = `ORD-${Math.floor(100000 + Math.random() * 899999)}`;

    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        restaurant_id: params.restaurantId,
        table_id: isUuid(params.tableId) ? params.tableId : null,
        reservation_id: isUuid(params.reservationId) ? params.reservationId : null,
        customer_profile_id: isUuid(params.customerProfileId) ? params.customerProfileId : null,
        guest_name: params.guestName,
        status: 'pending',
        payment_status: 'unpaid',
        subtotal_cents: subtotalCents,
        tax_cents: taxCents,
        cgst_cents: cgstCents,
        sgst_cents: sgstCents,
        igst_cents: 0,
        service_charge_cents: 0,
        discount_cents: 0,
        total_cents: totalCents,
        notes: params.notes ?? null,
      })
      .select()
      .single();

    if (orderErr || !orderRow) {
      return { data: null, error: orderErr?.message ?? 'Could not create order' };
    }

    const orderId = String(orderRow.id);
    if (params.items.length > 0) {
      const { error: itemsErr } = await supabase.from('order_items').insert(
        params.items.map((it) => ({
          order_id: orderId,
          menu_item_id: isUuid(it.dishId) ? it.dishId : null,
          item_name: it.name,
          unit_price_cents: Math.round(it.unitPriceInr * 100),
          quantity: it.quantity,
          line_total_cents: Math.round(it.unitPriceInr * 100) * it.quantity,
          prep_status: 'queued',
        }))
      );
      if (itemsErr) {
        await supabase.from('orders').delete().eq('id', orderId);
        return { data: null, error: itemsErr.message || 'Could not save order items' };
      }
    }

    return { data: orderRow, error: null };
  },

  async updateOrderItemPrepStatus(itemId: string, prepStatus: string) {
    if (!supabase || !isUuid(itemId)) return { error: null };
    const { error } = await supabase
      .from('order_items')
      .update({ prep_status: prepStatus })
      .eq('id', itemId);
    return { error: error?.message ?? null };
  },

  async createServiceRequest(params: {
    restaurantId?: string | null;
    tableId?: string | null;
    requestType: 'call_waiter' | 'request_water' | 'request_bill' | 'request_assistance';
    notes?: string;
  }) {
    if (!supabase || !isUuid(params.restaurantId) || !isUuid(params.tableId)) {
      return { data: null, error: 'Selected table or restaurant is not linked to a live venue.' };
    }
    const { data, error } = await supabase
      .from('service_requests')
      .insert({
        restaurant_id: params.restaurantId,
        table_id: params.tableId,
        request_type: params.requestType,
        status: 'open',
        notes: params.notes ?? null,
      })
      .select()
      .single();
    return { data: data ?? null, error: error?.message ?? null };
  },

  // ---------------- WAITLIST ----------------
  async fetchWaitlist() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('waitlist_entries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async insertWaitlist(payload: {
    id?: string;
    restaurant_id: string;
    customer_profile_id?: string | null;
    restaurant_name: string;
    guest_name: string;
    guest_phone: string;
    party_size: number;
    preferred_seating: string;
    requested_date?: string;
    requested_time?: string;
    alternative_times?: string[];
    notes?: string;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id)) return null;
    const { data } = await supabase
      .from('waitlist_entries')
      .insert({
        ...(isUuid(payload.id) ? { id: payload.id } : {}),
        restaurant_id: payload.restaurant_id,
        customer_profile_id: isUuid(payload.customer_profile_id)
          ? payload.customer_profile_id
          : null,
        restaurant_name: payload.restaurant_name,
        guest_name: payload.guest_name,
        guest_phone: payload.guest_phone,
        party_size: payload.party_size,
        preferred_seating: payload.preferred_seating,
        status: 'joined',
        requested_date: payload.requested_date ?? null,
        requested_time: payload.requested_time ?? null,
        alternative_times: payload.alternative_times ?? [],
        notes: payload.notes ?? null,
      })
      .select()
      .single();
    return data ?? null;
  },

  async updateWaitlistStatus(id: string, status: string) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('waitlist_entries').update({ status }).eq('id', id);
  },

  // ---------------- INVENTORY & STOCK MOVEMENTS ----------------
  async fetchInventoryAndLogs() {
    if (!supabase) return { items: [], logs: [] };
    const [{ data: items }, { data: logs }] = await Promise.all([
      supabase.from('inventory_items').select('*').order('updated_at', { ascending: false }).limit(120),
      supabase.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(80),
    ]);
    return {
      items: (items ?? []) as Array<Record<string, unknown>>,
      logs: (logs ?? []) as Array<Record<string, unknown>>,
    };
  },

  async insertInventoryItem(payload: {
    restaurant_id: string;
    name: string;
    category: string;
    quantity: number;
    unit: string;
    minimum_stock: number;
    purchase_price_inr: number;
    supplier: string;
    status: string;
    created_by?: string | null;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id)) return null;
    const { data } = await supabase
      .from('inventory_items')
      .insert({
        restaurant_id: payload.restaurant_id,
        name: payload.name,
        category: payload.category,
        quantity: payload.quantity,
        unit: payload.unit,
        minimum_stock: payload.minimum_stock,
        purchase_price_inr: payload.purchase_price_inr,
        supplier: payload.supplier,
        status: payload.status,
      })
      .select()
      .single();
    if (data?.id) {
      await supabase.from('stock_movements').insert({
        restaurant_id: payload.restaurant_id,
        inventory_item_id: String(data.id),
        item_name: payload.name,
        movement_type: 'stock_in',
        quantity_delta: payload.quantity,
        unit: payload.unit,
        note: `Initial stock added (${payload.supplier})`,
        created_by: isUuid(payload.created_by) ? payload.created_by : null,
      });
    }
    return data ?? null;
  },

  async updateInventoryItemRow(id: string, patch: Record<string, unknown>) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('inventory_items').update(patch).eq('id', id);
  },

  async deleteInventoryItemRow(id: string) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('inventory_items').delete().eq('id', id);
  },

  async insertStockMovement(payload: {
    restaurant_id: string;
    inventory_item_id: string;
    item_name: string;
    movement_type: 'stock_in' | 'stock_out';
    quantity_delta: number;
    unit: string;
    note: string;
    created_by?: string | null;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id) || !isUuid(payload.inventory_item_id)) return;
    await supabase.from('stock_movements').insert({
      restaurant_id: payload.restaurant_id,
      inventory_item_id: payload.inventory_item_id,
      item_name: payload.item_name,
      movement_type: payload.movement_type,
      quantity_delta: payload.quantity_delta,
      unit: payload.unit,
      note: payload.note,
      created_by: isUuid(payload.created_by) ? payload.created_by : null,
    });
  },

  // ---------------- STAFF DIRECTORY & TASKS ----------------
  async fetchStaffAndTasks() {
    if (!supabase) return { staff: [], tasks: [] };
    const [{ data: staff }, { data: tasks }] = await Promise.all([
      supabase
        .from('restaurant_staff')
        .select('id, restaurant_id, user_id, staff_role, display_name, email, phone, display_role, shift, shift_days, attendance_status, workload_percent, performance_score, assigned_zone, is_active, profiles(full_name, email, phone)')
        .eq('is_active', true)
        .limit(100),
      supabase.from('staff_tasks').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    return {
      staff: (staff ?? []) as Array<Record<string, unknown>>,
      tasks: (tasks ?? []) as Array<Record<string, unknown>>,
    };
  },

  async updateStaffRow(id: string, patch: Record<string, unknown>) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('restaurant_staff').update(patch).eq('id', id);
  },

  async insertStaffTask(payload: {
    restaurant_id: string;
    staff_id?: string | null;
    staff_name: string;
    title: string;
    area: string;
    priority: 'Normal' | 'High' | 'Urgent';
    due_time: string;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id)) return null;
    const { data } = await supabase
      .from('staff_tasks')
      .insert({
        restaurant_id: payload.restaurant_id,
        staff_id: isUuid(payload.staff_id) ? payload.staff_id : null,
        staff_name: payload.staff_name,
        title: payload.title,
        area: payload.area,
        priority: payload.priority,
        due_time: payload.due_time,
        status: 'pending',
      })
      .select()
      .single();
    return data ?? null;
  },

  async updateStaffTaskStatusRow(taskId: string, status: string) {
    if (!supabase || !isUuid(taskId)) return;
    await supabase.from('staff_tasks').update({ status }).eq('id', taskId);
  },

  // ---------------- BILLING INVOICES ----------------
  async fetchBills() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('billing_invoices')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async insertBill(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('billing_invoices').insert(payload).select().single();
    return data ?? null;
  },

  async updateBillRow(id: string, patch: Record<string, unknown>) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('billing_invoices').update(patch).eq('id', id);
  },

  // ---------------- PRIVATE DINING EVENTS ----------------
  async fetchPrivateEvents() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('private_dining_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async insertPrivateEvent(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('private_dining_events').insert(payload).select().single();
    return data ?? null;
  },

  async updatePrivateEventStatus(id: string, status: string) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('private_dining_events').update({ status }).eq('id', id);
  },

  async fetchReviews() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('reviews')
      .select(
        'id, restaurant_id, customer_profile_id, reservation_id, booking_code, author_name, rating, food_rating, service_rating, ambience_rating, comment, owner_reply, owner_replied_at, moderation_status, is_visible, helpful_count, report_count, created_at, restaurants(name)'
      )
      .order('created_at', { ascending: false })
      .limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async fetchMyReviewFeedback(userId: string) {
    if (!supabase || !isUuid(userId)) return [] as Array<{ review_id: string; is_helpful: boolean; report_reason: string | null }>;
    const { data } = await supabase
      .from('review_feedback')
      .select('review_id, is_helpful, report_reason')
      .eq('user_id', userId);
    return (data ?? []) as Array<{ review_id: string; is_helpful: boolean; report_reason: string | null }>;
  },

  async insertReview(payload: {
    restaurant_id: string;
    customer_profile_id: string;
    reservation_id?: string | null;
    booking_code?: string | null;
    author_name: string;
    rating: number;
    food_rating?: number;
    service_rating?: number;
    ambience_rating?: number;
    comment: string;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id) || !isUuid(payload.customer_profile_id)) {
      return { data: null, error: 'Live review submission requires a valid signed-in account and venue.' };
    }
    const clampedOverall = Math.max(1, Math.min(5, Math.round(payload.rating)));
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        restaurant_id: payload.restaurant_id,
        customer_profile_id: payload.customer_profile_id,
        reservation_id: isUuid(payload.reservation_id) ? payload.reservation_id : null,
        booking_code: payload.booking_code ?? null,
        author_name: payload.author_name.trim(),
        rating: clampedOverall,
        food_rating: payload.food_rating ?? clampedOverall,
        service_rating: payload.service_rating ?? clampedOverall,
        ambience_rating: payload.ambience_rating ?? clampedOverall,
        comment: payload.comment.trim(),
        is_visible: true,
        moderation_status: 'approved',
      })
      .select('*, restaurants(name)')
      .single();
    return { data: (data ?? null) as Record<string, unknown> | null, error: error?.message ?? null };
  },

  async replyToReview(reviewId: string, ownerReply: string, ownerUserId?: string | null) {
    if (!supabase || !isUuid(reviewId)) return { error: 'Invalid review ID.' };
    const { error } = await supabase
      .from('reviews')
      .update({
        owner_reply: ownerReply.trim(),
        owner_replied_at: new Date().toISOString(),
        owner_reply_by: isUuid(ownerUserId) ? ownerUserId : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);
    return { error: error?.message ?? null };
  },

  async setReviewHelpfulFeedback(reviewId: string, userId: string, nextHelpful: boolean) {
    if (!supabase || !isUuid(reviewId) || !isUuid(userId)) {
      return { error: 'Sign in to vote helpful.' };
    }
    const { error } = await supabase.from('review_feedback').upsert(
      {
        review_id: reviewId,
        user_id: userId,
        is_helpful: nextHelpful,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'review_id,user_id' }
    );
    return { error: error?.message ?? null };
  },

  async reportReviewFeedback(reviewId: string, userId: string, reason: string) {
    if (!supabase || !isUuid(reviewId) || !isUuid(userId)) {
      return { error: 'Sign in to report a review.' };
    }
    const { error } = await supabase.from('review_feedback').upsert(
      {
        review_id: reviewId,
        user_id: userId,
        report_reason: reason.trim() || 'Flagged for hospitality moderation review.',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'review_id,user_id' }
    );
    return { error: error?.message ?? null };
  },

  // ---------------- GROUP DINING PLANS ----------------
  async fetchGroupPlans() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('group_dining_plans')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async insertGroupPlan(payload: Record<string, unknown>) {
    if (!supabase) return null;
    const { data } = await supabase.from('group_dining_plans').insert(payload).select().single();
    return data ?? null;
  },

  async updateGroupPlanRow(id: string, patch: Record<string, unknown>) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('group_dining_plans').update(patch).eq('id', id);
  },

  // ---------------- OFFERS ----------------
  async fetchOffers() {
    if (!supabase) return [];
    const { data } = await supabase
      .from('restaurant_offers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async insertOffer(payload: Record<string, unknown>) {
    if (!supabase) return null;
    const { data } = await supabase.from('restaurant_offers').insert(payload).select().single();
    return data ?? null;
  },

  async updateOfferStatus(id: string, status: 'active' | 'paused') {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('restaurant_offers').update({ status }).eq('id', id);
  },

  // ---------------- SUPPLIERS, POs, INCIDENTS, WASTE LOGS ----------------
  async fetchRestora3Operations() {
    if (!supabase) {
      return {
        branches: [],
        suppliers: [],
        purchaseRequests: [],
        incidents: [],
        wasteLogs: [],
        supportTickets: [],
        offers: [],
        groupPlans: [],
        platformSettings: [],
        auditLogs: [],
      };
    }

    const [
      { data: branches },
      { data: suppliers },
      { data: purchaseRequests },
      { data: incidents },
      { data: wasteLogs },
      { data: supportTickets },
      { data: offers },
      { data: groupPlans },
      { data: platformSettings },
      { data: auditLogs },
    ] = await Promise.all([
      supabase.from('restaurant_branches').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('suppliers').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('purchase_requests').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('restaurant_incidents').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('waste_logs').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('restaurant_offers').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('group_dining_plans').select('*').order('created_at', { ascending: false }).limit(40),
      supabase.from('platform_settings').select('*').limit(20),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(60),
    ]);

    return {
      branches: (branches ?? []) as Array<Record<string, unknown>>,
      suppliers: (suppliers ?? []) as Array<Record<string, unknown>>,
      purchaseRequests: (purchaseRequests ?? []) as Array<Record<string, unknown>>,
      incidents: (incidents ?? []) as Array<Record<string, unknown>>,
      wasteLogs: (wasteLogs ?? []) as Array<Record<string, unknown>>,
      supportTickets: (supportTickets ?? []) as Array<Record<string, unknown>>,
      offers: (offers ?? []) as Array<Record<string, unknown>>,
      groupPlans: (groupPlans ?? []) as Array<Record<string, unknown>>,
      platformSettings: (platformSettings ?? []) as Array<Record<string, unknown>>,
      auditLogs: (auditLogs ?? []) as Array<Record<string, unknown>>,
    };
  },

  async insertBranch(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('restaurant_branches').insert(payload).select().single();
    return data ?? null;
  },

  async updateBranchActive(branchId: string, isActive: boolean) {
    if (!supabase || !isUuid(branchId)) return;
    await supabase.from('restaurant_branches').update({ is_active: isActive }).eq('id', branchId);
  },

  async insertSupplier(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('suppliers').insert(payload).select().single();
    return data ?? null;
  },

  async updateSupplierNote(supplierId: string, note: string) {
    if (!supabase || !isUuid(supplierId)) return;
    await supabase.from('suppliers').update({ last_order_note: note }).eq('id', supplierId);
  },

  async insertPurchaseRequest(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('purchase_requests').insert(payload).select().single();
    return data ?? null;
  },

  async updatePurchaseRequestStatus(id: string, status: string) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('purchase_requests').update({ status }).eq('id', id);
  },

  async insertIncident(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('restaurant_incidents').insert(payload).select().single();
    return data ?? null;
  },

  async updateIncidentStatus(id: string, status: string) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('restaurant_incidents').update({ status }).eq('id', id);
  },

  async insertWasteLog(payload: Record<string, unknown>) {
    if (!supabase || !isUuid(String(payload.restaurant_id ?? ''))) return null;
    const { data } = await supabase.from('waste_logs').insert(payload).select().single();
    return data ?? null;
  },

  async insertSupportTicket(payload: Record<string, unknown>) {
    if (!supabase) return null;
    const { data } = await supabase.from('support_tickets').insert(payload).select().single();
    return data ?? null;
  },

  async updateSupportTicket(id: string, patch: Record<string, unknown>) {
    if (!supabase || !isUuid(id)) return;
    await supabase.from('support_tickets').update(patch).eq('id', id);
  },

  async upsertPlatformSetting(key: string, value: unknown, userId?: string | null) {
    if (!supabase) return;
    await supabase.from('platform_settings').upsert({
      setting_key: key,
      setting_value: value,
      updated_by: isUuid(userId) ? userId : null,
    });
  },

  async insertAuditLog(payload: {
    actor_id?: string | null;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    restaurant_id?: string | null;
    metadata?: Record<string, unknown>;
  }) {
    if (!supabase) return;
    await supabase.from('audit_logs').insert({
      actor_id: isUuid(payload.actor_id) ? payload.actor_id : null,
      action: payload.action,
      entity_type: payload.entity_type,
      entity_id: payload.entity_id ?? null,
      restaurant_id: isUuid(payload.restaurant_id) ? payload.restaurant_id : null,
      metadata: payload.metadata ?? {},
    });
  },

  // ---------------- VIRTUAL DINING LAYOUTS & SEAT LOCKS ----------------
  async fetchVirtualLayouts() {
    if (!supabase) return [];
    const { data } = await supabase.from('virtual_dining_layouts').select('*').limit(80);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async upsertVirtualLayout(payload: {
    restaurant_id: string;
    lighting_preset: string;
    furniture: unknown;
    environment_images: unknown;
    floor_plan_reference: unknown;
    digital_twin_status: string;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id)) return;
    await supabase.from('virtual_dining_layouts').upsert(payload, {
      onConflict: 'restaurant_id',
    });
  },

  async fetchVirtualSeatLocks() {
    if (!supabase) return [];
    const nowIso = new Date().toISOString();
    const { data } = await supabase
      .from('virtual_seat_locks')
      .select('*')
      .gt('expires_at', nowIso)
      .limit(200);
    return (data ?? []) as Array<Record<string, unknown>>;
  },

  async upsertSeatLock(payload: {
    restaurant_id: string;
    seat_id: string;
    held_by?: string | null;
    holder_session_id: string;
    expires_at: string;
  }) {
    if (!supabase || !isUuid(payload.restaurant_id)) return;
    await supabase.from('virtual_seat_locks').upsert(
      {
        restaurant_id: payload.restaurant_id,
        seat_id: payload.seat_id,
        held_by: isUuid(payload.held_by) ? payload.held_by : null,
        holder_session_id: payload.holder_session_id,
        expires_at: payload.expires_at,
      },
      { onConflict: 'restaurant_id,seat_id' }
    );
  },

  async deleteSeatLock(restaurantId: string, seatId: string) {
    if (!supabase || !isUuid(restaurantId)) return;
    await supabase
      .from('virtual_seat_locks')
      .delete()
      .eq('restaurant_id', restaurantId)
      .eq('seat_id', seatId);
  },

  // ---------------- LOYALTY & GIFT CARDS ----------------
  async fetchLoyaltyAndGiftCards(userId: string) {
    if (!supabase || !isUuid(userId)) return { loyalty: [], giftCards: [] };
    const [{ data: loyalty }, { data: giftCards }] = await Promise.all([
      supabase
        .from('loyalty_ledger')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('gift_cards')
        .select('*')
        .eq('owner_user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);
    return {
      loyalty: (loyalty ?? []) as Array<Record<string, unknown>>,
      giftCards: (giftCards ?? []) as Array<Record<string, unknown>>,
    };
  },

  async insertLoyaltyEntry(payload: {
    user_id: string;
    entry_type: 'earned' | 'redeemed' | 'bonus';
    title: string;
    points_delta: number;
    venue_name?: string;
    voucher_code?: string;
  }) {
    if (!supabase || !isUuid(payload.user_id)) return;
    await supabase.from('loyalty_ledger').insert(payload);
  },

  async insertGiftCard(payload: {
    code: string;
    owner_user_id: string;
    recipient_name: string;
    initial_amount_inr: number;
    balance_inr: number;
    personal_message?: string;
  }) {
    if (!supabase || !isUuid(payload.owner_user_id)) return null;
    const { data } = await supabase
      .from('gift_cards')
      .insert({ ...payload, status: 'active' })
      .select()
      .single();
    return data ?? null;
  },

  async updateGiftCardBalance(id: string, balanceInr: number) {
    if (!supabase || !isUuid(id)) return;
    await supabase
      .from('gift_cards')
      .update({
        balance_inr: balanceInr,
        status: balanceInr <= 0 ? 'redeemed' : 'active',
      })
      .eq('id', id);
  },
};
