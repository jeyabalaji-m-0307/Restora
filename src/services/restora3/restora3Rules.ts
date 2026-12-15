import type { Restaurant } from '../../types';

export type SpicePreference = 'mild' | 'medium' | 'bold';
export type AmbiencePreference = 'heritage' | 'coastal' | 'rooftop' | 'intimate' | 'family';
export type SeatingPreference = 'any' | 'indoor' | 'outdoor';
export type DietaryTag = 'veg' | 'vegan' | 'gluten_free' | 'jain_friendly' | 'seafood_lover' | 'halal';

export interface TasteProfile {
  favoriteCuisines: string[];
  dietaryTags: DietaryTag[];
  spicePreference: SpicePreference;
  ambience: AmbiencePreference;
  maxPriceTier: 1 | 2 | 3 | 4;
  preferredCity: string;
  preferredDestinations?: string[];
  seatingPreference?: SeatingPreference;
  diningOccasions?: string[];
  accessibilityRequired: boolean;
}

export interface TasteMatchResult {
  restaurantId: string;
  score: number;
  reasons: string[];
}

export interface RestaurantComparisonRow {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  rating: number;
  reviewCount: number;
  priceTier: number;
  distanceKm: number;
  stepFreeAccess: boolean;
  specialOffer: string;
  highlights: string[];
}

export interface GroupSplitBreakdown {
  guestCount: number;
  estimatedPerPersonInr: number;
  subtotalInr: number;
  gstInr: number;
  serviceChargeInr: number;
  grandTotalInr: number;
  perGuestFinalInr: number;
}

export interface BranchRecord {
  id: string;
  name: string;
  city: string;
  managerName: string;
  status: 'open' | 'busy' | 'maintenance';
  activeTables: number;
  totalTables: number;
  dailyRevenueInr: number;
  dailyCovers: number;
  staffOnDuty: number;
  avgRating: number;
  openIncidents: number;
}

export interface DemandForecastDay {
  dayLabel: string;
  dateLabel: string;
  projectedCovers: number;
  projectedRevenueInr: number;
  peakWindow: string;
  recommendedStaff: number;
  confidenceLabel: 'Simulated High' | 'Simulated Medium';
}

export type WasteCategory = 'Prep Trim' | 'Plate Return' | 'Spoilage' | 'Overproduction';

export interface FoodWasteEntry {
  id: string;
  date: string;
  branchName: string;
  itemName: string;
  category: WasteCategory;
  weightKg: number;
  estimatedLossInr: number;
  divertedToCompost: boolean;
  notes?: string;
}

export interface SustainabilitySummary {
  totalWasteKg: number;
  totalLossInr: number;
  compostedKg: number;
  diversionRatePct: number;
  sustainabilityScore: number;
  categoryBreakdown: Array<{ category: WasteCategory; weightKg: number; lossInr: number }>;
  topActionTip: string;
}

export type ActivityPortal = 'customer' | 'staff' | 'owner' | 'admin';

export interface UnifiedActivityEntry {
  id: string;
  timestamp: string;
  portal: ActivityPortal;
  category: 'reservation' | 'order' | 'payment' | 'incident' | 'support' | 'inventory' | 'governance';
  actor: string;
  title: string;
  detail: string;
}

/**
 * Computes a transparent 0-100 personalized match score for a restaurant
 * using the customer's AI Taste Profile preferences.
 */
export function computeTasteMatchScore(
  restaurant: Restaurant,
  profile: TasteProfile
): TasteMatchResult {
  let score = 58;
  const reasons: string[] = [];

  const hay = `${restaurant.name} ${restaurant.cuisine} ${restaurant.description ?? ''} ${restaurant.neighborhood ?? ''}`.toLowerCase();

  // Cuisine affinity (+18 max)
  const matchedCuisine = profile.favoriteCuisines.find((c) =>
    hay.includes(c.toLowerCase().trim())
  );
  if (matchedCuisine) {
    score += 16;
    reasons.push(`Matches ${matchedCuisine} preference`);
  }

  // Budget fit (+10)
  if (restaurant.price_tier <= profile.maxPriceTier) {
    score += 10;
    reasons.push('Fits your dining budget');
  } else {
    score -= 8;
  }

  // City match (+8)
  if (
    profile.preferredCity &&
    profile.preferredCity !== 'All Cities' &&
    restaurant.city.toLowerCase() === profile.preferredCity.toLowerCase()
  ) {
    score += 8;
    reasons.push(`Located in ${restaurant.city}`);
  }

  // Ambience signal (+8)
  const ambienceKeywords: Record<AmbiencePreference, string[]> = {
    heritage: ['palace', 'courtyard', 'heritage', 'haveli', 'royal', 'lake'],
    coastal: ['coastal', 'beach', 'sea', 'goa', 'shore', 'breeze'],
    rooftop: ['rooftop', 'terrace', 'sky', 'sunset', 'panoramic'],
    intimate: ['candle', 'intimate', 'private', 'courtyard', 'romantic'],
    family: ['family', 'spacious', 'sharing', 'garden', 'banquet'],
  };
  if (ambienceKeywords[profile.ambience].some((kw) => hay.includes(kw))) {
    score += 8;
    reasons.push(`${profile.ambience[0].toUpperCase()}${profile.ambience.slice(1)} ambience`);
  }

  // Rating bonus (+5)
  const rating = Number(restaurant.rating_avg ?? 4.6);
  if (rating >= 4.8) {
    score += 5;
    reasons.push(`Top rated ${rating.toFixed(1)}★`);
  }

  if (reasons.length === 0) {
    reasons.push('Curated RESTORA dining room');
  }

  return {
    restaurantId: restaurant.id,
    score: Math.max(45, Math.min(99, Math.round(score))),
    reasons: reasons.slice(0, 3),
  };
}

