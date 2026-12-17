// ============================================================================
// RESTORA PHASE 1 — PURE PROFILE 2.0 & PAYMENTS 1.0 DOMAIN RULES
// Deterministic, framework-free logic for unit testing and clean backend handoff.
// ============================================================================

import type { MembershipTier } from '../ecosystem/ecosystemRules';

export type PaymentMethodCategory = 'upi' | 'card' | 'netbanking' | 'wallet' | 'other';

export type DemoPaymentStatus =
  | 'paid_demo'
  | 'pending'
  | 'failed_demo'
  | 'refunded_demo'
  | 'partially_paid_demo';

export interface CustomerContactPreferences {
  emailBookingUpdates: boolean;
  smsTableAlerts: boolean;
  whatsappConcierge: boolean;
  offerNotifications: boolean;
  preferredChannel: 'email' | 'sms' | 'whatsapp' | 'in_app';
}

export const DEFAULT_CONTACT_PREFERENCES: CustomerContactPreferences = {
  emailBookingUpdates: true,
  smsTableAlerts: true,
  whatsappConcierge: true,
  offerNotifications: true,
  preferredChannel: 'whatsapp',
};

export interface CustomerPreferences {
  seatingAtmosphere: 'rooftop' | 'courtyard' | 'ac_hall';
  highlightVegetarian: boolean;
  chefTastingInvites: boolean;
  tableReadyAlerts: boolean;
  seasonalOffers: boolean;
  contactPreferences?: CustomerContactPreferences;
}

export interface CustomerSecuritySettings {
  twoFactorDemoEnabled: boolean;
  loginAlertsEnabled: boolean;
  shareDiningStatsWithVenues: boolean;
  allowPersonalizedRecommendations: boolean;
}

export interface CustomerProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  favouriteCuisine: string;
  dietaryPreferences: string[];
  profileImage: string | null;
  joinedDate: string;
  membershipTier: MembershipTier;
  preferences: CustomerPreferences;
  security: CustomerSecuritySettings;
}

export interface SavedPaymentMethod {
  id: string;
  customerId: string;
  type: PaymentMethodCategory;
  provider: string;
  maskedIdentifier: string;
  displayLabel: string;
  isPreferred: boolean;
  addedAt: string;
}

export interface PaymentLineItem {
  name: string;
  quantity: number;
  unitPriceInr: number;
}

export interface DemoPaymentRecord {
  id: string;
  customerId: string;
  customerName: string;
  restaurantId: string;
  restaurantName: string;
  orderId?: string;
  reservationId?: string;
  tableNumber?: string;
  items: PaymentLineItem[];
  subtotalInr: number;
  taxInr: number;
  serviceChargeInr: number;
  discountInr: number;
  amount: number;
  currency: 'INR';
  paymentMethod: PaymentMethodCategory;
  provider: string;
  maskedIdentifier?: string;
  status: DemoPaymentStatus;
  demoTransactionReference: string;
  createdAt: string; // ISO YYYY-MM-DDTHH:mm:ss
  notes?: string;
  isSimulated: boolean;
}

export type GiftCardDesignId =
  | 'heritage-mocha'
  | 'candlelight-gold'
  | 'coastal-escape'
  | 'restora-black-obsidian';

export interface GiftCardDesignTemplate {
  id: GiftCardDesignId;
  name: string;
  subtitle: string;
  occasionTag: string;
  gradientClass: string;
  accentHex: string;
}

