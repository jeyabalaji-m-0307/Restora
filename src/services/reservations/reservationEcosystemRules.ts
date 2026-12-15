import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import type { DemoReservation } from '../../data/indianDemoData';
import type { Restaurant } from '../../types';
import type {
  DiningZoneId,
  FurnitureCategory,
  SeatStatus,
  VirtualVenueLayout,
} from '../virtualDining/virtualDiningTypes';

export type ReservationCategoryType =
  | 'hotel_restaurant'
  | 'independent'
  | 'private_dining'
  | 'group_dining'
  | 'special_occasion'
  | 'event';

export type SlotAvailabilityState = 'available' | 'limited' | 'waitlist_only';

export interface MockAvailabilitySlot {
  value: string;
  label: string;
  period: 'Lunch' | 'Sunset' | 'Dinner';
  state: SlotAvailabilityState;
  tablesRemaining: number;
  note: string;
}

export type SeatFilterCategory =
  | 'all'
  | 'chair'
  | 'booth'
  | 'sofa'
  | 'window'
  | 'garden'
  | 'rooftop'
  | 'private_dining';

export interface SelectableSeatDescriptor {
  seatId: string;
  seatCode: string;
  restaurantId: string;
  restaurantName: string;
  tableId: string;
  tableCode: string;
  tableLabel: string;
  furnitureCategory: FurnitureCategory;
  seatingTypeLabel: string;
  seatCategories: Exclude<SeatFilterCategory, 'all'>[];
  zoneId: DiningZoneId;
  zoneName: string;
  viewPreference: string;
  status: SeatStatus;
}

export interface GroupTableArrangementPlan {
  guestCount: number;
  tableCount: number;
  arrangementCode: string;
  arrangementLabel: string;
  recommendedZone: string;
  layoutNotes: string;
  sharedSummary: string;
}

export const RESERVATION_MODES: Array<{
  id: ReservationCategoryType;
  label: string;
  shortLabel: string;
  description: string;
  defaultPartySize: number;
}> = [
  {
    id: 'hotel_restaurant',
    label: 'Hotel-Associated Dining',
    shortLabel: 'Hotel Dining',
    description: 'Reserve signature restaurants inside RESTORA five-star luxury hotels.',
    defaultPartySize: 2,
  },
  {
    id: 'independent',
    label: 'Independent Restaurant',
    shortLabel: 'Independent',
    description: 'Chef-led standalone heritage dining rooms across India.',
    defaultPartySize: 2,
  },
  {
    id: 'private_dining',
    label: 'Private Dining Suite',
    shortLabel: 'Private Dining',
    description: 'Enclosed executive salons and candlelit celebratory alcoves.',
    defaultPartySize: 6,
  },
  {
    id: 'group_dining',
    label: 'Group Dining (6–24 Guests)',
    shortLabel: 'Group Dining',
    description: 'Linked multi-table seating with shared zone coordination.',
    defaultPartySize: 8,
  },
  {
    id: 'special_occasion',
    label: 'Special Occasion',
    shortLabel: 'Occasion',
    description: 'Curated anniversary, birthday, and milestone hospitality.',
    defaultPartySize: 4,
  },
  {
    id: 'event',
    label: 'Curated Event & Banquet',
    shortLabel: 'Events',
    description: 'Private tastings, corporate receptions, and terrace buyouts.',
    defaultPartySize: 14,
  },
];

export const SEATING_PREFERENCE_OPTIONS = [
  { value: 'Window Seating', label: 'Window Seating', description: 'Panoramic lake, ocean, or skyline sightlines' },
  { value: 'Rooftop Seating', label: 'Rooftop Seating', description: 'Open-air twilight terrace under lanterns' },
  { value: 'Garden Seating', label: 'Garden Seating', description: 'Botanical courtyard & outdoor sandstone deck' },
  { value: 'Individual Booth Seat', label: 'Private Booth', description: 'Acoustic velvet booth for quiet conversation' },
  { value: 'Luxury Sofa Lounge', label: 'Sofa Lounge', description: 'Curved mocha & pale lavender lounge seating' },
  { value: 'Main Dining Chair', label: 'Main Chandelier Hall', description: 'Classic marble table dining near the centerpiece' },
  { value: 'Private Dining Suite', label: 'Private Dining Suite', description: 'Dedicated enclosed table & butler service' },
] as const;

export const SPECIAL_OCCASION_OPTIONS = [
  { value: 'None', label: 'Standard Dining' },
  { value: 'Birthday Celebration', label: 'Birthday Dinner' },
  { value: 'Romantic Anniversary', label: 'Romantic Anniversary' },
  { value: 'Business Meeting', label: 'Business Meeting / Executive Lunch' },
  { value: 'Family Milestone', label: 'Family Milestone' },
  { value: 'Proposal / Engagement', label: 'Proposal / Engagement' },
  { value: 'Corporate Reception', label: 'Corporate Event / Reception' },
] as const;

