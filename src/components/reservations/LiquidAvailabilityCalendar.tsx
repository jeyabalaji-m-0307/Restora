import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  buildCalendarGrid,
  formatDisplayDate,
  formatIsoDate,
  MONTH_NAMES,
  parseIsoDate,
  WEEKDAY_SHORT,
} from '../../lib/crystalCalendar';
import { getMockDateAvailability } from '../../services/reservations/reservationEcosystemRules';

interface LiquidAvailabilityCalendarProps {
  restaurantId: string;
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  minDate?: string;
}

export const LiquidAvailabilityCalendar: React.FC<LiquidAvailabilityCalendarProps> = ({
  restaurantId,
  selectedDate,
  onSelectDate,
  minDate,
}) => {
  const initialDate = parseIsoDate(selectedDate) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const effectiveMin = minDate ?? todayIso;

  const cells = useMemo(
    () =>
      buildCalendarGrid({
        year: viewYear,
        month: viewMonth,
        selectedIso: selectedDate,
        minIso: effectiveMin,
        todayIso,
      }),
    [effectiveMin, selectedDate, todayIso, viewMonth, viewYear]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="rounded-[24px] border border-white/80 bg-gradient-to-br from-white/80 via-[#F8F6FB]/75 to-[#ECE6F4]/70 p-4 sm:p-5 backdrop-blur-xl shadow-[0_14px_38px_-14px_rgba(44,30,22,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E4E2]/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6F4E37]">
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Availability Calendar</span>
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#2A1D15]">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-[#4A3528] transition hover:bg-white hover:text-[#6F4E37]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-[#4A3528] transition hover:bg-white hover:text-[#6F4E37]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_SHORT.map((day) => (
          <div
            key={day}
            className="py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A6A5F]"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((cell) => {
          const availability = getMockDateAvailability(restaurantId, cell.iso);
          const dotColor =
            availability === 'high'
              ? 'bg-emerald-500'
              : availability === 'limited'
              ? 'bg-amber-500'
              : 'bg-rose-500';

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={cell.isDisabled}
              onClick={() => onSelectDate(cell.iso)}
              className={`relative flex flex-col items-center justify-center rounded-xl py-2 text-xs font-medium transition-all ${
                cell.isSelected
                  ? 'bg-[#6F4E37] text-white shadow-[0_8px_18px_-6px_rgba(111,78,55,0.65)] ring-2 ring-[#6F4E37]/25'
                  : cell.isDisabled
                  ? 'cursor-not-allowed text-[#B5A9A0]/60 bg-transparent'
                  : cell.isCurrentMonth
                  ? 'bg-white/65 text-[#2C1E16] border border-white/80 hover:bg-white hover:border-[#6F4E37]/30'
                  : 'bg-white/25 text-[#9A8B80] hover:bg-white/50'
              }`}
            >
              <span className={cell.isToday && !cell.isSelected ? 'font-bold text-[#6F4E37]' : ''}>
                {cell.day}
              </span>
              {!cell.isDisabled && (
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    cell.isSelected ? 'bg-white' : dotColor
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E4E2]/80 pt-3 text-[11px] text-[#6B5A4E]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Limited Prime
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Peak / Waitlist
          </span>
        </div>
        <span className="font-medium text-[#6F4E37]">
          Selected: {formatDisplayDate(selectedDate)} · Simulated availability
        </span>
      </div>
    </div>
  );
};
