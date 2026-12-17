import type {
  ChairStyle,
  DiningZoneDefinition,
  DiningZoneId,
  FurnitureCatalogSpec,
  FurnitureCategory,
  FurnitureMaterialFinish,
  LightingPreset,
  SeatDisplayInfo,
  SeatHoldLock,
  SeatStatus,
  SeatWorldTransform,
  VirtualFurnitureItem,
  VirtualSeat,
  VirtualVenueLayout,
  ZoneCameraWaypoint,
} from './virtualDiningTypes';

export const FURNITURE_CATALOG: FurnitureCatalogSpec[] = [
  {
    category: 'circular_marble_table',
    name: 'Circular Carrara Marble Table',
    group: 'Dining Tables',
    defaultSeats: 4,
    width: 1.5,
    depth: 1.5,
    defaultFinish: 'carrara_marble',
    defaultChairStyle: 'velvet_chair',
    description: 'Sculptural round marble top on fluted bronze pedestal with 4 individual velvet chairs.',
  },
  {
    category: 'rectangular_dining_table',
    name: 'Rectangular Fine Dining Table',
    group: 'Dining Tables',
    defaultSeats: 6,
    width: 2.3,
    depth: 1.15,
    defaultFinish: 'espresso_walnut',
    defaultChairStyle: 'leather_chair',
    description: 'Generous 6-seat dining table in dark walnut & brass inlay with leather armchairs.',
  },
  {
    category: 'square_table',
    name: 'Intimate Square Table',
    group: 'Dining Tables',
    defaultSeats: 2,
    width: 1.05,
    depth: 1.05,
    defaultFinish: 'ivory_travertine',
    defaultChairStyle: 'upholstered_chair',
    description: 'Window-side travertine bistro table designed for couples and panoramic views.',
  },
  {
    category: 'wooden_dining_table',
    name: 'Artisan Teak Dining Table',
    group: 'Dining Tables',
    defaultSeats: 4,
    width: 1.65,
    depth: 1.05,
    defaultFinish: 'espresso_walnut',
    defaultChairStyle: 'designer_armchair',
    description: 'Hand-rubbed hardwood dining table paired with sculptural designer armchairs.',
  },
  {
    category: 'executive_table',
    name: 'Royal Private Executive Table',
    group: 'Dining Tables',
    defaultSeats: 8,
    width: 3.1,
    depth: 1.3,
    defaultFinish: 'carrara_marble',
    defaultChairStyle: 'designer_armchair',
    description: 'Private dining suite centerpiece with marble & walnut inlay and 8 velvet armchairs.',
  },
  {
    category: 'two_seater_sofa',
    name: 'Two-Seater Velvet Lounge Sofa',
    group: 'Luxury Sofas',
    defaultSeats: 2,
    width: 1.75,
    depth: 0.9,
    defaultFinish: 'mocha_velvet',
    defaultChairStyle: 'sofa_cushion',
    description: 'Plush two-seat lounge sofa with individual cushion booking and low coffee table.',
  },
  {
    category: 'three_seater_sofa',
    name: 'Three-Seater Champagne Sofa',
    group: 'Luxury Sofas',
    defaultSeats: 3,
    width: 2.35,
    depth: 0.95,
    defaultFinish: 'lavender_velvet',
    defaultChairStyle: 'sofa_cushion',
    description: 'Expansive three-cushion architectural lounge sofa with travertine side table.',
  },
  {
    category: 'curved_lounge_sofa',
    name: 'Curved Grand Lounge Sofa',
    group: 'Luxury Sofas',
    defaultSeats: 4,
    width: 2.6,
    depth: 1.25,
    defaultFinish: 'mocha_velvet',
    defaultChairStyle: 'sofa_cushion',
    description: 'Crescent velvet lounge seating framing a circular marble coffee table.',
  },
  {
    category: 'l_shaped_sofa',
    name: 'L-Shaped Corner Sectional',
    group: 'Luxury Sofas',
    defaultSeats: 4,
    width: 2.4,
    depth: 2.1,
    defaultFinish: 'mocha_velvet',
    defaultChairStyle: 'sofa_cushion',
    description: 'Corner lounge sectional with 4 selectable seat positions and low bronze table.',
  },
  {
    category: 'private_booth',
    name: 'Private Velvet Dining Booth',
    group: 'Lounge & Terrace',
    defaultSeats: 4,
    width: 2.1,
    depth: 1.65,
    defaultFinish: 'lavender_velvet',
    defaultChairStyle: 'sofa_cushion',
    description: 'High-backed acoustic banquette booth with brass partition detailing.',
  },
  {
    category: 'ottoman_cluster',
    name: 'Designer Ottoman & Coffee Table',
    group: 'Lounge & Terrace',
    defaultSeats: 3,
    width: 1.8,
    depth: 1.8,
    defaultFinish: 'ivory_travertine',
    defaultChairStyle: 'upholstered_chair',
    description: 'Three sculpted leather-and-velvet ottomans arranged around a marble coffee table.',
  },
  {
    category: 'terrace_lounge_set',
    name: 'Ocean Terrace Lounge Set',
    group: 'Lounge & Terrace',
    defaultSeats: 4,
    width: 2.2,
    depth: 1.75,
    defaultFinish: 'ivory_travertine',
    defaultChairStyle: 'terrace_chair',
    description: 'Open-air coastal seating with sculpted timber armchairs and travertine lantern table.',
  },
  {
    category: 'garden_dining_set',
    name: 'Botanical Garden Dining Set',
    group: 'Lounge & Terrace',
    defaultSeats: 4,
    width: 1.85,
    depth: 1.25,
    defaultFinish: 'ivory_travertine',
    defaultChairStyle: 'terrace_chair',
    description: 'Al fresco travertine garden table surrounded by olive planters and brass lanterns.',
  },
];

