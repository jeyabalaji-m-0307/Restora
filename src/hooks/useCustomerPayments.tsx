import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { isDemoModeEnabled } from '../config/environment';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { dynamicBackendSync, isUuid } from '../services/dynamicBackendSync';
import { livePlatformService } from '../services/livePlatformService';
import { useAuth } from './useAuth';
import { useRestoraEcosystem } from './useRestoraEcosystem';
import {
  createPurchasedGiftCard,
  DEFAULT_CONTACT_PREFERENCES,
  generateDemoTransactionReference,
  isVenueSettlementProvider,
  mapContactPrefsToNotificationPrefs,
  mapNotificationPrefsToContactPrefs,
  parseSavedPaymentMethods,
  redeemGiftCardBalance,
  serializeSavedPaymentMethods,
  validateAlternativeBalancePayment,
  type CustomerContactPreferences,
  type CustomerPreferences,
  type CustomerProfileData,
  type CustomerSecuritySettings,
  type DemoPaymentRecord,
  type DemoPaymentStatus,
  type GiftCardDesignId,
  type GiftCardHistoryEntry,
  type GiftCardRecord,
  type PaymentLineItem,
  type PaymentMethodCategory,
  type SavedPaymentMethod,
} from '../services/payments/paymentRules';

const STORAGE_KEY = 'restora_profile_payments_v1';

interface PersistedProfilePaymentsState {
  customer: CustomerProfileData;
  savedMethods: SavedPaymentMethod[];
  giftCards: GiftCardRecord[];
  giftCardHistory: GiftCardHistoryEntry[];
  payments: DemoPaymentRecord[];
}

const DEFAULT_CUSTOMER: CustomerProfileData = {
  id: 'RST-DINER-2048',
  name: 'Ananya Sharma',
  email: 'ananya.sharma@restora.dining',
  phone: '+91 98204 11220',
  dateOfBirth: '1994-08-18',
  location: 'Mumbai, Maharashtra',
  favouriteCuisine: 'Rajasthani Royal & Coastal Indian',
  dietaryPreferences: ['Vegetarian Friendly', 'Chef Tasting Menus', 'Low Spice Option'],
  profileImage: null,
  joinedDate: 'March 2024',
  membershipTier: 'Gold',
  preferences: {
    seatingAtmosphere: 'rooftop',
    highlightVegetarian: true,
    chefTastingInvites: true,
    tableReadyAlerts: true,
    seasonalOffers: true,
    contactPreferences: DEFAULT_CONTACT_PREFERENCES,
  },
  security: {
    twoFactorDemoEnabled: true,
    loginAlertsEnabled: true,
    shareDiningStatsWithVenues: true,
    allowPersonalizedRecommendations: true,
  },
};

const SEED_SAVED_METHODS: SavedPaymentMethod[] = [
  {
    id: 'spm-upi-gpay',
    customerId: 'RST-DINER-2048',
    type: 'upi',
    provider: 'Google Pay',
    maskedIdentifier: 'ananya***@okhdfcbank',
    displayLabel: 'Primary Personal UPI',
    isPreferred: true,
    addedAt: '2026-08-14',
  },
  {
    id: 'spm-card-visa',
    customerId: 'RST-DINER-2048',
    type: 'card',
    provider: 'Visa',
    maskedIdentifier: '•••• •••• •••• 4821',
    displayLabel: 'Dining Rewards Visa (Demo)',
    isPreferred: false,
    addedAt: '2026-09-02',
  },
  {
    id: 'spm-card-rupay',
    customerId: 'RST-DINER-2048',
    type: 'card',
    provider: 'RuPay',
    maskedIdentifier: '•••• •••• •••• 9034',
    displayLabel: 'RuPay Select Demo Card',
    isPreferred: false,
    addedAt: '2026-10-19',
  },
  {
    id: 'spm-wallet-paytm',
    customerId: 'RST-DINER-2048',
    type: 'wallet',
    provider: 'Paytm Wallet',
    maskedIdentifier: '+91 98••• ••220',
    displayLabel: 'Paytm Express Wallet (Demo)',
    isPreferred: false,
    addedAt: '2026-11-05',
  },
];

const SEED_GIFT_CARDS: GiftCardRecord[] = [
  {
    id: 'gc-royal-2500',
    code: 'RESTORA-GIFT-2500',
    label: 'RESTORA Heritage Dining Card',
    balanceInr: 2500,
    initialAmountInr: 2500,
    expiresAt: '31 Dec 2027',
    issuedBy: 'RESTORA Concierge',
    designId: 'heritage-mocha',
    recipientName: 'Ananya Sharma',
    personalMessage: 'Enjoy a twilight lakeside dinner at any RESTORA heritage venue.',
    purchasedAt: '2026-11-12',
  },
  {
    id: 'gc-festive-1500',
    code: 'RESTORA-FEST-1500',
    label: 'Candlelight Celebration Privilege',
    balanceInr: 1500,
    initialAmountInr: 1500,
    expiresAt: '30 Jun 2027',
    issuedBy: 'Surya Mahal Lake Courtyard',
    designId: 'candlelight-gold',
    recipientName: 'Ananya Sharma',
    personalMessage: 'Warm wishes for memorable evenings and signature tasting courses.',
    purchasedAt: '2026-10-28',
  },
];