export const GIFT_CARD_DESIGNS: GiftCardDesignTemplate[] = [
  {
    id: 'heritage-mocha',
    name: 'RESTORA Heritage Dining',
    subtitle: 'Signature mocha-bronze glass edition for fine dining & hotels.',
    occasionTag: 'Signature Collection',
    gradientClass: 'from-[#3B281B] via-[#6F4E37] to-[#4A3323]',
    accentHex: '#E6E0F0',
  },
  {
    id: 'candlelight-gold',
    name: 'Candlelight Celebration',
    subtitle: 'Warm champagne amber for anniversaries, milestones & galas.',
    occasionTag: 'Celebration & Romance',
    gradientClass: 'from-[#5A3E24] via-[#9E7843] to-[#4A3119]',
    accentHex: '#F9E6C2',
  },
  {
    id: 'coastal-escape',
    name: 'Coastal Resort Privilege',
    subtitle: 'Tranquil twilight slate & lavender for oceanfront escapes.',
    occasionTag: 'Resort & Weekend',
    gradientClass: 'from-[#2A3342] via-[#4C5675] to-[#2B2438]',
    accentHex: '#E6E0F0',
  },
  {
    id: 'restora-black-obsidian',
    name: 'RESTORA Black Concierge',
    subtitle: 'Obsidian satin & platinum trim for premier hospitality gifting.',
    occasionTag: 'Luxury Prestige',
    gradientClass: 'from-[#141110] via-[#2B231E] to-[#110E0D]',
    accentHex: '#E5E4E2',
  },
];

export const GIFT_CARD_PRESET_VALUES = [1000, 2500, 5000, 10000] as const;

export interface GiftCardRecord {
  id: string;
  code: string;
  label: string;
  balanceInr: number;
  initialAmountInr: number;
  expiresAt: string;
  issuedBy: string;
  designId?: GiftCardDesignId;
  recipientName?: string;
  personalMessage?: string;
  purchasedAt?: string;
}

export interface GiftCardHistoryEntry {
  id: string;
  cardId: string;
  cardCode: string;
  type: 'purchased_demo' | 'linked_demo' | 'redeemed_demo';
  amountInr: number;
  balanceAfterInr: number;
  recipientName?: string;
  note: string;
  createdAt: string;
  demoReference: string;
}

export function isVenueSettlementProvider(provider: string): boolean {
  const normalized = provider.trim().toLowerCase();
  return (
    normalized === 'pay at restaurant' ||
    normalized === 'cash at restaurant' ||
    normalized === 'pay at counter'
  );
}

export interface CreateGiftCardPurchaseInput {
  designId: GiftCardDesignId;
  amountInr: number;
  recipientName: string;
  personalMessage?: string;
  now?: Date;
}

