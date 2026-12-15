import type { DemoReservation, DemoFloorTable } from '../../data/indianDemoData';
import type { DemoPaymentRecord } from '../payments/paymentRules';
import type { TrackedFoodOrder } from '../../types/order';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';
import type { MembershipTierConfig } from '../../hooks/useRestora3Ecosystem';
import type { BranchRecord } from '../restora3/restora3Rules';

export interface InsightsMenuItemInput {
  id: string;
  name: string;
  category_id: string;
  price_cents: number;
  dietary?: string;
}

export interface InsightsReviewInput {
  rating: number;
}

export type InsightsDatePreset = '7d' | '30d' | '90d' | 'all' | 'custom';
export type InsightsChartMetric = 'grossSales' | 'reservations' | 'utilization';
export type InsightsReportDatasetKey = 'summary' | 'menu' | 'branches' | 'forecast';
export type SortDirection = 'asc' | 'desc';

export interface InsightsFilterState {
  datePreset: InsightsDatePreset;
  customStart: string;
  customEnd: string;
  branchId: string; // 'all' or specific BranchUnit.id
}

export interface BusinessAnalyticsSnapshot {
  scope: 'owner' | 'admin';
  branchLabel: string;
  periodLabel: string;
  grossSalesInr: number;
  demoPaymentTotalInr: number;
  demoPaymentsCount: number;
  refundedPaymentsCount: number;
  reservationVolume: number;
  confirmedReservations: number;
  cancelledReservations: number;
  noShowReservations: number;
  averageBookingValueInr: number;
  tableUtilizationPct: number;
  avgOrderCompletionMinutes: number;
  topMenuDishName: string;
  topMenuDishOrders: number;
  customerRetentionPct: number;
  returningGuestCount: number;
  newGuestCount: number;
  averageReviewRating: number;
  reviewCount: number;
  membershipActiveCount: number;
  membershipPointsRedeemed: number;
  series: Array<{
    label: string;
    grossSales: number;
    reservations: number;
    utilization: number;
  }>;
  simulationDisclosure: string;
}

export interface DemoForecastDay {
  dayLabel: string;
  dateLabel: string;
  busynessLevel: 'Steady' | 'High' | 'Peak';
  expectedReservations: number;
  projectedCovers: number;
  peakWindow: string;
  recommendedFloorStaff: number;
  recommendedKitchenStaff: number;
}

export interface DemoDiningHourPoint {
  hour: string;
  demandIndex: number; // 0-100
  expectedCovers: number;
}

export interface DemoIngredientRequirement {
  id: string;
  ingredientName: string;
  unit: string;
  currentStock: number;
  estimated7DayNeed: number;
  projectedGap: number;
  status: 'sufficient' | 'reorder_soon' | 'urgent_shortfall';
}

export interface DemoDemandForecastReport {
  isDemoEstimate: true;
  disclaimer: string;
  branchLabel: string;
  dailyForecast: DemoForecastDay[];
  popularDiningHours: DemoDiningHourPoint[];
  menuDemand: Array<{
    dishName: string;
    category: string;
    projected7DayPortions: number;
    peakShift: 'Lunch' | 'Dinner';
  }>;
  ingredientRequirements: DemoIngredientRequirement[];
  peakDayLabel: string;
  totalExpectedReservations: number;
  peakStaffingTotal: number;
}

export interface MenuIntelligenceItem {
  id: string;
  name: string;
  category: string;
  priceInr: number;
  ordersCount: number;
  simulatedRevenueInr: number;
  demoCostInr: number | null; // null when cost data is unavailable — never invented
  simulatedMarginPct: number | null; // null when cost data is unavailable
  rating: number;
  performanceBand: 'Best Performer' | 'Steady Contributor' | 'Low Performer';
  reviewNote: string;
}

export interface MenuIntelligenceReport {
  items: MenuIntelligenceItem[];
  bestPerformers: MenuIntelligenceItem[];
  lowPerformers: MenuIntelligenceItem[];
  popularCategories: Array<{
    category: string;
    orderCount: number;
    sharePct: number;
    avgPriceInr: number;
  }>;
  averageItemPriceInr: number;
  costCoverageCount: number;
  reviewPatterns: Array<{
    theme: string;
    mentions: number;
    sentiment: 'Positive' | 'Mixed' | 'Watch';
    summary: string;
  }>;
  costDisclaimer: string;
}

export interface CustomerIntelligenceSnapshot {
  privacyNotice: string;
  popularCuisines: Array<{ cuisine: string; sharePct: number; growthLabel: string }>;
  diningOccasions: Array<{ occasion: string; sharePct: number; avgPartySize: number }>;
  reservationPatterns: Array<{ window: string; sharePct: number; avgLeadDays: number }>;
  repeatBookingTrends: Array<{ cohort: string; sharePct: number; visitsRange: string }>;
  membershipDistribution: Array<{ tierName: string; memberCount: number; sharePct: number }>;
  satisfactionBreakdown: {
    overallScore: number;
    totalVerifiedReviews: number;
    foodScore: number;
    serviceScore: number;
    ambienceScore: number;
    starBuckets: Array<{ stars: number; pct: number }>;
  };
}

