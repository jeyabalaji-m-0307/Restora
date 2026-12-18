import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  Activity,
  ArrowUpRight,
  ChefHat,
  CreditCard,
  LifeBuoy,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSwitch,
} from '../crystal';
import { CustomerTasteProfileCard } from '../discovery/CustomerTasteProfileCard';
import { useToast } from '../ui';
import { isDemoModeEnabled } from '../../config/environment';
import { formatINR } from '../../data/indianDemoData';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { computeTasteMatchScore } from '../../services/restora3/restora3Rules';

export const TasteProfilePanel: React.FC = () => {
  const { tasteProfile } = useRestora3Ecosystem();
  const { restaurants } = useLiveCatalog();

  const topMatches = useMemo(() => {
    return restaurants
      .map((r) => ({ restaurant: r, match: computeTasteMatchScore(r, tasteProfile) }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [restaurants, tasteProfile]);

  return (
    <div className="space-y-5" data-testid="profile-taste-panel">
      <CustomerTasteProfileCard defaultExpanded />

      {/* Live Match Preview */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Live Matched Dining Rooms
          </h3>
          <Link to="/explore">
            <CrystalSecondaryButton size="sm">Open Personalized Discovery</CrystalSecondaryButton>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {topMatches.map(({ restaurant, match }) => (
            <Link
              key={restaurant.id}
              to={`/restaurant/${restaurant.id}`}
              className="p-3.5 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/40 transition space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold truncate">{restaurant.name}</p>
                <span className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                  {match.score}% match
                </span>
              </div>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {restaurant.city} · {restaurant.cuisine}
              </p>
              <p className="text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                {match.reasons.join(' · ')}
              </p>
            </Link>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

export const CustomerOrderHistoryPanel: React.FC = () => {
  const { orders } = useOrderTracking();

  return (
    <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4" data-testid="profile-orders-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <ChefHat className="h-3.5 w-3.5" />
            Live KOT &amp; Kitchen Sync
          </p>
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
            Food Order History ({orders.length})
          </h2>
        </div>
        <Link to="/menu/demo-table-01">
          <CrystalPrimaryButton size="sm" leftIcon={<Utensils className="h-3.5 w-3.5" />}>
            Order via QR Menu
          </CrystalPrimaryButton>
        </Link>
      </div>

      {orders.length === 0 ? (
        <p className="text-xs text-[var(--role-text-muted)] py-6 text-center">
          No food orders placed yet in this session.
        </p>
      ) : (
        <div className="space-y-3">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {ord.orderNumber}
                  </span>
                  {ord.kotNumber && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6E0F0]/85 dark:bg-white/12">
                      {ord.kotNumber}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase crystal-mocha-surface text-white">
                    {ord.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {ord.restaurantName} · Table {ord.tableNumber}
                </p>
                <p className="text-xs text-[var(--role-text-muted)] truncate">
                  {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <span className="text-sm font-extrabold tabular-nums">
                  {formatINR(ord.totalInr)}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/checkout/${ord.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl crystal-mocha-surface text-white text-[11px] font-bold"
                  >
                    <CreditCard className="h-3 w-3" />
                    {isDemoModeEnabled() ? 'Pay (Demo)' : 'Pay Now'}
                  </Link>
                  <Link
                    to={`/my-bookings?booking=${ord.reservationId}&track=1`}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                  >
                    Track
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
};

export const AccessibilityPreferencesPanel: React.FC = () => {
  const { toast } = useToast();
  const { accessibility, updateAccessibility } = useRestora3Ecosystem();

  const toggle = (key: keyof typeof accessibility, label: string) => {
    const next = !accessibility[key];
    updateAccessibility({ [key]: next });
    toast({
      title: `${label} ${next ? 'Enabled' : 'Disabled'}`,
      description: 'Applied immediately across RESTORA.',
      variant: 'info',
    });
  };

  return (
    <GlassCard
      variant="strong"
      className="p-5 sm:p-6 space-y-5"
      data-testid="profile-accessibility-panel"
    >
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
          <Accessibility className="h-3.5 w-3.5" />
          Inclusive Dining &amp; Interface Controls
        </p>
        <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
          Accessibility Preferences
        </h2>
        <p className="text-xs text-[var(--role-text-muted)] mt-1">
          Every switch takes effect immediately on the live interface and persists across visits.
        </p>
      </div>

      <div className="divide-y divide-[#6F4E37]/12 dark:divide-white/10">
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold">High Contrast Surface &amp; Focus Rings</p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Deepens ink contrast, strengthens glass borders, and enhances keyboard focus rings.
            </p>
          </div>
          <LiquidGlassSwitch
            checked={accessibility.highContrast}
            onChange={() => toggle('highContrast', 'High Contrast Mode')}
          />
        </div>

        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold">Large Readable Typography (+12%)</p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Scales menus, booking cards, and dashboard labels cleanly for effortless reading.
            </p>
          </div>
          <LiquidGlassSwitch
            checked={accessibility.largeText}
            onChange={() => toggle('largeText', 'Large Text')}
          />
        </div>

        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold">Reduced Motion</p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Minimizes spring transitions, glass lens sweeps, and parallax hover animations.
            </p>
          </div>
          <LiquidGlassSwitch
            checked={accessibility.reducedMotion}
            onChange={() => toggle('reducedMotion', 'Reduced Motion')}
          />
        </div>

        <div className="py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold">Default to Step-Free Accessible Venues</p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Pre-selects the Step-Free Access filter when discovering restaurants.
            </p>
          </div>
          <LiquidGlassSwitch
            checked={accessibility.stepFreeOnly}
            onChange={() => toggle('stepFreeOnly', 'Step-Free Default Filter')}
          />
        </div>
      </div>
    </GlassCard>
  );
};

export const CustomerSupportAndActivityPanel: React.FC = () => {
  const { supportTickets, activityTimeline } = useRestora3Ecosystem();
  const customerEvents = activityTimeline.slice(0, 8);

  return (
    <div className="space-y-5" data-testid="profile-support-activity-panel">
      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <LifeBuoy className="h-3.5 w-3.5" />
              Concierge Desk
            </p>
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Recent Support Tickets ({supportTickets.length})
            </h2>
          </div>
          <Link to="/support">
            <CrystalPrimaryButton size="sm">Open Support Center</CrystalPrimaryButton>
          </Link>
        </div>

        <div className="space-y-2.5">
          {supportTickets.slice(0, 3).map((t) => (
            <Link
              key={t.id}
              to="/support"
              className="block p-3.5 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/40 transition"
            >
              <div className="flex items-center justify-between text-[10px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                <span className="font-mono">{t.ticketCode}</span>
                <span className="uppercase">{t.status.replace('_', ' ')}</span>
              </div>
              <p className="text-xs font-extrabold mt-0.5">{t.subject}</p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {t.category} · {t.messages.length} message{t.messages.length === 1 ? '' : 's'}
              </p>
            </Link>
          ))}
        </div>
      </GlassCard>

      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Unified Activity Timeline
          </h3>
        </div>
        <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
          {customerEvents.map((ev) => (
            <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">{ev.title}</p>
                <p className="text-[11px] text-[var(--role-text-muted)]">{ev.detail}</p>
              </div>
              <span className="text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                {ev.timestamp}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
