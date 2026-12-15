import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  ChefHat,
  Clock,
  Download,
  FileSpreadsheet,
  Info,
  Package,
  Printer,
  ShieldCheck,
  Star,
  TrendingDown,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import { CrystalPrimaryButton, CrystalSecondaryButton, GlassCard, GlassStatCard } from '../crystal';
import { formatINR } from '../../data/indianDemoData';
import type { BranchRecord } from '../../services/restora3/restora3Rules';
import {
  serializeDemoReportCsv,
  sortReportRows,
  type BusinessAnalyticsSnapshot,
  type CustomerIntelligenceSnapshot,
  type DemoDemandForecastReport,
  type InsightsReportDatasetKey,
  type MenuIntelligenceItem,
  type MenuIntelligenceReport,
  type SortDirection,
} from '../../services/insights/restoraInsightsEngine';

/* ============================================================================
   B. DEMAND FORECASTING MODULE (DEMO ESTIMATES)
   ============================================================================ */
export const DemandForecastingModule: React.FC<{ forecast: DemoDemandForecastReport }> = ({
  forecast,
}) => {
  return (
    <div className="space-y-5" data-testid="insights-demand-forecast">
      {/* Mandatory Demo Estimate Disclosure */}
      <div className="px-4 py-3 rounded-2xl bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
        <Info className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
        <p>
          <strong className="font-extrabold">Not a Verified Business Forecast — </strong>
          {forecast.disclaimer}
        </p>
      </div>

      {/* Top Forecast KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard
          label="7-Day Expected Res."
          value={forecast.totalExpectedReservations.toLocaleString('en-IN')}
          sublabel="Demo booking estimate"
          icon={<TrendingUp className="h-4 w-4" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Peak Busy Period"
          value={forecast.peakDayLabel}
          sublabel="Highest cover demand"
          icon={<Clock className="h-4 w-4" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Peak Staffing Target"
          value={`${forecast.peakStaffingTotal} Staff`}
          sublabel="Floor + kitchen estimate"
          icon={<Users className="h-4 w-4" />}
          accent="silver"
        />
        <GlassStatCard
          label="Ingredient Shortfalls"
          value={String(
            forecast.ingredientRequirements.filter((i) => i.status !== 'sufficient').length
          )}
          sublabel="Items needing reorder"
          icon={<Package className="h-4 w-4" />}
          accent="mocha"
        />
      </div>

      {/* Charts Row: 7-Day Expected Reservations & Popular Dining Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              7-Day Busy Periods &amp; Expected Reservations (Demo Estimate)
            </h3>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Projected daily guest covers and reservation volume derived from historical mock cycles
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={forecast.dailyForecast}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="forecastCoversGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.12)" />
                <XAxis dataKey="dayLabel" tick={{ fontSize: 11, fill: '#7B695D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#7B695D' }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, fontSize: 12, borderColor: 'rgba(111,78,55,0.2)' }}
                />
                <Area
                  type="monotone"
                  dataKey="projectedCovers"
                  name="Projected Covers (Demo)"
                  stroke="#6F4E37"
                  strokeWidth={2.2}
                  fill="url(#forecastCoversGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="expectedReservations"
                  name="Expected Reservations (Demo)"
                  stroke="#8C73A8"
                  strokeWidth={2}
                  fillOpacity={0}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-5 p-5 space-y-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Popular Dining Hours (Demo Demand Index)
            </h3>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Relative hourly seat pressure from lunch opening through late dinner
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={forecast.popularDiningHours}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.12)" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#7B695D' }} />
                <YAxis tick={{ fontSize: 10, fill: '#7B695D' }} domain={[0, 100]} />
                <Tooltip
                  formatter={(v) => [`${v}% demand index`, 'Hourly Load']}
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                />
                <Bar
                  dataKey="demandIndex"
                  fill="#6F4E37"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Daily Staffing Needs Table */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Daily Staffing &amp; Service Window Estimates (Demo)
          </h3>
          <p className="text-[11px] text-[var(--role-text-muted)]">
            Illustrative floor and kitchen staffing allocation aligned to projected daily covers
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[11px] font-extrabold text-[var(--role-text-muted)]">
                <th className="py-2.5 pr-4">Day</th>
                <th className="py-2.5 pr-4">Busyness</th>
                <th className="py-2.5 pr-4">Peak Window</th>
                <th className="py-2.5 pr-4 text-right">Expected Res.</th>
                <th className="py-2.5 pr-4 text-right">Projected Covers</th>
                <th className="py-2.5 pr-4 text-right">Floor Staff</th>
                <th className="py-2.5 text-right">Kitchen Staff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {forecast.dailyForecast.map((d) => (
                <tr key={d.dayLabel}>
                  <td className="py-2.5 pr-4 font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {d.dayLabel} · {d.dateLabel}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`font-bold ${
                        d.busynessLevel === 'Peak'
                          ? 'text-[#8F352E] dark:text-[#F4ABA4]'
                          : d.busynessLevel === 'High'
                          ? 'text-[#6F4E37] dark:text-[#E6E0F0]'
                          : 'text-[var(--role-text-muted)]'
                      }`}
                    >
                      {d.busynessLevel}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-[var(--role-text-muted)]">{d.peakWindow}</td>
                  <td className="py-2.5 pr-4 text-right font-bold tabular-nums">
                    {d.expectedReservations}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-bold tabular-nums">
                    {d.projectedCovers}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{d.recommendedFloorStaff}</td>
                  <td className="py-2.5 text-right tabular-nums">{d.recommendedKitchenStaff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Menu Demand + Ingredient Requirements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard variant="strong" className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                7-Day Projected Menu Demand (Demo)
              </h3>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Estimated dish portion volume by primary service shift
              </p>
            </div>
            <ChefHat className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {forecast.menuDemand.map((m) => (
              <div key={m.dishName} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {m.dishName}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {m.category} · Peak shift: {m.peakShift}
                  </p>
                </div>
                <span className="font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                  ~{m.projected7DayPortions} portions
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Projected Ingredient Requirements (Demo)
              </h3>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Estimated 7-day consumption vs current inventory stock
              </p>
            </div>
            <Package className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          </div>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {forecast.ingredientRequirements.map((ing) => (
              <div key={ing.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {ing.ingredientName}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                    Stock: {ing.currentStock} {ing.unit} · Est. 7-day need: {ing.estimated7DayNeed}{' '}
                    {ing.unit}
                  </p>
                </div>
                <span
                  className={`text-xs font-extrabold tabular-nums shrink-0 ${
                    ing.status === 'urgent_shortfall'
                      ? 'text-[#8F352E] dark:text-[#F4ABA4]'
                      : ing.status === 'reorder_soon'
                      ? 'text-[#A16B2F] dark:text-[#F2C98A]'
                      : 'text-[#3E6B52] dark:text-[#9FD6B7]'
                  }`}
                >
                  {ing.projectedGap > 0 ? `Order +${ing.projectedGap} ${ing.unit}` : 'Stock Covered'}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

/* ============================================================================
   C. MENU INTELLIGENCE MODULE
   ============================================================================ */
export const MenuIntelligenceModule: React.FC<{ report: MenuIntelligenceReport }> = ({ report }) => {
  const [sortKey, setSortKey] = useState<'ordersCount' | 'priceInr' | 'simulatedRevenueInr' | 'simulatedMarginPct'>('ordersCount');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const sortedItems = useMemo(() => {
    const rows = report.items.map((item) => ({
      ...item,
    }));
    return sortReportRows(rows as unknown as Array<Record<string, string | number | null>>, sortKey, sortDir) as unknown as MenuIntelligenceItem[];
  }, [report.items, sortDir, sortKey]);

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-5" data-testid="insights-menu-intelligence">
      {/* Honest Cost Availability Notice */}
      <div className="px-4 py-3 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/16 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
        <Info className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
        <p>{report.costDisclaimer}</p>
      </div>

      {/* Menu KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassStatCard
          label="Average Menu Item Price"
          value={formatINR(report.averageItemPriceInr)}
          sublabel={`Across ${report.items.length} tracked dishes`}
          icon={<Utensils className="h-4 w-4" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Top Performing Category"
          value={report.popularCategories[0]?.category ?? 'Royal Signature Mains'}
          sublabel={`${report.popularCategories[0]?.sharePct ?? 0}% of demo order share`}
          icon={<Award className="h-4 w-4" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Demo Cost Coverage"
          value={`${report.costCoverageCount} / ${report.items.length} Dishes`}
          sublabel="Remaining items show Cost data unavailable"
          icon={<Info className="h-4 w-4" />}
          accent="silver"
        />
      </div>

      {/* Best vs Low Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard variant="strong" className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Best-Performing Dishes
              </h3>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Highest demo order velocity and guest ratings
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-[#3E6B52] dark:text-[#9FD6B7]" />
          </div>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {report.bestPerformers.map((dish) => (
              <div key={dish.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {dish.name}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {dish.category} · {dish.rating.toFixed(1)}★
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {dish.ordersCount} orders
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {formatINR(dish.simulatedRevenueInr)} sim.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Low-Performing Dishes
              </h3>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Candidates for menu positioning, tasting bundles, or seasonal rotation
              </p>
            </div>
            <TrendingDown className="h-4 w-4 text-[#A16B2F]" />
          </div>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {report.lowPerformers.map((dish) => (
              <div key={dish.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {dish.name}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">{dish.reviewNote}</p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {dish.ordersCount} orders
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {formatINR(dish.priceInr)} menu price
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Sortable Dish Engineering Table */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Complete Menu Engineering Matrix (Sortable Demo Dataset)
          </h3>
          <p className="text-[11px] text-[var(--role-text-muted)]">
            Click any metric header to sort ascending or descending
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" data-testid="menu-intel-table">
            <thead>
              <tr className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[11px] font-extrabold text-[var(--role-text-muted)]">
                <th className="py-2.5 pr-4">Dish &amp; Category</th>
                <th className="py-2.5 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('priceInr')}
                    className="inline-flex items-center gap-1 hover:text-[#6F4E37] cursor-pointer"
                  >
                    Menu Price <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('ordersCount')}
                    className="inline-flex items-center gap-1 hover:text-[#6F4E37] cursor-pointer"
                  >
                    Demo Orders <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('simulatedRevenueInr')}
                    className="inline-flex items-center gap-1 hover:text-[#6F4E37] cursor-pointer"
                  >
                    Sim. Sales <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('simulatedMarginPct')}
                    className="inline-flex items-center gap-1 hover:text-[#6F4E37] cursor-pointer"
                  >
                    Sim. Margin <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5">Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {sortedItems.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-4">
                    <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{item.name}</p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {item.category} · {item.rating.toFixed(1)}★
                    </p>
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums font-semibold">
                    {formatINR(item.priceInr)}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums font-bold">
                    {item.ordersCount}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums font-bold">
                    {formatINR(item.simulatedRevenueInr)}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">
                    {item.simulatedMarginPct !== null && item.demoCostInr !== null ? (
                      <span className="font-bold text-[#3E6B52] dark:text-[#9FD6B7]">
                        {item.simulatedMarginPct}% (demo cost {formatINR(item.demoCostInr)})
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--role-text-muted)] italic">
                        Cost data unavailable
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {item.performanceBand}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Popular Categories + Review Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Popular Menu Categories
          </h3>
          <div className="space-y-3">
            {report.popularCategories.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {cat.category}
                  </span>
                  <span className="tabular-nums text-[var(--role-text-muted)]">
                    {cat.sharePct}% share · Avg {formatINR(cat.avgPriceInr)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6F4E37] dark:bg-[#B59EC9]"
                    style={{ width: `${Math.min(100, cat.sharePct * 1.4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Customer Review Patterns (Aggregated Demo Themes)
          </h3>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {report.reviewPatterns.map((pat) => (
              <div key={pat.theme} className="py-2.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{pat.theme}</span>
                  <span
                    className={`text-[11px] font-extrabold ${
                      pat.sentiment === 'Positive'
                        ? 'text-[#3E6B52] dark:text-[#9FD6B7]'
                        : 'text-[#A16B2F] dark:text-[#F2C98A]'
                    }`}
                  >
                    {pat.sentiment} · {pat.mentions} mentions
                  </span>
                </div>
                <p className="text-[11px] text-[var(--role-text-muted)]">{pat.summary}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

/* ============================================================================
   D. CUSTOMER INTELLIGENCE MODULE (PRIVACY-SAFE AGGREGATES ONLY)
   ============================================================================ */
const TIER_COLORS = ['#B5B0AA', '#9A7459', '#6F4E37', '#8C73A8', '#3B281B'];

export const CustomerIntelligenceModule: React.FC<{ snapshot: CustomerIntelligenceSnapshot }> = ({
  snapshot,
}) => {
  return (
    <div className="space-y-5" data-testid="insights-customer-intelligence">
      {/* Privacy Protection Notice */}
      <div className="px-4 py-3 rounded-2xl bg-[#3E6B52]/10 dark:bg-[#3E6B52]/20 border border-[#3E6B52]/25 flex items-start gap-2.5 text-xs text-[#2C4F3B] dark:text-[#CFE8D9]">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
        <p>{snapshot.privacyNotice}</p>
      </div>

      {/* Top Row: Membership Distribution + Customer Satisfaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-6 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Membership Tier Distribution (Illustrative Demo Cohorts)
            </h3>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Aggregate distribution across RESTORA Explorer through RESTORA Black
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={snapshot.membershipDistribution}
                    dataKey="memberCount"
                    nameKey="tierName"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={74}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {snapshot.membershipDistribution.map((entry, idx) => (
                      <Cell key={entry.tierName} fill={TIER_COLORS[idx % TIER_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              {snapshot.membershipDistribution.map((t, idx) => (
                <div key={t.tierName} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: TIER_COLORS[idx % TIER_COLORS.length] }}
                    />
                    {t.tierName}
                  </span>
                  <span className="tabular-nums text-[var(--role-text-muted)]">
                    {t.memberCount.toLocaleString('en-IN')} ({t.sharePct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Customer Satisfaction &amp; Rating Breakdown
              </h3>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Aggregated across {snapshot.satisfactionBreakdown.totalVerifiedReviews.toLocaleString('en-IN')} demo review entries
              </p>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1 tabular-nums">
                {snapshot.satisfactionBreakdown.overallScore.toFixed(2)}
                <Star className="h-4 w-4 fill-current" />
              </p>
              <p className="text-[10px] text-[var(--role-text-muted)]">
                Food {snapshot.satisfactionBreakdown.foodScore} · Service{' '}
                {snapshot.satisfactionBreakdown.serviceScore} · Ambience{' '}
                {snapshot.satisfactionBreakdown.ambienceScore}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {snapshot.satisfactionBreakdown.starBuckets.map((b) => (
              <div key={b.stars} className="flex items-center gap-3 text-xs">
                <span className="w-8 font-bold tabular-nums">{b.stars}★</span>
                <div className="flex-1 h-2 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6F4E37] dark:bg-[#B59EC9]"
                    style={{ width: `${b.pct}%` }}
                  />
                </div>
                <span className="w-10 text-right tabular-nums text-[var(--role-text-muted)]">
                  {b.pct}%
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Bottom 2x2 Grid: Cuisines, Occasions, Reservation Patterns, Repeat Booking Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Popular Cuisines (Aggregated Share)
          </h3>
          <div className="space-y-3">
            {snapshot.popularCuisines.map((c) => (
              <div key={c.cuisine} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">{c.cuisine}</span>
                  <span className="tabular-nums text-[var(--role-text-muted)]">
                    {c.sharePct}% · {c.growthLabel}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6F4E37]"
                    style={{ width: `${Math.min(100, c.sharePct * 2.2)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Dining Occasions
          </h3>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {snapshot.diningOccasions.map((o) => (
              <div key={o.occasion} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{o.occasion}</span>
                <span className="tabular-nums text-[var(--role-text-muted)]">
                  {o.sharePct}% share · Avg {o.avgPartySize} guests
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Reservation Lead-Time Patterns
          </h3>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {snapshot.reservationPatterns.map((p) => (
              <div key={p.window} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{p.window}</span>
                <span className="tabular-nums text-[var(--role-text-muted)]">
                  {p.sharePct}% of bookings · Avg {p.avgLeadDays}d lead
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Repeat Booking Trends
          </h3>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8 text-xs">
            {snapshot.repeatBookingTrends.map((r) => (
              <div key={r.cohort} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{r.cohort}</p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">{r.visitsRange}</p>
                </div>
                <span className="text-sm font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
                  {r.sharePct}%
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

/* ============================================================================
   F. REPORTS, SORTABLE LEDGER, CSV EXPORT & PRINT-FRIENDLY VIEW
   ============================================================================ */
export interface InsightsReportsModuleProps {
  analytics: BusinessAnalyticsSnapshot;
  forecast: DemoDemandForecastReport;
  menuIntel: MenuIntelligenceReport;
  branches: BranchRecord[];
  onExportSuccess: (datasetLabel: string, rowCount: number) => void;
}

export const InsightsReportsModule: React.FC<InsightsReportsModuleProps> = ({
  analytics,
  forecast,
  menuIntel,
  branches,
  onExportSuccess,
}) => {
  const [datasetKey, setDatasetKey] = useState<InsightsReportDatasetKey>('branches');
  const [sortCol, setSortCol] = useState<string>('dailyRevenueInr');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const datasetConfig = useMemo(() => {
    if (datasetKey === 'summary') {
      const rows = analytics.series.map((pt) => ({
        period: pt.label,
        grossSales: pt.grossSales,
        reservations: pt.reservations,
        utilization: pt.utilization,
      }));
      return {
        label: 'Business Summary Ledger (Demo)',
        columns: [
          { key: 'period', label: 'Period Bucket', numeric: false },
          { key: 'grossSales', label: 'Simulated Gross Sales (INR)', numeric: true },
          { key: 'reservations', label: 'Reservations', numeric: true },
          { key: 'utilization', label: 'Table Utilization (%)', numeric: true },
        ],
        rows: sortReportRows(rows, sortCol in rows[0] ? (sortCol as keyof typeof rows[0]) : 'grossSales', sortDir),
      };
    }

    if (datasetKey === 'menu') {
      const rows = menuIntel.items.map((item) => ({
        dish: item.name,
        category: item.category,
        priceInr: item.priceInr,
        ordersCount: item.ordersCount,
        simulatedRevenueInr: item.simulatedRevenueInr,
        simulatedMarginPct: item.simulatedMarginPct,
      }));
      return {
        label: 'Menu Performance Dataset (Demo)',
        columns: [
          { key: 'dish', label: 'Dish Name', numeric: false },
          { key: 'category', label: 'Category', numeric: false },
          { key: 'priceInr', label: 'Price (INR)', numeric: true },
          { key: 'ordersCount', label: 'Demo Orders', numeric: true },
          { key: 'simulatedRevenueInr', label: 'Sim. Sales (INR)', numeric: true },
          { key: 'simulatedMarginPct', label: 'Sim. Margin (%)', numeric: true },
        ],
        rows: sortReportRows(rows, sortCol in (rows[0] ?? {}) ? (sortCol as keyof typeof rows[0]) : 'ordersCount', sortDir),
      };
    }

    if (datasetKey === 'forecast') {
      const rows = forecast.dailyForecast.map((d) => ({
        day: `${d.dayLabel} (${d.dateLabel})`,
        busyness: d.busynessLevel,
        expectedReservations: d.expectedReservations,
        projectedCovers: d.projectedCovers,
        staffTotal: d.recommendedFloorStaff + d.recommendedKitchenStaff,
      }));
      return {
        label: '7-Day Demand Forecast Estimates (Demo)',
        columns: [
          { key: 'day', label: 'Day', numeric: false },
          { key: 'busyness', label: 'Busyness Level', numeric: false },
          { key: 'expectedReservations', label: 'Expected Reservations', numeric: true },
          { key: 'projectedCovers', label: 'Projected Covers', numeric: true },
          { key: 'staffTotal', label: 'Est. Total Staff', numeric: true },
        ],
        rows: sortReportRows(rows, sortCol in rows[0] ? (sortCol as keyof typeof rows[0]) : 'projectedCovers', sortDir),
      };
    }

    // default: branches
    const rows = branches.map((b) => ({
      branch: b.name,
      city: b.city,
      occupancyPct: Math.round((b.activeTables / Math.max(1, b.totalTables)) * 100),
      dailyCovers: b.dailyCovers,
      dailyRevenueInr: b.dailyRevenueInr,
      staffOnDuty: b.staffOnDuty,
    }));
    return {
      label: 'Multi-Branch Comparison Ledger (Demo)',
      columns: [
        { key: 'branch', label: 'Branch / Property', numeric: false },
        { key: 'city', label: 'City', numeric: false },
        { key: 'occupancyPct', label: 'Occupancy (%)', numeric: true },
        { key: 'dailyCovers', label: 'Daily Covers', numeric: true },
        { key: 'dailyRevenueInr', label: 'Simulated Daily Sales (INR)', numeric: true },
        { key: 'staffOnDuty', label: 'Staff On Duty', numeric: true },
      ],
      rows: sortReportRows(rows, sortCol in (rows[0] ?? {}) ? (sortCol as keyof typeof rows[0]) : 'dailyRevenueInr', sortDir),
    };
  }, [analytics.series, branches, datasetKey, forecast.dailyForecast, menuIntel.items, sortCol, sortDir]);

  const handleSort = (key: string) => {
    if (sortCol === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortCol(key);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    const headers = datasetConfig.columns.map((c) => c.label);
    const bodyRows = datasetConfig.rows.map((r) =>
      datasetConfig.columns.map((c) => {
        const val = (r as Record<string, string | number | null>)[c.key];
        return val === null ? 'Cost data unavailable' : val;
      })
    );
    const csvContent = serializeDemoReportCsv(headers, bodyRows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `restora-insights-${datasetKey}-demo.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onExportSuccess(datasetConfig.label, datasetConfig.rows.length);
  };

  return (
    <div className="space-y-5" data-testid="insights-reports-module">
      {/* Dataset Selector & Export / Print Controls */}
      <GlassCard variant="strong" className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Interactive Reports, CSV Export &amp; Print-Friendly Summary
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Scope: {analytics.branchLabel} · Window: {analytics.periodLabel} · Simulated Demo Datasets
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <CrystalPrimaryButton
              size="sm"
              data-testid="reports-export-csv-btn"
              onClick={handleExportCsv}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Export CSV
            </CrystalPrimaryButton>
            <CrystalSecondaryButton
              size="sm"
              data-testid="reports-print-btn"
              onClick={() => window.print()}
              leftIcon={<Printer className="h-3.5 w-3.5" />}
            >
              Print Report
            </CrystalSecondaryButton>
          </div>
        </div>

        {/* Dataset Switcher Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 no-print">
          {(
            [
              { id: 'branches', label: 'Branch Comparison' },
              { id: 'summary', label: 'Business Summary' },
              { id: 'menu', label: 'Menu Performance' },
              { id: 'forecast', label: '7-Day Demo Forecast' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDatasetKey(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                datasetKey === item.id
                  ? 'bg-[#6F4E37] text-white'
                  : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Sortable Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" data-testid="reports-sortable-table">
            <thead>
              <tr className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[11px] font-extrabold text-[var(--role-text-muted)]">
                {datasetConfig.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2.5 pr-4 ${col.numeric ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#6F4E37] dark:hover:text-white cursor-pointer"
                    >
                      <span>{col.label}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {datasetConfig.rows.map((row, idx) => (
                <tr key={idx}>
                  {datasetConfig.columns.map((col) => {
                    const val = (row as Record<string, string | number | null>)[col.key];
                    const formatted =
                      val === null
                        ? 'Cost data unavailable'
                        : col.key.toLowerCase().includes('revenue') ||
                          col.key.toLowerCase().includes('sales') ||
                          col.key === 'priceInr'
                        ? formatINR(Number(val))
                        : col.key.toLowerCase().includes('pct') || col.key === 'utilization'
                        ? `${val}%`
                        : String(val);

                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 pr-4 ${
                          col.numeric ? 'text-right tabular-nums font-semibold' : 'font-bold'
                        }`}
                      >
                        {formatted}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-[var(--role-text-muted)] pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <span>
            All exported CSV files and printed reports reflect local mock demo datasets and are clearly labeled as simulated figures.
          </span>
        </p>
      </GlassCard>
    </div>
  );
};