export interface InsightsAssistantAnswer {
  question: string;
  headline: string;
  summary: string;
  highlights: string[];
  recommendedAction: string;
  isSimulated: true;
  disclaimer: string;
}

export const SUGGESTED_INSIGHTS_QUESTIONS = [
  'Which dishes are most popular?',
  'Which dining periods have the most demand?',
  'Which tables are underutilized?',
  'Which items need stock attention?',
  'How are the branches performing?',
] as const;

// Optional demo ingredient cost reference ONLY for a subset of signature dishes.
// Dishes absent from this map explicitly report null ("Cost data unavailable") so costs are never fabricated.
const DEMO_KNOWN_DISH_COSTS_INR: Record<string, number> = {
  'Mewari Lal Maas': 320,
  '24-Hour Copper Handi Dal Makhani': 165,
  'Galouti Lamb Kebabs on Ulte Tawe Paratha': 285,
  'Smoked Paneer Angara Tikka': 175,
  'Malabar Coconut Prawn Moilee': 310,
  'Nizami Subz Zafrani Dum Biryani': 210,
};

const PERIOD_SCALE_MAP: Record<InsightsDatePreset, { factor: number; label: string }> = {
  '7d': { factor: 1, label: 'Last 7 Days (Demo Window)' },
  '30d': { factor: 4.1, label: 'Last 30 Days (Demo Window)' },
  '90d': { factor: 11.8, label: 'Last 90 Days (Demo Window)' },
  all: { factor: 14.5, label: 'All Demo History' },
  custom: { factor: 1.6, label: 'Custom Demo Range' },
};

function getBranchScaleFactor(branches: BranchRecord[], branchId: string, scope: 'owner' | 'admin'): {
  factor: number;
  label: string;
  selectedBranches: BranchRecord[];
} {
  if (branchId && branchId !== 'all') {
    const match = branches.find((b) => b.id === branchId);
    if (match) {
      const avgDailyRev =
        branches.reduce((acc, b) => acc + b.dailyRevenueInr, 0) / Math.max(1, branches.length);
      const ratio = avgDailyRev > 0 ? match.dailyRevenueInr / avgDailyRev : 1;
      return {
        factor: Number(Math.max(0.45, Math.min(1.6, ratio)).toFixed(2)),
        label: `${match.name} (${match.city})`,
        selectedBranches: [match],
      };
    }
  }
  const activeCount = Math.max(1, branches.length);
  return {
    factor: scope === 'admin' ? activeCount : 1,
    label: scope === 'admin' ? `All Network Properties (${activeCount})` : 'All Owner Branches',
    selectedBranches: branches,
  };
}

export interface ComputeAnalyticsInput {
  scope: 'owner' | 'admin';
  filters: InsightsFilterState;
  payments: DemoPaymentRecord[];
  reservations: DemoReservation[];
  orders: TrackedFoodOrder[];
  tables: DemoFloorTable[];
  reviews: InsightsReviewInput[];
  branches: BranchRecord[];
  membershipTiers: MembershipTierConfig[];
}

