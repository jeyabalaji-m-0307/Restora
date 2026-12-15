import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerInsightsAssistantQuestion,
  buildDemoDemandForecast,
  computeBusinessAnalyticsSnapshot,
  computeCustomerIntelligenceSnapshot,
  computeMenuIntelligenceReport,
  serializeDemoReportCsv,
  sortReportRows,
  SUGGESTED_INSIGHTS_QUESTIONS,
} from './restoraInsightsEngine';
import {
  DEMO_FLOOR_TABLES,
  DEMO_MENU_ITEMS,
  DEMO_RESERVATIONS,
  DEMO_REVIEWS,
} from '../../data/indianDemoData';
import type { DemoPaymentRecord } from '../payments/paymentRules';
import type { MembershipTierConfig } from '../../hooks/useRestora3Ecosystem';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';
import type { BranchRecord } from '../restora3/restora3Rules';

const MOCK_BRANCHES: BranchRecord[] = [
  {
    id: 'br-udaipur',
    name: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    managerName: 'Devika Chauhan',
    totalTables: 18,
    activeTables: 14,
    dailyCovers: 124,
    dailyRevenueInr: 184500,
    staffOnDuty: 16,
    avgRating: 4.9,
    openIncidents: 0,
    status: 'open',
  },
  {
    id: 'br-jaipur',
    name: 'Kesar Haveli Terrace',
    city: 'Jaipur',
    managerName: 'Vikram Rathore',
    totalTables: 14,
    activeTables: 13,
    dailyCovers: 108,
    dailyRevenueInr: 152800,
    staffOnDuty: 13,
    avgRating: 4.8,
    openIncidents: 1,
    status: 'busy',
  },
];

const MOCK_TIERS: MembershipTierConfig[] = [
  { id: 'explorer', name: 'Explorer', minPoints: 0, pointsMultiplier: 1, illustrativePerks: 'Priority waitlist', enabled: true },
  { id: 'silver', name: 'Silver', minPoints: 1000, pointsMultiplier: 1.25, illustrativePerks: 'Welcome beverage', enabled: true },
  { id: 'gold', name: 'Gold', minPoints: 3000, pointsMultiplier: 1.5, illustrativePerks: 'Complimentary dessert', enabled: true },
  { id: 'platinum', name: 'Platinum', minPoints: 7000, pointsMultiplier: 1.75, illustrativePerks: 'Chef tasting invite', enabled: true },
  { id: 'restora_black', name: 'RESTORA Black', minPoints: 15000, pointsMultiplier: 2, illustrativePerks: 'Private suite access', enabled: true },
];

const MOCK_PAYMENTS: DemoPaymentRecord[] = [
  {
    id: 'p1',
    customerId: 'c1',
    customerName: 'Guest 1',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal',
    items: [],
    subtotalInr: 2000,
    taxInr: 100,
    serviceChargeInr: 0,
    discountInr: 0,
    amount: 2100,
    currency: 'INR',
    paymentMethod: 'upi',
    provider: 'UPI Demo',
    status: 'paid_demo',
    demoTransactionReference: 'TXN-1',
    createdAt: '2026-12-10T14:00:00Z',
    isSimulated: true,
  },
  {
    id: 'p2',
    customerId: 'c2',
    customerName: 'Guest 2',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal',
    items: [],
    subtotalInr: 1500,
    taxInr: 0,
    serviceChargeInr: 0,
    discountInr: 0,
    amount: 1500,
    currency: 'INR',
    paymentMethod: 'card',
    provider: 'Card Demo',
    status: 'refunded_demo',
    demoTransactionReference: 'TXN-2',
    createdAt: '2026-12-11T14:00:00Z',
    isSimulated: true,
  },
];

const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Kashmiri Mongra Saffron',
    category: 'Spices & Dry',
    quantity: 2,
    unit: 'packs',
    minimumStock: 4,
    purchasePriceInr: 1800,
    supplier: 'Pampore Heritage Spices',
    lastUpdated: '2026-12-08',
    status: 'low_stock',
  },
  {
    id: 'inv-2',
    name: 'Fresh Konkan Silver Pomfret',
    category: 'Meats & Seafood',
    quantity: 0,
    unit: 'kg',
    minimumStock: 6,
    purchasePriceInr: 1450,
    supplier: 'West Coast Cold Chain',
    lastUpdated: '2026-12-05',
    status: 'out_of_stock',
  },
];

test('computeBusinessAnalyticsSnapshot calculates all 10 metrics and scales cleanly by branch and period', () => {
  const weekAll = computeBusinessAnalyticsSnapshot({
    scope: 'owner',
    filters: { datePreset: '7d', customStart: '', customEnd: '', branchId: 'all' },
    payments: MOCK_PAYMENTS,
    reservations: DEMO_RESERVATIONS,
    orders: [],
    tables: DEMO_FLOOR_TABLES,
    reviews: DEMO_REVIEWS,
    branches: MOCK_BRANCHES,
    membershipTiers: MOCK_TIERS,
  });

  const monthAll = computeBusinessAnalyticsSnapshot({
    scope: 'owner',
    filters: { datePreset: '30d', customStart: '', customEnd: '', branchId: 'all' },
    payments: MOCK_PAYMENTS,
    reservations: DEMO_RESERVATIONS,
    orders: [],
    tables: DEMO_FLOOR_TABLES,
    reviews: DEMO_REVIEWS,
    branches: MOCK_BRANCHES,
    membershipTiers: MOCK_TIERS,
  });

  assert.equal(weekAll.demoPaymentsCount, 1);
  assert.equal(weekAll.refundedPaymentsCount, 1);
  assert.equal(weekAll.demoPaymentTotalInr, 2100);
  assert.ok(monthAll.grossSalesInr > weekAll.grossSalesInr);
  assert.ok(weekAll.tableUtilizationPct > 0 && weekAll.tableUtilizationPct <= 100);
  assert.ok(weekAll.simulationDisclosure.toLowerCase().includes('simulated'));
  assert.equal(weekAll.series.length, 7);
});

