// ============================================================================
// RESTORA INDIAN GST BILLING & ACCOUNTING SUPABASE SERVICE
// Authoritative persistence layer for business_gst_settings, gst_invoices,
// gst_invoice_items, business_expenses, accounting_ledger_entries,
// invoice_audit_events, and menu/table GST pricing synchronization.
// ============================================================================

import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  buildGstQrVerificationPayload,
  type AccountingLedgerEntry,
  type BusinessExpenseRecord,
  type BusinessGstSettings,
  type GstInvoiceItemSnapshot,
  type GstInvoiceRecord,
  type InvoiceAuditEvent,
  type InvoicePaymentStatus,
} from './gstCalculator';

export interface SupabaseGstSnapshot {
  settingsByRestaurant: Record<string, BusinessGstSettings>;
  invoices: GstInvoiceRecord[];
  expenses: BusinessExpenseRecord[];
  ledger: AccountingLedgerEntry[];
  auditEvents: InvoiceAuditEvent[];
}

function mapInvoiceItemRow(row: Record<string, unknown>): GstInvoiceItemSnapshot {
  return {
    id: String(row.id),
    invoice_id: String(row.invoice_id),
    menu_item_id: row.menu_item_id ? String(row.menu_item_id) : null,
    description: String(row.description ?? ''),
    hsn_sac: String(row.hsn_sac ?? '996331'),
    quantity: Number(row.quantity ?? 1),
    unit_rate_paise: Number(row.unit_rate_paise ?? 0),
    discount_paise: Number(row.discount_paise ?? 0),
    taxable_value_paise: Number(row.taxable_value_paise ?? 0),
    gst_rate: Number(row.gst_rate ?? 0),
    cgst_paise: Number(row.cgst_paise ?? 0),
    sgst_paise: Number(row.sgst_paise ?? 0),
    igst_paise: Number(row.igst_paise ?? 0),
    total_paise: Number(row.total_paise ?? 0),
    is_tax_inclusive: Boolean(row.is_tax_inclusive),
    supply_category: (row.supply_category as GstInvoiceItemSnapshot['supply_category']) || 'food',
  };
}

function mapGstSettingsRow(row: Record<string, unknown>): BusinessGstSettings {
  return {
    restaurant_id: String(row.restaurant_id),
    legal_business_name: String(row.legal_business_name ?? ''),
    trade_name: String(row.trade_name ?? ''),
    gstin: row.gstin ? String(row.gstin) : null,
    gst_registration_status:
      (row.gst_registration_status as BusinessGstSettings['gst_registration_status']) ||
      'unregistered',
    is_gst_verified: Boolean(row.is_gst_verified),
    business_category:
      (row.business_category as BusinessGstSettings['business_category']) ||
      'restaurant_stand_alone',
    registered_address: String(row.registered_address ?? ''),
    state: String(row.state ?? ''),
    state_code: String(row.state_code ?? ''),
    invoice_prefix: String(row.invoice_prefix ?? 'RST'),
    financial_year: String(row.financial_year ?? '2026-27'),
    next_invoice_seq: Number(row.next_invoice_seq ?? 1),
    default_cgst_rate: Number(row.default_cgst_rate ?? 2.5),
    default_sgst_rate: Number(row.default_sgst_rate ?? 2.5),
    default_igst_rate: Number(row.default_igst_rate ?? 5.0),
    tax_inclusive_menu: Boolean(row.tax_inclusive_menu),
    require_owner_approval_before_issue: Boolean(row.require_owner_approval_before_issue),
    reverse_charge_applicable: Boolean(row.reverse_charge_applicable),
    bank_name: row.bank_name ? String(row.bank_name) : null,
    bank_account_masked: row.bank_account_masked ? String(row.bank_account_masked) : null,
    bank_ifsc: row.bank_ifsc ? String(row.bank_ifsc) : null,
    upi_vpa: row.upi_vpa ? String(row.upi_vpa) : null,
    authorized_signatory: row.authorized_signatory ? String(row.authorized_signatory) : null,
    terms_and_conditions: String(
      row.terms_and_conditions ?? '1. Subject to local jurisdiction.'
    ),
    e_invoice_enabled: Boolean(row.e_invoice_enabled),
    e_way_bill_enabled: Boolean(row.e_way_bill_enabled),
  };
}