export function computeBusinessAnalyticsSnapshot(
  input: ComputeAnalyticsInput
): BusinessAnalyticsSnapshot {
  const { scope, filters, payments, reservations, orders, tables, reviews, branches, membershipTiers } =
    input;
  const periodInfo = PERIOD_SCALE_MAP[filters.datePreset] ?? PERIOD_SCALE_MAP['7d'];
  const branchInfo = getBranchScaleFactor(branches, filters.branchId, scope);

  const combinedScale = periodInfo.factor * branchInfo.factor;

  // Demo payment totals directly from shared simulated payment ledger
  const paidDemoPayments = payments.filter((p) => p.status === 'paid_demo');
  const refundedPaymentsCount = payments.filter((p) => p.status === 'refunded_demo').length;
  const rawDemoPaymentSum = paidDemoPayments.reduce((sum, p) => sum + p.amount, 0);

  // Branch baseline simulated gross sales (clearly labeled simulated)
  const branchBaseDailyRevenue = branchInfo.selectedBranches.reduce(
    (sum, b) => sum + b.dailyRevenueInr,
    0
  );
  const grossSalesInr = Math.round(
    (branchBaseDailyRevenue > 0 ? branchBaseDailyRevenue * 7 : 185000 * 7) *
      (filters.branchId === 'all' && scope === 'owner' ? 0.34 : 1) *
      periodInfo.factor +
      rawDemoPaymentSum
  );

  const demoPaymentTotalInr = Math.round(
    rawDemoPaymentSum * (filters.datePreset === '7d' ? 1 : Math.min(4, periodInfo.factor * 0.5))
  );

  // Reservations & booking reliability
  const baseWeeklyRes = branchInfo.selectedBranches.reduce(
    (sum, b) => sum + Math.round(b.dailyCovers * 2.1),
    0
  );
  const reservationVolume = Math.max(
    reservations.length,
    Math.round(
      (baseWeeklyRes > 0 ? baseWeeklyRes : 180) *
        (filters.branchId === 'all' && scope === 'owner' ? 0.35 : 1) *
        periodInfo.factor
    )
  );
  const cancelledReservations = Math.round(reservationVolume * 0.055);
  const noShowReservations = Math.round(reservationVolume * 0.025);
  const confirmedReservations = Math.max(
    0,
    reservationVolume - cancelledReservations - noShowReservations
  );

  const averageBookingValueInr =
    confirmedReservations > 0 ? Math.round(grossSalesInr / confirmedReservations) : 0;

  // Table utilization combining branch occupancy + live floor tables
  const branchTotalTables = branchInfo.selectedBranches.reduce((s, b) => s + b.totalTables, 0);
  const branchOccupiedTables = branchInfo.selectedBranches.reduce((s, b) => s + b.activeTables, 0);
  const floorBusyTables = tables.filter(
    (t) => t.status === 'occupied' || t.status === 'reserved'
  ).length;
  const tableUtilizationPct =
    branchTotalTables > 0
      ? Math.round((branchOccupiedTables / branchTotalTables) * 100)
      : tables.length > 0
      ? Math.round((floorBusyTables / tables.length) * 100)
      : 68;

  // Order completion time from tracked orders
  const avgOrderCompletionMinutes =
    orders.length > 0
      ? Math.round(
          orders.reduce((sum, o) => sum + Math.max(12, o.items.length * 5 + 6), 0) / orders.length
        )
      : 19;

  // Top dish from tracked orders
  const dishCounts = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      dishCounts.set(item.name, (dishCounts.get(item.name) ?? 0) + item.quantity);
    }
  }
  const sortedDishes = Array.from(dishCounts.entries()).sort((a, b) => b[1] - a[1]);
  const topMenuDishName = sortedDishes[0]?.[0] ?? 'Mewari Lal Maas';
  const topMenuDishOrders = Math.round((sortedDishes[0]?.[1] ?? 4) * Math.max(12, combinedScale * 18));

  // Customer retention (aggregated mock cohort ratio)
  const returningGuestCount = Math.round(confirmedReservations * 0.62);
  const newGuestCount = Math.max(0, confirmedReservations - returningGuestCount);
  const customerRetentionPct =
    confirmedReservations > 0
      ? Math.round((returningGuestCount / confirmedReservations) * 100)
      : 62;

  // Reviews
  const averageReviewRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
      : 4.82;

  // Membership activity
  const membershipActiveCount = Math.round(
    (membershipTiers.length * 145 + confirmedReservations * 0.45) * (scope === 'admin' ? 1.8 : 0.7)
  );
  const membershipPointsRedeemed = Math.round(membershipActiveCount * 320);

  // Build chart series (7 points)
  const baseLabels =
    filters.datePreset === '90d'
      ? ['W1', 'W3', 'W5', 'W7', 'W9', 'W11', 'W13']
      : filters.datePreset === '30d'
      ? ['Day 1', 'Day 5', 'Day 10', 'Day 15', 'Day 20', 'Day 25', 'Day 30']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayWeights = [0.76, 0.82, 0.91, 1.02, 1.24, 1.38, 1.18];
  const avgBucketSales = grossSalesInr / dayWeights.reduce((a, b) => a + b, 0);
  const avgBucketRes = reservationVolume / dayWeights.reduce((a, b) => a + b, 0);

  const series = baseLabels.map((label, idx) => {
    const w = dayWeights[idx] ?? 1;
    return {
      label,
      grossSales: Math.round(avgBucketSales * w),
      reservations: Math.max(1, Math.round(avgBucketRes * w)),
      utilization: Math.min(98, Math.max(38, Math.round(tableUtilizationPct * (0.78 + w * 0.22)))),
    };
  });

  const periodLabel =
    filters.datePreset === 'custom' && filters.customStart && filters.customEnd
      ? `${filters.customStart} to ${filters.customEnd} (Demo Window)`
      : periodInfo.label;

  return {
    scope,
    branchLabel: branchInfo.label,
    periodLabel,
    grossSalesInr,
    demoPaymentTotalInr,
    demoPaymentsCount: paidDemoPayments.length,
    refundedPaymentsCount,
    reservationVolume,
    confirmedReservations,
    cancelledReservations,
    noShowReservations,
    averageBookingValueInr,
    tableUtilizationPct,
    avgOrderCompletionMinutes,
    topMenuDishName,
    topMenuDishOrders,
    customerRetentionPct,
    returningGuestCount,
    newGuestCount,
    averageReviewRating,
    reviewCount: reviews.length,
    membershipActiveCount,
    membershipPointsRedeemed,
    series,
    simulationDisclosure:
      'Simulated Demo Financials: All gross sales, payment totals, and commercial ratios are derived from local mock datasets and do not represent live or audited accounting revenue.',
  };
}

