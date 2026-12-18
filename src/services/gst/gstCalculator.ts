// ============================================================================
// RESTORA INDIAN GST BILLING, PRICING & ACCOUNTING ENGINE
// Pure TypeScript integer-paise domain logic for GST invoices, table charges,
// credit/debit notes, ITC expenses, GSTR summaries, and double-entry books.
// ============================================================================

export type GstRegistrationStatus =
  | 'registered_regular'
  | 'composition'
  | 'unregistered'
  | 'pending_verification';

export type BusinessCategory =
  | 'restaurant_stand_alone'
  | 'hotel_specified_premises'
  | 'hotel_standard_premises'
  | 'catering'
  | 'cloud_kitchen';

export type TaxClassification =
  | 'taxable_restaurant'
  | 'taxable_18'
  | 'taxable_12'
  | 'exempt'
  | 'nil_rated'
  | 'service_9963';

export type InvoiceType =
  | 'tax_invoice'
  | 'bill_of_supply'
  | 'credit_note'
  | 'debit_note'
  | 'payment_receipt';

export type InvoiceStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'issued'
  | 'cancelled'
  | 'corrected_by_note';

export type InvoicePaymentStatus =
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'refund_pending'
  | 'partially_refunded'
  | 'refunded'
  | 'payment_failed';

export type SupplyCategory =
  | 'food'
  | 'beverage'
  | 'table_reservation'
  | 'addon'
  | 'service_charge';

export type AccountingBook =
  | 'sales_register'
  | 'purchase_register'
  | 'expense_register'
  | 'cash_book'
  | 'bank_book'
  | 'customer_ledger'
  | 'supplier_ledger'
  | 'gst_liability';

export interface IndiaStateInfo {
  code: string;
  name: string;
}