const SEED_GIFT_CARD_HISTORY: GiftCardHistoryEntry[] = [
  {
    id: 'gch-seed-1',
    cardId: 'gc-royal-2500',
    cardCode: 'RESTORA-GIFT-2500',
    type: 'purchased_demo',
    amountInr: 2500,
    balanceAfterInr: 2500,
    recipientName: 'Ananya Sharma',
    note: 'Purchased RESTORA Heritage Dining Card (Demo)',
    createdAt: '2026-11-12T18:30:00',
    demoReference: 'RST-DEMO-20261112-8421',
  },
  {
    id: 'gch-seed-2',
    cardId: 'gc-festive-1500',
    cardCode: 'RESTORA-FEST-1500',
    type: 'linked_demo',
    amountInr: 1500,
    balanceAfterInr: 1500,
    recipientName: 'Ananya Sharma',
    note: 'Linked Diwali Celebration Gift Card (Demo)',
    createdAt: '2026-10-28T11:15:00',
    demoReference: 'RST-DEMO-20261028-4092',
  },
];

const SEED_PAYMENTS: DemoPaymentRecord[] = [
  {
    id: 'pay-seed-1',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    orderId: 'ORD-4021',
    reservationId: 'RST-849201',
    tableNumber: 'R-01',
    items: [
      { name: 'Mewari Lal Maas', quantity: 2, unitPriceInr: 890 },
      { name: '24-Hour Copper Handi Dal Makhani', quantity: 1, unitPriceInr: 620 },
      { name: 'Kesar Thandai Flight', quantity: 2, unitPriceInr: 290 },
    ],
    subtotalInr: 2980,
    taxInr: 149,
    serviceChargeInr: 149,
    discountInr: 250,
    amount: 3028,
    currency: 'INR',
    paymentMethod: 'upi',
    provider: 'Google Pay',
    maskedIdentifier: 'ananya***@okhdfcbank',
    status: 'paid_demo',
    demoTransactionReference: 'RST-DEMO-20261209-4102',
    createdAt: '2026-12-09T20:42:00',
    notes: 'Lakefront sunset dinner settlement (Simulated)',
    isSimulated: true,
  },
  {
    id: 'pay-seed-2',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    orderId: 'ORD-4024',
    reservationId: 'RST-904512',
    tableNumber: 'T-02',
    items: [
      { name: 'Smoked Paneer Angara Tikka', quantity: 2, unitPriceInr: 540 },
      { name: 'Garlic Butter Naan Basket', quantity: 2, unitPriceInr: 180 },
    ],
    subtotalInr: 1440,
    taxInr: 72,
    serviceChargeInr: 72,
    discountInr: 0,
    amount: 1584,
    currency: 'INR',
    paymentMethod: 'other',
    provider: 'Cash at Restaurant',
    status: 'pending',
    demoTransactionReference: 'RST-DEMO-20261210-1890',
    createdAt: '2026-12-10T18:55:00',
    notes: 'Pending floor settlement at table T-02',
    isSimulated: true,
  },
  {
    id: 'pay-seed-3',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    orderId: 'ORD-3994',
    reservationId: 'RST-912045',
    tableNumber: 'A-02',
    items: [
      { name: 'Galouti Lamb Kebabs on Ulte Tawe Paratha', quantity: 2, unitPriceInr: 760 },
      { name: 'Shahi Tukda with Saffron Rabri', quantity: 2, unitPriceInr: 360 },
    ],
    subtotalInr: 2240,
    taxInr: 112,
    serviceChargeInr: 112,
    discountInr: 0,
    amount: 2464,
    currency: 'INR',
    paymentMethod: 'card',
    provider: 'Visa',
    maskedIdentifier: '•••• 4821',
    status: 'paid_demo',
    demoTransactionReference: 'RST-DEMO-20261206-6310',
    createdAt: '2026-12-06T21:18:00',
    notes: 'Completed dining settlement',
    isSimulated: true,
  },
  {
    id: 'pay-seed-4',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-vagator-palms',
    restaurantName: 'Vagator Palms Coastal Deck',
    orderId: 'ORD-3968',
    reservationId: 'RST-812440',
    tableNumber: 'C-04',
    items: [
      { name: 'Konkan Recheado Pomfret', quantity: 2, unitPriceInr: 920 },
      { name: 'Kokum Botanical Spritz', quantity: 2, unitPriceInr: 260 },
    ],
    subtotalInr: 2360,
    taxInr: 118,
    serviceChargeInr: 118,
    discountInr: 200,
    amount: 2396,
    currency: 'INR',
    paymentMethod: 'netbanking',
    provider: 'HDFC Bank (Demo)',
    status: 'refunded_demo',
    demoTransactionReference: 'RST-DEMO-20261204-7741',
    createdAt: '2026-12-04T19:40:00',
    notes: 'Demo refund processed after booking reschedule',
    isSimulated: true,
  },
  {
    id: 'pay-seed-5',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-zafraan-darbar',
    restaurantName: 'Zafraan Darbar',
    orderId: 'ORD-3981',
    tableNumber: 'V-01',
    items: [{ name: 'Awadhi Saffron Dum Handi', quantity: 1, unitPriceInr: 980 }],
    subtotalInr: 980,
    taxInr: 49,
    serviceChargeInr: 49,
    discountInr: 0,
    amount: 1078,
    currency: 'INR',
    paymentMethod: 'wallet',
    provider: 'Paytm Wallet',
    maskedIdentifier: '+91 98••• ••220',
    status: 'failed_demo',
    demoTransactionReference: 'RST-DEMO-20261207-9930',
    createdAt: '2026-12-07T14:15:00',
    notes: 'Simulated timeout during wallet handshake',
    isSimulated: true,
  },
  {
    id: 'pay-seed-6',
    customerId: 'RST-DINER-2048',
    customerName: 'Ananya Sharma',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    orderId: 'ORD-4012',
    tableNumber: 'A-01',
    items: [
      { name: 'Mewari Lal Maas', quantity: 2, unitPriceInr: 890 },
      { name: '24-Hour Copper Handi Dal Makhani', quantity: 1, unitPriceInr: 620 },
    ],
    subtotalInr: 2400,
    taxInr: 120,
    serviceChargeInr: 120,
    discountInr: 0,
    amount: 2640,
    currency: 'INR',
    paymentMethod: 'upi',
    provider: 'PhonePe',
    maskedIdentifier: 'ananya***@ybl',
    status: 'partially_paid_demo',
    demoTransactionReference: 'RST-DEMO-20261210-3305',
    createdAt: '2026-12-10T13:20:00',
    notes: 'Split table deposit paid via PhonePe (Demo)',
    isSimulated: true,
  },
];

