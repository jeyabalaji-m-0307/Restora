import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Box,
  Building2,
  Calendar,
  CalendarCheck,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  Package,
  PartyPopper,
  RotateCcw,
  Star,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassStatCard,
  LiquidGlassTabs,
} from '../crystal';
import { KitchenOperationsOverview } from '../kitchen/KitchenOperationsOverview';
import { LiveRestaurantActivity } from './LiveRestaurantActivity';
import { isDemoModeEnabled } from '../../config/environment';
import {
  DEMO_MENU_ITEMS,
  DEMO_OWNER_CHART_DATA,
  formatINR,
} from '../../data/indianDemoData';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  computeOwnerCommandMetrics,
  isDateWithinOperationsFilter,
  type DateRangePreset,
  type OperationsDateFilter,
} from '../../services/operations/operationsCommandRules';

export const OwnerCommandOverview: React.FC = () => {
  const { bookings, tables, orders } = useOrderTracking();
  const {
    inventoryItems,
    staffDirectory,
    staffTasks,
    eventBookings,
    waitlistEntries,
    verifiedReviews,
  } = useRestoraEcosystem();
  const { branches, purchaseRequests } = useRestora3Ecosystem();
  const { payments } = useCustomerPayments();
  const { getLayout } = useVirtualDining();

  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');

  const dateFilter = useMemo<OperationsDateFilter>(
    () => ({
      preset,
      startDate: preset === 'custom' ? customStart || undefined : undefined,
      endDate: preset === 'custom' ? customEnd || undefined : undefined,
    }),
    [customEnd, customStart, preset]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => isDateWithinOperationsFilter(p.createdAt, dateFilter)),
    [dateFilter, payments]
  );

  const filteredBookings = useMemo(
    () => bookings.filter((b) => isDateWithinOperationsFilter(b.date, dateFilter)),
    [bookings, dateFilter]
  );

  const filteredOrders = useMemo(
    () => orders.filter((o) => isDateWithinOperationsFilter(o.placedAt, dateFilter)),
    [dateFilter, orders]
  );

  const demoAllowed = isDemoModeEnabled();
  const layout = useMemo(
    () =>
      getLayout(
        demoAllowed
          ? 'demo-rest-surya-mahal'
          : (bookings[0]?.restaurantId ?? orders[0]?.restaurantId ?? 'unassigned')
      ),
    [bookings, demoAllowed, getLayout, orders]
  );

  const metrics = useMemo(
    () =>
      computeOwnerCommandMetrics({
        payments: filteredPayments,
        reservations: filteredBookings,
        tables,
        orders: filteredOrders,
        inventoryItems,
        menuItems: demoAllowed ? DEMO_MENU_ITEMS : [],
        layout,
      }),
    [demoAllowed, filteredBookings, filteredOrders, filteredPayments, inventoryItems, layout, tables]
  );

  const hasDateFilterEmptyState =
    preset !== 'all' &&
    filteredPayments.length === 0 &&
    filteredBookings.length === 0 &&
    filteredOrders.length === 0;

  const lowStockItems = useMemo(
    () => inventoryItems.filter((i) => i.status === 'low_stock' || i.status === 'out_of_stock'),
    [inventoryItems]
  );

  const openPoCount = useMemo(
    () => purchaseRequests.filter((po) => po.status === 'requested' || po.status === 'approved').length,
    [purchaseRequests]
  );

  const onDutyStaffCount = useMemo(
    () => staffDirectory.filter((s) => s.attendanceStatus === 'Present').length,
    [staffDirectory]
  );

  const openTasksCount = useMemo(
    () => staffTasks.filter((t) => t.status !== 'completed').length,
    [staffTasks]
  );

  const activeWaitlistCount = useMemo(
    () =>
      waitlistEntries.filter(
        (w) => w.status === 'joined' || w.status === 'waiting' || w.status === 'almost_ready'
      ).length,
    [waitlistEntries]
  );

  const revenueChartSeries = useMemo(() => {
    const scale = preset === 'today' ? 0.25 : preset === '30d' ? 1.4 : 1;
    if (hasDateFilterEmptyState) {
      return DEMO_OWNER_CHART_DATA.map((d) => ({ ...d, revenueInr: 0, reservations: 0 }));
    }
    return DEMO_OWNER_CHART_DATA.map((d) => ({
      ...d,
      revenueInr: Math.round(d.revenueInr * scale),
      reservations: Math.round(d.reservations * scale),
    }));
  }, [hasDateFilterEmptyState, preset]);

  const handleResetDateFilter = () => {
    setPreset('all');
    setCustomStart('');
    setCustomEnd('');
  };

  return (
    <div className="space-y-5" data-testid="owner-command-center">
      {/* Context + Date Range Filter Bar */}
      <GlassCard
        variant="strong"
        className="p-4 sm:p-5 border border-[#6F4E37]/16 dark:border-white/12 space-y-4"
        data-testid="owner-network-context-bar"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              <span>Owner Command Center · Surya Mahal Lake Courtyard</span>
            </p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Hosted at Surya Grand Heritage Palace (Udaipur) · Synced with local mock transactions, bookings, 3D seat inventory, and KDS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to="/staff/kitchen">
              <CrystalSecondaryButton size="sm" leftIcon={<ChefHat className="h-3.5 w-3.5" />}>
                Open Kitchen KDS
              </CrystalSecondaryButton>
            </Link>
            <Link to="/owner/virtual-studio">
              <CrystalSecondaryButton size="sm" leftIcon={<Box className="h-3.5 w-3.5" />}>
                Virtual 3D Studio
              </CrystalSecondaryButton>
            </Link>
            <Link to="/owner/analytics">
              <CrystalPrimaryButton size="sm" leftIcon={<BarChart3 className="h-3.5 w-3.5" />}>
                BI Insights
              </CrystalPrimaryButton>
            </Link>
          </div>
        </div>

        {/* Date-Range Controls */}
        <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0] shrink-0">
              <Calendar className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              Reporting Window:
            </span>
            <div className="max-w-full overflow-x-auto pb-0.5">
              <LiquidGlassTabs
                layoutGroupId="owner-command-date-filter"
                size="sm"
                activeId={preset}
                onChange={(id) => setPreset(id as DateRangePreset)}
                tabs={[
                  { id: 'all', label: 'All Demo Data' },
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: 'Last 7 Days' },
                  { id: '30d', label: 'Last 30 Days' },
                  { id: 'custom', label: 'Custom Range' },
                ]}
              />
            </div>
          </div>

          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2" data-testid="owner-custom-date-inputs">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className="text-[var(--role-text-muted)]">From</span>
                <input
                  type="date"
                  aria-label="Filter start date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-8 px-2.5 rounded-xl bg-white/85 dark:bg-[#2A201B] border border-[#6F4E37]/20 text-xs font-semibold"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className="text-[var(--role-text-muted)]">To</span>
                <input
                  type="date"
                  aria-label="Filter end date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-8 px-2.5 rounded-xl bg-white/85 dark:bg-[#2A201B] border border-[#6F4E37]/20 text-xs font-semibold"
                />
              </label>
              <CrystalSecondaryButton
                size="sm"
                onClick={handleResetDateFilter}
                leftIcon={<RotateCcw className="h-3 w-3" />}
              >
                Reset
              </CrystalSecondaryButton>
            </div>
          )}
        </div>
      </GlassCard>

      {/* Clear Empty State Banner When Date Filter Matches Zero Records */}
      {hasDateFilterEmptyState && (
        <GlassCard
          variant="lavender"
          data-testid="owner-date-empty-state"
          className="p-6 text-center space-y-2.5 border border-[#6F4E37]/22"
        >
          <Calendar className="h-7 w-7 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No mock transactions, reservations, or orders in this date range
          </h3>
          <p className="text-xs text-[var(--role-text-muted)] max-w-lg mx-auto">
            Try widening your custom reporting dates or return to All Demo Data to inspect full property operations.
          </p>
          <div>
            <CrystalPrimaryButton
              size="sm"
              onClick={handleResetDateFilter}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Date Filter
            </CrystalPrimaryButton>
          </div>
        </GlassCard>
      )}

      {/* Row 1: Top 6 Core Enterprise KPIs (Revenue, Reservations, Occupancy, Tables, Orders, Inventory Alerts) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <GlassStatCard
          label="Mock Txn Revenue"
          value={formatINR(metrics.mockTransactionRevenueInr)}
          sublabel={`${metrics.completedPaymentsCount} paid · ${metrics.refundedPaymentsCount} refunded`}
          icon={<CreditCard className="h-4 w-4" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Reservations"
          numericValue={metrics.totalReservations}
          sublabel={`${metrics.confirmedReservations} confirmed · ${metrics.pendingReservations} pending`}
          icon={<CalendarCheck className="h-4 w-4" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Floor Occupancy"
          value={`${metrics.tableOccupancyPct}%`}
          sublabel={`3D Seats: ${metrics.seatOccupancyPct}% (${metrics.available3DSeats}/${metrics.total3DSeats} open)`}
          icon={<TrendingUp className="h-4 w-4" />}
          accent="silver"
        />
        <GlassStatCard
          label="Table Availability"
          value={`${metrics.availableTables}/${metrics.totalTables}`}
          sublabel={`${metrics.occupiedTables} occupied · ${metrics.reservedTables} reserved`}
          icon={<Utensils className="h-4 w-4" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Active Orders"
          numericValue={metrics.activeOrdersCount}
          sublabel={`KDS: ${metrics.kdsPreparingCount} prep · ${metrics.kdsReadyCount} ready`}
          icon={<ClipboardList className="h-4 w-4" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Inventory Alerts"
          numericValue={metrics.lowStockAlertCount + metrics.outOfStockCount}
          sublabel={`${openPoCount} open purchase requests`}
          icon={<Package className="h-4 w-4" />}
          accent="silver"
        />
      </div>

      {/* Row 2: Revenue Chart + Incoming Orders + Table & Seat Occupancy Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. Revenue Overview Chart */}
        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Revenue Overview &amp; Booking Velocity (Demo Series)
              </h2>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Synced with local simulated payments ({formatINR(metrics.mockTransactionRevenueInr)} in selected window)
              </p>
            </div>
            <Link
              to="/owner/payments"
              className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1"
            >
              Payments Ledger <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartSeries}>
                <defs>
                  <linearGradient id="ownerCmdMocha" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.06} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
                <XAxis dataKey="day" stroke="#6F4E37" fontSize={11} />
                <YAxis stroke="#6F4E37" fontSize={11} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenueInr"
                  stroke="#6F4E37"
                  strokeWidth={2.5}
                  fill="url(#ownerCmdMocha)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* 5. Incoming Orders + 3/4 Table Availability Snapshot */}
        <GlassCard variant="strong" className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Incoming Orders &amp; Table Availability
              </h2>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Live shared order tickets &amp; dining floor breakdown
              </p>
            </div>
            <Link
              to="/owner/orders"
              className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              All Orders →
            </Link>
          </div>

          {/* Table Status Micro-Bar */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2 rounded-xl bg-emerald-600/12 border border-emerald-600/20">
              <p className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">Open</p>
              <p className="text-base font-extrabold tabular-nums">{metrics.availableTables}</p>
            </div>
            <div className="p-2 rounded-xl bg-[#6F4E37]/14 border border-[#6F4E37]/25">
              <p className="text-[10px] font-bold uppercase text-[#4A3323] dark:text-[#E6E0F0]">Seated</p>
              <p className="text-base font-extrabold tabular-nums">{metrics.occupiedTables}</p>
            </div>
            <div className="p-2 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 border border-[#6F4E37]/15">
              <p className="text-[10px] font-bold uppercase text-[#4A3323] dark:text-[#E6E0F0]">Reserved</p>
              <p className="text-base font-extrabold tabular-nums">{metrics.reservedTables}</p>
            </div>
            <div className="p-2 rounded-xl bg-amber-500/14 border border-amber-600/25">
              <p className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">Cleaning</p>
              <p className="text-base font-extrabold tabular-nums">{metrics.cleaningTables}</p>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="py-6 text-center rounded-xl bg-[#F7F4FA]/70 dark:bg-white/4 border border-dashed border-[#6F4E37]/18 text-xs text-[var(--role-text-muted)]">
              No incoming orders inside this date window.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredOrders.slice(0, 4).map((ord) => (
                <div
                  key={ord.id}
                  className="p-3 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {ord.orderNumber} · Table {ord.tableNumber} {ord.kotNumber ? `(${ord.kotNumber})` : ''}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                      {ord.customerName} · {ord.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                      <span className="font-bold tabular-nums">{formatINR(ord.totalInr)}</span>
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[#E6E0F0] dark:bg-white/12 text-[10px] font-extrabold capitalize text-[#4A3323] dark:text-[#E6E0F0] shrink-0">
                    {ord.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Row 3: Menu Performance + Staff Overview + Inventory Alerts + Upcoming Events + Customer Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 7. Menu Performance */}
        <GlassCard variant="strong" className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2C1E15] dark:text-[#F4F1F8]">
              Menu Performance
            </h3>
            <Link to="/owner/menu" className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
              Menu →
            </Link>
          </div>
          <div className="space-y-2">
            {metrics.topMenuItems.slice(0, 4).map((dish, idx) => (
              <div
                key={dish.name}
                className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#6F4E37]/10 dark:border-white/8 last:border-b-0"
              >
                <div className="min-w-0">
                  <p className="font-bold truncate">
                    {idx + 1}. {dish.name}
                  </p>
                  <p className="text-[10px] text-[var(--role-text-muted)]">
                    {dish.ordersCount} portions · {dish.dietary}
                  </p>
                </div>
                <span className="font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                  {formatINR(dish.revenueInr)}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* 9. Staff Overview */}
        <GlassCard variant="strong" className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              Staff Overview
            </h3>
            <Link to="/owner/staff" className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
              Roster →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#E6E0F0]/65 dark:bg-white/6">
              <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">On Duty</p>
              <p className="text-base font-extrabold tabular-nums">
                {onDutyStaffCount}/{staffDirectory.length}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12">
              <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">Open Tasks</p>
              <p className="text-base font-extrabold tabular-nums">{openTasksCount}</p>
            </div>
          </div>
          <div className="space-y-1.5">
            {staffDirectory.slice(0, 3).map((st) => (
              <div key={st.id} className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">{st.name}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/75 dark:bg-white/10 capitalize">
                  {st.role}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* 10. Inventory Alerts */}
        <GlassCard variant="strong" className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              Inventory Alerts
            </h3>
            <Link to="/owner/inventory" className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
              Restock →
            </Link>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold py-4">
              All tracked pantry ingredients are above par threshold.
            </p>
          ) : (
            <div className="space-y-2">
              {lowStockItems.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-xl bg-amber-500/10 border border-amber-600/20 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold truncate">{item.name}</p>
                    <p className="text-[10px] text-[var(--role-text-muted)] truncate">
                      Par {item.minimumStock} {item.unit} · {item.supplier}
                    </p>
                  </div>
                  <span className="font-extrabold tabular-nums text-amber-900 dark:text-amber-200 shrink-0">
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* 11. Upcoming Events & 8. Customer Activity */}
        <GlassCard variant="strong" className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
              <PartyPopper className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              Events &amp; Guest Pulse
            </h3>
            <Link to="/owner/events" className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
              Events →
            </Link>
          </div>
          <div className="space-y-2">
            {eventBookings.slice(0, 2).map((ev) => (
              <div
                key={ev.id}
                className="p-2 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 text-xs"
              >
                <p className="font-extrabold truncate">
                  {ev.occasion} · {ev.guestName}
                </p>
                <p className="text-[10px] text-[var(--role-text-muted)]">
                  {ev.date} · {ev.guestCount} guests · {ev.status}
                </p>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#6F4E37]/10 dark:border-white/8 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--role-text-muted)]">
              <Clock className="h-3 w-3" /> Waitlist: <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{activeWaitlistCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--role-text-muted)]">
              <Star className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" /> Reviews:{' '}
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{verifiedReviews.length}</strong>
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Row 4: 12. Multi-Branch Comparison Table */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Branch Comparison Snapshot (Mock Multi-Property Data)
            </h2>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Compare live occupancy, covers, daily revenue, and on-duty teams across your properties
            </p>
          </div>
          <Link
            to="/owner/branches"
            className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1"
          >
            Open Multi-Branch Control <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
              <tr>
                <th className="py-2.5 pr-3">Property / Branch</th>
                <th className="py-2.5 px-3">City</th>
                <th className="py-2.5 px-3">Occupancy</th>
                <th className="py-2.5 px-3">Covers</th>
                <th className="py-2.5 px-3">Daily Revenue</th>
                <th className="py-2.5 px-3">Staff</th>
                <th className="py-2.5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {branches.map((br) => {
                const occ = Math.round((br.activeTables / Math.max(1, br.totalTables)) * 100);
                return (
                  <tr key={br.id} className="hover:bg-[#E6E0F0]/30 dark:hover:bg-white/4">
                    <td className="py-2.5 pr-3 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {br.name}
                    </td>
                    <td className="py-2.5 px-3">{br.city}</td>
                    <td className="py-2.5 px-3 tabular-nums font-bold">
                      {br.activeTables}/{br.totalTables} ({occ}%)
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{br.dailyCovers}</td>
                    <td className="py-2.5 px-3 tabular-nums font-extrabold">
                      {formatINR(br.dailyRevenueInr)}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums">{br.staffOnDuty}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <span className="px-2 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase">
                        {br.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Row 5: Live Restaurant Activity & 6. Kitchen Status Overview */}
      <LiveRestaurantActivity />
      <KitchenOperationsOverview />
    </div>
  );
};
