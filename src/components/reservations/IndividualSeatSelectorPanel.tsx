import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Armchair, Box, CheckCircle2, Eye, RotateCcw, Sparkles } from 'lucide-react';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  extractSelectableSeatsByCategory,
  SEAT_CATEGORY_FILTERS,
  type SeatFilterCategory,
  type SelectableSeatDescriptor,
} from '../../services/reservations/reservationEcosystemRules';
import { CrystalSecondaryButton } from '../crystal';

interface IndividualSeatSelectorPanelProps {
  restaurantId: string;
  restaurantName: string;
  partySize: number;
  selectedSeatIds: string[];
  onToggleSeat: (seatId: string) => void;
  onClearSeats: () => void;
}

const SEAT_STATUS_STYLE: Record<
  SelectableSeatDescriptor['status'] | 'selected',
  { label: string; dot: string; badge: string }
> = {
  available: {
    label: 'Available',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-800 bg-emerald-50/90 border-emerald-200/80',
  },
  selected: {
    label: 'Selected',
    dot: 'bg-[#6F4E37]',
    badge: 'text-[#6F4E37] bg-[#6F4E37]/10 border-[#6F4E37]/30',
  },
  reserved: {
    label: 'Reserved',
    dot: 'bg-amber-500',
    badge: 'text-amber-800 bg-amber-50/90 border-amber-200/80',
  },
  occupied: {
    label: 'Occupied',
    dot: 'bg-rose-500',
    badge: 'text-rose-800 bg-rose-50/90 border-rose-200/80',
  },
  unavailable: {
    label: 'Unavailable',
    dot: 'bg-stone-400',
    badge: 'text-stone-600 bg-stone-100/90 border-stone-200/80',
  },
};

export const IndividualSeatSelectorPanel: React.FC<IndividualSeatSelectorPanelProps> = ({
  restaurantId,
  restaurantName,
  partySize,
  selectedSeatIds,
  onToggleSeat,
  onClearSeats,
}) => {
  const { getLayout } = useVirtualDining();
  const [categoryFilter, setCategoryFilter] = useState<SeatFilterCategory>('all');

  const layout = useMemo(() => getLayout(restaurantId), [getLayout, restaurantId]);

  const allSeats = useMemo(
    () => extractSelectableSeatsByCategory(layout, 'all'),
    [layout]
  );

  const filteredSeats = useMemo(
    () => extractSelectableSeatsByCategory(layout, categoryFilter),
    [categoryFilter, layout]
  );

  const selectedDescriptors = useMemo(
    () => allSeats.filter((seat) => selectedSeatIds.includes(seat.seatId)),
    [allSeats, selectedSeatIds]
  );

  return (
    <div className="rounded-[24px] border border-white/80 bg-gradient-to-br from-white/80 via-[#F8F5FC]/75 to-[#EAE3F2]/75 p-5 backdrop-blur-xl shadow-[0_14px_38px_-14px_rgba(44,30,22,0.15),inset_0_1px_0_rgba(255,255,255,0.9)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
            <Armchair className="h-3.5 w-3.5" />
            <span>3D-Synced Individual Seat Selection</span>
          </div>
          <h4 className="mt-1 text-base font-semibold text-[#2A1D15]">
            Choose exact chairs, booth seats, sofa positions, or private dining seats
          </h4>
          <p className="mt-0.5 text-xs text-[#6B5A4E]">
            Live-connected to {restaurantName}&apos;s interactive 3D architectural floor plan. Pick up to {partySize} seats or explore in first-person 3D.
          </p>
        </div>

        <Link
          to={`/virtual-dining/${restaurantId}?from=reservations`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#6F4E37]/25 bg-[#6F4E37] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(111,78,55,0.65)] transition hover:bg-[#5E402C]"
        >
          <Box className="h-4 w-4" />
          <span>Enter 3D Virtual Seat Selection</span>
        </Link>
      </div>

      {/* Category Filter Rail */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {SEAT_CATEGORY_FILTERS.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? 'bg-[#6F4E37] text-white shadow-[0_6px_14px_-4px_rgba(111,78,55,0.5)]'
                  : 'border border-white/80 bg-white/65 text-[#4E3B2F] hover:bg-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Selected Seats Summary Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#6F4E37]/15 bg-white/75 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-[#6F4E37]" />
          <span className="font-semibold text-[#2A1D15]">
            Selected ({selectedDescriptors.length}/{partySize}):
          </span>
          {selectedDescriptors.length === 0 ? (
            <span className="text-[#7A6A5F]">
              Optional — host will assign best available seats, or click seats below.
            </span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {selectedDescriptors.map((seat) => (
                <span
                  key={seat.seatId}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#6F4E37]/10 px-2 py-0.5 font-semibold text-[#6F4E37]"
                >
                  {seat.seatCode} · {seat.tableCode} ({seat.seatingTypeLabel})
                </span>
              ))}
            </div>
          )}
        </div>
        {selectedDescriptors.length > 0 && (
          <CrystalSecondaryButton
            type="button"
            size="sm"
            onClick={onClearSeats}
            className="!px-2.5 !py-1 !text-xs"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Clear Seats
          </CrystalSecondaryButton>
        )}
      </div>

      {/* Individual Seat Cards Grid */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-[340px] overflow-y-auto pr-1">
        {filteredSeats.map((seat) => {
          const isSelected = selectedSeatIds.includes(seat.seatId);
          const isBlocked =
            seat.status === 'reserved' ||
            seat.status === 'occupied' ||
            seat.status === 'unavailable';
          const effectiveStatus: SelectableSeatDescriptor['status'] | 'selected' = isSelected
            ? 'selected'
            : seat.status;
          const statusStyle = SEAT_STATUS_STYLE[effectiveStatus];

          return (
            <button
              key={seat.seatId}
              type="button"
              disabled={isBlocked}
              onClick={() => onToggleSeat(seat.seatId)}
              className={`group flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                isSelected
                  ? 'border-[#6F4E37] bg-[#6F4E37]/10 shadow-[0_8px_20px_-10px_rgba(111,78,55,0.45)] ring-1 ring-[#6F4E37]/30'
                  : isBlocked
                  ? 'cursor-not-allowed border-[#E5E4E2]/70 bg-white/35 opacity-60'
                  : 'border-white/85 bg-white/70 hover:border-[#6F4E37]/40 hover:bg-white'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2A1D15]">
                  {isSelected && <CheckCircle2 className="h-4 w-4 text-[#6F4E37]" />}
                  Seat {seat.seatCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${statusStyle.badge}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                  {statusStyle.label}
                </span>
              </div>

              <p className="mt-1.5 text-xs font-semibold text-[#5E4739]">
                Table {seat.tableCode} · {seat.tableLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7A6A5F]">
                {seat.seatingTypeLabel} · {seat.zoneName}
              </p>
              <div className="mt-2 flex w-full items-center justify-between text-[11px] text-[#6B5A4E]">
                <span className="inline-flex items-center gap-1 truncate">
                  <Eye className="h-3 w-3 shrink-0 text-[#6F4E37]" />
                  <span className="truncate">{seat.viewPreference}</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
