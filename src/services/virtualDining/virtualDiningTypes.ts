/**
 * RESTORA 4.0 — Shared Virtual Dining, Luxury Furniture & Individual Seat Schema
 * Used identically across Architectural 2D, Interactive 3D, WebXR VR,
 * Owner Virtual Environment Studio, Customer Reservations, and Staff/Admin portals.
 */

export type DiningZoneId =
  | 'entrance'
  | 'main_dining'
  | 'ocean_window'
  | 'private_dining'
  | 'luxury_lounge'
  | 'rooftop_terrace'
  | 'garden_pavilion';

export type FurnitureCategory =
  | 'circular_marble_table'
  | 'rectangular_dining_table'
  | 'square_table'
  | 'wooden_dining_table'
  | 'executive_table'
  | 'two_seater_sofa'
  | 'three_seater_sofa'
  | 'curved_lounge_sofa'
  | 'l_shaped_sofa'
  | 'private_booth'
  | 'ottoman_cluster'
  | 'terrace_lounge_set'
  | 'garden_dining_set';

export type ChairStyle =
  | 'velvet_chair'
  | 'leather_chair'
  | 'designer_armchair'
  | 'upholstered_chair'
  | 'sofa_cushion'
  | 'terrace_chair';

export type FurnitureMaterialFinish =
  | 'carrara_marble'
  | 'espresso_walnut'
  | 'champagne_bronze'
  | 'mocha_velvet'
  | 'ivory_travertine'
  | 'lavender_velvet';

export type LightingPreset =
  | 'golden_twilight'
  | 'champagne_evening'
  | 'crystal_daylight'
  | 'candlelit_royal';

export type SeatStatus = 'available' | 'reserved' | 'occupied' | 'unavailable';

export interface VirtualSeat {
  id: string;
  seatCode: string;
  furnitureId: string;
  arrangementCode: string;
  label: string;
  chairStyle: ChairStyle;
  /** Local offset in meters relative to furniture center before furniture rotation */
  localX: number;
  localZ: number;
  /** Local facing direction in radians (0 = facing +Z toward table/view) */
  localRotationRad: number;
  zoneId: DiningZoneId;
  viewPreference: string;
  status: SeatStatus;
  capacity: 1;
  reservationCode?: string;
  guestName?: string;
}

export interface VirtualFurnitureItem {
  id: string;
  code: string;
  label: string;
  category: FurnitureCategory;
  materialFinish: FurnitureMaterialFinish;
  chairStyle: ChairStyle;
  zoneId: DiningZoneId;
  /** World coordinates in meters inside the restaurant floor (origin = center 0,0) */
  x: number;
  z: number;
  rotationDeg: number;
  scale: number;
  width: number;
  depth: number;
  seats: VirtualSeat[];
  notes?: string;
}

export interface DiningZoneDefinition {
  id: DiningZoneId;
  name: string;
  shortLabel: string;
  description: string;
  /** World bounds in meters [minX, maxX, minZ, maxZ] */
  bounds: [number, number, number, number];
  accentHex: string;
}

export interface VirtualVenueLayout {
  restaurantId: string;
  restaurantName: string;
  hotelName: string;
  city: string;
  digitalTwinStatus: 'representative_demo' | 'owner_customized';
  digitalTwinNote: string;
  lightingPreset: LightingPreset;
  roomWidth: number;
  roomDepth: number;
  floorPlanReferenceName?: string;
  customEnvironmentImages: string[];
  zones: DiningZoneDefinition[];
  furniture: VirtualFurnitureItem[];
  updatedAt: string;
}

export interface FurnitureCatalogSpec {
  category: FurnitureCategory;
  name: string;
  group: 'Dining Tables' | 'Luxury Sofas' | 'Lounge & Terrace';
  defaultSeats: number;
  width: number;
  depth: number;
  defaultFinish: FurnitureMaterialFinish;
  defaultChairStyle: ChairStyle;
  description: string;
}

export interface SeatWorldTransform {
  x: number;
  z: number;
  rotationRad: number;
  /** Seated eye-level camera position [x, y, z] */
  eyePosition: [number, number, number];
  /** Target point [x, y, z] when inspecting the view from this seat */
  lookAtTarget: [number, number, number];
}

export interface SeatHoldLock {
  seatId: string;
  seatCode: string;
  holderSessionId: string;
  holderLabel: string;
  lockedAt: number;
  expiresAt: number;
}

export interface ZoneCameraWaypoint {
  zoneId: DiningZoneId;
  position: [number, number, number];
  lookAt: [number, number, number];
  yaw: number;
  pitch: number;
}

export interface SeatDisplayInfo {
  seatId: string;
  seatCode: string;
  tableCode: string;
  tableLabel: string;
  seatingType: string;
  chairStyleLabel: string;
  availability: SeatStatus | 'held_by_other';
  capacity: 1;
  zoneName: string;
  viewLocation: string;
}