function mapInvoiceRow(
  row: Record<string, unknown>,
  items: GstInvoiceItemSnapshot[],
  settingsVerified?: boolean
): GstInvoiceRecord {
  return {
    id: String(row.id),
    restaurant_id: String(row.restaurant_id),
    order_id: row.order_id ? String(row.order_id) : null,
    reservation_id: row.reservation_id ? String(row.reservation_id) : null,
    customer_profile_id: row.customer_profile_id ? String(row.customer_profile_id) : null,
    created_by: row.created_by ? String(row.created_by) : null,
    approved_by: row.approved_by ? String(row.approved_by) : null,
    parent_invoice_id: row.parent_invoice_id ? String(row.parent_invoice_id) : null,
    invoice_number: String(row.invoice_number),
    invoice_type: (row.invoice_type as GstInvoiceRecord['invoice_type']) || 'tax_invoice',
    invoice_status: (row.invoice_status as GstInvoiceRecord['invoice_status']) || 'draft',
    payment_status: (row.payment_status as InvoicePaymentStatus) || 'unpaid',
    financial_year: String(row.financial_year ?? '2026-27'),
    invoice_date: String(row.invoice_date ?? new Date().toISOString().slice(0, 10)),
    place_of_supply_state: String(row.place_of_supply_state ?? ''),
    place_of_supply_code: String(row.place_of_supply_code ?? ''),
    supply_type: (row.supply_type as 'intra_state' | 'inter_state') || 'intra_state',
    reverse_charge: Boolean(row.reverse_charge),
    seller_legal_name: String(row.seller_legal_name ?? ''),
    seller_trade_name: String(row.seller_trade_name ?? ''),
    seller_gstin: row.seller_gstin ? String(row.seller_gstin) : null,
    seller_address: String(row.seller_address ?? ''),
    seller_state: String(row.seller_state ?? ''),
    seller_state_code: String(row.seller_state_code ?? ''),
    seller_gst_status: String(row.seller_gst_status ?? 'unregistered'),
    seller_gst_verified: settingsVerified ?? false,
    buyer_name: String(row.buyer_name ?? 'Walk-in Diner'),
    buyer_email: row.buyer_email ? String(row.buyer_email) : null,
    buyer_phone: row.buyer_phone ? String(row.buyer_phone) : null,
    buyer_gstin: row.buyer_gstin ? String(row.buyer_gstin) : null,
    table_number: row.table_number ? String(row.table_number) : null,
    order_number: row.order_number ? String(row.order_number) : null,
    staff_name: row.staff_name ? String(row.staff_name) : null,
    subtotal_paise: Number(row.subtotal_paise ?? 0),
    discount_paise: Number(row.discount_paise ?? 0),
    taxable_value_paise: Number(row.taxable_value_paise ?? 0),
    cgst_paise: Number(row.cgst_paise ?? 0),
    sgst_paise: Number(row.sgst_paise ?? 0),
    igst_paise: Number(row.igst_paise ?? 0),
    service_charge_paise: Number(row.service_charge_paise ?? 0),
    table_charge_paise: Number(row.table_charge_paise ?? 0),
    table_gst_paise: Number(row.table_gst_paise ?? 0),
    round_off_paise: Number(row.round_off_paise ?? 0),
    grand_total_paise: Number(row.grand_total_paise ?? 0),
    amount_paid_paise: Number(row.amount_paid_paise ?? 0),
    balance_due_paise: Number(row.balance_due_paise ?? 0),
    payment_method: row.payment_method ? String(row.payment_method) : null,
    payment_reference: row.payment_reference ? String(row.payment_reference) : null,
    tax_rate_summary: Array.isArray(row.tax_rate_summary) ? row.tax_rate_summary : [],
    e_invoice_irn: row.e_invoice_irn ? String(row.e_invoice_irn) : null,
    e_invoice_status:
      (row.e_invoice_status as GstInvoiceRecord['e_invoice_status']) || 'not_applicable',
    e_way_bill_number: row.e_way_bill_number ? String(row.e_way_bill_number) : null,
    qr_payload: row.qr_payload ? String(row.qr_payload) : null,
    notes: row.notes ? String(row.notes) : null,
    rejection_reason: row.rejection_reason ? String(row.rejection_reason) : null,
    is_sample: Boolean(row.is_sample),
    finalized_at: row.finalized_at ? String(row.finalized_at) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
    items,
  };
}

