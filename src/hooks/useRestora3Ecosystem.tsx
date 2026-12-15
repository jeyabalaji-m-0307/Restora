import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  type ActivityPortal,
  type BranchRecord,
  type FoodWasteEntry,
  type TasteProfile,
  type UnifiedActivityEntry,
  type WasteCategory,
} from '../services/restora3/restora3Rules';
import type {
  GuestArrivalStatus,
  PurchaseRequestRecord,
  PurchaseRequestStatus,
} from '../services/operations/operationsCommandRules';

const STORAGE_KEY = 'restora_3_ecosystem_v1';

export interface AccessibilityPreferences {
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  stepFreeOnly: boolean;
}

export interface GroupVenueVote {
  restaurantId: string;
  restaurantName: string;
  city: string;
  votes: number;
}

export interface GroupDiningPlan {
  id: string;
  title: string;
  hostName: string;
  date: string;
  time: string;
  guestCount: number;
  estimatedPerPersonInr: number;
  dietarySummary: string[];
  candidates: GroupVenueVote[];
  status: 'voting' | 'booked';
  linkedBookingCode?: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  category: string;
  city: string;
  contactName: string;
  phone: string;
  leadTimeHours: number;
  reliabilityPct: number;
  lastOrderNote?: string;
}

export interface IncidentRecord {
  id: string;
  createdAt: string;
  branchName: string;
  title: string;
  category: 'Kitchen Delay' | 'Guest Allergy Alert' | 'POS / QR Issue' | 'Facility / Safety';
  severity: 'low' | 'medium' | 'high';
  assignedTo: string;
  status: 'open' | 'investigating' | 'resolved';
  notes: string;
}

export interface SupportTicketMessage {
  id: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  customerName: string;
  customerEmail: string;
  category: 'Reservation' | 'Order & KOT' | 'Simulated Payment' | 'Dietary / Accessibility' | 'Account';
  subject: string;
  priority: 'normal' | 'priority';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  messages: SupportTicketMessage[];
}

export interface PlatformOfferRecord {
  id: string;
  code: string;
  title: string;
  restaurantScope: string;
  discountLabel: string;
  validUntil: string;
  status: 'active' | 'paused';
  redemptions: number;
}

export interface PropertyCategoryRecord {
  id: string;
  name: string;
  scope: 'hotel' | 'restaurant' | 'both';
  description: string;
  active: boolean;
}

export interface MembershipTierConfig {
  id: 'explorer' | 'silver' | 'gold' | 'platinum' | 'restora_black';
  name: string;
  minPoints: number;
  pointsMultiplier: number;
  illustrativePerks: string;
  enabled: boolean;
}

export interface OnboardedHotelRecord {
  id: string;
  name: string;
  city: string;
  category: string;
  starRating: number;
  linkedRestaurantName: string;
  status: 'approved' | 'pending' | 'suspended';
  submittedAt: string;
}

interface PersistedRestora3State {
  tasteProfile: TasteProfile;
  recentlyViewedIds: string[];
  compareIds: string[];
  accessibility: AccessibilityPreferences;
  groupPlans: GroupDiningPlan[];
  branches: BranchRecord[];
  suppliers: SupplierRecord[];
  purchaseRequests: PurchaseRequestRecord[];
  guestArrivalByBookingId: Record<string, GuestArrivalStatus>;
  propertyCategories: PropertyCategoryRecord[];
  membershipTierConfigs: MembershipTierConfig[];
  verifiedRestaurantIds: string[];
  hotelApprovalStatus: Record<string, 'approved' | 'pending' | 'suspended'>;
  onboardedHotels: OnboardedHotelRecord[];
  wasteLogs: FoodWasteEntry[];
  incidents: IncidentRecord[];
  supportTickets: SupportTicket[];
  platformOffers: PlatformOfferRecord[];
  activityTimeline: UnifiedActivityEntry[];
}

const DEFAULT_TASTE_PROFILE: TasteProfile = {
  favoriteCuisines: ['Rajasthani', 'Coastal'],
  dietaryTags: ['veg'],
  spicePreference: 'medium',
  ambience: 'heritage',
  maxPriceTier: 4,
  preferredCity: 'Udaipur',
  preferredDestinations: ['Udaipur', 'Goa'],
  seatingPreference: 'outdoor',
  diningOccasions: ['Romantic Anniversary', 'Birthday Dinner'],
  accessibilityRequired: false,
};

const DEFAULT_ACCESSIBILITY: AccessibilityPreferences = {
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  stepFreeOnly: false,
};

const DEFAULT_GROUP_PLANS: GroupDiningPlan[] = [
  {
    id: 'grp-1',
    title: 'Sharma Family Anniversary Dinner',
    hostName: 'Aarav Sharma',
    date: '2026-05-24',
    time: '20:00',
    guestCount: 8,
    estimatedPerPersonInr: 1450,
    dietarySummary: ['3 Vegetarian', '2 Jain Friendly', '1 Nut Allergy'],
    candidates: [
      {
        restaurantId: 'demo-rest-surya-mahal',
        restaurantName: 'Surya Mahal Lake Courtyard',
        city: 'Udaipur',
        votes: 5,
      },
      {
        restaurantId: 'demo-rest-amber-terrace',
        restaurantName: 'Amber Terrace & Haveli Grill',
        city: 'Jaipur',
        votes: 3,
      },
    ],
    status: 'voting',
  },
  {
    id: 'grp-2',
    title: 'Mumbai Design Team Milestone Dinner',
    hostName: 'Rhea Kapoor',
    date: '2026-06-06',
    time: '19:30',
    guestCount: 6,
    estimatedPerPersonInr: 1800,
    dietarySummary: ['2 Vegetarian', '1 Gluten-Free', 'Coastal Pairing'],
    candidates: [
      {
        restaurantId: 'demo-rest-marine-grand',
        restaurantName: 'Marine Grand Conservatory',
        city: 'Mumbai',
        votes: 4,
      },
      {
        restaurantId: 'demo-rest-vagator-palms',
        restaurantName: 'Vagator Palms Coastal Deck',
        city: 'Goa',
        votes: 2,
      },
    ],
    status: 'voting',
  },
];