export const ZONE_VIEW_PREFERENCES: Record<DiningZoneId, string> = {
  entrance: 'Grand Marble Atrium & Chandelier',
  main_dining: 'Grand Chandelier & Central Dining Hall',
  ocean_window: 'Panoramic Ocean Horizon (Floor-to-Ceiling Glass)',
  private_dining: 'Intimate Private Suite & Backlit Alabaster',
  luxury_lounge: 'Sculptural Velvet Lounge & Twilight Ambience',
  rooftop_terrace: 'Open-Air Coastal Skyline & Infinity Water Edge',
  garden_pavilion: 'Botanical Courtyard, Olive Planters & Lantern Glow',
};

export const CHAIR_STYLE_LABELS: Record<ChairStyle, string> = {
  velvet_chair: 'Upholstered Velvet Chair',
  leather_chair: 'Sculpted Leather Dining Chair',
  designer_armchair: 'Luxury Designer Armchair',
  upholstered_chair: 'Bespoke Upholstered Chair',
  sofa_cushion: 'Curved Sofa / Booth Cushion',
  terrace_chair: 'Outdoor Garden & Terrace Armchair',
};

const SEAT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export function getCatalogSpec(category: FurnitureCategory): FurnitureCatalogSpec {
  return (
    FURNITURE_CATALOG.find((c) => c.category === category) ?? FURNITURE_CATALOG[0]
  );
}

/**
 * Generates realistic, non-overlapping individual seats around a furniture arrangement.
 */
