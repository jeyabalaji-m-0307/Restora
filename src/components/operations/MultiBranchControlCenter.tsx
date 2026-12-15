import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  MapPin,
  Package,
  Plus,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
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
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassStatCard,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import {
  useRestora3Ecosystem,
  type BranchRecord,
} from '../../hooks/useRestora3Ecosystem';
import {
  buildBranchReservationTrends,
  getBranchInventoryAlerts,
} from '../../services/globalNetwork/globalNetworkRules';
import { buildBranchOperationsSnapshot } from '../../services/operations/operationsCommandRules';

interface MultiBranchControlCenterProps {
  mode?: 'owner' | 'admin';
}

interface BranchCustomDish {
  name: string;
  category: string;
  priceInr: number;
  availability: string;
}

export const MultiBranchControlCenter: React.FC<MultiBranchControlCenterProps> = ({
  mode = 'owner',
}) => {
  const { toast } = useToast();
  const { inventoryItems } = useRestoraEcosystem();
  const { branches, updateBranchStatus, addBranch } = useRestora3Ecosystem();
  const [selectedBranchId, setSelectedBranchId] = useState<string>(branches[0]?.id ?? '');
  const [branchTab, setBranchTab] = useState<
    'dashboard' | 'reservations' | 'menu' | 'staff' | 'inventory' | 'performance'
  >('dashboard');
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [managerName, setManagerName] = useState('');
  const [totalTables, setTotalTables] = useState('16');

  // Branch-scoped interactive menu management state (local demo)
  const [pausedDishKeys, setPausedDishKeys] = useState<Record<string, boolean>>({});
  const [customDishesByBranch, setCustomDishesByBranch] = useState<
    Record<string, BranchCustomDish[]>
  >({});
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('1450');

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? branches[0] ?? null,
    [branches, selectedBranchId]
  );

  const selectedSnapshot = useMemo(
    () => (selectedBranch ? buildBranchOperationsSnapshot(selectedBranch) : null),
    [selectedBranch]
  );

  const reservationTrends = useMemo(
    () => (selectedBranch ? buildBranchReservationTrends(selectedBranch) : []),
    [selectedBranch]
  );

  const branchInventoryAlerts = useMemo(
    () => (selectedBranch ? getBranchInventoryAlerts(selectedBranch, inventoryItems) : []),
    [selectedBranch, inventoryItems]
  );

  const urgentAlertCount = useMemo(
    () => branchInventoryAlerts.filter((a) => a.severity !== 'healthy').length,
    [branchInventoryAlerts]
  );

  const mergedBranchMenu = useMemo(() => {
    if (!selectedSnapshot) return [];
    const custom = customDishesByBranch[selectedSnapshot.branch.id] ?? [];
    return [...selectedSnapshot.signatureMenu, ...custom];
  }, [selectedSnapshot, customDishesByBranch]);

  const handleToggleDishAvailability = (branchId: string, dishName: string) => {
    const key = `${branchId}::${dishName}`;
    const nextPaused = !pausedDishKeys[key];
    setPausedDishKeys((prev) => ({ ...prev, [key]: nextPaused }));
    toast({
      title: `${dishName} ${nextPaused ? 'paused' : 'enabled'} for branch`,
      description: 'Branch-level mock menu availability updated.',
      variant: 'info',
    });
  };

  const handleAddBranchDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch || !newDishName.trim()) return;
    const price = Math.max(250, Number(newDishPrice) || 1250);
    setCustomDishesByBranch((prev) => ({
      ...prev,
      [selectedBranch.id]: [
        ...(prev[selectedBranch.id] ?? []),
        {
          name: newDishName.trim(),
          category: 'Branch Seasonal Special',
          priceInr: price,
          availability: 'Available',
        },
      ],
    }));
    toast({
      title: `Added ${newDishName.trim()} to ${selectedBranch.name}`,
      variant: 'success',
    });
    setNewDishName('');
  };

  const totals = useMemo(() => {
    const revenue = branches.reduce((s, b) => s + b.dailyRevenueInr, 0);
    const covers = branches.reduce((s, b) => s + b.dailyCovers, 0);
    const activeTables = branches.reduce((s, b) => s + b.activeTables, 0);
    const allTables = branches.reduce((s, b) => s + b.totalTables, 0) || 1;
    const incidents = branches.reduce((s, b) => s + b.openIncidents, 0);
    return {
      revenue,
      covers,
      occupancyPct: Math.round((activeTables / allTables) * 100),
      incidents,
    };
  }, [branches]);

  const chartData = useMemo(
    () =>
      branches.map((b) => ({
        branch: b.city,
        revenueK: Math.round(b.dailyRevenueInr / 1000),
        covers: b.dailyCovers,
      })),
    [branches]
  );

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !managerName.trim()) return;
    const cap = Math.max(6, Number(totalTables) || 14);
    addBranch({
      name: name.trim(),
      city: city.trim(),
      managerName: managerName.trim(),
      status: 'open',
      activeTables: Math.round(cap * 0.5),
      totalTables: cap,
      dailyRevenueInr: 95000,
      dailyCovers: 68,
      staffOnDuty: 10,
      avgRating: 4.8,
      openIncidents: 0,
    });
    toast({ title: `Added branch ${name.trim()}`, variant: 'success' });
    setName('');
    setManagerName('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-5" data-testid="multi-branch-center">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            {mode === 'admin' ? 'Platform Network Oversight' : 'Multi-Property Hospitality Operations'}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Multi-Branch Control Center
          </h2>
        </div>
        <CrystalPrimaryButton
          size="sm"
          onClick={() => setAddOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Register Branch
        </CrystalPrimaryButton>
      </div>

      {/* Network KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <GlassStatCard
          label="Active Properties"
          value={String(branches.length)}
          sublabel="Local shared mock branches"
          icon={<Building2 className="h-4 w-4" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Daily Network Revenue"
          value={formatINR(totals.revenue)}
          sublabel={`${totals.covers} total covers`}
          icon={<TrendingUp className="h-4 w-4" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Avg Occupancy"
          value={`${totals.occupancyPct}%`}
          sublabel="Across all dining floors"
          icon={<Users className="h-4 w-4" />}
          accent="silver"
        />
        <GlassStatCard
          label="Open Incidents"
          value={String(totals.incidents)}
          sublabel="Escalated to operations"
          icon={<AlertTriangle className="h-4 w-4" />}
          accent="mocha"
        />
      </div>

      {/* Branch-Specific Workspace Selector & Drill-Down */}
      {selectedSnapshot && (
        <GlassCard
          variant="strong"
          className="p-5 space-y-4 border border-[#6F4E37]/20 dark:border-white/14"
          data-testid="branch-drilldown-workspace"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
                Branch-Specific Operations Inspector
              </p>
              <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {selectedSnapshot.branch.name} · {selectedSnapshot.branch.city}
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                Lead: {selectedSnapshot.branch.managerName} · {selectedSnapshot.branch.activeTables}/
                {selectedSnapshot.branch.totalTables} tables active ({selectedSnapshot.occupancyPct}%)
              </p>
            </div>
            <div className="w-full sm:w-72">
              <LiquidGlassSelect
                ariaLabel="Select Property Branch"
                size="sm"
                value={selectedSnapshot.branch.id}
                onChange={setSelectedBranchId}
                options={branches.map((b) => ({
                  value: b.id,
                  label: `${b.name} (${b.city})`,
                  badge: b.status.toUpperCase(),
                }))}
              />
            </div>
          </div>

          <div className="max-w-full overflow-x-auto pb-0.5">
            <LiquidGlassTabs
              layoutGroupId="branch-drilldown-tabs"
              size="sm"
              activeId={branchTab}
              onChange={(id) =>
                setBranchTab(
                  id as
                    | 'dashboard'
                    | 'reservations'
                    | 'menu'
                    | 'staff'
                    | 'inventory'
                    | 'performance'
                )
              }
              tabs={[
                { id: 'dashboard', label: 'Branch Dashboard', icon: <Building2 className="h-3.5 w-3.5" /> },
                {
                  id: 'reservations',
                  label: 'Reservations & Trends',
                  icon: <CalendarCheck className="h-3.5 w-3.5" />,
                  count: selectedSnapshot.reservations.length,
                },
                {
                  id: 'menu',
                  label: 'Manage Menu',
                  icon: <BookOpen className="h-3.5 w-3.5" />,
                  count: mergedBranchMenu.length,
                },
                {
                  id: 'staff',
                  label: 'Staff Assignments',
                  icon: <Users className="h-3.5 w-3.5" />,
                  count: selectedSnapshot.staffRoster.length,
                },
                {
                  id: 'inventory',
                  label: 'Inventory Alerts',
                  icon: <Package className="h-3.5 w-3.5" />,
                  count: urgentAlertCount,
                },
                {
                  id: 'performance',
                  label: 'Performance',
                  icon: <BarChart3 className="h-3.5 w-3.5" />,
                },
              ]}
            />
          </div>

          {branchTab === 'dashboard' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14">
                <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                  Daily Revenue (Mock)
                </p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {formatINR(selectedSnapshot.branch.dailyRevenueInr)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14">
                <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                  Average Guest Check
                </p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {formatINR(selectedSnapshot.avgCheckInr)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14">
                <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                  Staff On Shift
                </p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {selectedSnapshot.branch.staffOnDuty} team members
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14">
                <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                  Guest Rating
                </p>
                <p className="text-base font-extrabold tabular-nums mt-0.5">
                  {selectedSnapshot.branch.avgRating.toFixed(1)} ★
                </p>
              </div>
            </div>
          )}

          {branchTab === 'reservations' && (
            <div className="space-y-4">
              {/* 7-Day Branch Reservation Trends Chart */}
              <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    7-Day Reservation &amp; Covers Trend · {selectedSnapshot.branch.name} (Mock Data)
                  </p>
                  <span className="text-[11px] text-[var(--role-text-muted)]">
                    Peak evening volume: Saturday
                  </span>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={reservationTrends}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.12)" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid rgba(111,78,55,0.2)',
                          backgroundColor: 'rgba(255,255,255,0.96)',
                          color: '#2C1E15',
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="covers"
                        name="Covers"
                        stroke="#6F4E37"
                        fill="rgba(111,78,55,0.18)"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="reservations"
                        name="Reservations"
                        stroke="#7D6B9E"
                        fill="rgba(230,224,240,0.5)"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                    <tr>
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 px-3">Guest</th>
                      <th className="py-2 px-3">Time &amp; Party</th>
                      <th className="py-2 px-3">Dining Zone</th>
                      <th className="py-2 pl-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                    {selectedSnapshot.reservations.map((r) => (
                      <tr key={r.code}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                          {r.code}
                        </td>
                        <td className="py-2.5 px-3 font-bold">{r.guestName}</td>
                        <td className="py-2.5 px-3 tabular-nums">
                          {r.time} · {r.partySize} guests
                        </td>
                        <td className="py-2.5 px-3">{r.zone}</td>
                        <td className="py-2.5 pl-3 text-right">
                          <span className="px-2 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase">
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {branchTab === 'menu' && (
            <div className="space-y-4" data-testid="branch-menu-manager">
              <form
                onSubmit={handleAddBranchDish}
                className="p-3.5 rounded-2xl bg-[#E6E0F0]/45 dark:bg-white/6 border border-[#6F4E37]/14 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end"
              >
                <div className="flex-1">
                  <GlassInput
                    label="Add Branch-Specific Dish (Demo)"
                    placeholder="e.g., Monsoon Truffle Kulcha"
                    value={newDishName}
                    onChange={(e) => setNewDishName(e.target.value)}
                  />
                </div>
                <div className="w-full sm:w-36">
                  <GlassInput
                    label="Price (INR)"
                    type="number"
                    min={250}
                    value={newDishPrice}
                    onChange={(e) => setNewDishPrice(e.target.value)}
                  />
                </div>
                <CrystalPrimaryButton size="sm" type="submit" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Add to Branch
                </CrystalPrimaryButton>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mergedBranchMenu.map((dish) => {
                  const key = `${selectedSnapshot.branch.id}::${dish.name}`;
                  const isPaused = Boolean(pausedDishKeys[key]);
                  return (
                    <div
                      key={dish.name}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-colors ${
                        isPaused
                          ? 'bg-neutral-100/80 dark:bg-white/3 border-[#6F4E37]/10 opacity-75'
                          : 'bg-white/80 dark:bg-white/6 border-[#6F4E37]/14'
                      }`}
                    >
                      <div>
                        <p className="font-extrabold">{dish.name}</p>
                        <p className="text-[11px] text-[var(--role-text-muted)]">
                          {dish.category} · {formatINR(dish.priceInr)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg ${
                            isPaused
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                              : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                          }`}
                        >
                          {isPaused ? 'Paused' : dish.availability}
                        </span>
                        <CrystalSecondaryButton
                          size="sm"
                          onClick={() =>
                            handleToggleDishAvailability(selectedSnapshot.branch.id, dish.name)
                          }
                        >
                          {isPaused ? 'Enable' : 'Pause'}
                        </CrystalSecondaryButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {branchTab === 'staff' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedSnapshot.staffRoster.map((member) => (
                <div
                  key={member.name}
                  className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-extrabold">{member.name}</p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {member.role} · {member.shift} · {selectedSnapshot.branch.city}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold">
                    {member.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {branchTab === 'inventory' && (
            <div className="space-y-3" data-testid="branch-inventory-alerts">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Branch Stock Threshold Monitor · {selectedSnapshot.branch.name}
                </p>
                <span className="text-[11px] text-[var(--role-text-muted)]">
                  {urgentAlertCount} items at or below branch minimum stock
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {branchInventoryAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                        {item.category} · On Hand: {item.branchStock} {item.unit} (Min:{' '}
                        {item.minimumStock} {item.unit})
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase shrink-0 ${
                        item.severity === 'critical'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : item.severity === 'low'
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      }`}
                    >
                      {item.severity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {branchTab === 'performance' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 space-y-1">
                <p className="text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                  Share of Network Revenue
                </p>
                <p className="text-xl font-extrabold tabular-nums">
                  {Math.round(
                    (selectedSnapshot.branch.dailyRevenueInr / Math.max(1, totals.revenue)) * 100
                  )}
                  %
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {formatINR(selectedSnapshot.branch.dailyRevenueInr)} of {formatINR(totals.revenue)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/12 space-y-1">
                <p className="text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                  Covers per Active Table
                </p>
                <p className="text-xl font-extrabold tabular-nums">
                  {(
                    selectedSnapshot.branch.dailyCovers /
                    Math.max(1, selectedSnapshot.branch.activeTables)
                  ).toFixed(1)}
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {selectedSnapshot.branch.dailyCovers} daily covers served
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/12 space-y-1">
                <p className="text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                  Service Health Index
                </p>
                <p className="text-xl font-extrabold tabular-nums">
                  {selectedSnapshot.branch.openIncidents === 0 ? 'Optimal' : 'Attention'}
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {selectedSnapshot.branch.openIncidents} open operational alerts
                </p>
              </div>
            </div>
          )}
        </GlassCard>
      )}

      {/* Branch Revenue Comparison Chart */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Branch Daily Revenue Comparison (₹ in Thousands · Mock Data)
          </h3>
          <p className="text-xs text-[var(--role-text-muted)]">
            Side-by-side revenue benchmark across active locations. Click any branch row below to inspect its operations.
          </p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
              <XAxis dataKey="branch" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(val) => [`₹${Number(val ?? 0)}k`, 'Daily Revenue']}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid rgba(111,78,55,0.2)',
                  backgroundColor: 'rgba(255,255,255,0.96)',
                  color: '#2C1E15',
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="revenueK"
                fill="#6F4E37"
                radius={[8, 8, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* All Branches Control Table */}
      <GlassCard variant="strong" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 bg-[#E6E0F0]/45 dark:bg-white/5 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
              <tr>
                <th className="px-4 py-3">Branch &amp; Manager</th>
                <th className="px-4 py-3">Tables</th>
                <th className="px-4 py-3">Daily Revenue</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Service Status</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {branches.map((branch) => {
                const occ = Math.round((branch.activeTables / Math.max(1, branch.totalTables)) * 100);
                const isSelected = selectedBranch?.id === branch.id;
                return (
                  <tr
                    key={branch.id}
                    className={
                      isSelected
                        ? 'bg-[#E6E0F0]/45 dark:bg-white/8'
                        : 'hover:bg-white/50 dark:hover:bg-white/[0.03]'
                    }
                  >
                    <td className="px-4 py-3">
                      <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {branch.name}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)] inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {branch.city} · Lead: {branch.managerName}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums font-bold">
                      {branch.activeTables}/{branch.totalTables} ({occ}%)
                    </td>
                    <td className="px-4 py-3 tabular-nums font-extrabold">
                      {formatINR(branch.dailyRevenueInr)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{branch.staffOnDuty} on shift</td>
                    <td className="px-4 py-3 tabular-nums font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
                        {branch.avgRating.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 w-44">
                      <LiquidGlassSelect
                        ariaLabel={`Status for ${branch.name}`}
                        value={branch.status}
                        onChange={(v) => {
                          updateBranchStatus(branch.id, v as BranchRecord['status']);
                          toast({
                            title: `${branch.name} set to ${v}`,
                            variant: 'info',
                          });
                        }}
                        options={[
                          { value: 'open', label: 'Open · Normal' },
                          { value: 'busy', label: 'Busy · High Wait' },
                          { value: 'maintenance', label: 'Maintenance Hold' },
                        ]}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={() => setSelectedBranchId(branch.id)}
                      >
                        {isSelected ? 'Inspecting' : 'Inspect'}
                      </CrystalSecondaryButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Register New Dining Branch"
        subtitle="Adds a branch node across Owner and Admin mock operations dashboards"
      >
        <form onSubmit={handleAddBranch} className="space-y-3.5">
          <GlassInput
            label="Branch Name"
            placeholder="e.g., Indiranagar Courtyard Salon"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
            <GlassInput
              label="Total Tables"
              type="number"
              min={6}
              max={60}
              value={totalTables}
              onChange={(e) => setTotalTables(e.target.value)}
              required
            />
          </div>
          <GlassInput
            label="Branch Manager"
            placeholder="Full name"
            value={managerName}
            onChange={(e) => setManagerName(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Add Branch</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