export async function fetchGstEcosystemFromSupabase(): Promise<SupabaseGstSnapshot | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  // Always fetch public/approved business GST settings; operational invoices/ledger only when signed in
  const settingsRes = await supabase.from('business_gst_settings').select('*');
  if (settingsRes.error) {
    return null;
  }

  const settingsByRestaurant: Record<string, BusinessGstSettings> = {};
  for (const row of settingsRes.data || []) {
    const mapped = mapGstSettingsRow(row as Record<string, unknown>);
    settingsByRestaurant[mapped.restaurant_id] = mapped;
  }

  if (!session?.user) {
    return {
      settingsByRestaurant,
      invoices: [],
      expenses: [],
      ledger: [],
      auditEvents: [],
    };
  }

  const [invRes, itemsRes, expRes, ldgRes, audRes] = await Promise.all([
    supabase
      .from('gst_invoices')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('gst_invoice_items').select('*').limit(1000),
    supabase
      .from('business_expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .limit(200),
    supabase
      .from('accounting_ledger_entries')
      .select('*')
      .order('entry_date', { ascending: false })
      .limit(400),
    supabase
      .from('invoice_audit_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
  ]);

  const itemsByInvoice = new Map<string, GstInvoiceItemSnapshot[]>();
  for (const itemRow of itemsRes.data || []) {
    const item = mapInvoiceItemRow(itemRow as Record<string, unknown>);
    const list = itemsByInvoice.get(item.invoice_id) || [];
    list.push(item);
    itemsByInvoice.set(item.invoice_id, list);
  }

  const invoices: GstInvoiceRecord[] = (invRes.data || []).map((row) => {
    const rec = row as Record<string, unknown>;
    const restId = String(rec.restaurant_id);
    const verified = settingsByRestaurant[restId]?.is_gst_verified ?? false;
    return mapInvoiceRow(rec, itemsByInvoice.get(String(rec.id)) || [], verified);
  });

  const expenses: BusinessExpenseRecord[] = (expRes.data || []).map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: String(row.id),
      restaurant_id: String(row.restaurant_id),
      supplier_id: row.supplier_id ? String(row.supplier_id) : null,
      expense_number: String(row.expense_number),
      category: row.category as BusinessExpenseRecord['category'],
      description: String(row.description ?? ''),
      expense_date: String(row.expense_date ?? ''),
      subtotal_paise: Number(row.subtotal_paise ?? 0),
      gst_paise: Number(row.gst_paise ?? 0),
      total_paise: Number(row.total_paise ?? 0),
      itc_eligible: Boolean(row.itc_eligible),
      itc_status: (row.itc_status as BusinessExpenseRecord['itc_status']) || 'ineligible',
      payment_method: String(row.payment_method ?? 'bank_transfer'),
      payment_status: (row.payment_status as BusinessExpenseRecord['payment_status']) || 'paid',
      approval_status: (row.approval_status as BusinessExpenseRecord['approval_status']) || 'approved',
      receipt_url: row.receipt_url ? String(row.receipt_url) : null,
      is_sample: Boolean(row.is_sample),
      created_at: String(row.created_at ?? new Date().toISOString()),
    };
  });

  const ledger: AccountingLedgerEntry[] = (ldgRes.data || []).map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: String(row.id),
      restaurant_id: String(row.restaurant_id),
      entry_date: String(row.entry_date ?? ''),
      voucher_ref: String(row.voucher_ref ?? ''),
      voucher_type: row.voucher_type as AccountingLedgerEntry['voucher_type'],
      book: row.book as AccountingLedgerEntry['book'],
      account_name: String(row.account_name ?? ''),
      party_name: row.party_name ? String(row.party_name) : null,
      party_id: row.party_id ? String(row.party_id) : null,
      invoice_id: row.invoice_id ? String(row.invoice_id) : null,
      debit_paise: Number(row.debit_paise ?? 0),
      credit_paise: Number(row.credit_paise ?? 0),
      description: String(row.description ?? ''),
      is_sample: Boolean(row.is_sample),
      created_at: String(row.created_at ?? new Date().toISOString()),
    };
  });

  const auditEvents: InvoiceAuditEvent[] = (audRes.data || []).map((r) => {
    const row = r as Record<string, unknown>;
    return {
      id: String(row.id),
      restaurant_id: String(row.restaurant_id),
      invoice_id: row.invoice_id ? String(row.invoice_id) : null,
      actor_user_id: row.actor_user_id ? String(row.actor_user_id) : null,
      actor_role: String(row.actor_role ?? 'authenticated'),
      action: String(row.action ?? ''),
      previous_value: (row.previous_value as Record<string, unknown>) ?? null,
      new_value: (row.new_value as Record<string, unknown>) ?? null,
      reason: row.reason ? String(row.reason) : null,
      created_at: String(row.created_at ?? new Date().toISOString()),
    };
  });

  return {
    settingsByRestaurant,
    invoices,
    expenses,
    ledger,
    auditEvents,
  };
}

