import React from 'react';
import {
  AlertCircle,
  Award,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Gift,
  Landmark,
  QrCode,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LiquidGlassSelect } from '../crystal';
import { formatINR } from '../../data/indianDemoData';
import {
  validateAlternativeBalancePayment,
  type PaymentMethodCategory,
  type SavedPaymentMethod,
} from '../../services/payments/paymentRules';

export interface SelectedPaymentOption {
  category: PaymentMethodCategory;
  provider: string;
  maskedIdentifier?: string;
  subDetail?: string;
}

export interface PaymentMethodSelectorProps {
  selected: SelectedPaymentOption;
  onSelect: (option: SelectedPaymentOption) => void;
  finalAmountInr: number;
  restaurantName: string;
  savedMethods: SavedPaymentMethod[];
  giftCardBalanceInr: number;
  availableRewardPoints: number;
}

const CATEGORIES: Array<{
  id: PaymentMethodCategory;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'upi',
    label: 'UPI',
    subtitle: 'GPay, PhonePe, Paytm, BHIM, QR',
    icon: <Smartphone className="h-4 w-4" />,
  },
  {
    id: 'card',
    label: 'Debit & Credit Cards',
    subtitle: 'Masked Visa, Mastercard, RuPay',
    icon: <CreditCard className="h-4 w-4" />,
  },
  {
    id: 'netbanking',
    label: 'Net Banking',
    subtitle: 'Popular Indian Demo Banks',
    icon: <Landmark className="h-4 w-4" />,
  },
  {
    id: 'wallet',
    label: 'Wallets',
    subtitle: 'Paytm, Amazon Pay & more',
    icon: <Wallet className="h-4 w-4" />,
  },
  {
    id: 'other',
    label: 'Gift Cards, Points & Venue',
    subtitle: 'Gift Card, Points, Pay at Restaurant/Counter',
    icon: <Gift className="h-4 w-4" />,
  },
];

const UPI_PROVIDERS = [
  { provider: 'Google Pay', handle: 'ananya***@okhdfcbank', badge: 'Instant Demo' },
  { provider: 'PhonePe', handle: 'ananya***@ybl', badge: 'Popular' },
  { provider: 'Paytm', handle: 'ananya***@paytm', badge: 'Fast' },
  { provider: 'BHIM', handle: 'ananya***@upi', badge: 'NPCI Demo' },
  { provider: 'Other UPI', handle: 'diner***@icici', badge: 'Any UPI App' },
];

const CARD_NETWORKS = [
  { provider: 'Visa', masked: '•••• •••• •••• 4821', label: 'Visa Signature (Demo)' },
  { provider: 'Mastercard', masked: '•••• •••• •••• 7714', label: 'Mastercard World (Demo)' },
  { provider: 'RuPay', masked: '•••• •••• •••• 9034', label: 'RuPay Select (Demo)' },
  { provider: 'American Express', masked: '•••• •••••• •3004', label: 'AmEx Platinum (Demo)' },
];

const POPULAR_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
];

const OTHER_BANKS = [
  { value: 'IndusInd Bank', label: 'IndusInd Bank (Demo)' },
  { value: 'Yes Bank', label: 'Yes Bank (Demo)' },
  { value: 'Punjab National Bank', label: 'Punjab National Bank (Demo)' },
  { value: 'Bank of Baroda', label: 'Bank of Baroda (Demo)' },
  { value: 'IDFC FIRST Bank', label: 'IDFC FIRST Bank (Demo)' },
];

