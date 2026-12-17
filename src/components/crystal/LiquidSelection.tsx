import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  MONTH_NAMES,
  WEEKDAY_SHORT,
  buildCalendarGrid,
  clampPopoverPosition,
  compareIsoDates,
  formatDisplayDate,
  formatIsoDate,
  parseIsoDate,
  type PopoverRect,
} from '../../lib/crystalCalendar';

/* ============================================================================
 * INTERNAL PORTAL POPOVER (Zero clipping across cards, tables, modals & mobile)
 * ========================================================================== */
interface LiquidPortalPopoverProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  desiredWidth?: number;
  estimatedHeight?: number;
  matchTriggerWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

const LiquidPortalPopover: React.FC<LiquidPortalPopoverProps> = ({
  open,
  onClose,
  triggerRef,
  desiredWidth = 280,
  estimatedHeight = 280,
  matchTriggerWidth = false,
  className = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<PopoverRect | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const width = matchTriggerWidth ? Math.max(box.width, desiredWidth) : desiredWidth;
    const actualHeight = panelRef.current?.offsetHeight || estimatedHeight;
    setRect(
      clampPopoverPosition(
        { top: box.top, bottom: box.bottom, left: box.left, width: box.width },
        width,
        actualHeight,
        window.innerWidth,
        window.innerHeight
      )
    );
  }, [desiredWidth, estimatedHeight, matchTriggerWidth, triggerRef]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const rafId = window.requestAnimationFrame(updatePosition);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [onClose, open, triggerRef, updatePosition]);

  if (!portalMounted || typeof document === 'undefined' || !document.body) return null;

  return createPortal(
    <AnimatePresence>
      {open && rect && (
        <motion.div
          ref={panelRef}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: rect.placement === 'top' ? 6 : -6, scale: 0.98 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: rect.placement === 'top' ? 4 : -4, scale: 0.98 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.17, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed',
            top: rect.top,
            left: rect.left,
            width: rect.width,
            zIndex: 95,
          }}
          className={`crystal-popover rounded-2xl overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/* ============================================================================
 * 1. LiquidGlassSelect & LiquidGlassDropdown
 * ========================================================================== */
export interface LiquidSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface LiquidGlassSelectProps {
  label?: string;
  ariaLabel?: string;
  value: string;
  options: LiquidSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  leftIcon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  panelWidth?: number;
  searchable?: boolean;
  searchPlaceholder?: string;
}

const SELECT_HEIGHT = {
  sm: 'h-9 px-3 text-xs rounded-xl',
  md: 'h-11 px-3.5 text-sm rounded-2xl',
  lg: 'h-12 px-4 text-sm rounded-2xl',
};

export const LiquidGlassSelect: React.FC<LiquidGlassSelectProps> = ({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  leftIcon,
  size = 'md',
  disabled = false,
  className = '',
  panelWidth = 240,
  searchable = false,
  searchPlaceholder = 'Filter options...',
}) => {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listId = useId();

  const selectedOption = options.find((o) => o.value === value);

  const visibleOptions = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description?.toLowerCase().includes(q) ?? false)
    );
  }, [filterText, options]);

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      if (!prev) {
        setFilterText('');
        const idx = options.findIndex((o) => o.value === value);
        setHighlightIdx(idx >= 0 ? idx : 0);
      }
      return !prev;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightIdx(0);
      } else {
        setHighlightIdx((i) => Math.min(visibleOptions.length - 1, i + 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && open && visibleOptions[highlightIdx]) {
      e.preventDefault();
      const opt = visibleOptions[highlightIdx];
      if (!opt.disabled) {
        onChange(opt.value);
        setOpen(false);
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] mb-1.5">
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || label || placeholder}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`w-full crystal-glass crystal-sheen flex items-center justify-between gap-2 font-semibold text-[#2C1E15] dark:text-[#F4F1F8] transition-all duration-200 hover:border-[#6F4E37]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/45 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${
          open ? 'ring-2 ring-[#6F4E37]/35 border-[#6F4E37]/40' : ''
        } ${SELECT_HEIGHT[size]}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {(leftIcon || selectedOption?.icon) && (
            <span className="text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
              {selectedOption?.icon ?? leftIcon}
            </span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <LiquidPortalPopover
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        desiredWidth={panelWidth}
        estimatedHeight={searchable ? 310 : 250}
        matchTriggerWidth
      >
        <div className="p-1.5">
          {searchable && (
            <div className="p-1.5 pb-2">
              <div className="flex items-center gap-2 h-9 px-2.5 rounded-xl bg-white/75 dark:bg-white/8 border border-[#6F4E37]/15">
                <Search className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={searchPlaceholder}
                  autoFocus
                  className="w-full bg-transparent text-xs text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[#5A463B]/55 focus:outline-none"
                />
              </div>
            </div>
          )}

          <ul
            id={listId}
            role="listbox"
            className="max-h-60 overflow-y-auto space-y-0.5 p-0.5"
          >
            {visibleOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[var(--role-text-muted)]">
                No matching options
              </li>
            ) : (
              visibleOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIdx;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      disabled={opt.disabled}
                      onMouseEnter={() => setHighlightIdx(idx)}
                      onClick={() => {
                        if (opt.disabled) return;
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        isSelected
                          ? 'crystal-mocha-surface text-[#F7F6F4]'
                          : isHighlighted
                          ? 'bg-[#E6E0F0]/85 dark:bg-white/12 text-[#2C1E15] dark:text-[#F4F1F8]'
                          : 'text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {opt.icon && (
                          <span
                            className={`shrink-0 ${
                              isSelected ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                            }`}
                          >
                            {opt.icon}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs font-bold truncate">{opt.label}</span>
                          {opt.description && (
                            <span
                              className={`block text-[11px] truncate ${
                                isSelected ? 'text-[#E5E4E2]/85' : 'text-[var(--role-text-muted)]'
                              }`}
                            >
                              {opt.description}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex items-center gap-1.5 shrink-0">
                        {opt.badge && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-[#6F4E37]/10 text-[#6F4E37] dark:bg-white/10 dark:text-[#E6E0F0]'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                        {isSelected && <Check className="h-3.5 w-3.5 text-[#E6E0F0]" />}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </LiquidPortalPopover>
    </div>
  );
};

export const LiquidGlassDropdown = LiquidGlassSelect;
export type LiquidGlassDropdownProps = LiquidGlassSelectProps;

/* ============================================================================
 * 2. LiquidGlassDatePicker (Single Date & Date Range Liquid Crystal Calendar)
 * ========================================================================== */
export interface DateRangeValue {
  start: string;
  end: string;
}

export interface LiquidGlassDatePickerProps {
  label?: string;
  ariaLabel?: string;
  mode?: 'single' | 'range';
  value?: string;
  onChange?: (iso: string) => void;
  rangeValue?: DateRangeValue;
  onRangeChange?: (range: DateRangeValue) => void;
  minDate?: string;
  maxDate?: string;
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  compact?: boolean;
  className?: string;
}

export const LiquidGlassDatePicker: React.FC<LiquidGlassDatePickerProps> = ({
  label,
  ariaLabel,
  mode = 'single',
  value = '',
  onChange,
  rangeValue,
  onRangeChange,
  minDate,
  maxDate,
  placeholder = 'Select date',
  size = 'md',
  compact = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [pickingEnd, setPickingEnd] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months'>('days');
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const initialFocus =
    parseIsoDate(mode === 'range' ? rangeValue?.start : value) ?? new Date();
  const [viewYear, setViewYear] = useState(initialFocus.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialFocus.getMonth());

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);

  const grid = useMemo(
    () =>
      buildCalendarGrid({
        year: viewYear,
        month: viewMonth,
        selectedIso: mode === 'single' ? value : null,
        rangeStartIso: mode === 'range' ? rangeValue?.start : null,
        rangeEndIso: mode === 'range' ? rangeValue?.end : null,
        minIso: minDate,
        maxIso: maxDate,
        todayIso,
      }),
    [maxDate, minDate, mode, rangeValue?.end, rangeValue?.start, todayIso, value, viewMonth, viewYear]
  );

  const displayLabel = useMemo(() => {
    if (mode === 'range') {
      if (rangeValue?.start && rangeValue?.end) {
        return `${formatDisplayDate(rangeValue.start, true)} – ${formatDisplayDate(rangeValue.end, true)}`;
      }
      if (rangeValue?.start) {
        return `${formatDisplayDate(rangeValue.start, true)} – Select end`;
      }
      return placeholder;
    }
    return value ? formatDisplayDate(value, compact) : placeholder;
  }, [compact, mode, placeholder, rangeValue?.end, rangeValue?.start, value]);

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

  const handleSelectDay = (iso: string, disabled: boolean) => {
    if (disabled) return;
    if (mode === 'single') {
      onChange?.(iso);
      setOpen(false);
      return;
    }

    if (!pickingEnd || !rangeValue?.start) {
      onRangeChange?.({ start: iso, end: iso });
      setPickingEnd(true);
    } else {
      const start =
        compareIsoDates(iso, rangeValue.start) < 0 ? iso : rangeValue.start;
      const end =
        compareIsoDates(iso, rangeValue.start) < 0 ? rangeValue.start : iso;
      onRangeChange?.({ start, end });
      setPickingEnd(false);
      setOpen(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] mb-1.5">
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || label || placeholder}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setViewMode('days');
          setOpen((o) => !o);
        }}
        className={`w-full crystal-glass crystal-sheen flex items-center justify-between gap-2 font-semibold text-[#2C1E15] dark:text-[#F4F1F8] transition-all duration-200 hover:border-[#6F4E37]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/45 cursor-pointer ${
          open ? 'ring-2 ring-[#6F4E37]/35 border-[#6F4E37]/40' : ''
        } ${SELECT_HEIGHT[size]}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <Calendar className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
          <span className="truncate tabular-nums">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <LiquidPortalPopover
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        desiredWidth={316}
        estimatedHeight={410}
      >
        <div className="p-4 space-y-3 bg-gradient-to-b from-[#E6E0F0]/55 via-white/30 to-[#E5E4E2]/45 dark:from-[#2F2536]/60 dark:to-[#241B17]/60">
          {/* Calendar Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="h-8 w-8 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#F4F1F8] hover:bg-[#E6E0F0] dark:hover:bg-white/12 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'days' ? 'months' : 'days'))}
              className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {MONTH_NAMES[viewMonth]} {viewYear}
            </button>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="h-8 w-8 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#F4F1F8] hover:bg-[#E6E0F0] dark:hover:bg-white/12 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {viewMode === 'months' ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-center gap-3 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  className="px-2.5 py-1 rounded-lg hover:bg-[#E6E0F0]/80 cursor-pointer"
                >
                  {viewYear - 1}
                </button>
                <span className="px-3 py-1 rounded-lg crystal-mocha-surface text-white">
                  {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  className="px-2.5 py-1 rounded-lg hover:bg-[#E6E0F0]/80 cursor-pointer"
                >
                  {viewYear + 1}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_NAMES.map((mName, idx) => (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setViewMonth(idx);
                      setViewMode('days');
                    }}
                    className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      idx === viewMonth
                        ? 'crystal-mocha-surface text-white'
                        : 'hover:bg-[#E6E0F0]/80 dark:hover:bg-white/10 text-[#2C1E15] dark:text-[#F4F1F8]'
                    }`}
                  >
                    {mName.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_SHORT.map((wd) => (
                  <span
                    key={wd}
                    className="text-[11px] font-bold text-[#6F4E37]/80 dark:text-[#E6E0F0]/75 py-1"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              {/* Calendar Date Cells */}
              <div className="grid grid-cols-7 gap-1">
                {grid.map((cell) => (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={cell.isDisabled}
                    aria-label={formatDisplayDate(cell.iso)}
                    aria-pressed={cell.isSelected}
                    onClick={() => handleSelectDay(cell.iso, cell.isDisabled)}
                    className={`h-9 w-full rounded-xl text-xs font-bold tabular-nums transition-all duration-150 relative cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      cell.isSelected
                        ? 'crystal-mocha-surface text-[#F7F6F4] scale-[1.03]'
                        : cell.isInRange
                        ? 'bg-[#6F4E37]/18 dark:bg-[#E6E0F0]/22 text-[#3B281B] dark:text-[#F4F1F8]'
                        : cell.isCurrentMonth
                        ? 'text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0] dark:hover:bg-white/14'
                        : 'text-[#5A463B]/40 dark:text-[#E5E4E2]/35 hover:bg-[#E6E0F0]/50'
                    } ${
                      cell.isToday && !cell.isSelected
                        ? 'ring-1.5 ring-[#6F4E37] dark:ring-[#E6E0F0]'
                        : ''
                    }`}
                  >
                    {cell.day}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Footer Quick Actions */}
          <div className="pt-2.5 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                handleSelectDay(todayIso, false);
              }}
              className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
            >
              Today
            </button>
            {mode === 'range' && (
              <span className="text-[var(--role-text-muted)]">
                {pickingEnd ? 'Pick end date' : 'Pick range'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-semibold text-[var(--role-text-muted)] hover:text-[#2C1E15] dark:hover:text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </LiquidPortalPopover>
    </div>
  );
};

/* ============================================================================
 * 3. LiquidGlassTimePicker
 * ========================================================================== */
export interface TimeSlotOption {
  value: string;
  label?: string;
  available?: boolean;
  note?: string;
}

export interface LiquidGlassTimePickerProps {
  label?: string;
  value: string;
  slots: TimeSlotOption[];
  onChange: (value: string) => void;
  durationMinutes?: number;
  onDurationChange?: (minutes: number) => void;
  durationOptions?: number[];
  className?: string;
}

export const LiquidGlassTimePicker: React.FC<LiquidGlassTimePickerProps> = ({
  label = 'Preferred Time',
  value,
  slots,
  onChange,
  durationMinutes,
  onDurationChange,
  durationOptions = [60, 90, 120],
  className = '',
}) => (
  <div className={`space-y-3 ${className}`}>
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
        <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
        <span>{label}</span>
      </span>
      <span className="text-[11px] font-medium text-[var(--role-text-muted)]">
        {slots.filter((s) => s.available !== false).length} slots open
      </span>
    </div>

    <div className="grid grid-cols-3 gap-2">
      {slots.map((slot) => {
        const isAvailable = slot.available !== false;
        const isSelected = slot.value === value;
        return (
          <motion.button
            key={slot.value}
            type="button"
            disabled={!isAvailable}
            whileTap={isAvailable ? { scale: 0.96 } : undefined}
            aria-pressed={isSelected}
            onClick={() => isAvailable && onChange(slot.value)}
            className={`relative h-11 rounded-2xl px-2 text-xs font-bold tabular-nums transition-all duration-150 flex flex-col items-center justify-center ${
              isSelected
                ? 'crystal-mocha-surface text-[#F7F6F4] border border-white/25 cursor-pointer'
                : isAvailable
                ? 'crystal-glass text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/80 dark:hover:bg-white/12 cursor-pointer'
                : 'bg-[#E5E4E2]/45 dark:bg-white/4 text-[var(--role-text-muted)]/50 border border-dashed border-[#6F4E37]/15 line-through cursor-not-allowed'
            }`}
          >
            <span>{slot.label ?? slot.value}</span>
            {!isAvailable && (
              <span className="text-[9px] font-semibold no-underline opacity-80">Full</span>
            )}
          </motion.button>
        );
      })}
    </div>

    {onDurationChange && durationMinutes !== undefined && (
      <div className="pt-1 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--role-text-muted)]">
          Dining duration
        </span>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl crystal-glass">
          {durationOptions.map((mins) => {
            const active = durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => onDurationChange(mins)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'crystal-mocha-surface text-white'
                    : 'text-[#4A3323] dark:text-[#E5E4E2] hover:bg-[#E6E0F0]/70'
                }`}
              >
                {mins}m
              </button>
            );
          })}
        </div>
      </div>
    )}
  </div>
);

/* ============================================================================
 * 4. LiquidGlassTabs (Smooth Framer Motion sliding Mocha crystal indicator)
 * ========================================================================== */
export interface LiquidTabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface LiquidGlassTabsProps {
  tabs: LiquidTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutGroupId?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const LiquidGlassTabs: React.FC<LiquidGlassTabsProps> = ({
  tabs,
  activeId,
  onChange,
  layoutGroupId = 'liquid-crystal-tabs',
  size = 'md',
  className = '',
}) => (
  <div
    role="tablist"
    className={`inline-flex items-center gap-1 p-1.5 rounded-2xl crystal-glass max-w-full overflow-x-auto no-scrollbar ${className}`}
  >
    {tabs.map((tab) => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`relative rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 ${
            size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs'
          } ${
            active
              ? 'text-[#F7F6F4]'
              : 'text-[#4A3323] dark:text-[#E5E4E2]/85 hover:bg-[#E6E0F0]/60 dark:hover:bg-white/8'
          }`}
        >
          {active && (
            <motion.span
              layoutId={layoutGroupId}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-xl crystal-mocha-surface"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[#6F4E37]/10 text-[#6F4E37] dark:bg-white/10 dark:text-[#E6E0F0]'
                }`}
              >
                {tab.count}
              </span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

/* ============================================================================
 * 5. LiquidGlassCheckbox
 * ========================================================================== */
export interface LiquidGlassCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const LiquidGlassCheckbox: React.FC<LiquidGlassCheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={`group flex items-start gap-3 p-3 rounded-2xl transition-colors select-none ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'hover:bg-[#E6E0F0]/65 dark:hover:bg-white/8 cursor-pointer'
      } ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <motion.span
        whileTap={disabled ? undefined : { scale: 0.9 }}
        className={`mt-0.5 h-5 w-5 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 border ${
          checked
            ? 'crystal-mocha-surface border-[#6F4E37] text-white'
            : 'bg-white/75 dark:bg-white/8 border-[#6F4E37]/25 dark:border-white/25 group-hover:border-[#6F4E37]'
        }`}
      >
        <AnimatePresence>
          {checked && (
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      <span className="min-w-0">
        <span className="block text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{label}</span>
        {description && (
          <span className="block text-[11px] text-[var(--role-text-muted)] mt-0.5 leading-relaxed">
            {description}
          </span>
        )}
      </span>
    </label>
  );
};

/* ============================================================================
 * 6. LiquidGlassRadio (Radio Group)
 * ========================================================================== */
export interface LiquidRadioOption {
  value: string;
  label: string;
  description?: string;
}

export interface LiquidGlassRadioProps {
  name?: string;
  label?: string;
  value: string;
  options: LiquidRadioOption[];
  onChange: (value: string) => void;
  direction?: 'row' | 'column';
  className?: string;
}

export const LiquidGlassRadio: React.FC<LiquidGlassRadioProps> = ({
  name,
  label,
  value,
  options,
  onChange,
  direction = 'row',
  className = '',
}) => {
  const autoName = useId();
  const groupName = name || autoName;
  return (
    <div role="radiogroup" aria-label={label} className={`space-y-2 ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
          {label}
        </span>
      )}
      <div
        className={
          direction === 'row'
            ? 'flex flex-wrap gap-2'
            : 'flex flex-col gap-2'
        }
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <label
              key={opt.value}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all duration-150 cursor-pointer ${
                selected
                  ? 'bg-[#E6E0F0]/85 dark:bg-[#3A2B3D]/80 border-[#6F4E37] shadow-xs'
                  : 'crystal-glass hover:bg-[#E6E0F0]/55 dark:hover:bg-white/8'
              }`}
            >
              <input
                type="radio"
                name={groupName}
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span
                className={`h-4.5 w-4.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  selected
                    ? 'border-[#6F4E37] bg-white dark:bg-[#241B17]'
                    : 'border-[#6F4E37]/35 dark:border-white/30 bg-white/60 dark:bg-white/5'
                }`}
              >
                {selected && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                    className="h-2.5 w-2.5 rounded-full bg-[#6F4E37] dark:bg-[#E6E0F0]"
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {opt.label}
                </span>
                {opt.description && (
                  <span className="block text-[11px] text-[var(--role-text-muted)]">
                    {opt.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. LiquidGlassSwitch
 * ========================================================================== */
export interface LiquidGlassSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const LiquidGlassSwitch: React.FC<LiquidGlassSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => (
  <div
    className={`flex items-center justify-between gap-4 ${
      label ? 'p-3.5 rounded-2xl crystal-glass' : ''
    } ${className}`}
  >
    {(label || description) && (
      <div className="min-w-0">
        {label && (
          <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{label}</p>
        )}
        {description && (
          <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">{description}</p>
        )}
      </div>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? 'Toggle switch'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 rounded-full p-0.5 transition-colors duration-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 disabled:opacity-50 cursor-pointer ${
        checked
          ? 'crystal-mocha-surface'
          : 'bg-[#E5E4E2] dark:bg-white/15 border border-[#6F4E37]/20'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className={`block h-6 w-6 rounded-full bg-white shadow-md ${
          checked ? 'ml-auto' : 'ml-0'
        }`}
      />
    </button>
  </div>
);

/* ============================================================================
 * 8. LiquidGlassSelectionChip
 * ========================================================================== */
export interface LiquidGlassSelectionChipProps {
  label: string;
  selected?: boolean;
  icon?: React.ReactNode;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
}

export const LiquidGlassSelectionChip: React.FC<LiquidGlassSelectionChipProps> = ({
  label,
  selected = false,
  icon,
  onClick,
  onRemove,
  className = '',
}) => (
  <motion.button
    type="button"
    whileTap={{ scale: 0.96 }}
    aria-pressed={selected}
    onClick={onClick}
    className={`h-9 px-3.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/45 ${
      selected
        ? 'crystal-mocha-surface text-[#F7F6F4] border border-white/25'
        : 'crystal-glass text-[#4A3323] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/80 dark:hover:bg-white/10'
    } ${className}`}
  >
    {icon && <span className="shrink-0">{icon}</span>}
    <span>{label}</span>
    {onRemove && (
      <span
        role="button"
        tabIndex={0}
        aria-label={`Remove ${label}`}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }
        }}
        className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
      >
        <X className="h-3 w-3" />
      </span>
    )}
  </motion.button>
);

/* ============================================================================
 * 9. LiquidGlassMultiSelect
 * ========================================================================== */
export interface LiquidGlassMultiSelectProps {
  label?: string;
  placeholder?: string;
  options: LiquidSelectOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  className?: string;
}

export const LiquidGlassMultiSelect: React.FC<LiquidGlassMultiSelectProps> = ({
  label,
  placeholder = 'Select features',
  options,
  selectedValues,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const toggleValue = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const summaryLabel =
    selectedValues.length === 0
      ? placeholder
      : selectedValues.length === 1
      ? options.find((o) => o.value === selectedValues[0])?.label ?? '1 selected'
      : `${selectedValues.length} selected`;

  return (
    <div className={`relative ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] mb-1.5">
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full h-11 px-3.5 rounded-2xl crystal-glass crystal-sheen flex items-center justify-between gap-2 text-sm font-semibold text-[#2C1E15] dark:text-[#F4F1F8] cursor-pointer ${
          open ? 'ring-2 ring-[#6F4E37]/35' : ''
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <Sparkles className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
          <span className="truncate">{summaryLabel}</span>
          {selectedValues.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-lg crystal-mocha-surface text-white text-[10px] font-bold tabular-nums">
              {selectedValues.length}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <LiquidPortalPopover
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        desiredWidth={270}
        estimatedHeight={280}
        matchTriggerWidth
      >
        <div className="p-2 space-y-1">
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {options.map((opt) => (
              <LiquidGlassCheckbox
                key={opt.value}
                checked={selectedValues.includes(opt.value)}
                onChange={() => toggleValue(opt.value)}
                label={opt.label}
                description={opt.description}
                className="!p-2.5"
              />
            ))}
          </div>
          <div className="pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between px-2">
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[11px] font-bold text-[var(--role-text-muted)] hover:text-[#6F4E37] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1 rounded-xl crystal-mocha-surface text-white text-[11px] font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </LiquidPortalPopover>
    </div>
  );
};

/* ============================================================================
 * 10. LiquidGlassFilterPanel
 * ========================================================================== */
export interface LiquidGlassFilterPanelProps {
  title?: string;
  activeCount: number;
  resultSummary?: string;
  onClearAll?: () => void;
  onApply?: () => void;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  chipsSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const LiquidGlassFilterPanel: React.FC<LiquidGlassFilterPanelProps> = ({
  title = 'Refine Selection',
  activeCount,
  resultSummary,
  onClearAll,
  onApply,
  collapsible = true,
  defaultExpanded = true,
  chipsSlot,
  children,
  className = '',
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className={`crystal-glass-strong rounded-3xl p-5 space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!collapsible}
            onClick={() => collapsible && setExpanded((e) => !e)}
            className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] cursor-pointer disabled:cursor-default"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{title}</span>
            {activeCount > 0 && (
              <span className="px-2 py-0.5 rounded-lg crystal-mocha-surface text-white text-[10px] font-bold tabular-nums">
                {activeCount}
              </span>
            )}
            {collapsible && (
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  expanded ? 'rotate-180' : ''
                }`}
              />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {resultSummary && (
            <span className="text-xs font-semibold text-[var(--role-text-muted)] tabular-nums">
              {resultSummary}
            </span>
          )}
          {activeCount > 0 && onClearAll && (
            <button
              type="button"
              onClick={onClearAll}
              className="h-8 px-3 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 hover:bg-[#E6E0F0] text-xs font-bold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Clear All</span>
            </button>
          )}
          {onApply && (
            <button
              type="button"
              onClick={onApply}
              className="h-8 px-3.5 rounded-xl crystal-mocha-surface text-xs font-bold text-[#F7F6F4] hover:brightness-110 transition-all cursor-pointer"
            >
              Apply Filters
            </button>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-4 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {chipsSlot && (
        <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center gap-2">
          {chipsSlot}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 11. LiquidGlassSearchSuggestions (Autocomplete + History + Nearby)
 * ========================================================================== */
export interface SearchSuggestionItem {
  id: string;
  label: string;
  subtitle?: string;
  category: 'restaurant' | 'cuisine' | 'location' | 'recent';
  value: string;
}

export interface LiquidGlassSearchSuggestionsProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (item: SearchSuggestionItem) => void;
  onSubmit?: () => void;
  suggestions: SearchSuggestionItem[];
  placeholder?: string;
  storageKey?: string;
  size?: 'md' | 'lg';
  className?: string;
}

export const LiquidGlassSearchSuggestions: React.FC<LiquidGlassSearchSuggestionsProps> = ({
  value,
  onChange,
  onSelectSuggestion,
  onSubmit,
  suggestions,
  placeholder = 'Restaurant, cuisine, or city...',
  storageKey = 'restora_recent_searches',
  size = 'md',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : ['Udaipur', 'Rajasthani Royal'];
    } catch {
      return ['Udaipur', 'Rajasthani Royal'];
    }
  });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 4);
    setRecent(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filteredSuggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return suggestions.slice(0, 6);
    return suggestions
      .filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          (s.subtitle?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 6);
  }, [suggestions, value]);

  const handleChoose = (item: SearchSuggestionItem) => {
    onChange(item.value);
    saveRecent(item.label);
    onSelectSuggestion?.(item);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex items-center gap-2.5 crystal-glass crystal-sheen px-3.5 transition-all ${
          size === 'lg' ? 'h-12 rounded-2xl' : 'h-11 rounded-2xl'
        } ${open ? 'ring-2 ring-[#6F4E37]/35 border-[#6F4E37]/40' : ''}`}
      >
        <Search className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        <input
          type="search"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              saveRecent(value);
              setOpen(false);
              onSubmit?.();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-transparent text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[#5A463B]/60 dark:placeholder:text-[#E5E4E2]/55 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="h-6 w-6 rounded-lg hover:bg-[#6F4E37]/10 inline-flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <LiquidPortalPopover
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={containerRef}
        desiredWidth={340}
        estimatedHeight={320}
        matchTriggerWidth
      >
        <div className="p-2 space-y-2 max-h-80 overflow-y-auto">
          {!value.trim() && recent.length > 0 && (
            <div className="space-y-1">
              <p className="px-2.5 pt-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Recent Searches
              </p>
              <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      handleChoose({
                        id: `recent-${term}`,
                        label: term,
                        category: 'recent',
                        value: term,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 hover:bg-[#6F4E37] hover:text-white text-[11px] font-semibold text-[#4A3323] dark:text-[#F4F1F8] transition-colors cursor-pointer"
                  >
                    <History className="h-3 w-3" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-0.5">
            <p className="px-2.5 pt-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              {value.trim() ? 'Matching Suggestions' : 'Popular Destinations & Venues'}
            </p>
            {filteredSuggestions.length === 0 ? (
              <p className="px-3 py-4 text-xs text-[var(--role-text-muted)] text-center">
                Press Enter to search “{value}”
              </p>
            ) : (
              filteredSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleChoose(item)}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E6E0F0]/80 dark:hover:bg-white/10 flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="h-7 w-7 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center justify-center shrink-0">
                      {item.category === 'location' ? (
                        <MapPin className="h-3.5 w-3.5" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                        {item.label}
                      </span>
                      {item.subtitle && (
                        <span className="block text-[11px] text-[var(--role-text-muted)] truncate">
                          {item.subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                    {item.category}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </LiquidPortalPopover>
    </div>
  );
};
