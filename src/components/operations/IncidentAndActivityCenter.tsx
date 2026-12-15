import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSearchBar,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import {
  useRestora3Ecosystem,
  type ActivityPortal,
  type IncidentRecord,
} from '../../hooks/useRestora3Ecosystem';
import { filterActivityTimeline } from '../../services/restora3/restora3Rules';

interface IncidentAndActivityCenterProps {
  defaultTab?: 'incidents' | 'timeline';
  portalContext?: ActivityPortal;
}

export const IncidentAndActivityCenter: React.FC<IncidentAndActivityCenterProps> = ({
  defaultTab = 'incidents',
  portalContext = 'owner',
}) => {
  const { toast } = useToast();
  const {
    incidents,
    branches,
    activityTimeline,
    reportIncident,
    updateIncidentStatus,
  } = useRestora3Ecosystem();

  const [tab, setTab] = useState<'incidents' | 'timeline'>(defaultTab);
  const [modalOpen, setModalOpen] = useState(false);

  // Incident form state
  const [branchName, setBranchName] = useState(
    branches[0]?.name ?? 'Surya Mahal Lake Courtyard'
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IncidentRecord['category']>('Kitchen Delay');
  const [severity, setSeverity] = useState<IncidentRecord['severity']>('medium');
  const [assignedTo, setAssignedTo] = useState('Floor Duty Manager');
  const [notes, setNotes] = useState('');

  // Timeline filter state
  const [portalFilter, setPortalFilter] = useState<ActivityPortal | 'all'>('all');
  const [timelineQuery, setTimelineQuery] = useState('');

  const filteredTimeline = useMemo(
    () => filterActivityTimeline(activityTimeline, portalFilter, timelineQuery),
    [activityTimeline, portalFilter, timelineQuery]
  );

  const openCount = incidents.filter((i) => i.status !== 'resolved').length;

  const handleReportIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    reportIncident({
      branchName,
      title: title.trim(),
      category,
      severity,
      assignedTo: assignedTo.trim() || 'Duty Manager',
      notes: notes.trim() || 'Reported from RESTORA operations desk.',
    });
    toast({
      title: 'Operational incident logged',
      description: `Synced to ${branchName} & Unified Activity Timeline.`,
      variant: 'success',
    });
    setTitle('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6" data-testid="incident-activity-center">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Cross-Portal Operations &amp; Audit
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Incidents &amp; Unified Activity Timeline
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LiquidGlassTabs
            layoutGroupId={`inc-act-tabs-${portalContext}`}
            size="sm"
            activeId={tab}
            onChange={(id) => setTab(id as 'incidents' | 'timeline')}
            tabs={[
              {
                id: 'incidents',
                label: 'Incidents',
                count: openCount,
                icon: <ShieldAlert className="h-3.5 w-3.5" />,
              },
              {
                id: 'timeline',
                label: 'Unified Timeline',
                count: activityTimeline.length,
                icon: <Activity className="h-3.5 w-3.5" />,
              },
            ]}
          />
          <CrystalPrimaryButton
            size="sm"
            data-testid="report-incident-btn"
            onClick={() => setModalOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Log Incident
          </CrystalPrimaryButton>
        </div>
      </div>

      {tab === 'incidents' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {incidents.map((inc) => (
            <GlassCard key={inc.id} variant="strong" className="p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        inc.severity === 'high'
                          ? 'bg-rose-500/18 text-rose-700 dark:text-rose-300'
                          : inc.severity === 'medium'
                          ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                          : 'bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                      }`}
                    >
                      {inc.severity} severity
                    </span>
                    <span className="text-[10px] font-bold text-[var(--role-text-muted)]">
                      {inc.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5">
                    {inc.title}
                  </h3>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {inc.branchName} · Assigned: {inc.assignedTo} · {inc.createdAt}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                    inc.status === 'resolved'
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : inc.status === 'investigating'
                      ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {inc.status === 'resolved' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <AlertTriangle className="h-3 w-3" />
                  )}
                  {inc.status}
                </span>
              </div>

              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">{inc.notes}</p>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
                {inc.status !== 'investigating' && inc.status !== 'resolved' && (
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={() => {
                      updateIncidentStatus(inc.id, 'investigating');
                      toast({ title: 'Incident marked investigating', variant: 'info' });
                    }}
                  >
                    Mark Investigating
                  </CrystalSecondaryButton>
                )}
                {inc.status !== 'resolved' ? (
                  <CrystalPrimaryButton
                    size="sm"
                    onClick={() => {
                      updateIncidentStatus(inc.id, 'resolved');
                      toast({ title: 'Incident resolved & logged', variant: 'success' });
                    }}
                  >
                    Resolve Incident
                  </CrystalPrimaryButton>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateIncidentStatus(inc.id, 'open')}
                    className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                  >
                    Reopen Incident
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <GlassCard variant="strong" className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8">
              <GlassSearchBar
                value={timelineQuery}
                onChange={setTimelineQuery}
                placeholder="Search timeline events by actor, venue, or action..."
              />
            </div>
            <div className="md:col-span-4">
              <LiquidGlassSelect
                value={portalFilter}
                onChange={(v) => setPortalFilter(v as ActivityPortal | 'all')}
                options={[
                  { value: 'all', label: 'All Portals' },
                  { value: 'customer', label: 'Customer Portal' },
                  { value: 'staff', label: 'Staff & Kitchen' },
                  { value: 'owner', label: 'Owner Portal' },
                  { value: 'admin', label: 'Admin Console' },
                ]}
              />
            </div>
          </div>

          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
            {filteredTimeline.map((entry) => (
              <div
                key={entry.id}
                className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]">
                      {entry.portal}
                    </span>
                    <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {entry.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {entry.actor} · {entry.detail}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                  <Clock className="h-3 w-3" />
                  {entry.timestamp}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Restaurant Incident"
        subtitle="Escalates to Owner Operations and syncs with the Unified Activity Timeline"
      >
        <form onSubmit={handleReportIncident} className="space-y-3.5">
          <LiquidGlassSelect
            label="Branch"
            value={branchName}
            onChange={setBranchName}
            options={branches.map((b) => ({ value: b.name, label: b.name }))}
          />
          <GlassInput
            label="Incident Title"
            placeholder="e.g., Cold storage temperature drift or Guest allergy alert"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="Category"
              value={category}
              onChange={(v) => setCategory(v as IncidentRecord['category'])}
              options={[
                { value: 'Kitchen Delay', label: 'Kitchen Delay' },
                { value: 'Guest Allergy Alert', label: 'Guest Allergy Alert' },
                { value: 'POS / QR Issue', label: 'POS / QR Issue' },
                { value: 'Facility / Safety', label: 'Facility / Safety' },
              ]}
            />
            <LiquidGlassSelect
              label="Severity"
              value={severity}
              onChange={(v) => setSeverity(v as IncidentRecord['severity'])}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' },
              ]}
            />
          </div>
          <GlassInput
            label="Assigned Staff / Manager"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            required
          />
          <GlassInput
            label="Resolution Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Immediate mitigation step taken..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Log Incident</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
