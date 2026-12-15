// Pure, deterministic domain logic for RESTORA's extended frontend ecosystem:
// Rewards tiers & redemption, Inventory status & alerts, Smart Billing split calculations,
// Waitlist queue estimation, and Verified Review eligibility & rating analytics.

export type MembershipTier = 'Explorer' | 'Silver' | 'Gold' | 'Platinum' | 'RESTORA Black';

export const MEMBERSHIP_BENEFITS_DISCLAIMER =
  'All membership tiers, points multipliers, and benefits shown are illustrative demo previews until official restaurant program rules are configured.';

export interface MembershipTierDefinition {
  tier: MembershipTier;
  minPoints: number;
  pointsRangeLabel: string;
  multiplier: string;
  tagline: string;
  accentTone: 'explorer' | 'silver' | 'gold' | 'platinum' | 'black';
  benefits: string[];
}

export const MEMBERSHIP_TIER_DEFINITIONS: MembershipTierDefinition[] = [
  {
    tier: 'Explorer',
    minPoints: 0,
    pointsRangeLabel: '0 – 749 pts',
    multiplier: '1× points',
    tagline: 'Welcome access to RESTORA intelligent discovery & dining rewards.',
    accentTone: 'explorer',
    benefits: [
      'Earn simulated dining points on every demo booking (illustrative)',
      'Access to Digital Dining Pass & curated offers gallery',
      'Saved favorite hotels & restaurants synced across views',
    ],
  },
  {
    tier: 'Silver',
    minPoints: 750,
    pointsRangeLabel: '750 – 1,999 pts',
    multiplier: '1.25× points',
    tagline: 'Elevated everyday dining perks and faster table alerts.',
    accentTone: 'silver',
    benefits: [
      '1.25× simulated points earn rate on completed bookings (illustrative)',
      'Complimentary welcome beverage preview on select weekday bookings',
      'Early access to seasonal menu launches and waitlist alerts',
    ],
  },
  {
    tier: 'Gold',
    minPoints: 2000,
    pointsRangeLabel: '2,000 – 4,499 pts',
    multiplier: '1.5× points',
    tagline: 'Priority reservations, chef previews, and curated celebration treats.',
    accentTone: 'gold',
    benefits: [
      '1.5× simulated points earn rate on hotel & fine-dining reservations',
      'Priority waitlist seating & window/terrace preference notes',
      'Complimentary birthday dessert voucher & ₹500 dining credit redemptions',
    ],
  },
  {
    tier: 'Platinum',
    minPoints: 4500,
    pointsRangeLabel: '4,500 – 8,999 pts',
    multiplier: '2× points',
    tagline: 'Signature luxury hospitality access with concierge table curation.',
    accentTone: 'platinum',
    benefits: [
      '2× simulated points earn rate across all RESTORA partner properties',
      'Priority access to private dining rooms and Chef’s Table previews',
      'Complimentary valet & curated wine/mocktail pairing preview (illustrative)',
    ],
  },
  {
    tier: 'RESTORA Black',
    minPoints: 9000,
    pointsRangeLabel: '9,000+ pts',
    multiplier: '3× points',
    tagline: 'By-milestone pinnacle tier for RESTORA’s most distinguished guests.',
    accentTone: 'black',
    benefits: [
      '3× simulated points earn rate across luxury hotels & flagship restaurants',
      'Dedicated concierge table holds & private tasting room invitations',
      'Complimentary Chef’s Tasting pairing & annual luxury dining pass privilege (illustrative)',
    ],
  },
];

export interface TierProgress {
  currentTier: MembershipTier;
  nextTier: MembershipTier | null;
  currentMin: number;
  nextThreshold: number | null;
  progressPercent: number;
  pointsToNext: number;
}

export const TIER_THRESHOLDS: Array<{ tier: MembershipTier; minPoints: number }> =
  MEMBERSHIP_TIER_DEFINITIONS.map((def) => ({
    tier: def.tier,
    minPoints: def.minPoints,
  }));

export function getMembershipTierDefinition(tier: MembershipTier): MembershipTierDefinition {
  return (
    MEMBERSHIP_TIER_DEFINITIONS.find((d) => d.tier === tier) ?? MEMBERSHIP_TIER_DEFINITIONS[0]
  );
}

export function computeMembershipTier(lifetimeEarnedPoints: number): TierProgress {
  const safePoints = Math.max(0, Math.floor(lifetimeEarnedPoints));
  let currentIndex = 0;
  for (let i = TIER_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safePoints >= TIER_THRESHOLDS[i].minPoints) {
      currentIndex = i;
      break;
    }
  }
  const current = TIER_THRESHOLDS[currentIndex];
  const next = TIER_THRESHOLDS[currentIndex + 1] ?? null;

  if (!next) {
    return {
      currentTier: current.tier,
      nextTier: null,
      currentMin: current.minPoints,
      nextThreshold: null,
      progressPercent: 100,
      pointsToNext: 0,
    };
  }

  const span = Math.max(1, next.minPoints - current.minPoints);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safePoints - current.minPoints) / span) * 100))
  );

  return {
    currentTier: current.tier,
    nextTier: next.tier,
    currentMin: current.minPoints,
    nextThreshold: next.minPoints,
    progressPercent,
    pointsToNext: Math.max(0, next.minPoints - safePoints),
  };
}