export const INDIA_STATES_GST: readonly IndiaStateInfo[] = [
  { code: '01', name: 'Jammu and Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman and Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
] as const;

export const ALLOWED_GST_SLABS = [0, 5, 12, 18] as const;

export interface BusinessGstSettings {
  restaurant_id: string;
  legal_business_name: string;
  trade_name: string;
  gstin: string | null;
  gst_registration_status: GstRegistrationStatus;
  is_gst_verified: boolean;
  business_category: BusinessCategory;
  registered_address: string;
  state: string;
  state_code: string;
  invoice_prefix: string;
  financial_year: string;
  next_invoice_seq: number;
  default_cgst_rate: number;
  default_sgst_rate: number;
  default_igst_rate: number;
  tax_inclusive_menu: boolean;
  require_owner_approval_before_issue: boolean;
  reverse_charge_applicable: boolean;
  bank_name: string | null;
  bank_account_masked: string | null;
  bank_ifsc: string | null;
  upi_vpa: string | null;
  authorized_signatory: string | null;
  terms_and_conditions: string;
  e_invoice_enabled: boolean;
  e_way_bill_enabled: boolean;
  contact_email?: string | null;
  contact_phone?: string | null;
}

export interface GstLineDraftInput {
  id?: string;
  menu_item_id?: string | null;
  description: string;
  hsn_sac: string;
  quantity: number;
  unit_rate_paise: number;
  discount_paise?: number;
  gst_rate: number;
  tax_classification?: TaxClassification;
  is_tax_inclusive?: boolean;
  discount_eligible?: boolean;
  supply_category: SupplyCategory;
}

export interface GstInvoiceItemSnapshot {
  id: string;
  invoice_id: string;
  menu_item_id: string | null;
  description: string;
  hsn_sac: string;
  quantity: number;
  unit_rate_paise: number;
  discount_paise: number;
  taxable_value_paise: number;
  gst_rate: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  total_paise: number;
  is_tax_inclusive: boolean;
  supply_category: SupplyCategory;
}

export interface GstRateSummaryRow {
  gst_rate: number;
  hsn_sac: string;
  taxable_value_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  total_tax_paise: number;
}

export interface GstInvoiceRecord {
  id: string;
  restaurant_id: string;
  order_id: string | null;
  reservation_id: string | null;
  customer_profile_id: string | null;
  created_by: string | null;
  approved_by: string | null;
  parent_invoice_id: string | null;
  invoice_number: string;
  invoice_type: InvoiceType;
  invoice_status: InvoiceStatus;
  payment_status: InvoicePaymentStatus;
  financial_year: string;
  invoice_date: string;
  place_of_supply_state: string;
  place_of_supply_code: string;
  supply_type: 'intra_state' | 'inter_state';
  reverse_charge: boolean;
  seller_legal_name: string;
  seller_trade_name: string;
  seller_gstin: string | null;
  seller_address: string;
  seller_state: string;
  seller_state_code: string;
  seller_gst_status: GstRegistrationStatus | string;
  seller_gst_verified?: boolean;
  buyer_name: string;
  buyer_email: string | null;
  buyer_phone: string | null;
  buyer_gstin: string | null;
  table_number: string | null;
  order_number: string | null;
  staff_name: string | null;
  subtotal_paise: number;
  discount_paise: number;
  taxable_value_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  service_charge_paise: number;
  table_charge_paise: number;
  table_gst_paise: number;
  round_off_paise: number;
  grand_total_paise: number;
  amount_paid_paise: number;
  balance_due_paise: number;
  payment_method: string | null;
  payment_reference: string | null;
  tax_rate_summary: GstRateSummaryRow[];
  e_invoice_irn: string | null;
  e_invoice_status: 'not_applicable' | 'ready_not_configured' | 'generated' | 'cancelled';
  e_way_bill_number: string | null;
  qr_payload: string | null;
  notes: string | null;
  rejection_reason: string | null;
  is_sample: boolean;
  finalized_at: string | null;
  created_at: string;
  updated_at: string;
  items: GstInvoiceItemSnapshot[];
}

export interface BusinessExpenseRecord {
  id: string;
  restaurant_id: string;
  supplier_id: string | null;
  supplier_name?: string;
  expense_number: string;
  category:
    | 'food_purchases'
    | 'ingredients'
    | 'staff_expenses'
    | 'electricity'
    | 'rent'
    | 'maintenance'
    | 'delivery_charges'
    | 'marketing'
    | 'equipment'
    | 'other';
  description: string;
  expense_date: string;
  subtotal_paise: number;
  gst_paise: number;
  total_paise: number;
  itc_eligible: boolean;
  itc_status: 'ineligible' | 'eligible_verified' | 'pending_review';
  payment_method: string;
  payment_status: 'paid' | 'unpaid' | 'partially_paid';
  approval_status: 'pending' | 'approved' | 'rejected';
  receipt_url: string | null;
  is_sample: boolean;
  created_at: string;
}

export interface AccountingLedgerEntry {
  id: string;
  restaurant_id: string;
  entry_date: string;
  voucher_ref: string;
  voucher_type:
    | 'sales'
    | 'receipt'
    | 'purchase'
    | 'expense'
    | 'payment_out'
    | 'refund'
    | 'credit_note'
    | 'debit_note'
    | 'journal';
  book: AccountingBook;
  account_name: string;
  party_name: string | null;
  party_id?: string | null;
  invoice_id: string | null;
  debit_paise: number;
  credit_paise: number;
  description: string;
  is_sample: boolean;
  created_at: string;
}

export interface InvoiceAuditEvent {
  id: string;
  restaurant_id: string;
  invoice_id: string | null;
  actor_user_id: string | null;
  actor_role: string;
  action: string;
  previous_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
}

export interface GstTablePricingConfig {
  id: string;
  restaurant_id: string;
  table_number: string;
  label: string;
  section: string;
  capacity: number;
  indoor_outdoor: 'indoor' | 'outdoor' | 'rooftop' | 'private_suite';
  reservation_charge_cents: number;
  minimum_spend_cents: number;
  booking_deposit_cents: number;
  charge_sac_code: string;
  charge_gst_rate: number;
  is_sample?: boolean;
}

export interface GstinValidationResult {
  valid: boolean;
  normalized: string;
  stateCode: string | null;
  stateName: string | null;
  pan: string | null;
  note: string;
  error?: string;
}

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_FORMAT_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Computes the official base-36 weighted mod-36 GSTIN check character. */
export function computeGstinCheckDigit(first14: string): string {
  const upper = first14.toUpperCase();
  if (upper.length !== 14) return '';
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const codePoint = GSTIN_CHARS.indexOf(upper[i]);
    if (codePoint < 0) return '';
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const remainder = sum % 36;
  const checkCode = (36 - remainder) % 36;
  return GSTIN_CHARS[checkCode] ?? '';
}

/** Validates an Indian GSTIN using regex, state table, and mod-36 check digit. */
export function validateGstin(rawGstin: string): GstinValidationResult {
  const normalized = rawGstin.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      normalized: '',
      stateCode: null,
      stateName: null,
      pan: null,
      note: 'GSTIN is blank.',
      error: 'Enter a 15-character Indian GSTIN.',
    };
  }

  if (!GSTIN_FORMAT_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      stateCode: null,
      stateName: null,
      pan: null,
      note: 'GSTIN structure invalid.',
      error: 'GSTIN must match 15-character Indian pattern (e.g., 2-digit state + 10-char PAN + entity + Z + check char).',
    };
  }

  const stateCode = normalized.slice(0, 2);
  const stateMatch = INDIA_STATES_GST.find((s) => s.code === stateCode);
  if (!stateMatch) {
    return {
      valid: false,
      normalized,
      stateCode,
      stateName: null,
      pan: normalized.slice(2, 12),
      note: 'Unknown Indian state code.',
      error: `State code "${stateCode}" does not match a valid Indian state/UT GST code.`,
    };
  }

  const expectedCheck = computeGstinCheckDigit(normalized.slice(0, 14));
  if (normalized[14] !== expectedCheck) {
    return {
      valid: false,
      normalized,
      stateCode,
      stateName: stateMatch.name,
      pan: normalized.slice(2, 12),
      note: 'Checksum mismatch.',
      error: 'GSTIN check character mismatch. Double-check the 15th character.',
    };
  }

  return {
    valid: true,
    normalized,
    stateCode,
    stateName: stateMatch.name,
    pan: normalized.slice(2, 12),
    note: 'Format & check-digit valid (government portal verification is separate).',
  };
}

