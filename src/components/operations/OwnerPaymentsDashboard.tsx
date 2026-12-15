import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
  CheckCircle2,
  Clock,
  CreditCard,
  Receipt,
  RotateCcw,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassStatCard,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
} from '../crystal';
import {
  PaymentStatusBadge,
  TransactionReceiptModal,
} from '../profile/TransactionReceiptModal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import {
  computeOwnerPaymentAnalytics,
  filterAndSortPayments,
  PAYMENT_CATEGORY_LABELS,
  type DemoPaymentRecord,
  type DemoPaymentStatus,
} from '../../services/payments/paymentRules';

export const OwnerPaymentsDashboard: React.FC = () => {
  const { toast } = useToast();
  const { payments, updateDemoPaymentStatus } = useCustomerPayments();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DemoPaymentStatus | 'all'>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<DemoPaymentRecord | null>(null);

  const dateScopedPayments = useMemo(() => {
    return payments.filter((p) => {
      const day = p.createdAt.slice(0, 10);
      if (startDate && day < startDate) return false;
      if (endDate && day > endDate) return false;
      return true;
    });
  }, [endDate, payments, startDate]);

  const analytics = useMemo(
    () =>
      computeOwnerPaymentAnalytics(payments, {
        start: startDate || undefined,
        end: endDate || undefined,
      }),
    [endDate, payments, startDate]
  );

  const visibleTransactions = useMemo(
    () =>
      filterAndSortPayments(dateScopedPayments, {
        query,
        status: statusFilter,
        sortBy: 'newest',
      }),
    [dateScopedPayments, query, statusFilter]
  );

  const handleDemoRefund = (payment: DemoPaymentRecord) => {
    updateDemoPaymentStatus(
      payment.id,
      'refunded_demo',
      `Demo refund initiated from Owner Payments Dashboard on ${new Date().toLocaleDateString('en-IN')}`
    );
    toast({
      title: `Demo refund processed · ${payment.demoTransactionReference}`,
      description: `${formatINR(payment.amount)} marked Refunded (Demo) across all portals.`,
      variant: 'info',
    });
  };

  const handleMarkCollected = (payment: DemoPaymentRecord) => {
    updateDemoPaymentStatus(
      payment.id,
      'paid_demo',
      `Marked collected from Owner Payments Dashboard on ${new Date().toLocaleDateString('en-IN')}`
    );
    toast({
      title: `Marked Paid (Demo) · ${payment.demoTransactionReference}`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6" data-testid="owner-payments-dashboard">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            RESTORA Payments 1.0 · Venue Treasury (Simulated)
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Owner Payments &amp; Settlement Analytics
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Live sync with customer checkout and floor staff cash settlements. All figures are
            simulated frontend demonstrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <LiquidGlassDatePicker
              ariaLabel="Start date filter"
              size="sm"
              compact
              placeholder="From date"
              value={startDate}
              onChange={setStartDate}
            />
          </div>
          <div className="w-40">
            <LiquidGlassDatePicker
              ariaLabel="End date filter"
              size="sm"
              compact
              placeholder="To date"
              value={endDate}
              onChange={setEndDate}
            />
          </div>
          {(startDate || endDate) && (
            <CrystalSecondaryButton
              size="sm"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Clear Dates
            </CrystalSecondaryButton>
          )}
        </div>
      </div>

      {/* 5 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <GlassStatCard
          label="Demo Collections"
          numericValue={analytics.totalDemoCollectionsInr}
          prefix="₹"
          formatIndian
          sublabel={`${analytics.paidCount} paid`}
          icon={<Wallet className="h-5 w-5" />}
          accent="mocha"
          data-testid="owner-kpi-collections"
        />
        <GlassStatCard
          label="Pending Payments"
          numericValue={analytics.pendingCount}
          sublabel={formatINR(analytics.pendingAmountInr)}
          icon={<Clock className="h-5 w-5" />}
          accent="lavender"
          data-testid="owner-kpi-pending"
        />
        <GlassStatCard
          label="Paid (Demo)"
          numericValue={analytics.paidCount}
          sublabel="Settled bills"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="silver"
        />
        <GlassStatCard
          label="Failed (Demo)"
          numericValue={analytics.failedCount}
          sublabel="Simulated timeouts"
          icon={<XCircle className="h-5 w-5" />}
          accent="silver"
        />
        <GlassStatCard
          label="Refunded (Demo)"
          numericValue={analytics.refundedCount}
          sublabel={formatINR(analytics.refundedAmountInr)}
          icon={<RotateCcw className="h-5 w-5" />}
          accent="lavender"
          data-testid="owner-kpi-refunded"
        />
      </div>

      {/* Charts Row: Daily Collections Trend + Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Daily Demo Collections Trend (INR)
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Aggregated simulated revenue across completed dining transactions
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.dailyCollections}>
                <defs>
                  <linearGradient id="ownerPaymentsMocha" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.48} />
                    <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
                <XAxis dataKey="date" stroke="#6F4E37" fontSize={12} />
                <YAxis stroke="#6F4E37" fontSize={12} />
                <Tooltip
                  formatter={(value) => [formatINR(Number(value ?? 0)), 'Collections (Demo)']}
                />
                <Area
                  type="monotone"
                  dataKey="amountInr"
                  stroke="#6F4E37"
                  strokeWidth={2.5}
                  fill="url(#ownerPaymentsMocha)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard variant="lavender" className="lg:col-span-5 p-6 space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Payment Method Distribution
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Share by payment rail (UPI, Cards, Net Banking, Wallets, Cash/Other)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.methodDistribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={76}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {analytics.methodDistribution.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 text-xs">
              {analytics.methodDistribution.map((entry) => (
                <div key={entry.category} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <span className="font-mono font-extrabold text-[var(--role-text-muted)] shrink-0">
                    {entry.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Recent Transactions Ledger with Demo Refund & Receipt Actions */}
      <GlassCard variant="strong" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Recent Transactions Ledger
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Showing {visibleTransactions.length} transactions · Trigger demo refunds or preview
              receipts
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <GlassInput
                aria-label="Search owner transactions"
                placeholder="Search ref, guest, method..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-44">
              <LiquidGlassSelect
                ariaLabel="Filter owner transactions by status"
                size="sm"
                value={statusFilter}
                onChange={(v) => setStatusFilter(v as DemoPaymentStatus | 'all')}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'paid_demo', label: 'Paid (Demo)' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'partially_paid_demo', label: 'Partially Paid' },
                  { value: 'refunded_demo', label: 'Refunded (Demo)' },
                  { value: 'failed_demo', label: 'Failed (Demo)' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2.5" data-testid="owner-transactions-list">
          {visibleTransactions.map((tx) => (
            <div
              key={tx.id}
              className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {tx.demoTransactionReference}
                  </span>
                  <PaymentStatusBadge status={tx.status} />
                </div>
                <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {tx.customerName} · {tx.restaurantName}
                  {tx.tableNumber ? ` · Table ${tx.tableNumber}` : ''}
                </p>
                <p className="text-xs text-[var(--role-text-muted)]">
                  {tx.provider} ({PAYMENT_CATEGORY_LABELS[tx.paymentMethod]}) ·{' '}
                  {new Date(tx.createdAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums mr-1">
                  {formatINR(tx.amount)}
                </span>

                {tx.status === 'pending' && (
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                    onClick={() => handleMarkCollected(tx)}
                  >
                    Mark Paid
                  </CrystalSecondaryButton>
                )}

                {(tx.status === 'paid_demo' || tx.status === 'partially_paid_demo') && (
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => handleDemoRefund(tx)}
                    data-testid={`owner-refund-btn-${tx.id}`}
                  >
                    Refund (Demo)
                  </CrystalSecondaryButton>
                )}

                <CrystalSecondaryButton
                  size="sm"
                  leftIcon={<Receipt className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedReceipt(tx)}
                >
                  Receipt
                </CrystalSecondaryButton>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <TransactionReceiptModal
        payment={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
};
