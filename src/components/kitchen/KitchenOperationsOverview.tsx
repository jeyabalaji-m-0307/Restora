import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  ReceiptText,
  Timer,
} from 'lucide-react';
import { CrystalSecondaryButton, GlassCard } from '../crystal';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import {
  computeKitchenMetrics,
  getElapsedMinutes,
  isOrderDelayed,
} from '../../services/kitchen/kdsService';
import { formatShortClock } from '../../services/notifications/notificationService';

export interface KitchenOperationsOverviewProps {
  compact?: boolean;
}

/**
 * Read-only Owner Kitchen Operations Overview panel.
 * Displays live KOT distribution, average prep time, delayed order count,
 * and recent kitchen activity history without interfering with live KDS control.
 */
export const KitchenOperationsOverview: React.FC<KitchenOperationsOverviewProps> = ({
  compact = false,
}) => {
  const { orders } = useOrderTracking();
  const nowMs = Date.now();

  const metrics = useMemo(() => computeKitchenMetrics(orders, nowMs), [nowMs, orders]);
  const kotHistory = useMemo(
    () =>
      orders
        .filter((o) => Boolean(o.kotNumber) && o.kotStatus !== 'not_generated')
        .slice(0, compact ? 4 : 6),
    [compact, orders]
  );

  return (
    <GlassCard
      variant="strong"
      data-testid="owner-kitchen-operations-overview"
      className="p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Kitchen Operations Overview
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6E0F0]/90 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                Read-Only Oversight
              </span>
            </div>
            <p className="text-xs text-[var(--role-text-muted)]">
              Live kitchen ticket throughput, preparation speed, and delayed alert tracking.
            </p>
          </div>
        </div>

        <Link to="/owner/orders">
          <CrystalSecondaryButton size="sm">Inspect All Orders</CrystalSecondaryButton>
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/60 dark:bg-white/6 border border-[#6F4E37]/12">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <ReceiptText className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
            Active KOTs
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.activeKotCount}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
            Pending / New
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.pendingCount}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <Flame className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
            Preparing
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.preparingCount}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <BellRing className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
            Ready
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.readyCount}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <Timer className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
            Avg Prep
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.averagePrepMinutes}m
          </p>
        </div>

        <div
          className={`p-3.5 rounded-2xl border ${
            metrics.delayedCount > 0
              ? 'bg-[#8F352E]/12 border-[#8F352E]/30'
              : 'bg-white/70 dark:bg-white/6 border-[#6F4E37]/12'
          }`}
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" />
            Delayed
          </p>
          <p className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 tabular-nums">
            {metrics.delayedCount}
          </p>
        </div>
      </div>

      {/* Kitchen Activity History */}
      <div className="space-y-2">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
          Recent Kitchen Activity History ({metrics.completedCount} completed today)
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {kotHistory.map((ord) => {
            const elapsed = getElapsedMinutes(ord, nowMs);
            const delayed = isOrderDelayed(ord, nowMs);
            return (
              <div
                key={ord.id}
                className="p-3 rounded-2xl bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {ord.kotNumber}
                    </span>
                    <span className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      Table {ord.tableNumber}
                    </span>
                    {delayed && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#8F352E]/15 text-[#7A2721] dark:text-[#F8C6C1]">
                        Delayed
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)] truncate mt-0.5">
                    {ord.customerName} · {ord.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                    <Clock className="inline h-3 w-3 mr-0.5" />
                    {formatShortClock(ord.kotGeneratedAt ?? ord.placedAt)}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize bg-[#E6E0F0]/85 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                    {ord.kotStatus === 'completed' && <CheckCircle2 className="h-3 w-3" />}
                    {ord.kotStatus.replace(/_/g, ' ')}
                  </span>
                  <p className="text-[10px] text-[var(--role-text-muted)] mt-0.5 tabular-nums">
                    {elapsed}m elapsed
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
};