export async function saveBusinessGstSettingsInSupabase(
  settings: BusinessGstSettings,
  actorUserId: string,
  actorRole: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { error } = await supabase.from('business_gst_settings').upsert(
    {
      restaurant_id: settings.restaurant_id,
      legal_business_name: settings.legal_business_name,
      trade_name: settings.trade_name,
      gstin: settings.gstin,
      gst_registration_status: settings.gst_registration_status,
      is_gst_verified: settings.is_gst_verified,
      business_category: settings.business_category,
      registered_address: settings.registered_address,
      state: settings.state,
      state_code: settings.state_code,
      invoice_prefix: settings.invoice_prefix,
      financial_year: settings.financial_year,
      next_invoice_seq: settings.next_invoice_seq,
      default_cgst_rate: settings.default_cgst_rate,
      default_sgst_rate: settings.default_sgst_rate,
      default_igst_rate: settings.default_igst_rate,
      tax_inclusive_menu: settings.tax_inclusive_menu,
      require_owner_approval_before_issue: settings.require_owner_approval_before_issue,
      reverse_charge_applicable: settings.reverse_charge_applicable,
      bank_name: settings.bank_name,
      bank_account_masked: settings.bank_account_masked,
      bank_ifsc: settings.bank_ifsc,
      upi_vpa: settings.upi_vpa,
      authorized_signatory: settings.authorized_signatory,
      terms_and_conditions: settings.terms_and_conditions,
      e_invoice_enabled: settings.e_invoice_enabled,
      e_way_bill_enabled: settings.e_way_bill_enabled,
      updated_by: actorUserId,
    },
    { onConflict: 'restaurant_id' }
  );

  if (error) return { ok: false, error: error.message };

  // Synchronize existing restaurants GST columns so public checkout and booking stay aligned
  await supabase
    .from('restaurants')
    .update({
      gstin: settings.gstin,
      cgst_rate: settings.default_cgst_rate,
      sgst_rate: settings.default_sgst_rate,
      igst_rate: settings.default_igst_rate,
      state: settings.state,
    })
    .eq('id', settings.restaurant_id);

  await supabase.from('invoice_audit_events').insert({
    restaurant_id: settings.restaurant_id,
    actor_user_id: actorUserId,
    actor_role: actorRole,
    action: 'gst_settings.updated',
    new_value: {
      gst_registration_status: settings.gst_registration_status,
      is_gst_verified: settings.is_gst_verified,
      state_code: settings.state_code,
      invoice_prefix: settings.invoice_prefix,
      require_owner_approval_before_issue: settings.require_owner_approval_before_issue,
    },
    reason: 'Owner/Admin updated business GST profile & invoice series',
  });

  return { ok: true };
}