export function generateSeatsForFurniture(params: {
  furnitureId: string;
  arrangementCode: string;
  category: FurnitureCategory;
  chairStyle: ChairStyle;
  zoneId: DiningZoneId;
  width: number;
  depth: number;
  seatCount?: number;
  presetStatuses?: Partial<Record<number, SeatStatus>>;
}): VirtualSeat[] {
  const spec = getCatalogSpec(params.category);
  const count = Math.max(1, Math.min(10, params.seatCount ?? spec.defaultSeats));
  const viewPreference = ZONE_VIEW_PREFERENCES[params.zoneId];
  const seats: VirtualSeat[] = [];

  const isCircular =
    params.category === 'circular_marble_table' ||
    params.category === 'ottoman_cluster';
  const isLinearSofa =
    params.category === 'two_seater_sofa' ||
    params.category === 'three_seater_sofa';
  const isCurvedSofa = params.category === 'curved_lounge_sofa';
  const isLShaped = params.category === 'l_shaped_sofa';

  for (let i = 0; i < count; i++) {
    const letter = SEAT_LETTERS[i] ?? String(i + 1);
    const seatCode = `${params.arrangementCode}-${letter}`;
    let localX = 0;
    let localZ = 0;
    let localRotationRad = 0;

    if (isCircular) {
      const radius = Math.max(params.width, params.depth) * 0.5 + 0.42;
      const angle = (i / count) * Math.PI * 2 + Math.PI / 4;
      localX = Number((Math.cos(angle) * radius).toFixed(3));
      localZ = Number((Math.sin(angle) * radius).toFixed(3));
      // Face inward toward the center of the table
      localRotationRad = Math.atan2(-localX, -localZ);
    } else if (isLinearSofa) {
      const span = Math.max(0.9, params.width - 0.55);
      const t = count === 1 ? 0.5 : i / (count - 1);
      localX = Number((-span / 2 + t * span).toFixed(3));
      localZ = 0.08;
      // Face forward (+Z) toward coffee table / room view
      localRotationRad = 0;
    } else if (isCurvedSofa) {
      const spanAngle = Math.PI * 0.72;
      const startAngle = -spanAngle / 2;
      const t = count === 1 ? 0.5 : i / (count - 1);
      const a = startAngle + t * spanAngle;
      const arcRadius = Math.max(1.05, params.width * 0.44);
      localX = Number((Math.sin(a) * arcRadius).toFixed(3));
      localZ = Number((-Math.cos(a) * arcRadius + arcRadius * 0.45).toFixed(3));
      localRotationRad = Math.atan2(-localX, 0.75 - localZ);
    } else if (isLShaped) {
      const half = Math.ceil(count / 2);
      if (i < half) {
        const t = half === 1 ? 0.5 : i / (half - 1);
        localX = Number((-params.width * 0.32 + t * (params.width * 0.64)).toFixed(3));
        localZ = Number((-params.depth * 0.34).toFixed(3));
        localRotationRad = 0;
      } else {
        const subIdx = i - half;
        const rem = Math.max(1, count - half);
        const t = rem === 1 ? 0.5 : subIdx / (rem - 1);
        localX = Number((-params.width * 0.38).toFixed(3));
        localZ = Number((0.05 + t * (params.depth * 0.42)).toFixed(3));
        localRotationRad = Math.PI / 2;
      }
    } else {
      // Rectangular, square, executive, wooden, private booth, terrace set
      const sideOffsetZ = params.depth * 0.5 + 0.42;
      const sideOffsetX = params.width * 0.5 + 0.42;

      if (count === 2) {
        localX = 0;
        localZ = i === 0 ? -sideOffsetZ : sideOffsetZ;
        localRotationRad = i === 0 ? 0 : Math.PI;
      } else if (count >= 6 && (i === count - 2 || i === count - 1)) {
        // Head-of-table seats for 6+ executive/rectangular tables
        const isLeftHead = i === count - 2;
        localX = isLeftHead ? -sideOffsetX : sideOffsetX;
        localZ = 0;
        localRotationRad = isLeftHead ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const longSideTotal = count >= 6 ? count - 2 : count;
        const perSide = Math.ceil(longSideTotal / 2);
        const isTopRow = i < perSide;
        const rowIndex = isTopRow ? i : i - perSide;
        const rowCount = isTopRow ? perSide : Math.max(1, longSideTotal - perSide);
        const usableW = Math.max(0.6, params.width - 0.55);
        const t = rowCount === 1 ? 0.5 : rowIndex / (rowCount - 1);
        localX = Number((-usableW / 2 + t * usableW).toFixed(3));
        localZ = Number((isTopRow ? -sideOffsetZ : sideOffsetZ).toFixed(3));
        localRotationRad = isTopRow ? 0 : Math.PI;
      }
    }

    seats.push({
      id: `${params.furnitureId}-seat-${letter.toLowerCase()}`,
      seatCode,
      furnitureId: params.furnitureId,
      arrangementCode: params.arrangementCode,
      label: `Seat ${seatCode}`,
      chairStyle: params.chairStyle,
      localX,
      localZ,
      localRotationRad,
      zoneId: params.zoneId,
      viewPreference,
      status: params.presetStatuses?.[i] ?? 'available',
      capacity: 1,
    });
  }

  return seats;
}