export function createPurchasedGiftCard(input: CreateGiftCardPurchaseInput): {
  card: GiftCardRecord;
  historyEntry: GiftCardHistoryEntry;
  demoReference: string;
} {
  const now = input.now ?? new Date();
  const safeAmount = Math.max(500, Math.round(input.amountInr));
  const design =
    GIFT_CARD_DESIGNS.find((d) => d.id === input.designId) ?? GIFT_CARD_DESIGNS[0];
  const randCode = Math.floor(1000 + Math.random() * 9000);
  const code = `RESTORA-GC-${randCode}`;
  const demoReference = generateDemoTransactionReference(now);
  const expiresYear = now.getFullYear() + 1;
  const expiresAt = `${expiresYear}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const createdAt = now.toISOString().slice(0, 19);
  const recipient = input.recipientName.trim() || 'Valued Guest';
  const cardId = `gc-buy-${now.getTime()}-${randCode}`;

  const card: GiftCardRecord = {
    id: cardId,
    code,
    label: design.name,
    balanceInr: safeAmount,
    initialAmountInr: safeAmount,
    expiresAt,
    issuedBy: 'RESTORA Gift Studio (Demo)',
    designId: design.id,
    recipientName: recipient,
    personalMessage:
      input.personalMessage?.trim() || 'Wishing you an unforgettable dining experience.',
    purchasedAt: createdAt.slice(0, 10),
  };

  const historyEntry: GiftCardHistoryEntry = {
    id: `gch-${now.getTime()}-${randCode}`,
    cardId,
    cardCode: code,
    type: 'purchased_demo',
    amountInr: safeAmount,
    balanceAfterInr: safeAmount,
    recipientName: recipient,
    note: `Purchased ${design.name} (Demo) for ${recipient}`,
    createdAt,
    demoReference,
  };

  return { card, historyEntry, demoReference };
}

export function redeemGiftCardBalance(
  card: GiftCardRecord,
  amountInr: number,
  note: string,
  now: Date = new Date()
):
  | { ok: true; updatedCard: GiftCardRecord; historyEntry: GiftCardHistoryEntry }
  | { ok: false; error: string } {
  const redeemAmt = Math.round(amountInr);
  if (!Number.isFinite(redeemAmt) || redeemAmt <= 0) {
    return { ok: false, error: 'Please enter a valid redemption amount greater than ₹0.' };
  }
  if (redeemAmt > card.balanceInr) {
    return {
      ok: false,
      error: `Redemption amount (₹${redeemAmt.toLocaleString('en-IN')}) exceeds remaining balance (₹${card.balanceInr.toLocaleString('en-IN')}).`,
    };
  }

  const nextBalance = card.balanceInr - redeemAmt;
  const demoReference = generateDemoTransactionReference(now);
  const updatedCard: GiftCardRecord = {
    ...card,
    balanceInr: nextBalance,
  };
  const historyEntry: GiftCardHistoryEntry = {
    id: `gch-red-${now.getTime()}-${Math.floor(100 + Math.random() * 900)}`,
    cardId: card.id,
    cardCode: card.code,
    type: 'redeemed_demo',
    amountInr: -redeemAmt,
    balanceAfterInr: nextBalance,
    recipientName: card.recipientName,
    note: note.trim() || 'Simulated Gift Card Redemption',
    createdAt: now.toISOString().slice(0, 19),
    demoReference,
  };

  return { ok: true, updatedCard, historyEntry };
}

export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface FileValidationInput {
  name: string;
  type: string;
  size: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateProfilePhotoFile(file: FileValidationInput): ValidationResult {
  const normalizedType = file.type.toLowerCase().trim();
  const hasAllowedMime = (ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(normalizedType);
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp');

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      valid: false,
      error: 'Unsupported format. Please choose a JPEG, PNG, or WebP image.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image appears empty. Please select a valid photo.',
    };
  }

  if (file.size > MAX_AVATAR_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image is ${mb} MB. Maximum allowed profile photo size is 5 MB.`,
    };
  }

  return { valid: true };
}

export interface ProfileEditInput {
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  favouriteCuisine: string;
}

export interface ProfileEditValidation {
  valid: boolean;
  errors: Partial<Record<keyof ProfileEditInput, string>>;
}

