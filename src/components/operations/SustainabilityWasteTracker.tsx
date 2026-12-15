import React, { useMemo, useState } from 'react';
import { Leaf, Plus, Recycle, Scale, TrendingDown } from 'lucide-react';
import {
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
  LiquidGlassSwitch,
} from '../crystal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import {
  useRestora3Ecosystem,
  type WasteCategory,
} from '../../hooks/useRestora3Ecosystem';
import { computeSustainabilityMetrics } from '../../services/restora3/restora3Rules';

const WASTE_CATEGORIES: WasteCategory[] = [
  'Prep Trim',
  'Plate Return',
  'Spoilage',
  'Overproduction',
];

export const SustainabilityWasteTracker: React.FC = () => {
  const { toast } = useToast();
  const { wasteLogs, branches, addWasteLog } = useRestora3Ecosystem();
  const [modalOpen, setModalOpen] = useState(false);

  const [branchName, setBranchName] = useState(
    branches[0]?.name ?? 'Surya Mahal Lake Courtyard'
  );
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<WasteCategory>('Prep Trim');
  const [weightKg, setWeightKg] = useState('1.5');
  const [estimatedLossInr, setEstimatedLossInr] = useState('450');
  const [divertedToCompost, setDivertedToCompost] = useState(true);
  const [notes, setNotes] = useState('');

  const summary = useMemo(() => computeSustainabilityMetrics(wasteLogs), [wasteLogs]);

  const handleLogWaste = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    addWasteLog({
      date: new Date().toISOString().slice(0, 10),
      branchName,
      itemName: itemName.trim(),
      category,
      weightKg: Math.max(0.1, Number(weightKg) || 0.5),
      estimatedLossInr: Math.max(50, Number(estimatedLossInr) || 200),
      divertedToCompost,
      notes: notes.trim() || undefined,
    });
    toast({
      title: 'Food waste log recorded',
      description: 'Sustainability score & diversion metrics updated.',
      variant: 'success',
    });
    setItemName('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6" data-testid="sustainability-tracker">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Leaf className="h-3.5 w-3.5" />
            Zero-Waste Kitchen Program
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Food Waste &amp; Sustainability Tracker
          </h2>
        </div>
        <CrystalPrimaryButton
          size="sm"
          onClick={() => setModalOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Log Kitchen Weight
        </CrystalPrimaryButton>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard
          label="Sustainability Score"
          value={`${summary.sustainabilityScore}/100`}
          sublabel="Kitchen stewardship index"
          icon={<Leaf className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Compost Diversion"
          value={`${summary.diversionRatePct}%`}
          sublabel={`${summary.compostedKg} kg composted`}
          icon={<Recycle className="h-5 w-5" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Total Logged Weight"
          value={`${summary.totalWasteKg} kg`}
          sublabel={`${wasteLogs.length} kitchen entries`}
          icon={<Scale className="h-5 w-5" />}
          accent="silver"
        />
        <GlassStatCard
          label="Estimated Cost Impact"
          value={formatINR(summary.totalLossInr)}
          sublabel="Avoidable ingredient value"
          icon={<TrendingDown className="h-5 w-5" />}
          accent="mocha"
        />
      </div>

      {/* Actionable Tip */}
      <div className="p-4 rounded-2xl bg-emerald-600/12 border border-emerald-600/25 text-xs flex items-start gap-3">
        <Leaf className="h-4 w-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
        <div>
          <p className="font-extrabold text-emerald-900 dark:text-emerald-200">
            Recommended Kitchen Action
          </p>
          <p className="text-emerald-800/90 dark:text-emerald-200/85 mt-0.5">
            {summary.topActionTip}
          </p>
        </div>
      </div>

      {/* Category Chart + Entries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-5 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Waste by Category (kg)
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => [`${Number(v ?? 0)} kg`, 'Weight']}
                  contentStyle={{
                    borderRadius: 12,
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    color: '#2C1E15',
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="weightKg"
                  fill="#6F4E37"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Recent Kitchen Waste Logs
          </h3>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
            {wasteLogs.map((entry) => (
              <div
                key={entry.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {entry.itemName}
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6E0F0]/80 dark:bg-white/12">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {entry.branchName} · {entry.date}
                    {entry.notes ? ` · ${entry.notes}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold tabular-nums">
                    {entry.weightKg} kg · {formatINR(entry.estimatedLossInr)}
                  </p>
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {entry.divertedToCompost ? 'Composted' : 'Landfill'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Food Waste Weight"
        subtitle="Tracks kitchen trim, spoilage, and compost diversion locally"
      >
        <form onSubmit={handleLogWaste} className="space-y-3.5">
          <LiquidGlassSelect
            label="Branch"
            value={branchName}
            onChange={setBranchName}
            options={branches.map((b) => ({ value: b.name, label: b.name }))}
          />
          <GlassInput
            label="Item / Batch Description"
            placeholder="e.g., Herb trimmings or Evening dal batch"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            required
          />
          <div className="grid grid-cols-3 gap-3">
            <LiquidGlassSelect
              label="Category"
              value={category}
              onChange={(v) => setCategory(v as WasteCategory)}
              options={WASTE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <GlassInput
              label="Weight (kg)"
              type="number"
              step="0.1"
              min="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
            <GlassInput
              label="Est. Cost (INR)"
              type="number"
              min="50"
              value={estimatedLossInr}
              onChange={(e) => setEstimatedLossInr(e.target.value)}
              required
            />
          </div>
          <GlassInput
            label="Kitchen Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional preventive action"
          />
          <LiquidGlassSwitch
            checked={divertedToCompost}
            onChange={setDivertedToCompost}
            label="Diverted to Compost / Bio-Digester"
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Save Waste Log</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
