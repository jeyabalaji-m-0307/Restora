import type { DemoFloorTable, DemoReservation } from '../../data/indianDemoData';
import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import type { TasteProfile } from '../restora3/restora3Rules';
import type { MenuItem, Restaurant } from '../../types';
import type { TrackedFoodOrder } from '../../types/order';

export type RestoraAiIntent =
  | 'restaurant_discovery'
  | 'food_recommendation'
  | 'table_availability'
  | 'reservation_help'
  | 'menu_assistance'
  | 'order_tracking'
  | 'booking_assistance'
  | 'group_dining'
  | 'offers_rewards'
  | 'virtual_dining'
  | 'luxury_hotels'
  | 'occasion_planning'
  | 'navigation_help'
  | 'fallback';

export interface AiRestaurantRecommendation {
  id: string;
  name: string;
  cuisine: string;
  city: string;
  neighborhood?: string;
  rating: number;
  priceTier: number;
  priceRangeLabel: string;
  imageUrl: string;
  specialOffer?: string;
  explanation?: string;
  suggestedTimes?: string[];
}

export interface AiHotelRecommendation {
  id: string;
  name: string;
  propertyCategory: string;
  city: string;
  region: string;
  rating: number;
  startingPriceInr?: number;
  imageUrl: string;
  explanation: string;
  associatedRestaurantNames: string[];
  primaryRestaurantId?: string;
  suggestedTimes?: string[];
}

export interface AiFoodRecommendation {
  id: string;
  name: string;
  description: string;
  priceInr: number;
  dietary: 'veg' | 'non_veg' | 'vegan';
  imageUrl?: string;
  isFeatured: boolean;
  allergens: string[];
}

export interface AiTableSnapshot {
  tableNumber: string;
  name: string;
  section: string;
  capacity: number;
  categoryLabel: string;
  status: string;
}

export interface AiOrderSummary {
  orderNumber: string;
  kotNumber?: string;
  restaurantName: string;
  tableNumber: string;
  statusLabel: string;
  reservationId: string;
  itemCount: number;
  totalInr: number;
  latestMessage: string;
}

export interface AiBookingSummary {
  id: string;
  bookingCode: string;
  restaurantName: string;
  date: string;
  time: string;
  partySize: number;
  tableNumber: string;
  section: string;
  status: string;
}

export interface RestoraAiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  intent?: RestoraAiIntent;
  hotels?: AiHotelRecommendation[];
  restaurants?: AiRestaurantRecommendation[];
  dishes?: AiFoodRecommendation[];
  availableTables?: AiTableSnapshot[];
  orders?: AiOrderSummary[];
  bookings?: AiBookingSummary[];
  actionLinks?: Array<{ label: string; to: string }>;
  quickFollowUps?: string[];
}

export interface RestoraAiContextData {
  restaurants: Restaurant[];
  hotels?: LuxuryHotelRecord[];
  menuItems: MenuItem[];
  tables: DemoFloorTable[];
  /** Optional manual dining city selected by the customer in the concierge UI. */
  selectedLocation?: string;
  /** Optional full Customer Taste Profile for deterministic local ranking. */
  tasteProfile?: TasteProfile;
  /** Legacy optional Taste Profile fields kept for backward compatibility. */
  tasteCuisines?: string[];
  tasteAmbience?: string;
  /** Only the current customer's own reservations should be passed here. */
  customerBookings: DemoReservation[];
  /** Only the current customer's own orders should be passed here. */
  customerOrders: TrackedFoodOrder[];
}

/**
 * Backend-ready service interface so a future API endpoint can replace
 * the deterministic local dining concierge with zero UI changes.
 */
export interface RestoraAiService {
  respond: (query: string, context: RestoraAiContextData) => RestoraAiMessage;
}

export const CONCIERGE_LOCATIONS = [
  'All Cities',
  'Udaipur',
  'Jaipur',
  'Goa',
  'Mumbai',
  'Delhi',
  'Chennai',
  'Kochi',
] as const;

export const RESTORA_AI_SUGGESTED_PROMPTS: string[] = [
  'Find a luxury restaurant.',
  'Plan a birthday dinner.',
  'Find a rooftop dining experience.',
  'Discover hotels with fine dining.',
  'Recommend vegetarian restaurants.',
  'Find a restaurant for a business meeting.',
];