const DEFAULT_BRANCHES: BranchRecord[] = [
  {
    id: 'br-udaipur',
    name: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    managerName: 'Vikramaditya Singh',
    status: 'open',
    activeTables: 14,
    totalTables: 18,
    dailyRevenueInr: 184500,
    dailyCovers: 124,
    staffOnDuty: 16,
    avgRating: 4.9,
    openIncidents: 1,
  },
  {
    id: 'br-jaipur',
    name: 'Kesar Haveli Terrace',
    city: 'Jaipur',
    managerName: 'Meera Rathore',
    status: 'busy',
    activeTables: 13,
    totalTables: 14,
    dailyRevenueInr: 152800,
    dailyCovers: 108,
    staffOnDuty: 13,
    avgRating: 4.8,
    openIncidents: 0,
  },
  {
    id: 'br-mumbai',
    name: 'Malabar Spice Salon',
    city: 'Mumbai',
    managerName: 'Rohan Deshmukh',
    status: 'open',
    activeTables: 11,
    totalTables: 16,
    dailyRevenueInr: 214000,
    dailyCovers: 136,
    staffOnDuty: 18,
    avgRating: 4.8,
    openIncidents: 1,
  },
  {
    id: 'br-goa',
    name: 'Veranda By The Arabian Sea',
    city: 'Goa',
    managerName: 'Elena Fernandes',
    status: 'open',
    activeTables: 9,
    totalTables: 15,
    dailyRevenueInr: 128400,
    dailyCovers: 88,
    staffOnDuty: 11,
    avgRating: 4.7,
    openIncidents: 0,
  },
];

const DEFAULT_SUPPLIERS: SupplierRecord[] = [
  {
    id: 'sup-1',
    name: 'Mewar Royal Spice Guild',
    category: 'Spices & Dry',
    city: 'Udaipur',
    contactName: 'Harshvardhan Kothari',
    phone: '+91 98290 44120',
    leadTimeHours: 12,
    reliabilityPct: 98,
    lastOrderNote: 'Saffron & Mathania chili restock delivered',
  },
  {
    id: 'sup-2',
    name: 'Sahyadri Organic Dairy Farms',
    category: 'Dairy & Cheese',
    city: 'Pune / Mumbai',
    contactName: 'Sneha Kulkarni',
    phone: '+91 98201 77412',
    leadTimeHours: 8,
    reliabilityPct: 96,
    lastOrderNote: 'A2 cultured ghee & malai paneer batch',
  },
  {
    id: 'sup-3',
    name: 'Konkan Catch Coastal Co-op',
    category: 'Meats & Seafood',
    city: 'Goa',
    contactName: 'Daryl D’Souza',
    phone: '+91 98221 55091',
    leadTimeHours: 6,
    reliabilityPct: 95,
    lastOrderNote: 'Morning tiger prawns & pomfret catch',
  },
];

const DEFAULT_WASTE_LOGS: FoodWasteEntry[] = [
  {
    id: 'wst-1',
    date: '2026-05-11',
    branchName: 'Surya Mahal Lake Courtyard',
    itemName: 'Onion & Coriander Prep Trim',
    category: 'Prep Trim',
    weightKg: 3.4,
    estimatedLossInr: 420,
    divertedToCompost: true,
    notes: 'Sent to courtyard herb compost pit',
  },
  {
    id: 'wst-2',
    date: '2026-05-11',
    branchName: 'Kesar Haveli Terrace',
    itemName: 'Dinner Service Dal Batch',
    category: 'Overproduction',
    weightKg: 1.8,
    estimatedLossInr: 1150,
    divertedToCompost: true,
    notes: 'Adjusted Tuesday batch size down 15%',
  },
  {
    id: 'wst-3',
    date: '2026-05-10',
    branchName: 'Malabar Spice Salon',
    itemName: 'Fresh Curry Leaf & Coconut Trim',
    category: 'Prep Trim',
    weightKg: 2.2,
    estimatedLossInr: 310,
    divertedToCompost: true,
  },
  {
    id: 'wst-4',
    date: '2026-05-10',
    branchName: 'Surya Mahal Lake Courtyard',
    itemName: 'Dessert Malpua Plate Return',
    category: 'Plate Return',
    weightKg: 0.9,
    estimatedLossInr: 680,
    divertedToCompost: false,
    notes: 'Consider offering single-piece portion',
  },
];

const DEFAULT_INCIDENTS: IncidentRecord[] = [
  {
    id: 'inc-1',
    createdAt: 'Today · 19:20',
    branchName: 'Surya Mahal Lake Courtyard',
    title: 'Tandoor station heat recovery lag (+6 min)',
    category: 'Kitchen Delay',
    severity: 'medium',
    assignedTo: 'Chef Devendra Joshi',
    status: 'investigating',
    notes: 'Rebalancing kebab firing onto secondary clay oven during peak 8 PM wave.',
  },
  {
    id: 'inc-2',
    createdAt: 'Today · 18:45',
    branchName: 'Malabar Spice Salon',
    title: 'Severe cashew allergy flagged on Table T-07',
    category: 'Guest Allergy Alert',
    severity: 'high',
    assignedTo: 'Priya Menon (Floor Lead)',
    status: 'open',
    notes: 'Dedicated allergen-free pan assigned; chef briefed directly.',
  },
  {
    id: 'inc-3',
    createdAt: 'Yesterday · 21:10',
    branchName: 'Kesar Haveli Terrace',
    title: 'Table T-04 QR stand replaced after scuff',
    category: 'POS / QR Issue',
    severity: 'low',
    assignedTo: 'Kabir Verma',
    status: 'resolved',
    notes: 'Fresh brass QR placard mounted and scan-verified.',
  },
];

