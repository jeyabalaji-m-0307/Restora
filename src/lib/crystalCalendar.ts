export interface CalendarCell {
  iso: string;
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isDisabled: boolean;
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
}

export interface PopoverRect {
  top: number;
  left: number;
  width: number;
  placement: 'bottom' | 'top';
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const WEEKDAY_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIsoDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function formatDisplayDate(iso: string | null | undefined, compact = false): string {
  const d = parseIsoDate(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(compact ? {} : { year: 'numeric' }),
  });
}

export function compareIsoDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export interface CalendarGridOptions {
  year: number;
  month: number; // 0-indexed
  selectedIso?: string | null;
  rangeStartIso?: string | null;
  rangeEndIso?: string | null;
  minIso?: string | null;
  maxIso?: string | null;
  todayIso?: string;
}

export function buildCalendarGrid(options: CalendarGridOptions): CalendarCell[] {
  const {
    year,
    month,
    selectedIso = null,
    rangeStartIso = null,
    rangeEndIso = null,
    minIso = null,
    maxIso = null,
    todayIso = formatIsoDate(new Date()),
  } = options;

  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);

  const normalizedStart =
    rangeStartIso && rangeEndIso && compareIsoDates(rangeStartIso, rangeEndIso) > 0
      ? rangeEndIso
      : rangeStartIso;
  const normalizedEnd =
    rangeStartIso && rangeEndIso && compareIsoDates(rangeStartIso, rangeEndIso) > 0
      ? rangeStartIso
      : rangeEndIso;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    const iso = formatIsoDate(cellDate);
    const isDisabled =
      Boolean(minIso && compareIsoDates(iso, minIso) < 0) ||
      Boolean(maxIso && compareIsoDates(iso, maxIso) > 0);

    const isRangeStart = Boolean(normalizedStart && iso === normalizedStart);
    const isRangeEnd = Boolean(normalizedEnd && iso === normalizedEnd);
    const isInRange = Boolean(
      normalizedStart &&
        normalizedEnd &&
        compareIsoDates(iso, normalizedStart) > 0 &&
        compareIsoDates(iso, normalizedEnd) < 0
    );
    const isSelected = Boolean((selectedIso && iso === selectedIso) || isRangeStart || isRangeEnd);

    cells.push({
      iso,
      day: cellDate.getDate(),
      month: cellDate.getMonth(),
      year: cellDate.getFullYear(),
      isCurrentMonth: cellDate.getMonth() === month && cellDate.getFullYear() === year,
      isToday: iso === todayIso,
      isDisabled,
      isSelected,
      isRangeStart,
      isRangeEnd,
      isInRange,
    });
  }
  return cells;
}

/**
 * Computes viewport-safe fixed coordinates for floating portal popovers so dropdowns
 * and calendars never clip off-screen on mobile or desktop.
 */
export function clampPopoverPosition(
  trigger: { top: number; bottom: number; left: number; width: number },
  desiredWidth: number,
  estimatedHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  gap = 8,
  margin = 12
): PopoverRect {
  const safeWidth = Math.min(desiredWidth, Math.max(220, viewportWidth - margin * 2));
  const maxLeft = Math.max(margin, viewportWidth - safeWidth - margin);
  const left = Math.min(Math.max(margin, trigger.left), maxLeft);

  const spaceBelow = viewportHeight - trigger.bottom - gap - margin;
  const spaceAbove = trigger.top - gap - margin;
  const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

  const top = openUpward
    ? Math.max(margin, trigger.top - gap - Math.min(estimatedHeight, spaceAbove))
    : Math.min(viewportHeight - margin - 60, trigger.bottom + gap);

  return {
    top,
    left,
    width: safeWidth,
    placement: openUpward ? 'top' : 'bottom',
  };
}