export function buildDemoDemandForecast(params: {
  branches: BranchRecord[];
  branchId: string;
  inventory: InventoryItem[];
  menuItems: InsightsMenuItemInput[];
}): DemoDemandForecastReport {
  const { branches, branchId, inventory, menuItems } = params;
  const scopedBranches =
    branchId !== 'all' ? branches.filter((b) => b.id === branchId) : branches;
  const activeBranches = scopedBranches.length > 0 ? scopedBranches : branches;

  const baseDailyCovers = Math.max(
    80,
    activeBranches.reduce((sum, b) => sum + b.dailyCovers, 0)
  );
  const baseStaff = Math.max(
    10,
    activeBranches.reduce((sum, b) => sum + b.staffOnDuty, 0)
  );

  const daySpecs = [
    { dayLabel: 'Mon', dateLabel: 'Dec 15', mult: 0.78, peakWindow: '19:30 – 21:30' },
    { dayLabel: 'Tue', dateLabel: 'Dec 16', mult: 0.84, peakWindow: '19:30 – 21:45' },
    { dayLabel: 'Wed', dateLabel: 'Dec 17', mult: 0.94, peakWindow: '19:15 – 22:00' },
    { dayLabel: 'Thu', dateLabel: 'Dec 18', mult: 1.06, peakWindow: '19:00 – 22:15' },
    { dayLabel: 'Fri', dateLabel: 'Dec 19', mult: 1.28, peakWindow: '19:00 – 22:45' },
    { dayLabel: 'Sat', dateLabel: 'Dec 20', mult: 1.42, peakWindow: '18:45 – 23:00' },
    { dayLabel: 'Sun', dateLabel: 'Dec 21', mult: 1.22, peakWindow: '12:30 – 15:00 & 19:00 – 22:00' },
  ];

  const dailyForecast: DemoForecastDay[] = daySpecs.map((d) => {
    const projectedCovers = Math.round(baseDailyCovers * d.mult);
    const expectedReservations = Math.round(projectedCovers / 3.1);
    const totalStaff = Math.max(8, Math.round(baseStaff * (0.82 + d.mult * 0.25)));
    const recommendedKitchenStaff = Math.max(3, Math.round(totalStaff * 0.36));
    const recommendedFloorStaff = Math.max(5, totalStaff - recommendedKitchenStaff);
    const busynessLevel: DemoForecastDay['busynessLevel'] =
      d.mult >= 1.25 ? 'Peak' : d.mult >= 1.0 ? 'High' : 'Steady';

    return {
      dayLabel: d.dayLabel,
      dateLabel: d.dateLabel,
      busynessLevel,
      expectedReservations,
      projectedCovers,
      peakWindow: d.peakWindow,
      recommendedFloorStaff,
      recommendedKitchenStaff,
    };
  });

  const hourProfile = [
    { hour: '12 PM', pct: 44 },
    { hour: '1 PM', pct: 68 },
    { hour: '2 PM', pct: 62 },
    { hour: '4 PM', pct: 28 },
    { hour: '6 PM', pct: 52 },
    { hour: '7 PM', pct: 84 },
    { hour: '8 PM', pct: 96 },
    { hour: '9 PM', pct: 92 },
    { hour: '10 PM', pct: 64 },
    { hour: '11 PM', pct: 31 },
  ];
  const popularDiningHours: DemoDiningHourPoint[] = hourProfile.map((h) => ({
    hour: h.hour,
    demandIndex: h.pct,
    expectedCovers: Math.round((baseDailyCovers * h.pct) / 520),
  }));

  const weeklyDemandScale = Math.max(1, baseDailyCovers / 120);
  const menuDemand = menuItems.slice(0, 6).map((item, idx) => ({
    dishName: item.name,
    category: item.dietary === 'veg' ? 'Heritage Vegetarian' : item.dietary === 'vegan' ? 'Plant-Forward' : 'Signature Royal Mains',
    projected7DayPortions: Math.round(([92, 84, 76, 68, 54, 46][idx] ?? 50) * weeklyDemandScale),
    peakShift: (idx % 3 === 2 ? 'Lunch' : 'Dinner') as 'Lunch' | 'Dinner',
  }));

  const ingredientRequirements: DemoIngredientRequirement[] = inventory.slice(0, 6).map((inv) => {
    const estimated7DayNeed = Math.max(
      inv.minimumStock,
      Math.round(inv.minimumStock * (1.25 + (activeBranches.length - 1) * 0.25))
    );
    const projectedGap = Math.max(0, estimated7DayNeed - inv.quantity);
    const status: DemoIngredientRequirement['status'] =
      inv.quantity === 0 || projectedGap >= inv.minimumStock
        ? 'urgent_shortfall'
        : projectedGap > 0
        ? 'reorder_soon'
        : 'sufficient';

    return {
      id: inv.id,
      ingredientName: inv.name,
      unit: inv.unit,
      currentStock: inv.quantity,
      estimated7DayNeed,
      projectedGap,
      status,
    };
  });

  const peakDay = [...dailyForecast].sort((a, b) => b.projectedCovers - a.projectedCovers)[0];

  return {
    isDemoEstimate: true,
    disclaimer:
      'Demo Estimate Only: Projected reservations, busy periods, staffing targets, and ingredient requirements are simulated from historical mock data and are not verified business forecasts.',
    branchLabel:
      branchId !== 'all' && activeBranches[0]
        ? `${activeBranches[0].name} (${activeBranches[0].city})`
        : `All Active Properties (${activeBranches.length})`,
    dailyForecast,
    popularDiningHours,
    menuDemand,
    ingredientRequirements,
    peakDayLabel: peakDay ? `${peakDay.dayLabel} (${peakDay.dateLabel})` : 'Sat',
    totalExpectedReservations: dailyForecast.reduce((s, d) => s + d.expectedReservations, 0),
    peakStaffingTotal: peakDay
      ? peakDay.recommendedFloorStaff + peakDay.recommendedKitchenStaff
      : 16,
  };
}