const DEFAULT_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'tkt-1',
    ticketCode: 'RST-SUP-4091',
    customerName: 'Aarav Sharma',
    customerEmail: 'aarav.sharma@restora.demo',
    category: 'Dietary / Accessibility',
    subject: 'Wheelchair-accessible lakefront table for Sunday dinner',
    priority: 'priority',
    status: 'in_progress',
    createdAt: 'Today · 16:40',
    messages: [
      {
        id: 'm-1',
        sender: 'customer',
        senderName: 'Aarav Sharma',
        text: 'Hello! Can you confirm step-free access to Table T-02 at Surya Mahal for my grandmother this Sunday?',
        timestamp: 'Today · 16:40',
      },
      {
        id: 'm-2',
        sender: 'admin',
        senderName: 'RESTORA Concierge Desk',
        text: 'Confirmed — Table T-02 is on the ground lakefront terrace with ramp entry from the main courtyard. We have tagged your reservation.',
        timestamp: 'Today · 16:52',
      },
    ],
  },
  {
    id: 'tkt-2',
    ticketCode: 'RST-SUP-4084',
    customerName: 'Ananya Iyer',
    customerEmail: 'ananya.iyer@restora.demo',
    category: 'Reservation',
    subject: 'Private dining projector setup inquiry',
    priority: 'normal',
    status: 'open',
    createdAt: 'Today · 14:15',
    messages: [
      {
        id: 'm-3',
        sender: 'customer',
        senderName: 'Ananya Iyer',
        text: 'Does the Royal Alcove private dining room include a quiet acoustic setup for a 10-guest milestone toast?',
        timestamp: 'Today · 14:15',
      },
    ],
  },
];

const DEFAULT_PLATFORM_OFFERS: PlatformOfferRecord[] = [
  {
    id: 'off-1',
    code: 'RESTORA15',
    title: '15% Off Courtyard Tasting Menu',
    restaurantScope: 'All Udaipur & Jaipur Venues',
    discountLabel: '15% OFF (Demo)',
    validUntil: '30 Jun 2026',
    status: 'active',
    redemptions: 142,
  },
  {
    id: 'off-2',
    code: 'ROYALGOLD',
    title: 'Complimentary Saffron Kulfi for Gold Tier',
    restaurantScope: 'All Flagship Venues',
    discountLabel: 'Free Dessert',
    validUntil: '31 Jul 2026',
    status: 'active',
    redemptions: 89,
  },
  {
    id: 'off-3',
    code: 'WEEKDAY20',
    title: '20% Off Midweek Lunch Reservations',
    restaurantScope: 'Mumbai & Bengaluru',
    discountLabel: '20% OFF (Demo)',
    validUntil: '15 Jun 2026',
    status: 'paused',
    redemptions: 54,
  },
];

const DEFAULT_ACTIVITY: UnifiedActivityEntry[] = [
  {
    id: 'act-1',
    timestamp: 'Just now',
    portal: 'customer',
    category: 'reservation',
    actor: 'Aarav Sharma',
    title: 'Table T-02 reservation synced',
    detail: 'Surya Mahal Lake Courtyard · 4 Guests · Lakefront Courtyard',
  },
  {
    id: 'act-2',
    timestamp: '8m ago',
    portal: 'staff',
    category: 'order',
    actor: 'Riya Kapoor (Floor Staff)',
    title: 'KOT dispatched to kitchen pass',
    detail: 'Priority heritage mains queued in 6-stage KDS',
  },
  {
    id: 'act-3',
    timestamp: '22m ago',
    portal: 'owner',
    category: 'inventory',
    actor: 'Vikramaditya Singh',
    title: 'Supplier delivery verified',
    detail: 'Mewar Royal Spice Guild · Kashmiri Saffron & spices stocked',
  },
  {
    id: 'act-4',
    timestamp: '45m ago',
    portal: 'admin',
    category: 'support',
    actor: 'RESTORA Concierge Desk',
    title: 'Ticket RST-SUP-4091 updated',
    detail: 'Confirmed step-free ramp access for Table T-02',
  },
];

const DEFAULT_PURCHASE_REQUESTS: PurchaseRequestRecord[] = [
  {
    id: 'po-1',
    poNumber: 'PO-5018',
    ingredientId: 'inv-1',
    ingredientName: 'Kashmiri Mongra Saffron',
    supplierId: 'sup-1',
    supplierName: 'Mewar Royal Spice Guild',
    quantity: 3,
    unit: 'kg',
    estimatedCostInr: 14400,
    status: 'approved',
    requestedAt: 'Today · 14:10',
    notes: 'Weekend royal tasting menu buffer',
  },
  {
    id: 'po-2',
    poNumber: 'PO-5019',
    ingredientId: 'inv-2',
    ingredientName: 'Malai Paneer (Artisanal)',
    supplierId: 'sup-2',
    supplierName: 'Sahyadri Organic Dairy Farms',
    quantity: 12,
    unit: 'kg',
    estimatedCostInr: 5760,
    status: 'requested',
    requestedAt: 'Today · 16:25',
    notes: 'Evening tandoor & courtyard dinner prep',
  },
  {
    id: 'po-3',
    poNumber: 'PO-5012',
    ingredientId: 'inv-5',
    ingredientName: 'Fresh Tiger Prawns',
    supplierId: 'sup-3',
    supplierName: 'Konkan Catch Coastal Co-op',
    quantity: 8,
    unit: 'kg',
    estimatedCostInr: 9600,
    status: 'received',
    requestedAt: 'Yesterday · 11:40',
    notes: 'Verified cold-chain delivery at 07:30',
  },
];

const DEFAULT_PROPERTY_CATEGORIES: PropertyCategoryRecord[] = [
  {
    id: 'pcat-1',
    name: 'Heritage Palace & Courtyard',
    scope: 'both',
    description: 'Restored royal residences, lakefront courtyards, and architectural dining halls.',
    active: true,
  },
  {
    id: 'pcat-2',
    name: 'Oceanfront Luxury Resort',
    scope: 'hotel',
    description: 'Coastal sanctuaries with panoramic sea decks and private beach pavilions.',
    active: true,
  },
  {
    id: 'pcat-3',
    name: 'Skyline & Rooftop Fine Dining',
    scope: 'restaurant',
    description: 'Elevated terraces, tasting rooms, and twilight lounge dining concepts.',
    active: true,
  },
  {
    id: 'pcat-4',
    name: 'Botanical & Vineyard Retreat',
    scope: 'both',
    description: 'Garden pavilions and seasonal farm-to-table conservatory experiences.',
    active: true,
  },
];