export interface RewardExpiryTranche {
  id: string;
  points: number;
  expiresOn: string;
  label: string;
  urgency: 'soon' | 'standard' | 'extended';
}

/**
 * Deterministic mock reward expiry schedule that always partitions availablePoints
 * cleanly without losing or inventing points.
 */
export function computeRewardExpiryBreakdown(
  availablePoints: number,
  referenceYear = 2027
): RewardExpiryTranche[] {
  const total = Math.max(0, Math.floor(availablePoints));
  if (total === 0) return [];

  const soonPoints = total >= 400 ? Math.min(420, Math.round(total * 0.22)) : 0;
  const remainingAfterSoon = total - soonPoints;
  const midPoints =
    remainingAfterSoon >= 300 ? Math.round(remainingAfterSoon * 0.6) : remainingAfterSoon;
  const extendedPoints = Math.max(0, remainingAfterSoon - midPoints);

  const tranches: RewardExpiryTranche[] = [];
  if (soonPoints > 0) {
    tranches.push({
      id: 'expiry-soon',
      points: soonPoints,
      expiresOn: `31 Mar ${referenceYear}`,
      label: 'Expiring Soon (Demo Schedule)',
      urgency: 'soon',
    });
  }
  if (midPoints > 0) {
    tranches.push({
      id: 'expiry-mid',
      points: midPoints,
      expiresOn: `31 Dec ${referenceYear}`,
      label: 'Annual Dining Points Validity',
      urgency: 'standard',
    });
  }
  if (extendedPoints > 0) {
    tranches.push({
      id: 'expiry-ext',
      points: extendedPoints,
      expiresOn: `31 Dec ${referenceYear + 1}`,
      label: 'Bonus & Milestone Points',
      urgency: 'extended',
    });
  }
  return tranches;
}

export function canRedeemReward(availablePoints: number, rewardCost: number): boolean {
  return rewardCost > 0 && availablePoints >= rewardCost;
}

// ============================================================================
// SMART INVENTORY STATUS & ALERTS
// ============================================================================
export type InventoryStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export function deriveInventoryStatus(quantity: number, minimumStock: number): InventoryStatus {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= minimumStock) return 'low_stock';
  return 'in_stock';
}

export interface InventoryOverviewMetrics {
  totalIngredients: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalInventoryValueInr: number;
}

export function computeInventoryOverview(
  items: Array<{ quantity: number; minimumStock: number; purchasePriceInr: number }>
): InventoryOverviewMetrics {
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let totalInventoryValueInr = 0;

  for (const item of items) {
    const status = deriveInventoryStatus(item.quantity, item.minimumStock);
    if (status === 'in_stock') inStockCount += 1;
    else if (status === 'low_stock') lowStockCount += 1;
    else outOfStockCount += 1;
    totalInventoryValueInr += Math.max(0, item.quantity) * Math.max(0, item.purchasePriceInr);
  }

  return {
    totalIngredients: items.length,
    inStockCount,
    lowStockCount,
    outOfStockCount,
    totalInventoryValueInr: Math.round(totalInventoryValueInr),
  };
}

// ============================================================================
// SMART BILLING & SPLIT PAYMENTS
// ============================================================================
export type SplitBillMode = 'equal' | 'by_item' | 'custom';
export type BillPaymentStatus = 'pending' | 'partially_paid' | 'paid' | 'cancelled';

export interface BillLineItem {
  id: string;
  name: string;
  quantity: number;
  unitPriceInr: number;
  assignedTo?: string; // participant id when split by item
}

export interface BillTotals {
  subtotalInr: number;
  discountInr: number;
  taxInr: number;
  serviceChargeInr: number;
  finalTotalInr: number;
}

export function calculateBillTotals(
  items: BillLineItem[],
  options: {
    taxRate?: number;
    serviceChargeRate?: number;
    discountInr?: number;
  } = {}
): BillTotals {
  const taxRate = options.taxRate ?? 0.05;
  const serviceChargeRate = options.serviceChargeRate ?? 0.05;
  const subtotalInr = Math.round(
    items.reduce((sum, item) => sum + item.quantity * item.unitPriceInr, 0)
  );
  const discountInr = Math.min(subtotalInr, Math.max(0, Math.round(options.discountInr ?? 0)));
  const taxableBase = Math.max(0, subtotalInr - discountInr);
  const taxInr = Math.round(taxableBase * taxRate);
  const serviceChargeInr = Math.round(taxableBase * serviceChargeRate);
  const finalTotalInr = Math.max(0, taxableBase + taxInr + serviceChargeInr);

  return {
    subtotalInr,
    discountInr,
    taxInr,
    serviceChargeInr,
    finalTotalInr,
  };
}