export const SEAT_CATEGORY_FILTERS: Array<{
  id: SeatFilterCategory;
  label: string;
}> = [
  { id: 'all', label: 'All Seats' },
  { id: 'chair', label: 'Specific Chairs' },
  { id: 'booth', label: 'Booth Seats' },
  { id: 'sofa', label: 'Sofa Positions' },
  { id: 'window', label: 'Window Seating' },
  { id: 'garden', label: 'Garden Seating' },
  { id: 'rooftop', label: 'Rooftop Seating' },
  { id: 'private_dining', label: 'Private Dining' },
];

export const DEMO_PAYMENT_OPTIONS = [
  {
    id: 'pay_at_venue' as const,
    label: 'Pay at Venue',
    subtitle: 'No charge now · Settle at your table after dining',
    depositInr: 0,
  },
  {
    id: 'demo_upi' as const,
    label: 'Demo UPI Hold (Simulated)',
    subtitle: 'Simulated ₹500 refundable table hold · Instant priority',
    depositInr: 500,
  },
  {
    id: 'demo_card' as const,
    label: 'Demo Card Hold (Simulated)',
    subtitle: 'Simulated ₹1,000 experience deposit · Applied to final bill',
    depositInr: 1000,
  },
  {
    id: 'demo_wallet' as const,
    label: 'RESTORA Gift Wallet (Simulated)',
    subtitle: 'Simulated ₹500 privilege hold · Zero card required',
    depositInr: 500,
  },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 9973;
  }
  return hash;
}

/**
 * Deterministic mock day availability level used for the Liquid Glass calendar.
 */
export function getMockDateAvailability(
  restaurantId: string,
  isoDate: string
): 'high' | 'limited' | 'peak' {
  const seed = hashString(`${restaurantId}:${isoDate}`);
  const dayOfMonth = Number(isoDate.slice(-2)) || 1;
  if (dayOfMonth % 7 === 5 || dayOfMonth % 7 === 6 || seed % 5 === 0) {
    return 'peak';
  }
  if (seed % 3 === 0) {
    return 'limited';
  }
  return 'high';
}

/**
 * Generates deterministic mock availability slots for a restaurant, date, party size, and seating preference.
 * Always includes at least one 'waitlist_only' prime slot so customers can test the Smart Waitlist flow.
 */
export function generateMockTimeSlots(
  restaurantId: string,
  dateIso: string,
  partySize: number,
  seatingPreference: string = ''
): MockAvailabilitySlot[] {
  const baseSlots: Array<{ value: string; label: string; period: 'Lunch' | 'Sunset' | 'Dinner' }> = [
    { value: '12:30', label: '12:30 PM', period: 'Lunch' },
    { value: '13:30', label: '1:30 PM', period: 'Lunch' },
    { value: '18:30', label: '6:30 PM', period: 'Sunset' },
    { value: '19:30', label: '7:30 PM', period: 'Dinner' },
    { value: '20:00', label: '8:00 PM', period: 'Dinner' },
    { value: '20:30', label: '8:30 PM', period: 'Dinner' },
    { value: '21:15', label: '9:15 PM', period: 'Dinner' },
    { value: '22:00', label: '10:00 PM', period: 'Dinner' },
  ];

  const seed = hashString(`${restaurantId}|${dateIso}|${seatingPreference}`);
  const waitlistIndex = seed % 2 === 0 ? 4 : 5; // Always 20:00 or 20:30 peak dinner slot

  return baseSlots.map((slot, idx) => {
    const isLargeParty = partySize >= 8;
    if (idx === waitlistIndex || (isLargeParty && idx === 3)) {
      return {
        ...slot,
        state: 'waitlist_only',
        tablesRemaining: 0,
        note: 'Peak slot full · Join Smart Waitlist',
      };
    }

    const slotHash = (seed + idx * 17 + partySize * 3) % 10;
    if (slotHash <= 2 || (isLargeParty && idx === 5)) {
      return {
        ...slot,
        state: 'limited',
        tablesRemaining: 1 + (slotHash % 2),
        note: 'Only 1–2 matching tables left',
      };
    }

    return {
      ...slot,
      state: 'available',
      tablesRemaining: 3 + (slotHash % 5),
      note: 'Instant simulated confirmation',
    };
  });
}

/**
 * Classifies furniture + zone into user-friendly seating categories covering
 * chairs, booths, sofas, window, garden, rooftop, and private dining seats.
 */
