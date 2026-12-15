import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassStatCard,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
} from '../crystal';
import { useToast } from '../ui';
import {
  useRestoraEcosystem,
  type AttendanceStatus,
  type StaffCommandRole,
  type StaffProfile,
  type StaffTask,
} from '../../hooks/useRestoraEcosystem';

const ROLES: StaffCommandRole[] = [
  'Restaurant Manager',
  'Waiter',
  'Cashier',
  'Kitchen Staff',
  'Receptionist',
];

const ATTENDANCE_OPTIONS: AttendanceStatus[] = ['Present', 'On Break', 'Off Duty', 'Late'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface StaffCommandCenterProps {
  mode?: 'owner' | 'staff';
}

export const StaffCommandCenter: React.FC<StaffCommandCenterProps> = ({ mode = 'owner' }) => {
  const { toast } = useToast();
  const {
    staffDirectory,
    staffTasks,
    updateStaffMember,
    assignStaffTask,
    updateStaffTaskStatus,
  } = useRestoraEcosystem();

  const [roleFilter, setRoleFilter] = useState<'all' | StaffCommandRole>('all');
  const [editingStaff, setEditingStaff] = useState<StaffProfile | null>(null);
  const [editShift, setEditShift] = useState('');
  const [editZone, setEditZone] = useState('');
  const [editRole, setEditRole] = useState<StaffCommandRole>('Waiter');

  // Assign Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskStaffId, setTaskStaffId] = useState(staffDirectory[0]?.id ?? 'st-1');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskArea, setTaskArea] = useState('AC Hall');
  const [taskPriority, setTaskPriority] = useState<StaffTask['priority']>('High');
  const [taskDue, setTaskDue] = useState('20:30');

  const filteredStaff = useMemo(
    () =>
      staffDirectory.filter((m) => roleFilter === 'all' || m.role === roleFilter),
    [roleFilter, staffDirectory]
  );

  const presentCount = staffDirectory.filter((s) => s.attendanceStatus === 'Present').length;
  const pendingTasks = staffTasks.filter((t) => t.status !== 'completed').length;
  const completedTasks = staffTasks.filter((t) => t.status === 'completed').length;

  const openEditStaff = (member: StaffProfile) => {
    setEditingStaff(member);
    setEditRole(member.role);
    setEditShift(member.shift);
    setEditZone(member.assignedZone);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    updateStaffMember(editingStaff.id, {
      role: editRole,
      shift: editShift,
      assignedZone: editZone,
    });
    toast({ title: `Updated ${editingStaff.name}'s profile`, variant: 'success' });
    setEditingStaff(null);
  };

  const handleAssignTask = (e: React.FormEvent) => {
    e.preventDefault();
    const target = staffDirectory.find((s) => s.id === taskStaffId) ?? staffDirectory[0];
    if (!target || !taskTitle.trim()) return;
    assignStaffTask({
      staffId: target.id,
      staffName: target.name,
      title: taskTitle.trim(),
      area: taskArea.trim() || target.assignedZone,
      priority: taskPriority,
      dueTime: taskDue,
    });
    setTaskTitle('');
    setTaskModalOpen(false);
    toast({
      title: `Task Assigned to ${target.name}`,
      description: `${taskPriority} priority · Due ${taskDue}`,
      variant: 'success',
    });
  };

  const cycleTaskStatus = (task: StaffTask) => {
    const next: StaffTask['status'] =
      task.status === 'pending'
        ? 'in_progress'
        : task.status === 'in_progress'
        ? 'completed'
        : 'pending';
    updateStaffTaskStatus(task.id, next);
    toast({
      title: `Task marked ${next.replace('_', ' ')}`,
      description: task.title,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6" data-testid="staff-command-center">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            {mode === 'owner' ? 'Hospitality Workforce Operations' : 'Floor & Kitchen Checklist'}
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            {mode === 'owner' ? 'Staff Command Center' : 'Assigned Shift Tasks & Roster'}
          </h2>
        </div>
        {mode === 'owner' && (
          <CrystalPrimaryButton
            size="sm"
            data-testid="staff-assign-task-btn"
            onClick={() => setTaskModalOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Assign Task
          </CrystalPrimaryButton>
        )}
      </div>

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassStatCard
          label="Team Present"
          value={`${presentCount} / ${staffDirectory.length}`}
          sublabel="Across all 5 hospitality roles"
          icon={<UserCheck className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Active / Pending Tasks"
          value={String(pendingTasks)}
          sublabel="Floor, host desk & kitchen"
          icon={<ClipboardList className="h-5 w-5" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Completed Tasks"
          value={String(completedTasks)}
          sublabel="Logged in current shift"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="silver"
        />
      </div>

      {/* Task Assignments Board (Shown First in Staff Mode, Second in Owner Mode) */}
      <GlassCard variant="strong" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Live Task Assignments Board
            </h3>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Click any task status button to advance Pending → In Progress → Completed.
            </p>
          </div>
          <span className="text-xs font-bold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
            {completedTasks} / {staffTasks.length} completed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {staffTasks.map((task) => (
            <div
              key={task.id}
              className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      task.priority === 'Urgent'
                        ? 'bg-rose-500/18 text-rose-700 dark:text-rose-300'
                        : task.priority === 'High'
                        ? 'bg-[#6F4E37]/15 dark:bg-[#6F4E37]/40 text-[#4A3323] dark:text-white'
                        : 'bg-[#E6E0F0] dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                    Due {task.dueTime} · {task.area}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {task.title}
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  Assigned to <strong className="text-[#2C1E15] dark:text-white">{task.staffName}</strong>
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                <span
                  className={`text-[11px] font-extrabold capitalize ${
                    task.status === 'completed'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                  }`}
                >
                  Status: {task.status.replace('_', ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => cycleTaskStatus(task)}
                  className="px-3 py-1.5 rounded-xl bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 hover:bg-[#6F4E37] hover:text-white text-[11px] font-extrabold text-[#4A3323] dark:text-white transition cursor-pointer"
                >
                  {task.status === 'pending'
                    ? 'Start Task'
                    : task.status === 'in_progress'
                    ? 'Mark Completed'
                    : 'Reopen'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Owner Team Profiles & Shift Schedule Calendar */}
      {mode === 'owner' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <LiquidGlassSelectionChip
              label="All Roles"
              selected={roleFilter === 'all'}
              onClick={() => setRoleFilter('all')}
            />
            {ROLES.map((r) => (
              <LiquidGlassSelectionChip
                key={r}
                label={r}
                selected={roleFilter === r}
                onClick={() => setRoleFilter(r)}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredStaff.map((member) => (
              <GlassCard key={member.id} variant="strong" className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
                      {member.role}
                    </span>
                    <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                      {member.name}
                    </h3>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {member.assignedZone} · Shift {member.shift}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Edit ${member.name}`}
                    onClick={() => openEditStaff(member)}
                    className="h-8 w-8 rounded-xl crystal-glass inline-flex items-center justify-center cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Attendance Status Quick Selector */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
                    Attendance Status
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ATTENDANCE_OPTIONS.map((att) => (
                      <button
                        key={att}
                        type="button"
                        onClick={() => {
                          updateStaffMember(member.id, { attendanceStatus: att });
                          toast({
                            title: `${member.name} marked ${att}`,
                            variant: 'info',
                          });
                        }}
                        className={`py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          member.attendanceStatus === att
                            ? 'crystal-mocha-surface text-white border-transparent'
                            : 'bg-white/60 dark:bg-white/5 border-[#6F4E37]/12 dark:border-white/10'
                        }`}
                      >
                        {att}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Workload & Performance Indicators */}
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-[var(--role-text-muted)]">Shift Workload</span>
                    <span className="tabular-nums">{member.workloadPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full crystal-mocha-surface"
                      style={{ width: `${member.workloadPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-[var(--role-text-muted)]">Performance Index</span>
                    <span className="tabular-nums text-emerald-700 dark:text-emerald-300">
                      {member.performanceScore}/100
                    </span>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>

          {/* Weekly Shift Calendar */}
          <GlassCard variant="strong" className="p-5 space-y-3 overflow-x-auto">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Weekly Shift Schedule Calendar
              </h3>
            </div>
            <table className="w-full text-xs text-left min-w-[600px]">
              <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Team Member</th>
                  {WEEKDAYS.map((day) => (
                    <th key={day} className="py-2 text-center">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {staffDirectory.map((member) => (
                  <tr key={member.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-bold">{member.name}</p>
                      <p className="text-[10px] text-[var(--role-text-muted)]">{member.role}</p>
                    </td>
                    {WEEKDAYS.map((day) => {
                      const onShift = member.shiftDays.includes(day);
                      return (
                        <td key={day} className="py-2.5 text-center">
                          <span
                            className={`inline-block px-2 py-1 rounded-lg text-[10px] font-extrabold ${
                              onShift
                                ? 'bg-[#6F4E37]/15 dark:bg-[#6F4E37]/40 text-[#4A3323] dark:text-white'
                                : 'bg-white/40 dark:bg-white/4 text-[var(--role-text-muted)]'
                            }`}
                          >
                            {onShift ? 'Shift' : 'Off'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </>
      )}

      {/* Edit Staff Modal */}
      <GlassModal
        open={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title={editingStaff ? `Edit ${editingStaff.name}` : 'Edit Staff'}
      >
        <form onSubmit={handleSaveStaff} className="space-y-3.5">
          <LiquidGlassSelect
            label="Role"
            value={editRole}
            onChange={(v) => setEditRole(v as StaffCommandRole)}
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
          <GlassInput
            label="Shift Window"
            value={editShift}
            onChange={(e) => setEditShift(e.target.value)}
            required
          />
          <GlassInput
            label="Assigned Zone"
            value={editZone}
            onChange={(e) => setEditZone(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setEditingStaff(null)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Save Profile</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>

      {/* Assign Task Modal */}
      <GlassModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="Assign Shift Task"
      >
        <form onSubmit={handleAssignTask} className="space-y-3.5">
          <LiquidGlassSelect
            label="Assign To"
            value={taskStaffId}
            onChange={setTaskStaffId}
            options={staffDirectory.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.role})`,
            }))}
          />
          <GlassInput
            label="Task Description"
            placeholder="e.g., Inspect rooftop candle setup before 19:30 seating"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-3 gap-2.5">
            <GlassInput
              label="Area"
              value={taskArea}
              onChange={(e) => setTaskArea(e.target.value)}
            />
            <LiquidGlassSelect
              label="Priority"
              value={taskPriority}
              onChange={(v) => setTaskPriority(v as StaffTask['priority'])}
              options={[
                { value: 'Normal', label: 'Normal' },
                { value: 'High', label: 'High' },
                { value: 'Urgent', label: 'Urgent' },
              ]}
            />
            <GlassInput
              label="Due Time"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Assign Task</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
