import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock,
  Columns4,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Plus,
  Radio,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassTabs,
} from '../../components/crystal';
import { KOTCard } from '../../components/orders/KOTCard';
import { useToast } from '../../components/ui';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { computeKitchenMetrics } from '../../services/kitchen/kdsService';
import {
  groupOrdersByFiveKdsColumns,
  KDS_FIVE_COLUMNS,
} from '../../services/operations/operationsCommandRules';
import type { KotReceiptStatus } from '../../types/order';

export const KitchenOrders: React.FC = () => {
  const { toast } = useToast();
  const {
    orders,
    tables,
    activeStaff,
    updateKotStatus,
    updateOrderStatus,
    cycleItemPrepStatus,
    placeFoodOrder,
  } = useOrderTracking();

  const [viewLayout, setViewLayout] = useState<'five_column' | 'grid'>('five_column');
  const [kotFilter, setKotFilter] = useState<string>('active');
  const [sectionFilter, setSectionFilter] = useState<string>('All');
  const [fullScreenMode, setFullScreenMode] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live KDS clock ticking every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentClock = useMemo(() => {
    const d = new Date(nowMs);
    return {
      date: d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      time: d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
    };
  }, [nowMs]);

  const sections = useMemo(
    () => ['All', ...Array.from(new Set(orders.map((o) => o.section)))],
    [orders]
  );

  const scopedOrders = useMemo(
    () =>
      sectionFilter === 'All'
        ? orders
        : orders.filter((o) => o.section === sectionFilter),
    [orders, sectionFilter]
  );

  const groupedFiveStage = useMemo(
    () => groupOrdersByFiveKdsColumns(scopedOrders),
    [scopedOrders]
  );

  const metrics = useMemo(() => computeKitchenMetrics(orders, nowMs), [nowMs, orders]);

  const visibleGridOrders = useMemo(() => {
    if (kotFilter === 'active') {
      return scopedOrders.filter((o) => o.status !== 'served' && o.kotStatus !== 'completed');
    }
    if (kotFilter === 'all') return scopedOrders;
    return groupedFiveStage[kotFilter as keyof typeof groupedFiveStage] ?? scopedOrders;
  }, [groupedFiveStage, kotFilter, scopedOrders]);

  const handleKotAction = (
    orderId: string,
    nextKotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>
  ) => {
    const target = orders.find((o) => o.id === orderId);
    updateKotStatus(orderId, nextKotStatus);
    const labelMap: Record<typeof nextKotStatus, string> = {
      received: 'Accepted by Kitchen',
      preparing: 'Preparing on Line',
      ready_to_serve: 'Ready to Serve at Pass',
      completed: 'Completed & Served',
    };
    toast({
      title: `${target?.kotNumber ?? target?.orderNumber ?? 'KOT'} · ${labelMap[nextKotStatus]}`,
      description: 'Synced across Kitchen KDS, Floor Staff, Owner Command Center, and Guest Tracker.',
      variant: 'success',
    });
  };

  const handleAcceptNewOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    updateOrderStatus(orderId, 'kot_sent', activeStaff);
    toast({
      title: `${target?.orderNumber ?? 'Order'} accepted & KOT issued`,
      description: 'Moved to Accepted column in shared local operations state.',
      variant: 'success',
    });
  };

  const handleSimulateIncomingOrder = () => {
    const table = tables[orders.length % Math.max(1, tables.length)];
    const created = placeFoodOrder({
      reservationId: `res-kds-${Date.now()}`,
      bookingCode: `RST-KDS-${Math.floor(100 + Math.random() * 899)}`,
      restaurantId: 'demo-rest-surya-mahal',
      restaurantName: 'Surya Mahal Lake Courtyard',
      tableNumber: table?.tableNumber ?? 'T-04',
      section: table?.section ?? 'Main Dining Hall',
      customerName: 'Vikram & Meera Kapoor',
      guestCount: 4,
      items: [
        {
          dishId: 'dish-paneer-angara',
          name: 'Smoked Paneer Angara Tikka',
          quantity: 2,
          unitPriceInr: 720,
          dietary: 'veg',
        },
        {
          dishId: 'dish-dal-baati',
          name: 'Saffron Dal Baati Churma',
          quantity: 2,
          unitPriceInr: 890,
          dietary: 'veg',
        },
      ],
      specialInstructions: 'Less spice on starters, serve mains together (Demo KDS Ticket)',
    });
    toast({
      title: `New Table Order ${created.orderNumber} received`,
      description: `Added to New Orders for Table ${created.tableNumber}.`,
      variant: 'info',
    });
  };

  return (
    <div
      data-testid="restora-kds-board"
      className={`space-y-4 ${
        fullScreenMode
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#F5F2F7] dark:bg-[#141010] p-4 sm:p-6'
          : ''
      }`}
    >
      {/* Enterprise KDS Control Strip */}
      <GlassCard
        variant="strong"
        className="p-4 border border-[#6F4E37]/20 dark:border-white/15 space-y-3.5"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* Left: KDS Title & Service Status */}
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                  Kitchen Display System (KDS)
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold bg-[#3E6B52]/16 text-[#2C4F3B] dark:bg-[#3E6B52]/30 dark:text-[#CFE8D9]">
                  <Radio className="h-3 w-3" />
                  5-Column Live Queue
                </span>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#E6E0F0]/85 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                  Local Demo Sync
                </span>
              </div>
              <p className="text-xs font-medium text-[var(--role-text-muted)] mt-0.5">
                Surya Mahal Lake Courtyard · Shared Order ID, Table ID, Quantity, Special Notes &amp; KOT Progression
              </p>
            </div>
          </div>

          {/* Center: Clock & Operational Counters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/14 dark:border-white/12 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <div className="leading-tight">
                <p
                  data-testid="kds-live-clock"
                  className="font-mono text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums"
                >
                  {currentClock.time}
                </p>
                <p className="text-[10px] font-semibold text-[var(--role-text-muted)]">
                  {currentClock.date}
                </p>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#E6E0F0]/75 dark:bg-white/8 border border-[#6F4E37]/14 text-center min-w-[66px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                Active
              </p>
              <p
                data-testid="kds-active-count"
                className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums leading-none mt-0.5"
              >
                {orders.filter((o) => o.status !== 'served').length}
              </p>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/14 text-center min-w-[74px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                Completed
              </p>
              <p
                data-testid="kds-completed-count"
                className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums leading-none mt-0.5"
              >
                {groupedFiveStage.completed.length}
              </p>
            </div>

            <div
              className={`px-3 py-1.5 rounded-xl border text-center min-w-[66px] ${
                metrics.delayedCount > 0
                  ? 'bg-[#8F352E]/12 border-[#8F352E]/35 text-[#7A2721] dark:text-[#F8C6C1]'
                  : 'bg-white/80 dark:bg-white/8 border-[#6F4E37]/14 text-[#2C1E15] dark:text-[#F4F1F8]'
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 inline-flex items-center gap-1">
                {metrics.delayedCount > 0 ? (
                  <AlertTriangle className="h-3 w-3" />
                ) : (
                  <Bell className="h-3 w-3" />
                )}
                Alerts
              </p>
              <p className="text-sm font-extrabold tabular-nums leading-none mt-0.5">
                {metrics.delayedCount}
              </p>
            </div>
          </div>

          {/* Right: Actions & Layout Mode */}
          <div className="flex flex-wrap items-center gap-2">
            <CrystalPrimaryButton
              size="sm"
              data-testid="kds-simulate-order-btn"
              onClick={handleSimulateIncomingOrder}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Simulate Order
            </CrystalPrimaryButton>

            <LiquidGlassTabs
              layoutGroupId="kds-layout-mode-tabs"
              size="sm"
              activeId={viewLayout}
              onChange={(id) => setViewLayout(id as 'five_column' | 'grid')}
              tabs={[
                { id: 'five_column', label: '5-Column KDS', icon: <Columns4 className="h-3.5 w-3.5" /> },
                { id: 'grid', label: 'Filtered Grid', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              ]}
            />

            <CrystalSecondaryButton
              size="sm"
              onClick={() => setFullScreenMode((prev) => !prev)}
              leftIcon={
                fullScreenMode ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )
              }
            >
              {fullScreenMode ? 'Exit' : 'Full Screen'}
            </CrystalSecondaryButton>

            {!fullScreenMode && (
              <Link to="/staff/orders">
                <CrystalSecondaryButton size="sm" leftIcon={<ClipboardList className="h-3.5 w-3.5" />}>
                  Staff Orders
                </CrystalSecondaryButton>
              </Link>
            )}
          </div>
        </div>

        {/* Dining Zone Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#6F4E37]/12 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--role-text-muted)] mr-1">
              Section Filter:
            </span>
            {sections.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  sectionFilter === sec
                    ? 'bg-[#6F4E37] text-white'
                    : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-semibold text-[var(--role-text-muted)] tabular-nums">
            Avg Prep Time: {metrics.averagePrepMinutes}m · {scopedOrders.length} tickets shown · 5-stage horizontal board
          </span>
        </div>
      </GlassCard>

      {/* 5-COLUMN OPERATIONAL KDS BOARD */}
      {viewLayout === 'five_column' ? (
        <div
          data-testid="kds-five-column-board"
          className="flex flex-col lg:flex-row lg:overflow-x-auto gap-3 items-stretch lg:items-start pb-3"
        >
          {KDS_FIVE_COLUMNS.map((col) => {
            const colOrders = groupedFiveStage[col.id];
            return (
              <section
                key={col.id}
                data-testid={`kds-col-${col.id}`}
                className="w-full lg:w-[270px] xl:w-[276px] 2xl:w-[300px] lg:shrink-0 rounded-2xl bg-white/80 dark:bg-[#1E1816]/85 p-3.5 border border-[#6F4E37]/16 dark:border-white/12 space-y-3 min-h-[280px]"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#6F4E37]/14 dark:border-white/10">
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold tracking-wide uppercase text-[#2C1E15] dark:text-[#F4F1F8]">
                      {col.title}
                    </h3>
                    <p className="text-[10px] text-[var(--role-text-muted)] truncate">
                      {col.subtitle}
                    </p>
                  </div>
                  <span
                    data-testid={`kds-col-count-${col.id}`}
                    className={`h-6 min-w-[24px] px-1.5 rounded-lg text-xs font-extrabold inline-flex items-center justify-center tabular-nums shrink-0 ${
                      col.id === 'ready_to_serve' && colOrders.length > 0
                        ? 'crystal-mocha-surface text-white'
                        : 'bg-[#E6E0F0]/90 dark:bg-white/12 text-[#4A3323] dark:text-[#F4F1F8]'
                    }`}
                  >
                    {colOrders.length}
                  </span>
                </div>

                {colOrders.length === 0 ? (
                  <div className="py-10 px-3 text-center rounded-xl bg-[#F7F4FA]/70 dark:bg-white/4 border border-dashed border-[#6F4E37]/18 dark:border-white/10">
                    <CheckCircle2 className="h-5 w-5 text-[#6F4E37]/45 dark:text-[#E6E0F0]/40 mx-auto mb-1.5" />
                    <p className="text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      Column Clear
                    </p>
                    <p className="text-[10px] text-[var(--role-text-muted)] mt-0.5">
                      No tickets in {col.title}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colOrders.map((order) => (
                      <KOTCard
                        key={order.id}
                        order={order}
                        nowMs={nowMs}
                        compactBoard
                        onUpdateKotStatus={handleKotAction}
                        onAcceptNewOrder={handleAcceptNewOrder}
                        onToggleItemPrep={cycleItemPrepStatus}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* FILTERED GRID MODE */
        <div className="space-y-4">
          <LiquidGlassTabs
            layoutGroupId="kds-kot-filter-tabs"
            size="sm"
            activeId={kotFilter}
            onChange={setKotFilter}
            tabs={[
              {
                id: 'active',
                label: 'Active Tickets',
                count: scopedOrders.filter((o) => o.status !== 'served').length,
              },
              { id: 'all', label: 'All Tickets', count: scopedOrders.length },
              { id: 'new_orders', label: 'New Orders', count: groupedFiveStage.new_orders.length },
              { id: 'accepted', label: 'Accepted', count: groupedFiveStage.accepted.length },
              { id: 'preparing', label: 'Preparing', count: groupedFiveStage.preparing.length },
              { id: 'ready_to_serve', label: 'Ready to Serve', count: groupedFiveStage.ready_to_serve.length },
              { id: 'completed', label: 'Completed', count: groupedFiveStage.completed.length },
            ]}
          />

          {visibleGridOrders.length === 0 ? (
            <GlassCard variant="strong" className="p-10 text-center space-y-2">
              <ChefHat className="h-9 w-9 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                No Kitchen Order Tickets in this view
              </h3>
              <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
                Use &ldquo;Simulate Order&rdquo; above or accept an incoming guest order to dispatch a live ticket here.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {visibleGridOrders.map((order) => (
                <KOTCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  onUpdateKotStatus={handleKotAction}
                  onAcceptNewOrder={handleAcceptNewOrder}
                  onToggleItemPrep={cycleItemPrepStatus}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