const DEFAULT_MEMBERSHIP_TIER_CONFIGS: MembershipTierConfig[] = [
  {
    id: 'explorer',
    name: 'Explorer',
    minPoints: 0,
    pointsMultiplier: 1.0,
    illustrativePerks: 'Digital dining pass, standard table reservations, points accrual (demo)',
    enabled: true,
  },
  {
    id: 'silver',
    name: 'Silver',
    minPoints: 1500,
    pointsMultiplier: 1.25,
    illustrativePerks: 'Priority waitlist placement & seasonal tasting invitations (illustrative)',
    enabled: true,
  },
  {
    id: 'gold',
    name: 'Gold',
    minPoints: 4500,
    pointsMultiplier: 1.5,
    illustrativePerks: 'Complimentary welcome aperitif & preferred window seating (illustrative)',
    enabled: true,
  },
  {
    id: 'platinum',
    name: 'Platinum',
    minPoints: 9000,
    pointsMultiplier: 1.75,
    illustrativePerks: 'Dedicated concierge modifications & private salon previews (illustrative)',
    enabled: true,
  },
  {
    id: 'restora_black',
    name: 'RESTORA Black',
    minPoints: 18000,
    pointsMultiplier: 2.0,
    illustrativePerks: 'Invite-only Chef Table access & multi-property VIP lounge holds (illustrative)',
    enabled: true,
  },
];

const DEFAULT_VERIFIED_RESTAURANTS = [
  'demo-rest-surya-mahal',
  'demo-rest-amber-terrace',
  'demo-rest-marine-grand',
  'demo-rest-vagator-palms',
  'demo-rest-dakshin-mandapam',
];

function createDefaultState(): PersistedRestora3State {
  return {
    tasteProfile: DEFAULT_TASTE_PROFILE,
    recentlyViewedIds: ['demo-rest-surya-mahal', 'demo-rest-amber-terrace'],
    compareIds: ['demo-rest-surya-mahal', 'demo-rest-amber-terrace'],
    accessibility: DEFAULT_ACCESSIBILITY,
    groupPlans: DEFAULT_GROUP_PLANS,
    branches: DEFAULT_BRANCHES,
    suppliers: DEFAULT_SUPPLIERS,
    purchaseRequests: DEFAULT_PURCHASE_REQUESTS,
    guestArrivalByBookingId: {},
    propertyCategories: DEFAULT_PROPERTY_CATEGORIES,
    membershipTierConfigs: DEFAULT_MEMBERSHIP_TIER_CONFIGS,
    verifiedRestaurantIds: DEFAULT_VERIFIED_RESTAURANTS,
    hotelApprovalStatus: {},
    onboardedHotels: [],
    wasteLogs: DEFAULT_WASTE_LOGS,
    incidents: DEFAULT_INCIDENTS,
    supportTickets: DEFAULT_SUPPORT_TICKETS,
    platformOffers: DEFAULT_PLATFORM_OFFERS,
    activityTimeline: DEFAULT_ACTIVITY,
  };
}

function loadInitialState(): PersistedRestora3State {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedRestora3State>;
    const defaults = createDefaultState();
    return {
      ...defaults,
      ...parsed,
      tasteProfile: { ...defaults.tasteProfile, ...(parsed.tasteProfile ?? {}) },
      accessibility: { ...defaults.accessibility, ...(parsed.accessibility ?? {}) },
      purchaseRequests: Array.isArray(parsed.purchaseRequests)
        ? parsed.purchaseRequests
        : defaults.purchaseRequests,
      guestArrivalByBookingId: parsed.guestArrivalByBookingId ?? defaults.guestArrivalByBookingId,
      propertyCategories: Array.isArray(parsed.propertyCategories)
        ? parsed.propertyCategories
        : defaults.propertyCategories,
      membershipTierConfigs: Array.isArray(parsed.membershipTierConfigs)
        ? parsed.membershipTierConfigs
        : defaults.membershipTierConfigs,
      verifiedRestaurantIds: Array.isArray(parsed.verifiedRestaurantIds)
        ? parsed.verifiedRestaurantIds
        : defaults.verifiedRestaurantIds,
      hotelApprovalStatus: parsed.hotelApprovalStatus ?? defaults.hotelApprovalStatus,
      onboardedHotels: Array.isArray(parsed.onboardedHotels)
        ? parsed.onboardedHotels
        : defaults.onboardedHotels,
    };
  } catch {
    return createDefaultState();
  }
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

