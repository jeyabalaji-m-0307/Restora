import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CalendarCheck,
  ChefHat,
  Clock,
  CreditCard,
  Download,
  FileBarChart,
  IndianRupee,
  Info,
  Printer,
  Sparkles,
  Star,
  Table2,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassStatCard,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { DEMO_MENU_ITEMS, formatINR } from '../../data/indianDemoData';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import {
  buildDemoDemandForecast,
  computeBusinessAnalyticsSnapshot,
  computeCustomerIntelligenceSnapshot,
  computeMenuIntelligenceReport,
  serializeDemoReportCsv,
  type InsightsChartMetric,
  type InsightsDatePreset,
} from '../../services/insights/restoraInsightsEngine';
import {
  CustomerIntelligenceModule,
  DemandForecastingModule,
  InsightsReportsModule,
  MenuIntelligenceModule,
} from './InsightsSubPanels';
import { InsightsAiAssistantPanel } from './InsightsAiAssistantPanel';

export type InsightsTabId =
  | 'overview'
  | 'forecast'
  | 'menu'
  | 'customers'
  | 'assistant'
  | 'reports';

export interface BusinessIntelligenceCenterProps {
  scope?: 'owner' | 'admin';
  defaultTab?: InsightsTabId;
}

export const BusinessIntelligenceCenter: React.FC<BusinessIntelligenceCenterProps> = ({
  scope = 'owner',
  defaultTab = 'overview',
}) => {
  const { toast } = useToast();
  const { inventoryItems: inventory, verifiedReviews: reviews } = useRestoraEcosystem();
  const { branches, membershipTierConfigs } = useRestora3Ecosystem();
  const { bookings, tables, orders } = useOrderTracking();
  const { payments } = useCustomerPayments();

  const [activeTab, setActiveTab] = useState<InsightsTabId>(defaultTab);
  const [datePreset, setDatePreset] = useState<InsightsDatePreset>('30d');
  const [customStart, setCustomStart] = useState('2026-11-15');
  const [customEnd, setCustomEnd] = useState('2026-12-14');
  const [branchId, setBranchId] = useState<string>('all');
  const [chartMetric, setChartMetric] = useState<InsightsChartMetric>('grossSales');

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const analytics = useMemo(
    () =>
      computeBusinessAnalyticsSnapshot({
        scope,
        filters: { datePreset, customStart, customEnd, branchId },
        payments,
        reservations: bookings,
        orders,
        tables,
        reviews,
        branches,
        membershipTiers: membershipTierConfigs,
      }),
    [
      scope,
      datePreset,
      customStart,
      customEnd,
      branchId,
      payments,
      bookings,
      orders,
      tables,
      reviews,
      branches,
      membershipTierConfigs,
    ]
  );

  const forecast = useMemo(
    () =>
      buildDemoDemandForecast({
        branches,
        branchId,
        inventory,
        menuItems: DEMO_MENU_ITEMS,
      }),
    [branches, branchId, inventory]
  );

  const menuIntel = useMemo(
    () =>
      computeMenuIntelligenceReport({
        menuItems: DEMO_MENU_ITEMS,
        orders,
        reviews,
      }),
    [orders, reviews]
  );

  const customerIntel = useMemo(
    () =>
      computeCustomerIntelligenceSnapshot({
        reviews,
        membershipTiers: membershipTierConfigs,
        scope,
      }),
    [reviews, membershipTierConfigs, scope]
  );

  const branchOptions = useMemo(
    () => [
      {
        value: 'all',
        label: scope === 'admin' ? `All Network Properties (${branches.length})` : `All Owner Branches (${branches.length})`,
        description: 'Combined demo roll-up',
      },
      ...branches.map((b) => ({
        value: b.id,
        label: b.name,
        description: `${b.city} · ${b.totalTables} tables`,
      })),
    ],
    [branches, scope]
  );

  const handleQuickExportSummaryCsv = () => {
    const csv = serializeDemoReportCsv(
      ['Period Bucket', 'Simulated Gross Sales (INR)', 'Reservations', 'Table Utilization (%)'],
      analytics.series.map((s) => [s.label, s.grossSales, s.reservations, s.utilization])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `restora-insights-${scope}-${datePreset}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({
      title: 'Demo Insights CSV Exported',
      description: `Downloaded ${analytics.periodLabel} summary for ${analytics.branchLabel}.`,
      variant: 'success',
    });
  };

  const reservationOutcomeData = useMemo(
    () => [
      { name: 'Confirmed', count: analytics.confirmedReservations },
      { name: 'Cancelled', count: analytics.cancelledReservations },
      { name: 'No-Show', count: analytics.noShowReservations },
    ],
    [analytics.cancelledReservations, analytics.confirmedReservations, analytics.noShowReservations]
  );

  return (
    <div className="space-y-5 restora-print-report" data-testid="business-intelligence-center">
      {/* Unified Header & Global Filters Bar */}
      <GlassCard
        variant="strong"
        className="p-4 sm:p-5 border border-[#6F4E37]/16 dark:border-white/12 space-y-4"
      >
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              RESTORA Insights · {scope === 'admin' ? 'Platform Network Intelligence' : 'Owner Business Intelligence'}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {scope === 'admin'
                ? 'Enterprise Hospitality Analytics & Governance Reports'
                : 'Unified Revenue, Forecast, Menu & Guest Insights'}
            </h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Active Scope: <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{analytics.branchLabel}</strong> ·{' '}
              Window: <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{analytics.periodLabel}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
            <CrystalPrimaryButton
              size="sm"
              data-testid="bi-download-csv-btn"
              onClick={handleQuickExportSummaryCsv}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Export CSV
            </CrystalPrimaryButton>
            <CrystalSecondaryButton
              size="sm"
              data-testid="bi-print-report-btn"
              onClick={() => window.print()}
              leftIcon={<Printer className="h-3.5 w-3.5" />}
            >
              Print Report
            </CrystalSecondaryButton>
          </div>
        </div>

        {/* Date Filter + Branch Filter Controls */}
        <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0] shrink-0">
              <Calendar className="h-3.5 w-3.5" />
              Date Range:
            </span>
            <div className="max-w-full overflow-x-auto pb-0.5">
              <LiquidGlassTabs
                layoutGroupId={`insights-date-${scope}`}
                size="sm"
                activeId={datePreset}
                onChange={(id) => setDatePreset(id as InsightsDatePreset)}
                tabs={[
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: '90d', label: '90 Days' },
                  { id: 'all', label: 'All Demo' },
                  { id: 'custom', label: 'Custom' },
                ]}
              />
            </div>

            {datePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label="Insights custom start date"
                  className="h-8 px-2.5 rounded-lg bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 text-xs font-semibold"
                />
                <span className="text-xs text-[var(--role-text-muted)]">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label="Insights custom end date"
                  className="h-8 px-2.5 rounded-lg bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 text-xs font-semibold"
                />
              </div>
            )}
          </div>

          <div className="w-full sm:w-64 shrink-0">
            <LiquidGlassSelect
              ariaLabel="Filter insights by branch"
              size="sm"
              leftIcon={<Building2 className="h-3.5 w-3.5" />}
              value={branchId}
              onChange={setBranchId}
              options={branchOptions}
            />
          </div>
        </div>

        {/* Navigation Tabs across the 6 RESTORA Insights Modules */}
        <div className="pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 no-print max-w-full overflow-x-auto">
          <LiquidGlassTabs
            layoutGroupId={`insights-modules-${scope}`}
            size="sm"
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as InsightsTabId)}
            tabs={[
              { id: 'overview', label: 'Business Analytics', icon: <BarChart3 className="h-3.5 w-3.5" /> },
              { id: 'forecast', label: 'Demand Forecast', icon: <Sparkles className="h-3.5 w-3.5" /> },
              { id: 'menu', label: 'Menu Intelligence', icon: <ChefHat className="h-3.5 w-3.5" /> },
              { id: 'customers', label: 'Customer Insights', icon: <Users className="h-3.5 w-3.5" /> },
              { id: 'assistant', label: 'AI Assistant', icon: <Bot className="h-3.5 w-3.5" /> },
              { id: 'reports', label: 'Reports & Export', icon: <FileBarChart className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </GlassCard>

      {/* =====================================================================
          TAB 1: BUSINESS ANALYTICS (ALL 10 REQUIRED MOCK METRICS + FILTERABLE CHARTS)
          ===================================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-5" data-testid="insights-overview-panel">
          {/* Mandatory Simulated Financial Disclaimer */}
          <div className="px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/18 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
            <Info className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
            <p>{analytics.simulationDisclosure}</p>
          </div>

          {/* Primary Financial & Booking KPIs (Row 1 — 3 cols desktop for zero truncation) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassStatCard
              label="Gross Sales (Simulated)"
              value={formatINR(analytics.grossSalesInr)}
              sublabel="Mock hospitality volume · Not live accounting"
              icon={<IndianRupee className="h-4 w-4" />}
              accent="mocha"
            />
            <GlassStatCard
              label="Demo Payment Totals"
              value={formatINR(analytics.demoPaymentTotalInr)}
              sublabel={`${analytics.demoPaymentsCount} paid demo txns · ${analytics.refundedPaymentsCount} refunded`}
              icon={<CreditCard className="h-4 w-4" />}
              accent="lavender"
            />
            <GlassStatCard
              label="Reservation Volume"
              value={analytics.reservationVolume.toLocaleString('en-IN')}
              sublabel={`${analytics.confirmedReservations} confirmed · ${analytics.cancelledReservations} cancelled · ${analytics.noShowReservations} no-show`}
              icon={<CalendarCheck className="h-4 w-4" />}
              accent="silver"
            />
            <GlassStatCard
              label="Average Booking Value"
              value={formatINR(analytics.averageBookingValueInr)}
              sublabel="Simulated revenue per confirmed reservation"
              icon={<TrendingUp className="h-4 w-4" />}
              accent="mocha"
            />
            <GlassStatCard
              label="Table Utilization"
              value={`${analytics.tableUtilizationPct}%`}
              sublabel="Weighted across active branch floor capacity"
              icon={<Table2 className="h-4 w-4" />}
              accent="lavender"
            />
            <GlassStatCard
              label="Order Completion Time"
              value={`${analytics.avgOrderCompletionMinutes} min`}
              sublabel="Average kitchen ticket to table service"
              icon={<Clock className="h-4 w-4" />}
              accent="silver"
            />
          </div>

          {/* Culinary, Guest & Membership KPIs (Row 2 — 4 remaining required metrics) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassStatCard
              label="Menu Performance Leader"
              value={`${analytics.topMenuDishOrders} orders`}
              sublabel={analytics.topMenuDishName}
              icon={<Utensils className="h-4 w-4" />}
              accent="mocha"
            />
            <GlassStatCard
              label="Customer Retention"
              value={`${analytics.customerRetentionPct}%`}
              sublabel={`${analytics.returningGuestCount} returning · ${analytics.newGuestCount} new (demo)`}
              icon={<Users className="h-4 w-4" />}
              accent="lavender"
            />
            <GlassStatCard
              label="Review Ratings"
              value={`${analytics.averageReviewRating.toFixed(2)} ★`}
              sublabel={`${analytics.reviewCount} local demo reviews logged`}
              icon={<Star className="h-4 w-4" />}
              accent="silver"
            />
            <GlassStatCard
              label="Membership Activity"
              value={analytics.membershipActiveCount.toLocaleString('en-IN')}
              sublabel={`${analytics.membershipPointsRedeemed.toLocaleString('en-IN')} demo pts redeemed`}
              icon={<Award className="h-4 w-4" />}
              accent="mocha"
            />
          </div>

          {/* Interactive Charts Row with Chart Filtering */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <GlassCard variant="strong" className="lg:col-span-8 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Performance Trajectory (Simulated Series)
                  </h3>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    Switch series below to inspect simulated sales, booking volume, or floor utilization
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/8 no-print shrink-0">
                  {(
                    [
                      { id: 'grossSales', label: 'Gross Sales' },
                      { id: 'reservations', label: 'Reservations' },
                      { id: 'utilization', label: 'Utilization %' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMetric(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                        chartMetric === m.id
                          ? 'bg-[#6F4E37] text-white'
                          : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60 dark:hover:bg-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.series} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <defs>
                      <linearGradient id="insightsPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.42} />
                        <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.12)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7B695D' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#7B695D' }}
                      tickFormatter={(v: number) =>
                        chartMetric === 'grossSales'
                          ? v >= 100000
                            ? `₹${(v / 100000).toFixed(1)}L`
                            : `₹${Math.round(v / 1000)}k`
                          : chartMetric === 'utilization'
                          ? `${v}%`
                          : String(v)
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid rgba(111,78,55,0.2)',
                        backgroundColor: 'rgba(255,255,255,0.95)',
                        color: '#2C1E15',
                        fontSize: 12,
                      }}
                      formatter={(val) => {
                        const num = Number(val ?? 0);
                        if (chartMetric === 'grossSales') return [formatINR(num), 'Simulated Sales'];
                        if (chartMetric === 'utilization') return [`${num}%`, 'Table Utilization'];
                        return [num, 'Reservations'];
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      stroke="#6F4E37"
                      strokeWidth={2.5}
                      fill="url(#insightsPrimaryGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard variant="strong" className="lg:col-span-4 p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Reservation Outcome Mix
                </h3>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  Confirmed vs cancelled &amp; no-show bookings in selected window
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reservationOutcomeData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.12)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#7B695D' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#7B695D' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Bar
                      dataKey="count"
                      name="Bookings (Demo)"
                      fill="#6F4E37"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB 2: DEMAND FORECASTING */}
      {activeTab === 'forecast' && <DemandForecastingModule forecast={forecast} />}

      {/* TAB 3: MENU INTELLIGENCE */}
      {activeTab === 'menu' && <MenuIntelligenceModule report={menuIntel} />}

      {/* TAB 4: CUSTOMER INTELLIGENCE */}
      {activeTab === 'customers' && <CustomerIntelligenceModule snapshot={customerIntel} />}

      {/* TAB 5: SIMULATED AI BUSINESS ASSISTANT */}
      {activeTab === 'assistant' && (
        <InsightsAiAssistantPanel
          analytics={analytics}
          forecast={forecast}
          menuIntel={menuIntel}
          tables={tables}
          inventory={inventory}
          branches={branches}
        />
      )}

      {/* TAB 6: REPORTS, SORTING, CSV EXPORT & PRINT */}
      {activeTab === 'reports' && (
        <InsightsReportsModule
          analytics={analytics}
          forecast={forecast}
          menuIntel={menuIntel}
          branches={branches}
          onExportSuccess={(label, count) =>
            toast({
              title: 'CSV Dataset Exported',
              description: `Downloaded ${label} (${count} rows).`,
              variant: 'success',
            })
          }
        />
      )}
    </div>
  );
};
