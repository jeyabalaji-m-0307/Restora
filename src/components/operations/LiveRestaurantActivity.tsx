import React, { useMemo } from 'react';
import { Activity, ChefHat, Clock, Table2, Users } from 'lucide-react';
import { GlassCard } from '../crystal';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';

export interface LiveRestaurantActivityProps {
  compact?: boolean;
  restaurantId?: string;
}

const TABLE_STATUS_BADGE: Record<string, { label: string; badgeClass: string }> = {
  available: {
    label: 'Available',
    badgeClass: 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  reserved: {
    label: 'Reserved',
    badgeClass: 'bg-[#6F4E37]/15 dark:bg-[#6F4E37]/40 text-[#4A3323] dark:text-white border-[#6F4E37]/25',
  },
  occupied: {
    label: 'Occupied',
    badgeClass: 'bg-amber-500/18 text-amber-800 dark:text-amber-200 border-amber-500/30',
  },
  cleaning: {
    label: 'Cleaning',
    badgeClass: 'bg-[#E6E0F0] dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0] border-[#6F4E37]/15',
  },
};

export const LiveRestaurantActivity: React.FC<LiveRestaurantActivityProps> = ({
  compact = false,
  restaurantId,
}) => {
  const { tables, orders } = useOrderTracking();
  const { waitlistEntries } = useRestoraEcosystem();

  const metrics = useMemo(() => {
    const totalTables = tables.length;
    const availableTables = tables.filter((t) => t.status === 'available').length;
    const reservedTables = tables.filter((t) => t.status === 'reserved').length;
    const occupiedTables = tables.filter((t) => t.status === 'occupied').length;
    const cleaningTables = tables.filter((t) => t.status === 'cleaning').length;

    const incomingOrders = orders.filter(
      (o) => o.status === 'order_placed' || o.status === 'accepted_by_staff'
    ).length;
    const preparingOrders = orders.filter(
      (o) => o.status === 'kot_sent' || o.status === 'preparing'
    ).length;
    const readyOrders = orders.filter((o) => o.status === 'ready_to_serve').length;

    const waitingParties = waitlistEntries.filter(
      (w) =>
        (!restaurantId || w.restaurantId === restaurantId) &&
        (w.status === 'joined' || w.status === 'waiting' || w.status === 'almost_ready')
    ).length;

    const occupancyPct =
      totalTables > 0
        ? Math.round(((occupiedTables + reservedTables) / totalTables) * 100)
        : 0;

    return {
      totalTables,
      availableTables,
      reservedTables,
      occupiedTables,
      cleaningTables,
      incomingOrders,
      preparingOrders,
      readyOrders,
      waitingParties,
      occupancyPct,
    };
  }, [orders, restaurantId, tables, waitlistEntries]);

  if (compact) {
    return (
      <GlassCard variant="strong" className="p-4 sm:p-5 space-y-3" data-testid="live-activity-compact">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Live Dining Room Snapshot
            </h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
            Simulated Live Activity
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
              Open Tables
            </p>
            <p className="text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
              {metrics.availableTables} / {metrics.totalTables}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
              Floor Occupancy
            </p>
            <p className="text-lg font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
              {metrics.occupancyPct}%
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
              Waitlist Queue
            </p>
            <p className="text-lg font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
              {metrics.waitingParties} {metrics.waitingParties === 1 ? 'party' : 'parties'}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
              Kitchen Tempo
            </p>
            <p className="text-lg font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
              {metrics.preparingOrders + metrics.incomingOrders} active
            </p>
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" className="p-5 sm:p-6 space-y-5" data-testid="live-restaurant-activity">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Shared Floor &amp; Kitchen Operations
          </p>
          <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Live Restaurant Activity Monitor
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
          <Activity className="h-3.5 w-3.5" />
          Simulated Live Activity
        </span>
      </div>

      {/* Live Counters Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--role-text-muted)]">
            <span>Table Status</span>
            <Table2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
            {metrics.availableTables} Open
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
            {metrics.occupiedTables} occupied · {metrics.reservedTables} reserved ·{' '}
            {metrics.cleaningTables} cleaning
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--role-text-muted)]">
            <span>Kitchen Orders</span>
            <ChefHat className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
            {metrics.preparingOrders} Preparing
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
            {metrics.incomingOrders} incoming · {metrics.readyOrders} ready to serve
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--role-text-muted)]">
            <span>Waiting Queue</span>
            <Clock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
            {metrics.waitingParties} Parties
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)]">
            Live sync with Waitlist desk
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--role-text-muted)]">
            <span>Floor Utilization</span>
            <Users className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
            {metrics.occupancyPct}%
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
            {metrics.totalTables} total floor tables
          </p>
        </div>
      </div>

      {/* Visual Table Grid with Explicit Text Labels */}
      <div className="space-y-2">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
          Floor Plan Status Matrix
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {tables.map((t) => {
            const style = TABLE_STATUS_BADGE[t.status] ?? TABLE_STATUS_BADGE.available;
            return (
              <div
                key={t.id}
                className={`p-3 rounded-2xl border text-xs space-y-1 ${style.badgeClass}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold">{t.tableNumber}</span>
                  <span className="text-[10px] font-bold tabular-nums">{t.capacity}p</span>
                </div>
                <p className="text-[10px] opacity-85 truncate">{t.section}</p>
                <p className="text-[10px] font-extrabold uppercase tracking-wider">{style.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
};
