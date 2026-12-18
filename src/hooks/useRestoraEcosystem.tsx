import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
import { RESTAURANT_MEDIA } from '../config/media';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { dynamicBackendSync, isUuid, resolveOperatorRestaurantId } from '../services/dynamicBackendSync';
import { useAuth } from './useAuth';
import {
  calculateBillTotals,
  canRedeemReward,
  computeEstimatedWaitMinutes,
  computeMembershipTier,
  computeRewardExpiryBreakdown,
  deriveBillPaymentStatus,
  deriveInventoryStatus,
  getNextWaitlistStatus,
  splitAmountEqually,
  splitByAssignedItems,
  type BillLineItem,
  type BillPaymentStatus,
  type InventoryStatus,
  type MembershipTier,
  type RewardExpiryTranche,
  type SplitBillMode,
  type TierProgress,
  type WaitlistStatus,
} from '../services/ecosystem/ecosystemRules';

// ============================================================================
// SHARED ECOSYSTEM DATA MODELS
// ============================================================================
export interface RewardCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  pointsCost: number;
  code: string;
  category: 'voucher' | 'birthday' | 'dining_offer' | 'experience';
  validUntil: string;
  minTier: MembershipTier;
  terms: string;
  restaurantScope: string;
}

export interface RewardHistoryEntry {
  id: string;
  type: 'earned' | 'redeemed' | 'bonus';
  title: string;
  pointsDelta: number;
  date: string;
  venue?: string;
  voucherCode?: string;
}

export interface WaitlistEntry {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  preferredSeating: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  status: WaitlistStatus;
  joinedAt: string;
  requestedDate?: string;
  requestedTime?: string;
  alternativeTimes?: string[];
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Spices & Dry' | 'Dairy & Cheese' | 'Fresh Produce' | 'Meats & Seafood' | 'Beverages';
  quantity: number;
  unit: 'kg' | 'L' | 'pcs' | 'packs';
  minimumStock: number;
  purchasePriceInr: number;
  supplier: string;
  lastUpdated: string;
  status: InventoryStatus;
}

export interface StockMovementRecord {
  id: string;
  itemId: string;
  itemName: string;
  type: 'stock_in' | 'stock_out';
  quantityDelta: number;
  unit: string;
  note: string;
  timestamp: string;
}

export type StaffCommandRole =
  | 'Restaurant Manager'
  | 'Waiter'
  | 'Cashier'
  | 'Kitchen Staff'
  | 'Receptionist';

export type AttendanceStatus = 'Present' | 'On Break' | 'Off Duty' | 'Late';

export interface StaffProfile {
  id: string;
  name: string;
  role: StaffCommandRole;
  email: string;
  phone: string;
  shift: string;
  shiftDays: string[];
  attendanceStatus: AttendanceStatus;
  workloadPercent: number;
  performanceScore: number;
  assignedZone: string;
}

export interface StaffTask {
  id: string;
  staffId: string;
  staffName: string;
  title: string;
  area: string;
  priority: 'Normal' | 'High' | 'Urgent';
  dueTime: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface BillParticipant {
  id: string;
  name: string;
  amountInr: number;
  paid: boolean;
  paymentMethod?: 'UPI (Simulated)' | 'Card (Simulated)' | 'Cash (Simulated)';
}

export interface SmartBill {
  id: string;
  billNumber: string;
  orderId?: string;
  restaurantName: string;
  tableNumber: string;
  section: string;
  createdAt: string;
  items: BillLineItem[];
  taxRate: number;
  serviceChargeRate: number;
  discountInr: number;
  splitMode: SplitBillMode;
  participants: BillParticipant[];
  paymentStatus: BillPaymentStatus;
  isCancelled?: boolean;
}

export type EventOccasion =
  | 'Birthday Celebration'
  | 'Anniversary'
  | 'Family Gathering'
  | 'Corporate Dinner'
  | 'Private Dining'
  | 'Special Celebration';

export interface PrivateEventBooking {
  id: string;
  referenceCode: string;
  restaurantId: string;
  restaurantName: string;
  occasion: EventOccasion;
  guestName: string;
  guestEmail: string;
  guestCount: number;
  date: string;
  time: string;
  seatingPreference: string;
  decorationPreference: string;
  specialRequirements: string;
  estimatedPackageInr: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface VerifiedReview {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string;
  authorName: string;
  reservationId: string;
  bookingCode: string;
  rating: number;
  foodRating: number;
  serviceRating: number;
  ambienceRating: number;
  comment: string;
  photos: string[];
  helpfulCount: number;
  helpfulVoted?: boolean;
  reportCount?: number;
  moderationStatus?: 'approved' | 'flagged' | 'hidden';
  isVisible?: boolean;
  date: string;
  ownerReply?: {
    text: string;
    repliedAt: string;
  };
}

// ============================================================================
// SEED DATA (DETERMINISTIC, RICH, REALISTIC)
// ============================================================================
export const REWARD_CATALOG: RewardCatalogItem[] = [
  {
    id: 'rew-explorer-elixir',
    title: 'Welcome Artisanal Mocktail Pair',
    subtitle: 'Two signature saffron-citrus or hibiscus zero-proof elixirs at arrival.',
    pointsCost: 300,
    code: 'RESTORA-EXPLORE-300',
    category: 'voucher',
    validUntil: '31 Dec 2027',
    minTier: 'Explorer',
    terms: 'Illustrative demo benefit. Redeemable once per table booking across participating venues.',
    restaurantScope: 'All Partner Venues',
  },
  {
    id: 'rew-kesar-welcome',
    title: 'Complimentary Royal Dessert Tasting',
    subtitle: 'Chef’s Shahi Tukda & Saffron Kulfi flight for two guests.',
    pointsCost: 600,
    code: 'RESTORA-ROYAL-600',
    category: 'voucher',
    validUntil: '31 Dec 2027',
    minTier: 'Silver',
    terms: 'Illustrative demo benefit. Valid on dine-in reservations of 2 or more guests.',
    restaurantScope: 'All Partner Venues',
  },
  {
    id: 'rew-dining-credit-1000',
    title: '₹1,000 Fine Dining Credit',
    subtitle: 'Instant table bill credit applied on evening dinner bookings.',
    pointsCost: 1200,
    code: 'RESTORA-DINING-1K',
    category: 'dining_offer',
    validUntil: '31 Dec 2027',
    minTier: 'Gold',
    terms: 'Illustrative demo benefit. Applicable on bills above ₹3,000.',
    restaurantScope: 'Udaipur · Jaipur · Mumbai · Delhi · Goa',
  },
  {
    id: 'rew-birthday-feast',
    title: 'Birthday Celebration Privilege',
    subtitle: 'Complimentary handcrafted celebration cake & candlelight lakefront table priority.',
    pointsCost: 450,
    code: 'RESTORA-BDAY-VIP',
    category: 'birthday',
    validUntil: 'Birthday Month',
    minTier: 'Silver',
    terms: 'Illustrative demo benefit. Redeemable during your birthday month with advance reservation.',
    restaurantScope: 'Surya Mahal & Partner Heritage Venues',
  },
  {
    id: 'rew-chef-table',
    title: 'Chef’s Counter 7-Course Pairing',
    subtitle: 'Reserved priority seats at the open-fire sigri tasting counter.',
    pointsCost: 2400,
    code: 'RESTORA-CHEF-2400',
    category: 'experience',
    validUntil: '30 Jun 2027',
    minTier: 'Platinum',
    terms: 'Illustrative demo benefit. Includes artisanal botanical pairings for two guests.',
    restaurantScope: 'Surya Mahal · Amber Terrace · Colaba Brass',
  },
  {
    id: 'rew-black-salon',
    title: 'RESTORA Black Private Salon Evening',
    subtitle: 'Private chef-hosted 9-course salon tasting with chauffeured hotel arrival.',
    pointsCost: 4000,
    code: 'RESTORA-BLACK-4000',
    category: 'experience',
    validUntil: '31 Dec 2027',
    minTier: 'RESTORA Black',
    terms: 'Illustrative demo benefit for RESTORA Black members. Subject to venue availability.',
    restaurantScope: 'Flagship Luxury Hotel Properties',
  },
];

const SEED_REWARD_HISTORY: RewardHistoryEntry[] = [
  {
    id: 'rh-1',
    type: 'earned',
    title: 'Dinner at Surya Mahal Lake Courtyard (Table R-01)',
    pointsDelta: 680,
    date: '06 Dec 2026',
    venue: 'Surya Mahal Lake Courtyard',
  },
  {
    id: 'rh-2',
    type: 'earned',
    title: 'Verified Dining Review Bonus',
    pointsDelta: 250,
    date: '04 Dec 2026',
    venue: 'Amber Terrace & Haveli Grill',
  },
  {
    id: 'rh-3',
    type: 'redeemed',
    title: 'Complimentary Royal Dessert Tasting',
    pointsDelta: -600,
    date: '29 Nov 2026',
    voucherCode: 'RESTORA-ROYAL-600',
  },
  {
    id: 'rh-4',
    type: 'bonus',
    title: 'Gold Tier Welcome Milestone Bonus',
    pointsDelta: 500,
    date: '18 Nov 2026',
  },
];

const SEED_WAITLIST: WaitlistEntry[] = [
  {
    id: 'wl-1',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    customerId: 'cust-1',
    guestName: 'Ananya Sharma',
    guestPhone: '+91 98204 11220',
    partySize: 4,
    preferredSeating: 'Lakeview Window',
    queuePosition: 2,
    estimatedWaitMinutes: 22,
    status: 'waiting',
    joinedAt: '19:20',
    requestedDate: '2026-12-12',
    requestedTime: '20:00',
    alternativeTimes: ['19:30', '21:15'],
    notes: 'Celebrating parents’ anniversary if lakeside canopy opens.',
  },
  {
    id: 'wl-2',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    customerId: 'cust-2',
    guestName: 'Siddharth Malhotra',
    guestPhone: '+91 98110 44901',
    partySize: 2,
    preferredSeating: 'Rooftop Terrace',
    queuePosition: 1,
    estimatedWaitMinutes: 9,
    status: 'almost_ready',
    joinedAt: '19:08',
    notes: 'Quiet corner table preferred.',
  },
  {
    id: 'wl-3',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    customerId: 'cust-3',
    guestName: 'Meera & Kabir Nair',
    guestPhone: '+91 98450 22881',
    partySize: 6,
    preferredSeating: 'Garden Courtyard',
    queuePosition: 3,
    estimatedWaitMinutes: 35,
    status: 'joined',
    joinedAt: '19:28',
  },
];

const SEED_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Kashmiri Mongra Saffron',
    category: 'Spices & Dry',
    quantity: 2,
    unit: 'packs',
    minimumStock: 4,
    purchasePriceInr: 1850,
    supplier: 'Pampore Heritage Spices',
    lastUpdated: 'Today, 17:45',
    status: 'low_stock',
  },
  {
    id: 'inv-2',
    name: 'Mathania Whole Red Chillies',
    category: 'Spices & Dry',
    quantity: 14,
    unit: 'kg',
    minimumStock: 5,
    purchasePriceInr: 460,
    supplier: 'Jodhpur Spice Guild',
    lastUpdated: 'Today, 16:10',
    status: 'in_stock',
  },
  {
    id: 'inv-3',
    name: 'Artisanal Malai Paneer',
    category: 'Dairy & Cheese',
    quantity: 18,
    unit: 'kg',
    minimumStock: 8,
    purchasePriceInr: 390,
    supplier: 'Mewar Fresh Creamery',
    lastUpdated: 'Today, 15:30',
    status: 'in_stock',
  },
  {
    id: 'inv-4',
    name: 'Churned White Makhan Butter',
    category: 'Dairy & Cheese',
    quantity: 3,
    unit: 'kg',
    minimumStock: 6,
    purchasePriceInr: 580,
    supplier: 'Mewar Fresh Creamery',
    lastUpdated: 'Today, 18:10',
    status: 'low_stock',
  },
  {
    id: 'inv-5',
    name: 'Fresh Konkan Silver Pomfret',
    category: 'Meats & Seafood',
    quantity: 0,
    unit: 'kg',
    minimumStock: 6,
    purchasePriceInr: 1120,
    supplier: 'West Coast Cold Chain',
    lastUpdated: 'Today, 18:40',
    status: 'out_of_stock',
  },
  {
    id: 'inv-6',
    name: 'Slow-Braise Royal Lamb Cuts',
    category: 'Meats & Seafood',
    quantity: 16,
    unit: 'kg',
    minimumStock: 8,
    purchasePriceInr: 790,
    supplier: 'Udaipur Prime Meats',
    lastUpdated: 'Today, 14:20',
    status: 'in_stock',
  },
  {
    id: 'inv-7',
    name: 'Heirloom Organic Tomatoes',
    category: 'Fresh Produce',
    quantity: 28,
    unit: 'kg',
    minimumStock: 12,
    purchasePriceInr: 85,
    supplier: 'Aravalli Organic Farms',
    lastUpdated: 'Today, 11:00',
    status: 'in_stock',
  },
  {
    id: 'inv-8',
    name: 'Rosewater & Pistachio Syrup',
    category: 'Beverages',
    quantity: 5,
    unit: 'L',
    minimumStock: 5,
    purchasePriceInr: 640,
    supplier: 'Pushkar Botanicals',
    lastUpdated: 'Today, 17:05',
    status: 'low_stock',
  },
];

