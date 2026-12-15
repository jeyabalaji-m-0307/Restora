import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Ban,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  RefreshCw,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  DemoFloorTable,
  DemoReservation,
  FloorTableCategory,
  FloorTableStatus,
} from '../../data/indianDemoData';
import type { TrackedFoodOrder } from '../../types/order';
import {
  FLOOR_STATUS_LABELS,
  TABLE_CATEGORY_LABELS,
  evaluateTableForParty,
} from '../../lib/tableGeometry';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
} from '../crystal';

export interface TableDetailsPanelProps {
  table: DemoFloorTable;
  mode: 'customer' | 'owner' | 'staff';
  isConfirmedSelection?: boolean;
  guestCount?: number;
  reservationDate?: string;
  reservationTime?: string;
  linkedReservation?: DemoReservation;
  linkedOrder?: TrackedFoodOrder;
  onConfirmSelectTable?: (table: DemoFloorTable) => void;
  onChangeTable?: () => void;
  onContinueReservation?: () => void;
  onStatusChange?: (tableId: string, status: FloorTableStatus) => void;
  onCategoryChange?: (tableId: string, category: FloorTableCategory) => void;
  onClose?: () => void;
}

const ALL_STATUSES: FloorTableStatus[] = [
  'available',
  'reserved',
  'occupied',
  'cleaning',
  'unavailable',
];

const CATEGORY_OPTIONS = (
  Object.entries(TABLE_CATEGORY_LABELS) as Array<[FloorTableCategory, string]>
).map(([value, label]) => ({ value, label }));

function StatusIcon({ status }: { status: FloorTableStatus }) {
  switch (status) {
    case 'available':
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'reserved':
      return <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'occupied':
      return <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'cleaning':
      return <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'unavailable':
      return <Ban className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export const TableDetailsPanel: React.FC<TableDetailsPanelProps> = ({
  table,
  mode,
  isConfirmedSelection = false,
  guestCount,
  reservationDate,
  reservationTime,
  linkedReservation,
  linkedOrder,
  onConfirmSelectTable,
  onChangeTable,
  onContinueReservation,
  onStatusChange,
  onCategoryChange,
  onClose,
}) => {
  const prefersReduced = useReducedMotion();
  const evaluation = evaluateTableForParty(
    table.capacity,
    table.status,
    mode === 'customer' ? guestCount : undefined,
    table.unavailableReason
  );

  return (
    <motion.aside
      key={table.id}
      data-testid="table-details-panel"
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="rounded-3xl crystal-glass-strong p-5 sm:p-6 border border-[#6F4E37]/20 dark:border-white/15 space-y-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#6F4E37] text-white">
              {table.tableNumber}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]">
              <StatusIcon status={table.status} />
              <span>{FLOOR_STATUS_LABELS[table.status]}</span>
            </span>
            {isConfirmedSelection && mode === 'customer' && (
              <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-[#6F4E37]/15 dark:bg-[#E6E0F0]/18 text-[#6F4E37] dark:text-[#E6E0F0]">
                Selected for Reservation
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5">
            {table.name}
          </h3>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close table details"
            className="h-8 w-8 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/70 dark:hover:bg-white/12 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Key Specification Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
            Capacity
          </p>
          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Up to {table.capacity} guests</span>
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
            Category
          </p>
          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
            {TABLE_CATEGORY_LABELS[table.tableCategory] ?? 'Dining Table'}
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
            Seating Zone
          </p>
          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>{table.section}</span>
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
            Assigned Captain
          </p>
          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 truncate">
            {table.assignedWaiter}
          </p>
        </div>
      </div>

      {/* Customer Reservation Context */}
      {mode === 'customer' && (reservationDate || reservationTime || guestCount) && (
        <div className="flex flex-wrap items-center gap-4 px-3.5 py-2.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/8 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          {reservationDate && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Calendar className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              {reservationDate}
            </span>
          )}
          {reservationTime && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              {reservationTime}
            </span>
          )}
          {guestCount && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              {guestCount} guests
            </span>
          )}
        </div>
      )}

      {/* Special Seating Notes */}
      {table.seatingNotes && (
        <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
          <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">Seating Notes:</strong>{' '}
          {table.seatingNotes}
        </p>
      )}

      {/* Unavailable / Capacity Warning Banner */}
      {mode === 'customer' && !evaluation.eligible && (
        <div className="p-3 rounded-2xl bg-[#6F4E37]/10 dark:bg-white/8 border border-[#6F4E37]/25 text-xs text-[#4A3323] dark:text-[#E6E0F0] flex items-start gap-2">
          <Ban className="h-4 w-4 shrink-0 mt-0.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <div>
            <p className="font-extrabold">This table cannot be selected for your party</p>
            <p className="text-[11px] opacity-85 mt-0.5">
              {evaluation.reason || 'Please select an available table matching your guest count.'}
            </p>
          </div>
        </div>
      )}

      {/* Linked Reservation & Food Order Info for Owner & Staff */}
      {(mode === 'owner' || mode === 'staff') && (linkedReservation || linkedOrder) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {linkedReservation && (
            <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/15 text-xs space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Linked Reservation · {linkedReservation.bookingCode}
              </p>
              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {linkedReservation.guestName} · {linkedReservation.partySize} guests
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {linkedReservation.date} at {linkedReservation.time} · Status:{' '}
                <span className="capitalize font-semibold">{linkedReservation.status}</span>
              </p>
            </div>
          )}

          {linkedOrder && (
            <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/15 text-xs space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1">
                <ClipboardList className="h-3 w-3" />
                <span>
                  Active Order {linkedOrder.orderNumber}
                  {linkedOrder.kotNumber ? ` (${linkedOrder.kotNumber})` : ''}
                </span>
              </p>
              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {linkedOrder.customerName} · {linkedOrder.items.reduce((s, i) => s + i.quantity, 0)}{' '}
                items
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)] capitalize">
                Stage: {linkedOrder.status.replace(/_/g, ' ')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Customer Action Controls */}
      {mode === 'customer' && (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {evaluation.eligible && !isConfirmedSelection && onConfirmSelectTable && (
            <CrystalPrimaryButton
              size="md"
              onClick={() => onConfirmSelectTable(table)}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Select This Table
            </CrystalPrimaryButton>
          )}
          {isConfirmedSelection && onContinueReservation && (
            <CrystalPrimaryButton
              size="md"
              onClick={onContinueReservation}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Continue Reservation
            </CrystalPrimaryButton>
          )}
          {onChangeTable && (
            <CrystalSecondaryButton
              size="md"
              onClick={onChangeTable}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Change Table
            </CrystalSecondaryButton>
          )}
        </div>
      )}

      {/* Owner / Staff Live Table Status & Category Controls */}
      {(mode === 'owner' || mode === 'staff') && (onStatusChange || onCategoryChange) && (
        <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          {onStatusChange && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                Update Live Table Status
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_STATUSES.map((st) => (
                  <LiquidGlassSelectionChip
                    key={st}
                    label={FLOOR_STATUS_LABELS[st]}
                    selected={table.status === st}
                    onClick={() => onStatusChange(table.id, st)}
                    className="!h-8 !px-3 !text-[11px]"
                  />
                ))}
              </div>
            </div>
          )}

          {mode === 'owner' && onCategoryChange && (
            <div className="w-full lg:w-56">
              <LiquidGlassSelect
                label="Table Category"
                size="sm"
                value={table.tableCategory}
                onChange={(v) => onCategoryChange(table.id, v as FloorTableCategory)}
                options={CATEGORY_OPTIONS}
              />
            </div>
          )}
        </div>
      )}
    </motion.aside>
  );
};