/**
 * Normalizes up to 3 restaurants for side-by-side comparison.
 */
export function buildRestaurantComparison(restaurants: Restaurant[]): {
  rows: RestaurantComparisonRow[];
  bestRatedId: string | null;
  bestValueId: string | null;
  closestId: string | null;
} {
  const capped = restaurants.slice(0, 3);
  const rows: RestaurantComparisonRow[] = capped.map((r, idx) => ({
    id: r.id,
    name: r.name,
    city: r.city,
    cuisine: r.cuisine,
    rating: Number(r.rating_avg ?? 4.7),
    reviewCount: Number(r.review_count ?? 120),
    priceTier: r.price_tier,
    distanceKm: Number(r.distance_km ?? 2.4 + idx * 0.9),
    stepFreeAccess: r.price_tier >= 2 || idx % 2 === 0,
    specialOffer: r.special_offer_label ?? 'Complimentary welcome beverage',
    highlights: [
      r.neighborhood ? `${r.neighborhood}, ${r.city}` : r.city,
      `${'₹'.repeat(Math.max(1, Math.min(4, r.price_tier)))} tier`,
      'Interactive Floor Plan + QR Menu',
    ],
  }));

  if (rows.length === 0) {
    return { rows: [], bestRatedId: null, bestValueId: null, closestId: null };
  }

  const bestRatedId = [...rows].sort((a, b) => b.rating - a.rating)[0].id;
  const bestValueId = [...rows].sort(
    (a, b) => a.priceTier - b.priceTier || b.rating - a.rating
  )[0].id;
  const closestId = [...rows].sort((a, b) => a.distanceKm - b.distanceKm)[0].id;

  return { rows, bestRatedId, bestValueId, closestId };
}

/**
 * Computes transparent INR split estimation for Group Dining Planner.
 */
export function calculateGroupSplit(
  guestCount: number,
  estimatedPerPersonInr: number,
  includeServiceCharge: boolean = true
): GroupSplitBreakdown {
  const safeGuests = Math.max(2, Math.min(40, Math.round(guestCount)));
  const safePerPerson = Math.max(250, Math.round(estimatedPerPersonInr));
  const subtotalInr = safeGuests * safePerPerson;
  const gstInr = Math.round(subtotalInr * 0.05);
  const serviceChargeInr = includeServiceCharge ? Math.round(subtotalInr * 0.05) : 0;
  const grandTotalInr = subtotalInr + gstInr + serviceChargeInr;
  const perGuestFinalInr = Math.ceil(grandTotalInr / safeGuests);

  return {
    guestCount: safeGuests,
    estimatedPerPersonInr: safePerPerson,
    subtotalInr,
    gstInr,
    serviceChargeInr,
    grandTotalInr,
    perGuestFinalInr,
  };
}

/**
 * Deterministic 7-day simulated demand forecast based on active branches.
 */