/**
 * Transforms a seat's local coordinates into world coordinates, seated eye position,
 * and a realistic outward look-at point for "Preview Seat View".
 */
export function computeSeatWorldTransform(
  furniture: VirtualFurnitureItem,
  seat: VirtualSeat
): SeatWorldTransform {
  const rad = (furniture.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = seat.localX * furniture.scale;
  const sz = seat.localZ * furniture.scale;

  const worldX = furniture.x + sx * cos - sz * sin;
  const worldZ = furniture.z + sx * sin + sz * cos;
  const worldRotationRad = seat.localRotationRad - rad;

  // Seated eye height ~1.18m looking forward in the seat's facing direction
  const forwardX = Math.sin(worldRotationRad);
  const forwardZ = Math.cos(worldRotationRad);

  // If in ocean_window or rooftop_terrace, gently angle gaze toward the scenic view (-Z)
  const lookDist = 3.2;
  const lookX = worldX + forwardX * lookDist;
  const lookZ =
    seat.zoneId === 'ocean_window' || seat.zoneId === 'rooftop_terrace'
      ? Math.min(worldZ + forwardZ * lookDist, -9.5)
      : worldZ + forwardZ * lookDist;

  return {
    x: Number(worldX.toFixed(3)),
    z: Number(worldZ.toFixed(3)),
    rotationRad: worldRotationRad,
    eyePosition: [Number(worldX.toFixed(3)), 1.18, Number(worldZ.toFixed(3))],
    lookAtTarget: [Number(lookX.toFixed(3)), 1.12, Number(lookZ.toFixed(3))],
  };
}

/**
 * Pure seat selection reducer enforcing availability and max group seat limit.
 */
export function toggleSeatSelection(
  currentSelectedIds: string[],
  seat: Pick<VirtualSeat, 'id' | 'status'>,
  maxSeats = 8
): { nextSelectedIds: string[]; rejectedReason?: string } {
  if (currentSelectedIds.includes(seat.id)) {
    return {
      nextSelectedIds: currentSelectedIds.filter((id) => id !== seat.id),
    };
  }

  if (seat.status !== 'available') {
    return {
      nextSelectedIds: currentSelectedIds,
      rejectedReason: `This seat is currently ${seat.status} and cannot be selected.`,
    };
  }

  if (currentSelectedIds.length >= maxSeats) {
    return {
      nextSelectedIds: currentSelectedIds,
      rejectedReason: `Maximum ${maxSeats} individual seats can be selected per booking.`,
    };
  }

  return {
    nextSelectedIds: [...currentSelectedIds, seat.id],
  };
}

/**
 * Computes live occupancy & availability counts across all individual seats in a venue layout.
 */
export function computeVenueSeatingStats(layout: VirtualVenueLayout): {
  totalFurniture: number;
  totalSeats: number;
  availableSeats: number;
  reservedSeats: number;
  occupiedSeats: number;
  unavailableSeats: number;
} {
  let totalSeats = 0;
  let availableSeats = 0;
  let reservedSeats = 0;
  let occupiedSeats = 0;
  let unavailableSeats = 0;
  const furniture = Array.isArray(layout?.furniture) ? layout.furniture : [];

  for (const item of furniture) {
    const seats = Array.isArray(item?.seats) ? item.seats : [];
    for (const seat of seats) {
      totalSeats += 1;
      if (seat.status === 'available') availableSeats += 1;
      else if (seat.status === 'reserved') reservedSeats += 1;
      else if (seat.status === 'occupied') occupiedSeats += 1;
      else unavailableSeats += 1;
    }
  }

  return {
    totalFurniture: furniture.length,
    totalSeats,
    availableSeats,
    reservedSeats,
    occupiedSeats,
    unavailableSeats,
  };
}

/**
 * Clamps first-person player position inside architectural boundaries with gentle obstacle slide.
 */
export function clampPlayerPosition(
  x: number,
  z: number,
  roomWidth: number,
  roomDepth: number,
  furniture: VirtualFurnitureItem[]
): { x: number; z: number } {
  const margin = 0.85;
  let cx = Math.max(-roomWidth / 2 + margin, Math.min(roomWidth / 2 - margin, x));
  let cz = Math.max(-roomDepth / 2 + margin, Math.min(roomDepth / 2 - margin, z));

  for (const item of furniture) {
    const minRadius = Math.max(item.width, item.depth) * 0.42 * item.scale + 0.35;
    const dx = cx - item.x;
    const dz = cz - item.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minRadius * minRadius && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const push = minRadius / dist;
      cx = item.x + dx * push;
      cz = item.z + dz * push;
    }
  }

  return {
    x: Number(cx.toFixed(3)),
    z: Number(cz.toFixed(3)),
  };
}

