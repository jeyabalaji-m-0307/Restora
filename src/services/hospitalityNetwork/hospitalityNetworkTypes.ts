import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import type { Restaurant } from '../../types';
import type { VirtualVenueLayout } from '../virtualDining/virtualDiningTypes';

export type RestoraModuleId =
  | 'discover'
  | 'intelligence'
  | 'experience'
  | 'reserve'
  | 'connect'
  | 'operations'
  | 'insights'
  | 'network';

export interface RestoraModuleDescriptor {
  id: RestoraModuleId;
  code: string;
  name: string;
  headline: string;
  description: string;
  primaryRoute: string;
  ctaLabel: string;
}

export type DiscoveryHubTab =
  | 'all'
  | 'global'
  | 'destinations'
  | 'hotels'
  | 'restaurants'
  | 'cuisines'
  | 'experiences'
  | 'planner';

export type OccasionKind =
  | 'romantic_anniversary'
  | 'executive_dinner'
  | 'family_celebration'
  | 'coastal_sunset'
  | 'group_feast';

export interface OccasionPlanRequest {
  occasion: OccasionKind;
  city: string;
  partySize: number;
  budgetTier: 'moderate' | 'fine' | 'ultra';
  preferVirtualPreview: boolean;
}

export interface OccasionPlanRecommendation {
  occasion: OccasionKind;
  occasionLabel: string;
  matchedHotel: LuxuryHotelRecord;
  matchedRestaurant: Restaurant;
  seatingGuidance: string;
  estimatedPerGuestInr: number;
  estimatedTotalInr: number;
  openVirtualSeats: number;
  totalVirtualSeats: number;
  hotelRoute: string;
  restaurantRoute: string;
  virtualDiningRoute: string;
  reserveRoute: string;
  highlights: string[];
}

export interface LinkedDiningVenueSummary {
  restaurant: Restaurant;
  isPrimaryVirtualVenue: boolean;
  openVirtualSeats: number;
  totalVirtualSeats: number;
  digitalTwinStatus: 'representative_demo' | 'owner_customized';
}

export interface HospitalityDestinationNode {
  city: string;
  regionLabel: string;
  headline: string;
  heroImage: string;
  hotelCount: number;
  restaurantCount: number;
  virtualRoomCount: number;
  openSeatsCount: number;
  averageRating: number;
  primaryHotelId: string | null;
  primaryRestaurantId: string | null;
}

export interface NetworkPropertyGraphRow {
  hotel: LuxuryHotelRecord;
  linkedVenues: LinkedDiningVenueSummary[];
  totalOpenSeats: number;
  totalSeats: number;
  readinessPercent: number;
  customizedTwinsCount: number;
}

export interface NetworkOverviewMetrics {
  totalHotels: number;
  totalRestaurants: number;
  totalDestinations: number;
  totalVirtualRooms: number;
  totalOpenSeats: number;
  totalSeats: number;
  occupancyPercent: number;
  averageNetworkRating: number;
}

/**
 * Backend-replaceable service contract for RESTORA 5.0 Intelligent Hospitality Network.
 * A future REST/GraphQL backend can implement this interface with zero UI refactoring.
 */
export interface HospitalityNetworkService {
  getDestinations: (
    hotels: LuxuryHotelRecord[],
    restaurants: Restaurant[],
    layouts: Record<string, VirtualVenueLayout>
  ) => HospitalityDestinationNode[];
  planOccasion: (
    request: OccasionPlanRequest,
    hotels: LuxuryHotelRecord[],
    restaurants: Restaurant[],
    layouts: Record<string, VirtualVenueLayout>
  ) => OccasionPlanRecommendation | null;
  getOverviewMetrics: (
    hotels: LuxuryHotelRecord[],
    restaurants: Restaurant[],
    layouts: Record<string, VirtualVenueLayout>
  ) => NetworkOverviewMetrics;
}