const SEED_STOCK_LOGS: StockMovementRecord[] = [
  {
    id: 'sml-1',
    itemId: 'inv-5',
    itemName: 'Fresh Konkan Silver Pomfret',
    type: 'stock_out',
    quantityDelta: -4,
    unit: 'kg',
    note: 'Evening coastal grill tasting prep',
    timestamp: 'Today, 18:40',
  },
  {
    id: 'sml-2',
    itemId: 'inv-3',
    itemName: 'Artisanal Malai Paneer',
    type: 'stock_in',
    quantityDelta: 12,
    unit: 'kg',
    note: 'Morning fresh dairy delivery received',
    timestamp: 'Today, 15:30',
  },
  {
    id: 'sml-3',
    itemId: 'inv-1',
    itemName: 'Kashmiri Mongra Saffron',
    type: 'stock_out',
    quantityDelta: -1,
    unit: 'packs',
    note: 'Kesar Thandai & Biryani batch',
    timestamp: 'Today, 17:45',
  },
];

const SEED_STAFF_DIRECTORY: StaffProfile[] = [
  {
    id: 'st-mgr-1',
    name: 'Devika Chauhan',
    role: 'Restaurant Manager',
    email: 'devika.chauhan@suryamahal.demo',
    phone: '+91 98290 10411',
    shift: '11:30 – 22:30',
    shiftDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    attendanceStatus: 'Present',
    workloadPercent: 82,
    performanceScore: 98,
    assignedZone: 'All Dining Zones',
  },
  {
    id: 'st-1',
    name: 'Rohan Nair',
    role: 'Waiter',
    email: 'rohan.nair@suryamahal.demo',
    phone: '+91 98290 44210',
    shift: '17:00 – 23:30',
    shiftDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    attendanceStatus: 'Present',
    workloadPercent: 78,
    performanceScore: 96,
    assignedZone: 'AC Hall & Rooftop',
  },
  {
    id: 'st-2',
    name: 'Priya Menon',
    role: 'Receptionist',
    email: 'priya.menon@suryamahal.demo',
    phone: '+91 98290 77812',
    shift: '12:00 – 21:00',
    shiftDays: ['Mon', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    attendanceStatus: 'Present',
    workloadPercent: 68,
    performanceScore: 95,
    assignedZone: 'Host Desk & Waitlist',
  },
  {
    id: 'st-3',
    name: 'Arjun Verma',
    role: 'Kitchen Staff',
    email: 'arjun.verma@suryamahal.demo',
    phone: '+91 98290 99015',
    shift: '16:00 – 23:30',
    shiftDays: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat', 'Sun'],
    attendanceStatus: 'Present',
    workloadPercent: 91,
    performanceScore: 97,
    assignedZone: 'Tandoor & Copper Handi Pass',
  },
  {
    id: 'st-4',
    name: 'Kavya Iyer',
    role: 'Cashier',
    email: 'kavya.iyer@suryamahal.demo',
    phone: '+91 98290 61209',
    shift: '17:00 – 23:30',
    shiftDays: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat', 'Sun'],
    attendanceStatus: 'On Break',
    workloadPercent: 64,
    performanceScore: 94,
    assignedZone: 'Billing & Settlement Desk',
  },
];

const SEED_STAFF_TASKS: StaffTask[] = [
  {
    id: 'tsk-1',
    staffId: 'st-1',
    staffName: 'Rohan Nair',
    title: 'Prepare lakeside canopy Table R-01 with anniversary florals',
    area: 'Rooftop · R-01',
    priority: 'Urgent',
    dueTime: '19:45',
    status: 'in_progress',
  },
  {
    id: 'tsk-2',
    staffId: 'st-2',
    staffName: 'Priya Menon',
    title: 'Confirm party of 6 waitlist arrival for Garden Courtyard',
    area: 'Host Desk',
    priority: 'High',
    dueTime: '20:00',
    status: 'pending',
  },
  {
    id: 'tsk-3',
    staffId: 'st-3',
    staffName: 'Arjun Verma',
    title: 'Verify Mathania chilli stock & preheat copper Lal Maas handi',
    area: 'Main Kitchen',
    priority: 'High',
    dueTime: '19:30',
    status: 'completed',
  },
  {
    id: 'tsk-4',
    staffId: 'st-4',
    staffName: 'Kavya Iyer',
    title: 'Prepare 3-way split settlement preview for Table G-02',
    area: 'Billing Desk',
    priority: 'Normal',
    dueTime: '20:15',
    status: 'pending',
  },
];

const SEED_BILLS: SmartBill[] = [
  {
    id: 'bill-1',
    billNumber: 'INV-2026-8841',
    restaurantName: 'Surya Mahal Lake Courtyard',
    tableNumber: 'A-01',
    section: 'AC Hall',
    createdAt: 'Today, 19:40',
    taxRate: 0.05,
    serviceChargeRate: 0.05,
    discountInr: 250,
    splitMode: 'equal',
    items: [
      { id: 'bi-1', name: 'Mewari Lal Maas', quantity: 2, unitPriceInr: 890, assignedTo: 'gp-1' },
      { id: 'bi-2', name: '24-Hour Copper Handi Dal Makhani', quantity: 1, unitPriceInr: 620, assignedTo: 'gp-2' },
      { id: 'bi-3', name: 'Smoked Paneer Angara Tikka', quantity: 1, unitPriceInr: 540, assignedTo: 'gp-3' },
      { id: 'bi-4', name: 'Garlic Butter Naan Basket', quantity: 3, unitPriceInr: 180, assignedTo: 'gp-1' },
    ],
    participants: [
      { id: 'gp-1', name: 'Ananya Sharma', amountInr: 1184, paid: true, paymentMethod: 'UPI (Simulated)' },
      { id: 'gp-2', name: 'Rohan Kulkarni', amountInr: 1183, paid: false },
      { id: 'gp-3', name: 'Meera Kapoor', amountInr: 1183, paid: false },
    ],
    paymentStatus: 'partially_paid',
  },
  {
    id: 'bill-2',
    billNumber: 'INV-2026-8842',
    restaurantName: 'Surya Mahal Lake Courtyard',
    tableNumber: 'R-01',
    section: 'Rooftop',
    createdAt: 'Today, 20:05',
    taxRate: 0.05,
    serviceChargeRate: 0.05,
    discountInr: 0,
    splitMode: 'by_item',
    items: [
      { id: 'bi-5', name: 'Galouti Lamb Kebabs', quantity: 1, unitPriceInr: 760, assignedTo: 'gp-4' },
      { id: 'bi-6', name: 'Royal Rajasthani Thali', quantity: 1, unitPriceInr: 980, assignedTo: 'gp-5' },
      { id: 'bi-7', name: 'Kesar Badam Thandai Flight', quantity: 2, unitPriceInr: 340, assignedTo: 'gp-4' },
    ],
    participants: [
      { id: 'gp-4', name: 'Vikram Singh', amountInr: 1584, paid: false },
      { id: 'gp-5', name: 'Naina Rathore', amountInr: 1078, paid: false },
    ],
    paymentStatus: 'pending',
  },
];

const SEED_EVENTS: PrivateEventBooking[] = [
  {
    id: 'evt-1',
    referenceCode: 'REST-EVT-401',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    occasion: 'Anniversary',
    guestName: 'Aarav & Diya Singhania',
    guestEmail: 'aarav.singhania@restora.demo',
    guestCount: 14,
    date: '2026-12-18',
    time: '20:00',
    seatingPreference: 'Private Lakeside Jharokha Pavilion',
    decorationPreference: 'Candlelight, Marigold Florals & Custom Menu Cards',
    specialRequirements: 'Jain tasting menu for 3 guests and acoustic sitar duo.',
    estimatedPackageInr: 58800,
    status: 'confirmed',
    createdAt: '08 Dec 2026',
  },
  {
    id: 'evt-2',
    referenceCode: 'REST-EVT-402',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    occasion: 'Corporate Dinner',
    guestName: 'Mehta Architecture Studio',
    guestEmail: 'events@mehtaarch.demo',
    guestCount: 24,
    date: '2026-12-22',
    time: '19:30',
    seatingPreference: 'Exclusive Rooftop Sigri Deck',
    decorationPreference: 'Minimalist Brass Lanterns & Branded Place Cards',
    specialRequirements: 'Dedicated sommelier pairing and wireless presentation mic.',
    estimatedPackageInr: 81600,
    status: 'pending',
    createdAt: '09 Dec 2026',
  },
];

const SEED_VERIFIED_REVIEWS: VerifiedReview[] = [
  {
    id: 'vrev-ananya-1',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    customerId: 'RST-DINER-2048',
    authorName: 'Ananya Sharma',
    reservationId: 'RST-849201',
    bookingCode: 'RST-849201',
    rating: 5,
    foodRating: 5,
    serviceRating: 5,
    ambienceRating: 5,
    comment:
      'Previewed our lakeside canopy table in 3D before booking and arrived to chilled saffron rose sherbet. The Mewari Lal Maas and copper-handi Dal Makhani were extraordinary.',
    photos: [RESTAURANT_MEDIA.surya_mahal.src],
    helpfulCount: 14,
    date: '08 Dec 2026',
    ownerReply: {
      text: 'Thank you, Ananya! It is always a joy hosting our Gold members at Lake Pichola. See you for the winter tasting menu.',
      repliedAt: '09 Dec 2026',
    },
  },
  {
    id: 'vrev-ananya-2',
    restaurantId: 'demo-rest-dakshin-mandapam',
    restaurantName: 'Dakshin Mandapam',
    customerId: 'RST-DINER-2048',
    authorName: 'Ananya Sharma',
    reservationId: 'RST-831109',
    bookingCode: 'RST-831109',
    rating: 5,
    foodRating: 5,
    serviceRating: 5,
    ambienceRating: 4,
    comment:
      'Authentic coastal tasting menu with warm brass tableware and calm courtyard lighting. Filter kaapi poured tableside was the highlight of the evening.',
    photos: [RESTAURANT_MEDIA.dakshin_mandapam.src],
    helpfulCount: 7,
    date: '22 Nov 2026',
  },
  {
    id: 'vrev-1',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    customerId: 'cust-1',
    authorName: 'Arundhati Deshpande',
    reservationId: 'res-hist-1',
    bookingCode: 'REST-8820',
    rating: 5,
    foodRating: 5,
    serviceRating: 5,
    ambienceRating: 5,
    comment:
      'Picking our exact lakeside canopy table on the interactive floor map made our anniversary effortless. The Lal Maas and saffron thandai were unforgettable, and our captain Rohan timed every course seamlessly.',
    photos: [RESTAURANT_MEDIA.surya_mahal.src],
    helpfulCount: 19,
    date: '06 Dec 2026',
    ownerReply: {
      text: 'Thank you warmly, Arundhati! Hosting your anniversary overlooking Lake Pichola was our privilege. We look forward to welcoming you back soon.',
      repliedAt: '07 Dec 2026',
    },
  },
  {
    id: 'vrev-2',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    customerId: 'cust-2',
    authorName: 'Prashanth Venkat',
    reservationId: 'res-hist-2',
    bookingCode: 'REST-8791',
    rating: 5,
    foodRating: 5,
    serviceRating: 4,
    ambienceRating: 5,
    comment:
      'Zero wait at the door with our booking code, and ordering extra filter kaapi and garlic naan right from the table QR menu was instant. Copper Handi Dal Makhani is a must-order.',
    photos: [RESTAURANT_MEDIA.amber_terrace.src],
    helpfulCount: 11,
    date: '02 Dec 2026',
  },
  {
    id: 'vrev-3',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    customerId: 'cust-3',
    authorName: 'Simranjeet Kaur',
    reservationId: 'res-hist-3',
    bookingCode: 'REST-8750',
    rating: 4,
    foodRating: 5,
    serviceRating: 4,
    ambienceRating: 5,
    comment:
      'Twilight views over the sandstone ramparts are magical. Live sigri kebabs arrived sizzling hot; slightly brisk breeze on the upper deck so ask for a shawl!',
    photos: [RESTAURANT_MEDIA.amber_terrace.src],
    helpfulCount: 8,
    date: '28 Nov 2026',
  },
];

// ============================================================================
// CONTEXT DEFINITION & STORAGE HELPERS
// ============================================================================
const STORAGE_KEY = 'restora_ecosystem_state_v1';

interface PersistedEcosystemState {
  availablePoints: number;
  lifetimeEarnedPoints: number;
  redeemedPoints: number;
  unlockedVoucherIds: string[];
  rewardHistory: RewardHistoryEntry[];
  waitlistEntries: WaitlistEntry[];
  inventoryItems: InventoryItem[];
  stockLogs: StockMovementRecord[];
  staffDirectory: StaffProfile[];
  staffTasks: StaffTask[];
  bills: SmartBill[];
  eventBookings: PrivateEventBooking[];
  verifiedReviews: VerifiedReview[];
}

function getInitialEcosystemState(): PersistedEcosystemState {
  if (!isDemoModeEnabled()) {
    return {
      availablePoints: 0,
      lifetimeEarnedPoints: 0,
      redeemedPoints: 0,
      unlockedVoucherIds: [],
      rewardHistory: [],
      waitlistEntries: [],
      inventoryItems: [],
      stockLogs: [],
      staffDirectory: [],
      staffTasks: [],
      bills: [],
      eventBookings: [],
      verifiedReviews: [],
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedEcosystemState>;
      if (parsed && typeof parsed.availablePoints === 'number') {
        return {
          availablePoints: parsed.availablePoints,
          lifetimeEarnedPoints: parsed.lifetimeEarnedPoints ?? 2480,
          redeemedPoints: parsed.redeemedPoints ?? 600,
          unlockedVoucherIds: parsed.unlockedVoucherIds ?? ['rew-kesar-welcome'],
          rewardHistory: parsed.rewardHistory ?? SEED_REWARD_HISTORY,
          waitlistEntries: parsed.waitlistEntries ?? SEED_WAITLIST,
          inventoryItems: parsed.inventoryItems ?? SEED_INVENTORY,
          stockLogs: parsed.stockLogs ?? SEED_STOCK_LOGS,
          staffDirectory: parsed.staffDirectory ?? SEED_STAFF_DIRECTORY,
          staffTasks: parsed.staffTasks ?? SEED_STAFF_TASKS,
          bills: parsed.bills ?? SEED_BILLS,
          eventBookings: parsed.eventBookings ?? SEED_EVENTS,
          verifiedReviews: parsed.verifiedReviews ?? SEED_VERIFIED_REVIEWS,
        };
      }
    }
  } catch {
    // ignore storage failures
  }

  return {
    availablePoints: 1880,
    lifetimeEarnedPoints: 2480,
    redeemedPoints: 600,
    unlockedVoucherIds: ['rew-kesar-welcome'],
    rewardHistory: SEED_REWARD_HISTORY,
    waitlistEntries: SEED_WAITLIST,
    inventoryItems: SEED_INVENTORY,
    stockLogs: SEED_STOCK_LOGS,
    staffDirectory: SEED_STAFF_DIRECTORY,
    staffTasks: SEED_STAFF_TASKS,
    bills: SEED_BILLS,
    eventBookings: SEED_EVENTS,
    verifiedReviews: SEED_VERIFIED_REVIEWS,
  };
}

interface RestoraEcosystemContextValue {
  // Rewards
  availablePoints: number;
  lifetimeEarnedPoints: number;
  redeemedPoints: number;
  tierProgress: TierProgress;
  rewardExpiryBreakdown: RewardExpiryTranche[];
  unlockedVoucherIds: string[];
  rewardCatalog: RewardCatalogItem[];
  rewardHistory: RewardHistoryEntry[];
  redeemReward: (rewardId: string) => { ok: boolean; message: string; voucherCode?: string };
  awardPoints: (points: number, title: string, venue?: string) => void;
  simulateBookingPointsEarn: (venueName?: string, basePoints?: number) => {
    earnedPoints: number;
    venueName: string;
  };
  spendRewardPoints: (points: number, title: string, venue?: string) => boolean;

  // Smart Waitlist
  waitlistEntries: WaitlistEntry[];
  joinWaitlist: (input: {
    restaurantId: string;
    restaurantName: string;
    guestName: string;
    guestPhone: string;
    partySize: number;
    preferredSeating: string;
    requestedDate?: string;
    requestedTime?: string;
    alternativeTimes?: string[];
    notes?: string;
  }) => WaitlistEntry;
  advanceWaitlistStatus: (entryId: string) => WaitlistEntry | null;
  markWaitlistTableAvailable: (entryId: string) => void;
  cancelWaitlistEntry: (entryId: string) => void;

  // Smart Inventory
  inventoryItems: InventoryItem[];
  stockLogs: StockMovementRecord[];
  addInventoryItem: (
    input: Omit<InventoryItem, 'id' | 'lastUpdated' | 'status'>
  ) => InventoryItem;
  updateInventoryItem: (
    id: string,
    patch: Partial<Omit<InventoryItem, 'id' | 'status'>>
  ) => void;
  deleteInventoryItem: (id: string) => void;
  adjustInventoryStock: (
    id: string,
    delta: number,
    type: 'stock_in' | 'stock_out',
    note: string
  ) => { status: InventoryStatus; itemName: string } | null;

  // Staff Command Center
  staffDirectory: StaffProfile[];
  staffTasks: StaffTask[];
  updateStaffMember: (id: string, patch: Partial<Omit<StaffProfile, 'id'>>) => void;
  assignStaffTask: (input: Omit<StaffTask, 'id' | 'status'>) => StaffTask;
  updateStaffTaskStatus: (taskId: string, status: StaffTask['status']) => void;

  // Smart Billing & Split Payments
  bills: SmartBill[];
  updateBillSplitMode: (billId: string, mode: SplitBillMode, equalCount?: number) => void;
  assignBillItemToParticipant: (billId: string, itemId: string, participantId: string) => void;
  updateCustomParticipantAmounts: (billId: string, amountsById: Record<string, number>) => void;
  toggleParticipantPaid: (
    billId: string,
    participantId: string,
    method?: BillParticipant['paymentMethod']
  ) => void;
  updateBillDiscountAndCharges: (
    billId: string,
    patch: { discountInr?: number; serviceChargeRate?: number; isCancelled?: boolean }
  ) => void;
  createBillFromOrder: (input: {
    orderId: string;
    restaurantName: string;
    tableNumber: string;
    section: string;
    guestName: string;
    items: BillLineItem[];
  }) => SmartBill;

  // Private Dining & Events
  eventBookings: PrivateEventBooking[];
  createEventBooking: (
    input: Omit<PrivateEventBooking, 'id' | 'referenceCode' | 'status' | 'createdAt'>
  ) => PrivateEventBooking;
  updateEventBookingStatus: (
    eventId: string,
    status: PrivateEventBooking['status']
  ) => void;

  // Verified Dining Reviews
  verifiedReviews: VerifiedReview[];
  submitVerifiedReview: (
    input: Omit<VerifiedReview, 'id' | 'helpfulCount' | 'helpfulVoted' | 'date' | 'ownerReply'>
  ) => VerifiedReview;
  toggleReviewHelpful: (reviewId: string) => void;
  reportVerifiedReview: (reviewId: string, reason: string) => void;
  replyToVerifiedReview: (reviewId: string, replyText: string) => void;
}

const RestoraEcosystemContext = createContext<RestoraEcosystemContextValue | null>(null);

function recalculateBillParticipants(bill: SmartBill, equalCountOverride?: number): SmartBill {
  const totals = calculateBillTotals(bill.items, {
    taxRate: bill.taxRate,
    serviceChargeRate: bill.serviceChargeRate,
    discountInr: bill.discountInr,
  });

  let nextParticipants = bill.participants;

  if (bill.splitMode === 'equal') {
    const targetCount = equalCountOverride ?? Math.max(1, bill.participants.length);
    const shares = splitAmountEqually(totals.finalTotalInr, targetCount);
    nextParticipants = shares.map((amt, idx) => {
      const existing = bill.participants[idx];
      return {
        id: existing?.id ?? `gp-${Date.now()}-${idx}`,
        name: existing?.name ?? `Guest ${idx + 1}`,
        amountInr: amt,
        paid: existing?.paid ?? false,
        paymentMethod: existing?.paymentMethod,
      };
    });
  } else if (bill.splitMode === 'by_item') {
    const ids = bill.participants.map((p) => p.id);
    const shares = splitByAssignedItems(bill.items, ids, totals);
    nextParticipants = bill.participants.map((p) => ({
      ...p,
      amountInr: shares[p.id] ?? 0,
    }));
  }

  return {
    ...bill,
    participants: nextParticipants,
    paymentStatus: deriveBillPaymentStatus(nextParticipants, bill.isCancelled),
  };
}

export const RestoraEcosystemProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const demoAllowed = isDemoModeEnabled();
  const { user, profile } = useAuth();
  const ecoChannelSuffix = useId().replace(/:/g, '');
  const [state, setState] = useState<PersistedEcosystemState>(() => getInitialEcosystemState());

  const syncEcosystemFromSupabase = useCallback(async () => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return;

    const [
      { loyalty },
      waitlistRows,
      { items: invRows, logs: stockRows },
      { staff: staffRows, tasks: taskRows },
      billRows,
      eventRows,
      reviewRows,
      myFeedbackRows,
    ] = await Promise.all([
      dynamicBackendSync.fetchLoyaltyAndGiftCards(user.id),
      dynamicBackendSync.fetchWaitlist(),
      dynamicBackendSync.fetchInventoryAndLogs(),
      dynamicBackendSync.fetchStaffAndTasks(),
      dynamicBackendSync.fetchBills(),
      dynamicBackendSync.fetchPrivateEvents(),
      dynamicBackendSync.fetchReviews(),
      dynamicBackendSync.fetchMyReviewFeedback(user.id),
    ]);
    const myFeedbackMap = new Map(myFeedbackRows.map((f) => [f.review_id, f]));

    const earned = loyalty
      .filter((l) => Number(l.points_delta) > 0)
      .reduce((s, l) => s + Number(l.points_delta), 0);
    const spent = loyalty
      .filter((l) => Number(l.points_delta) < 0)
      .reduce((s, l) => s + Math.abs(Number(l.points_delta)), 0);
    const unlockedVouchers = REWARD_CATALOG.filter((rc) =>
      loyalty.some((l) => l.voucher_code && String(l.voucher_code) === rc.code)
    ).map((r) => r.id);

    setState((prev) => ({
      ...prev,
      availablePoints: Math.max(0, earned - spent),
      lifetimeEarnedPoints: earned,
      redeemedPoints: spent,
      unlockedVoucherIds: unlockedVouchers,
      rewardHistory: loyalty.map((l) => ({
        id: String(l.id),
        type: (String(l.entry_type ?? 'earned') as RewardHistoryEntry['type']),
        title: String(l.title ?? 'Points Activity'),
        pointsDelta: Number(l.points_delta ?? 0),
        date: new Date(String(l.created_at ?? Date.now())).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        venue: l.venue_name ? String(l.venue_name) : undefined,
        voucherCode: l.voucher_code ? String(l.voucher_code) : undefined,
      })),
      waitlistEntries: waitlistRows.map((w, idx) => ({
        id: String(w.id),
        restaurantId: String(w.restaurant_id),
        restaurantName: String(w.restaurant_name),
        customerId: String(w.customer_profile_id ?? ''),
        guestName: String(w.guest_name),
        guestPhone: String(w.guest_phone),
        partySize: Number(w.party_size ?? 2),
        preferredSeating: String(w.preferred_seating ?? 'First Available Table'),
        queuePosition: w.status === 'cancelled' || w.status === 'table_available' ? 0 : idx + 1,
        estimatedWaitMinutes:
          w.status === 'table_available'
            ? 0
            : w.status === 'almost_ready'
            ? 5
            : computeEstimatedWaitMinutes(idx + 1, Number(w.party_size ?? 2)),
        status: String(w.status ?? 'joined') as WaitlistStatus,
        joinedAt: new Date(String(w.created_at ?? Date.now())).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
        requestedDate: w.requested_date ? String(w.requested_date) : undefined,
        requestedTime: w.requested_time ? String(w.requested_time) : undefined,
        alternativeTimes: Array.isArray(w.alternative_times)
          ? (w.alternative_times as string[])
          : undefined,
        notes: w.notes ? String(w.notes) : undefined,
      })),
      inventoryItems: invRows.map((inv) => ({
        id: String(inv.id),
        name: String(inv.name),
        category: String(inv.category) as InventoryItem['category'],
        quantity: Number(inv.quantity ?? 0),
        unit: String(inv.unit ?? 'kg') as InventoryItem['unit'],
        minimumStock: Number(inv.minimum_stock ?? 5),
        purchasePriceInr: Number(inv.purchase_price_inr ?? 0),
        supplier: String(inv.supplier ?? 'Unassigned'),
        lastUpdated: new Date(String(inv.updated_at ?? Date.now())).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: String(inv.status ?? 'in_stock') as InventoryStatus,
      })),
      stockLogs: stockRows.map((sm) => ({
        id: String(sm.id),
        itemId: String(sm.inventory_item_id),
        itemName: String(sm.item_name),
        type: String(sm.movement_type ?? 'stock_in') as StockMovementRecord['type'],
        quantityDelta: Number(sm.quantity_delta ?? 0),
        unit: String(sm.unit ?? 'kg'),
        note: String(sm.note ?? ''),
        timestamp: new Date(String(sm.created_at ?? Date.now())).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
      staffDirectory: staffRows.map((st) => {
        const prof = (st.profiles ?? {}) as { full_name?: string; email?: string; phone?: string };
        return {
          id: String(st.id),
          name: String(st.display_name ?? prof.full_name ?? 'Staff Member'),
          role: String(st.display_role ?? 'Waiter') as StaffCommandRole,
          email: String(st.email ?? prof.email ?? ''),
          phone: String(st.phone ?? prof.phone ?? ''),
          shift: String(st.shift ?? '12:00 - 21:00'),
          shiftDays: Array.isArray(st.shift_days) ? (st.shift_days as string[]) : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          attendanceStatus: String(st.attendance_status ?? 'Present') as AttendanceStatus,
          workloadPercent: Number(st.workload_percent ?? 60),
          performanceScore: Number(st.performance_score ?? 94),
          assignedZone: String(st.assigned_zone ?? 'Main Hall'),
        };
      }),
      staffTasks: taskRows.map((tk) => ({
        id: String(tk.id),
        staffId: String(tk.staff_id ?? ''),
        staffName: String(tk.staff_name ?? 'Staff'),
        title: String(tk.title),
        area: String(tk.area ?? 'Main Hall'),
        priority: String(tk.priority ?? 'Normal') as StaffTask['priority'],
        dueTime: String(tk.due_time ?? '20:00'),
        status: String(tk.status ?? 'pending') as StaffTask['status'],
      })),
      bills: billRows.map((b) => ({
        id: String(b.id),
        billNumber: String(b.bill_number),
        orderId: b.order_id ? String(b.order_id) : undefined,
        restaurantName: String(b.restaurant_name),
        tableNumber: String(b.table_number),
        section: String(b.section),
        createdAt: new Date(String(b.created_at ?? Date.now())).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        items: (Array.isArray(b.items) ? b.items : []) as BillLineItem[],
        taxRate: Number(b.tax_rate ?? 0.05),
        serviceChargeRate: Number(b.service_charge_rate ?? 0.05),
        discountInr: Number(b.discount_inr ?? 0),
        splitMode: String(b.split_mode ?? 'full') as SplitBillMode,
        participants: (Array.isArray(b.participants) ? b.participants : []) as BillParticipant[],
        paymentStatus: String(b.payment_status ?? 'pending') as BillPaymentStatus,
        isCancelled: Boolean(b.is_cancelled),
      })),
      eventBookings: eventRows.map((ev) => ({
        id: String(ev.id),
        referenceCode: `EVT-${String(ev.id).slice(0, 6).toUpperCase()}`,
        restaurantId: String(ev.restaurant_id),
        restaurantName: String(ev.restaurant_name),
        occasion: String(ev.occasion) as EventOccasion,
        guestName: String(ev.guest_name),
        guestEmail: String(ev.guest_email),
        guestCount: Number(ev.party_size ?? 10),
        date: String(ev.event_date),
        time: String(ev.event_time),
        seatingPreference: String(ev.seating_preference),
        decorationPreference: String(ev.decoration_preference),
        specialRequirements: String(ev.special_requirements ?? ''),
        estimatedPackageInr: Number(ev.estimated_package_inr ?? 0),
        status: (String(ev.status) === 'requested'
          ? 'pending'
          : String(ev.status)) as PrivateEventBooking['status'],
        createdAt: new Date(String(ev.created_at ?? Date.now())).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      })),
      verifiedReviews: reviewRows.map((rv) => {
        const rest = (rv.restaurants ?? {}) as { name?: string };
        const fb = myFeedbackMap.get(String(rv.id));
        const modRaw = String(rv.moderation_status ?? (rv.is_visible === false ? 'hidden' : 'approved'));
        const moderationStatus: VerifiedReview['moderationStatus'] =
          modRaw === 'flagged' || modRaw === 'hidden' ? modRaw : 'approved';
        const replyText = rv.owner_reply ? String(rv.owner_reply) : '';
        return {
          id: String(rv.id),
          restaurantId: String(rv.restaurant_id),
          restaurantName: rest.name ?? 'RESTORA Venue',
          customerId: String(rv.customer_profile_id ?? ''),
          authorName: String(rv.author_name ?? 'Guest'),
          reservationId: String(rv.reservation_id ?? ''),
          bookingCode: rv.booking_code ? String(rv.booking_code) : 'VERIFIED',
          rating: Number(rv.rating ?? 5),
          foodRating: Number(rv.food_rating ?? rv.rating ?? 5),
          serviceRating: Number(rv.service_rating ?? rv.rating ?? 5),
          ambienceRating: Number(rv.ambience_rating ?? rv.rating ?? 5),
          comment: String(rv.comment ?? ''),
          photos: [],
          helpfulCount: Number(rv.helpful_count ?? 0),
          helpfulVoted: Boolean(fb?.is_helpful),
          reportCount: Number(rv.report_count ?? 0),
          moderationStatus,
          isVisible: rv.is_visible !== false,
          date: new Date(String(rv.created_at ?? Date.now())).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          ...(replyText
            ? {
                ownerReply: {
                  text: replyText,
                  repliedAt: new Date(String(rv.owner_replied_at ?? rv.created_at ?? Date.now())).toLocaleDateString(
                    'en-IN',
                    { day: '2-digit', month: 'short', year: 'numeric' }
                  ),
                },
              }
            : {}),
        };
      }),
    }));
  }, [demoAllowed, user?.id]);

  useEffect(() => {
    if (!demoAllowed) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [demoAllowed, state]);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return undefined;
    void syncEcosystemFromSupabase();

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-ecosystem-${user.id}-${ecoChannelSuffix}`,
      tables: [
        { table: 'waitlist_entries' },
        { table: 'inventory_items' },
        { table: 'stock_movements' },
        { table: 'staff_tasks' },
        { table: 'private_dining_events' },
        { table: 'billing_invoices' },
        { table: 'restaurant_staff' },
        { table: 'reviews' },
        { table: 'loyalty_ledger', filter: `user_id=eq.${user.id}` },
      ],
      onSync: () => {
        void syncEcosystemFromSupabase();
      },
    });
  }, [demoAllowed, ecoChannelSuffix, syncEcosystemFromSupabase, user?.id]);

  const tierProgress = useMemo(
    () => computeMembershipTier(state.lifetimeEarnedPoints),
    [state.lifetimeEarnedPoints]
  );

  const rewardExpiryBreakdown = useMemo(
    () => computeRewardExpiryBreakdown(state.availablePoints),
    [state.availablePoints]
  );

  // --- REWARDS ---
  const redeemReward = useCallback(
    (rewardId: string): { ok: boolean; message: string; voucherCode?: string } => {
      const item = REWARD_CATALOG.find((r) => r.id === rewardId);
      if (!item) return { ok: false, message: 'Reward not found.' };
      if (!demoAllowed && !user?.id) {
        return {
          ok: false,
          message: 'Please sign in to your RESTORA account to redeem loyalty rewards.',
        };
      }
      if (!canRedeemReward(state.availablePoints, item.pointsCost)) {
        return {
          ok: false,
          message: `Need ${item.pointsCost - state.availablePoints} more points to redeem this reward.`,
        };
      }
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      if (!demoAllowed && user?.id) {
        void dynamicBackendSync
          .insertLoyaltyEntry({
            user_id: user.id,
            entry_type: 'redeemed',
            title: item.title,
            points_delta: -item.pointsCost,
            voucher_code: item.code,
          })
          .then(() => syncEcosystemFromSupabase());
      }
      setState((prev) => ({
        ...prev,
        availablePoints: prev.availablePoints - item.pointsCost,
        redeemedPoints: prev.redeemedPoints + item.pointsCost,
        unlockedVoucherIds: Array.from(new Set([item.id, ...prev.unlockedVoucherIds])),
        rewardHistory: [
          {
            id: `rh-${Date.now()}`,
            type: 'redeemed',
            title: item.title,
            pointsDelta: -item.pointsCost,
            date: todayLabel,
            voucherCode: item.code,
          },
          ...prev.rewardHistory,
        ],
      }));
      return { ok: true, message: `${item.title} redeemed!`, voucherCode: item.code };
    },
    [demoAllowed, state.availablePoints, syncEcosystemFromSupabase, user?.id]
  );

  const awardPoints = useCallback(
    (points: number, title: string, venue?: string) => {
      const safePts = Math.max(10, Math.round(points));
      if (!demoAllowed && user?.id) {
        void dynamicBackendSync
          .insertLoyaltyEntry({
            user_id: user.id,
            entry_type: 'earned',
            title,
            points_delta: safePts,
            venue_name: venue,
          })
          .then(() => syncEcosystemFromSupabase());
      }
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      setState((prev) => ({
        ...prev,
        availablePoints: prev.availablePoints + safePts,
        lifetimeEarnedPoints: prev.lifetimeEarnedPoints + safePts,
        rewardHistory: [
          {
            id: `rh-${Date.now()}`,
            type: 'earned',
            title,
            pointsDelta: safePts,
            date: todayLabel,
            venue,
          },
          ...prev.rewardHistory,
        ],
      }));
    },
    [demoAllowed, syncEcosystemFromSupabase, user?.id]
  );

  const simulateBookingPointsEarn = useCallback(
    (venueName = 'Surya Mahal Lake Courtyard', basePoints = 350) => {
      const multiplierMap: Record<MembershipTier, number> = {
        Explorer: 1,
        Silver: 1.25,
        Gold: 1.5,
        Platinum: 2,
        'RESTORA Black': 3,
      };
      const mult = multiplierMap[tierProgress.currentTier] ?? 1;
      const earnedPoints = Math.round(basePoints * mult);
      awardPoints(
        earnedPoints,
        `Demo Booking Points (${tierProgress.currentTier} ${mult}×)`,
        venueName
      );
      return { earnedPoints, venueName };
    },
    [awardPoints, tierProgress.currentTier]
  );

  const spendRewardPoints = useCallback(
    (points: number, title: string, venue?: string): boolean => {
      const safePts = Math.max(0, Math.round(points));
      if (safePts <= 0 || state.availablePoints < safePts) return false;
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      if (!demoAllowed && user?.id) {
        void dynamicBackendSync
          .insertLoyaltyEntry({
            user_id: user.id,
            entry_type: 'redeemed',
            title,
            points_delta: -safePts,
            venue_name: venue,
          })
          .then(() => syncEcosystemFromSupabase());
      }
      setState((prev) => ({
        ...prev,
        availablePoints: Math.max(0, prev.availablePoints - safePts),
        redeemedPoints: prev.redeemedPoints + safePts,
        rewardHistory: [
          {
            id: `rh-spend-${Date.now()}`,
            type: 'redeemed',
            title,
            pointsDelta: -safePts,
            date: todayLabel,
            venue,
          },
          ...prev.rewardHistory,
        ],
      }));
      return true;
    },
    [demoAllowed, state.availablePoints, syncEcosystemFromSupabase, user?.id]
  );

  // --- SMART WAITLIST ---
  const joinWaitlist = useCallback(
    (input: {
      restaurantId: string;
      restaurantName: string;
      guestName: string;
      guestPhone: string;
      partySize: number;
      preferredSeating: string;
      requestedDate?: string;
      requestedTime?: string;
      alternativeTimes?: string[];
      notes?: string;
    }): WaitlistEntry => {
      if (!demoAllowed && isUuid(input.restaurantId)) {
        void dynamicBackendSync
          .insertWaitlist({
            restaurant_id: input.restaurantId,
            customer_profile_id: user?.id ?? null,
            restaurant_name: input.restaurantName,
            guest_name: input.guestName,
            guest_phone: input.guestPhone,
            party_size: input.partySize,
            preferred_seating: input.preferredSeating,
            requested_date: input.requestedDate,
            requested_time: input.requestedTime,
            alternative_times: input.alternativeTimes,
            notes: input.notes,
          })
          .then(() => syncEcosystemFromSupabase());
      }
      const activeForVenue = state.waitlistEntries.filter(
        (w) =>
          w.restaurantId === input.restaurantId &&
          w.status !== 'cancelled' &&
          w.status !== 'table_available'
      );
      const nextPos = activeForVenue.length + 1;
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const entry: WaitlistEntry = {
        id: `wl-${Date.now()}`,
        restaurantId: input.restaurantId,
        restaurantName: input.restaurantName,
        customerId: user?.id ?? 'cust-1',
        guestName: input.guestName,
        guestPhone: input.guestPhone,
        partySize: input.partySize,
        preferredSeating: input.preferredSeating,
        queuePosition: nextPos,
        estimatedWaitMinutes: computeEstimatedWaitMinutes(nextPos, input.partySize),
        status: 'joined',
        joinedAt: nowTime,
        requestedDate: input.requestedDate,
        requestedTime: input.requestedTime,
        alternativeTimes: input.alternativeTimes,
        notes: input.notes,
      };
      setState((prev) => ({
        ...prev,
        waitlistEntries: [entry, ...prev.waitlistEntries],
      }));
      return entry;
    },
    [demoAllowed, state.waitlistEntries, syncEcosystemFromSupabase, user?.id]
  );

  const advanceWaitlistStatus = useCallback(
    (entryId: string): WaitlistEntry | null => {
      let updated: WaitlistEntry | null = null;
      setState((prev) => ({
        ...prev,
        waitlistEntries: prev.waitlistEntries.map((entry) => {
          if (entry.id !== entryId) return entry;
          const nextStatus = getNextWaitlistStatus(entry.status);
          if (!nextStatus) return entry;
          if (!demoAllowed && isUuid(entryId)) {
            void dynamicBackendSync.updateWaitlistStatus(entryId, nextStatus);
          }
          const nextPosition =
            nextStatus === 'table_available'
              ? 0
              : Math.max(1, entry.queuePosition - 1);
          const nextWait =
            nextStatus === 'table_available'
              ? 0
              : nextStatus === 'almost_ready'
                ? 5
                : computeEstimatedWaitMinutes(nextPosition, entry.partySize);
          updated = {
            ...entry,
            status: nextStatus,
            queuePosition: nextPosition,
            estimatedWaitMinutes: nextWait,
          };
          return updated;
        }),
      }));
      return updated;
    },
    [demoAllowed]
  );

  const markWaitlistTableAvailable = useCallback(
    (entryId: string) => {
      if (!demoAllowed && isUuid(entryId)) {
        void dynamicBackendSync.updateWaitlistStatus(entryId, 'table_available');
      }
      setState((prev) => ({
        ...prev,
        waitlistEntries: prev.waitlistEntries.map((entry) =>
          entry.id === entryId
            ? { ...entry, status: 'table_available', queuePosition: 0, estimatedWaitMinutes: 0 }
            : entry
        ),
      }));
    },
    [demoAllowed]
  );

  const cancelWaitlistEntry = useCallback(
    (entryId: string) => {
      if (!demoAllowed && isUuid(entryId)) {
        void dynamicBackendSync.updateWaitlistStatus(entryId, 'cancelled');
      }
      setState((prev) => ({
        ...prev,
        waitlistEntries: prev.waitlistEntries.map((entry) =>
          entry.id === entryId
            ? { ...entry, status: 'cancelled', queuePosition: 0, estimatedWaitMinutes: 0 }
            : entry
        ),
      }));
    },
    [demoAllowed]
  );

  // --- SMART INVENTORY ---
  const addInventoryItem = useCallback(
    (input: Omit<InventoryItem, 'id' | 'lastUpdated' | 'status'>): InventoryItem => {
      const derivedStatus = deriveInventoryStatus(input.quantity, input.minimumStock);
      if (!demoAllowed) {
        void resolveOperatorRestaurantId(user?.id, profile?.role).then(async (restId) => {
          if (!restId) return;
          await dynamicBackendSync.insertInventoryItem({
            restaurant_id: restId,
            name: input.name,
            category: input.category,
            quantity: input.quantity,
            unit: input.unit,
            minimum_stock: input.minimumStock,
            purchase_price_inr: input.purchasePriceInr,
            supplier: input.supplier,
            status: derivedStatus,
            created_by: user?.id ?? null,
          });
          await syncEcosystemFromSupabase();
        });
      }
      const created: InventoryItem = {
        ...input,
        id: `inv-${Date.now()}`,
        lastUpdated: 'Just now',
        status: derivedStatus,
      };
      setState((prev) => ({
        ...prev,
        inventoryItems: [created, ...prev.inventoryItems],
        stockLogs: [
          {
            id: `sml-${Date.now()}`,
            itemId: created.id,
            itemName: created.name,
            type: 'stock_in',
            quantityDelta: created.quantity,
            unit: created.unit,
            note: `Initial stock added (${created.supplier})`,
            timestamp: 'Just now',
          },
          ...prev.stockLogs,
        ],
      }));
      return created;
    },
    [demoAllowed, profile?.role, syncEcosystemFromSupabase, user?.id]
  );

  const updateInventoryItem = useCallback(
    (id: string, patch: Partial<Omit<InventoryItem, 'id' | 'status'>>) => {
      const existing = state.inventoryItems.find((i) => i.id === id);
      const nextQty = patch.quantity ?? existing?.quantity ?? 0;
      const nextMin = patch.minimumStock ?? existing?.minimumStock ?? 5;
      const nextStatus = deriveInventoryStatus(nextQty, nextMin);
      if (!demoAllowed && isUuid(id)) {
        void dynamicBackendSync.updateInventoryItemRow(id, {
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.category !== undefined ? { category: patch.category } : {}),
          ...(patch.quantity !== undefined ? { quantity: patch.quantity } : {}),
          ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
          ...(patch.minimumStock !== undefined ? { minimum_stock: patch.minimumStock } : {}),
          ...(patch.purchasePriceInr !== undefined ? { purchase_price_inr: patch.purchasePriceInr } : {}),
          ...(patch.supplier !== undefined ? { supplier: patch.supplier } : {}),
          status: nextStatus,
        });
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            ...patch,
            lastUpdated: 'Just now',
            status: deriveInventoryStatus(patch.quantity ?? item.quantity, patch.minimumStock ?? item.minimumStock),
          };
        }),
      }));
    },
    [demoAllowed, state.inventoryItems]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      if (!demoAllowed && isUuid(id)) {
        void dynamicBackendSync.deleteInventoryItemRow(id);
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.filter((item) => item.id !== id),
      }));
    },
    [demoAllowed]
  );

  const adjustInventoryStock = useCallback(
    (
      id: string,
      delta: number,
      type: 'stock_in' | 'stock_out',
      note: string
    ): { status: InventoryStatus; itemName: string } | null => {
      const existing = state.inventoryItems.find((i) => i.id === id);
      if (!existing) return null;
      const signed = type === 'stock_in' ? Math.abs(delta) : -Math.abs(delta);
      const nextQty = Math.max(0, existing.quantity + signed);
      const nextStatus = deriveInventoryStatus(nextQty, existing.minimumStock);
      if (!demoAllowed && isUuid(id)) {
        void (async () => {
          await dynamicBackendSync.updateInventoryItemRow(id, {
            quantity: nextQty,
            status: nextStatus,
          });
          const restId = await resolveOperatorRestaurantId(user?.id, profile?.role);
          if (restId) {
            await dynamicBackendSync.insertStockMovement({
              restaurant_id: restId,
              inventory_item_id: id,
              item_name: existing.name,
              movement_type: type,
              quantity_delta: signed,
              unit: existing.unit,
              note: note.trim() || (type === 'stock_in' ? 'Restock received' : 'Kitchen usage'),
              created_by: user?.id ?? null,
            });
          }
          await syncEcosystemFromSupabase();
        })();
      }
      setState((prev) => ({
        ...prev,
        inventoryItems: prev.inventoryItems.map((item) =>
          item.id === id
            ? { ...item, quantity: nextQty, status: nextStatus, lastUpdated: 'Just now' }
            : item
        ),
        stockLogs: [
          {
            id: `sml-${Date.now()}`,
            itemId: id,
            itemName: existing.name,
            type,
            quantityDelta: signed,
            unit: existing.unit,
            note: note.trim() || (type === 'stock_in' ? 'Restock received' : 'Kitchen usage'),
            timestamp: 'Just now',
          },
          ...prev.stockLogs,
        ],
      }));
      return { status: nextStatus, itemName: existing.name };
    },
    [demoAllowed, profile?.role, state.inventoryItems, syncEcosystemFromSupabase, user?.id]
  );

  // --- STAFF COMMAND CENTER ---
  const updateStaffMember = useCallback(
    (id: string, patch: Partial<Omit<StaffProfile, 'id'>>) => {
      if (!demoAllowed && isUuid(id)) {
        void dynamicBackendSync.updateStaffRow(id, {
          ...(patch.role !== undefined ? { display_role: patch.role } : {}),
          ...(patch.shift !== undefined ? { shift: patch.shift } : {}),
          ...(patch.assignedZone !== undefined ? { assigned_zone: patch.assignedZone } : {}),
          ...(patch.attendanceStatus !== undefined ? { attendance_status: patch.attendanceStatus } : {}),
          ...(patch.workloadPercent !== undefined ? { workload_percent: patch.workloadPercent } : {}),
          ...(patch.performanceScore !== undefined ? { performance_score: patch.performanceScore } : {}),
        });
      }
      setState((prev) => ({
        ...prev,
        staffDirectory: prev.staffDirectory.map((member) =>
          member.id === id ? { ...member, ...patch } : member
        ),
      }));
    },
    [demoAllowed]
  );

  const assignStaffTask = useCallback(
    (input: Omit<StaffTask, 'id' | 'status'>): StaffTask => {
      if (!demoAllowed) {
        void resolveOperatorRestaurantId(user?.id, profile?.role).then(async (restId) => {
          if (!restId) return;
          await dynamicBackendSync.insertStaffTask({
            restaurant_id: restId,
            staff_id: isUuid(input.staffId) ? input.staffId : null,
            staff_name: input.staffName,
            title: input.title,
            area: input.area,
            priority: input.priority,
            due_time: input.dueTime,
          });
          await syncEcosystemFromSupabase();
        });
      }
      const created: StaffTask = {
        ...input,
        id: `tsk-${Date.now()}`,
        status: 'pending',
      };
      setState((prev) => ({
        ...prev,
        staffTasks: [created, ...prev.staffTasks],
      }));
      return created;
    },
    [demoAllowed, profile?.role, syncEcosystemFromSupabase, user?.id]
  );

  const updateStaffTaskStatus = useCallback(
    (taskId: string, status: StaffTask['status']) => {
      if (!demoAllowed && isUuid(taskId)) {
        void dynamicBackendSync.updateStaffTaskStatusRow(taskId, status);
      }
      setState((prev) => ({
        ...prev,
        staffTasks: prev.staffTasks.map((t) =>
          t.id === taskId ? { ...t, status } : t
        ),
      }));
    },
    [demoAllowed]
  );

  // --- SMART BILLING ---
  const persistBillUpdate = useCallback(
    (bill: SmartBill) => {
      if (!demoAllowed && isUuid(bill.id)) {
        void dynamicBackendSync.updateBillRow(bill.id, {
          items: bill.items,
          tax_rate: bill.taxRate,
          service_charge_rate: bill.serviceChargeRate,
          discount_inr: bill.discountInr,
          split_mode: bill.splitMode,
          participants: bill.participants,
          payment_status: bill.paymentStatus,
          is_cancelled: Boolean(bill.isCancelled),
        });
      }
    },
    [demoAllowed]
  );

  const updateBillSplitMode = useCallback(
    (billId: string, mode: SplitBillMode, equalCount?: number) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((bill) => {
          if (bill.id !== billId) return bill;
          const next = recalculateBillParticipants({ ...bill, splitMode: mode }, equalCount);
          persistBillUpdate(next);
          return next;
        }),
      }));
    },
    [persistBillUpdate]
  );

  const assignBillItemToParticipant = useCallback(
    (billId: string, itemId: string, participantId: string) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((bill) => {
          if (bill.id !== billId) return bill;
          const nextItems = bill.items.map((item) =>
            item.id === itemId ? { ...item, assignedTo: participantId } : item
          );
          const next = recalculateBillParticipants({ ...bill, items: nextItems });
          persistBillUpdate(next);
          return next;
        }),
      }));
    },
    [persistBillUpdate]
  );

  const updateCustomParticipantAmounts = useCallback(
    (billId: string, amountsById: Record<string, number>) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((bill) => {
          if (bill.id !== billId) return bill;
          const nextParticipants = bill.participants.map((p) => ({
            ...p,
            amountInr: Math.max(0, Math.round(amountsById[p.id] ?? p.amountInr)),
          }));
          const next = {
            ...bill,
            splitMode: 'custom' as const,
            participants: nextParticipants,
            paymentStatus: deriveBillPaymentStatus(nextParticipants, bill.isCancelled),
          };
          persistBillUpdate(next);
          return next;
        }),
      }));
    },
    [persistBillUpdate]
  );

  const toggleParticipantPaid = useCallback(
    (
      billId: string,
      participantId: string,
      method: BillParticipant['paymentMethod'] = 'UPI (Simulated)'
    ) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((bill) => {
          if (bill.id !== billId) return bill;
          const nextParticipants = bill.participants.map((p) =>
            p.id === participantId
              ? { ...p, paid: !p.paid, paymentMethod: !p.paid ? method : undefined }
              : p
          );
          const next = {
            ...bill,
            participants: nextParticipants,
            paymentStatus: deriveBillPaymentStatus(nextParticipants, bill.isCancelled),
          };
          persistBillUpdate(next);
          return next;
        }),
      }));
    },
    [persistBillUpdate]
  );

  const updateBillDiscountAndCharges = useCallback(
    (
      billId: string,
      patch: { discountInr?: number; serviceChargeRate?: number; isCancelled?: boolean }
    ) => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((bill) => {
          if (bill.id !== billId) return bill;
          const next = recalculateBillParticipants({
            ...bill,
            discountInr: patch.discountInr ?? bill.discountInr,
            serviceChargeRate: patch.serviceChargeRate ?? bill.serviceChargeRate,
            isCancelled: patch.isCancelled ?? bill.isCancelled,
          });
          persistBillUpdate(next);
          return next;
        }),
      }));
    },
    [persistBillUpdate]
  );

  const createBillFromOrder = useCallback(
    (input: {
      orderId: string;
      restaurantName: string;
      tableNumber: string;
      section: string;
      guestName: string;
      items: BillLineItem[];
    }): SmartBill => {
      const baseBill: SmartBill = {
        id: `bill-${Date.now()}`,
        billNumber: `INV-2026-${Math.floor(8900 + Math.random() * 900)}`,
        orderId: input.orderId,
        restaurantName: input.restaurantName,
        tableNumber: input.tableNumber,
        section: input.section,
        createdAt: 'Just now',
        items: input.items.map((it) => ({ ...it, assignedTo: 'gp-new-1' })),
        taxRate: 0.05,
        serviceChargeRate: 0.05,
        discountInr: 0,
        splitMode: 'equal',
        participants: [
          { id: 'gp-new-1', name: input.guestName, amountInr: 0, paid: false },
          { id: 'gp-new-2', name: 'Guest 2', amountInr: 0, paid: false },
        ],
        paymentStatus: 'pending',
      };
      const calculated = recalculateBillParticipants(baseBill, 2);
      if (!demoAllowed) {
        void resolveOperatorRestaurantId(user?.id, profile?.role).then(async (restId) => {
          if (!restId) return;
          await dynamicBackendSync.insertBill({
            restaurant_id: restId,
            order_id: isUuid(input.orderId) ? input.orderId : null,
            bill_number: calculated.billNumber,
            restaurant_name: calculated.restaurantName,
            table_number: calculated.tableNumber,
            section: calculated.section,
            items: calculated.items,
            tax_rate: calculated.taxRate,
            service_charge_rate: calculated.serviceChargeRate,
            discount_inr: calculated.discountInr,
            split_mode: calculated.splitMode,
            participants: calculated.participants,
            payment_status: calculated.paymentStatus,
          });
          await syncEcosystemFromSupabase();
        });
      }
      setState((prev) => ({
        ...prev,
        bills: [calculated, ...prev.bills],
      }));
      return calculated;
    },
    [demoAllowed, profile?.role, syncEcosystemFromSupabase, user?.id]
  );

  // --- PRIVATE DINING & EVENTS ---
  const createEventBooking = useCallback(
    (
      input: Omit<PrivateEventBooking, 'id' | 'referenceCode' | 'status' | 'createdAt'>
    ): PrivateEventBooking => {
      if (!demoAllowed && isUuid(input.restaurantId)) {
        void dynamicBackendSync
          .insertPrivateEvent({
            restaurant_id: input.restaurantId,
            customer_profile_id: user?.id ?? null,
            restaurant_name: input.restaurantName,
            occasion: input.occasion,
            guest_name: input.guestName,
            guest_email: input.guestEmail,
            party_size: input.guestCount,
            event_date: input.date,
            event_time: input.time,
            seating_preference: input.seatingPreference,
            decoration_preference: input.decorationPreference,
            special_requirements: input.specialRequirements,
            estimated_package_inr: input.estimatedPackageInr,
            status: 'requested',
          })
          .then(() => syncEcosystemFromSupabase());
      }
      const created: PrivateEventBooking = {
        ...input,
        id: `evt-${Date.now()}`,
        referenceCode: `REST-EVT-${Math.floor(500 + Math.random() * 490)}`,
        status: 'pending',
        createdAt: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };
      setState((prev) => ({
        ...prev,
        eventBookings: [created, ...prev.eventBookings],
      }));
      return created;
    },
    [demoAllowed, syncEcosystemFromSupabase, user?.id]
  );

  const updateEventBookingStatus = useCallback(
    (eventId: string, status: PrivateEventBooking['status']) => {
      if (!demoAllowed && isUuid(eventId)) {
        const dbStatus = status === 'pending' ? 'requested' : status;
        void dynamicBackendSync.updatePrivateEventStatus(eventId, dbStatus);
      }
      setState((prev) => ({
        ...prev,
        eventBookings: prev.eventBookings.map((e) =>
          e.id === eventId ? { ...e, status } : e
        ),
      }));
    },
    [demoAllowed]
  );

  // --- VERIFIED DINING REVIEWS ---
  const submitVerifiedReview = useCallback(
    (
      input: Omit<VerifiedReview, 'id' | 'helpfulCount' | 'helpfulVoted' | 'date' | 'ownerReply'>
    ): VerifiedReview => {
      if (!demoAllowed && isUuid(input.restaurantId) && user?.id) {
        void dynamicBackendSync
          .insertReview({
            restaurant_id: input.restaurantId,
            customer_profile_id: user.id,
            reservation_id: isUuid(input.reservationId) ? input.reservationId : null,
            booking_code: input.bookingCode || null,
            author_name: input.authorName,
            rating: input.rating,
            food_rating: input.foodRating,
            service_rating: input.serviceRating,
            ambience_rating: input.ambienceRating,
            comment: input.comment,
          })
          .then(() => syncEcosystemFromSupabase());
      }
      const created: VerifiedReview = {
        ...input,
        id: `vrev-${Date.now()}`,
        helpfulCount: 0,
        helpfulVoted: false,
        moderationStatus: 'approved',
        isVisible: true,
        date: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      };
      setState((prev) => ({
        ...prev,
        verifiedReviews: [created, ...prev.verifiedReviews],
      }));
      return created;
    },
    [demoAllowed, syncEcosystemFromSupabase, user?.id]
  );

  const toggleReviewHelpful = useCallback(
    (reviewId: string) => {
      const target = state.verifiedReviews.find((r) => r.id === reviewId);
      const nextVoted = !(target?.helpfulVoted ?? false);
      if (!demoAllowed && isUuid(reviewId) && user?.id) {
        void dynamicBackendSync
          .setReviewHelpfulFeedback(reviewId, user.id, nextVoted)
          .then(() => syncEcosystemFromSupabase());
      }
      setState((prev) => ({
        ...prev,
        verifiedReviews: prev.verifiedReviews.map((r) => {
          if (r.id !== reviewId) return r;
          return {
            ...r,
            helpfulVoted: nextVoted,
            helpfulCount: Math.max(0, r.helpfulCount + (nextVoted ? 1 : -1)),
          };
        }),
      }));
    },
    [demoAllowed, state.verifiedReviews, syncEcosystemFromSupabase, user?.id]
  );

  const reportVerifiedReview = useCallback(
    (reviewId: string, reason: string) => {
      const cleanReason = reason.trim() || 'Flagged by customer for moderation review.';
      if (!demoAllowed && isUuid(reviewId) && user?.id) {
        void dynamicBackendSync
          .reportReviewFeedback(reviewId, user.id, cleanReason)
          .then(() => syncEcosystemFromSupabase());
      }
      setState((prev) => ({
        ...prev,
        verifiedReviews: prev.verifiedReviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                reportCount: (r.reportCount ?? 0) + 1,
                moderationStatus: 'flagged',
              }
            : r
        ),
      }));
    },
    [demoAllowed, syncEcosystemFromSupabase, user?.id]
  );

  const replyToVerifiedReview = useCallback(
    (reviewId: string, replyText: string) => {
      const clean = replyText.trim();
      if (!clean) return;
      if (!demoAllowed && isUuid(reviewId)) {
        void dynamicBackendSync
          .replyToReview(reviewId, clean, user?.id ?? null)
          .then(() => syncEcosystemFromSupabase());
      }
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      setState((prev) => ({
        ...prev,
        verifiedReviews: prev.verifiedReviews.map((r) =>
          r.id === reviewId
            ? { ...r, ownerReply: { text: clean, repliedAt: todayLabel } }
            : r
        ),
      }));
    },
    [demoAllowed, syncEcosystemFromSupabase, user?.id]
  );

  const value = useMemo<RestoraEcosystemContextValue>(
    () => ({
      availablePoints: state.availablePoints,
      lifetimeEarnedPoints: state.lifetimeEarnedPoints,
      redeemedPoints: state.redeemedPoints,
      tierProgress,
      rewardExpiryBreakdown,
      unlockedVoucherIds: state.unlockedVoucherIds,
      rewardCatalog: REWARD_CATALOG,
      rewardHistory: state.rewardHistory,
      redeemReward,
      awardPoints,
      simulateBookingPointsEarn,
      spendRewardPoints,
      waitlistEntries: state.waitlistEntries,
      joinWaitlist,
      advanceWaitlistStatus,
      markWaitlistTableAvailable,
      cancelWaitlistEntry,
      inventoryItems: state.inventoryItems,
      stockLogs: state.stockLogs,
      addInventoryItem,
      updateInventoryItem,
      deleteInventoryItem,
      adjustInventoryStock,
      staffDirectory: state.staffDirectory,
      staffTasks: state.staffTasks,
      updateStaffMember,
      assignStaffTask,
      updateStaffTaskStatus,
      bills: state.bills,
      updateBillSplitMode,
      assignBillItemToParticipant,
      updateCustomParticipantAmounts,
      toggleParticipantPaid,
      updateBillDiscountAndCharges,
      createBillFromOrder,
      eventBookings: state.eventBookings,
      createEventBooking,
      updateEventBookingStatus,
      verifiedReviews: state.verifiedReviews,
      submitVerifiedReview,
      toggleReviewHelpful,
      reportVerifiedReview,
      replyToVerifiedReview,
    }),
    [
      addInventoryItem,
      adjustInventoryStock,
      advanceWaitlistStatus,
      assignBillItemToParticipant,
      assignStaffTask,
      awardPoints,
      cancelWaitlistEntry,
      createBillFromOrder,
      createEventBooking,
      deleteInventoryItem,
      joinWaitlist,
      markWaitlistTableAvailable,
      redeemReward,
      replyToVerifiedReview,
      reportVerifiedReview,
      rewardExpiryBreakdown,
      simulateBookingPointsEarn,
      spendRewardPoints,
      state,
      submitVerifiedReview,
      tierProgress,
      toggleParticipantPaid,
      toggleReviewHelpful,
      updateBillDiscountAndCharges,
      updateBillSplitMode,
      updateCustomParticipantAmounts,
      updateEventBookingStatus,
      updateInventoryItem,
      updateStaffMember,
      updateStaffTaskStatus,
    ]
  );

  return (
    <RestoraEcosystemContext.Provider value={value}>
      {children}
    </RestoraEcosystemContext.Provider>
  );
};

export function useRestoraEcosystem(): RestoraEcosystemContextValue {
  const ctx = useContext(RestoraEcosystemContext);
  if (!ctx) {
    throw new Error('useRestoraEcosystem must be used within RestoraEcosystemProvider');
  }
  return ctx;
}