export function findSeatById(
  layout: VirtualVenueLayout,
  seatId: string | null
): { furniture: VirtualFurnitureItem; seat: VirtualSeat } | null {
  if (!seatId) return null;
  const furniture = Array.isArray(layout?.furniture) ? layout.furniture : [];
  for (const item of furniture) {
    const seats = Array.isArray(item?.seats) ? item.seats : [];
    const seat = seats.find((s) => s.id === seatId);
    if (seat) return { furniture: item, seat };
  }
  return null;
}

/**
 * Removes expired local demo session seat locks.
 */
export function pruneExpiredSeatLocks(
  locks: Record<string, SeatHoldLock>,
  nowMs = Date.now()
): Record<string, SeatHoldLock> {
  const next: Record<string, SeatHoldLock> = {};
  for (const [seatId, lock] of Object.entries(locks)) {
    if (lock && lock.expiresAt > nowMs) {
      next[seatId] = lock;
    }
  }
  return next;
}

/**
 * Multi-customer local demo conflict protection:
 * Prevents two customer sessions from selecting the same seat simultaneously
 * and returns an explicit conflict reason identifying the active hold.
 */
export function toggleSeatWithConflictCheck(params: {
  currentSelectedIds: string[];
  seat: Pick<VirtualSeat, 'id' | 'seatCode' | 'status'>;
  seatLocks: Record<string, SeatHoldLock>;
  currentSessionId: string;
  maxSeats?: number;
  nowMs?: number;
}): {
  nextSelectedIds: string[];
  rejectedReason?: string;
  conflictDetected?: boolean;
  conflictHolder?: string;
} {
  const {
    currentSelectedIds,
    seat,
    seatLocks,
    currentSessionId,
    maxSeats = 8,
    nowMs = Date.now(),
  } = params;

  // Always allow the holding session to deselect its own seat
  if (currentSelectedIds.includes(seat.id)) {
    return toggleSeatSelection(currentSelectedIds, seat, maxSeats);
  }

  const activeLock = seatLocks[seat.id];
  if (
    activeLock &&
    activeLock.expiresAt > nowMs &&
    activeLock.holderSessionId !== currentSessionId
  ) {
    return {
      nextSelectedIds: currentSelectedIds,
      conflictDetected: true,
      conflictHolder: activeLock.holderLabel,
      rejectedReason: `Seat ${seat.seatCode} is currently held by ${activeLock.holderLabel} in another active demo session. Please choose another available seat.`,
    };
  }

  return toggleSeatSelection(currentSelectedIds, seat, maxSeats);
}