export function resolveSeatCategories(
  category: FurnitureCategory,
  zoneId: DiningZoneId
): { label: string; categories: Exclude<SeatFilterCategory, 'all'>[] } {
  const categories: Exclude<SeatFilterCategory, 'all'>[] = [];
  let label = 'Dining Chair';

  if (category === 'private_booth') {
    categories.push('booth');
    label = 'Individual Booth Seat';
  } else if (
    category === 'curved_lounge_sofa' ||
    category === 'three_seater_sofa' ||
    category === 'two_seater_sofa' ||
    category === 'l_shaped_sofa' ||
    category === 'ottoman_cluster'
  ) {
    categories.push('sofa');
    label = 'Individual Sofa Position';
  } else {
    categories.push('chair');
    label = category === 'executive_table' ? 'Private Dining Chair' : 'Individual Dining Chair';
  }

  if (zoneId === 'ocean_window') {
    categories.push('window');
    label = 'Window Seat';
  }
  if (zoneId === 'rooftop_terrace') {
    categories.push('rooftop');
    categories.push('garden');
    label = category === 'private_booth' ? 'Terrace Booth Seat' : 'Rooftop Terrace Seat';
  }
  if (zoneId === 'garden_pavilion' || category === 'garden_dining_set') {
    categories.push('garden');
    label = 'Garden Courtyard Seat';
  }
  if (zoneId === 'private_dining' || category === 'executive_table') {
    categories.push('private_dining');
    label = 'Private Dining Seat';
  }

  return { label, categories: Array.from(new Set(categories)) };
}

/**
 * Extracts every individually addressable seat from a VirtualVenueLayout
 * with rich restaurant, table, seat code, seating type, and availability metadata.
 */
export function extractSelectableSeatsByCategory(
  layout: VirtualVenueLayout,
  filter: SeatFilterCategory = 'all'
): SelectableSeatDescriptor[] {
  const zoneById = new Map(layout.zones.map((z) => [z.id, z.name]));
  const result: SelectableSeatDescriptor[] = [];

  for (const item of layout.furniture) {
    const { label, categories } = resolveSeatCategories(item.category, item.zoneId);
    const zoneName = zoneById.get(item.zoneId) ?? item.zoneId;

    for (const seat of item.seats) {
      const descriptor: SelectableSeatDescriptor = {
        seatId: seat.id,
        seatCode: seat.seatCode,
        restaurantId: layout.restaurantId,
        restaurantName: layout.restaurantName,
        tableId: item.id,
        tableCode: item.code,
        tableLabel: item.label,
        furnitureCategory: item.category,
        seatingTypeLabel: label,
        seatCategories: categories,
        zoneId: item.zoneId,
        zoneName,
        viewPreference: seat.viewPreference,
        status: seat.status,
      };
      if (filter === 'all' || descriptor.seatCategories.includes(filter)) {
        result.push(descriptor);
      }
    }
  }

  return result;
}

/**
 * Deterministic multi-table arrangement calculator for Group Dining & Events.
 */