interface Restora3EcosystemContextValue {
  tasteProfile: TasteProfile;
  updateTasteProfile: (patch: Partial<TasteProfile>) => void;
  resetTasteProfile: () => void;
  recentlyViewedIds: string[];
  recordRestaurantView: (restaurantId: string) => void;
  compareIds: string[];
  toggleCompareRestaurant: (restaurantId: string) => { added: boolean; limitReached: boolean };
  clearCompare: () => void;
  accessibility: AccessibilityPreferences;
  updateAccessibility: (patch: Partial<AccessibilityPreferences>) => void;
  groupPlans: GroupDiningPlan[];
  createGroupPlan: (plan: Omit<GroupDiningPlan, 'id' | 'status'>) => GroupDiningPlan;
  voteForVenue: (planId: string, restaurantId: string) => void;
  markGroupPlanBooked: (planId: string, bookingCode: string) => void;
  branches: BranchRecord[];
  updateBranchStatus: (branchId: string, status: BranchRecord['status']) => void;
  addBranch: (branch: Omit<BranchRecord, 'id'>) => void;
  suppliers: SupplierRecord[];
  addSupplier: (supplier: Omit<SupplierRecord, 'id'>) => void;
  createRestockOrder: (supplierId: string, itemSummary: string) => void;
  purchaseRequests: PurchaseRequestRecord[];
  createPurchaseRequest: (
    payload: Omit<PurchaseRequestRecord, 'id' | 'poNumber' | 'status' | 'requestedAt'>
  ) => PurchaseRequestRecord;
  updatePurchaseRequestStatus: (requestId: string, status: PurchaseRequestStatus) => void;
  guestArrivalByBookingId: Record<string, GuestArrivalStatus>;
  updateGuestArrivalStatus: (bookingId: string, guestName: string, status: GuestArrivalStatus) => void;
  propertyCategories: PropertyCategoryRecord[];
  addPropertyCategory: (payload: Omit<PropertyCategoryRecord, 'id' | 'active'>) => void;
  togglePropertyCategory: (categoryId: string) => void;
  membershipTierConfigs: MembershipTierConfig[];
  updateMembershipTierConfig: (
    tierId: MembershipTierConfig['id'],
    patch: Partial<Pick<MembershipTierConfig, 'minPoints' | 'pointsMultiplier' | 'enabled'>>
  ) => void;
  verifiedRestaurantIds: string[];
  toggleRestaurantVerification: (restaurantId: string, restaurantName: string) => void;
  hotelApprovalStatus: Record<string, 'approved' | 'pending' | 'suspended'>;
  updateHotelApprovalStatus: (
    hotelId: string,
    hotelName: string,
    status: 'approved' | 'pending' | 'suspended'
  ) => void;
  onboardedHotels: OnboardedHotelRecord[];
  addOnboardedHotel: (
    payload: Omit<OnboardedHotelRecord, 'id' | 'status' | 'submittedAt'>
  ) => OnboardedHotelRecord;
  wasteLogs: FoodWasteEntry[];
  addWasteLog: (entry: Omit<FoodWasteEntry, 'id'>) => void;
  incidents: IncidentRecord[];
  reportIncident: (
    incident: Omit<IncidentRecord, 'id' | 'createdAt' | 'status'>
  ) => IncidentRecord;
  updateIncidentStatus: (incidentId: string, status: IncidentRecord['status']) => void;
  supportTickets: SupportTicket[];
  createSupportTicket: (payload: {
    customerName: string;
    customerEmail: string;
    category: SupportTicket['category'];
    subject: string;
    message: string;
    priority: SupportTicket['priority'];
  }) => SupportTicket;
  replyToSupportTicket: (
    ticketId: string,
    sender: 'customer' | 'admin',
    senderName: string,
    text: string
  ) => void;
  updateSupportTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  platformOffers: PlatformOfferRecord[];
  createPlatformOffer: (offer: Omit<PlatformOfferRecord, 'id' | 'redemptions'>) => void;
  togglePlatformOfferStatus: (offerId: string) => void;
  activityTimeline: UnifiedActivityEntry[];
  logActivity: (
    entry: Omit<UnifiedActivityEntry, 'id' | 'timestamp'>
  ) => void;
}

const Restora3EcosystemContext = createContext<Restora3EcosystemContextValue | null>(null);

