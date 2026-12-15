import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarGrid,
  clampPopoverPosition,
  formatDisplayDate,
  formatIsoDate,
  parseIsoDate,
} from './crystalCalendar';

test('parseIsoDate and formatIsoDate handle valid and invalid dates safely', () => {
  const d = parseIsoDate('2026-12-10');
  assert.ok(d);
  assert.equal(formatIsoDate(d), '2026-12-10');
  assert.equal(parseIsoDate('2026-02-31'), null);
  assert.equal(parseIsoDate('not-a-date'), null);
  assert.ok(formatDisplayDate('2026-12-10').includes('Dec'));
});

test('buildCalendarGrid produces 42 cells with accurate selection, range, today, and disabled states', () => {
  const grid = buildCalendarGrid({
    year: 2026,
    month: 11, // December
    rangeStartIso: '2026-12-10',
    rangeEndIso: '2026-12-14',
    minIso: '2026-12-08',
    todayIso: '2026-12-10',
  });

  assert.equal(grid.length, 42);
  const dec7 = grid.find((c) => c.iso === '2026-12-07');
  const dec10 = grid.find((c) => c.iso === '2026-12-10');
  const dec12 = grid.find((c) => c.iso === '2026-12-12');
  const dec14 = grid.find((c) => c.iso === '2026-12-14');

  assert.equal(dec7?.isDisabled, true);
  assert.equal(dec10?.isToday, true);
  assert.equal(dec10?.isRangeStart, true);
  assert.equal(dec10?.isSelected, true);
  assert.equal(dec12?.isInRange, true);
  assert.equal(dec14?.isRangeEnd, true);
});

test('clampPopoverPosition prevents horizontal overflow on narrow mobile screens and flips upward near bottom', () => {
  const mobileRect = clampPopoverPosition(
    { top: 120, bottom: 164, left: 260, width: 120 },
    320,
    300,
    390,
    844
  );
  assert.ok(mobileRect.left >= 12);
  assert.ok(mobileRect.left + mobileRect.width <= 390 - 12);
  assert.equal(mobileRect.placement, 'bottom');

  const bottomRect = clampPopoverPosition(
    { top: 760, bottom: 804, left: 20, width: 240 },
    260,
    300,
    1440,
    900
  );
  assert.equal(bottomRect.placement, 'top');
  assert.ok(bottomRect.top < 760);
});