export function buildGroupTableArrangement(input: {
  guestCount: number;
  preferredZone: string;
  occasion?: string;
  restaurantName?: string;
  date?: string;
  time?: string;
  specialRequests?: string;
}): GroupTableArrangementPlan {
  const safeGuests = Math.max(2, Math.min(40, Math.round(input.guestCount)));
  const zone = input.preferredZone || 'Private Dining Alcove';

  let tableCount = 1;
  let arrangementCode = 'T-04';
  let arrangementLabel = 'Single Signature Table (T-04)';
  let layoutNotes = 'Dedicated host service with flexible place settings.';

  if (safeGuests <= 4) {
    tableCount = 1;
    arrangementCode = 'T-01';
    arrangementLabel = `1 Intimate Table (${safeGuests} seats · T-01)`;
  } else if (safeGuests <= 8) {
    tableCount = 2;
    arrangementCode = 'T-04 + T-05';
    arrangementLabel = `2 Linked Tables (${Math.ceil(safeGuests / 2)} + ${Math.floor(safeGuests / 2)} seats · T-04 + T-05)`;
    layoutNotes = 'Adjoining tables bridged with continuous linen & synchronized course pacing.';
  } else if (safeGuests <= 14) {
    tableCount = 2;
    arrangementCode = 'P-01 + T-04';
    arrangementLabel = `Executive Long Table + Adjacent Table (P-01 + T-04 · ${safeGuests} guests)`;
    layoutNotes = 'Semi-private banquet configuration with dedicated lead captain and custom menus.';
  } else {
    tableCount = Math.ceil(safeGuests / 6);
    const codes = ['P-01', 'T-04', 'T-05', 'T-06', 'TR-01'].slice(0, tableCount);
    arrangementCode = codes.join(' + ');
    arrangementLabel = `${tableCount} Clustered Celebration Tables (${arrangementCode} · ${safeGuests} guests)`;
    layoutNotes = 'Exclusive zone block with dedicated captain, welcome drink station, and banquet pacing.';
  }

  const sharedSummary = [
    `${input.restaurantName || 'RESTORA Venue'} · ${safeGuests} Guests`,
    `${input.date || 'Flexible Date'} at ${input.time || '20:00'}`,
    `Arrangement: ${arrangementLabel} in ${zone}`,
    input.occasion && input.occasion !== 'None' ? `Occasion: ${input.occasion}` : null,
    input.specialRequests ? `Notes: ${input.specialRequests}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  return {
    guestCount: safeGuests,
    tableCount,
    arrangementCode,
    arrangementLabel,
    recommendedZone: zone,
    layoutNotes,
    sharedSummary,
  };
}

/**
 * Resolves the luxury hotel property associated with a restaurant (if any).
 */
export function findHotelForRestaurant(restaurantId: string) {
  return LUXURY_HOTELS.find((h) => h.featuredRestaurantIds.includes(restaurantId)) ?? null;
}

/**
 * Filters restaurants by reservation mode and selected destination/property.
 */
export function filterRestaurantsForReservation(params: {
  restaurants: Restaurant[];
  mode: ReservationCategoryType;
  destinationOrProperty: string;
}): Restaurant[] {
  const { restaurants, mode, destinationOrProperty } = params;

  let pool = [...restaurants];

  // Filter by selected Luxury Hotel ID or City
  if (destinationOrProperty && destinationOrProperty !== 'all') {
    const matchedHotel = LUXURY_HOTELS.find((h) => h.id === destinationOrProperty);
    if (matchedHotel) {
      pool = pool.filter((r) => matchedHotel.featuredRestaurantIds.includes(r.id));
    } else {
      pool = pool.filter(
        (r) => r.city.toLowerCase() === destinationOrProperty.toLowerCase()
      );
    }
  }

  if (mode === 'hotel_restaurant') {
    const hotelRestIds = new Set(LUXURY_HOTELS.flatMap((h) => h.featuredRestaurantIds));
    const hotelMatches = pool.filter((r) => hotelRestIds.has(r.id));
    if (hotelMatches.length > 0) return hotelMatches;
  }

  if (mode === 'independent') {
    const hotelRestIds = new Set(LUXURY_HOTELS.flatMap((h) => h.featuredRestaurantIds));
    const indep = pool.filter((r) => !hotelRestIds.has(r.id));
    if (indep.length > 0) return indep;
  }

  return pool.length > 0 ? pool : restaurants;
}

/**
 * Generates a structured simulated confirmation number.
 */
export function generateDemoConfirmationCode(type: ReservationCategoryType): string {
  const prefixMap: Record<ReservationCategoryType, string> = {
    hotel_restaurant: 'RST-HTL',
    independent: 'RST-DIN',
    private_dining: 'RST-PRV',
    group_dining: 'RST-GRP',
    special_occasion: 'RST-OCC',
    event: 'RST-EVT',
  };
  const suffix = Math.floor(100000 + Math.random() * 899999);
  return `${prefixMap[type]}-${String(suffix).slice(0, 4)}`;
}

/**
 * Splits bookings into clean Upcoming, Past, and Cancelled buckets for My Bookings.
 */
export function categorizeBookings(bookings: DemoReservation[]): {
  upcoming: DemoReservation[];
  past: DemoReservation[];
  cancelled: DemoReservation[];
} {
  return {
    upcoming: bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending'),
    past: bookings.filter((b) => b.status === 'completed' || b.status === 'no_show'),
    cancelled: bookings.filter((b) => b.status === 'cancelled'),
  };
}

/**
 * Builds a clean reservation history timeline for any DemoReservation.
 */
export function buildBookingHistory(
  booking: DemoReservation
): Array<{ label: string; timestamp: string }> {
  if (booking.historyLog && booking.historyLog.length > 0) {
    return booking.historyLog;
  }
  const base: Array<{ label: string; timestamp: string }> = [
    {
      label: `Reservation ${booking.bookingCode} created for ${booking.partySize} guests (${booking.tableNumber})`,
      timestamp: `${booking.date} · Booking Requested`,
    },
  ];
  if (booking.selectedSeatCodes && booking.selectedSeatCodes.length > 0) {
    base.push({
      label: `Individual seat positions linked: ${booking.selectedSeatCodes.join(', ')}`,
      timestamp: 'Virtual Seat Sync',
    });
  }
  if (booking.status === 'confirmed') {
    base.push({
      label: 'Simulated confirmation issued & synced to host floor plan',
      timestamp: 'Confirmed',
    });
  } else if (booking.status === 'completed') {
    base.push({
      label: 'Dining experience completed · Loyalty points credited',
      timestamp: `${booking.date} · Completed`,
    });
  } else if (booking.status === 'cancelled') {
    base.push({
      label: 'Reservation cancelled · Table released back to floor availability',
      timestamp: 'Cancelled',
    });
  }
  return base;
}