export function computeDemandForecast(branches: BranchRecord[]): DemandForecastDay[] {
  const openBranches = branches.filter((b) => b.status !== 'maintenance');
  const activePool = openBranches.length > 0 ? openBranches : branches;
  const baseCovers = activePool.reduce((sum, b) => sum + b.dailyCovers, 0) || 180;
  const baseRevenue = activePool.reduce((sum, b) => sum + b.dailyRevenueInr, 0) || 260000;
  const avgSpend = baseRevenue / Math.max(1, baseCovers);

  const dayPatterns: Array<{
    dayLabel: string;
    multiplier: number;
    peakWindow: string;
    confidence: 'Simulated High' | 'Simulated Medium';
  }> = [
    { dayLabel: 'Mon', multiplier: 0.82, peakWindow: '19:30 – 21:00', confidence: 'Simulated High' },
    { dayLabel: 'Tue', multiplier: 0.88, peakWindow: '19:30 – 21:15', confidence: 'Simulated High' },
    { dayLabel: 'Wed', multiplier: 0.96, peakWindow: '20:00 – 21:30', confidence: 'Simulated High' },
    { dayLabel: 'Thu', multiplier: 1.05, peakWindow: '20:00 – 21:45', confidence: 'Simulated High' },
    { dayLabel: 'Fri', multiplier: 1.28, peakWindow: '19:30 – 22:30', confidence: 'Simulated High' },
    { dayLabel: 'Sat', multiplier: 1.42, peakWindow: '19:00 – 22:45', confidence: 'Simulated Medium' },
    { dayLabel: 'Sun', multiplier: 1.22, peakWindow: '13:00 – 15:00 & 19:30', confidence: 'Simulated Medium' },
  ];

  const today = new Date();
  return dayPatterns.map((pattern, index) => {
    const d = new Date(today);
    d.setDate(today.getDate() + index);
    const projectedCovers = Math.round(baseCovers * pattern.multiplier);
    const projectedRevenueInr = Math.round(projectedCovers * avgSpend);
    const recommendedStaff = Math.max(6, Math.ceil(projectedCovers / 18));

    return {
      dayLabel: pattern.dayLabel,
      dateLabel: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      projectedCovers,
      projectedRevenueInr,
      peakWindow: pattern.peakWindow,
      recommendedStaff,
      confidenceLabel: pattern.confidence,
    };
  });
}

/**
 * Computes food waste analytics & sustainability score (0-100).
 */
export function computeSustainabilityMetrics(entries: FoodWasteEntry[]): SustainabilitySummary {
  const categories: WasteCategory[] = [
    'Prep Trim',
    'Plate Return',
    'Spoilage',
    'Overproduction',
  ];

  const totalWasteKg = Number(
    entries.reduce((sum, e) => sum + Math.max(0, e.weightKg), 0).toFixed(1)
  );
  const totalLossInr = Math.round(
    entries.reduce((sum, e) => sum + Math.max(0, e.estimatedLossInr), 0)
  );
  const compostedKg = Number(
    entries
      .filter((e) => e.divertedToCompost)
      .reduce((sum, e) => sum + Math.max(0, e.weightKg), 0)
      .toFixed(1)
  );

  const diversionRatePct =
    totalWasteKg > 0 ? Math.round((compostedKg / totalWasteKg) * 100) : 100;

  const categoryBreakdown = categories.map((cat) => {
    const subset = entries.filter((e) => e.category === cat);
    return {
      category: cat,
      weightKg: Number(subset.reduce((s, e) => s + e.weightKg, 0).toFixed(1)),
      lossInr: Math.round(subset.reduce((s, e) => s + e.estimatedLossInr, 0)),
    };
  });

  // Higher diversion + lower spoilage/overproduction boosts score
  const avoidableKg = categoryBreakdown
    .filter((c) => c.category === 'Spoilage' || c.category === 'Overproduction')
    .reduce((s, c) => s + c.weightKg, 0);
  const rawScore = 64 + Math.round(diversionRatePct * 0.34) - Math.round(avoidableKg * 1.4);
  const sustainabilityScore = Math.max(35, Math.min(98, rawScore));

  const worst = [...categoryBreakdown].sort((a, b) => b.weightKg - a.weightKg)[0];
  const tipMap: Record<WasteCategory, string> = {
    'Prep Trim': 'Repurpose vegetable and herb trimmings into daily stock reductions.',
    'Plate Return': 'Review portion sizing on top-returned mains and offer half-portion options.',
    Spoilage: 'Tighten FIFO par rotation and link cold-storage alerts to Smart Inventory.',
    Overproduction: 'Align batch prep quantities with the 7-Day Simulated Demand Forecast.',
  };

  return {
    totalWasteKg,
    totalLossInr,
    compostedKg,
    diversionRatePct,
    sustainabilityScore,
    categoryBreakdown,
    topActionTip: worst && worst.weightKg > 0 ? tipMap[worst.category] : 'Zero waste logged — keep logging daily kitchen weights.',
  };
}

/**
 * Filters the Unified Activity Timeline across Customer, Staff, Owner, and Admin portals.
 */
export function filterActivityTimeline(
  entries: UnifiedActivityEntry[],
  portalFilter: ActivityPortal | 'all',
  query: string
): UnifiedActivityEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (portalFilter !== 'all' && entry.portal !== portalFilter) return false;
    if (!q) return true;
    const hay = `${entry.title} ${entry.detail} ${entry.actor} ${entry.category}`.toLowerCase();
    return hay.includes(q);
  });
}
