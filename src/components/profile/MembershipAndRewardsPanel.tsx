import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Info,
  PlusCircle,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  LiquidGlassCard,
} from '../crystal';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { useToast } from '../ui';
import {
  getMembershipTierDefinition,
  MEMBERSHIP_BENEFITS_DISCLAIMER,
  MEMBERSHIP_TIER_DEFINITIONS,
  type MembershipTier,
} from '../../services/ecosystem/ecosystemRules';

const TIER_CARD_SURFACE: Record<MembershipTier, string> = {
  Explorer: 'from-[#4B443E] via-[#6F5C4E] to-[#3A322C] text-white',
  Silver: 'from-[#646972] via-[#8F96A2] to-[#4A4F57] text-white',
  Gold: 'from-[#4A3323] via-[#8C643B] to-[#3B281B] text-white',
  Platinum: 'from-[#363147] via-[#645B7D] to-[#262235] text-white',
  'RESTORA Black': 'from-[#110F0E] via-[#27201B] to-[#0C0A09] text-white',
};

const TIER_BADGE_ACCENT: Record<MembershipTier, string> = {
  Explorer: 'bg-white/15 text-[#F4F1F8] border-white/25',
  Silver: 'bg-white/20 text-white border-white/35',
  Gold: 'bg-[#F6DFB0]/20 text-[#FCE8BF] border-[#F6DFB0]/40',
  Platinum: 'bg-[#E6E0F0]/22 text-[#F3ECFF] border-[#E6E0F0]/45',
  'RESTORA Black': 'bg-[#E5E4E2]/15 text-[#F2DFB8] border-[#E5C98E]/40',
};

const DEMO_VENUES_FOR_EARN = [
  'Surya Mahal Lake Courtyard',
  'Amber Terrace & Haveli Grill',
  'Vagator Palms Coastal Deck',
  'Colaba Brass & Oyster Room',
];

export interface MembershipAndRewardsPanelProps {
  customerName: string;
  customerId: string;
  compact?: boolean;
}

