import React from 'react';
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
import { BarChart3, DollarSign, ShoppingBag, Table2, UtensilsCrossed } from 'lucide-react';
import { Card, EmptyState, Skeleton } from '../ui';
import type { AnalyticsBundle } from '../../services/portalService';

interface RestaurantAnalyticsChartsProps {
  analytics: AnalyticsBundle | null;
  loading: boolean;
  rangeDays: 7 | 30 | 90;
  onRangeChange: (days: 7 | 30 | 90) => void;
}

const TABLE_STATUS_COLORS: Record<string, string> = {
  available: '#287A61',
  occupied: '#F05A45',
  reserved: '#D97706',
  inactive: '#9CA3AF',
};

const ORDER_STATUS_COLOR = '#171717';

export const RestaurantAnalyticsCharts: React.FC<RestaurantAnalyticsChartsProps> = ({
  analytics,
  loading,
  rangeDays,
  onRangeChange,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#171717]">Live Performance Analytics</h2>
          <p className="text-xs text-[#171717]/60 mt-0.5">
            Computed directly from Supabase reservations, tables, menu orders, and verified paid records.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-[#171717]/10 p-1">
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => onRangeChange(days)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                rangeDays === days
                  ? 'bg-[#171717] text-white'
                  : 'text-[#171717]/65 hover:text-[#171717]'
              }`}
            >
              {days === 7 ? 'Daily (7d)' : days === 30 ? 'Weekly (30d)' : 'Monthly (90d)'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Skeleton className="h-72 w-full" rounded="2xl" />
          <Skeleton className="h-72 w-full" rounded="2xl" />
          <Skeleton className="h-72 w-full" rounded="2xl" />
          <Skeleton className="h-72 w-full" rounded="2xl" />
        </div>
      ) : !analytics ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6 text-[#171717]/40" />}
          title="No analytics data available"
          description="Select an active restaurant to view real-time reservation and dining trends."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Reservations Trend */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Reservations & Guest Volume</h3>
                <p className="text-xs text-[#171717]/55">Bookings and covers over the last {rangeDays} days</p>
              </div>
              <BarChart3 className="h-4 w-4 text-[#F05A45]" aria-hidden="true" />
            </div>

            {analytics.reservationsByDate.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[#171717]/50 bg-[#F5F3EF]/60 rounded-xl">
                No reservations recorded in the last {rangeDays} days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.reservationsByDate}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#17171715" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#17171799' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#17171799' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(23,23,23,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Reservations"
                      stroke="#F05A45"
                      fill="#F05A4525"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="guests"
                      name="Guests"
                      stroke="#287A61"
                      fill="#287A6120"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Popular Menu Items */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Popular Menu Items</h3>
                <p className="text-xs text-[#171717]/55">Top dishes ordered via QR menus</p>
              </div>
              <UtensilsCrossed className="h-4 w-4 text-[#287A61]" aria-hidden="true" />
            </div>

            {analytics.popularItems.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[#171717]/50 bg-[#F5F3EF]/60 rounded-xl">
                No menu orders recorded in the last {rangeDays} days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.popularItems} layout="vertical" margin={{ left: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#17171715" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#17171799' }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: '#171717' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(23,23,23,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="quantity" name="Qty Ordered" fill="#287A61" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Table Utilization */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Table Utilization Snapshot</h3>
                <p className="text-xs text-[#171717]/55">Current active floor breakdown</p>
              </div>
              <Table2 className="h-4 w-4 text-[#171717]/60" aria-hidden="true" />
            </div>

            {analytics.tableUtilization.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[#171717]/50 bg-[#F5F3EF]/60 rounded-xl">
                No active dining tables configured yet.
              </div>
            ) : (
              <div className="h-56 w-full flex items-center gap-4">
                <div className="flex-1 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.tableUtilization}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={45}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {analytics.tableUtilization.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={TABLE_STATUS_COLORS[entry.status] ?? '#171717'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 pr-4">
                  {analytics.tableUtilization.map((entry) => (
                    <div key={entry.status} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: TABLE_STATUS_COLORS[entry.status] ?? '#171717' }}
                      />
                      <span className="capitalize text-[#171717]/75">{entry.status}</span>
                      <span className="font-bold text-[#171717] tabular-nums ml-auto pl-2">
                        {entry.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Order Status Distribution */}
          <Card padding="md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Order Status Distribution</h3>
                <p className="text-xs text-[#171717]/55">Kitchen and table order pipeline</p>
              </div>
              <ShoppingBag className="h-4 w-4 text-[#F05A45]" aria-hidden="true" />
            </div>

            {analytics.orderStats.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-[#171717]/50 bg-[#F5F3EF]/60 rounded-xl">
                No table orders recorded in the last {rangeDays} days.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.orderStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#17171715" />
                    <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#17171799' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#17171799' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(23,23,23,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Orders" fill={ORDER_STATUS_COLOR} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Verified Paid Revenue Trend (ONLY shown when real payment_status = 'paid' records exist) */}
          <Card padding="md" className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#171717]">Verified Paid Revenue Trend</h3>
                <p className="text-xs text-[#171717]/55">
                  Aggregated strictly from orders with real recorded payment status (&ldquo;paid&rdquo;).
                </p>
              </div>
              <DollarSign className="h-4 w-4 text-[#287A61]" aria-hidden="true" />
            </div>

            {!analytics.hasRealPaidData || analytics.paidRevenueTrend.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#F5F3EF] text-center">
                <p className="text-sm font-semibold text-[#171717]">No verified paid orders yet</p>
                <p className="text-xs text-[#171717]/60 mt-1 max-w-lg mx-auto">
                  RESTORA never fabricates or estimates revenue. Once orders are settled through a real payment integration and marked paid in PostgreSQL, daily revenue trends appear here automatically.
                </p>
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.paidRevenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#17171715" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#17171799' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#17171799' }} />
                    <Tooltip
                      formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Paid Revenue']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid rgba(23,23,23,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenueDollars"
                      name="Paid Revenue ($)"
                      stroke="#287A61"
                      fill="#287A6128"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
