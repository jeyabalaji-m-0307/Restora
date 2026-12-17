import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
import { DEMO_INDIAN_RESTAURANTS } from '../data/indianDemoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { dynamicBackendSync, isUuid } from '../services/dynamicBackendSync';
import { useAuth } from './useAuth';
import {
  generateSeatsForFurniture,
  getCatalogSpec,
  normalizeEnvironmentImages,
  normalizeLightingPreset,
  normalizeVirtualFurnitureList,
  pruneExpiredSeatLocks,
  toggleSeatWithConflictCheck,
} from '../services/virtualDining/virtualDiningRules';
import type {
  ChairStyle,
  DiningZoneDefinition,
  DiningZoneId,
  FurnitureCategory,
  FurnitureMaterialFinish,
  LightingPreset,
  SeatHoldLock,
  SeatStatus,
  VirtualFurnitureItem,
  VirtualVenueLayout,
} from '../services/virtualDining/virtualDiningTypes';

const STORAGE_KEY = 'restora_4_virtual_dining_v1';
const SEAT_LOCKS_STORAGE_KEY = 'restora_5_virtual_seat_locks_v1';
const SESSION_ID_STORAGE_KEY = 'restora_5_guest_session_id';
const SEAT_HOLD_TTL_MS = 10 * 60 * 1000; // 10-minute local demo hold

function getOrCreateTabSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated = `guest-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
    sessionStorage.setItem(SESSION_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `guest-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function readStoredSeatLocks(): Record<string, Record<string, SeatHoldLock>> {
  try {
    const raw = localStorage.getItem(SEAT_LOCKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Record<string, SeatHoldLock>>;
    const now = Date.now();
    const cleaned: Record<string, Record<string, SeatHoldLock>> = {};
    for (const [venueId, locks] of Object.entries(parsed)) {
      cleaned[venueId] = pruneExpiredSeatLocks(locks ?? {}, now);
    }
    return cleaned;
  } catch {
    return {};
  }
}

const DEFAULT_ZONES: DiningZoneDefinition[] = [
  {
    id: 'ocean_window',
    name: 'Panoramic Ocean Window',
    shortLabel: 'Ocean Glass',
    description: 'Floor-to-ceiling twilight glass overlooking the infinity horizon.',
    bounds: [-9.5, 9.5, -8.5, -3.5],
    accentHex: '#6F4E37',
  },
  {
    id: 'main_dining',
    name: 'Grand Chandelier Dining Hall',
    shortLabel: 'Main Hall',
    description: 'Polished marble centerpiece beneath cascading champagne crystal.',
    bounds: [-5.5, 4.5, -3.2, 3.8],
    accentHex: '#8C6244',
  },
  {
    id: 'private_dining',
    name: 'Alabaster Private Suite',
    shortLabel: 'Private Suite',
    description: 'Bronze-screened executive suite for intimate celebrations.',
    bounds: [4.8, 9.5, -2.5, 4.5],
    accentHex: '#5A3E2B',
  },
  {
    id: 'luxury_lounge',
    name: 'Velvet Conservatory Lounge',
    shortLabel: 'Velvet Lounge',
    description: 'Curved mocha & pale lavender sofas for aperitifs and relaxed dining.',
    bounds: [-9.5, -5.2, -2.5, 5.2],
    accentHex: '#9C89B8',
  },
  {
    id: 'rooftop_terrace',
    name: 'Open-Air Sky Terrace',
    shortLabel: 'Rooftop Terrace',
    description: 'Sculpted stone planters, warm brass lanterns, and open twilight sky.',
    bounds: [-9.5, -0.8, 4.5, 8.2],
    accentHex: '#7A6351',
  },
  {
    id: 'garden_pavilion',
    name: 'Botanical Garden Courtyard',
    shortLabel: 'Garden Seating',
    description: 'Al fresco travertine garden tables framed by olive trees and warm lanterns.',
    bounds: [-0.4, 4.4, 4.5, 8.2],
    accentHex: '#4E6B4F',
  },
  {
    id: 'entrance',
    name: 'Grand Reception & Atrium',
    shortLabel: 'Reception',
    description: 'Marble arrival desk and concierge welcome walkway.',
    bounds: [4.8, 9.5, 4.8, 8.2],
    accentHex: '#6F4E37',
  },
];

function createFurniture(params: {
  id: string;
  code: string;
  label: string;
  category: FurnitureCategory;
  zoneId: DiningZoneId;
  x: number;
  z: number;
  rotationDeg?: number;
  scale?: number;
  materialFinish?: FurnitureMaterialFinish;
  chairStyle?: ChairStyle;
  seatCount?: number;
  presetStatuses?: Partial<Record<number, SeatStatus>>;
}): VirtualFurnitureItem {
  const spec = getCatalogSpec(params.category);
  const materialFinish = params.materialFinish ?? spec.defaultFinish;
  const chairStyle = params.chairStyle ?? spec.defaultChairStyle;
  const seats = generateSeatsForFurniture({
    furnitureId: params.id,
    arrangementCode: params.code,
    category: params.category,
    chairStyle,
    zoneId: params.zoneId,
    width: spec.width,
    depth: spec.depth,
    seatCount: params.seatCount ?? spec.defaultSeats,
    presetStatuses: params.presetStatuses,
  });

  return {
    id: params.id,
    code: params.code,
    label: params.label,
    category: params.category,
    materialFinish,
    chairStyle,
    zoneId: params.zoneId,
    x: params.x,
    z: params.z,
    rotationDeg: params.rotationDeg ?? 0,
    scale: params.scale ?? 1,
    width: spec.width,
    depth: spec.depth,
    seats,
  };
}

function buildDefaultLayout(
  restaurantId: string,
  restaurantName: string,
  hotelName: string,
  city: string,
  lightingPreset: LightingPreset
): VirtualVenueLayout {
  const furniture: VirtualFurnitureItem[] = [
    // Ocean-view window dining row (North wall, Z ≈ -6.0)
    createFurniture({
      id: `${restaurantId}-t01`,
      code: 'T01',
      label: 'Oceanfront Marble Table 01',
      category: 'circular_marble_table',
      zoneId: 'ocean_window',
      x: -5.8,
      z: -6.0,
      presetStatuses: { 2: 'reserved' },
    }),
    createFurniture({
      id: `${restaurantId}-t02`,
      code: 'T02',
      label: 'Oceanfront Marble Table 02',
      category: 'circular_marble_table',
      zoneId: 'ocean_window',
      x: -0.6,
      z: -6.0,
      presetStatuses: { 0: 'occupied', 1: 'occupied' },
    }),
    createFurniture({
      id: `${restaurantId}-t03`,
      code: 'T03',
      label: 'Horizon Couple Table 03',
      category: 'square_table',
      zoneId: 'ocean_window',
      x: 4.4,
      z: -6.1,
    }),

    // Grand Main Dining Hall (Center)
    createFurniture({
      id: `${restaurantId}-t04`,
      code: 'T04',
      label: 'Chandelier Signature Table 04',
      category: 'rectangular_dining_table',
      zoneId: 'main_dining',
      x: -1.2,
      z: -0.6,
      presetStatuses: { 3: 'reserved' },
    }),
    createFurniture({
      id: `${restaurantId}-t05`,
      code: 'T05',
      label: 'Grand Hall Marble Table 05',
      category: 'circular_marble_table',
      zoneId: 'main_dining',
      x: 2.2,
      z: 2.3,
    }),
    createFurniture({
      id: `${restaurantId}-t06`,
      code: 'T06',
      label: 'Artisan Teak Dining Table 06',
      category: 'wooden_dining_table',
      zoneId: 'main_dining',
      x: -2.4,
      z: 2.5,
      presetStatuses: { 1: 'reserved' },
    }),

    // Private Dining Suite (East Wing)
    createFurniture({
      id: `${restaurantId}-p01`,
      code: 'P01',
      label: 'Alabaster Executive Private Table',
      category: 'executive_table',
      zoneId: 'private_dining',
      x: 7.1,
      z: 0.6,
      rotationDeg: 90,
      presetStatuses: { 6: 'unavailable' },
    }),

    // Luxury Velvet Lounge (West Wing)
    createFurniture({
      id: `${restaurantId}-s01`,
      code: 'S01',
      label: 'Curved Grand Velvet Sofa',
      category: 'curved_lounge_sofa',
      zoneId: 'luxury_lounge',
      x: -7.2,
      z: -0.4,
      rotationDeg: 90,
    }),
    createFurniture({
      id: `${restaurantId}-s02`,
      code: 'S02',
      label: 'Champagne Three-Seater Sofa',
      category: 'three_seater_sofa',
      zoneId: 'luxury_lounge',
      x: -7.3,
      z: 3.1,
      rotationDeg: 90,
      presetStatuses: { 1: 'reserved' },
    }),

    // Open-Air Sky Terrace (South-West Promenade)
    createFurniture({
      id: `${restaurantId}-tr01`,
      code: 'TR01',
      label: 'Twilight Terrace Lounge Set',
      category: 'terrace_lounge_set',
      zoneId: 'rooftop_terrace',
      x: -5.8,
      z: 6.4,
    }),
    createFurniture({
      id: `${restaurantId}-b01`,
      code: 'B01',
      label: 'Private Velvet Acoustic Booth',
      category: 'private_booth',
      zoneId: 'rooftop_terrace',
      x: -2.2,
      z: 6.4,
    }),

    // Botanical Garden Courtyard (South-Center Garden Deck)
    createFurniture({
      id: `${restaurantId}-g01`,
      code: 'G01',
      label: 'Botanical Courtyard Garden Table',
      category: 'garden_dining_set',
      zoneId: 'garden_pavilion',
      x: 2.1,
      z: 6.4,
    }),
  ];

  return {
    restaurantId,
    restaurantName,
    hotelName,
    city,
    digitalTwinStatus: 'representative_demo',
    digitalTwinNote:
      'Representative architectural demonstration environment. Custom venue floor plans and photography can be synced by restaurant owners in the Owner Virtual Studio.',
    lightingPreset,
    roomWidth: 20,
    roomDepth: 18,
    customEnvironmentImages: [],
    zones: DEFAULT_ZONES,
    furniture,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

function buildInitialLayouts(): Record<string, VirtualVenueLayout> {
  const hotelMap: Record<string, { hotel: string; lighting: LightingPreset }> = {
    'demo-rest-surya-mahal': {
      hotel: 'Surya Grand Heritage Palace',
      lighting: 'candlelit_royal',
    },
    'demo-rest-vagator-palms': {
      hotel: 'The Aurelia Oceanfront Palace',
      lighting: 'golden_twilight',
    },
    'demo-rest-marine-grand': {
      hotel: 'The Imperial Colaba Spire',
      lighting: 'champagne_evening',
    },
    'demo-rest-amber-terrace': {
      hotel: 'Amber Crown Pavilion & Terraces',
      lighting: 'golden_twilight',
    },
  };

  const result: Record<string, VirtualVenueLayout> = {};
  for (const r of DEMO_INDIAN_RESTAURANTS) {
    const meta = hotelMap[r.id] ?? {
      hotel: `${r.city} Luxury Collection`,
      lighting: 'champagne_evening' as LightingPreset,
    };
    result[r.id] = buildDefaultLayout(r.id, r.name, meta.hotel, r.city, meta.lighting);
  }
  return result;
}

interface VirtualDiningContextValue {
  layouts: Record<string, VirtualVenueLayout>;
  getLayout: (restaurantId?: string) => VirtualVenueLayout;
  sessionId: string;
  seatLocksByVenue: Record<string, Record<string, SeatHoldLock>>;
  getSeatLocks: (restaurantId: string) => Record<string, SeatHoldLock>;
  simulateOtherGuestHold: (
    restaurantId: string,
    seatId: string,
    holderLabel?: string
  ) => { ok: boolean; seatCode?: string; reason?: string };
  releaseSimulatedHold: (restaurantId: string, seatId: string) => void;
  selectedSeatIdsByVenue: Record<string, string[]>;
  getSelectedSeatIds: (restaurantId: string) => string[];
  hoveredSeatId: string | null;
  setHoveredSeatId: (seatId: string | null) => void;
  toggleSeatForVenue: (
    restaurantId: string,
    seatId: string
  ) => {
    ok: boolean;
    reason?: string;
    selectedNow?: boolean;
    conflictDetected?: boolean;
    conflictHolder?: string;
  };
  clearSelectedSeats: (restaurantId: string) => void;
  reserveSelectedSeats: (
    restaurantId: string,
    reservationCode: string,
    guestName: string
  ) => string[];
  // Owner Virtual Environment Studio controls + Undo / Redo
  canUndo: (restaurantId: string) => boolean;
  canRedo: (restaurantId: string) => boolean;
  undoLayout: (restaurantId: string) => void;
  redoLayout: (restaurantId: string) => void;
  addFurnitureItem: (
    restaurantId: string,
    category: FurnitureCategory,
    zoneId: DiningZoneId,
    x?: number,
    z?: number
  ) => VirtualFurnitureItem;
  updateFurnitureItem: (
    restaurantId: string,
    furnitureId: string,
    patch: Partial<
      Pick<
        VirtualFurnitureItem,
        'label' | 'x' | 'z' | 'rotationDeg' | 'scale' | 'materialFinish' | 'chairStyle' | 'zoneId'
      >
    > & { seatCount?: number }
  ) => void;
  removeFurnitureItem: (restaurantId: string, furnitureId: string) => void;
  setSeatStatus: (
    restaurantId: string,
    furnitureId: string,
    seatId: string,
    status: SeatStatus
  ) => void;
  setLightingPreset: (restaurantId: string, preset: LightingPreset) => void;
  addEnvironmentImage: (restaurantId: string, imageUrl: string) => void;
  setFloorPlanReference: (restaurantId: string, fileName: string) => void;
  resetVenueLayout: (restaurantId: string) => void;
}

const VirtualDiningContext = createContext<VirtualDiningContextValue | null>(null);

export const VirtualDiningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const demoAllowed = isDemoModeEnabled();
  const { user } = useAuth();
  const vdChannelSuffix = useId().replace(/:/g, '');
  const [sessionId] = useState<string>(() => getOrCreateTabSessionId());
  const [layouts, setLayouts] = useState<Record<string, VirtualVenueLayout>>(() => {
    if (!demoAllowed) return {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, VirtualVenueLayout>;
        const seeded = buildInitialLayouts();
        const merged: Record<string, VirtualVenueLayout> = { ...seeded };
        for (const [key, saved] of Object.entries(parsed)) {
          const base = seeded[key];
          if (saved && base && !saved.zones?.some((z) => z.id === 'garden_pavilion')) {
            const hasGardenFurn = saved.furniture?.some((f) => f.zoneId === 'garden_pavilion');
            const defaultGarden = base.furniture.find((f) => f.zoneId === 'garden_pavilion');
            merged[key] = {
              ...saved,
              zones: DEFAULT_ZONES,
              furniture:
                !hasGardenFurn && defaultGarden
                  ? [...saved.furniture, defaultGarden]
                  : saved.furniture,
            };
          } else if (saved) {
            merged[key] = saved;
          }
        }
        return merged;
      }
    } catch {
      // ignore storage errors
    }
    return buildInitialLayouts();
  });

  const [seatLocksByVenue, setSeatLocksByVenue] = useState<
    Record<string, Record<string, SeatHoldLock>>
  >(() => (demoAllowed ? readStoredSeatLocks() : {}));
  const [selectedSeatIdsByVenue, setSelectedSeatIdsByVenue] = useState<Record<string, string[]>>({});
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);
  const [historyPast, setHistoryPast] = useState<Record<string, VirtualVenueLayout[]>>({});
  const [historyFuture, setHistoryFuture] = useState<Record<string, VirtualVenueLayout[]>>({});

  const syncVirtualFromSupabase = useCallback(async () => {
    if (demoAllowed || !isSupabaseConfigured || !supabase) return;
    const [layoutRows, lockRows] = await Promise.all([
      dynamicBackendSync.fetchVirtualLayouts(),
      dynamicBackendSync.fetchVirtualSeatLocks(),
    ]);

    if (layoutRows.length > 0) {
      setLayouts((prev) => {
        const next = { ...prev };
        for (const row of layoutRows) {
          const rid = String(row.restaurant_id);
          next[rid] = {
            restaurantId: rid,
            restaurantName: 'RESTORA Partner Venue',
            hotelName: 'RESTORA Hospitality',
            city: 'India',
            digitalTwinNote: 'Synced live with Owner Virtual Environment Studio',
            lightingPreset: normalizeLightingPreset(row.lighting_preset),
            roomWidth: 20,
            roomDepth: 18,
            zones: DEFAULT_ZONES,
            furniture: normalizeVirtualFurnitureList(row.furniture, rid),
            customEnvironmentImages: normalizeEnvironmentImages(row.environment_images),
            floorPlanReferenceName:
              row.floor_plan_reference && typeof row.floor_plan_reference === 'object'
                ? String((row.floor_plan_reference as { fileName?: string }).fileName ?? '')
                : undefined,
            digitalTwinStatus:
              String(row.digital_twin_status ?? 'owner_customized') as VirtualVenueLayout['digitalTwinStatus'],
            updatedAt: String(row.updated_at ?? new Date().toISOString()).slice(0, 10),
          };
        }
        return next;
      });
    }

    const mappedLocks: Record<string, Record<string, SeatHoldLock>> = {};
    for (const row of lockRows) {
      const rid = String(row.restaurant_id);
      const sid = String(row.seat_id);
      if (!mappedLocks[rid]) mappedLocks[rid] = {};
      mappedLocks[rid][sid] = {
        seatId: sid,
        seatCode: sid,
        holderSessionId: String(row.holder_session_id),
        holderLabel: 'Active Guest Session',
        lockedAt: new Date(String(row.created_at ?? Date.now())).getTime(),
        expiresAt: new Date(String(row.expires_at ?? Date.now())).getTime(),
      };
    }
    setSeatLocksByVenue(mappedLocks);
  }, [demoAllowed]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layouts));
    } catch {
      // ignore quota errors
    }
  }, [demoAllowed, layouts]);

  // Persist and synchronize cross-tab seat locks so two tabs cannot pick the same seat
  const persistSeatLocks = useCallback(
    (next: Record<string, Record<string, SeatHoldLock>>) => {
      if (!demoAllowed) return;
      try {
        localStorage.setItem(SEAT_LOCKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [demoAllowed]
  );

  useEffect(() => {
    if (demoAllowed) {
      const onStorage = (e: StorageEvent) => {
        if (e.key === SEAT_LOCKS_STORAGE_KEY) {
          setSeatLocksByVenue(readStoredSeatLocks());
        } else if (e.key === STORAGE_KEY && e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue) as Record<string, VirtualVenueLayout>;
            setLayouts((prev) => ({ ...prev, ...parsed }));
          } catch {
            // ignore malformed sync
          }
        }
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }

    if (!isSupabaseConfigured || !supabase) return undefined;
    void syncVirtualFromSupabase();

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-virtual-${vdChannelSuffix}`,
      tables: [
        { table: 'virtual_dining_layouts' },
        { table: 'virtual_seat_locks' },
      ],
      onSync: () => {
        void syncVirtualFromSupabase();
      },
    });
  }, [demoAllowed, syncVirtualFromSupabase, vdChannelSuffix]);

  const getLayout = useCallback(
    (restaurantId?: string): VirtualVenueLayout => {
      if (restaurantId && layouts[restaurantId]) return layouts[restaurantId];
      if (!demoAllowed && restaurantId) {
        return {
          restaurantId,
          restaurantName: 'RESTORA Partner Venue',
          hotelName: 'RESTORA Hospitality',
          city: 'India',
          digitalTwinNote: 'Ready for architectural furniture & seat configuration',
          lightingPreset: 'golden_twilight',
          roomWidth: 20,
          roomDepth: 18,
          zones: DEFAULT_ZONES,
          furniture: [],
          customEnvironmentImages: [],
          digitalTwinStatus: 'owner_customized',
          updatedAt: new Date().toISOString().slice(0, 10),
        };
      }
      return (
        layouts['demo-rest-surya-mahal'] ??
        Object.values(layouts)[0] ??
        buildInitialLayouts()['demo-rest-surya-mahal']
      );
    },
    [demoAllowed, layouts]
  );

  const commitLayoutMutation = useCallback(
    (restaurantId: string, mutator: (prev: VirtualVenueLayout) => VirtualVenueLayout) => {
      setLayouts((prevMap) => {
        const current = prevMap[restaurantId] ?? getLayout(restaurantId);
        const next = {
          ...mutator(current),
          digitalTwinStatus: 'owner_customized' as const,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        if (!demoAllowed && isUuid(restaurantId)) {
          void dynamicBackendSync.upsertVirtualLayout({
            restaurant_id: restaurantId,
            lighting_preset: next.lightingPreset,
            furniture: next.furniture,
            environment_images: next.customEnvironmentImages,
            floor_plan_reference: next.floorPlanReferenceName
              ? { fileName: next.floorPlanReferenceName }
              : null,
            digital_twin_status: next.digitalTwinStatus,
          });
        }
        setHistoryPast((hp) => ({
          ...hp,
          [restaurantId]: [...(hp[restaurantId] ?? []).slice(-19), current],
        }));
        setHistoryFuture((hf) => ({ ...hf, [restaurantId]: [] }));
        return { ...prevMap, [restaurantId]: next };
      });
    },
    [demoAllowed, getLayout]
  );

  const getSeatLocks = useCallback(
    (restaurantId: string) => pruneExpiredSeatLocks(seatLocksByVenue[restaurantId] ?? {}),
    [seatLocksByVenue]
  );

  const getSelectedSeatIds = useCallback(
    (restaurantId: string) => selectedSeatIdsByVenue[restaurantId] ?? [],
    [selectedSeatIdsByVenue]
  );

  const simulateOtherGuestHold = useCallback(
    (restaurantId: string, seatId: string, holderLabel = 'Another Guest (Demo Session)') => {
      const layout = getLayout(restaurantId);
      let foundSeat: { id: string; seatCode: string; status: SeatStatus } | null = null;
      for (const f of Array.isArray(layout?.furniture) ? layout.furniture : []) {
        const match = (Array.isArray(f?.seats) ? f.seats : []).find((s) => s.id === seatId);
        if (match) {
          foundSeat = match;
          break;
        }
      }
      if (!foundSeat) return { ok: false, reason: 'Seat not found.' };
      if (foundSeat.status !== 'available') {
        return { ok: false, reason: `Seat ${foundSeat.seatCode} is already ${foundSeat.status}.` };
      }

      // If current user had selected it, remove from current selection to simulate race/hold takeover
      setSelectedSeatIdsByVenue((prev) => ({
        ...prev,
        [restaurantId]: (prev[restaurantId] ?? []).filter((id) => id !== seatId),
      }));

      const now = Date.now();
      setSeatLocksByVenue((prev) => {
        const venueLocks = pruneExpiredSeatLocks(prev[restaurantId] ?? {}, now);
        const next = {
          ...prev,
          [restaurantId]: {
            ...venueLocks,
            [seatId]: {
              seatId,
              seatCode: foundSeat!.seatCode,
              holderSessionId: 'simulated-other-guest-session',
              holderLabel,
              lockedAt: now,
              expiresAt: now + SEAT_HOLD_TTL_MS,
            },
          },
        };
        persistSeatLocks(next);
        return next;
      });
      return { ok: true, seatCode: foundSeat.seatCode };
    },
    [getLayout, persistSeatLocks]
  );

  const releaseSimulatedHold = useCallback(
    (restaurantId: string, seatId: string) => {
      setSeatLocksByVenue((prev) => {
        const venueLocks = { ...(prev[restaurantId] ?? {}) };
        delete venueLocks[seatId];
        const next = { ...prev, [restaurantId]: venueLocks };
        persistSeatLocks(next);
        return next;
      });
    },
    [persistSeatLocks]
  );

  const toggleSeatForVenue = useCallback(
    (restaurantId: string, seatId: string) => {
      const layout = getLayout(restaurantId);
      let targetSeat: { id: string; seatCode: string; status: SeatStatus } | null = null;
      for (const f of Array.isArray(layout?.furniture) ? layout.furniture : []) {
        const found = (Array.isArray(f?.seats) ? f.seats : []).find((s) => s.id === seatId);
        if (found) {
          targetSeat = found;
          break;
        }
      }
      if (!targetSeat) return { ok: false, reason: 'Seat not found in venue layout.' };

      // Re-read freshest locks from localStorage to catch simultaneous cross-tab clicks
      const latestLocksMap = readStoredSeatLocks();
      const venueLocks = pruneExpiredSeatLocks({
        ...(seatLocksByVenue[restaurantId] ?? {}),
        ...(latestLocksMap[restaurantId] ?? {}),
      });

      const current = selectedSeatIdsByVenue[restaurantId] ?? [];
      const res = toggleSeatWithConflictCheck({
        currentSelectedIds: current,
        seat: targetSeat,
        seatLocks: venueLocks,
        currentSessionId: sessionId,
        maxSeats: 8,
      });

      if (res.rejectedReason) {
        if (res.conflictDetected) {
          setSeatLocksByVenue((prev) => ({ ...prev, [restaurantId]: venueLocks }));
        }
        return {
          ok: false,
          reason: res.rejectedReason,
          conflictDetected: res.conflictDetected,
          conflictHolder: res.conflictHolder,
        };
      }

      const selectedNow = res.nextSelectedIds.includes(seatId);
      setSelectedSeatIdsByVenue((prev) => ({
        ...prev,
        [restaurantId]: res.nextSelectedIds,
      }));

      // Acquire or release session lock for this seat (persisted in Supabase in production)
      if (!demoAllowed && isUuid(restaurantId)) {
        if (selectedNow) {
          void dynamicBackendSync.upsertSeatLock({
            restaurant_id: restaurantId,
            seat_id: seatId,
            held_by: user?.id ?? null,
            holder_session_id: sessionId,
            expires_at: new Date(Date.now() + SEAT_HOLD_TTL_MS).toISOString(),
          });
        } else {
          void dynamicBackendSync.deleteSeatLock(restaurantId, seatId);
        }
      }
      const now = Date.now();
      setSeatLocksByVenue((prev) => {
        const nextVenueLocks = pruneExpiredSeatLocks(
          { ...(prev[restaurantId] ?? {}), ...venueLocks },
          now
        );
        if (selectedNow) {
          nextVenueLocks[seatId] = {
            seatId,
            seatCode: targetSeat!.seatCode,
            holderSessionId: sessionId,
            holderLabel: 'Another Active Guest Tab',
            lockedAt: now,
            expiresAt: now + SEAT_HOLD_TTL_MS,
          };
        } else if (nextVenueLocks[seatId]?.holderSessionId === sessionId) {
          delete nextVenueLocks[seatId];
        }
        const nextAll = { ...prev, [restaurantId]: nextVenueLocks };
        persistSeatLocks(nextAll);
        return nextAll;
      });

      return {
        ok: true,
        selectedNow,
      };
    },
    [demoAllowed, getLayout, persistSeatLocks, seatLocksByVenue, selectedSeatIdsByVenue, sessionId, user?.id]
  );

  const clearSelectedSeats = useCallback(
    (restaurantId: string) => {
      setSelectedSeatIdsByVenue((prev) => ({ ...prev, [restaurantId]: [] }));
      setSeatLocksByVenue((prev) => {
        const venueLocks = { ...(prev[restaurantId] ?? {}) };
        for (const [sid, lock] of Object.entries(venueLocks)) {
          if (lock.holderSessionId === sessionId) {
            delete venueLocks[sid];
          }
        }
        const next = { ...prev, [restaurantId]: venueLocks };
        persistSeatLocks(next);
        return next;
      });
    },
    [persistSeatLocks, sessionId]
  );

  const reserveSelectedSeats = useCallback(
    (restaurantId: string, reservationCode: string, guestName: string): string[] => {
      const selected = selectedSeatIdsByVenue[restaurantId] ?? [];
      if (selected.length === 0) return [];
      const reservedCodes: string[] = [];

      setLayouts((prevMap) => {
        const current = prevMap[restaurantId] ?? getLayout(restaurantId);
        const updatedFurniture = current.furniture.map((item) => ({
          ...item,
          seats: (Array.isArray(item.seats) ? item.seats : []).map((seat) => {
            if (!selected.includes(seat.id)) return seat;
            reservedCodes.push(seat.seatCode);
            return {
              ...seat,
              status: 'reserved' as SeatStatus,
              reservationCode,
              guestName,
            };
          }),
        }));
        const nextLayout = {
          ...current,
          furniture: updatedFurniture,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        if (!demoAllowed && isUuid(restaurantId)) {
          void dynamicBackendSync.upsertVirtualLayout({
            restaurant_id: restaurantId,
            lighting_preset: nextLayout.lightingPreset,
            furniture: nextLayout.furniture,
            environment_images: nextLayout.customEnvironmentImages,
            floor_plan_reference: nextLayout.floorPlanReferenceName
              ? { fileName: nextLayout.floorPlanReferenceName }
              : null,
            digital_twin_status: nextLayout.digitalTwinStatus,
          });
          for (const sid of selected) {
            void dynamicBackendSync.deleteSeatLock(restaurantId, sid);
          }
        }
        return {
          ...prevMap,
          [restaurantId]: nextLayout,
        };
      });

      setSelectedSeatIdsByVenue((prev) => ({ ...prev, [restaurantId]: [] }));
      setSeatLocksByVenue((prev) => {
        const venueLocks = { ...(prev[restaurantId] ?? {}) };
        for (const sid of selected) {
          delete venueLocks[sid];
        }
        const next = { ...prev, [restaurantId]: venueLocks };
        persistSeatLocks(next);
        return next;
      });
      return reservedCodes;
    },
    [getLayout, persistSeatLocks, selectedSeatIdsByVenue]
  );

  const canUndo = useCallback(
    (restaurantId: string) => (historyPast[restaurantId]?.length ?? 0) > 0,
    [historyPast]
  );

  const canRedo = useCallback(
    (restaurantId: string) => (historyFuture[restaurantId]?.length ?? 0) > 0,
    [historyFuture]
  );

  const undoLayout = useCallback(
    (restaurantId: string) => {
      const past = historyPast[restaurantId] ?? [];
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      const current = getLayout(restaurantId);
      setHistoryPast((hp) => ({ ...hp, [restaurantId]: past.slice(0, -1) }));
      setHistoryFuture((hf) => ({
        ...hf,
        [restaurantId]: [current, ...(hf[restaurantId] ?? [])],
      }));
      setLayouts((prev) => ({ ...prev, [restaurantId]: previous }));
    },
    [getLayout, historyPast]
  );

  const redoLayout = useCallback(
    (restaurantId: string) => {
      const future = historyFuture[restaurantId] ?? [];
      if (future.length === 0) return;
      const next = future[0];
      const current = getLayout(restaurantId);
      setHistoryFuture((hf) => ({ ...hf, [restaurantId]: future.slice(1) }));
      setHistoryPast((hp) => ({
        ...hp,
        [restaurantId]: [...(hp[restaurantId] ?? []), current],
      }));
      setLayouts((prev) => ({ ...prev, [restaurantId]: next }));
    },
    [getLayout, historyFuture]
  );

  const addFurnitureItem = useCallback(
    (
      restaurantId: string,
      category: FurnitureCategory,
      zoneId: DiningZoneId,
      x?: number,
      z?: number
    ) => {
      const current = getLayout(restaurantId);
      const spec = getCatalogSpec(category);
      const zone = current.zones.find((zn) => zn.id === zoneId) ?? current.zones[0];
      const nextNum = current.furniture.length + 1;
      const prefix =
        spec.group === 'Luxury Sofas' ? 'S' : spec.group === 'Lounge & Terrace' ? 'L' : 'T';
      const code = `${prefix}${String(nextNum).padStart(2, '0')}`;
      const id = `${restaurantId}-${code.toLowerCase()}-${Date.now().toString(36)}`;

      const defaultX = x ?? Number(((zone.bounds[0] + zone.bounds[1]) / 2).toFixed(2));
      const defaultZ = z ?? Number(((zone.bounds[2] + zone.bounds[3]) / 2).toFixed(2));

      const created = createFurniture({
        id,
        code,
        label: `${spec.name} ${code}`,
        category,
        zoneId,
        x: defaultX,
        z: defaultZ,
      });

      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        furniture: [...prev.furniture, created],
      }));

      return created;
    },
    [commitLayoutMutation, getLayout]
  );

  const updateFurnitureItem = useCallback(
    (
      restaurantId: string,
      furnitureId: string,
      patch: Partial<
        Pick<
          VirtualFurnitureItem,
          'label' | 'x' | 'z' | 'rotationDeg' | 'scale' | 'materialFinish' | 'chairStyle' | 'zoneId'
        >
      > & { seatCount?: number }
    ) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        furniture: prev.furniture.map((item) => {
          if (item.id !== furnitureId) return item;
          const nextZone = patch.zoneId ?? item.zoneId;
          const nextChair = patch.chairStyle ?? item.chairStyle;
          const itemSeats = Array.isArray(item.seats) ? item.seats : [];
          const shouldRegenerateSeats =
            (patch.seatCount !== undefined && patch.seatCount !== itemSeats.length) ||
            patch.zoneId !== undefined ||
            patch.chairStyle !== undefined;

          const nextSeats = shouldRegenerateSeats
            ? generateSeatsForFurniture({
                furnitureId: item.id,
                arrangementCode: item.code,
                category: item.category,
                chairStyle: nextChair,
                zoneId: nextZone,
                width: item.width,
                depth: item.depth,
                seatCount: patch.seatCount ?? itemSeats.length,
                presetStatuses: Object.fromEntries(
                  itemSeats.map((s, idx) => [idx, s.status])
                ),
              })
            : itemSeats;

          return {
            ...item,
            label: patch.label ?? item.label,
            x: patch.x ?? item.x,
            z: patch.z ?? item.z,
            rotationDeg: patch.rotationDeg ?? item.rotationDeg,
            scale: patch.scale ?? item.scale,
            materialFinish: patch.materialFinish ?? item.materialFinish,
            chairStyle: nextChair,
            zoneId: nextZone,
            seats: nextSeats,
          };
        }),
      }));
    },
    [commitLayoutMutation]
  );

  const removeFurnitureItem = useCallback(
    (restaurantId: string, furnitureId: string) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        furniture: prev.furniture.filter((f) => f.id !== furnitureId),
      }));
    },
    [commitLayoutMutation]
  );

  const setSeatStatus = useCallback(
    (restaurantId: string, furnitureId: string, seatId: string, status: SeatStatus) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        furniture: prev.furniture.map((f) =>
          f.id !== furnitureId
            ? f
            : {
                ...f,
                seats: (Array.isArray(f.seats) ? f.seats : []).map((s) =>
                  s.id === seatId ? { ...s, status } : s
                ),
              }
        ),
      }));
    },
    [commitLayoutMutation]
  );

  const setLightingPreset = useCallback(
    (restaurantId: string, preset: LightingPreset) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        lightingPreset: preset,
      }));
    },
    [commitLayoutMutation]
  );

  const addEnvironmentImage = useCallback(
    (restaurantId: string, imageUrl: string) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        customEnvironmentImages: [imageUrl, ...prev.customEnvironmentImages].slice(0, 8),
      }));
    },
    [commitLayoutMutation]
  );

  const setFloorPlanReference = useCallback(
    (restaurantId: string, fileName: string) => {
      commitLayoutMutation(restaurantId, (prev) => ({
        ...prev,
        floorPlanReferenceName: fileName,
      }));
    },
    [commitLayoutMutation]
  );

  const resetVenueLayout = useCallback((restaurantId: string) => {
    const fresh = buildInitialLayouts();
    const target = fresh[restaurantId] ?? fresh['demo-rest-surya-mahal'];
    setLayouts((prev) => ({ ...prev, [restaurantId]: target }));
    setSelectedSeatIdsByVenue((prev) => ({ ...prev, [restaurantId]: [] }));
  }, []);

  const value = useMemo<VirtualDiningContextValue>(
    () => ({
      layouts,
      getLayout,
      sessionId,
      seatLocksByVenue,
      getSeatLocks,
      simulateOtherGuestHold,
      releaseSimulatedHold,
      selectedSeatIdsByVenue,
      getSelectedSeatIds,
      hoveredSeatId,
      setHoveredSeatId,
      toggleSeatForVenue,
      clearSelectedSeats,
      reserveSelectedSeats,
      canUndo,
      canRedo,
      undoLayout,
      redoLayout,
      addFurnitureItem,
      updateFurnitureItem,
      removeFurnitureItem,
      setSeatStatus,
      setLightingPreset,
      addEnvironmentImage,
      setFloorPlanReference,
      resetVenueLayout,
    }),
    [
      layouts,
      getLayout,
      sessionId,
      seatLocksByVenue,
      getSeatLocks,
      simulateOtherGuestHold,
      releaseSimulatedHold,
      selectedSeatIdsByVenue,
      getSelectedSeatIds,
      hoveredSeatId,
      toggleSeatForVenue,
      clearSelectedSeats,
      reserveSelectedSeats,
      canUndo,
      canRedo,
      undoLayout,
      redoLayout,
      addFurnitureItem,
      updateFurnitureItem,
      removeFurnitureItem,
      setSeatStatus,
      setLightingPreset,
      addEnvironmentImage,
      setFloorPlanReference,
      resetVenueLayout,
    ]
  );

  return <VirtualDiningContext.Provider value={value}>{children}</VirtualDiningContext.Provider>;
};

export function useVirtualDining(): VirtualDiningContextValue {
  const ctx = useContext(VirtualDiningContext);
  if (!ctx) {
    throw new Error('useVirtualDining must be used within VirtualDiningProvider');
  }
  return ctx;
}
