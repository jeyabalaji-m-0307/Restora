// ============================================================================
// RESTORA UNIFIED INDIAN GST BILLING, PRICING & ACCOUNTING CONTEXT
// Synchronizes business_gst_settings, gst_invoices, gst_invoice_items,
// business_expenses, accounting_ledger_entries, and invoice_audit_events
// across Customer, Staff, Owner, and Admin portals with SAMPLE DATA isolation.
// ============================================================================

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './useAuth';
import { isDemoModeEnabled } from '../config/environment';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import {
  buildAdjustmentNoteDraft,
  buildGstQrVerificationPayload,
  calculateGstInvoiceTotals,
  getIndianFinancialYear,
  type AccountingLedgerEntry,
  type BusinessExpenseRecord,
  type BusinessGstSettings,
  type GstInvoiceRecord,
  type GstLineDraftInput,
  type GstTablePricingConfig,
  type InvoiceAuditEvent,
  type InvoiceType,
} from '../services/gst/gstCalculator';
import {
  buildDefaultBusinessGstSettings,
  createInitialSampleGstState,
  SAMPLE_GST_MENU_ITEMS,
  SAMPLE_GST_TABLES,
  SHOWCASE_BUSINESS_GST_SETTINGS,
  type SampleMenuCatalogItem,
} from '../services/gst/gstShowcaseData';
import {
  clearSampleBillingFromSupabase,
  createExpenseInSupabase,
  createOrUpdateDraftInvoiceInSupabase,
  fetchGstEcosystemFromSupabase,
  finalizeInvoiceInSupabaseRpc,
  recordInvoicePaymentInSupabase,
  saveBusinessGstSettingsInSupabase,
  updateMenuItemGstPricingInSupabase,
  updateTablePricingInSupabase,
} from '../services/gst/gstBillingService';

const SAMPLE_STORAGE_KEY = 'restora_gst_accounting_sample_v1';
const SHOW_SAMPLE_PREF_KEY = 'restora_gst_show_sample_pref_v1';

export interface CreateDraftInvoiceArgs {
  restaurantId: string;
  orderId?: string | null;
  reservationId?: string | null;
  customerProfileId?: string | null;
  buyerName: string;
  buyerEmail?: string | null;
  buyerPhone?: string | null;
  buyerGstin?: string | null;
  placeOfSupplyStateCode?: string;
  placeOfSupplyStateName?: string;
  tableNumber?: string | null;
  orderNumber?: string | null;
  staffName?: string | null;
  lines: GstLineDraftInput[];
  invoiceDiscountPaise?: number;
  serviceChargeRatePct?: number;
  applyRoundOff?: boolean;
  requestedType?: InvoiceType;
  notes?: string | null;
  submitForReview?: boolean;
  isSample?: boolean;
}