export function lookupStateByCode(stateCode: string): IndiaStateInfo | undefined {
  return INDIA_STATES_GST.find((s) => s.code === stateCode.trim().padStart(2, '0'));
}

export function lookupStateByName(stateName: string): IndiaStateInfo | undefined {
  const target = stateName.trim().toLowerCase();
  return INDIA_STATES_GST.find((s) => s.name.toLowerCase() === target);
}

/** Returns financial year code like '2026-27' for an April-March Indian FY. */
export function getIndianFinancialYear(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

/** Builds an array of compliance warnings for unverified or incomplete GST profiles. */
export function getGstComplianceWarnings(settings: BusinessGstSettings): string[] {
  const warnings: string[] = [];
  if (!settings.legal_business_name.trim()) {
    warnings.push('Legal business name is missing on tax documents.');
  }
  if (!settings.state_code.trim() || !settings.state.trim()) {
    warnings.push('Registered state / state code missing — intra-state vs IGST detection needs a state code.');
  }
  if (settings.gst_registration_status === 'registered_regular') {
    if (!settings.gstin || !validateGstin(settings.gstin).valid) {
      warnings.push('Regular GST registration requires a valid 15-character GSTIN.');
    }
    if (!settings.is_gst_verified) {
      warnings.push('GST configuration is marked UNVERIFIED. Verify legal details before claiming tax compliance.');
    }
  } else if (settings.gst_registration_status === 'composition') {
    warnings.push('Composition dealer: Bill of Supply issued without charging GST separately to customers.');
  } else if (settings.gst_registration_status === 'unregistered') {
    warnings.push('Unregistered supplier: Bill of Supply issued with 0% GST.');
  } else {
    warnings.push('GST verification pending: verify GST registration status in Owner GST Settings.');
  }

  if (settings.business_category === 'hotel_specified_premises') {
    warnings.push('Hotel Specified Premises rule active — confirm applicable F&B vs banquet/service GST slabs (up to 18% with ITC where eligible).');
  }
  return warnings;
}

export function resolveEffectiveDocumentType(
  settings: BusinessGstSettings,
  requestedType?: InvoiceType
): InvoiceType {
  if (requestedType === 'credit_note' || requestedType === 'debit_note' || requestedType === 'payment_receipt') {
    return requestedType;
  }
  if (settings.gst_registration_status === 'unregistered' || settings.gst_registration_status === 'composition') {
    return 'bill_of_supply';
  }
  return requestedType || 'tax_invoice';
}

export function paiseToInr(paise: number): number {
  return Math.round(paise) / 100;
}

export function inrToPaise(inr: number): number {
  if (!Number.isFinite(inr)) return 0;
  return Math.round(inr * 100);
}

/** Formats integer paise in Indian ₹ numbering (e.g. ₹1,24,500.50 or INR 1,24,500.50). */
export function formatPaiseINR(paise: number, symbol: '₹' | 'INR ' | 'Rs. ' = '₹'): string {
  const negative = paise < 0;
  const absInr = Math.abs(Math.round(paise)) / 100;
  const formatted = absInr.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${negative ? '-' : ''}${symbol}${formatted}`;
}

export interface CalculatedLineResult {
  line: GstInvoiceItemSnapshot;
  grossBeforeDiscountPaise: number;
}

/** Calculates exact Indian GST on a single line item (inclusive or exclusive, discount-before-tax). */
export function calculateGstLine(
  input: GstLineDraftInput,
  options: {
    invoiceId?: string;
    supplyType: 'intra_state' | 'inter_state';
    chargeGstToCustomer: boolean;
  }
): CalculatedLineResult {
  const qty = Math.max(0.01, Number(input.quantity) || 1);
  const unitRatePaise = Math.max(0, Math.round(input.unit_rate_paise));
  const grossPaise = Math.round(qty * unitRatePaise);
  const discountAllowed = input.discount_eligible !== false;
  const discountPaise = discountAllowed
    ? Math.min(grossPaise, Math.max(0, Math.round(input.discount_paise || 0)))
    : 0;
  const netAfterDiscount = Math.max(0, grossPaise - discountPaise);

  const isExemptOrNil =
    input.tax_classification === 'exempt' || input.tax_classification === 'nil_rated';
  const effectiveGstRate =
    !options.chargeGstToCustomer || isExemptOrNil ? 0 : Math.max(0, Number(input.gst_rate) || 0);
  const isInclusive = Boolean(input.is_tax_inclusive);

  let taxableValuePaise = netAfterDiscount;
  let totalTaxPaise = 0;

  if (effectiveGstRate > 0) {
    if (isInclusive) {
      taxableValuePaise = Math.round((netAfterDiscount * 100) / (100 + effectiveGstRate));
      totalTaxPaise = netAfterDiscount - taxableValuePaise;
    } else {
      taxableValuePaise = netAfterDiscount;
      totalTaxPaise = Math.round((taxableValuePaise * effectiveGstRate) / 100);
    }
  }

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (totalTaxPaise > 0) {
    if (options.supplyType === 'inter_state') {
      igstPaise = totalTaxPaise;
    } else {
      cgstPaise = Math.round(totalTaxPaise / 2);
      sgstPaise = totalTaxPaise - cgstPaise;
    }
  }

  const totalPaise = taxableValuePaise + cgstPaise + sgstPaise + igstPaise;

  return {
    grossBeforeDiscountPaise: grossPaise,
    line: {
      id: input.id || `line-${Math.random().toString(36).slice(2, 10)}`,
      invoice_id: options.invoiceId || 'draft',
      menu_item_id: input.menu_item_id ?? null,
      description: input.description,
      hsn_sac: input.hsn_sac || (input.supply_category === 'table_reservation' ? '996332' : '996331'),
      quantity: qty,
      unit_rate_paise: unitRatePaise,
      discount_paise: discountPaise,
      taxable_value_paise: taxableValuePaise,
      gst_rate: effectiveGstRate,
      cgst_paise: cgstPaise,
      sgst_paise: sgstPaise,
      igst_paise: igstPaise,
      total_paise: totalPaise,
      is_tax_inclusive: isInclusive,
      supply_category: input.supply_category,
    },
  };
}

export interface CalculateInvoiceInput {
  settings: BusinessGstSettings;
  lines: GstLineDraftInput[];
  placeOfSupplyStateCode?: string;
  placeOfSupplyStateName?: string;
  invoiceDiscountPaise?: number;
  serviceChargeRatePct?: number;
  applyRoundOff?: boolean;
  requestedType?: InvoiceType;
  amountPaidPaise?: number;
  invoiceId?: string;
}

export interface CalculatedInvoiceTotals {
  invoiceType: InvoiceType;
  supplyType: 'intra_state' | 'inter_state';
  placeOfSupplyCode: string;
  placeOfSupplyState: string;
  items: GstInvoiceItemSnapshot[];
  taxRateSummary: GstRateSummaryRow[];
  subtotalPaise: number;
  discountPaise: number;
  taxableValuePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  serviceChargePaise: number;
  tableChargePaise: number;
  tableGstPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
  amountPaidPaise: number;
  balanceDuePaise: number;
  warnings: string[];
}

/** Calculates full Indian GST invoice totals, proportional invoice discounts, rate breakup, and round-off. */
export function calculateGstInvoiceTotals(input: CalculateInvoiceInput): CalculatedInvoiceTotals {
  const { settings } = input;
  const sellerCode = (settings.state_code || '29').trim().padStart(2, '0');
  const posCode = (input.placeOfSupplyStateCode || sellerCode).trim().padStart(2, '0');
  const posStateObj = lookupStateByCode(posCode);
  const posState = input.placeOfSupplyStateName || posStateObj?.name || settings.state || 'Karnataka';
  const supplyType: 'intra_state' | 'inter_state' =
    posCode && sellerCode && posCode !== sellerCode ? 'inter_state' : 'intra_state';

  const invoiceType = resolveEffectiveDocumentType(settings, input.requestedType);
  const chargeGstToCustomer =
    invoiceType !== 'bill_of_supply' &&
    settings.gst_registration_status !== 'unregistered' &&
    settings.gst_registration_status !== 'composition';

  // Proportionally allocate invoice-level discount across discount-eligible lines before tax
  const rawInvoiceDisc = Math.max(0, Math.round(input.invoiceDiscountPaise || 0));
  const eligibleBase = input.lines.reduce((sum, l) => {
    if (l.discount_eligible === false) return sum;
    const gross = Math.round((Number(l.quantity) || 1) * Math.max(0, Math.round(l.unit_rate_paise)));
    return sum + Math.max(0, gross - Math.max(0, Math.round(l.discount_paise || 0)));
  }, 0);

  let remainingInvDisc = Math.min(rawInvoiceDisc, eligibleBase);
  const adjustedInputs: GstLineDraftInput[] = input.lines.map((l, idx) => {
    if (remainingInvDisc <= 0 || l.discount_eligible === false || eligibleBase <= 0) {
      return l;
    }
    const gross = Math.round((Number(l.quantity) || 1) * Math.max(0, Math.round(l.unit_rate_paise)));
    const existingDisc = Math.max(0, Math.round(l.discount_paise || 0));
    const netEligible = Math.max(0, gross - existingDisc);
    const isLastEligible = !input.lines.slice(idx + 1).some((next) => next.discount_eligible !== false);
    const share = isLastEligible
      ? Math.min(remainingInvDisc, netEligible)
      : Math.min(remainingInvDisc, Math.round((rawInvoiceDisc * netEligible) / eligibleBase));
    remainingInvDisc -= share;
    return {
      ...l,
      discount_paise: existingDisc + share,
    };
  });

  const calculatedLines = adjustedInputs.map((lineInput) =>
    calculateGstLine(lineInput, {
      invoiceId: input.invoiceId,
      supplyType,
      chargeGstToCustomer,
    })
  );

  const items = calculatedLines.map((r) => r.line);
  const subtotalPaise = calculatedLines.reduce((sum, r) => sum + r.grossBeforeDiscountPaise, 0);
  const discountPaise = items.reduce((sum, l) => sum + l.discount_paise, 0);
  const taxableValuePaise = items.reduce((sum, l) => sum + l.taxable_value_paise, 0);
  const cgstPaise = items.reduce((sum, l) => sum + l.cgst_paise, 0);
  const sgstPaise = items.reduce((sum, l) => sum + l.sgst_paise, 0);
  const igstPaise = items.reduce((sum, l) => sum + l.igst_paise, 0);

  const tableLines = items.filter((l) => l.supply_category === 'table_reservation');
  const tableChargePaise = tableLines.reduce((sum, l) => sum + l.taxable_value_paise, 0);
  const tableGstPaise = tableLines.reduce((sum, l) => sum + l.cgst_paise + l.sgst_paise + l.igst_paise, 0);

  const foodTaxable = taxableValuePaise - tableChargePaise;
  const serviceRate = Math.max(0, Number(input.serviceChargeRatePct || 0));
  const serviceChargePaise = serviceRate > 0 ? Math.round((Math.max(0, foodTaxable) * serviceRate) / 100) : 0;

  const summaryMap = new Map<string, GstRateSummaryRow>();
  for (const item of items) {
    const key = `${item.gst_rate}-${item.hsn_sac}`;
    const existing = summaryMap.get(key) || {
      gst_rate: item.gst_rate,
      hsn_sac: item.hsn_sac,
      taxable_value_paise: 0,
      cgst_paise: 0,
      sgst_paise: 0,
      igst_paise: 0,
      total_tax_paise: 0,
    };
    existing.taxable_value_paise += item.taxable_value_paise;
    existing.cgst_paise += item.cgst_paise;
    existing.sgst_paise += item.sgst_paise;
    existing.igst_paise += item.igst_paise;
    existing.total_tax_paise += item.cgst_paise + item.sgst_paise + item.igst_paise;
    summaryMap.set(key, existing);
  }

  const rawTotalPaise = taxableValuePaise + serviceChargePaise + cgstPaise + sgstPaise + igstPaise;
  const applyRoundOff = input.applyRoundOff !== false;
  const roundedPaise = applyRoundOff ? Math.round(rawTotalPaise / 100) * 100 : rawTotalPaise;
  const roundOffPaise = roundedPaise - rawTotalPaise;
  const grandTotalPaise = roundedPaise;
  const amountPaidPaise = Math.max(0, Math.round(input.amountPaidPaise || 0));
  const balanceDuePaise = Math.max(0, grandTotalPaise - amountPaidPaise);

  return {
    invoiceType,
    supplyType,
    placeOfSupplyCode: posCode,
    placeOfSupplyState: posState,
    items,
    taxRateSummary: Array.from(summaryMap.values()).sort((a, b) => a.gst_rate - b.gst_rate),
    subtotalPaise,
    discountPaise,
    taxableValuePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    serviceChargePaise,
    tableChargePaise,
    tableGstPaise,
    roundOffPaise,
    grandTotalPaise,
    amountPaidPaise,
    balanceDuePaise,
    warnings: getGstComplianceWarnings(settings),
  };
}

/** Validates and computes Credit Note or Debit Note against a finalized GST invoice. */
export function buildAdjustmentNoteDraft(
  parentInvoice: GstInvoiceRecord,
  noteType: 'credit_note' | 'debit_note',
  adjustmentTaxablePaise: number,
  gstRate: number,
  reason: string,
  noteNumber: string
): { ok: true; draft: GstInvoiceRecord } | { ok: false; error: string } {
  const cleanTaxable = Math.max(0, Math.round(adjustmentTaxablePaise));
  if (cleanTaxable <= 0) {
    return { ok: false, error: 'Adjustment taxable amount must be greater than ₹0.' };
  }
  if (!reason.trim()) {
    return { ok: false, error: 'Reason for issuing a Credit/Debit Note is mandatory.' };
  }

  const taxPaise =
    parentInvoice.seller_gst_status === 'registered_regular'
      ? Math.round((cleanTaxable * Math.max(0, gstRate)) / 100)
      : 0;
  const isInterState = parentInvoice.supply_type === 'inter_state';
  const cgst = isInterState ? 0 : Math.round(taxPaise / 2);
  const sgst = isInterState ? 0 : taxPaise - cgst;
  const igst = isInterState ? taxPaise : 0;
  const grandTotal = cleanTaxable + cgst + sgst + igst;

  if (noteType === 'credit_note' && grandTotal > parentInvoice.grand_total_paise) {
    return {
      ok: false,
      error: `Credit Note total (${formatPaiseINR(grandTotal)}) cannot exceed parent invoice total (${formatPaiseINR(parentInvoice.grand_total_paise)}).`,
    };
  }

  const nowIso = new Date().toISOString();
  const noteItem: GstInvoiceItemSnapshot = {
    id: `note-line-${Date.now()}`,
    invoice_id: `note-${Date.now()}`,
    menu_item_id: null,
    description: `${noteType === 'credit_note' ? 'Credit Note Reduction' : 'Debit Note Addition'} vs ${parentInvoice.invoice_number} — ${reason.trim()}`,
    hsn_sac: '996331',
    quantity: 1,
    unit_rate_paise: cleanTaxable,
    discount_paise: 0,
    taxable_value_paise: cleanTaxable,
    gst_rate: gstRate,
    cgst_paise: cgst,
    sgst_paise: sgst,
    igst_paise: igst,
    total_paise: grandTotal,
    is_tax_inclusive: false,
    supply_category: 'food',
  };

  return {
    ok: true,
    draft: {
      ...parentInvoice,
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      parent_invoice_id: parentInvoice.id,
      invoice_number: noteNumber,
      invoice_type: noteType,
      invoice_status: 'issued',
      payment_status: noteType === 'credit_note' ? 'refund_pending' : 'unpaid',
      invoice_date: nowIso.slice(0, 10),
      subtotal_paise: cleanTaxable,
      discount_paise: 0,
      taxable_value_paise: cleanTaxable,
      cgst_paise: cgst,
      sgst_paise: sgst,
      igst_paise: igst,
      service_charge_paise: 0,
      table_charge_paise: 0,
      table_gst_paise: 0,
      round_off_paise: 0,
      grand_total_paise: grandTotal,
      amount_paid_paise: 0,
      balance_due_paise: grandTotal,
      tax_rate_summary: [
        {
          gst_rate: gstRate,
          hsn_sac: '996331',
          taxable_value_paise: cleanTaxable,
          cgst_paise: cgst,
          sgst_paise: sgst,
          igst_paise: igst,
          total_tax_paise: cgst + sgst + igst,
        },
      ],
      notes: reason.trim(),
      finalized_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
      items: [noteItem],
    },
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function intToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const rest = num % 100;

  if (crore > 0) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitWords(rest));
  return parts.join(' ').trim();
}

/** Formats integer paise into Indian legal invoice wording ("Rupees ... and ... Paise Only"). */
export function amountInWordsINR(paise: number): string {
  const safe = Math.max(0, Math.round(paise));
  const rupees = Math.floor(safe / 100);
  const remPaise = safe % 100;
  const rupeePart = `Rupees ${intToIndianWords(rupees)}`;
  if (remPaise === 0) return `${rupeePart} Only`;
  return `${rupeePart} and ${twoDigitWords(remPaise)} Paise Only`;
}

/** Generates a transparent verification payload embedded into PDF/digital invoice QR stamps. */
export function buildGstQrVerificationPayload(inv: GstInvoiceRecord): string {
  return JSON.stringify({
    platform: 'RESTORA',
    invoiceNo: inv.invoice_number,
    type: inv.invoice_type,
    date: inv.invoice_date,
    sellerGstin: inv.seller_gstin || 'UNVERIFIED_OR_UNREGISTERED',
    buyerGstin: inv.buyer_gstin || null,
    posCode: inv.place_of_supply_code,
    taxableINR: paiseToInr(inv.taxable_value_paise).toFixed(2),
    gstINR: paiseToInr(inv.cgst_paise + inv.sgst_paise + inv.igst_paise).toFixed(2),
    totalINR: paiseToInr(inv.grand_total_paise).toFixed(2),
    status: inv.invoice_status,
  });
}

export interface GstComplianceSummary {
  issuedCount: number;
  grossTaxableSalesPaise: number;
  outputCgstPaise: number;
  outputSgstPaise: number;
  outputIgstPaise: number;
  totalOutputGstPaise: number;
  creditNoteTaxReductionPaise: number;
  debitNoteTaxAdditionPaise: number;
  netOutputGstPaise: number;
  eligibleInputGstPaise: number;
  ineligibleInputGstPaise: number;
  netGstPayablePaise: number;
  b2bSalesPaise: number;
  b2cSalesPaise: number;
  totalExpensesPaise: number;
  totalReceivablesPaise: number;
  totalCollectedPaise: number;
  rateWiseBreakdown: GstRateSummaryRow[];
}

/** Aggregates GSTR-1/GSTR-3B readiness metrics, ITC balances, and receivables from ledger records. */
export function summarizeGstAndAccounts(
  invoices: GstInvoiceRecord[],
  expenses: BusinessExpenseRecord[]
): GstComplianceSummary {
  const issuedSupply = invoices.filter(
    (inv) =>
      inv.invoice_status === 'issued' &&
      (inv.invoice_type === 'tax_invoice' || inv.invoice_type === 'bill_of_supply')
  );
  const creditNotes = invoices.filter(
    (inv) => inv.invoice_status === 'issued' && inv.invoice_type === 'credit_note'
  );
  const debitNotes = invoices.filter(
    (inv) => inv.invoice_status === 'issued' && inv.invoice_type === 'debit_note'
  );

  let grossTaxableSalesPaise = 0;
  let outputCgstPaise = 0;
  let outputSgstPaise = 0;
  let outputIgstPaise = 0;
  let b2bSalesPaise = 0;
  let b2cSalesPaise = 0;
  let totalReceivablesPaise = 0;
  let totalCollectedPaise = 0;

  const rateMap = new Map<string, GstRateSummaryRow>();

  for (const inv of issuedSupply) {
    grossTaxableSalesPaise += inv.taxable_value_paise;
    outputCgstPaise += inv.cgst_paise;
    outputSgstPaise += inv.sgst_paise;
    outputIgstPaise += inv.igst_paise;
    totalReceivablesPaise += Math.max(0, inv.balance_due_paise);
    totalCollectedPaise += Math.max(0, inv.amount_paid_paise);

    if (inv.buyer_gstin && validateGstin(inv.buyer_gstin).valid) {
      b2bSalesPaise += inv.grand_total_paise;
    } else {
      b2cSalesPaise += inv.grand_total_paise;
    }

    for (const row of inv.tax_rate_summary || []) {
      const key = `${row.gst_rate}-${row.hsn_sac}`;
      const prev = rateMap.get(key) || {
        gst_rate: row.gst_rate,
        hsn_sac: row.hsn_sac,
        taxable_value_paise: 0,
        cgst_paise: 0,
        sgst_paise: 0,
        igst_paise: 0,
        total_tax_paise: 0,
      };
      prev.taxable_value_paise += row.taxable_value_paise;
      prev.cgst_paise += row.cgst_paise;
      prev.sgst_paise += row.sgst_paise;
      prev.igst_paise += row.igst_paise;
      prev.total_tax_paise += row.total_tax_paise;
      rateMap.set(key, prev);
    }
  }

  const creditNoteTaxReductionPaise = creditNotes.reduce(
    (sum, n) => sum + n.cgst_paise + n.sgst_paise + n.igst_paise,
    0
  );
  const debitNoteTaxAdditionPaise = debitNotes.reduce(
    (sum, n) => sum + n.cgst_paise + n.sgst_paise + n.igst_paise,
    0
  );

  const totalOutputGstPaise = outputCgstPaise + outputSgstPaise + outputIgstPaise;
  const netOutputGstPaise = Math.max(
    0,
    totalOutputGstPaise - creditNoteTaxReductionPaise + debitNoteTaxAdditionPaise
  );

  let eligibleInputGstPaise = 0;
  let ineligibleInputGstPaise = 0;
  let totalExpensesPaise = 0;
  for (const exp of expenses) {
    if (exp.approval_status === 'rejected') continue;
    totalExpensesPaise += exp.total_paise;
    if (exp.itc_eligible && exp.itc_status === 'eligible_verified') {
      eligibleInputGstPaise += exp.gst_paise;
    } else {
      ineligibleInputGstPaise += exp.gst_paise;
    }
  }

  return {
    issuedCount: issuedSupply.length,
    grossTaxableSalesPaise,
    outputCgstPaise,
    outputSgstPaise,
    outputIgstPaise,
    totalOutputGstPaise,
    creditNoteTaxReductionPaise,
    debitNoteTaxAdditionPaise,
    netOutputGstPaise,
    eligibleInputGstPaise,
    ineligibleInputGstPaise,
    netGstPayablePaise: Math.max(0, netOutputGstPaise - eligibleInputGstPaise),
    b2bSalesPaise,
    b2cSalesPaise,
    totalExpensesPaise,
    totalReceivablesPaise,
    totalCollectedPaise,
    rateWiseBreakdown: Array.from(rateMap.values()).sort((a, b) => a.gst_rate - b.gst_rate),
  };
}