/**
 * Builds complete structured metadata for displaying an individual seat in the inspector.
 */
export function getSeatDisplayInfo(params: {
  furniture: VirtualFurnitureItem;
  seat: VirtualSeat;
  zones: DiningZoneDefinition[];
  activeLock?: SeatHoldLock | null;
  currentSessionId?: string;
  nowMs?: number;
}): SeatDisplayInfo {
  const { furniture, seat, zones, activeLock, currentSessionId, nowMs = Date.now() } = params;
  const spec = getCatalogSpec(furniture.category);
  const zone = zones.find((z) => z.id === seat.zoneId);
  const heldByOther = Boolean(
    activeLock &&
      activeLock.expiresAt > nowMs &&
      currentSessionId &&
      activeLock.holderSessionId !== currentSessionId
  );

  return {
    seatId: seat.id,
    seatCode: seat.seatCode,
    tableCode: furniture.code,
    tableLabel: furniture.label,
    seatingType: spec.name,
    chairStyleLabel: CHAIR_STYLE_LABELS[seat.chairStyle] ?? 'Luxury Dining Chair',
    availability: heldByOther ? 'held_by_other' : seat.status,
    capacity: 1,
    zoneName: zone?.name ?? 'Main Dining Hall',
    viewLocation: seat.viewPreference,
  };
}

/**
 * Computes an unobstructed architectural camera vantage point for any dining zone.
 */
export function getZoneCameraWaypoint(
  zone: DiningZoneDefinition,
  roomWidth = 20,
  roomDepth = 18
): ZoneCameraWaypoint {
  const cx = (zone.bounds[0] + zone.bounds[1]) / 2;
  const cz = (zone.bounds[2] + zone.bounds[3]) / 2;

  const presets: Partial<Record<DiningZoneId, { pos: [number, number, number]; look: [number, number, number] }>> = {
    ocean_window: { pos: [-1.4, 1.65, -2.5], look: [-1.2, 1.25, -7.8] },
    main_dining: { pos: [0.2, 1.65, 4.4], look: [-0.8, 1.15, -0.8] },
    private_dining: { pos: [3.3, 1.65, 2.2], look: [7.1, 1.05, 0.5] },
    luxury_lounge: { pos: [-3.4, 1.65, 1.8], look: [-7.2, 1.0, 0.8] },
    rooftop_terrace: { pos: [-0.4, 1.65, 3.6], look: [-3.6, 1.05, 6.4] },
    garden_pavilion: { pos: [1.0, 1.65, 3.4], look: [3.2, 1.05, 6.5] },
    entrance: { pos: [0.0, 1.65, 6.8], look: [0.0, 1.35, -3.5] },
  };

  const chosen = presets[zone.id] ?? {
    pos: [
      Math.max(-roomWidth / 2 + 1.2, Math.min(roomWidth / 2 - 1.2, cx)),
      1.65,
      Math.max(-roomDepth / 2 + 1.4, Math.min(roomDepth / 2 - 1.2, cz + 2.8)),
    ] as [number, number, number],
    look: [cx, 1.1, cz] as [number, number, number],
  };

  const dx = chosen.look[0] - chosen.pos[0];
  const dy = chosen.look[1] - chosen.pos[1];
  const dz = chosen.look[2] - chosen.pos[2];
  const horiz = Math.hypot(dx, dz) || 1;
  // First-person camera forward vector is (-sin(yaw), 0, -cos(yaw))
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.max(-0.5, Math.min(0.4, Math.atan2(dy, horiz)));

  return {
    zoneId: zone.id,
    position: chosen.pos,
    lookAt: chosen.look,
    yaw,
    pitch,
  };
}

