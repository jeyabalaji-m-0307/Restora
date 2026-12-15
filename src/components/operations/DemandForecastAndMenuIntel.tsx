import React, { useMemo } from 'react';
import { Flame, Sparkles, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GlassCard, GlassStatCard } from '../crystal';
import { DEMO_MENU_ITEMS, formatINR } from '../../data/indianDemoData';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { computeDemandForecast } from '../../services/restora3/restora3Rules';

export const DemandForecastAndMenuIntel: React.FC = () => {
  const { branches } = useRestora3Ecosystem();
  const forecast = useMemo(() => computeDemandForecast(branches), [branches]);

  const weeklyCovers = forecast.reduce((s, d) => s + d.projectedCovers, 0);
  const weeklyRevenue = forecast.reduce((s, d) => s + d.projectedRevenueInr, 0);
  const peakDay = [...forecast].sort((a, b) => b.projectedCovers - a.projectedCovers)[0];

  const menuIntel = useMemo(
    () =>
      DEMO_MENU_ITEMS.slice(0, 6).map((item, idx) => {
        const priceInr = Math.round(item.price_cents / 100);
        const weeklyOrders = [148, 126, 118, 94, 82, 61][idx] ?? 70;
        const marginPct = [74, 68, 79, 71, 64, 76][idx] ?? 70;
        const quadrant =
          weeklyOrders >= 110 && marginPct >= 70
            ? 'Star Performer'
            : marginPct >= 72
            ? 'High Margin Gem'
            : weeklyOrders >= 110
            ? 'Popular Workhorse'
            : 'Promote in Pairings';
        return {
          id: item.id,
          name: item.name,
          priceInr,
          weeklyOrders,
          marginPct,
          quadrant,
        };
      }),
    []
  );

  return (
    <div className="space-y-6" data-testid="demand-forecast-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Simulated Predictive Hospitality Intelligence
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Demand Forecasting &amp; Menu Performance
          </h2>
        </div>
        <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#E6E0F0]/85 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
          Frontend Simulated Model
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard
          label="7-Day Projected Covers"
          value={String(weeklyCovers)}
          sublabel="Across active branches"
          icon={<Users className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="7-Day Projected Revenue"
          value={formatINR(weeklyRevenue)}
          sublabel="Simulated demand curve"
          icon={<TrendingUp className="h-5 w-5" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Peak Service Day"
          value={`${peakDay?.dayLabel ?? 'Sat'} · ${peakDay?.projectedCovers ?? 0}`}
          sublabel={peakDay?.peakWindow ?? '19:00 – 22:45'}
          icon={<Flame className="h-5 w-5" />}
          accent="silver"
        />
        <GlassStatCard
          label="Peak Staffing Target"
          value={`${peakDay?.recommendedStaff ?? 14} Staff`}
          sublabel="Recommended floor + kitchen"
          accent="mocha"
        />
      </div>

      {/* 7-Day Forecast Area Chart */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          7-Day Simulated Guest Covers Projection
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecast} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
              <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(val) => [`${Number(val ?? 0)} covers`, 'Projected Covers']}
                contentStyle={{
                  borderRadius: 14,
                  border: '1px solid rgba(111,78,55,0.2)',
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  color: '#2C1E15',
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="projectedCovers"
                stroke="#6F4E37"
                strokeWidth={2.5}
                fill="rgba(111, 78, 55, 0.22)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2">
          {forecast.map((d) => (
            <div
              key={d.dayLabel}
              className="p-2.5 rounded-xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 text-center text-[11px]"
            >
              <p className="font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                {d.dayLabel} · {d.dateLabel}
              </p>
              <p className="font-extrabold text-sm tabular-nums mt-0.5">{d.projectedCovers}</p>
              <p className="text-[10px] text-[var(--role-text-muted)]">
                {d.recommendedStaff} staff
              </p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Menu Performance Intelligence Matrix */}
      <GlassCard variant="strong" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#6F4E37]/12 dark:border-white/10">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Menu Engineering &amp; Dish Margin Intelligence (Demo)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#E6E0F0]/45 dark:bg-white/5 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
              <tr>
                <th className="px-4 py-3">Dish</th>
                <th className="px-4 py-3">Menu Price</th>
                <th className="px-4 py-3">Weekly Orders</th>
                <th className="px-4 py-3">Est. Gross Margin</th>
                <th className="px-4 py-3">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {menuIntel.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold">
                    {formatINR(row.priceInr)}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-bold">{row.weeklyOrders}</td>
                  <td className="px-4 py-3 tabular-nums font-bold text-emerald-700 dark:text-emerald-300">
                    {row.marginPct}%
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]">
                      {row.quadrant}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};