export const Restora3EcosystemProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedRestora3State>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [state]);

  // Apply real live Accessibility classes onto document.documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('restora-high-contrast', state.accessibility.highContrast);
    root.classList.toggle('restora-large-text', state.accessibility.largeText);
    root.classList.toggle('restora-reduced-motion', state.accessibility.reducedMotion);
  }, [state.accessibility]);

  const appendActivity = (
    prev: UnifiedActivityEntry[],
    entry: Omit<UnifiedActivityEntry, 'id' | 'timestamp'>
  ): UnifiedActivityEntry[] => {
    const item: UnifiedActivityEntry = {
      ...entry,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: `Today · ${formatNowTime()}`,
    };
    return [item, ...prev].slice(0, 60);
  };

  const logActivity = useCallback(
    (entry: Omit<UnifiedActivityEntry, 'id' | 'timestamp'>) => {
      setState((prev) => ({
        ...prev,
        activityTimeline: appendActivity(prev.activityTimeline, entry),
      }));
    },
    []
  );

  const updateTasteProfile = useCallback((patch: Partial<TasteProfile>) => {
    setState((prev) => ({
      ...prev,
      tasteProfile: { ...prev.tasteProfile, ...patch },
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'customer',
        category: 'governance',
        actor: 'Diner Profile',
        title: 'AI Taste Profile updated',
        detail: `Preferences synced (${patch.ambience ?? prev.tasteProfile.ambience} ambience · ${patch.spicePreference ?? prev.tasteProfile.spicePreference} spice)`,
      }),
    }));
  }, []);

  const resetTasteProfile = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tasteProfile: { ...DEFAULT_TASTE_PROFILE },
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'customer',
        category: 'governance',
        actor: 'Diner Profile',
        title: 'Taste Profile reset to defaults',
        detail: 'Voluntary dining preferences restored to default RESTORA selections.',
      }),
    }));
  }, []);

  const recordRestaurantView = useCallback((restaurantId: string) => {
    setState((prev) => {
      const next = [restaurantId, ...prev.recentlyViewedIds.filter((id) => id !== restaurantId)].slice(
        0,
        6
      );
      return { ...prev, recentlyViewedIds: next };
    });
  }, []);

  const toggleCompareRestaurant = useCallback(
    (restaurantId: string): { added: boolean; limitReached: boolean } => {
      let outcome = { added: false, limitReached: false };
      setState((prev) => {
        if (prev.compareIds.includes(restaurantId)) {
          outcome = { added: false, limitReached: false };
          return {
            ...prev,
            compareIds: prev.compareIds.filter((id) => id !== restaurantId),
          };
        }
        if (prev.compareIds.length >= 3) {
          outcome = { added: false, limitReached: true };
          return prev;
        }
        outcome = { added: true, limitReached: false };
        return {
          ...prev,
          compareIds: [...prev.compareIds, restaurantId],
        };
      });
      return outcome;
    },
    []
  );

  const clearCompare = useCallback(() => {
    setState((prev) => ({ ...prev, compareIds: [] }));
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilityPreferences>) => {
    setState((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  }, []);

  const createGroupPlan = useCallback(
    (plan: Omit<GroupDiningPlan, 'id' | 'status'>): GroupDiningPlan => {
      const created: GroupDiningPlan = {
        ...plan,
        id: `grp-${Date.now()}`,
        status: 'voting',
      };
      setState((prev) => ({
        ...prev,
        groupPlans: [created, ...prev.groupPlans],
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'customer',
          category: 'reservation',
          actor: created.hostName,
          title: `Group Dining Plan created: ${created.title}`,
          detail: `${created.guestCount} guests on ${created.date} at ${created.time}`,
        }),
      }));
      return created;
    },
    []
  );

  const voteForVenue = useCallback((planId: string, restaurantId: string) => {
    setState((prev) => ({
      ...prev,
      groupPlans: prev.groupPlans.map((plan) =>
        plan.id === planId
          ? {
              ...plan,
              candidates: plan.candidates.map((c) =>
                c.restaurantId === restaurantId ? { ...c, votes: c.votes + 1 } : c
              ),
            }
          : plan
      ),
    }));
  }, []);

  const markGroupPlanBooked = useCallback((planId: string, bookingCode: string) => {
    setState((prev) => ({
      ...prev,
      groupPlans: prev.groupPlans.map((plan) =>
        plan.id === planId
          ? { ...plan, status: 'booked', linkedBookingCode: bookingCode }
          : plan
      ),
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'customer',
        category: 'reservation',
        actor: 'Group Planner',
        title: `Group Plan converted to Booking ${bookingCode}`,
        detail: 'Table reservation synced to My Bookings and Staff floor queue.',
      }),
    }));
  }, []);

  const updateBranchStatus = useCallback(
    (branchId: string, status: BranchRecord['status']) => {
      setState((prev) => {
        const target = prev.branches.find((b) => b.id === branchId);
        return {
          ...prev,
          branches: prev.branches.map((b) => (b.id === branchId ? { ...b, status } : b)),
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: 'owner',
            category: 'governance',
            actor: 'Multi-Branch Control',
            title: `${target?.name ?? 'Branch'} marked ${status}`,
            detail: `Live branch status updated across Owner & Admin portals.`,
          }),
        };
      });
    },
    []
  );

  const addBranch = useCallback((branch: Omit<BranchRecord, 'id'>) => {
    const created: BranchRecord = { ...branch, id: `br-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      branches: [...prev.branches, created],
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'owner',
        category: 'governance',
        actor: 'Owner Command Center',
        title: `New branch registered: ${created.name}`,
        detail: `${created.city} · ${created.totalTables} tables · Manager: ${created.managerName}`,
      }),
    }));
  }, []);

  const addSupplier = useCallback((supplier: Omit<SupplierRecord, 'id'>) => {
    const created: SupplierRecord = { ...supplier, id: `sup-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      suppliers: [created, ...prev.suppliers],
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'owner',
        category: 'inventory',
        actor: 'Procurement Desk',
        title: `Supplier added: ${created.name}`,
        detail: `${created.category} · ${created.city}`,
      }),
    }));
  }, []);

  const createRestockOrder = useCallback((supplierId: string, itemSummary: string) => {
    setState((prev) => {
      const supplier = prev.suppliers.find((s) => s.id === supplierId);
      const note = `PO dispatched (${formatNowTime()}): ${itemSummary}`;
      return {
        ...prev,
        suppliers: prev.suppliers.map((s) =>
          s.id === supplierId ? { ...s, lastOrderNote: note } : s
        ),
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'owner',
          category: 'inventory',
          actor: 'Smart Inventory',
          title: `Purchase order sent to ${supplier?.name ?? 'Supplier'}`,
          detail: itemSummary,
        }),
      };
    });
  }, []);

  const addWasteLog = useCallback((entry: Omit<FoodWasteEntry, 'id'>) => {
    const created: FoodWasteEntry = { ...entry, id: `wst-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      wasteLogs: [created, ...prev.wasteLogs],
      activityTimeline: appendActivity(prev.activityTimeline, {
        portal: 'owner',
        category: 'inventory',
        actor: 'Sustainability Tracker',
        title: `Logged ${created.weightKg} kg (${created.category})`,
        detail: `${created.itemName} at ${created.branchName}`,
      }),
    }));
  }, []);

  const reportIncident = useCallback(
    (incident: Omit<IncidentRecord, 'id' | 'createdAt' | 'status'>): IncidentRecord => {
      const created: IncidentRecord = {
        ...incident,
        id: `inc-${Date.now()}`,
        createdAt: `Today · ${formatNowTime()}`,
        status: 'open',
      };
      setState((prev) => ({
        ...prev,
        incidents: [created, ...prev.incidents],
        branches: prev.branches.map((b) =>
          b.name === created.branchName ? { ...b, openIncidents: b.openIncidents + 1 } : b
        ),
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'staff',
          category: 'incident',
          actor: created.assignedTo,
          title: `Incident reported: ${created.title}`,
          detail: `${created.branchName} · ${created.severity.toUpperCase()} severity`,
        }),
      }));
      return created;
    },
    []
  );

  const updateIncidentStatus = useCallback(
    (incidentId: string, status: IncidentRecord['status']) => {
      setState((prev) => {
        const target = prev.incidents.find((i) => i.id === incidentId);
        const wasResolved = target?.status === 'resolved';
        const nowResolved = status === 'resolved';
        return {
          ...prev,
          incidents: prev.incidents.map((i) => (i.id === incidentId ? { ...i, status } : i)),
          branches:
            target && wasResolved !== nowResolved
              ? prev.branches.map((b) =>
                  b.name === target.branchName
                    ? {
                        ...b,
                        openIncidents: Math.max(0, b.openIncidents + (nowResolved ? -1 : 1)),
                      }
                    : b
                )
              : prev.branches,
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: 'owner',
            category: 'incident',
            actor: 'Operations Lead',
            title: `Incident marked ${status}: ${target?.title ?? incidentId}`,
            detail: target?.branchName ?? 'Active branch',
          }),
        };
      });
    },
    []
  );

  const createSupportTicket = useCallback(
    (payload: {
      customerName: string;
      customerEmail: string;
      category: SupportTicket['category'];
      subject: string;
      message: string;
      priority: SupportTicket['priority'];
    }): SupportTicket => {
      const num = 4100 + Math.floor(Math.random() * 890);
      const nowLabel = `Today · ${formatNowTime()}`;
      const created: SupportTicket = {
        id: `tkt-${Date.now()}`,
        ticketCode: `RST-SUP-${num}`,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        category: payload.category,
        subject: payload.subject,
        priority: payload.priority,
        status: 'open',
        createdAt: nowLabel,
        messages: [
          {
            id: `msg-${Date.now()}`,
            sender: 'customer',
            senderName: payload.customerName,
            text: payload.message,
            timestamp: nowLabel,
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        supportTickets: [created, ...prev.supportTickets],
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'customer',
          category: 'support',
          actor: created.customerName,
          title: `Support ticket ${created.ticketCode} opened`,
          detail: `${created.category}: ${created.subject}`,
        }),
      }));
      return created;
    },
    []
  );

  const replyToSupportTicket = useCallback(
    (
      ticketId: string,
      sender: 'customer' | 'admin',
      senderName: string,
      text: string
    ) => {
      const nowLabel = `Today · ${formatNowTime()}`;
      setState((prev) => {
        const target = prev.supportTickets.find((t) => t.id === ticketId);
        return {
          ...prev,
          supportTickets: prev.supportTickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: sender === 'admin' && t.status === 'open' ? 'in_progress' : t.status,
                  messages: [
                    ...t.messages,
                    {
                      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      sender,
                      senderName,
                      text,
                      timestamp: nowLabel,
                    },
                  ],
                }
              : t
          ),
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: sender === 'admin' ? 'admin' : 'customer',
            category: 'support',
            actor: senderName,
            title: `Replied on ${target?.ticketCode ?? 'ticket'}`,
            detail: text.slice(0, 90),
          }),
        };
      });
    },
    []
  );

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicket['status']) => {
      setState((prev) => {
        const target = prev.supportTickets.find((t) => t.id === ticketId);
        return {
          ...prev,
          supportTickets: prev.supportTickets.map((t) =>
            t.id === ticketId ? { ...t, status } : t
          ),
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: 'admin',
            category: 'support',
            actor: 'Admin Support Desk',
            title: `Ticket ${target?.ticketCode ?? ''} marked ${status.replace('_', ' ')}`,
            detail: target?.subject ?? '',
          }),
        };
      });
    },
    []
  );

  const createPlatformOffer = useCallback(
    (offer: Omit<PlatformOfferRecord, 'id' | 'redemptions'>) => {
      const created: PlatformOfferRecord = {
        ...offer,
        id: `off-${Date.now()}`,
        redemptions: 0,
      };
      setState((prev) => ({
        ...prev,
        platformOffers: [created, ...prev.platformOffers],
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'owner',
          category: 'governance',
          actor: 'Offers Manager',
          title: `Dining offer created: ${created.code}`,
          detail: `${created.title} (${created.discountLabel})`,
        }),
      }));
    },
    []
  );

  const togglePlatformOfferStatus = useCallback((offerId: string) => {
    setState((prev) => {
      const target = prev.platformOffers.find((o) => o.id === offerId);
      const nextStatus: PlatformOfferRecord['status'] =
        target?.status === 'active' ? 'paused' : 'active';
      return {
        ...prev,
        platformOffers: prev.platformOffers.map((o) =>
          o.id === offerId ? { ...o, status: nextStatus } : o
        ),
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'admin',
          category: 'governance',
          actor: 'Offer Governance',
          title: `Offer ${target?.code ?? ''} ${nextStatus}`,
          detail: target?.title ?? '',
        }),
      };
    });
  }, []);

  const createPurchaseRequest = useCallback(
    (
      payload: Omit<PurchaseRequestRecord, 'id' | 'poNumber' | 'status' | 'requestedAt'>
    ): PurchaseRequestRecord => {
      const poNum = `PO-${5020 + Math.floor(Math.random() * 900)}`;
      const created: PurchaseRequestRecord = {
        ...payload,
        id: `po-${Date.now()}`,
        poNumber: poNum,
        status: 'requested',
        requestedAt: `Today · ${formatNowTime()}`,
      };
      setState((prev) => ({
        ...prev,
        purchaseRequests: [created, ...prev.purchaseRequests],
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'owner',
          category: 'inventory',
          actor: 'Procurement Desk',
          title: `Purchase Request ${created.poNumber} created`,
          detail: `${created.quantity} ${created.unit} ${created.ingredientName} via ${created.supplierName}`,
        }),
      }));
      return created;
    },
    []
  );

  const updatePurchaseRequestStatus = useCallback(
    (requestId: string, status: PurchaseRequestStatus) => {
      setState((prev) => {
        const target = prev.purchaseRequests.find((p) => p.id === requestId);
        return {
          ...prev,
          purchaseRequests: prev.purchaseRequests.map((p) =>
            p.id === requestId ? { ...p, status } : p
          ),
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: 'owner',
            category: 'inventory',
            actor: 'Procurement Desk',
            title: `${target?.poNumber ?? 'PO'} marked ${status}`,
            detail: target
              ? `${target.ingredientName} (${target.quantity} ${target.unit})`
              : 'Purchase request updated',
          }),
        };
      });
    },
    []
  );

  const updateGuestArrivalStatus = useCallback(
    (bookingId: string, guestName: string, status: GuestArrivalStatus) => {
      setState((prev) => ({
        ...prev,
        guestArrivalByBookingId: {
          ...prev.guestArrivalByBookingId,
          [bookingId]: status,
        },
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'staff',
          category: 'reservation',
          actor: 'Floor Host Desk',
          title: `Guest arrival updated: ${guestName}`,
          detail: `Status set to ${status.replace('_', ' ')} across shared floor state.`,
        }),
      }));
    },
    []
  );

  const addPropertyCategory = useCallback(
    (payload: Omit<PropertyCategoryRecord, 'id' | 'active'>) => {
      const created: PropertyCategoryRecord = {
        ...payload,
        id: `pcat-${Date.now()}`,
        active: true,
      };
      setState((prev) => ({
        ...prev,
        propertyCategories: [created, ...prev.propertyCategories],
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'admin',
          category: 'governance',
          actor: 'Admin Network Center',
          title: `Property category added: ${created.name}`,
          detail: `Scope: ${created.scope}`,
        }),
      }));
    },
    []
  );

  const togglePropertyCategory = useCallback((categoryId: string) => {
    setState((prev) => ({
      ...prev,
      propertyCategories: prev.propertyCategories.map((c) =>
        c.id === categoryId ? { ...c, active: !c.active } : c
      ),
    }));
  }, []);

  const updateMembershipTierConfig = useCallback(
    (
      tierId: MembershipTierConfig['id'],
      patch: Partial<Pick<MembershipTierConfig, 'minPoints' | 'pointsMultiplier' | 'enabled'>>
    ) => {
      setState((prev) => ({
        ...prev,
        membershipTierConfigs: prev.membershipTierConfigs.map((tier) =>
          tier.id === tierId ? { ...tier, ...patch } : tier
        ),
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'admin',
          category: 'governance',
          actor: 'Membership Governance',
          title: `Updated ${tierId.replace('_', ' ')} tier demo rules`,
          detail: 'Illustrative demo threshold & points multiplier saved locally.',
        }),
      }));
    },
    []
  );

  const toggleRestaurantVerification = useCallback(
    (restaurantId: string, restaurantName: string) => {
      setState((prev) => {
        const exists = prev.verifiedRestaurantIds.includes(restaurantId);
        const nextIds = exists
          ? prev.verifiedRestaurantIds.filter((id) => id !== restaurantId)
          : [...prev.verifiedRestaurantIds, restaurantId];
        return {
          ...prev,
          verifiedRestaurantIds: nextIds,
          activityTimeline: appendActivity(prev.activityTimeline, {
            portal: 'admin',
            category: 'governance',
            actor: 'Compliance Desk',
            title: `${restaurantName} ${exists ? 'verification paused' : 'verified'}`,
            detail: exists
              ? 'Removed verified dining badge pending document refresh.'
              : 'FSSAI & dining venue verification badge activated.',
          }),
        };
      });
    },
    []
  );

  const updateHotelApprovalStatus = useCallback(
    (hotelId: string, hotelName: string, status: 'approved' | 'pending' | 'suspended') => {
      setState((prev) => ({
        ...prev,
        hotelApprovalStatus: { ...prev.hotelApprovalStatus, [hotelId]: status },
        onboardedHotels: prev.onboardedHotels.map((h) =>
          h.id === hotelId ? { ...h, status } : h
        ),
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'admin',
          category: 'governance',
          actor: 'Property Approvals',
          title: `${hotelName} marked ${status}`,
          detail: 'Hospitality network approval status synced locally.',
        }),
      }));
    },
    []
  );

  const addOnboardedHotel = useCallback(
    (
      payload: Omit<OnboardedHotelRecord, 'id' | 'status' | 'submittedAt'>
    ): OnboardedHotelRecord => {
      const created: OnboardedHotelRecord = {
        ...payload,
        id: `hotel-onb-${Date.now()}`,
        status: 'pending',
        submittedAt: `Today · ${formatNowTime()}`,
      };
      setState((prev) => ({
        ...prev,
        onboardedHotels: [created, ...prev.onboardedHotels],
        hotelApprovalStatus: { ...prev.hotelApprovalStatus, [created.id]: 'pending' },
        activityTimeline: appendActivity(prev.activityTimeline, {
          portal: 'admin',
          category: 'governance',
          actor: 'Onboarding Desk',
          title: `Property submitted: ${created.name}`,
          detail: `${created.city} · ${created.category} · Restaurant: ${created.linkedRestaurantName}`,
        }),
      }));
      return created;
    },
    []
  );

  return (
    <Restora3EcosystemContext.Provider
      value={{
        tasteProfile: state.tasteProfile,
        updateTasteProfile,
        resetTasteProfile,
        recentlyViewedIds: state.recentlyViewedIds,
        recordRestaurantView,
        compareIds: state.compareIds,
        toggleCompareRestaurant,
        clearCompare,
        accessibility: state.accessibility,
        updateAccessibility,
        groupPlans: state.groupPlans,
        createGroupPlan,
        voteForVenue,
        markGroupPlanBooked,
        branches: state.branches,
        updateBranchStatus,
        addBranch,
        suppliers: state.suppliers,
        addSupplier,
        createRestockOrder,
        purchaseRequests: state.purchaseRequests,
        createPurchaseRequest,
        updatePurchaseRequestStatus,
        guestArrivalByBookingId: state.guestArrivalByBookingId,
        updateGuestArrivalStatus,
        propertyCategories: state.propertyCategories,
        addPropertyCategory,
        togglePropertyCategory,
        membershipTierConfigs: state.membershipTierConfigs,
        updateMembershipTierConfig,
        verifiedRestaurantIds: state.verifiedRestaurantIds,
        toggleRestaurantVerification,
        hotelApprovalStatus: state.hotelApprovalStatus,
        updateHotelApprovalStatus,
        onboardedHotels: state.onboardedHotels,
        addOnboardedHotel,
        wasteLogs: state.wasteLogs,
        addWasteLog,
        incidents: state.incidents,
        reportIncident,
        updateIncidentStatus,
        supportTickets: state.supportTickets,
        createSupportTicket,
        replyToSupportTicket,
        updateSupportTicketStatus,
        platformOffers: state.platformOffers,
        createPlatformOffer,
        togglePlatformOfferStatus,
        activityTimeline: state.activityTimeline,
        logActivity,
      }}
    >
      {children}
    </Restora3EcosystemContext.Provider>
  );
};

export function useRestora3Ecosystem(): Restora3EcosystemContextValue {
  const ctx = useContext(Restora3EcosystemContext);
  if (!ctx) {
    throw new Error('useRestora3Ecosystem must be used inside Restora3EcosystemProvider');
  }
  return ctx;
}

export type { ActivityPortal, BranchRecord, FoodWasteEntry, TasteProfile, UnifiedActivityEntry, WasteCategory };