export function computeMenuIntelligenceReport(params: {
  menuItems: InsightsMenuItemInput[];
  orders: TrackedFoodOrder[];
  reviews: InsightsReviewInput[];
  categoryNamesById?: Record<string, string>;
}): MenuIntelligenceReport {
  const { menuItems, orders, reviews, categoryNamesById = {} } = params;

  const orderCountByDishName = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      orderCountByDishName.set(
        item.name,
        (orderCountByDishName.get(item.name) ?? 0) + item.quantity
      );
    }
  }

  const baselineMultipliers = [142, 128, 114, 96, 82, 46, 39, 34];

  const items: MenuIntelligenceItem[] = menuItems.map((dish, idx) => {
    const priceInr = Math.round(dish.price_cents / 100);
    const liveOrders = orderCountByDishName.get(dish.name) ?? 0;
    const ordersCount = (baselineMultipliers[idx % baselineMultipliers.length] ?? 55) + liveOrders * 8;
    const simulatedRevenueInr = priceInr * ordersCount;

    // Strictly use known demo cost only if available — never invent missing costs!
    const demoCostInr =
      Object.prototype.hasOwnProperty.call(DEMO_KNOWN_DISH_COSTS_INR, dish.name)
        ? DEMO_KNOWN_DISH_COSTS_INR[dish.name]
        : null;
    const simulatedMarginPct =
      demoCostInr !== null && priceInr > 0
        ? Math.round(((priceInr - demoCostInr) / priceInr) * 100)
        : null;

    const category =
      categoryNamesById[dish.category_id] ??
      (dish.dietary === 'veg'
        ? 'Heritage Vegetarian'
        : dish.dietary === 'vegan'
        ? 'Botanical & Plant-Based'
        : 'Royal Signature Mains');

    const performanceBand: MenuIntelligenceItem['performanceBand'] =
      ordersCount >= 110
        ? 'Best Performer'
        : ordersCount <= 55
        ? 'Low Performer'
        : 'Steady Contributor';

    const rating = Number((4.5 + ((idx * 7) % 5) * 0.1).toFixed(1));
    const reviewNote =
      performanceBand === 'Best Performer'
        ? 'Frequently praised for aroma, plating, and authentic spice balance.'
        : performanceBand === 'Low Performer'
        ? 'Strong taste ratings when ordered, but low menu discovery — test tasting-menu pairing.'
        : 'Consistent repeat orders across weekend dinner seatings.';

    return {
      id: dish.id,
      name: dish.name,
      category,
      priceInr,
      ordersCount,
      simulatedRevenueInr,
      demoCostInr,
      simulatedMarginPct,
      rating,
      performanceBand,
      reviewNote,
    };
  });

  const sortedByOrders = [...items].sort((a, b) => b.ordersCount - a.ordersCount);
  const bestPerformers = sortedByOrders.slice(0, 4);
  const lowPerformers = [...items].sort((a, b) => a.ordersCount - b.ordersCount).slice(0, 3);

  const catAgg = new Map<string, { orders: number; priceSum: number; count: number }>();
  for (const item of items) {
    const prev = catAgg.get(item.category) ?? { orders: 0, priceSum: 0, count: 0 };
    catAgg.set(item.category, {
      orders: prev.orders + item.ordersCount,
      priceSum: prev.priceSum + item.priceInr,
      count: prev.count + 1,
    });
  }
  const totalOrders = Math.max(1, items.reduce((s, i) => s + i.ordersCount, 0));
  const popularCategories = Array.from(catAgg.entries())
    .map(([category, v]) => ({
      category,
      orderCount: v.orders,
      sharePct: Math.round((v.orders / totalOrders) * 100),
      avgPriceInr: Math.round(v.priceSum / Math.max(1, v.count)),
    }))
    .sort((a, b) => b.orderCount - a.orderCount);

  const averageItemPriceInr =
    items.length > 0 ? Math.round(items.reduce((s, i) => s + i.priceInr, 0) / items.length) : 0;

  const positiveReviews = reviews.filter((r) => r.rating >= 4).length;
  const reviewPatterns: MenuIntelligenceReport['reviewPatterns'] = [
    {
      theme: 'Signature Slow-Cooked Curries & Kebabs',
      mentions: Math.max(18, positiveReviews * 6),
      sentiment: 'Positive',
      summary: 'Guests consistently highlight depth of flavor in copper-handi and charcoal dishes.',
    },
    {
      theme: 'Portion Sharing & Group Platters',
      mentions: Math.max(11, reviews.length * 3),
      sentiment: 'Positive',
      summary: 'Family and celebration bookings favor curated sharing platters and artisanal breads.',
    },
    {
      theme: 'Peak-Hour Course Pacing (8 PM – 9:30 PM)',
      mentions: 6,
      sentiment: 'Watch',
      summary: 'A few weekend guests noted longer waits between starters and dum-cooked mains.',
    },
  ];

  return {
    items,
    bestPerformers,
    lowPerformers,
    popularCategories,
    averageItemPriceInr,
    costCoverageCount: items.filter((i) => i.demoCostInr !== null).length,
    reviewPatterns,
    costDisclaimer:
      'Simulated contribution margins are calculated only for dishes with demo ingredient cost entries. Items without cost data display "Cost data unavailable" — actual accounting costs and profit figures are never invented.',
  };
}

