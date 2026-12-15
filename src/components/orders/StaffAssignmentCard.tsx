import React from 'react';
import { CheckCircle2, Clock, ShieldCheck, UserCheck } from 'lucide-react';
import { formatShortClock } from '../../services/notifications/notificationService';
import type { AssignedStaffInfo } from '../../types/order';

export interface StaffAssignmentCardProps {
  assignedStaff: AssignedStaffInfo;
  acceptedByStaff?: AssignedStaffInfo;
  acceptedAt?: string;
  tableNumber: string;
  compact?: boolean;
}

export const StaffAssignmentCard: React.FC<StaffAssignmentCardProps> = ({
  assignedStaff,
  acceptedByStaff,
  acceptedAt,
  tableNumber,
  compact = false,
}) => {
  const staff = acceptedByStaff ?? assignedStaff;
  const isAccepted = Boolean(acceptedByStaff);
  const acceptedClock = formatShortClock(acceptedAt);

  return (
    <div
      className={`rounded-2xl border border-[#6F4E37]/16 dark:border-white/12 bg-gradient-to-br from-white/75 via-[#E6E0F0]/45 to-[#E5E4E2]/55 dark:from-[#2B221D]/85 dark:via-[#2D2436]/75 dark:to-[#221A16]/85 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
          <UserCheck className="h-3.5 w-3.5" />
          Assigned Hospitality Staff
        </span>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            isAccepted
              ? 'bg-[#6F4E37] text-white'
              : 'bg-[#E6E0F0]/90 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
          }`}
        >
          {isAccepted ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              Accepted
            </>
          ) : (
            <>
              <Clock className="h-3 w-3" />
              Awaiting Confirmation
            </>
          )}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white font-extrabold text-sm flex items-center justify-center shrink-0">
          {staff.initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
            {staff.name}
          </p>
          <p className="text-xs text-[var(--role-text-muted)] truncate">
            {staff.role} · Table {tableNumber}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[var(--role-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
              {staff.shift} Shift
            </span>
            {acceptedClock && <span>· Confirmed at {acceptedClock}</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