export const MembershipAndRewardsPanel: React.FC<MembershipAndRewardsPanelProps> = ({
  customerName,
  customerId,
  compact = false,
}) => {
  const {
    availablePoints,
    lifetimeEarnedPoints,
    redeemedPoints,
    tierProgress,
    rewardExpiryBreakdown,
    rewardCatalog,
    unlockedVoucherIds,
    rewardHistory,
    redeemReward,
    simulateBookingPointsEarn,
  } = useRestoraEcosystem();
  const { toast } = useToast();

  const [inspectedTier, setInspectedTier] = useState<MembershipTier>(tierProgress.currentTier);
  const [earnVenueIndex, setEarnVenueIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeTierDef = getMembershipTierDefinition(tierProgress.currentTier);
  const inspectedTierDef = getMembershipTierDefinition(inspectedTier);

  const handleSimulateEarn = () => {
    const venue = DEMO_VENUES_FOR_EARN[earnVenueIndex % DEMO_VENUES_FOR_EARN.length];
    setEarnVenueIndex((prev) => prev + 1);
    const result = simulateBookingPointsEarn(venue, 350);
    toast({
      title: `+${result.earnedPoints.toLocaleString('en-IN')} Demo Points Earned`,
      description: `Simulated booking reward at ${result.venueName}.`,
      variant: 'success',
    });
  };

  const handleRedeem = (rewardId: string) => {
    const res = redeemReward(rewardId);
    toast({
      title: res.ok ? 'Reward Redeemed (Demo)' : 'Unable to Redeem',
      description: res.ok && res.voucherCode ? `${res.message} Code: ${res.voucherCode}` : res.message,
      variant: res.ok ? 'success' : 'error',
    });
  };

  const handleCopyCode = async (code: string) => {
    if (!navigator.clipboard) {
      toast({
        title: 'Clipboard unavailable',
        description: 'Select and copy the voucher code manually.',
        variant: 'error',
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast({ title: 'Voucher Code Copied', description: code, variant: 'info' });
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      toast({
        title: 'Unable to copy voucher code',
        description: 'Clipboard permission was blocked by your browser.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6" data-testid="membership-rewards-panel">
      {/* 1. Signature 5-Tier Membership Card + Points Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={`xl:col-span-7 relative overflow-hidden rounded-[28px] p-6 sm:p-7 bg-gradient-to-br ${
            TIER_CARD_SURFACE[tierProgress.currentTier]
          } border border-white/25 shadow-2xl flex flex-col justify-between gap-6`}
          data-testid="membership-hero-card"
        >
          <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[#E6E0F0]/18 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6E0F0]">
                <Crown className="h-3.5 w-3.5" />
                <span>RESTORA Membership · 5-Tier Demo</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {tierProgress.currentTier}
              </h2>
              <p className="text-xs text-white/80 max-w-md">{activeTierDef.tagline}</p>
            </div>
            <span
              className={`px-3 py-1 rounded-full border text-xs font-extrabold tracking-wide ${
                TIER_BADGE_ACCENT[tierProgress.currentTier]
              }`}
            >
              {activeTierDef.multiplier} (Illustrative)
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                Available Points
              </p>
              <p
                className="text-xl sm:text-2xl font-extrabold mt-0.5"
                data-testid="membership-available-points"
              >
                {availablePoints.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                Lifetime Earned
              </p>
              <p className="text-xl sm:text-2xl font-extrabold mt-0.5">
                {lifetimeEarnedPoints.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                Redeemed
              </p>
              <p className="text-xl sm:text-2xl font-extrabold mt-0.5">
                {redeemedPoints.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white/90">
                {tierProgress.nextTier
                  ? `${tierProgress.pointsToNext.toLocaleString('en-IN')} pts to unlock ${tierProgress.nextTier}`
                  : 'Pinnacle RESTORA Black Tier Achieved'}
              </span>
              <span className="font-mono text-[11px] text-[#E6E0F0]">
                {tierProgress.progressPercent}% · {customerName} ({customerId})
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${tierProgress.progressPercent}%` }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#E6E0F0] via-[#F7DFB4] to-white"
              />
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSimulateEarn}
                data-testid="simulate-booking-points-btn"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#2C1E15] hover:bg-[#F4F1F8] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
              >
                <PlusCircle className="h-4 w-4 text-[#6F4E37]" />
                <span>Simulate Demo Booking Points</span>
              </button>
              <Link
                to="/offers"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-bold text-white transition-colors"
              >
                <Tag className="h-3.5 w-3.5" />
                <span>Browse Offers</span>
              </Link>
              <Link
                to="/checkout"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-bold text-white transition-colors"
              >
                <span>Redeem at Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Reward Expiry Schedule Card (Mock Data) */}
        <LiquidGlassCard className="xl:col-span-5 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>Reward Points Expiry</span>
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                Mock Schedule
              </span>
            </div>
            <p className="text-xs text-[var(--role-text-muted)]">
              Simulated expiry breakdown for your{' '}
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">
                {availablePoints.toLocaleString('en-IN')} available points
              </strong>
              .
            </p>

            {rewardExpiryBreakdown.length === 0 ? (
              <div className="rounded-2xl p-4 bg-white/70 dark:bg-white/5 border border-[#6F4E37]/12 text-xs text-[var(--role-text-muted)]">
                No active points pending expiry. Earn simulated booking points to view schedule.
              </div>
            ) : (
              <div className="space-y-2.5" data-testid="reward-expiry-list">
                {rewardExpiryBreakdown.map((tranche) => (
                  <div
                    key={tranche.id}
                    className="rounded-2xl p-3.5 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                        {tranche.label}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                        Expires {tranche.expiresOn}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-xl text-xs font-extrabold ${
                        tranche.urgency === 'soon'
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-[#E6E0F0]/75 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
                      }`}
                    >
                      {tranche.points.toLocaleString('en-IN')} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mandatory Illustrative Benefits Notice */}
          <div
            className="rounded-2xl p-3.5 bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/12 flex items-start gap-2.5 text-[11px] leading-relaxed text-[#4A3323] dark:text-[#E6E0F0]"
            data-testid="membership-illustrative-disclaimer"
          >
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>{MEMBERSHIP_BENEFITS_DISCLAIMER}</span>
          </div>
        </LiquidGlassCard>
      </div>

      {/* 2. Interactive 5-Tier Comparison & Eligible Demo Benefits */}
      <LiquidGlassCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>RESTORA 5-Tier Membership Ladder</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Explore illustrative benefits across Explorer, Silver, Gold, Platinum, and RESTORA Black.
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
            Active Tier: {tierProgress.currentTier}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {MEMBERSHIP_TIER_DEFINITIONS.map((def) => {
            const isCurrent = def.tier === tierProgress.currentTier;
            const isSelected = def.tier === inspectedTier;
            const isBlack = def.tier === 'RESTORA Black';
            return (
              <button
                key={def.tier}
                type="button"
                onClick={() => setInspectedTier(def.tier)}
                data-tier-tab={def.tier}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? isBlack
                      ? 'bg-gradient-to-br from-[#141110] via-[#2B231E] to-[#110E0D] text-white border-[#E5C98E]/50 shadow-lg'
                      : 'crystal-mocha-surface text-white border-[#E6E0F0]/45 shadow-md'
                    : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/14 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-extrabold leading-tight">{def.tier}</span>
                  {isCurrent && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase ${
                        isSelected
                          ? 'bg-white/22 text-white border border-white/30'
                          : 'bg-emerald-500/18 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      You
                    </span>
                  )}
                </div>
                <p
                  className={`text-[10px] font-mono ${
                    isSelected ? 'text-[#E6E0F0]/90' : 'text-[var(--role-text-muted)]'
                  }`}
                >
                  {def.pointsRangeLabel}
                </p>
                <p
                  className={`text-[10px] font-bold ${
                    isSelected ? 'text-[#FCE8BF]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                  }`}
                >
                  {def.multiplier}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Tier Illustrative Benefits */}
        <div className="rounded-2xl p-5 bg-white/70 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/12 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {inspectedTierDef.tier} — Eligible Demo Benefits
              </p>
              <p className="text-xs text-[var(--role-text-muted)]">{inspectedTierDef.tagline}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#E6E0F0]/75 dark:bg-white/10 text-[10px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
              Illustrative Preview
            </span>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {inspectedTierDef.benefits.map((benefit) => (
              <li
                key={benefit}
                className="rounded-xl p-3 bg-white/85 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10 text-xs text-[#2C1E15] dark:text-[#F4F1F8] flex items-start gap-2"
              >
                <CheckCircle2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </LiquidGlassCard>

      {/* 3. Rewards Redemption Simulation */}
      <LiquidGlassCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Gift className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Rewards Redemption Simulation</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Redeem available demo points for dining credits, celebratory perks, and tasting invitations.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#6F4E37]/10 dark:bg-white/10 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
            Balance: {availablePoints.toLocaleString('en-IN')} pts
          </span>
        </div>

        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'} gap-4`}>
          {rewardCatalog.map((item) => {
            const unlocked = unlockedVoucherIds.includes(item.id);
            const affordable = availablePoints >= item.pointsCost;
            return (
              <div
                key={item.id}
                className="rounded-2xl p-4 bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                      {item.minTier} · Illustrative
                    </span>
                    <span className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {item.pointsCost.toLocaleString('en-IN')} pts
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {item.subtitle}
                  </p>
                  <p className="text-[10px] text-[var(--role-text-muted)]">
                    {item.restaurantScope} · Valid {item.validUntil}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => handleCopyCode(item.code)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0] cursor-pointer"
                    >
                      {copiedCode === item.code ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{item.code}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-[var(--role-text-muted)]">
                      {affordable
                        ? 'Eligible now'
                        : `Need ${(item.pointsCost - availablePoints).toLocaleString('en-IN')} pts`}
                    </span>
                  )}

                  {affordable ? (
                    <CrystalPrimaryButton
                      size="sm"
                      onClick={() => handleRedeem(item.id)}
                      data-redeem-reward={item.id}
                    >
                      {unlocked ? 'Redeem Again' : 'Redeem'}
                    </CrystalPrimaryButton>
                  ) : (
                    <CrystalSecondaryButton
                      size="sm"
                      disabled
                      onClick={() => handleRedeem(item.id)}
                      data-redeem-reward={item.id}
                    >
                      Need More Points
                    </CrystalSecondaryButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </LiquidGlassCard>

      {/* 4. Membership & Rewards Activity */}
      <LiquidGlassCard className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
            <Award className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Membership & Reward Activity</span>
          </h3>
          <span className="text-xs text-[var(--role-text-muted)]">
            {rewardHistory.length} entries
          </span>
        </div>

        <div className="space-y-2.5" data-testid="membership-activity-list">
          {rewardHistory.slice(0, 8).map((entry) => {
            const positive = entry.pointsDelta >= 0;
            return (
              <div
                key={entry.id}
                className="rounded-2xl px-4 py-3 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {entry.title}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {entry.date}
                    {entry.venue ? ` · ${entry.venue}` : ''}
                    {entry.voucherCode ? ` · Code: ${entry.voucherCode}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-xl ${
                    positive
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#6F4E37]/12 text-[#6F4E37] dark:bg-white/10 dark:text-[#E6E0F0]'
                  }`}
                >
                  {positive ? '+' : ''}
                  {entry.pointsDelta.toLocaleString('en-IN')} pts
                </span>
              </div>
            );
          })}
        </div>
      </LiquidGlassCard>
    </div>
  );
};
