import type { FloorTableShape, FloorTableStatus } from '../data/indianDemoData';

export interface ChairCoordinate {
  index: number;
  /** Offset from table center in px */
  dx: number;
  dy: number;
  /** Rotation angle facing the table center in degrees */
  angleDeg: number;
}

export interface TableDimensions {
  width: number;
  height: number;
}

export function getTableDimensions(shape: FloorTableShape, capacity: number): TableDimensions {
  if (shape === 'round') {
    const d = capacity >= 6 ? 82 : capacity >= 4 ? 74 : 68;
    return { width: d, height: d };
  }
  if (shape === 'square') {
    return { width: 72, height: 72 };
  }
  if (shape === 'booth') {
    const w = capacity >= 6 ? 116 : 94;
    return { width: w, height: 64 };
  }
  // rectangular
  const w = capacity >= 8 ? 132 : capacity >= 6 ? 108 : 90;
  return { width: w, height: 66 };
}

/**
 * Pure deterministic layout placing exact chairs around round, square,
 * rectangular, and booth tables.
 */
export function computeChairPositions(
  shape: FloorTableShape,
  capacity: number
): ChairCoordinate[] {
  const count = Math.max(1, Math.min(12, Math.round(capacity)));
  const dims = getTableDimensions(shape, count);
  const chairs: ChairCoordinate[] = [];

  if (shape === 'round') {
    const radius = dims.width / 2 + 16;
    for (let i = 0; i < count; i++) {
      const rad = (2 * Math.PI * i) / count - Math.PI / 2;
      chairs.push({
        index: i,
        dx: Math.round(Math.cos(rad) * radius),
        dy: Math.round(Math.sin(rad) * radius),
        angleDeg: Math.round((rad * 180) / Math.PI + 90),
      });
    }
    return chairs;
  }

  if (shape === 'booth') {
    // Bench seating along top & bottom sides
    const topCount = Math.ceil(count / 2);
    const bottomCount = count - topCount;
    const spacingTop = dims.width / (topCount + 1);
    const spacingBottom = bottomCount > 0 ? dims.width / (bottomCount + 1) : 0;

    for (let i = 0; i < topCount; i++) {
      chairs.push({
        index: chairs.length,
        dx: Math.round(-dims.width / 2 + spacingTop * (i + 1)),
        dy: Math.round(-dims.height / 2 - 15),
        angleDeg: 0,
      });
    }
    for (let i = 0; i < bottomCount; i++) {
      chairs.push({
        index: chairs.length,
        dx: Math.round(-dims.width / 2 + spacingBottom * (i + 1)),
        dy: Math.round(dims.height / 2 + 15),
        angleDeg: 180,
      });
    }
    return chairs;
  }

  // square & rectangular: top + bottom, plus head chairs for 6+ rectangular
  const hasEnds = shape === 'rectangular' && count >= 6;
  const sideSeats = hasEnds ? count - 2 : count;
  const topCount = Math.ceil(sideSeats / 2);
  const bottomCount = sideSeats - topCount;
  const topStep = dims.width / (topCount + 1);
  const bottomStep = bottomCount > 0 ? dims.width / (bottomCount + 1) : 0;

  for (let i = 0; i < topCount; i++) {
    chairs.push({
      index: chairs.length,
      dx: Math.round(-dims.width / 2 + topStep * (i + 1)),
      dy: Math.round(-dims.height / 2 - 15),
      angleDeg: 0,
    });
  }
  for (let i = 0; i < bottomCount; i++) {
    chairs.push({
      index: chairs.length,
      dx: Math.round(-dims.width / 2 + bottomStep * (i + 1)),
      dy: Math.round(dims.height / 2 + 15),
      angleDeg: 180,
    });
  }
  if (hasEnds) {
    chairs.push({
      index: chairs.length,
      dx: Math.round(-dims.width / 2 - 16),
      dy: 0,
      angleDeg: 270,
    });
    chairs.push({
      index: chairs.length,
      dx: Math.round(dims.width / 2 + 16),
      dy: 0,
      angleDeg: 90,
    });
  }

  return chairs;
}

export const TABLE_CATEGORY_LABELS: Record<
  import('../data/indianDemoData').FloorTableCategory,
  string
> = {
  two_seater: 'Two-Seater',
  four_seater: 'Four-Seater',
  six_seater: 'Six-Seater',
  eight_seater: 'Eight-Seater',
  family: 'Family Table',
  window_side: 'Window-Side',
  private_dining: 'Private Dining',
  outdoor: 'Outdoor Terrace',
};

export const FLOOR_STATUS_LABELS: Record<FloorTableStatus, string> = {
  available: 'Available',
  reserved: 'Reserved',
  occupied: 'Occupied',
  cleaning: 'Cleaning',
  unavailable: 'Unavailable',
};

export interface PartySeatEvaluation {
  eligible: boolean;
  dimmed: boolean;
  highlightedChairs: number;
  reason?: string;
}

export function evaluateTableForParty(
  capacity: number,
  status: FloorTableStatus,
  guestCount?: number,
  unavailableReason?: string
): PartySeatEvaluation {
  if (status === 'unavailable') {
    return {
      eligible: false,
      dimmed: true,
      highlightedChairs: 0,
      reason: unavailableReason || 'Temporarily unavailable',
    };
  }
  if (!guestCount || guestCount <= 0) {
    return { eligible: status === 'available', dimmed: false, highlightedChairs: 0 };
  }
  if (capacity < guestCount) {
    return {
      eligible: false,
      dimmed: true,
      highlightedChairs: 0,
      reason: `Seats up to ${capacity} (needs ${guestCount})`,
    };
  }
  if (status !== 'available') {
    return {
      eligible: false,
      dimmed: true,
      highlightedChairs: 0,
      reason: `Currently ${FLOOR_STATUS_LABELS[status].toLowerCase()}`,
    };
  }
  return {
    eligible: true,
    dimmed: false,
    highlightedChairs: Math.min(guestCount, capacity),
  };
}

export function snapToGrid(
  value: number,
  gridSize = 20,
  min = 40,
  max = 720
): number {
  const snapped = Math.round(value / gridSize) * gridSize;
  return Math.max(min, Math.min(max, snapped));
}

export function clampZoom(zoom: number, min = 0.75, max = 1.65): number {
  return Number(Math.max(min, Math.min(max, zoom)).toFixed(2));
}

export function clampPan(
  pan: { x: number; y: number },
  zoom: number,
  maxOffset = 220
): { x: number; y: number } {
  const bound = Math.round(maxOffset * Math.max(0.5, zoom));
  return {
    x: Math.max(-bound, Math.min(bound, Math.round(pan.x))),
    y: Math.max(-bound, Math.min(bound, Math.round(pan.y))),
  };
}