export function computeCustomerIntelligenceSnapshot(params: {
  reviews: InsightsReviewInput[];
  membershipTiers: MembershipTierConfig[];
  scope: 'owner' | 'admin';
}): CustomerIntelligenceSnapshot {
  const { reviews, membershipTiers, scope } = params;
  const scale = scope === 'admin' ? 4 : 1;

  const overallScore =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(2))
      : 4.82;

  const tierShares = [34, 27, 21, 12, 6];
  const baseMembers = 840 * scale;
  const membershipDistribution = membershipTiers.map((tier, idx) => {
    const sharePct = tierShares[idx] ?? 10;
    return {
      tierName: tier.name,
      memberCount: Math.round((baseMembers * sharePct) / 100),
      sharePct,
    };
  });

  return {
    privacyNotice:
      'Privacy-Safe Aggregate Analytics: All customer metrics are anonymized cohorts. No personal names, phone numbers, email addresses, or payment details are exposed.',
    popularCuisines: [
      { cuisine: 'Royal Rajasthani', sharePct: 36, growthLabel: '+13.4% (demo)' },
      { cuisine: 'Awadhi & Mughlai', sharePct: 28, growthLabel: '+10.8% (demo)' },
      { cuisine: 'Coastal Goan & Malabar', sharePct: 21, growthLabel: '+9.2% (demo)' },
      { cuisine: 'Modern Indian Tasting', sharePct: 15, growthLabel: '+16.5% (demo)' },
    ],
    diningOccasions: [
      { occasion: 'Weekend Family Dining', sharePct: 34, avgPartySize: 4.6 },
      { occasion: 'Anniversary & Celebration', sharePct: 26, avgPartySize: 2.8 },
      { occasion: 'Corporate & Hospitality Hosting', sharePct: 19, avgPartySize: 5.2 },
      { occasion: 'Date Night & Courtyard Sunset', sharePct: 21, avgPartySize: 2.1 },
    ],
    reservationPatterns: [
      { window: 'Same-Day Bookings', sharePct: 28, avgLeadDays: 0 },
      { window: '2–5 Days Ahead', sharePct: 44, avgLeadDays: 3 },
      { window: '6+ Days / Private Events', sharePct: 28, avgLeadDays: 11 },
    ],
    repeatBookingTrends: [
      { cohort: 'First-Time Explorers', sharePct: 38, visitsRange: '1 visit' },
      { cohort: 'Returning Diners', sharePct: 41, visitsRange: '2–4 visits' },
      { cohort: 'Frequent Patrons', sharePct: 21, visitsRange: '5+ visits' },
    ],
    membershipDistribution,
    satisfactionBreakdown: {
      overallScore,
      totalVerifiedReviews: reviews.length * 14 * scale,
      foodScore: 4.88,
      serviceScore: 4.79,
      ambienceScore: 4.91,
      starBuckets: [
        { stars: 5, pct: 76 },
        { stars: 4, pct: 18 },
        { stars: 3, pct: 4 },
        { stars: 2, pct: 1 },
        { stars: 1, pct: 1 },
      ],
    },
  };
}