const VALID_ZONES = new Set<DiningZoneId>([
  'entrance',
  'main_dining',
  'ocean_window',
  'private_dining',
  'luxury_lounge',
  'rooftop_terrace',
  'garden_pavilion',
]);

function resolveZoneFromRaw(raw: Record<string, unknown>): DiningZoneId {
  if (typeof raw.zoneId === 'string' && VALID_ZONES.has(raw.zoneId as DiningZoneId)) {
    return raw.zoneId as DiningZoneId;
  }
  const section = String(raw.section ?? '').toLowerCase();
  if (section.includes('courtyard') || section.includes('garden')) return 'garden_pavilion';
  if (section.includes('rooftop') || section.includes('terrace')) return 'rooftop_terrace';
  if (section.includes('private') || section.includes('salon')) return 'private_dining';
  if (section.includes('lounge') || section.includes('bar')) return 'luxury_lounge';
  if (section.includes('window') || section.includes('ocean')) return 'ocean_window';
  return 'main_dining';
}

function resolveCategoryFromRaw(raw: Record<string, unknown>): FurnitureCategory {
  if (
    typeof raw.category === 'string' &&
    FURNITURE_CATALOG.some((c) => c.category === raw.category)
  ) {
    return raw.category as FurnitureCategory;
  }
  const shape = String(raw.shape ?? '').toLowerCase();
  if (shape === 'round' || shape === 'circle') return 'circular_marble_table';
  if (shape === 'square') return 'square_table';
  if (shape === 'rectangular' || shape === 'rectangle') return 'rectangular_dining_table';
  if (shape === 'booth') return 'private_booth';
  return 'wooden_dining_table';
}

function mapRawCoordToMeters(val: unknown, fallback: number, halfSpan: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  if (Math.abs(num) <= halfSpan) return Number(num.toFixed(2));
  const scaled = ((num - 240) / 240) * (halfSpan - 2.2);
  return Number(Math.max(-halfSpan + 1.5, Math.min(halfSpan - 1.5, scaled)).toFixed(2));
}

/**
 * Normalizes any persisted Supabase virtual_dining_layouts.furniture item
 * (whether full VirtualDining schema or compact seeded summary) into a complete
 * VirtualFurnitureItem with selectable VirtualSeat entries.
 */