export function splitAmountEqually(finalTotalInr: number, participantCount: number): number[] {
  const count = Math.max(1, Math.floor(participantCount));
  const total = Math.max(0, Math.round(finalTotalInr));
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, idx) => base + (idx < remainder ? 1 : 0));
}

export function splitByAssignedItems(
  items: BillLineItem[],
  participantIds: string[],
  totals: BillTotals
): Record<string, number> {
  const result: Record<string, number> = {};
  if (participantIds.length === 0) return result;
  for (const id of participantIds) result[id] = 0;

  const fallbackId = participantIds[0];
  let assignedSubtotal = 0;

  for (const item of items) {
    const lineTotal = item.quantity * item.unitPriceInr;
    const owner =
      item.assignedTo && participantIds.includes(item.assignedTo) ? item.assignedTo : fallbackId;
    result[owner] += lineTotal;
    assignedSubtotal += lineTotal;
  }

  if (assignedSubtotal <= 0) {
    const eq = splitAmountEqually(totals.finalTotalInr, participantIds.length);
    participantIds.forEach((id, idx) => {
      result[id] = eq[idx];
    });
    return result;
  }

  // Proportionally distribute tax, service charge, and discount while reconciling rounding remainder
  let running = 0;
  participantIds.forEach((id, idx) => {
    if (idx === participantIds.length - 1) {
      result[id] = Math.max(0, totals.finalTotalInr - running);
    } else {
      const share = Math.round((result[id] / assignedSubtotal) * totals.finalTotalInr);
      result[id] = Math.max(0, share);
      running += result[id];
    }
  });

  return result;
}

export function deriveBillPaymentStatus(
  participants: Array<{ amountInr: number; paid: boolean }>,
  isCancelled = false
): BillPaymentStatus {
  if (isCancelled) return 'cancelled';
  if (participants.length === 0) return 'pending';
  const paidCount = participants.filter((p) => p.paid).length;
  if (paidCount === 0) return 'pending';
  if (paidCount === participants.length) return 'paid';
  return 'partially_paid';
}

// ============================================================================
// SMART WAITLIST QUEUE CALCULATION
// ============================================================================
export type WaitlistStatus =
  | 'joined'
  | 'waiting'
  | 'almost_ready'
  | 'table_available'
  | 'cancelled';

export function computeEstimatedWaitMinutes(queuePosition: number, partySize: number): number {
  if (queuePosition <= 0) return 0;
  const partyFactor = partySize >= 6 ? 8 : partySize >= 4 ? 4 : 0;
  return Math.max(5, queuePosition * 9 + partyFactor);
}

export function getNextWaitlistStatus(current: WaitlistStatus): WaitlistStatus | null {
  switch (current) {
    case 'joined':
      return 'waiting';
    case 'waiting':
      return 'almost_ready';
    case 'almost_ready':
      return 'table_available';
    default:
      return null;
  }
}

// ============================================================================
// VERIFIED REVIEWS ELIGIBILITY & RATING DISTRIBUTION
// ============================================================================
export interface ReviewRatingSummary {
  averageOverall: number;
  averageFood: number;
  averageService: number;
  averageAmbience: number;
  totalReviews: number;
  distribution: Array<{ stars: number; count: number; percent: number }>;
}

export function computeReviewSummary(
  reviews: Array<{
    rating: number;
    foodRating: number;
    serviceRating: number;
    ambienceRating: number;
  }>
): ReviewRatingSummary {
  const total = reviews.length;
  if (total === 0) {
    return {
      averageOverall: 0,
      averageFood: 0,
      averageService: 0,
      averageAmbience: 0,
      totalReviews: 0,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, percent: 0 })),
    };
  }

  const avg = (vals: number[]) =>
    Math.round((vals.reduce((s, v) => s + v, 0) / total) * 10) / 10;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
    return {
      stars,
      count,
      percent: Math.round((count / total) * 100),
    };
  });

  return {
    averageOverall: avg(reviews.map((r) => r.rating)),
    averageFood: avg(reviews.map((r) => r.foodRating)),
    averageService: avg(reviews.map((r) => r.serviceRating)),
    averageAmbience: avg(reviews.map((r) => r.ambienceRating)),
    totalReviews: total,
    distribution,
  };
}

export function findEligibleCompletedReservations<
  T extends { id: string; restaurantId: string; status: string }
>(reservations: T[], restaurantId: string, alreadyReviewedReservationIds: string[]): T[] {
  const reviewedSet = new Set(alreadyReviewedReservationIds);
  return reservations.filter(
    (r) =>
      r.restaurantId === restaurantId &&
      r.status === 'completed' &&
      !reviewedSet.has(r.id)
  );
}