export function validateCustomerProfileEdit(input: ProfileEditInput): ProfileEditValidation {
  const errors: Partial<Record<keyof ProfileEditInput, string>> = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  const digits = input.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errors.phone = 'Please enter a valid phone number (10–15 digits).';
  }

  if (input.dateOfBirth.trim()) {
    const parsed = new Date(input.dateOfBirth);
    if (Number.isNaN(parsed.getTime()) || parsed > new Date()) {
      errors.dateOfBirth = 'Date of birth must be a valid past date.';
    }
  }

  if (!input.location.trim()) {
    errors.location = 'Please specify your city or dining location.';
  }

  if (!input.favouriteCuisine.trim()) {
    errors.favouriteCuisine = 'Please select or enter your favourite cuisine.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const PAYMENT_STATUS_META: Record<
  DemoPaymentStatus,
  { label: string; shortLabel: string; tone: 'success' | 'warning' | 'danger' | 'info' }
> = {
  paid_demo: { label: 'Paid (Demo)', shortLabel: 'Paid (Demo)', tone: 'success' },
  pending: { label: 'Pending', shortLabel: 'Pending', tone: 'warning' },
  failed_demo: { label: 'Failed (Demo)', shortLabel: 'Failed (Demo)', tone: 'danger' },
  refunded_demo: { label: 'Refunded (Demo)', shortLabel: 'Refunded (Demo)', tone: 'info' },
  partially_paid_demo: {
    label: 'Partially Paid (Demo)',
    shortLabel: 'Partially Paid',
    tone: 'warning',
  },
};

export const PAYMENT_CATEGORY_LABELS: Record<PaymentMethodCategory, string> = {
  upi: 'UPI',
  card: 'Cards',
  netbanking: 'Net Banking',
  wallet: 'Wallets',
  other: 'Cash, Gift Cards & Rewards',
};

export function generateDemoTransactionReference(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RST-DEMO-${y}${m}${d}-${rand}`;
}

export interface BalanceCheckInput {
  provider: string;
  finalAmountInr: number;
  giftCardBalanceInr: number;
  availableRewardPoints: number;
  rewardPointValueInr?: number; // default: 1 point = ₹0.50 (2 pts = ₹1)
}

export interface BalanceCheckResult {
  allowed: boolean;
  requiredPoints?: number;
  message: string;
}

export function validateAlternativeBalancePayment(input: BalanceCheckInput): BalanceCheckResult {
  const rate = input.rewardPointValueInr ?? 0.5;

  if (input.provider === 'RESTORA Gift Card') {
    if (input.giftCardBalanceInr < input.finalAmountInr) {
      return {
        allowed: false,
        message: `Insufficient Gift Card balance (Available ₹${input.giftCardBalanceInr.toLocaleString('en-IN')}, Required ₹${input.finalAmountInr.toLocaleString('en-IN')}).`,
      };
    }
    return {
      allowed: true,
      message: `Gift Card balance verified (₹${(input.giftCardBalanceInr - input.finalAmountInr).toLocaleString('en-IN')} remaining after demo payment).`,
    };
  }

  if (input.provider === 'RESTORA Reward Points') {
    const requiredPoints = Math.ceil(input.finalAmountInr / rate);
    if (input.availableRewardPoints < requiredPoints) {
      return {
        allowed: false,
        requiredPoints,
        message: `Need ${requiredPoints.toLocaleString('en-IN')} pts (you have ${input.availableRewardPoints.toLocaleString('en-IN')} pts).`,
      };
    }
    return {
      allowed: true,
      requiredPoints,
      message: `${requiredPoints.toLocaleString('en-IN')} pts will be deducted from your local RESTORA Rewards balance.`,
    };
  }

  return { allowed: true, message: 'Ready for simulated confirmation.' };
}

export interface PaymentFilterOptions {
  query?: string;
  status?: DemoPaymentStatus | 'all';
  category?: PaymentMethodCategory | 'all';
  sortBy?: 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';
}

export function filterAndSortPayments(
  payments: DemoPaymentRecord[],
  options: PaymentFilterOptions
): DemoPaymentRecord[] {
  const q = (options.query ?? '').trim().toLowerCase();

  const filtered = payments.filter((p) => {
    if (options.status && options.status !== 'all' && p.status !== options.status) {
      return false;
    }
    if (options.category && options.category !== 'all' && p.paymentMethod !== options.category) {
      return false;
    }
    if (q) {
      const hay = [
        p.demoTransactionReference,
        p.restaurantName,
        p.orderId ?? '',
        p.reservationId ?? '',
        p.provider,
        p.customerName,
        PAYMENT_STATUS_META[p.status].label,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'oldest':
      sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    case 'amount_desc':
      sorted.sort((a, b) => b.amount - a.amount);
      break;
    case 'amount_asc':
      sorted.sort((a, b) => a.amount - b.amount);
      break;
    case 'newest':
    default:
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
  }
  return sorted;
}

export interface OwnerPaymentAnalytics {
  totalDemoCollectionsInr: number;
  pendingCount: number;
  pendingAmountInr: number;
  paidCount: number;
  failedCount: number;
  refundedCount: number;
  refundedAmountInr: number;
  methodDistribution: Array<{ name: string; category: PaymentMethodCategory; count: number; amountInr: number; color: string }>;
  dailyCollections: Array<{ date: string; amountInr: number; count: number }>;
}

const METHOD_COLORS: Record<PaymentMethodCategory, string> = {
  upi: '#6F4E37',
  card: '#8D6B53',
  netbanking: '#A894C4',
  wallet: '#B8B4AF',
  other: '#5E7C6B',
};

export function computeOwnerPaymentAnalytics(
  payments: DemoPaymentRecord[],
  dateRange?: { start?: string; end?: string }
): OwnerPaymentAnalytics {
  const scoped = payments.filter((p) => {
    const day = p.createdAt.slice(0, 10);
    if (dateRange?.start && day < dateRange.start) return false;
    if (dateRange?.end && day > dateRange.end) return false;
    return true;
  });

  let totalDemoCollectionsInr = 0;
  let pendingCount = 0;
  let pendingAmountInr = 0;
  let paidCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let refundedAmountInr = 0;

  const byCategory: Record<PaymentMethodCategory, { count: number; amountInr: number }> = {
    upi: { count: 0, amountInr: 0 },
    card: { count: 0, amountInr: 0 },
    netbanking: { count: 0, amountInr: 0 },
    wallet: { count: 0, amountInr: 0 },
    other: { count: 0, amountInr: 0 },
  };

  const byDate = new Map<string, { amountInr: number; count: number }>();

  for (const p of scoped) {
    if (p.status === 'paid_demo') {
      paidCount += 1;
      totalDemoCollectionsInr += p.amount;
    } else if (p.status === 'partially_paid_demo') {
      pendingCount += 1;
      totalDemoCollectionsInr += Math.round(p.amount * 0.5);
      pendingAmountInr += p.amount - Math.round(p.amount * 0.5);
    } else if (p.status === 'pending') {
      pendingCount += 1;
      pendingAmountInr += p.amount;
    } else if (p.status === 'failed_demo') {
      failedCount += 1;
    } else if (p.status === 'refunded_demo') {
      refundedCount += 1;
      refundedAmountInr += p.amount;
    }

    byCategory[p.paymentMethod].count += 1;
    if (p.status === 'paid_demo' || p.status === 'partially_paid_demo') {
      byCategory[p.paymentMethod].amountInr += p.amount;
    }

    const day = p.createdAt.slice(0, 10);
    const prev = byDate.get(day) ?? { amountInr: 0, count: 0 };
    byDate.set(day, {
      amountInr:
        prev.amountInr + (p.status === 'paid_demo' ? p.amount : 0),
      count: prev.count + 1,
    });
  }

  const methodDistribution = (Object.keys(byCategory) as PaymentMethodCategory[])
    .map((category) => ({
      name: PAYMENT_CATEGORY_LABELS[category],
      category,
      count: byCategory[category].count,
      amountInr: byCategory[category].amountInr,
      color: METHOD_COLORS[category],
    }))
    .filter((entry) => entry.count > 0);

  const dailyCollections = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, info]) => ({
      date: date.slice(5), // MM-DD compact display
      amountInr: info.amountInr,
      count: info.count,
    }));

  return {
    totalDemoCollectionsInr,
    pendingCount,
    pendingAmountInr,
    paidCount,
    failedCount,
    refundedCount,
    refundedAmountInr,
    methodDistribution,
    dailyCollections,
  };
}

const VALID_PAYMENT_CATEGORIES: ReadonlySet<PaymentMethodCategory> = new Set([
  'upi',
  'card',
  'netbanking',
  'wallet',
  'other',
]);

const VALID_CONTACT_CHANNELS: ReadonlySet<CustomerContactPreferences['preferredChannel']> = new Set([
  'email',
  'sms',
  'whatsapp',
  'in_app',
]);

export function parseSavedPaymentMethods(
  raw: unknown,
  customerId: string
): SavedPaymentMethod[] {
  if (!Array.isArray(raw)) return [];
  const parsed: SavedPaymentMethod[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const rawType = String(rec.type ?? 'upi') as PaymentMethodCategory;
    const type: PaymentMethodCategory = VALID_PAYMENT_CATEGORIES.has(rawType) ? rawType : 'other';
    const provider = String(rec.provider ?? '').trim();
    const maskedIdentifier = String(rec.maskedIdentifier ?? '').trim();
    if (!provider || !maskedIdentifier) continue;
    parsed.push({
      id: String(rec.id ?? `spm-${i}`),
      customerId,
      type,
      provider,
      maskedIdentifier,
      displayLabel: String(rec.displayLabel ?? `${provider} (${maskedIdentifier})`).trim(),
      isPreferred: Boolean(rec.isPreferred),
      addedAt: String(rec.addedAt ?? new Date().toISOString().slice(0, 10)),
    });
  }
  if (parsed.length > 0 && !parsed.some((m) => m.isPreferred)) {
    parsed[0] = { ...parsed[0], isPreferred: true };
  }
  return parsed;
}

export function serializeSavedPaymentMethods(
  methods: SavedPaymentMethod[]
): Array<Record<string, unknown>> {
  return methods.map((m) => ({
    id: m.id,
    type: m.type,
    provider: m.provider.trim(),
    maskedIdentifier: m.maskedIdentifier.trim(),
    displayLabel: m.displayLabel.trim(),
    isPreferred: Boolean(m.isPreferred),
    addedAt: m.addedAt,
  }));
}

export function mapNotificationPrefsToContactPrefs(raw: unknown): CustomerContactPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CONTACT_PREFERENCES };
  }
  const r = raw as Record<string, unknown>;
  const rawChannel = String(r.preferred_channel ?? DEFAULT_CONTACT_PREFERENCES.preferredChannel);
  const preferredChannel = VALID_CONTACT_CHANNELS.has(
    rawChannel as CustomerContactPreferences['preferredChannel']
  )
    ? (rawChannel as CustomerContactPreferences['preferredChannel'])
    : DEFAULT_CONTACT_PREFERENCES.preferredChannel;

  return {
    emailBookingUpdates:
      typeof r.booking_updates === 'boolean'
        ? r.booking_updates
        : typeof r.email_confirmations === 'boolean'
        ? r.email_confirmations
        : DEFAULT_CONTACT_PREFERENCES.emailBookingUpdates,
    smsTableAlerts:
      typeof r.sms_alerts === 'boolean'
        ? r.sms_alerts
        : DEFAULT_CONTACT_PREFERENCES.smsTableAlerts,
    whatsappConcierge:
      typeof r.whatsapp_concierge === 'boolean'
        ? r.whatsapp_concierge
        : DEFAULT_CONTACT_PREFERENCES.whatsappConcierge,
    offerNotifications:
      typeof r.promotions === 'boolean'
        ? r.promotions
        : typeof r.hotel_announcements === 'boolean'
        ? r.hotel_announcements
        : DEFAULT_CONTACT_PREFERENCES.offerNotifications,
    preferredChannel,
  };
}

export function mapContactPrefsToNotificationPrefs(
  prefs: CustomerContactPreferences
): Record<string, boolean | string> {
  return {
    booking_updates: prefs.emailBookingUpdates,
    email_confirmations: prefs.emailBookingUpdates,
    order_updates: prefs.emailBookingUpdates || prefs.smsTableAlerts,
    payment_receipts: true,
    payment_updates: true,
    sms_alerts: prefs.smsTableAlerts,
    hotel_announcements: prefs.offerNotifications,
    promotions: prefs.offerNotifications,
    whatsapp_concierge: prefs.whatsappConcierge,
    preferred_channel: prefs.preferredChannel,
  };
}