const EMPTY_GUEST_CUSTOMER: CustomerProfileData = {
  id: '',
  name: 'Guest Diner',
  email: '',
  phone: '',
  dateOfBirth: '',
  location: 'India',
  favouriteCuisine: '',
  dietaryPreferences: [],
  profileImage: null,
  joinedDate: '',
  membershipTier: 'Silver',
  preferences: {
    seatingAtmosphere: 'rooftop',
    highlightVegetarian: true,
    chefTastingInvites: false,
    tableReadyAlerts: true,
    seasonalOffers: false,
    contactPreferences: DEFAULT_CONTACT_PREFERENCES,
  },
  security: {
    twoFactorDemoEnabled: false,
    loginAlertsEnabled: true,
    shareDiningStatsWithVenues: false,
    allowPersonalizedRecommendations: true,
  },
};

function loadInitialState(): PersistedProfilePaymentsState {
  if (!isDemoModeEnabled()) {
    return {
      customer: EMPTY_GUEST_CUSTOMER,
      savedMethods: [],
      giftCards: [],
      giftCardHistory: [],
      payments: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedProfilePaymentsState>;
      if (parsed && parsed.customer && Array.isArray(parsed.payments)) {
        return {
          customer: {
            ...DEFAULT_CUSTOMER,
            ...parsed.customer,
            preferences: {
              ...DEFAULT_CUSTOMER.preferences,
              ...(parsed.customer.preferences ?? {}),
              contactPreferences: {
                ...DEFAULT_CONTACT_PREFERENCES,
                ...(parsed.customer.preferences?.contactPreferences ?? {}),
              },
            },
            security: {
              ...DEFAULT_CUSTOMER.security,
              ...(parsed.customer.security ?? {}),
            },
          },
          savedMethods: Array.isArray(parsed.savedMethods)
            ? parsed.savedMethods
            : SEED_SAVED_METHODS,
          giftCards: Array.isArray(parsed.giftCards) ? parsed.giftCards : SEED_GIFT_CARDS,
          giftCardHistory: Array.isArray(parsed.giftCardHistory)
            ? parsed.giftCardHistory
            : SEED_GIFT_CARD_HISTORY,
          payments: parsed.payments,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    customer: DEFAULT_CUSTOMER,
    savedMethods: SEED_SAVED_METHODS,
    giftCards: SEED_GIFT_CARDS,
    giftCardHistory: SEED_GIFT_CARD_HISTORY,
    payments: SEED_PAYMENTS,
  };
}

export interface ProcessDemoPaymentInput {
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
  paymentMethod: PaymentMethodCategory;
  provider: string;
  maskedIdentifier?: string;
  outcome?: DemoPaymentStatus;
  notes?: string;
}

export interface ProcessDemoPaymentResult {
  ok: boolean;
  error?: string;
  record?: DemoPaymentRecord;
}

interface CustomerPaymentsContextValue {
  customer: CustomerProfileData;
  savedMethods: SavedPaymentMethod[];
  giftCards: GiftCardRecord[];
  giftCardHistory: GiftCardHistoryEntry[];
  totalGiftCardBalanceInr: number;
  payments: DemoPaymentRecord[];
  updateCustomerProfile: (patch: Partial<CustomerProfileData>) => Promise<{ error: string | null }>;
  updateCustomerPreferences: (patch: Partial<CustomerPreferences>) => void;
  updateContactPreferences: (patch: Partial<CustomerContactPreferences>) => void;
  updateCustomerSecurity: (patch: Partial<CustomerSecuritySettings>) => void;
  updateProfilePhoto: (dataUrl: string) => Promise<{ error: string | null }>;
  removeProfilePhoto: () => Promise<{ error: string | null }>;
  addSavedPaymentMethod: (input: {
    type: PaymentMethodCategory;
    provider: string;
    maskedIdentifier: string;
    displayLabel: string;
    isPreferred?: boolean;
  }) => SavedPaymentMethod;
  updateSavedPaymentMethodLabel: (id: string, displayLabel: string) => void;
  setPreferredPaymentMethod: (id: string) => void;
  removeSavedPaymentMethod: (id: string) => void;
  addDemoGiftCard: (code: string) => { ok: boolean; message: string; card?: GiftCardRecord };
  purchaseDemoGiftCard: (input: {
    designId: GiftCardDesignId;
    amountInr: number;
    recipientName: string;
    personalMessage?: string;
    paymentProvider?: string;
  }) => {
    ok: boolean;
    card: GiftCardRecord;
    historyEntry: GiftCardHistoryEntry;
    demoReference: string;
  };
  redeemDemoGiftCard: (input: {
    cardId: string;
    amountInr: number;
    venueName?: string;
  }) => { ok: boolean; message: string; remainingBalanceInr?: number };
  processDemoPayment: (input: ProcessDemoPaymentInput) => ProcessDemoPaymentResult;
  updateDemoPaymentStatus: (paymentId: string, status: DemoPaymentStatus, note?: string) => void;
  recordStaffCashPayment: (input: {
    restaurantId?: string;
    restaurantName: string;
    orderId?: string;
    tableNumber: string;
    customerName: string;
    items: PaymentLineItem[];
    subtotalInr: number;
    taxInr: number;
    serviceChargeInr: number;
    discountInr: number;
    amount: number;
    status?: DemoPaymentStatus;
    provider?: string;
  }) => DemoPaymentRecord;
}

const CustomerPaymentsContext = createContext<CustomerPaymentsContextValue | null>(null);

export const CustomerPaymentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, updateProfileDetails } = useAuth();
  const { availablePoints, tierProgress, awardPoints, spendRewardPoints } = useRestoraEcosystem();
  const demoAllowed = isDemoModeEnabled();
  const payChannelSuffix = useId().replace(/:/g, '');
  const [state, setState] = useState<PersistedProfilePaymentsState>(() => loadInitialState());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors (e.g., if user uploads a very large data URL)
    }
  }, [demoAllowed, state]);

  // Sync live customer identity & real Supabase payment records when signed in
  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !profile?.id) {
      if (!demoAllowed && !profile?.id) {
        setState({
          customer: EMPTY_GUEST_CUSTOMER,
          savedMethods: [],
          giftCards: [],
          giftCardHistory: [],
          payments: [],
        });
      }
      return;
    }

    let cancelled = false;
    const syncCustomerFinance = async () => {
      const [prefs, livePayments, { giftCards: dbGiftCards }] = await Promise.all([
        livePlatformService.fetchCustomerPreferences(profile.id),
        livePlatformService.fetchCustomerPayments(profile.id),
        dynamicBackendSync.fetchLoyaltyAndGiftCards(profile.id),
      ]);
      if (cancelled) return;

      setState((prev) => ({
        ...prev,
        customer: {
          ...EMPTY_GUEST_CUSTOMER,
          ...prev.customer,
          id: profile.id,
          name: profile.full_name || user?.email?.split('@')[0] || 'Customer',
          email: profile.email || user?.email || '',
          phone: profile.phone || '',
          profileImage: profile.avatar_url || null,
          joinedDate: new Date(profile.created_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
          favouriteCuisine: prefs?.favorite_cuisines?.join(', ') || '',
          dietaryPreferences: prefs?.dietary_preferences || [],
          preferences: {
            ...EMPTY_GUEST_CUSTOMER.preferences,
            seatingAtmosphere:
              (prefs?.seating_atmosphere as CustomerPreferences['seatingAtmosphere']) || 'rooftop',
            highlightVegetarian: true,
            chefTastingInvites: prefs?.consent_marketing ?? false,
            tableReadyAlerts: true,
            seasonalOffers: prefs?.consent_marketing ?? false,
            contactPreferences: mapNotificationPrefsToContactPrefs(prefs?.notification_preferences),
          },
        },
        savedMethods: parseSavedPaymentMethods(prefs?.saved_payment_methods, profile.id),
        giftCards: dbGiftCards.map((gc) => ({
          id: String(gc.id),
          code: String(gc.code),
          label: 'RESTORA Privilege Gift Card',
          balanceInr: Number(gc.balance_inr ?? 0),
          initialAmountInr: Number(gc.initial_amount_inr ?? 0),
          expiresAt: '31 Dec 2028',
          issuedBy: 'RESTORA Digital Concierge',
          designId: 'heritage-mocha',
          recipientName: String(gc.recipient_name ?? profile.full_name),
          personalMessage: String(gc.personal_message ?? ''),
          purchasedAt: String(gc.created_at ?? '').slice(0, 10),
        })),
        payments: livePayments.map((p) => ({
          id: p.id,
          customerId: p.customer_profile_id,
          customerName: profile.full_name,
          restaurantId: p.restaurant_id,
          restaurantName: p.restaurants?.name || 'Verified Restaurant',
          orderId: p.order_id || undefined,
          reservationId: p.reservation_id || undefined,
          items: [],
          subtotalInr: p.subtotal_cents / 100,
          taxInr: (p.cgst_cents + p.sgst_cents + p.igst_cents) / 100,
          serviceChargeInr: p.service_charge_cents / 100,
          discountInr: 0,
          amount: p.total_cents / 100,
          currency: 'INR',
          paymentMethod: (p.method as PaymentMethodCategory) || 'upi',
          provider: p.gateway === 'razorpay' ? 'Razorpay' : 'Pay at Venue',
          status:
            p.status === 'paid'
              ? 'paid_demo'
              : p.status === 'refunded'
              ? 'refunded_demo'
              : p.status === 'failed'
              ? 'failed_demo'
              : 'pending',
          demoTransactionReference: p.transaction_ref,
          createdAt: p.created_at.slice(0, 19),
          notes: p.invoice_number ? `GST Invoice: ${p.invoice_number}` : `Gateway: ${p.gateway}`,
          isSimulated: p.gateway === 'venue_settlement',
        })),
      }));
    };

    void syncCustomerFinance();

    const unsubscribe = supabase
      ? subscribeTablesWithReconnect({
          client: supabase,
          channelName: `restora-finance-${profile.id}-${payChannelSuffix}`,
          tables: [
            { table: 'payments', filter: `customer_profile_id=eq.${profile.id}` },
            { table: 'refunds', filter: `customer_profile_id=eq.${profile.id}` },
            { table: 'gift_cards', filter: `owner_user_id=eq.${profile.id}` },
            { table: 'user_addresses', filter: `user_id=eq.${profile.id}` },
            { table: 'customer_preferences', filter: `user_id=eq.${profile.id}` },
          ],
          onSync: () => {
            void syncCustomerFinance();
          },
        })
      : null;

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [demoAllowed, payChannelSuffix, profile, user]);

  const customer = useMemo<CustomerProfileData>(
    () => ({
      ...state.customer,
      membershipTier: tierProgress.currentTier,
    }),
    [state.customer, tierProgress.currentTier]
  );

  const totalGiftCardBalanceInr = useMemo(
    () => state.giftCards.reduce((sum, gc) => sum + gc.balanceInr, 0),
    [state.giftCards]
  );

  const updateCustomerProfile = useCallback(
    async (patch: Partial<CustomerProfileData>): Promise<{ error: string | null }> => {
      if (!demoAllowed && profile?.id) {
        if (patch.name !== undefined || patch.phone !== undefined || patch.profileImage !== undefined) {
          const res = await updateProfileDetails({
            full_name: patch.name,
            phone: patch.phone,
            avatar_url: patch.profileImage,
          });
          if (res.error) {
            return res;
          }
        }
        if (patch.favouriteCuisine !== undefined || patch.dietaryPreferences !== undefined) {
          const prefRes = await livePlatformService.saveCustomerPreferences(profile.id, {
            favorite_cuisines: patch.favouriteCuisine
              ? patch.favouriteCuisine.split(',').map((s) => s.trim()).filter(Boolean)
              : undefined,
            dietary_preferences: patch.dietaryPreferences,
          });
          if (prefRes.error) {
            return prefRes;
          }
        }
      }
      setState((prev) => ({
        ...prev,
        customer: { ...prev.customer, ...patch },
      }));
      return { error: null };
    },
    [demoAllowed, profile?.id, updateProfileDetails]
  );

  const updateCustomerPreferences = useCallback(
    (patch: Partial<CustomerPreferences>) => {
      if (!demoAllowed && profile?.id) {
        void livePlatformService.saveCustomerPreferences(profile.id, {
          seating_atmosphere: patch.seatingAtmosphere,
          consent_marketing: patch.seasonalOffers ?? patch.chefTastingInvites,
        });
      }
      setState((prev) => ({
        ...prev,
        customer: {
          ...prev.customer,
          preferences: { ...prev.customer.preferences, ...patch },
        },
      }));
    },
    [demoAllowed, profile?.id]
  );

  const updateContactPreferences = useCallback(
    (patch: Partial<CustomerContactPreferences>) => {
      const prevContactPrefs =
        stateRef.current.customer.preferences.contactPreferences ?? DEFAULT_CONTACT_PREFERENCES;
      const mergedContactPrefs: CustomerContactPreferences = {
        ...DEFAULT_CONTACT_PREFERENCES,
        ...prevContactPrefs,
        ...patch,
      };
      if (!demoAllowed && profile?.id) {
        void livePlatformService
          .saveCustomerPreferences(profile.id, {
            notification_preferences: mapContactPrefsToNotificationPrefs(mergedContactPrefs),
          })
          .then(({ error }) => {
            if (error) {
              setState((curr) => ({
                ...curr,
                customer: {
                  ...curr.customer,
                  preferences: {
                    ...curr.customer.preferences,
                    contactPreferences: prevContactPrefs,
                  },
                },
              }));
            }
          });
      }
      setState((prev) => ({
        ...prev,
        customer: {
          ...prev.customer,
          preferences: {
            ...prev.customer.preferences,
            contactPreferences: mergedContactPrefs,
          },
        },
      }));
    },
    [demoAllowed, profile?.id]
  );

  const updateCustomerSecurity = useCallback((patch: Partial<CustomerSecuritySettings>) => {
    setState((prev) => ({
      ...prev,
      customer: {
        ...prev.customer,
        security: { ...prev.customer.security, ...patch },
      },
    }));
  }, []);

  const updateProfilePhoto = useCallback(
    async (dataUrl: string): Promise<{ error: string | null }> => {
      if (!demoAllowed && profile?.id) {
        const res = await updateProfileDetails({ avatar_url: dataUrl });
        if (res.error) return res;
      }
      setState((prev) => ({
        ...prev,
        customer: { ...prev.customer, profileImage: dataUrl },
      }));
      return { error: null };
    },
    [demoAllowed, profile?.id, updateProfileDetails]
  );

  const removeProfilePhoto = useCallback(async (): Promise<{ error: string | null }> => {
    if (!demoAllowed && profile?.id) {
      const res = await updateProfileDetails({ avatar_url: null });
      if (res.error) return res;
    }
    setState((prev) => ({
      ...prev,
      customer: { ...prev.customer, profileImage: null },
    }));
    return { error: null };
  }, [demoAllowed, profile?.id, updateProfileDetails]);

  const persistSavedMethods = useCallback(
    (nextMethods: SavedPaymentMethod[], prevMethods: SavedPaymentMethod[]) => {
      if (demoAllowed || !profile?.id) return;
      void livePlatformService
        .saveCustomerPreferences(profile.id, {
          saved_payment_methods: serializeSavedPaymentMethods(nextMethods),
        })
        .then(({ error }) => {
          if (error) {
            console.warn('[RESTORA finance] Could not save payment methods:', error);
            setState((curr) => ({ ...curr, savedMethods: prevMethods }));
          }
        });
    },
    [demoAllowed, profile?.id]
  );

  const addSavedPaymentMethod = useCallback(
    (input: {
      type: PaymentMethodCategory;
      provider: string;
      maskedIdentifier: string;
      displayLabel: string;
      isPreferred?: boolean;
    }): SavedPaymentMethod => {
      const prevMethods = stateRef.current.savedMethods;
      const created: SavedPaymentMethod = {
        id: `spm-${Date.now()}`,
        customerId: stateRef.current.customer.id,
        type: input.type,
        provider: input.provider,
        maskedIdentifier: input.maskedIdentifier,
        displayLabel: input.displayLabel.trim() || input.provider,
        isPreferred: Boolean(input.isPreferred) || prevMethods.length === 0,
        addedAt: new Date().toISOString().slice(0, 10),
      };
      const nextMethods = [
        created,
        ...prevMethods.map((m) => (created.isPreferred ? { ...m, isPreferred: false } : m)),
      ];
      setState((prev) => ({
        ...prev,
        savedMethods: nextMethods,
      }));
      persistSavedMethods(nextMethods, prevMethods);
      return created;
    },
    [persistSavedMethods]
  );

  const updateSavedPaymentMethodLabel = useCallback(
    (id: string, displayLabel: string) => {
      const clean = displayLabel.trim();
      if (!clean) return;
      const prevMethods = stateRef.current.savedMethods;
      const nextMethods = prevMethods.map((m) =>
        m.id === id ? { ...m, displayLabel: clean } : m
      );
      setState((prev) => ({
        ...prev,
        savedMethods: nextMethods,
      }));
      persistSavedMethods(nextMethods, prevMethods);
    },
    [persistSavedMethods]
  );

  const setPreferredPaymentMethod = useCallback(
    (id: string) => {
      const prevMethods = stateRef.current.savedMethods;
      const nextMethods = prevMethods.map((m) => ({
        ...m,
        isPreferred: m.id === id,
      }));
      setState((prev) => ({
        ...prev,
        savedMethods: nextMethods,
      }));
      persistSavedMethods(nextMethods, prevMethods);
    },
    [persistSavedMethods]
  );

  const removeSavedPaymentMethod = useCallback(
    (id: string) => {
      const prevMethods = stateRef.current.savedMethods;
      const remaining = prevMethods.filter((m) => m.id !== id);
      if (remaining.length > 0 && !remaining.some((m) => m.isPreferred)) {
        remaining[0] = { ...remaining[0], isPreferred: true };
      }
      setState((prev) => ({ ...prev, savedMethods: remaining }));
      persistSavedMethods(remaining, prevMethods);
    },
    [persistSavedMethods]
  );

  const addDemoGiftCard = useCallback(
    (rawCode: string): { ok: boolean; message: string; card?: GiftCardRecord } => {
      const code = rawCode.trim().toUpperCase();
      if (code.length < 6) {
        return { ok: false, message: 'Enter a valid demo gift card code (at least 6 characters).' };
      }
      if (state.giftCards.some((g) => g.code.toUpperCase() === code)) {
        return { ok: false, message: 'This gift card is already linked to your RESTORA wallet.' };
      }
      const created: GiftCardRecord = {
        id: `gc-${Date.now()}`,
        code,
        label: 'RESTORA Privilege Gift Card (Demo)',
        balanceInr: 1000,
        initialAmountInr: 1000,
        expiresAt: '31 Dec 2027',
        issuedBy: 'RESTORA Digital Concierge',
        designId: 'heritage-mocha',
        recipientName: state.customer.name,
        personalMessage: 'Linked demo dining privilege voucher.',
        purchasedAt: new Date().toISOString().slice(0, 10),
      };
      const linkHistory: GiftCardHistoryEntry = {
        id: `gch-link-${Date.now()}`,
        cardId: created.id,
        cardCode: code,
        type: 'linked_demo',
        amountInr: 1000,
        balanceAfterInr: 1000,
        recipientName: state.customer.name,
        note: `Linked demo code ${code}`,
        createdAt: new Date().toISOString().slice(0, 19),
        demoReference: generateDemoTransactionReference(),
      };
      setState((prev) => ({
        ...prev,
        giftCards: [created, ...prev.giftCards],
        giftCardHistory: [linkHistory, ...prev.giftCardHistory],
      }));
      return {
        ok: true,
        message: `Added ₹1,000 demo balance from ${code}.`,
        card: created,
      };
    },
    [state.customer.name, state.giftCards]
  );

  const purchaseDemoGiftCard = useCallback(
    (input: {
      designId: GiftCardDesignId;
      amountInr: number;
      recipientName: string;
      personalMessage?: string;
      paymentProvider?: string;
    }) => {
      const { card, historyEntry, demoReference } = createPurchasedGiftCard({
        designId: input.designId,
        amountInr: input.amountInr,
        recipientName: input.recipientName,
        personalMessage: input.personalMessage,
      });

      const paymentRecord: DemoPaymentRecord = {
        id: `pay-gc-${Date.now()}`,
        customerId: state.customer.id,
        customerName: state.customer.name,
        restaurantId: 'restora-gift-studio',
        restaurantName: 'RESTORA Digital Gift Studio',
        items: [{ name: `${card.label} (${card.code})`, quantity: 1, unitPriceInr: card.initialAmountInr }],
        subtotalInr: card.initialAmountInr,
        taxInr: 0,
        serviceChargeInr: 0,
        discountInr: 0,
        amount: card.initialAmountInr,
        currency: 'INR',
        paymentMethod: 'upi',
        provider: input.paymentProvider ?? 'Google Pay',
        maskedIdentifier: 'ananya***@okhdfcbank',
        status: 'paid_demo',
        demoTransactionReference: demoReference,
        createdAt: historyEntry.createdAt,
        notes: `Simulated Gift Card purchase for ${card.recipientName}`,
        isSimulated: true,
      };

      if (!demoAllowed && profile?.id) {
        void dynamicBackendSync.insertGiftCard({
          code: card.code,
          owner_user_id: profile.id,
          recipient_name: card.recipientName ?? profile.full_name ?? 'RESTORA Guest',
          initial_amount_inr: card.initialAmountInr,
          balance_inr: card.balanceInr,
          personal_message: card.personalMessage,
        });
      }
      setState((prev) => ({
        ...prev,
        giftCards: [card, ...prev.giftCards],
        giftCardHistory: [historyEntry, ...prev.giftCardHistory],
        payments: [paymentRecord, ...prev.payments],
      }));

      awardPoints(
        Math.max(100, Math.round(card.initialAmountInr * 0.05)),
        `Gift Card Purchase Bonus · ${card.code}`,
        'RESTORA Gift Studio'
      );

      return { ok: true, card, historyEntry, demoReference };
    },
    [awardPoints, demoAllowed, profile?.id, state.customer.id, state.customer.name]
  );

  const redeemDemoGiftCard = useCallback(
    (input: {
      cardId: string;
      amountInr: number;
      venueName?: string;
    }): { ok: boolean; message: string; remainingBalanceInr?: number } => {
      const target = state.giftCards.find((g) => g.id === input.cardId);
      if (!target) {
        return { ok: false, message: 'Gift card not found in your wallet.' };
      }
      const res = redeemGiftCardBalance(
        target,
        input.amountInr,
        `Redemption at ${input.venueName ?? 'Partner Venue'}`
      );
      if (!res.ok) {
        return { ok: false, message: res.error };
      }

      if (!demoAllowed && isUuid(target.id)) {
        void dynamicBackendSync.updateGiftCardBalance(target.id, res.updatedCard.balanceInr);
      }

      setState((prev) => ({
        ...prev,
        giftCards: prev.giftCards.map((g) => (g.id === target.id ? res.updatedCard : g)),
        giftCardHistory: [res.historyEntry, ...prev.giftCardHistory],
      }));

      return {
        ok: true,
        message: `Redeemed ₹${Math.round(input.amountInr).toLocaleString('en-IN')} from ${target.code}. Remaining balance: ₹${res.updatedCard.balanceInr.toLocaleString('en-IN')}.`,
        remainingBalanceInr: res.updatedCard.balanceInr,
      };
    },
    [demoAllowed, state.giftCards]
  );

  const processDemoPayment = useCallback(
    (input: ProcessDemoPaymentInput): ProcessDemoPaymentResult => {
      const isCashLike = isVenueSettlementProvider(input.provider);
      const resolvedStatus: DemoPaymentStatus =
        input.outcome ?? (isCashLike ? 'pending' : 'paid_demo');

      // Validate balance for Gift Card or Reward Points unless simulating failure
      if (resolvedStatus !== 'failed_demo') {
        const balanceCheck = validateAlternativeBalancePayment({
          provider: input.provider,
          finalAmountInr: input.amount,
          giftCardBalanceInr: totalGiftCardBalanceInr,
          availableRewardPoints: availablePoints,
        });
        if (!balanceCheck.allowed) {
          return { ok: false, error: balanceCheck.message };
        }

        if (input.provider === 'RESTORA Reward Points' && balanceCheck.requiredPoints) {
          const spent = spendRewardPoints(
            balanceCheck.requiredPoints,
            `Bill settlement at ${input.restaurantName}`,
            input.restaurantName
          );
          if (!spent) {
            return { ok: false, error: 'Insufficient RESTORA Reward Points.' };
          }
        }
      }

      const reference = generateDemoTransactionReference();
      const record: DemoPaymentRecord = {
        id: `pay-${Date.now()}`,
        customerId: state.customer.id,
        customerName: state.customer.name,
        restaurantId: input.restaurantId,
        restaurantName: input.restaurantName,
        orderId: input.orderId,
        reservationId: input.reservationId,
        tableNumber: input.tableNumber,
        items: input.items,
        subtotalInr: input.subtotalInr,
        taxInr: input.taxInr,
        serviceChargeInr: input.serviceChargeInr,
        discountInr: input.discountInr,
        amount: input.amount,
        currency: 'INR',
        paymentMethod: input.paymentMethod,
        provider: input.provider,
        maskedIdentifier: input.maskedIdentifier,
        status: resolvedStatus,
        demoTransactionReference: reference,
        createdAt: new Date().toISOString().slice(0, 19),
        notes:
          input.notes ??
          (resolvedStatus === 'pending'
            ? `Pending settlement at ${input.restaurantName} (${input.provider})`
            : resolvedStatus === 'failed_demo'
            ? `Simulated payment failure via ${input.provider}`
            : `Completed simulated payment via ${input.provider}`),
        isSimulated: true,
      };

      setState((prev) => {
        let nextGiftCards = prev.giftCards;
        const addedGiftHistory: GiftCardHistoryEntry[] = [];
        if (input.provider === 'RESTORA Gift Card' && resolvedStatus === 'paid_demo') {
          let remainingToDeduct = input.amount;
          nextGiftCards = prev.giftCards.map((gc) => {
            if (remainingToDeduct <= 0 || gc.balanceInr <= 0) return gc;
            const take = Math.min(gc.balanceInr, remainingToDeduct);
            remainingToDeduct -= take;
            const nextBal = gc.balanceInr - take;
            addedGiftHistory.push({
              id: `gch-chk-${Date.now()}-${gc.id}`,
              cardId: gc.id,
              cardCode: gc.code,
              type: 'redeemed_demo',
              amountInr: -take,
              balanceAfterInr: nextBal,
              recipientName: gc.recipientName,
              note: `Checkout redemption at ${input.restaurantName}`,
              createdAt: record.createdAt,
              demoReference: reference,
            });
            return { ...gc, balanceInr: nextBal };
          });
        }
        return {
          ...prev,
          giftCards: nextGiftCards,
          giftCardHistory:
            addedGiftHistory.length > 0
              ? [...addedGiftHistory, ...prev.giftCardHistory]
              : prev.giftCardHistory,
          payments: [record, ...prev.payments],
        };
      });

      // Earn dining points on completed non-points demo payments
      if (resolvedStatus === 'paid_demo' && input.provider !== 'RESTORA Reward Points') {
        const earnedPts = Math.max(50, Math.round(input.amount * 0.1));
        awardPoints(earnedPts, `Dining Payment · ${reference}`, input.restaurantName);
      }

      return { ok: true, record };
    },
    [
      availablePoints,
      awardPoints,
      spendRewardPoints,
      state.customer.id,
      state.customer.name,
      totalGiftCardBalanceInr,
    ]
  );

  const updateDemoPaymentStatus = useCallback(
    (paymentId: string, status: DemoPaymentStatus, note?: string) => {
      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId
            ? { ...p, status, notes: note ?? p.notes }
            : p
        ),
      }));
    },
    []
  );

  const recordStaffCashPayment = useCallback(
    (input: {
      restaurantId?: string;
      restaurantName: string;
      orderId?: string;
      tableNumber: string;
      customerName: string;
      items: PaymentLineItem[];
      subtotalInr: number;
      taxInr: number;
      serviceChargeInr: number;
      discountInr: number;
      amount: number;
      status?: DemoPaymentStatus;
      provider?: string;
    }): DemoPaymentRecord => {
      const reference = generateDemoTransactionReference();
      const created: DemoPaymentRecord = {
        id: `pay-staff-${Date.now()}`,
        customerId: state.customer.id,
        customerName: input.customerName,
        restaurantId: input.restaurantId ?? 'demo-rest-surya-mahal',
        restaurantName: input.restaurantName,
        orderId: input.orderId,
        tableNumber: input.tableNumber,
        items: input.items,
        subtotalInr: input.subtotalInr,
        taxInr: input.taxInr,
        serviceChargeInr: input.serviceChargeInr,
        discountInr: input.discountInr,
        amount: input.amount,
        currency: 'INR',
        paymentMethod: 'other',
        provider: input.provider ?? 'Cash at Restaurant',
        status: input.status ?? 'paid_demo',
        demoTransactionReference: reference,
        createdAt: new Date().toISOString().slice(0, 19),
        notes: `Recorded by Floor Staff for Table ${input.tableNumber} (Demo)`,
        isSimulated: true,
      };
      setState((prev) => ({
        ...prev,
        payments: [created, ...prev.payments],
      }));
      return created;
    },
    [state.customer.id]
  );

  const value = useMemo<CustomerPaymentsContextValue>(
    () => ({
      customer,
      savedMethods: state.savedMethods,
      giftCards: state.giftCards,
      giftCardHistory: state.giftCardHistory,
      totalGiftCardBalanceInr,
      payments: state.payments,
      updateCustomerProfile,
      updateCustomerPreferences,
      updateContactPreferences,
      updateCustomerSecurity,
      updateProfilePhoto,
      removeProfilePhoto,
      addSavedPaymentMethod,
      updateSavedPaymentMethodLabel,
      setPreferredPaymentMethod,
      removeSavedPaymentMethod,
      addDemoGiftCard,
      purchaseDemoGiftCard,
      redeemDemoGiftCard,
      processDemoPayment,
      updateDemoPaymentStatus,
      recordStaffCashPayment,
    }),
    [
      addDemoGiftCard,
      addSavedPaymentMethod,
      customer,
      processDemoPayment,
      purchaseDemoGiftCard,
      recordStaffCashPayment,
      redeemDemoGiftCard,
      removeProfilePhoto,
      removeSavedPaymentMethod,
      setPreferredPaymentMethod,
      state.giftCardHistory,
      state.giftCards,
      state.payments,
      state.savedMethods,
      totalGiftCardBalanceInr,
      updateContactPreferences,
      updateCustomerPreferences,
      updateCustomerProfile,
      updateCustomerSecurity,
      updateDemoPaymentStatus,
      updateProfilePhoto,
      updateSavedPaymentMethodLabel,
    ]
  );

  return (
    <CustomerPaymentsContext.Provider value={value}>
      {children}
    </CustomerPaymentsContext.Provider>
  );
};

export function useCustomerPayments(): CustomerPaymentsContextValue {
  const ctx = useContext(CustomerPaymentsContext);
  if (!ctx) {
    throw new Error('useCustomerPayments must be used within CustomerPaymentsProvider');
  }
  return ctx;
}
