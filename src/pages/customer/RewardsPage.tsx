import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarClock,
  Check,
  Copy,
  Crown,
  Gift,
  History,
  Info,
  PlusCircle,
  QrCode,
  Sparkles,
  Ticket,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  GlassStatCard,
  LiquidGlassSelectionChip,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import { LuxuryPicture } from '../../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../../config/environment';
import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA } from '../../config/media';
import {
  useRestoraEcosystem,
  type RewardCatalogItem,
} from '../../hooks/useRestoraEcosystem';
import {
  MEMBERSHIP_BENEFITS_DISCLAIMER,
  MEMBERSHIP_TIER_DEFINITIONS,
  type MembershipTier,
} from '../../services/ecosystem/ecosystemRules';

const TIER_SURFACE_MAP: Record<MembershipTier, { surfaceClass: string; accentText: string }> = {
  Explorer: {
    surfaceClass:
      'bg-gradient-to-br from-[#F4EFEA]/95 via-white/90 to-[#E6E0F0]/55 dark:from-[#28221F] dark:via-[#221D1A] dark:to-[#27212E] border-[#6F4E37]/15 dark:border-white/12',
    accentText: 'text-[#4A3323] dark:text-[#E5E4E2]',
  },
  Silver: {
    surfaceClass:
      'bg-gradient-to-br from-[#E5E4E2]/90 via-white/85 to-[#E6E0F0]/65 dark:from-[#2C2522] dark:via-[#231D1A] dark:to-[#2B2433] border-[#6F4E37]/15 dark:border-white/12',
    accentText: 'text-[#4A3323] dark:text-[#E5E4E2]',
  },
  Gold: {
    surfaceClass:
      'bg-gradient-to-br from-[#6F4E37]/18 via-[#E6E0F0]/75 to-white/90 dark:from-[#4A3323]/65 dark:via-[#2E241E] dark:to-[#28202F] border-[#6F4E37]/30 dark:border-[#E6E0F0]/22',
    accentText: 'text-[#6F4E37] dark:text-[#F4E7DA]',
  },
  Platinum: {
    surfaceClass:
      'bg-gradient-to-br from-[#E6E0F0]/90 via-[#E5E4E2]/75 to-white/90 dark:from-[#32293D] dark:via-[#261E2E] dark:to-[#231C19] border-[#6F4E37]/25 dark:border-[#E6E0F0]/25',
    accentText: 'text-[#4A3323] dark:text-[#E6E0F0]',
  },
  'RESTORA Black': {
    surfaceClass:
      'bg-gradient-to-br from-[#141110] via-[#28211C] to-[#100D0C] text-white border-[#E5C98E]/35 shadow-[0_20px_48px_rgba(20,16,13,0.42)]',
    accentText: 'text-[#F6DFB0]',
  },
};

