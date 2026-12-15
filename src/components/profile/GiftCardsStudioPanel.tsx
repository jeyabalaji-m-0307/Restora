import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Gift,
  History,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassInput,
  LiquidGlassButton,
  LiquidGlassCard,
} from '../crystal';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import {
  GIFT_CARD_DESIGNS,
  GIFT_CARD_PRESET_VALUES,
  type GiftCardDesignId,
} from '../../services/payments/paymentRules';

const DEMO_REDEMPTION_VENUES = [
  'Surya Mahal Lake Courtyard',
  'Amber Terrace & Haveli Grill',
  'Vagator Palms Coastal Deck',
  'Dakshin Mandapam',
];

export const GiftCardsStudioPanel: React.FC = () => {
  const {
    customer,
    giftCards,
    giftCardHistory,
    totalGiftCardBalanceInr,
    addDemoGiftCard,
    purchaseDemoGiftCard,
    redeemDemoGiftCard,
  } = useCustomerPayments();
  const { toast } = useToast();

  // Studio Builder state
  const [selectedDesignId, setSelectedDesignId] = useState<GiftCardDesignId>('heritage-mocha');
  const [selectedAmount, setSelectedAmount] = useState<number>(2500);
  const [recipientName, setRecipientName] = useState<string>(customer.name);
  const [personalMessage, setPersonalMessage] = useState<string>(
    'Wishing you an unforgettable luxury dining evening with RESTORA.'
  );
  const [lastPurchaseRef, setLastPurchaseRef] = useState<string | null>(null);

  // Link existing demo code state
  const [linkCodeInput, setLinkCodeInput] = useState('');

  // Redemption simulation state per card
  const [redeemVenue, setRedeemVenue] = useState(DEMO_REDEMPTION_VENUES[0]);
  const [customRedeemAmounts, setCustomRedeemAmounts] = useState<Record<string, string>>({});

  const activeDesign = useMemo(
    () => GIFT_CARD_DESIGNS.find((d) => d.id === selectedDesignId) ?? GIFT_CARD_DESIGNS[0],
    [selectedDesignId]
  );

  const handleSimulatePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const res = purchaseDemoGiftCard({
      designId: selectedDesignId,
      amountInr: selectedAmount,
      recipientName: recipientName.trim() || customer.name,
      personalMessage,
    });
    if (res.ok) {
      setLastPurchaseRef(res.demoReference);
      toast({
        title: 'Gift Card Purchased (Demo)',
        description: `${res.card.code} (${formatINR(res.card.initialAmountInr)}) added to your wallet · Ref ${res.demoReference}`,
        variant: 'success',
      });
    }
  };

  const handleLinkCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addDemoGiftCard(linkCodeInput);
    toast({
      title: res.ok ? 'Demo Gift Card Linked' : 'Unable to Link Card',
      description: res.message,
      variant: res.ok ? 'success' : 'error',
    });
    if (res.ok) setLinkCodeInput('');
  };

  const handleSimulateRedeem = (cardId: string, amountInr: number) => {
    const res = redeemDemoGiftCard({
      cardId,
      amountInr,
      venueName: redeemVenue,
    });
    toast({
      title: res.ok ? 'Gift Card Redeemed (Demo)' : 'Redemption Blocked',
      description: res.message,
      variant: res.ok ? 'success' : 'error',
    });
    if (res.ok) {
      setCustomRedeemAmounts((prev) => ({ ...prev, [cardId]: '' }));
    }
  };

  return (
    <div className="space-y-6" data-testid="gift-cards-studio-panel">
      {/* 1. Wallet Balance Summary Banner */}
      <LiquidGlassCard className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6F4E37] dark:text-[#E6E0F0] flex items-center gap-1.5">
            <Gift className="h-3.5 w-3.5" />
            <span>RESTORA Gift Cards Studio (Demo)</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Active Balance:{' '}
            <span data-testid="gift-cards-total-balance">{formatINR(totalGiftCardBalanceInr)}</span>
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            {giftCards.length} gift card{giftCards.length === 1 ? '' : 's'} in wallet · Browse
            designs, preview, simulate purchase, or simulate redemption below.
          </p>
        </div>
        <Link to="/checkout">
          <LiquidGlassButton size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Apply at Checkout
          </LiquidGlassButton>
        </Link>
      </LiquidGlassCard>

      {/* 2. Browse Designs, Personalize, Live Preview & Simulate Purchase */}
      <LiquidGlassCard className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Design & Purchase a Demo Gift Card</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Choose a curated artwork, select a preset INR value, preview live, and simulate purchase.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Simulated Purchase · No Real Charge</span>
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Form Controls */}
          <form onSubmit={handleSimulatePurchase} className="xl:col-span-7 space-y-5">
            {/* Design Selector */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
                1. Browse Gift Card Designs
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {GIFT_CARD_DESIGNS.map((design) => {
                  const active = design.id === selectedDesignId;
                  return (
                    <button
                      key={design.id}
                      type="button"
                      onClick={() => setSelectedDesignId(design.id)}
                      data-gift-design={design.id}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-[#6F4E37]/10 dark:bg-white/12 border-[#6F4E37] dark:border-[#E6E0F0]/60 shadow-sm'
                          : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/35'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {design.name}
                        </p>
                        <p className="text-[10px] text-[var(--role-text-muted)]">
                          {design.occasionTag}
                        </p>
                      </div>
                      <span
                        className={`h-6 w-6 rounded-lg shrink-0 bg-gradient-to-br ${design.gradientClass} border border-white/30 flex items-center justify-center`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset Value Selector */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
                2. Select Preset Value
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {GIFT_CARD_PRESET_VALUES.map((val) => {
                  const active = selectedAmount === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSelectedAmount(val)}
                      data-gift-amount={val}
                      className={`py-2.5 px-3 rounded-xl border text-sm font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white border-[#E6E0F0]/50 shadow-md'
                          : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
                      }`}
                    >
                      {formatINR(val)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Personalization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <GlassInput
                label="3. Recipient Name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Rohan Mehta"
                data-testid="gift-recipient-input"
              />
              <GlassInput
                label="Personal Gift Note"
                value={personalMessage}
                onChange={(e) => setPersonalMessage(e.target.value)}
                placeholder="Add a warm celebratory note..."
                data-testid="gift-message-input"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <CrystalPrimaryButton
                type="submit"
                leftIcon={<Gift className="h-4 w-4" />}
                data-testid="simulate-gift-purchase-btn"
              >
                Simulate Purchase · {formatINR(selectedAmount)}
              </CrystalPrimaryButton>
              {lastPurchaseRef && (
                <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  Last Ref: {lastPurchaseRef}
                </span>
              )}
            </div>
          </form>

          {/* Right Live Card Preview */}
          <div className="xl:col-span-5 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
              Live Card Preview
            </p>
            <motion.div
              key={`${activeDesign.id}-${selectedAmount}`}
              initial={{ opacity: 0.85, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              data-testid="gift-card-live-preview"
              className={`relative overflow-hidden rounded-[26px] p-6 bg-gradient-to-br ${activeDesign.gradientClass} text-white border border-white/25 shadow-2xl min-h-[240px] flex flex-col justify-between gap-5`}
            >
              <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-white/12 blur-3xl" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">
                    RESTORA Digital Gift Card · Demo
                  </p>
                  <h4 className="text-lg font-extrabold mt-0.5">{activeDesign.name}</h4>
                </div>
                <span className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 text-base font-extrabold">
                  {formatINR(selectedAmount)}
                </span>
              </div>

              <div className="relative z-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 space-y-1">
                <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                  Prepared For
                </p>
                <p className="text-sm font-extrabold">
                  {recipientName.trim() || 'Valued Guest'}
                </p>
                <p className="text-xs text-white/85 italic line-clamp-2">
                  “{personalMessage.trim() || 'Wishing you an unforgettable dining evening.'}”
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between text-[11px] text-white/80 font-mono">
                <span>RESTORA-GC-PREVIEW</span>
                <span>Valid 12 Months · Demo</span>
              </div>
            </motion.div>
          </div>
        </div>
      </LiquidGlassCard>

      {/* 3. Owned Gift Cards Wallet + Direct Redemption Simulation + Link Code */}
      <LiquidGlassCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Your Gift Cards & Redemption Simulation</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Simulate partial or full gift card redemption directly or link another demo code.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="gift-redeem-venue" className="text-xs font-bold text-[var(--role-text-muted)]">
              Venue:
            </label>
            <select
              id="gift-redeem-venue"
              value={redeemVenue}
              onChange={(e) => setRedeemVenue(e.target.value)}
              className="rounded-xl px-3 py-1.5 text-xs font-bold bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 dark:border-white/15 text-[#2C1E15] dark:text-[#F4F1F8]"
            >
              {DEMO_REDEMPTION_VENUES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="gift-cards-wallet-list">
          {giftCards.map((gc) => {
            const design =
              GIFT_CARD_DESIGNS.find((d) => d.id === gc.designId) ?? GIFT_CARD_DESIGNS[0];
            const customVal = customRedeemAmounts[gc.id] ?? '';
            const exhausted = gc.balanceInr <= 0;
            return (
              <div
                key={gc.id}
                className="rounded-2xl overflow-hidden border border-[#6F4E37]/16 dark:border-white/12 bg-white/80 dark:bg-white/6 flex flex-col justify-between"
              >
                <div className={`p-5 bg-gradient-to-br ${design.gradientClass} text-white space-y-2.5`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-white/75 font-bold">
                        {gc.issuedBy}
                      </p>
                      <h4 className="text-sm font-extrabold truncate">{gc.label}</h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/25 text-sm font-extrabold">
                      {formatINR(gc.balanceInr)}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[#E6E0F0]">{gc.code}</p>
                  {gc.recipientName && (
                    <p className="text-[11px] text-white/80">
                      For {gc.recipientName} · Initial {formatINR(gc.initialAmountInr)} · Expires{' '}
                      {gc.expiresAt}
                    </p>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  {gc.personalMessage && (
                    <p className="text-xs italic text-[var(--role-text-muted)] line-clamp-2">
                      “{gc.personalMessage}”
                    </p>
                  )}

                  {exhausted ? (
                    <p className="text-xs font-bold text-[var(--role-text-muted)]">
                      Card fully redeemed (₹0 remaining).
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSimulateRedeem(gc.id, Math.min(500, gc.balanceInr))}
                        data-redeem-gift-card={gc.id}
                        className="px-3 py-1.5 rounded-xl bg-[#6F4E37] hover:bg-[#593D2A] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        Simulate Redeem {formatINR(Math.min(500, gc.balanceInr))}
                      </button>
                      <input
                        type="number"
                        min={100}
                        max={gc.balanceInr}
                        step={100}
                        value={customVal}
                        onChange={(e) =>
                          setCustomRedeemAmounts((prev) => ({ ...prev, [gc.id]: e.target.value }))
                        }
                        placeholder="Custom ₹"
                        aria-label={`Custom redemption amount for ${gc.code}`}
                        className="w-24 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white/90 dark:bg-white/10 border border-[#6F4E37]/20 dark:border-white/15 text-[#2C1E15] dark:text-[#F4F1F8]"
                      />
                      <button
                        type="button"
                        disabled={!customVal || Number(customVal) <= 0}
                        onClick={() => handleSimulateRedeem(gc.id, Number(customVal))}
                        className="px-3 py-1.5 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0] text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Redeem Custom
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Link Demo Gift Card Code */}
        <form
          onSubmit={handleLinkCode}
          className="pt-4 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="flex-1">
            <GlassInput
              label="Have a Demo Gift Card Code?"
              value={linkCodeInput}
              onChange={(e) => setLinkCodeInput(e.target.value)}
              placeholder="Try RESTORA-VIP-1000"
            />
          </div>
          <CrystalSecondaryButton
            type="submit"
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Link Demo Code
          </CrystalSecondaryButton>
        </form>
      </LiquidGlassCard>

      {/* 4. Gift Card History */}
      <LiquidGlassCard className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
            <History className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Gift Card History</span>
          </h3>
          <span className="text-xs text-[var(--role-text-muted)]">
            {giftCardHistory.length} record{giftCardHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="space-y-2.5" data-testid="gift-card-history-list">
          {giftCardHistory.map((item) => {
            const isCredit = item.amountInr >= 0;
            return (
              <div
                key={item.id}
                className="rounded-2xl px-4 py-3 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {item.note}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-[#E6E0F0]/75 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                      {item.cardCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {item.createdAt.replace('T', ' ')} · Ref {item.demoReference} · Balance After:{' '}
                    <strong>{formatINR(item.balanceAfterInr)}</strong>
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-extrabold ${
                    isCredit
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#6F4E37]/12 text-[#6F4E37] dark:bg-white/10 dark:text-[#E6E0F0]'
                  }`}
                >
                  {isCredit ? '+' : '−'}
                  {formatINR(Math.abs(item.amountInr))}
                </span>
              </div>
            );
          })}
        </div>
      </LiquidGlassCard>
    </div>
  );
};