export interface GstBillingContextValue {
  loading: boolean;
  syncSource: 'supabase' | 'sample_fallback';
  lastSyncedAt: string | null;
  showSampleData: boolean;
  setShowSampleData: (show: boolean) => void;
  settingsByRestaurant: Record<string, BusinessGstSettings>;
  getSettingsForRestaurant: (restaurantId: string) => BusinessGstSettings;
  invoices: GstInvoiceRecord[];
  expenses: BusinessExpenseRecord[];
  ledgerEntries: AccountingLedgerEntry[];
  auditEvents: InvoiceAuditEvent[];
  sampleMenuItems: SampleMenuCatalogItem[];
  sampleTables: GstTablePricingConfig[];
  refreshGstData: () => Promise<void>;
  saveGstSettings: (settings: BusinessGstSettings) => Promise<{ ok: boolean; error?: string }>;
  createDraftInvoice: (
    args: CreateDraftInvoiceArgs
  ) => Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }>;
  updateDraftInvoice: (
    invoiceId: string,
    patch: Partial<CreateDraftInvoiceArgs>
  ) => Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }>;
  submitInvoiceForReview: (invoiceId: string) => Promise<{ ok: boolean; error?: string }>;
  finalizeInvoice: (
    invoiceId: string,
    buyerGstin?: string | null
  ) => Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }>;
  recordInvoicePayment: (params: {
    invoiceId: string;
    amountPaise: number;
    paymentMethod: string;
    paymentReference: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  issueAdjustmentNote: (params: {
    parentInvoiceId: string;
    noteType: 'credit_note' | 'debit_note';
    taxablePaise: number;
    gstRate: number;
    reason: string;
  }) => Promise<{ ok: boolean; note?: GstInvoiceRecord; error?: string }>;
  cancelDraftOrPendingInvoice: (
    invoiceId: string,
    reason: string
  ) => Promise<{ ok: boolean; error?: string }>;
  addBusinessExpense: (
    expense: Omit<BusinessExpenseRecord, 'id' | 'created_at' | 'expense_number'>
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleExpenseItc: (
    expenseId: string,
    itcEligible: boolean,
    itcStatus: BusinessExpenseRecord['itc_status']
  ) => Promise<{ ok: boolean; error?: string }>;
  updateSampleMenuItem: (id: string, patch: Partial<SampleMenuCatalogItem>) => Promise<{ ok: boolean; error?: string }>;
  updateSampleTable: (id: string, patch: Partial<GstTablePricingConfig>) => Promise<{ ok: boolean; error?: string }>;
  resetSampleAccountingData: () => Promise<void>;
  removeAllSampleData: () => Promise<void>;
}

const GstBillingContext = createContext<GstBillingContextValue | null>(null);

function readPersistedSampleState() {
  const initial = createInitialSampleGstState();
  if (typeof window === 'undefined') {
    return {
      ...initial,
      settings: { ...SHOWCASE_BUSINESS_GST_SETTINGS },
      menuItems: [...SAMPLE_GST_MENU_ITEMS],
      tables: [...SAMPLE_GST_TABLES],
    };
  }
  try {
    const raw = localStorage.getItem(SAMPLE_STORAGE_KEY);
    if (!raw) {
      return {
        ...initial,
        settings: { ...SHOWCASE_BUSINESS_GST_SETTINGS },
        menuItems: [...SAMPLE_GST_MENU_ITEMS],
        tables: [...SAMPLE_GST_TABLES],
      };
    }
    const parsed = JSON.parse(raw) as Partial<ReturnType<typeof createInitialSampleGstState>> & {
      settings?: Record<string, BusinessGstSettings>;
      menuItems?: SampleMenuCatalogItem[];
      tables?: GstTablePricingConfig[];
    };
    return {
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : initial.invoices,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : initial.expenses,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : initial.ledger,
      auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : initial.auditEvents,
      settings: parsed.settings || { ...SHOWCASE_BUSINESS_GST_SETTINGS },
      menuItems: Array.isArray(parsed.menuItems) ? parsed.menuItems : [...SAMPLE_GST_MENU_ITEMS],
      tables: Array.isArray(parsed.tables) ? parsed.tables : [...SAMPLE_GST_TABLES],
    };
  } catch {
    return {
      ...initial,
      settings: { ...SHOWCASE_BUSINESS_GST_SETTINGS },
      menuItems: [...SAMPLE_GST_MENU_ITEMS],
      tables: [...SAMPLE_GST_TABLES],
    };
  }
}

export const GstBillingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const [loading, setLoading] = useState(false);
  const [syncSource, setSyncSource] = useState<'supabase' | 'sample_fallback'>('sample_fallback');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [showSampleData, setShowSampleDataState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem(SHOW_SAMPLE_PREF_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
    return true; // Visible clearly as SAMPLE DATA until explicitly toggled off
  });

  const initialSample = useMemo(() => readPersistedSampleState(), []);

  const [liveSettings, setLiveSettings] = useState<Record<string, BusinessGstSettings>>({});
  const [liveInvoices, setLiveInvoices] = useState<GstInvoiceRecord[]>([]);
  const [liveExpenses, setLiveExpenses] = useState<BusinessExpenseRecord[]>([]);
  const [liveLedger, setLiveLedger] = useState<AccountingLedgerEntry[]>([]);
  const [liveAudit, setLiveAudit] = useState<InvoiceAuditEvent[]>([]);

  const [sampleSettings, setSampleSettings] = useState<Record<string, BusinessGstSettings>>(
    initialSample.settings
  );
  const [sampleInvoices, setSampleInvoices] = useState<GstInvoiceRecord[]>(initialSample.invoices);
  const [sampleExpenses, setSampleExpenses] = useState<BusinessExpenseRecord[]>(
    initialSample.expenses
  );
  const [sampleLedger, setSampleLedger] = useState<AccountingLedgerEntry[]>(initialSample.ledger);
  const [sampleAudit, setSampleAudit] = useState<InvoiceAuditEvent[]>(initialSample.auditEvents);
  const [sampleMenuItems, setSampleMenuItems] = useState<SampleMenuCatalogItem[]>(
    initialSample.menuItems
  );
  const [sampleTables, setSampleTables] = useState<GstTablePricingConfig[]>(initialSample.tables);

  const persistSample = useCallback(
    (next: {
      invoices: GstInvoiceRecord[];
      expenses: BusinessExpenseRecord[];
      ledger: AccountingLedgerEntry[];
      auditEvents: InvoiceAuditEvent[];
      settings: Record<string, BusinessGstSettings>;
      menuItems: SampleMenuCatalogItem[];
      tables: GstTablePricingConfig[];
    }) => {
      if (typeof window === 'undefined') return;
      try {
        localStorage.setItem(SAMPLE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota warnings safely
      }
    },
    []
  );

  const setShowSampleData = useCallback((show: boolean) => {
    setShowSampleDataState(show);
    if (typeof window !== 'undefined') {
      localStorage.setItem(SHOW_SAMPLE_PREF_KEY, show ? 'true' : 'false');
    }
  }, []);

  const refreshGstData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setSyncSource('sample_fallback');
      return;
    }
    setLoading(true);
    try {
      const snap = await fetchGstEcosystemFromSupabase();
      if (snap) {
        setLiveSettings(snap.settingsByRestaurant);
        setLiveInvoices(snap.invoices);
        setLiveExpenses(snap.expenses);
        setLiveLedger(snap.ledger);
        setLiveAudit(snap.auditEvents);
        setSyncSource('supabase');
        setLastSyncedAt(new Date().toISOString());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshGstData();
  }, [refreshGstData, user?.id]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) return;
    const unsubscribe = subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-gst-billing-${user.id}`,
      tables: [
        { table: 'business_gst_settings' },
        { table: 'gst_invoices' },
        { table: 'business_expenses' },
        { table: 'accounting_ledger_entries' },
      ],
      onSync: () => {
        void refreshGstData();
      },
    });
    return unsubscribe;
  }, [refreshGstData, user?.id]);

  const settingsByRestaurant = useMemo(
    () => ({
      ...sampleSettings,
      ...liveSettings,
    }),
    [liveSettings, sampleSettings]
  );

  const getSettingsForRestaurant = useCallback(
    (restaurantId: string): BusinessGstSettings => {
      return (
        settingsByRestaurant[restaurantId] || buildDefaultBusinessGstSettings(restaurantId)
      );
    },
    [settingsByRestaurant]
  );

  const invoices = useMemo(() => {
    if (!showSampleData) return liveInvoices.filter((i) => !i.is_sample);
    const liveIds = new Set(liveInvoices.map((i) => i.id));
    return [...liveInvoices, ...sampleInvoices.filter((s) => !liveIds.has(s.id))];
  }, [liveInvoices, sampleInvoices, showSampleData]);

  const expenses = useMemo(() => {
    if (!showSampleData) return liveExpenses.filter((e) => !e.is_sample);
    const liveIds = new Set(liveExpenses.map((e) => e.id));
    return [...liveExpenses, ...sampleExpenses.filter((s) => !liveIds.has(s.id))];
  }, [liveExpenses, sampleExpenses, showSampleData]);

  const ledgerEntries = useMemo(() => {
    if (!showSampleData) return liveLedger.filter((l) => !l.is_sample);
    const liveIds = new Set(liveLedger.map((l) => l.id));
    return [...liveLedger, ...sampleLedger.filter((s) => !liveIds.has(s.id))];
  }, [liveLedger, sampleLedger, showSampleData]);

  const auditEvents = useMemo(() => {
    const combined = showSampleData ? [...liveAudit, ...sampleAudit] : [...liveAudit];
    return combined.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [liveAudit, sampleAudit, showSampleData]);

  const saveGstSettings = useCallback(
    async (next: BusinessGstSettings): Promise<{ ok: boolean; error?: string }> => {
      if (role !== 'restaurant_owner' && role !== 'super_admin' && !isDemoModeEnabled()) {
        return { ok: false, error: 'Only Owners or Administrators can edit business GST settings.' };
      }

      if (user?.id && isSupabaseConfigured) {
        const res = await saveBusinessGstSettingsInSupabase(next, user.id, role || 'restaurant_owner');
        if (!res.ok) return res;
        await refreshGstData();
        return { ok: true };
      }

      const updated = { ...sampleSettings, [next.restaurant_id]: next };
      setSampleSettings(updated);
      persistSample({
        invoices: sampleInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: [
          {
            id: `aud-${Date.now()}`,
            restaurant_id: next.restaurant_id,
            invoice_id: null,
            actor_user_id: user?.id || null,
            actor_role: role || 'restaurant_owner',
            action: 'gst_settings.updated',
            previous_value: null,
            new_value: { gst_registration_status: next.gst_registration_status, prefix: next.invoice_prefix },
            reason: 'Updated business GST & invoice configuration',
            created_at: new Date().toISOString(),
          },
          ...sampleAudit,
        ],
        settings: updated,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const createDraftInvoice = useCallback(
    async (
      args: CreateDraftInvoiceArgs
    ): Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }> => {
      if (!args.lines.length) {
        return { ok: false, error: 'Add at least one item or table charge to build a GST bill.' };
      }

      const settings = getSettingsForRestaurant(args.restaurantId);
      const calc = calculateGstInvoiceTotals({
        settings,
        lines: args.lines,
        placeOfSupplyStateCode: args.placeOfSupplyStateCode,
        placeOfSupplyStateName: args.placeOfSupplyStateName,
        invoiceDiscountPaise: args.invoiceDiscountPaise,
        serviceChargeRatePct: args.serviceChargeRatePct,
        applyRoundOff: args.applyRoundOff,
        requestedType: args.requestedType,
      });

      const nowIso = new Date().toISOString();
      const draftNumber = `DRAFT-${Date.now().toString().slice(-6)}`;
      const isSample = Boolean(args.isSample ?? (!user?.id || isDemoModeEnabled()));
      const draftId = `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const record: GstInvoiceRecord = {
        id: draftId,
        restaurant_id: args.restaurantId,
        order_id: args.orderId ?? null,
        reservation_id: args.reservationId ?? null,
        customer_profile_id: args.customerProfileId ?? (role === 'customer' ? user?.id ?? null : null),
        created_by: user?.id ?? null,
        approved_by: null,
        parent_invoice_id: null,
        invoice_number: draftNumber,
        invoice_type: calc.invoiceType,
        invoice_status: args.submitForReview ? 'pending_review' : 'draft',
        payment_status: 'unpaid',
        financial_year: settings.financial_year || getIndianFinancialYear(),
        invoice_date: nowIso.slice(0, 10),
        place_of_supply_state: calc.placeOfSupplyState,
        place_of_supply_code: calc.placeOfSupplyCode,
        supply_type: calc.supplyType,
        reverse_charge: settings.reverse_charge_applicable,
        seller_legal_name: settings.legal_business_name,
        seller_trade_name: settings.trade_name,
        seller_gstin: settings.gstin,
        seller_address: settings.registered_address,
        seller_state: settings.state,
        seller_state_code: settings.state_code,
        seller_gst_status: settings.gst_registration_status,
        seller_gst_verified: settings.is_gst_verified,
        buyer_name: args.buyerName.trim() || 'Walk-in Diner',
        buyer_email: args.buyerEmail || null,
        buyer_phone: args.buyerPhone || null,
        buyer_gstin: args.buyerGstin?.trim().toUpperCase() || null,
        table_number: args.tableNumber || null,
        order_number: args.orderNumber || null,
        staff_name: args.staffName || null,
        subtotal_paise: calc.subtotalPaise,
        discount_paise: calc.discountPaise,
        taxable_value_paise: calc.taxableValuePaise,
        cgst_paise: calc.cgstPaise,
        sgst_paise: calc.sgstPaise,
        igst_paise: calc.igstPaise,
        service_charge_paise: calc.serviceChargePaise,
        table_charge_paise: calc.tableChargePaise,
        table_gst_paise: calc.tableGstPaise,
        round_off_paise: calc.roundOffPaise,
        grand_total_paise: calc.grandTotalPaise,
        amount_paid_paise: 0,
        balance_due_paise: calc.grandTotalPaise,
        payment_method: null,
        payment_reference: null,
        tax_rate_summary: calc.taxRateSummary,
        e_invoice_irn: null,
        e_invoice_status: settings.e_invoice_enabled ? 'ready_not_configured' : 'not_applicable',
        e_way_bill_number: null,
        qr_payload: null,
        notes: args.notes || null,
        rejection_reason: null,
        is_sample: isSample,
        finalized_at: null,
        created_at: nowIso,
        updated_at: nowIso,
        items: calc.items.map((item) => ({ ...item, invoice_id: draftId })),
      };
      record.qr_payload = buildGstQrVerificationPayload(record);

      if (user?.id && isSupabaseConfigured && !isSample) {
        const res = await createOrUpdateDraftInvoiceInSupabase(record, user.id, role || 'authenticated');
        if (!res.ok) return { ok: false, error: res.error };
        await refreshGstData();
        return { ok: true, invoice: res.record };
      }

      const nextInvoices = [record, ...sampleInvoices];
      setSampleInvoices(nextInvoices);
      const nextAudit: InvoiceAuditEvent[] = [
        {
          id: `aud-${Date.now()}`,
          restaurant_id: record.restaurant_id,
          invoice_id: record.id,
          actor_user_id: user?.id || null,
          actor_role: role || 'staff',
          action: args.submitForReview ? 'invoice.submitted_for_review' : 'invoice.draft_created',
          previous_value: null,
          new_value: { invoice_number: record.invoice_number, grand_total_paise: record.grand_total_paise },
          reason: record.notes || 'Created draft bill',
          created_at: nowIso,
        },
        ...sampleAudit,
      ];
      setSampleAudit(nextAudit);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: nextAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true, invoice: record };
    },
    [
      getSettingsForRestaurant,
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const updateDraftInvoice = useCallback(
    async (
      invoiceId: string,
      patch: Partial<CreateDraftInvoiceArgs>
    ): Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }> => {
      const existing = invoices.find((i) => i.id === invoiceId);
      if (!existing) return { ok: false, error: 'Invoice not found.' };
      if (['issued', 'corrected_by_note', 'cancelled'].includes(existing.invoice_status)) {
        return {
          ok: false,
          error: `Finalized document ${existing.invoice_number} is locked. Issue a Credit Note or Debit Note for adjustments.`,
        };
      }

      const settings = getSettingsForRestaurant(existing.restaurant_id);
      const lines: GstLineDraftInput[] =
        patch.lines ??
        existing.items.map((item) => ({
          id: item.id,
          menu_item_id: item.menu_item_id,
          description: item.description,
          hsn_sac: item.hsn_sac,
          quantity: item.quantity,
          unit_rate_paise: item.unit_rate_paise,
          discount_paise: item.discount_paise,
          gst_rate: item.gst_rate,
          is_tax_inclusive: item.is_tax_inclusive,
          supply_category: item.supply_category,
        }));

      const calc = calculateGstInvoiceTotals({
        settings,
        lines,
        placeOfSupplyStateCode: patch.placeOfSupplyStateCode || existing.place_of_supply_code,
        placeOfSupplyStateName: patch.placeOfSupplyStateName || existing.place_of_supply_state,
        invoiceDiscountPaise: patch.invoiceDiscountPaise ?? 0,
        serviceChargeRatePct: patch.serviceChargeRatePct ?? 0,
        applyRoundOff: patch.applyRoundOff,
        requestedType: patch.requestedType || existing.invoice_type,
        amountPaidPaise: existing.amount_paid_paise,
        invoiceId: existing.id,
      });

      const nowIso = new Date().toISOString();
      const updated: GstInvoiceRecord = {
        ...existing,
        buyer_name: patch.buyerName ?? existing.buyer_name,
        buyer_email: patch.buyerEmail !== undefined ? patch.buyerEmail : existing.buyer_email,
        buyer_phone: patch.buyerPhone !== undefined ? patch.buyerPhone : existing.buyer_phone,
        buyer_gstin: patch.buyerGstin !== undefined ? patch.buyerGstin : existing.buyer_gstin,
        table_number: patch.tableNumber !== undefined ? patch.tableNumber : existing.table_number,
        notes: patch.notes !== undefined ? patch.notes : existing.notes,
        invoice_status: patch.submitForReview ? 'pending_review' : existing.invoice_status,
        place_of_supply_code: calc.placeOfSupplyCode,
        place_of_supply_state: calc.placeOfSupplyState,
        supply_type: calc.supplyType,
        invoice_type: calc.invoiceType,
        subtotal_paise: calc.subtotalPaise,
        discount_paise: calc.discountPaise,
        taxable_value_paise: calc.taxableValuePaise,
        cgst_paise: calc.cgstPaise,
        sgst_paise: calc.sgstPaise,
        igst_paise: calc.igstPaise,
        service_charge_paise: calc.serviceChargePaise,
        table_charge_paise: calc.tableChargePaise,
        table_gst_paise: calc.tableGstPaise,
        round_off_paise: calc.roundOffPaise,
        grand_total_paise: calc.grandTotalPaise,
        balance_due_paise: calc.balanceDuePaise,
        tax_rate_summary: calc.taxRateSummary,
        updated_at: nowIso,
        items: calc.items,
      };
      updated.qr_payload = buildGstQrVerificationPayload(updated);

      if (user?.id && isSupabaseConfigured && !existing.is_sample) {
        const res = await createOrUpdateDraftInvoiceInSupabase(updated, user.id, role || 'staff');
        if (!res.ok) return { ok: false, error: res.error };
        await refreshGstData();
        return { ok: true, invoice: res.record };
      }

      const nextInvoices = sampleInvoices.map((i) => (i.id === invoiceId ? updated : i));
      setSampleInvoices(nextInvoices);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true, invoice: updated };
    },
    [
      getSettingsForRestaurant,
      invoices,
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const submitInvoiceForReview = useCallback(
    async (invoiceId: string) => {
      const res = await updateDraftInvoice(invoiceId, { submitForReview: true });
      return { ok: res.ok, error: res.error };
    },
    [updateDraftInvoice]
  );

  const finalizeInvoice = useCallback(
    async (
      invoiceId: string,
      buyerGstin?: string | null
    ): Promise<{ ok: boolean; invoice?: GstInvoiceRecord; error?: string }> => {
      const inv = invoices.find((i) => i.id === invoiceId);
      if (!inv) return { ok: false, error: 'Invoice not found.' };
      if (inv.invoice_status === 'issued') return { ok: true, invoice: inv };

      const settings = getSettingsForRestaurant(inv.restaurant_id);
      if (
        role === 'restaurant_staff' &&
        settings.require_owner_approval_before_issue
      ) {
        return {
          ok: false,
          error: 'This property requires Owner approval before finalizing GST invoices. Submit for Owner review instead.',
        };
      }

      if (user?.id && isSupabaseConfigured && !inv.is_sample && /^[0-9a-f]{8}-/i.test(inv.id)) {
        const res = await finalizeInvoiceInSupabaseRpc(inv.id, buyerGstin);
        if (!res.ok) return { ok: false, error: res.error };
        await refreshGstData();
        return { ok: true };
      }

      const seq = settings.next_invoice_seq || 1;
      const prefix = (settings.invoice_prefix || 'RST').toUpperCase();
      const fy = settings.financial_year || getIndianFinancialYear();
      const issuedNumber = `${prefix}/${fy}/${String(seq).padStart(4, '0')}`;
      const nowIso = new Date().toISOString();

      const issued: GstInvoiceRecord = {
        ...inv,
        invoice_number: issuedNumber,
        invoice_status: 'issued',
        approved_by: user?.id || 'owner-sample',
        buyer_gstin: buyerGstin?.trim().toUpperCase() || inv.buyer_gstin,
        finalized_at: nowIso,
        updated_at: nowIso,
      };
      issued.qr_payload = buildGstQrVerificationPayload(issued);

      const nextSettings = {
        ...sampleSettings,
        [settings.restaurant_id]: { ...settings, next_invoice_seq: seq + 1 },
      };
      const nextInvoices = sampleInvoices.map((i) => (i.id === invoiceId ? issued : i));
      const newLedger: AccountingLedgerEntry[] = [
        {
          id: `ldg-sal-${Date.now()}`,
          restaurant_id: issued.restaurant_id,
          entry_date: issued.invoice_date,
          voucher_ref: issuedNumber,
          voucher_type: 'sales',
          book: 'sales_register',
          account_name: 'Hospitality Sales',
          party_name: issued.buyer_name,
          invoice_id: issued.id,
          debit_paise: 0,
          credit_paise: issued.taxable_value_paise + issued.service_charge_paise,
          description: `Finalized GST Invoice ${issuedNumber}`,
          is_sample: issued.is_sample,
          created_at: nowIso,
        },
        {
          id: `ldg-ar-${Date.now()}`,
          restaurant_id: issued.restaurant_id,
          entry_date: issued.invoice_date,
          voucher_ref: issuedNumber,
          voucher_type: 'sales',
          book: 'customer_ledger',
          account_name: 'Accounts Receivable',
          party_name: issued.buyer_name,
          invoice_id: issued.id,
          debit_paise: issued.grand_total_paise,
          credit_paise: 0,
          description: `Receivable on ${issuedNumber}`,
          is_sample: issued.is_sample,
          created_at: nowIso,
        },
        ...(issued.cgst_paise + issued.sgst_paise + issued.igst_paise > 0
          ? [
              {
                id: `ldg-gst-${Date.now()}`,
                restaurant_id: issued.restaurant_id,
                entry_date: issued.invoice_date,
                voucher_ref: issuedNumber,
                voucher_type: 'sales' as const,
                book: 'gst_liability' as const,
                account_name: 'Output GST Payable',
                party_name: issued.buyer_name,
                invoice_id: issued.id,
                debit_paise: 0,
                credit_paise: issued.cgst_paise + issued.sgst_paise + issued.igst_paise,
                description: `GST Output on ${issuedNumber}`,
                is_sample: issued.is_sample,
                created_at: nowIso,
              },
            ]
          : []),
        ...sampleLedger,
      ];
      const nextAudit: InvoiceAuditEvent[] = [
        {
          id: `aud-${Date.now()}`,
          restaurant_id: issued.restaurant_id,
          invoice_id: issued.id,
          actor_user_id: user?.id || null,
          actor_role: role || 'restaurant_owner',
          action: 'invoice.finalized',
          previous_value: { invoice_number: inv.invoice_number, invoice_status: inv.invoice_status },
          new_value: { invoice_number: issuedNumber, grand_total_paise: issued.grand_total_paise },
          reason: 'Sequential GST invoice finalized and posted to ledger',
          created_at: nowIso,
        },
        ...sampleAudit,
      ];

      setSampleSettings(nextSettings);
      setSampleInvoices(nextInvoices);
      setSampleLedger(newLedger);
      setSampleAudit(nextAudit);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: newLedger,
        auditEvents: nextAudit,
        settings: nextSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true, invoice: issued };
    },
    [
      getSettingsForRestaurant,
      invoices,
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const recordInvoicePayment = useCallback(
    async (params: {
      invoiceId: string;
      amountPaise: number;
      paymentMethod: string;
      paymentReference: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const inv = invoices.find((i) => i.id === params.invoiceId);
      if (!inv) return { ok: false, error: 'Invoice not found.' };
      if (params.amountPaise <= 0) {
        return { ok: false, error: 'Payment amount must be greater than ₹0.' };
      }

      if (user?.id && isSupabaseConfigured && !inv.is_sample) {
        const res = await recordInvoicePaymentInSupabase({
          invoice: inv,
          paidDeltaPaise: params.amountPaise,
          paymentMethod: params.paymentMethod,
          paymentReference: params.paymentReference,
          actorUserId: user.id,
          actorRole: role || 'staff',
        });
        if (!res.ok) return res;
        await refreshGstData();
        return { ok: true };
      }

      const nextPaid = Math.min(inv.grand_total_paise, inv.amount_paid_paise + params.amountPaise);
      const nextBalance = Math.max(0, inv.grand_total_paise - nextPaid);
      const nowIso = new Date().toISOString();
      const updated: GstInvoiceRecord = {
        ...inv,
        amount_paid_paise: nextPaid,
        balance_due_paise: nextBalance,
        payment_status: nextBalance === 0 ? 'paid' : 'partially_paid',
        payment_method: params.paymentMethod,
        payment_reference: params.paymentReference,
        updated_at: nowIso,
      };
      const book = params.paymentMethod.toLowerCase().includes('cash') ? 'cash_book' : 'bank_book';
      const nextLedger: AccountingLedgerEntry[] = [
        {
          id: `ldg-pay-${Date.now()}`,
          restaurant_id: inv.restaurant_id,
          entry_date: nowIso.slice(0, 10),
          voucher_ref: inv.invoice_number,
          voucher_type: 'receipt',
          book,
          account_name: book === 'cash_book' ? 'Cash Drawer A/c' : 'Bank / UPI Settlement A/c',
          party_name: inv.buyer_name,
          invoice_id: inv.id,
          debit_paise: params.amountPaise,
          credit_paise: 0,
          description: `Payment (${params.paymentMethod}) Ref: ${params.paymentReference}`,
          is_sample: inv.is_sample,
          created_at: nowIso,
        },
        ...sampleLedger,
      ];
      const nextInvoices = sampleInvoices.map((i) => (i.id === inv.id ? updated : i));
      setSampleInvoices(nextInvoices);
      setSampleLedger(nextLedger);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: nextLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      invoices,
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const issueAdjustmentNote = useCallback(
    async (params: {
      parentInvoiceId: string;
      noteType: 'credit_note' | 'debit_note';
      taxablePaise: number;
      gstRate: number;
      reason: string;
    }): Promise<{ ok: boolean; note?: GstInvoiceRecord; error?: string }> => {
      if (role !== 'restaurant_owner' && role !== 'super_admin' && !isDemoModeEnabled()) {
        return { ok: false, error: 'Only Restaurant Owners or Admins can issue Credit/Debit Notes.' };
      }
      const parent = invoices.find((i) => i.id === params.parentInvoiceId);
      if (!parent) return { ok: false, error: 'Parent invoice not found.' };
      if (parent.invoice_status !== 'issued' && parent.invoice_status !== 'corrected_by_note') {
        return { ok: false, error: 'Credit/Debit Notes can only reference issued invoices.' };
      }

      const prefix = params.noteType === 'credit_note' ? 'CN' : 'DN';
      const noteNumber = `${prefix}/${parent.financial_year}/${Date.now().toString().slice(-4)}`;
      const built = buildAdjustmentNoteDraft(
        parent,
        params.noteType,
        params.taxablePaise,
        params.gstRate,
        params.reason,
        noteNumber
      );
      if (!built.ok) return { ok: false, error: built.error };
      const noteRecord = built.draft;

      if (user?.id && isSupabaseConfigured && !parent.is_sample) {
        const created = await createOrUpdateDraftInvoiceInSupabase(
          noteRecord,
          user.id,
          role || 'restaurant_owner'
        );
        if (!created.ok) return { ok: false, error: created.error };
        await refreshGstData();
        return { ok: true, note: created.record };
      }

      const nextInvoices = [
        noteRecord,
        ...sampleInvoices.map((i) =>
          i.id === parent.id ? { ...i, invoice_status: 'corrected_by_note' as const } : i
        ),
      ];
      const nowIso = new Date().toISOString();
      const nextAudit: InvoiceAuditEvent[] = [
        {
          id: `aud-note-${Date.now()}`,
          restaurant_id: parent.restaurant_id,
          invoice_id: parent.id,
          actor_user_id: user?.id || null,
          actor_role: role || 'restaurant_owner',
          action:
            params.noteType === 'credit_note'
              ? 'invoice.credit_note_issued'
              : 'invoice.debit_note_issued',
          previous_value: { invoice_number: parent.invoice_number },
          new_value: { note_number: noteNumber, grand_total_paise: noteRecord.grand_total_paise },
          reason: params.reason,
          created_at: nowIso,
        },
        ...sampleAudit,
      ];
      setSampleInvoices(nextInvoices);
      setSampleAudit(nextAudit);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: nextAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true, note: noteRecord };
    },
    [
      invoices,
      persistSample,
      refreshGstData,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const cancelDraftOrPendingInvoice = useCallback(
    async (invoiceId: string, reason: string): Promise<{ ok: boolean; error?: string }> => {
      const target = invoices.find((i) => i.id === invoiceId);
      if (!target) return { ok: false, error: 'Invoice not found.' };
      if (target.invoice_status === 'issued' && !target.is_sample && role !== 'super_admin') {
        return {
          ok: false,
          error: 'Finalized GST invoices cannot be deleted or cancelled directly. Issue a Credit Note.',
        };
      }
      const nextInvoices = sampleInvoices.map((i) =>
        i.id === invoiceId
          ? { ...i, invoice_status: 'cancelled' as const, rejection_reason: reason }
          : i
      );
      setSampleInvoices(nextInvoices);
      persistSample({
        invoices: nextInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      invoices,
      persistSample,
      role,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
    ]
  );

  const addBusinessExpense = useCallback(
    async (
      expense: Omit<BusinessExpenseRecord, 'id' | 'created_at' | 'expense_number'>
    ): Promise<{ ok: boolean; error?: string }> => {
      const expNumber = `EXP-${Date.now().toString().slice(-5)}`;
      const fullPayload: Omit<BusinessExpenseRecord, 'id' | 'created_at'> = {
        ...expense,
        expense_number: expNumber,
      };
      if (user?.id && isSupabaseConfigured && !expense.is_sample) {
        const res = await createExpenseInSupabase(fullPayload, user.id);
        if (!res.ok) return { ok: false, error: res.error };
        await refreshGstData();
        return { ok: true };
      }

      const nowIso = new Date().toISOString();
      const created: BusinessExpenseRecord = {
        ...fullPayload,
        id: `sample-exp-${Date.now()}`,
        created_at: nowIso,
      };
      const nextExpenses = [created, ...sampleExpenses];
      const nextLedger: AccountingLedgerEntry[] = [
        {
          id: `ldg-exp-${Date.now()}`,
          restaurant_id: created.restaurant_id,
          entry_date: created.expense_date,
          voucher_ref: expNumber,
          voucher_type:
            created.category === 'food_purchases' || created.category === 'ingredients'
              ? 'purchase'
              : 'expense',
          book:
            created.category === 'food_purchases' || created.category === 'ingredients'
              ? 'purchase_register'
              : 'expense_register',
          account_name: `Expense (${created.category})`,
          party_name: created.supplier_name || 'Vendor',
          invoice_id: null,
          debit_paise: created.total_paise,
          credit_paise: 0,
          description: created.description,
          is_sample: created.is_sample,
          created_at: nowIso,
        },
        ...sampleLedger,
      ];
      setSampleExpenses(nextExpenses);
      setSampleLedger(nextLedger);
      persistSample({
        invoices: sampleInvoices,
        expenses: nextExpenses,
        ledger: nextLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      persistSample,
      refreshGstData,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const toggleExpenseItc = useCallback(
    async (
      expenseId: string,
      itcEligible: boolean,
      itcStatus: BusinessExpenseRecord['itc_status']
    ): Promise<{ ok: boolean; error?: string }> => {
      const nextExpenses = sampleExpenses.map((e) =>
        e.id === expenseId ? { ...e, itc_eligible: itcEligible, itc_status: itcStatus } : e
      );
      setSampleExpenses(nextExpenses);
      persistSample({
        invoices: sampleInvoices,
        expenses: nextExpenses,
        ledger: sampleLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      persistSample,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
    ]
  );

  const updateSampleMenuItem = useCallback(
    async (id: string, patch: Partial<SampleMenuCatalogItem>) => {
      if (user?.id && isSupabaseConfigured && /^[0-9a-f]{8}-/i.test(id)) {
        const res = await updateMenuItemGstPricingInSupabase(id, {
          price_cents: patch.priceInr !== undefined ? Math.round(patch.priceInr * 100) : undefined,
          hsn_sac: patch.hsn_sac,
          gst_rate: patch.gst_rate,
          tax_classification: patch.tax_classification,
          is_tax_inclusive: patch.is_tax_inclusive,
          discount_eligible: patch.discount_eligible,
        });
        if (!res.ok) return res;
      }
      const next = sampleMenuItems.map((m) => (m.id === id ? { ...m, ...patch } : m));
      setSampleMenuItems(next);
      persistSample({
        invoices: sampleInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: next,
        tables: sampleTables,
      });
      return { ok: true };
    },
    [
      persistSample,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const updateSampleTable = useCallback(
    async (id: string, patch: Partial<GstTablePricingConfig>) => {
      if (user?.id && isSupabaseConfigured && /^[0-9a-f]{8}-/i.test(id)) {
        const res = await updateTablePricingInSupabase(id, {
          indoor_outdoor: patch.indoor_outdoor,
          reservation_charge_cents: patch.reservation_charge_cents,
          minimum_spend_cents: patch.minimum_spend_cents,
          booking_deposit_cents: patch.booking_deposit_cents,
          charge_sac_code: patch.charge_sac_code,
          charge_gst_rate: patch.charge_gst_rate,
        });
        if (!res.ok) return res;
      }
      const next = sampleTables.map((t) => (t.id === id ? { ...t, ...patch } : t));
      setSampleTables(next);
      persistSample({
        invoices: sampleInvoices,
        expenses: sampleExpenses,
        ledger: sampleLedger,
        auditEvents: sampleAudit,
        settings: sampleSettings,
        menuItems: sampleMenuItems,
        tables: next,
      });
      return { ok: true };
    },
    [
      persistSample,
      sampleAudit,
      sampleExpenses,
      sampleInvoices,
      sampleLedger,
      sampleMenuItems,
      sampleSettings,
      sampleTables,
      user?.id,
    ]
  );

  const resetSampleAccountingData = useCallback(async () => {
    const fresh = createInitialSampleGstState();
    const freshSettings = { ...SHOWCASE_BUSINESS_GST_SETTINGS };
    const freshMenu = [...SAMPLE_GST_MENU_ITEMS];
    const freshTables = [...SAMPLE_GST_TABLES];
    setSampleSettings(freshSettings);
    setSampleInvoices(fresh.invoices);
    setSampleExpenses(fresh.expenses);
    setSampleLedger(fresh.ledger);
    setSampleAudit(fresh.auditEvents);
    setSampleMenuItems(freshMenu);
    setSampleTables(freshTables);
    setShowSampleData(true);
    persistSample({
      invoices: fresh.invoices,
      expenses: fresh.expenses,
      ledger: fresh.ledger,
      auditEvents: fresh.auditEvents,
      settings: freshSettings,
      menuItems: freshMenu,
      tables: freshTables,
    });
  }, [persistSample, setShowSampleData]);

  const removeAllSampleData = useCallback(async () => {
    await clearSampleBillingFromSupabase();
    setSampleInvoices([]);
    setSampleExpenses([]);
    setSampleLedger([]);
    setSampleAudit([]);
    setShowSampleData(false);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(SAMPLE_STORAGE_KEY);
    }
    await refreshGstData();
  }, [refreshGstData, setShowSampleData]);

  return (
    <GstBillingContext.Provider
      value={{
        loading,
        syncSource,
        lastSyncedAt,
        showSampleData,
        setShowSampleData,
        settingsByRestaurant,
        getSettingsForRestaurant,
        invoices,
        expenses,
        ledgerEntries,
        auditEvents,
        sampleMenuItems,
        sampleTables,
        refreshGstData,
        saveGstSettings,
        createDraftInvoice,
        updateDraftInvoice,
        submitInvoiceForReview,
        finalizeInvoice,
        recordInvoicePayment,
        issueAdjustmentNote,
        cancelDraftOrPendingInvoice,
        addBusinessExpense,
        toggleExpenseItc,
        updateSampleMenuItem,
        updateSampleTable,
        resetSampleAccountingData,
        removeAllSampleData,
      }}
    >
      {children}
    </GstBillingContext.Provider>
  );
};

export function useGstBilling(): GstBillingContextValue {
  const ctx = useContext(GstBillingContext);
  if (!ctx) {
    throw new Error('useGstBilling must be used within a GstBillingProvider');
  }
  return ctx;
}

export function useOptionalGstBilling(): GstBillingContextValue | null {
  return useContext(GstBillingContext);
}