export const RewardsPage: React.FC = () => {
  const { toast } = useToast();
  const {
    availablePoints,
    lifetimeEarnedPoints,
    redeemedPoints,
    tierProgress,
    rewardExpiryBreakdown,
    unlockedVoucherIds,
    rewardCatalog,
    rewardHistory,
    redeemReward,
    simulateBookingPointsEarn,
  } = useRestoraEcosystem();

  const [categoryFilter, setCategoryFilter] = useState<
    'all' | RewardCatalogItem['category']
  >('all');
  const [selectedVoucher, setSelectedVoucher] = useState<RewardCatalogItem | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const filteredRewards = useMemo(
    () =>
      rewardCatalog.filter(
        (item) => categoryFilter === 'all' || item.category === categoryFilter
      ),
    [categoryFilter, rewardCatalog]
  );

  const handleSimulateBookingEarn = () => {
    const res = simulateBookingPointsEarn('Surya Mahal Lake Courtyard', 350);
    toast({
      title: `+${res.earnedPoints.toLocaleString('en-IN')} Demo Points Earned`,
      description: `Simulated completed booking at ${res.venueName}.`,
      variant: 'success',
    });
  };

  const handleRedeem = (item: RewardCatalogItem) => {
    const result = redeemReward(item.id);
    if (!result.ok) {
      toast({
        title: 'More points needed',
        description: result.message,
        variant: 'info',
      });
      return;
    }
    toast({
      title: `${item.title} Unlocked`,
      description: `Voucher ${result.voucherCode} saved to your local rewards wallet.`,
      variant: 'success',
    });
    setSelectedVoucher(item);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback gracefully in restricted iframes
    }
    setCopiedCode(code);
    toast({ title: 'Voucher code copied', description: code, variant: 'success' });
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16 space-y-8">
      {/* Header & Active Membership Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <GlassCard
          variant="strong"
          className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden"
        >
          <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#E6E0F0]/55 dark:bg-[#6F4E37]/25 blur-3xl pointer-events-none" />
          <div className="relative space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
              <Crown className="h-3.5 w-3.5" />
              RESTORA Membership · {tierProgress.currentTier}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
              Dining Privileges, Elevated.
            </h1>
            <p className="text-sm text-[var(--role-text-muted)] max-w-xl leading-relaxed">
              {isDemoModeEnabled()
                ? 'Earn simulated points on every completed demo reservation, verified dining review, and gift card order. Redeem eligible points for culinary credits and tasting invitations.'
                : 'Earn RESTORA loyalty points from completed dining reservations, verified guest reviews, and gift card purchases recorded in your account ledger.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isDemoModeEnabled() && (
                <CrystalPrimaryButton
                  size="sm"
                  leftIcon={<PlusCircle className="h-4 w-4" />}
                  onClick={handleSimulateBookingEarn}
                  data-testid="rewards-page-simulate-earn"
                >
                  Simulate Demo Booking Points
                </CrystalPrimaryButton>
              )}
              <Link to="/profile/dining-pass">
                <CrystalSecondaryButton size="sm" leftIcon={<QrCode className="h-4 w-4" />}>
                  Open Digital Dining Pass
                </CrystalSecondaryButton>
              </Link>
              <Link to="/profile/gift-cards">
                <CrystalSecondaryButton size="sm" leftIcon={<Gift className="h-4 w-4" />}>
                  Gift Cards Studio
                </CrystalSecondaryButton>
              </Link>
            </div>
          </div>

          {/* Tier Progress Bar */}
          <div className="relative space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#4A3323] dark:text-[#E6E0F0]">
                {tierProgress.nextTier
                  ? `Progress to ${tierProgress.nextTier} Tier`
                  : 'Pinnacle RESTORA Black Tier Achieved'}
              </span>
              <span className="tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
                {tierProgress.nextTier
                  ? `${tierProgress.pointsToNext.toLocaleString('en-IN')} pts to ${tierProgress.nextTier}`
                  : '100% Unlocked'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden border border-[#6F4E37]/12 dark:border-white/10">
              <div
                className="h-full rounded-full crystal-mocha-surface transition-all duration-500"
                style={{ width: `${Math.max(8, tierProgress.progressPercent)}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--role-text-muted)] flex items-start gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>{MEMBERSHIP_BENEFITS_DISCLAIMER}</span>
            </p>
          </div>
        </GlassCard>

        {/* Points Summary + Expiry Schedule */}
        <div className="lg:col-span-5 grid grid-cols-1 gap-4">
          <GlassStatCard
            label="Available Points"
            value={availablePoints.toLocaleString('en-IN')}
            sublabel="Ready to redeem today"
            icon={<Sparkles className="h-5 w-5" />}
            accent="mocha"
            data-testid="rewards-available-points"
          />
          <div className="grid grid-cols-2 gap-4">
            <GlassStatCard
              label="Lifetime Earned"
              value={lifetimeEarnedPoints.toLocaleString('en-IN')}
              sublabel="Determines 5-tier status"
              icon={<TrendingUp className="h-4 w-4" />}
              accent="lavender"
            />
            <GlassStatCard
              label="Redeemed"
              value={redeemedPoints.toLocaleString('en-IN')}
              sublabel={`${unlockedVoucherIds.length} vouchers unlocked`}
              icon={<Ticket className="h-4 w-4" />}
              accent="silver"
            />
          </div>
          <GlassCard variant="lavender" className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                Points Expiry Schedule (Mock)
              </span>
              <Link
                to="/offers"
                className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
              >
                Browse Offers →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {rewardExpiryBreakdown.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl px-3 py-2 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 text-[11px]"
                >
                  <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {t.points.toLocaleString('en-IN')} pts
                  </p>
                  <p className="text-[10px] text-[var(--role-text-muted)]">Exp {t.expiresOn}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Editorial Member Sanctuary & Culinary Privileges Promotional Showcase */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Redeemable Luxury Experiences (Illustrative)
          </p>
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Sanctuary Upgrades &amp; Culinary Invitations
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              tag: 'Gold & Platinum',
              title: 'Horizon Suite Dining Credit',
              subtitle: 'In-suite evening tasting menu with panoramic terrace service',
              asset: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite,
              href: '/hotels/hotel-surya-grand-palace',
            },
            {
              tag: 'RESTORA Black',
              title: 'Solstice Poolside Sunset Cabana',
              subtitle: 'Reserved cliffside cabana & coastal pairing flight',
              asset: LUXURY_HOTEL_MEDIA.infinity_pool_terrace,
              href: '/hotels/hotel-aurelia-palace',
            },
            {
              tag: 'All Tiers',
              title: 'Patisserie & Botanical Elixir Flight',
              subtitle: 'Complimentary chef’s dessert & zero-proof craft pairing',
              asset: CULINARY_MEDIA.artisan_dessert_cocktail,
              href: '/offers',
            },
          ].map((promo) => (
            <Link
              key={promo.title}
              to={promo.href}
              className="group relative overflow-hidden rounded-2xl border border-[#6F4E37]/15 shadow-md block"
            >
              <LuxuryPicture
                src={promo.asset.src}
                alt={promo.asset.alt}
                aspectRatio="16/9"
                sizes="(min-width: 768px) 33vw, 100vw"
                fallbackGradient={promo.asset.fallbackGradient}
                scrim="cinematic"
                imgClassName="transition-transform duration-700 group-hover:scale-105"
              >
                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-[#1C140F]/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#EAD6BE] backdrop-blur-md">
                    {promo.tag}
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <h3 className="font-serif text-lg font-semibold leading-snug">{promo.title}</h3>
                  <p className="text-xs text-white/80 mt-0.5">{promo.subtitle}</p>
                </div>
              </LuxuryPicture>
            </Link>
          ))}
        </div>
      </section>

      {/* Five Liquid Glass Membership Tiers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Membership Architecture · Illustrative Preview
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Five RESTORA Membership Tiers
            </h2>
          </div>
          <Link
            to="/profile/rewards"
            className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Manage in Unified Customer Profile →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {MEMBERSHIP_TIER_DEFINITIONS.map((def) => {
            const isCurrent = tierProgress.currentTier === def.tier;
            const isBlack = def.tier === 'RESTORA Black';
            const surface = TIER_SURFACE_MAP[def.tier];
            return (
              <div
                key={def.tier}
                className={`rounded-3xl p-5 border backdrop-blur-xl transition-all flex flex-col justify-between gap-4 ${
                  surface.surfaceClass
                } ${isCurrent ? 'ring-2 ring-[#6F4E37] dark:ring-[#E6E0F0] shadow-xl' : ''}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-base font-extrabold ${surface.accentText}`}>
                      {def.tier}
                    </span>
                    {isCurrent && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          isBlack
                            ? 'bg-white/20 text-white'
                            : 'bg-[#6F4E37] text-white'
                        }`}
                      >
                        Current
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs font-bold tabular-nums ${
                      isBlack ? 'text-[#E6E0F0]' : 'text-[var(--role-text-muted)]'
                    }`}
                  >
                    {def.pointsRangeLabel} · {def.multiplier}
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs">
                  {def.benefits.map((perk) => (
                    <li
                      key={perk}
                      className={`flex items-start gap-2 ${
                        isBlack ? 'text-white/90' : 'text-[#2C1E15] dark:text-[#F4F1F8]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Redeemable Vouchers & Dining Offers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Privileges Catalog
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Redeem Points for Dining Offers
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Rewards' },
                { id: 'voucher', label: 'Vouchers' },
                { id: 'dining_offer', label: 'Dining Offers' },
                { id: 'birthday', label: 'Birthday Rewards' },
                { id: 'experience', label: 'Experiences' },
              ] as const
            ).map((chip) => (
              <LiquidGlassSelectionChip
                key={chip.id}
                label={chip.label}
                selected={categoryFilter === chip.id}
                onClick={() => setCategoryFilter(chip.id)}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRewards.map((item) => {
            const affordable = availablePoints >= item.pointsCost;
            const unlocked = unlockedVoucherIds.includes(item.id);
            return (
              <GlassCard
                key={item.id}
                variant="strong"
                className="p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center shrink-0">
                        {item.category === 'birthday' ? (
                          <Gift className="h-5 w-5" />
                        ) : item.category === 'experience' ? (
                          <Utensils className="h-5 w-5" />
                        ) : (
                          <Award className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                          {item.minTier}+ Tier · Valid {item.validUntil}
                        </span>
                        <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    <span className="px-3 py-1 rounded-xl bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 text-[#4A3323] dark:text-[#F4F1F8] text-xs font-extrabold tabular-nums shrink-0">
                      {item.pointsCost.toLocaleString('en-IN')} pts
                    </span>
                  </div>

                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {item.subtitle}
                  </p>
                  <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    Scope: {item.restaurantScope}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#6F4E37]/10 dark:border-white/10">
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                      Unlocked in Wallet
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--role-text-muted)]">
                      {affordable
                        ? 'Eligible for instant redemption'
                        : `Need ${(item.pointsCost - availablePoints).toLocaleString('en-IN')} more pts`}
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <CrystalSecondaryButton
                      size="sm"
                      onClick={() => setSelectedVoucher(item)}
                    >
                      View Details
                    </CrystalSecondaryButton>
                    <CrystalPrimaryButton
                      size="sm"
                      data-testid={`redeem-reward-${item.id}`}
                      disabled={!affordable}
                      onClick={() => handleRedeem(item)}
                    >
                      Redeem Reward
                    </CrystalPrimaryButton>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Chronological Reward History Timeline */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Reward History Timeline
          </h2>
        </div>

        <GlassCard variant="strong" className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
          {rewardHistory.map((entry) => (
            <div
              key={entry.id}
              className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      entry.type === 'redeemed'
                        ? 'bg-[#E6E0F0]/80 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                        : 'bg-[#6F4E37]/15 dark:bg-[#6F4E37]/40 text-[#4A3323] dark:text-white'
                    }`}
                  >
                    {entry.type}
                  </span>
                  <span className="text-[11px] text-[var(--role-text-muted)]">{entry.date}</span>
                </div>
                <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {entry.title}
                </p>
                {entry.voucherCode && (
                  <p className="text-[11px] font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    Voucher: {entry.voucherCode}
                  </p>
                )}
              </div>

              <span
                className={`text-sm font-extrabold tabular-nums ${
                  entry.pointsDelta >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                }`}
              >
                {entry.pointsDelta >= 0 ? `+${entry.pointsDelta}` : entry.pointsDelta} pts
              </span>
            </div>
          ))}
        </GlassCard>
      </section>

      {/* Voucher Detail Modal */}
      <GlassModal
        open={Boolean(selectedVoucher)}
        onClose={() => setSelectedVoucher(null)}
        title={selectedVoucher?.title ?? 'Voucher Details'}
        subtitle={selectedVoucher?.restaurantScope}
      >
        {selectedVoucher && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
              {selectedVoucher.subtitle}
            </p>

            <div className="p-4 rounded-2xl bg-[#E6E0F0]/65 dark:bg-white/8 border border-[#6F4E37]/20 dark:border-white/15 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                  Privilege Voucher Code
                </p>
                <p className="font-mono text-base font-extrabold text-[#2C1E15] dark:text-white mt-0.5">
                  {selectedVoucher.code}
                </p>
              </div>
              <CrystalSecondaryButton
                size="sm"
                onClick={() => handleCopyCode(selectedVoucher.code)}
                leftIcon={
                  copiedCode === selectedVoucher.code ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
              >
                {copiedCode === selectedVoucher.code ? 'Copied' : 'Copy Code'}
              </CrystalSecondaryButton>
            </div>

            <div className="space-y-1.5 text-xs text-[var(--role-text-muted)]">
              <p>
                <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Cost:</strong>{' '}
                {selectedVoucher.pointsCost.toLocaleString('en-IN')} points
              </p>
              <p>
                <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Validity:</strong>{' '}
                {selectedVoucher.validUntil}
              </p>
              <p>
                <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Terms:</strong>{' '}
                {selectedVoucher.terms}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <CrystalSecondaryButton onClick={() => setSelectedVoucher(null)}>
                Close
              </CrystalSecondaryButton>
              {!unlockedVoucherIds.includes(selectedVoucher.id) && (
                <CrystalPrimaryButton
                  disabled={availablePoints < selectedVoucher.pointsCost}
                  onClick={() => handleRedeem(selectedVoucher)}
                >
                  Redeem Now
                </CrystalPrimaryButton>
              )}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