test('buildDemoDemandForecast returns demo-labeled 7-day forecast, dining hours, menu demand, staffing, and ingredient gaps', () => {
  const forecast = buildDemoDemandForecast({
    branches: MOCK_BRANCHES,
    branchId: 'br-udaipur',
    inventory: MOCK_INVENTORY,
    menuItems: DEMO_MENU_ITEMS,
  });

  assert.equal(forecast.isDemoEstimate, true);
  assert.ok(forecast.disclaimer.toLowerCase().includes('not verified'));
  assert.equal(forecast.dailyForecast.length, 7);
  assert.ok(forecast.popularDiningHours.length >= 8);
  assert.ok(forecast.menuDemand.length > 0);
  const pomfret = forecast.ingredientRequirements.find((i) =>
    i.ingredientName.includes('Pomfret')
  );
  assert.ok(pomfret);
  assert.equal(pomfret.status, 'urgent_shortfall');
});

test('computeMenuIntelligenceReport never invents missing cost data and separates best vs low performers', () => {
  const report = computeMenuIntelligenceReport({
    menuItems: DEMO_MENU_ITEMS,
    orders: [],
    reviews: DEMO_REVIEWS,
  });

  assert.ok(report.bestPerformers.length > 0);
  assert.ok(report.lowPerformers.length > 0);
  assert.ok(report.averageItemPriceInr > 0);
  // At least one item has demo cost data and at least one item has null (not fabricated)
  assert.ok(report.items.some((i) => i.demoCostInr !== null && i.simulatedMarginPct !== null));
  assert.ok(report.items.some((i) => i.demoCostInr === null && i.simulatedMarginPct === null));
  assert.ok(report.costDisclaimer.toLowerCase().includes('never invented'));
});

test('computeCustomerIntelligenceSnapshot returns privacy-safe aggregates with zero personal emails', () => {
  const customerIntel = computeCustomerIntelligenceSnapshot({
    reviews: DEMO_REVIEWS,
    membershipTiers: MOCK_TIERS,
    scope: 'admin',
  });

  const serialized = JSON.stringify(customerIntel);
  assert.ok(!serialized.includes('@'));
  assert.equal(customerIntel.membershipDistribution.length, 5);
  assert.ok(customerIntel.popularCuisines.length >= 4);
  assert.ok(customerIntel.diningOccasions.length >= 4);
  assert.ok(customerIntel.privacyNotice.toLowerCase().includes('anonymized'));
});

test('answerInsightsAssistantQuestion deterministically answers all 5 suggested questions as simulated insights', () => {
  const analytics = computeBusinessAnalyticsSnapshot({
    scope: 'owner',
    filters: { datePreset: '7d', customStart: '', customEnd: '', branchId: 'all' },
    payments: MOCK_PAYMENTS,
    reservations: DEMO_RESERVATIONS,
    orders: [],
    tables: DEMO_FLOOR_TABLES,
    reviews: DEMO_REVIEWS,
    branches: MOCK_BRANCHES,
    membershipTiers: MOCK_TIERS,
  });
  const forecast = buildDemoDemandForecast({
    branches: MOCK_BRANCHES,
    branchId: 'all',
    inventory: MOCK_INVENTORY,
    menuItems: DEMO_MENU_ITEMS,
  });
  const menuIntel = computeMenuIntelligenceReport({
    menuItems: DEMO_MENU_ITEMS,
    orders: [],
    reviews: DEMO_REVIEWS,
  });

  for (const question of SUGGESTED_INSIGHTS_QUESTIONS) {
    const answer = answerInsightsAssistantQuestion({
      question,
      analytics,
      forecast,
      menuIntel,
      tables: DEMO_FLOOR_TABLES,
      inventory: MOCK_INVENTORY,
      branches: MOCK_BRANCHES,
    });
    assert.equal(answer.isSimulated, true);
    assert.ok(answer.headline.length > 10);
    assert.ok(answer.highlights.length >= 2);
    assert.ok(answer.disclaimer.toLowerCase().includes('not connected to a live ai'));
  }
});

test('sortReportRows and serializeDemoReportCsv sort deterministically and escape commas/quotes properly', () => {
  const rows = [
    { name: 'Beta, Dish', revenue: 4500, margin: null as number | null },
    { name: 'Alpha "Royal"', revenue: 9200, margin: 71 },
    { name: 'Gamma', revenue: 2100, margin: 64 },
  ];

  const descRev = sortReportRows(rows, 'revenue', 'desc');
  assert.equal(descRev[0].name, 'Alpha "Royal"');
  assert.equal(descRev[2].name, 'Gamma');

  const ascMargin = sortReportRows(rows, 'margin', 'asc');
  assert.equal(ascMargin[0].margin, 64);
  assert.equal(ascMargin[2].margin, null); // nulls always sort last

  const csv = serializeDemoReportCsv(
    ['Dish', 'Simulated Revenue', 'Est. Margin'],
    descRev.map((r) => [r.name, r.revenue, r.margin ?? 'Cost data unavailable'])
  );
  assert.ok(csv.includes('"Alpha ""Royal"""'));
  assert.ok(csv.includes('"Beta, Dish"'));
  assert.ok(csv.includes('Cost data unavailable'));
});