export async function createOrUpdateDraftInvoiceInSupabase(
  invoice: GstInvoiceRecord,
  actorUserId: string,
  actorRole: string
): Promise<{ ok: boolean; record?: GstInvoiceRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true, record: invoice };

  const isExistingUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(invoice.id);
  const payload = {
    restaurant_id: invoice.restaurant_id,
    order_id: invoice.order_id,
    reservation_id: invoice.reservation_id,
    customer_profile_id: invoice.customer_profile_id,
    created_by: invoice.created_by || actorUserId,
    parent_invoice_id: invoice.parent_invoice_id,
    invoice_number: invoice.invoice_number,
    invoice_type: invoice.invoice_type,
    invoice_status: invoice.invoice_status,
    payment_status: invoice.payment_status,
    financial_year: invoice.financial_year,
    invoice_date: invoice.invoice_date,
    place_of_supply_state: invoice.place_of_supply_state,
    place_of_supply_code: invoice.place_of_supply_code,
    supply_type: invoice.supply_type,
    reverse_charge: invoice.reverse_charge,
    seller_legal_name: invoice.seller_legal_name,
    seller_trade_name: invoice.seller_trade_name,
    seller_gstin: invoice.seller_gstin,
    seller_address: invoice.seller_address,
    seller_state: invoice.seller_state,
    seller_state_code: invoice.seller_state_code,
    seller_gst_status: invoice.seller_gst_status,
    buyer_name: invoice.buyer_name,
    buyer_email: invoice.buyer_email,
    buyer_phone: invoice.buyer_phone,
    buyer_gstin: invoice.buyer_gstin,
    table_number: invoice.table_number,
    order_number: invoice.order_number,
    staff_name: invoice.staff_name,
    subtotal_paise: invoice.subtotal_paise,
    discount_paise: invoice.discount_paise,
    taxable_value_paise: invoice.taxable_value_paise,
    cgst_paise: invoice.cgst_paise,
    sgst_paise: invoice.sgst_paise,
    igst_paise: invoice.igst_paise,
    service_charge_paise: invoice.service_charge_paise,
    table_charge_paise: invoice.table_charge_paise,
    table_gst_paise: invoice.table_gst_paise,
    round_off_paise: invoice.round_off_paise,
    grand_total_paise: invoice.grand_total_paise,
    amount_paid_paise: invoice.amount_paid_paise,
    balance_due_paise: invoice.balance_due_paise,
    payment_method: invoice.payment_method,
    payment_reference: invoice.payment_reference,
    tax_rate_summary: invoice.tax_rate_summary,
    e_invoice_status: invoice.e_invoice_status,
    qr_payload: invoice.qr_payload || buildGstQrVerificationPayload(invoice),
    notes: invoice.notes,
    is_sample: invoice.is_sample,
  };

  let savedRow: Record<string, unknown> | null = null;
  if (isExistingUuid) {
    const res = await supabase
      .from('gst_invoices')
      .update(payload)
      .eq('id', invoice.id)
      .select()
      .single();
    if (res.error) return { ok: false, error: res.error.message };
    savedRow = res.data as Record<string, unknown>;
    await supabase.from('gst_invoice_items').delete().eq('invoice_id', invoice.id);
  } else {
    const res = await supabase.from('gst_invoices').insert(payload).select().single();
    if (res.error) return { ok: false, error: res.error.message };
    savedRow = res.data as Record<string, unknown>;
  }

  const savedId = String(savedRow.id);
  if (invoice.items.length > 0) {
    const itemRows = invoice.items.map((item) => ({
      invoice_id: savedId,
      menu_item_id:
        item.menu_item_id && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(item.menu_item_id)
          ? item.menu_item_id
          : null,
      description: item.description,
      hsn_sac: item.hsn_sac,
      quantity: item.quantity,
      unit_rate_paise: item.unit_rate_paise,
      discount_paise: item.discount_paise,
      taxable_value_paise: item.taxable_value_paise,
      gst_rate: item.gst_rate,
      cgst_paise: item.cgst_paise,
      sgst_paise: item.sgst_paise,
      igst_paise: item.igst_paise,
      total_paise: item.total_paise,
      is_tax_inclusive: item.is_tax_inclusive,
      supply_category: item.supply_category,
    }));
    const itemInsert = await supabase.from('gst_invoice_items').insert(itemRows).select();
    if (itemInsert.error) return { ok: false, error: itemInsert.error.message };
  }

  await supabase.from('invoice_audit_events').insert({
    restaurant_id: invoice.restaurant_id,
    invoice_id: savedId,
    actor_user_id: actorUserId,
    actor_role: actorRole,
    action: isExistingUuid ? 'invoice.draft_updated' : 'invoice.draft_created',
    new_value: {
      invoice_number: invoice.invoice_number,
      invoice_status: invoice.invoice_status,
      grand_total_paise: invoice.grand_total_paise,
    },
    reason: invoice.notes || 'Draft invoice persisted',
  });

  const hydratedItems = invoice.items.map((item) => ({ ...item, invoice_id: savedId }));
  return {
    ok: true,
    record: mapInvoiceRow(savedRow, hydratedItems, invoice.seller_gst_verified),
  };
}