const WALLET_PROVIDERS = [
  { provider: 'Paytm Wallet', masked: '+91 98••• ••220', subtitle: 'One-tap demo wallet settlement' },
  { provider: 'Amazon Pay', masked: 'amazon***@restora.demo', subtitle: 'Linked demo balance' },
  { provider: 'PhonePe Wallet', masked: '+91 98••• ••220', subtitle: 'Instant demo wallet confirmation' },
  { provider: 'MobiKwik', masked: '+91 98••• ••220', subtitle: 'Partner wallet simulation' },
];

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selected,
  onSelect,
  finalAmountInr,
  restaurantName,
  savedMethods,
  giftCardBalanceInr,
  availableRewardPoints,
}) => {
  const activeCategory = selected.category;

  const handleCategorySwitch = (cat: PaymentMethodCategory) => {
    if (cat === 'upi') {
      const savedUpi = savedMethods.find((m) => m.type === 'upi');
      onSelect({
        category: 'upi',
        provider: savedUpi?.provider ?? 'Google Pay',
        maskedIdentifier: savedUpi?.maskedIdentifier ?? 'ananya***@okhdfcbank',
        subDetail: 'Simulated UPI QR & Intent',
      });
    } else if (cat === 'card') {
      const savedCard = savedMethods.find((m) => m.type === 'card');
      onSelect({
        category: 'card',
        provider: savedCard?.provider ?? 'Visa',
        maskedIdentifier: savedCard?.maskedIdentifier ?? '•••• •••• •••• 4821',
        subDetail: 'Masked Demo Card Token',
      });
    } else if (cat === 'netbanking') {
      onSelect({
        category: 'netbanking',
        provider: 'HDFC Bank',
        maskedIdentifier: 'HDFC Demo NetBanking',
        subDetail: 'Simulated Bank Redirect',
      });
    } else if (cat === 'wallet') {
      onSelect({
        category: 'wallet',
        provider: 'Paytm Wallet',
        maskedIdentifier: '+91 98••• ••220',
        subDetail: 'Demo Wallet Handshake',
      });
    } else {
      onSelect({
        category: 'other',
        provider: 'Pay at Restaurant',
        subDetail: 'Creates Pending floor settlement',
      });
    }
  };

  const giftCardCheck = validateAlternativeBalancePayment({
    provider: 'RESTORA Gift Card',
    finalAmountInr,
    giftCardBalanceInr,
    availableRewardPoints,
  });

  const pointsCheck = validateAlternativeBalancePayment({
    provider: 'RESTORA Reward Points',
    finalAmountInr,
    giftCardBalanceInr,
    availableRewardPoints,
  });

  return (
    <div className="space-y-5" data-testid="payment-method-selector">
      {/* Category Selection Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategorySwitch(cat.id)}
              data-payment-category={cat.id}
              aria-pressed={active}
              className={`relative p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? 'crystal-mocha-surface text-white border-[#E6E0F0]/45 shadow-lg'
                  : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`h-8 w-8 rounded-xl inline-flex items-center justify-center ${
                    active
                      ? 'bg-white/20 text-[#E6E0F0]'
                      : 'bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0]'
                  }`}
                >
                  {cat.icon}
                </span>
                {active && (
                  <span className="h-5 w-5 rounded-full bg-white/20 inline-flex items-center justify-center">
                    <Check className="h-3 w-3 text-white" />
                  </span>
                )}
              </div>
              <p className="text-xs font-extrabold leading-tight">{cat.label}</p>
              <p
                className={`text-[10px] leading-snug ${
                  active ? 'text-[#E6E0F0]/90' : 'text-[var(--role-text-muted)]'
                }`}
              >
                {cat.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Category 1: UPI */}
      {activeCategory === 'upi' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {UPI_PROVIDERS.map((u) => {
              const isSelected = selected.provider === u.provider;
              return (
                <button
                  key={u.provider}
                  type="button"
                  onClick={() =>
                    onSelect({
                      category: 'upi',
                      provider: u.provider,
                      maskedIdentifier: u.handle,
                      subDetail: 'Simulated UPI Confirmation',
                    })
                  }
                  data-payment-provider={u.provider}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#6F4E37]/14 via-[#E6E0F0]/60 to-white/90 dark:from-[#6F4E37]/38 dark:via-white/10 dark:to-white/6 border-[#6F4E37] dark:border-[#E6E0F0]/50 shadow-md'
                      : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {u.provider}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/12 text-[10px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      {u.badge}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[var(--role-text-muted)]">{u.handle}</p>
                </button>
              );
            })}
          </div>

          {/* Simulated UPI QR Preview */}
          <div className="rounded-2xl p-4 sm:p-5 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/12 flex flex-col sm:flex-row items-center gap-5">
            <div className="p-3 rounded-2xl bg-white border border-[#6F4E37]/18 shadow-sm shrink-0">
              <QRCodeSVG
                value={`upi://demo-pay?pa=restora.demo@upi&pn=${encodeURIComponent(
                  restaurantName
                )}&am=${finalAmountInr}&cu=INR&tn=SIMULATED-DEMO`}
                size={112}
                fgColor="#3B281B"
                bgColor="#FFFFFF"
              />
            </div>
            <div className="space-y-1.5 text-center sm:text-left">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                <QrCode className="h-3.5 w-3.5" />
                <span>Simulated {selected.provider} QR Preview</span>
              </p>
              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                This QR is a frontend-only preview for <strong>{formatINR(finalAmountInr)}</strong>{' '}
                at {restaurantName}. No real UPI PIN is requested or processed — confirm below to
                simulate instant verification.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Category 2: Cards (Masked Demo Only) */}
      {activeCategory === 'card' && (
        <div className="space-y-4">
          <div className="rounded-2xl px-4 py-3 bg-[#E6E0F0]/60 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/12 flex items-start gap-2.5 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
            <p className="text-[var(--role-text-muted)]">
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Masked Demo Cards Only:</strong>{' '}
              Select any simulated network card below. RESTORA never asks for real card numbers,
              expiry dates, or CVV codes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CARD_NETWORKS.map((card) => {
              const isSelected = selected.provider === card.provider;
              return (
                <button
                  key={card.provider}
                  type="button"
                  onClick={() =>
                    onSelect({
                      category: 'card',
                      provider: card.provider,
                      maskedIdentifier: card.masked,
                      subDetail: card.label,
                    })
                  }
                  data-payment-provider={card.provider}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#3B281B] via-[#6F4E37] to-[#4A3323] text-white border-[#E6E0F0]/45 shadow-lg'
                      : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold">{card.provider}</span>
                    <CreditCard
                      className={`h-4 w-4 ${
                        isSelected ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                      }`}
                    />
                  </div>
                  <p className="font-mono text-xs tracking-wider opacity-90">{card.masked}</p>
                  <p className={`text-[11px] ${isSelected ? 'text-[#E6E0F0]/85' : 'text-[var(--role-text-muted)]'}`}>
                    {card.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category 3: Net Banking */}
      {activeCategory === 'netbanking' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {POPULAR_BANKS.map((bank) => {
              const isSelected = selected.provider === bank;
              return (
                <button
                  key={bank}
                  type="button"
                  onClick={() =>
                    onSelect({
                      category: 'netbanking',
                      provider: bank,
                      maskedIdentifier: `${bank} · Demo Redirect`,
                      subDetail: 'Simulated Bank Portal Handshake',
                    })
                  }
                  data-payment-provider={bank}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#6F4E37]/14 via-[#E6E0F0]/60 to-white/90 dark:from-[#6F4E37]/38 dark:via-white/10 dark:to-white/6 border-[#6F4E37] dark:border-[#E6E0F0]/50 shadow-md'
                      : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/35'
                  }`}
                >
                  <span className="h-9 w-9 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center shrink-0">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {bank}
                    </p>
                    <p className="text-[10px] text-[var(--role-text-muted)]">Demo Net Banking</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="max-w-sm">
            <LiquidGlassSelect
              label="Or Select Another Demo Bank"
              value={OTHER_BANKS.some((b) => b.value === selected.provider) ? selected.provider : ''}
              placeholder="Choose another bank..."
              onChange={(val) =>
                onSelect({
                  category: 'netbanking',
                  provider: val,
                  maskedIdentifier: `${val} · Demo Redirect`,
                  subDetail: 'Simulated Bank Portal Handshake',
                })
              }
              options={OTHER_BANKS}
            />
          </div>

          <div className="rounded-2xl p-4 bg-white/70 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/12 text-xs text-[var(--role-text-muted)]">
            Simulated bank authorization preview for <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{selected.provider}</strong>. No external bank login or password is requested.
          </div>
        </div>
      )}

      {/* Category 4: Wallets */}
      {activeCategory === 'wallet' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WALLET_PROVIDERS.map((w) => {
            const isSelected = selected.provider === w.provider;
            return (
              <button
                key={w.provider}
                type="button"
                onClick={() =>
                  onSelect({
                    category: 'wallet',
                    provider: w.provider,
                    maskedIdentifier: w.masked,
                    subDetail: w.subtitle,
                  })
                }
                data-payment-provider={w.provider}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#6F4E37]/14 via-[#E6E0F0]/60 to-white/90 dark:from-[#6F4E37]/38 dark:via-white/10 dark:to-white/6 border-[#6F4E37] dark:border-[#E6E0F0]/50 shadow-md'
                    : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {w.provider}
                  </span>
                  <Wallet className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                </div>
                <p className="text-[11px] font-mono text-[var(--role-text-muted)]">{w.masked}</p>
                <p className="text-[11px] text-[var(--role-text-muted)]">{w.subtitle}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Category 5: Pay at Restaurant, Pay at Counter, Gift Card & Reward Points */}
      {activeCategory === 'other' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              provider: 'Pay at Restaurant',
              icon: <Banknote className="h-4 w-4" />,
              subtitle: 'Settle with your floor captain at the table. Creates a Pending payment.',
              statusText: 'Status on confirm: Pending (Pay at Restaurant)',
              allowed: true,
            },
            {
              provider: 'Pay at Counter',
              icon: <Store className="h-4 w-4" />,
              subtitle: 'Pay at the restaurant host billing desk. Creates a Pending payment.',
              statusText: 'Status on confirm: Pending (Pay at Counter)',
              allowed: true,
            },
            {
              provider: 'RESTORA Gift Card',
              icon: <Gift className="h-4 w-4" />,
              subtitle: `Available balance: ${formatINR(giftCardBalanceInr)}`,
              statusText: giftCardCheck.message,
              allowed: giftCardCheck.allowed,
            },
            {
              provider: 'RESTORA Reward Points',
              icon: <Award className="h-4 w-4" />,
              subtitle: `Available: ${availableRewardPoints.toLocaleString('en-IN')} pts (${formatINR(
                Math.floor(availableRewardPoints * 0.5)
              )})`,
              statusText: pointsCheck.message,
              allowed: pointsCheck.allowed,
            },
          ].map((opt) => {
            const isSelected = selected.provider === opt.provider;
            return (
              <button
                key={opt.provider}
                type="button"
                onClick={() =>
                  onSelect({
                    category: 'other',
                    provider: opt.provider,
                    maskedIdentifier:
                      opt.provider === 'RESTORA Gift Card'
                        ? `Balance ${formatINR(giftCardBalanceInr)}`
                        : opt.provider === 'RESTORA Reward Points'
                        ? `${availableRewardPoints.toLocaleString('en-IN')} pts`
                        : undefined,
                    subDetail: opt.statusText,
                  })
                }
                data-payment-provider={opt.provider}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#6F4E37]/14 via-[#E6E0F0]/60 to-white/90 dark:from-[#6F4E37]/38 dark:via-white/10 dark:to-white/6 border-[#6F4E37] dark:border-[#E6E0F0]/50 shadow-md'
                    : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    <span className="text-[#6F4E37] dark:text-[#E6E0F0]">{opt.icon}</span>
                    {opt.provider}
                  </span>
                  {opt.allowed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-[#9E3A33] dark:text-[#F4A6A0] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--role-text-muted)]">{opt.subtitle}</p>
                <p
                  className={`text-[11px] font-semibold ${
                    opt.allowed
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-[#9E3A33] dark:text-[#F4A6A0]'
                  }`}
                >
                  {opt.statusText}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