export function normalizeVirtualFurnitureItem(
  rawInput: unknown,
  index: number,
  restaurantId: string
): VirtualFurnitureItem {
  const raw = (rawInput && typeof rawInput === 'object' ? rawInput : {}) as Record<
    string,
    unknown
  >;
  const category = resolveCategoryFromRaw(raw);
  const spec = getCatalogSpec(category);
  const zoneId = resolveZoneFromRaw(raw);
  const code = String(raw.code ?? raw.tableNumber ?? `T${String(index + 1).padStart(2, '0')}`);
  const id = String(
    raw.id ?? `${restaurantId}-furn-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index}`
  );
  const label = String(raw.label ?? `${spec.name} · ${code}`);
  const width = Number(raw.width) > 0 ? Number(raw.width) : spec.width;
  const depth = Number(raw.depth) > 0 ? Number(raw.depth) : spec.depth;
  const materialFinish =
    typeof raw.materialFinish === 'string'
      ? (raw.materialFinish as FurnitureMaterialFinish)
      : spec.defaultFinish;
  const chairStyle =
    typeof raw.chairStyle === 'string' ? (raw.chairStyle as ChairStyle) : spec.defaultChairStyle;
  const seatCount = Math.max(1, Math.min(10, Number(raw.capacity) || spec.defaultSeats));
  const x = mapRawCoordToMeters(raw.x, ((index % 3) - 1) * 3.2, 10);
  const z = mapRawCoordToMeters(raw.z ?? raw.y, Math.floor(index / 3) * 3.2 - 1.6, 9);

  const validSeatStatuses = new Set<SeatStatus>(['available', 'reserved', 'occupied', 'unavailable']);
  const seats: VirtualSeat[] =
    Array.isArray(raw.seats) && raw.seats.length > 0
      ? raw.seats.map((sRaw, sIdx) => {
          const s = (sRaw && typeof sRaw === 'object' ? sRaw : {}) as Record<string, unknown>;
          const letter = SEAT_LETTERS[sIdx] ?? String(sIdx + 1);
          const rawStatus = String(s.status ?? 'available') as SeatStatus;
          return {
            id: String(s.id ?? `${id}-seat-${letter.toLowerCase()}`),
            seatCode: String(s.seatCode ?? `${code}-${letter}`),
            furnitureId: String(s.furnitureId ?? id),
            arrangementCode: String(s.arrangementCode ?? code),
            label: String(s.label ?? `Seat ${code}-${letter}`),
            chairStyle:
              typeof s.chairStyle === 'string' ? (s.chairStyle as ChairStyle) : chairStyle,
            localX: Number.isFinite(Number(s.localX)) ? Number(s.localX) : 0,
            localZ: Number.isFinite(Number(s.localZ)) ? Number(s.localZ) : 0,
            localRotationRad: Number.isFinite(Number(s.localRotationRad))
              ? Number(s.localRotationRad)
              : 0,
            zoneId:
              typeof s.zoneId === 'string' && VALID_ZONES.has(s.zoneId as DiningZoneId)
                ? (s.zoneId as DiningZoneId)
                : zoneId,
            viewPreference: String(
              s.viewPreference ?? ZONE_VIEW_PREFERENCES[zoneId] ?? 'Dining Hall View'
            ),
            status: validSeatStatuses.has(rawStatus) ? rawStatus : 'available',
            capacity: 1,
            reservationCode:
              typeof s.reservationCode === 'string' ? s.reservationCode : undefined,
            guestName: typeof s.guestName === 'string' ? s.guestName : undefined,
          };
        })
      : generateSeatsForFurniture({
          furnitureId: id,
          arrangementCode: code,
          category,
          chairStyle,
          zoneId,
          width,
          depth,
          seatCount,
        });

  return {
    id,
    code,
    label,
    category,
    materialFinish,
    chairStyle,
    zoneId,
    x,
    z,
    rotationDeg: Number.isFinite(Number(raw.rotationDeg)) ? Number(raw.rotationDeg) : 0,
    scale: Number(raw.scale) > 0 ? Number(raw.scale) : 1,
    width,
    depth,
    seats,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
  };
}

export function normalizeVirtualFurnitureList(
  rawList: unknown,
  restaurantId: string
): VirtualFurnitureItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item, idx) => normalizeVirtualFurnitureItem(item, idx, restaurantId));
}

export function normalizeLightingPreset(raw: unknown): LightingPreset {
  const s = String(raw ?? '').toLowerCase();
  if (s === 'champagne_evening' || s.includes('sunset') || s.includes('amber')) {
    return 'champagne_evening';
  }
  if (s === 'crystal_daylight' || s.includes('daylight') || s.includes('morning')) {
    return 'crystal_daylight';
  }
  if (s === 'candlelit_royal' || s.includes('candle') || s.includes('royal')) {
    return 'candlelit_royal';
  }
  return 'golden_twilight';
}

export function normalizeEnvironmentImages(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  }
  if (raw && typeof raw === 'object') {
    return Object.values(raw).filter(
      (v): v is string => typeof v === 'string' && v.trim().length > 0
    );
  }
  return [];
}