export function answerInsightsAssistantQuestion(params: {
  question: string;
  analytics: BusinessAnalyticsSnapshot;
  forecast: DemoDemandForecastReport;
  menuIntel: MenuIntelligenceReport;
  tables: DemoFloorTable[];
  inventory: InventoryItem[];
  branches: BranchRecord[];
}): InsightsAssistantAnswer {
  const { question, analytics, forecast, menuIntel, tables, inventory, branches } = params;
  const q = question.trim().toLowerCase();
  const disclaimer =
    'Simulated Deterministic Assistant: Generated strictly from local mock datasets in this session. Not connected to a live AI service or production database.';

  if (q.includes('dish') || q.includes('popular') || q.includes('menu') || q.includes('sell')) {
    const top3 = menuIntel.bestPerformers.slice(0, 3);
    const low1 = menuIntel.lowPerformers[0];
    return {
      question,
      headline: `${top3[0]?.name ?? 'Mewari Lal Maas'} leads demo dish velocity`,
      summary: `Across ${analytics.branchLabel}, the top 3 dishes account for the strongest simulated order volume, with an average menu price of ₹${menuIntel.averageItemPriceInr.toLocaleString('en-IN')}.`,
      highlights: [
        ...top3.map(
          (d, idx) =>
            `#${idx + 1} ${d.name} — ${d.ordersCount} demo orders · ₹${d.simulatedRevenueInr.toLocaleString('en-IN')} simulated revenue${
              d.simulatedMarginPct !== null ? ` · ${d.simulatedMarginPct}% est. margin` : ' · Cost data unavailable'
            }`
        ),
        low1
          ? `Opportunity item: ${low1.name} (${low1.ordersCount} demo orders) could be paired in tasting menus.`
          : 'All tracked dishes show balanced velocity.',
      ],
      recommendedAction:
        'Feature top-performing heritage dishes in pre-order prompts and bundle lower-velocity items with weekend tasting menus.',
      isSimulated: true,
      disclaimer,
    };
  }

  if (q.includes('period') || q.includes('hour') || q.includes('demand') || q.includes('busy')) {
    const sortedHours = [...forecast.popularDiningHours].sort(
      (a, b) => b.demandIndex - a.demandIndex
    );
    const peakDays = forecast.dailyForecast.filter((d) => d.busynessLevel === 'Peak');
    return {
      question,
      headline: `Peak dining demand clusters around ${sortedHours[0]?.hour ?? '8 PM'} – ${sortedHours[1]?.hour ?? '9 PM'}`,
      summary: `Demo estimates project ${forecast.totalExpectedReservations} reservations over the next 7 days for ${forecast.branchLabel}, peaking on ${forecast.peakDayLabel}.`,
      highlights: [
        `Busiest dining hours: ${sortedHours
          .slice(0, 3)
          .map((h) => `${h.hour} (${h.demandIndex}% index)`)
          .join(', ')}.`,
        `Peak days: ${peakDays.map((d) => `${d.dayLabel} (${d.projectedCovers} covers)`).join(' · ') || forecast.peakDayLabel}.`,
        `Estimated peak staffing target: ${forecast.peakStaffingTotal} floor & kitchen specialists.`,
      ],
      recommendedAction:
        'Stagger reservation slots by 15 minutes during 7:30 PM – 9:30 PM and pre-assign an extra kitchen line lead on Friday and Saturday.',
      isSimulated: true,
      disclaimer,
    };
  }

  if (q.includes('table') || q.includes('underutil') || q.includes('seat') || q.includes('floor')) {
    const openTables = tables.filter((t) => t.status === 'available');
    const cleaningTables = tables.filter((t) => t.status === 'cleaning');
    const underutilizedList = openTables.slice(0, 4);
    return {
      question,
      headline: `${openTables.length} of ${tables.length} floor tables are currently open (${analytics.tableUtilizationPct}% utilization)`,
      summary: `Tables outside prime courtyard/rooftop sightlines show the highest open capacity in the current demo floor state.`,
      highlights: [
        underutilizedList.length > 0
          ? `Open tables ready for allocation: ${underutilizedList
              .map((t) => `${t.tableNumber} (${t.section}, ${t.capacity}p)`)
              .join(' · ')}.`
          : 'All floor tables are currently occupied or reserved.',
        cleaningTables.length > 0
          ? `${cleaningTables.length} table(s) currently in turnover/cleaning (${cleaningTables.map((t) => t.tableNumber).join(', ')}).`
          : 'Zero tables waiting on turnover.',
        'Early dinner (5:30 PM – 6:45 PM) and mid-week lunch windows have the greatest spare capacity.',
      ],
      recommendedAction:
        'Promote early-evening courtyard privileges and route walk-in or waitlist parties of 2–4 to open AC Hall and Garden tables.',
      isSimulated: true,
      disclaimer,
    };
  }

  if (q.includes('stock') || q.includes('inventory') || q.includes('ingredient') || q.includes('supply')) {
    const lowStock = inventory.filter((i) => i.quantity <= i.minimumStock);
    const outOfStock = inventory.filter((i) => i.quantity === 0);
    return {
      question,
      headline: `${lowStock.length} inventory item(s) need restock attention (${outOfStock.length} out of stock)`,
      summary: `Cross-checking current stock levels against simulated 7-day demand flags immediate procurement priorities before weekend peak service.`,
      highlights:
        lowStock.length > 0
          ? lowStock.slice(0, 4).map(
              (item) =>
                `${item.name}: ${item.quantity} ${item.unit} remaining vs min ${item.minimumStock} ${item.unit} (${item.supplier})`
            )
          : ['All tracked ingredients currently meet or exceed par levels.'],
      recommendedAction:
        'Generate and approve purchase requests in Owner Inventory for out-of-stock and below-par items prior to Friday evening prep.',
      isSimulated: true,
      disclaimer,
    };
  }

  if (q.includes('branch') || q.includes('property') || q.includes('location') || q.includes('perform')) {
    const ranked = [...branches].sort((a, b) => b.dailyRevenueInr - a.dailyRevenueInr);
    const leader = ranked[0];
    const highestOcc = [...branches].sort(
      (a, b) => b.activeTables / Math.max(1, b.totalTables) - a.activeTables / Math.max(1, a.totalTables)
    )[0];
    return {
      question,
      headline: `${leader?.name ?? 'Malabar Spice Salon'} leads simulated daily branch revenue`,
      summary: `Across ${branches.length} demo properties, total simulated daily revenue is ₹${branches
        .reduce((s, b) => s + b.dailyRevenueInr, 0)
        .toLocaleString('en-IN')} with ${branches.reduce((s, b) => s + b.dailyCovers, 0)} daily covers.`,
      highlights: ranked.map((b) => {
        const occPct = Math.round((b.activeTables / Math.max(1, b.totalTables)) * 100);
        return `${b.name} (${b.city}): ₹${b.dailyRevenueInr.toLocaleString('en-IN')}/day · ${occPct}% occupancy · ${b.dailyCovers} covers (${b.status})`;
      }),
      recommendedAction: highestOcc
        ? `Monitor waitlist pressure at ${highestOcc.name} (${Math.round(
            (highestOcc.activeTables / Math.max(1, highestOcc.totalTables)) * 100
          )}% occupancy) and share best-selling seasonal pairings with lower-occupancy properties.`
        : 'Continue balanced cross-branch monitoring.',
      isSimulated: true,
      disclaimer,
    };
  }

  // Fallback general deterministic executive summary
  return {
    question: question || 'Executive Demo Summary',
    headline: `Simulated Operations Pulse for ${analytics.branchLabel}`,
    summary: `Simulated gross sales stand at ₹${analytics.grossSalesInr.toLocaleString(
      'en-IN'
    )} across ${analytics.reservationVolume} demo reservations, with ${analytics.tableUtilizationPct}% table utilization and a ${analytics.averageReviewRating}★ guest rating.`,
    highlights: [
      `Top dish: ${analytics.topMenuDishName} (${analytics.topMenuDishOrders} demo orders).`,
      `Next peak forecast day: ${forecast.peakDayLabel} (${forecast.totalExpectedReservations} 7-day expected reservations).`,
      `Inventory alerts: ${inventory.filter((i) => i.quantity <= i.minimumStock).length} items at or below minimum stock.`,
    ],
    recommendedAction:
      'Try one of the suggested business questions above to drill into dishes, dining periods, table utilization, inventory, or branch rankings.',
    isSimulated: true,
    disclaimer,
  };
}

export function sortReportRows<T extends Record<string, string | number | null>>(
  rows: T[],
  sortKey: keyof T,
  direction: SortDirection
): T[] {
  return [...rows].sort((a, b) => {
    const av = a[sortKey];
    const bv = b[sortKey];
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') {
      return direction === 'asc' ? av - bv : bv - av;
    }
    const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
    return direction === 'asc' ? cmp : -cmp;
  });
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeDemoReportCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\n');
}