export async function finalizeInvoiceInSupabaseRpc(
  invoiceId: string,
  buyerGstin?: string | null
): Promise<{ ok: boolean; record?: Record<string, unknown>; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  const { data, error } = await supabase.rpc('finalize_gst_invoice', {
    p_invoice_id: invoiceId,
    p_buyer_gstin: buyerGstin || null,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, record: data as Record<string, unknown> };
}

export async function recordInvoicePaymentInSupabase(params: {
  invoice: GstInvoiceRecord;
  paidDeltaPaise: number;
  paymentMethod: string;
  paymentReference: string;
  actorUserId: string;
  actorRole: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { invoice, paidDeltaPaise, paymentMethod, paymentReference, actorUserId, actorRole } = params;
  const nextPaid = Math.min(invoice.grand_total_paise, invoice.amount_paid_paise + paidDeltaPaise);
  const nextBalance = Math.max(0, invoice.grand_total_paise - nextPaid);
  const nextStatus: InvoicePaymentStatus =
    nextBalance === 0 ? 'paid' : nextPaid > 0 ? 'partially_paid' : 'unpaid';

  const { error } = await supabase
    .from('gst_invoices')
    .update({
      amount_paid_paise: nextPaid,
      balance_due_paise: nextBalance,
      payment_status: nextStatus,
      payment_method: paymentMethod,
      payment_reference: paymentReference,
    })
    .eq('id', invoice.id);

  if (error) return { ok: false, error: error.message };

  const book: AccountingLedgerEntry['book'] =
    paymentMethod.toLowerCase().includes('cash') ? 'cash_book' : 'bank_book';

  await supabase.from('accounting_ledger_entries').insert([
    {
      restaurant_id: invoice.restaurant_id,
      entry_date: new Date().toISOString().slice(0, 10),
      voucher_ref: invoice.invoice_number,
      voucher_type: 'receipt',
      book,
      account_name: book === 'cash_book' ? 'Cash Drawer A/c' : 'Bank / UPI Settlement A/c',
      party_name: invoice.buyer_name,
      invoice_id: invoice.id,
      debit_paise: paidDeltaPaise,
      credit_paise: 0,
      description: `Payment received via ${paymentMethod} (${paymentReference})`,
      is_sample: invoice.is_sample,
      created_by: actorUserId,
    },
    {
      restaurant_id: invoice.restaurant_id,
      entry_date: new Date().toISOString().slice(0, 10),
      voucher_ref: invoice.invoice_number,
      voucher_type: 'receipt',
      book: 'customer_ledger',
      account_name: 'Accounts Receivable',
      party_name: invoice.buyer_name,
      invoice_id: invoice.id,
      debit_paise: 0,
      credit_paise: paidDeltaPaise,
      description: `Settlement against ${invoice.invoice_number}`,
      is_sample: invoice.is_sample,
      created_by: actorUserId,
    },
  ]);

  await supabase.from('invoice_audit_events').insert({
    restaurant_id: invoice.restaurant_id,
    invoice_id: invoice.id,
    actor_user_id: actorUserId,
    actor_role: actorRole,
    action: 'payment.recorded',
    new_value: {
      paid_delta_paise: paidDeltaPaise,
      payment_method: paymentMethod,
      payment_reference: paymentReference,
      payment_status: nextStatus,
    },
    reason: 'Payment collection confirmed',
  });

  return { ok: true };
}

export async function createExpenseInSupabase(
  expense: Omit<BusinessExpenseRecord, 'id' | 'created_at'>,
  actorUserId: string
): Promise<{ ok: boolean; record?: BusinessExpenseRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };

  const { data, error } = await supabase
    .from('business_expenses')
    .insert({
      restaurant_id: expense.restaurant_id,
      supplier_id: expense.supplier_id,
      expense_number: expense.expense_number,
      category: expense.category,
      description: expense.description,
      expense_date: expense.expense_date,
      subtotal_paise: expense.subtotal_paise,
      gst_paise: expense.gst_paise,
      total_paise: expense.total_paise,
      itc_eligible: expense.itc_eligible,
      itc_status: expense.itc_status,
      payment_method: expense.payment_method,
      payment_status: expense.payment_status,
      approval_status: expense.approval_status,
      receipt_url: expense.receipt_url,
      is_sample: expense.is_sample,
      created_by: actorUserId,
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };

  const isPurchase = expense.category === 'food_purchases' || expense.category === 'ingredients';
  const cashOrBank = expense.payment_method.toLowerCase().includes('cash') ? 'cash_book' : 'bank_book';

  await supabase.from('accounting_ledger_entries').insert([
    {
      restaurant_id: expense.restaurant_id,
      entry_date: expense.expense_date,
      voucher_ref: expense.expense_number,
      voucher_type: isPurchase ? 'purchase' : 'expense',
      book: isPurchase ? 'purchase_register' : 'expense_register',
      account_name: isPurchase ? 'Direct Kitchen Purchases' : `Operating Expense (${expense.category})`,
      party_name: expense.supplier_name || 'Vendor / Utility',
      debit_paise: expense.total_paise,
      credit_paise: 0,
      description: expense.description,
      is_sample: expense.is_sample,
      created_by: actorUserId,
    },
    {
      restaurant_id: expense.restaurant_id,
      entry_date: expense.expense_date,
      voucher_ref: expense.expense_number,
      voucher_type: 'payment_out',
      book: expense.payment_status === 'paid' ? cashOrBank : 'supplier_ledger',
      account_name:
        expense.payment_status === 'paid'
          ? cashOrBank === 'cash_book'
            ? 'Petty Cash Drawer'
            : 'Bank Payment A/c'
          : 'Accounts Payable (Suppliers)',
      party_name: expense.supplier_name || 'Vendor / Utility',
      debit_paise: 0,
      credit_paise: expense.total_paise,
      description: `${expense.payment_status === 'paid' ? 'Paid' : 'Payable'}: ${expense.expense_number}`,
      is_sample: expense.is_sample,
      created_by: actorUserId,
    },
  ]);

  const row = data as Record<string, unknown>;
  return {
    ok: true,
    record: {
      ...expense,
      id: String(row.id),
      created_at: String(row.created_at),
    },
  };
}

export async function updateMenuItemGstPricingInSupabase(
  menuItemId: string,
  fields: {
    price_cents?: number;
    hsn_sac?: string;
    gst_rate?: number;
    tax_classification?: string;
    is_tax_inclusive?: boolean;
    discount_eligible?: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(menuItemId)) return { ok: true };
  const { error } = await supabase.from('menu_items').update(fields).eq('id', menuItemId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateTablePricingInSupabase(
  tableId: string,
  fields: {
    indoor_outdoor?: string;
    reservation_charge_cents?: number;
    minimum_spend_cents?: number;
    booking_deposit_cents?: number;
    charge_sac_code?: string;
    charge_gst_rate?: number;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(tableId)) return { ok: true };
  const { error } = await supabase.from('restaurant_tables').update(fields).eq('id', tableId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function clearSampleBillingFromSupabase(restaurantId?: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const applyFilter = <T extends { eq: (col: string, val: unknown) => T }>(query: T) =>
    restaurantId ? query.eq('is_sample', true).eq('restaurant_id', restaurantId) : query.eq('is_sample', true);

  await applyFilter(supabase.from('accounting_ledger_entries').delete() as never);
  await applyFilter(supabase.from('business_expenses').delete() as never);
  await applyFilter(supabase.from('gst_invoices').delete() as never);
}
