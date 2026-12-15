import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBillTotals,
  canRedeemReward,
  computeEstimatedWaitMinutes,
  computeInventoryOverview,
  computeMembershipTier,
  computeRewardExpiryBreakdown,
  computeReviewSummary,
  deriveBillPaymentStatus,
  deriveInventoryStatus,
  findEligibleCompletedReservations,
  getMembershipTierDefinition,
  getNextWaitlistStatus,
  MEMBERSHIP_TIER_DEFINITIONS,
  splitAmountEqually,
  splitByAssignedItems,
} from './ecosystemRules';

describe('RESTORA 5-Tier Membership & Rewards rules', () => {
  it('computes Explorer, Silver, Gold, Platinum, and RESTORA Black tiers with accurate progress', () => {
    assert.equal(MEMBERSHIP_TIER_DEFINITIONS.length, 5);

    const explorer = computeMembershipTier(375);
    assert.equal(explorer.currentTier, 'Explorer');
    assert.equal(explorer.nextTier, 'Silver');
    assert.equal(explorer.progressPercent, 50);
    assert.equal(explorer.pointsToNext, 375);

    const silver = computeMembershipTier(1375);
    assert.equal(silver.currentTier, 'Silver');
    assert.equal(silver.nextTier, 'Gold');
    assert.equal(silver.progressPercent, 50);
    assert.equal(silver.pointsToNext, 625);

    const gold = computeMembershipTier(3250);
    assert.equal(gold.currentTier, 'Gold');
    assert.equal(gold.nextTier, 'Platinum');
    assert.equal(gold.progressPercent, 50);

    const platinum = computeMembershipTier(4500);
    assert.equal(platinum.currentTier, 'Platinum');
    assert.equal(platinum.nextTier, 'RESTORA Black');
    assert.equal(platinum.pointsToNext, 4500);

    const black = computeMembershipTier(9500);
    assert.equal(black.currentTier, 'RESTORA Black');
    assert.equal(black.nextTier, null);
    assert.equal(black.progressPercent, 100);
    assert.equal(getMembershipTierDefinition('RESTORA Black').multiplier, '3× points');
  });

  it('partitions available points cleanly into deterministic reward expiry tranches', () => {
    const tranches = computeRewardExpiryBreakdown(1880, 2027);
    assert.ok(tranches.length >= 2);
    const total = tranches.reduce((sum, t) => sum + t.points, 0);
    assert.equal(total, 1880);
    assert.equal(tranches[0].urgency, 'soon');
    assert.deepEqual(computeRewardExpiryBreakdown(0), []);
  });

  it('validates reward redemption against available points', () => {
    assert.equal(canRedeemReward(1200, 1000), true);
    assert.equal(canRedeemReward(800, 1000), false);
    assert.equal(canRedeemReward(1000, 0), false);
  });
});

describe('Smart Inventory rules', () => {
  it('derives in_stock, low_stock, and out_of_stock accurately', () => {
    assert.equal(deriveInventoryStatus(25, 10), 'in_stock');
    assert.equal(deriveInventoryStatus(10, 10), 'low_stock');
    assert.equal(deriveInventoryStatus(4, 10), 'low_stock');
    assert.equal(deriveInventoryStatus(0, 10), 'out_of_stock');
  });

  it('computes overview counts and total inventory value', () => {
    const overview = computeInventoryOverview([
      { quantity: 20, minimumStock: 8, purchasePriceInr: 400 },
      { quantity: 3, minimumStock: 5, purchasePriceInr: 1200 },
      { quantity: 0, minimumStock: 4, purchasePriceInr: 900 },
    ]);
    assert.equal(overview.totalIngredients, 3);
    assert.equal(overview.inStockCount, 1);
    assert.equal(overview.lowStockCount, 1);
    assert.equal(overview.outOfStockCount, 1);
    assert.equal(overview.totalInventoryValueInr, 11600);
  });
});

describe('Smart Billing & Split Payments rules', () => {
  it('calculates subtotal, discount, GST, service charge, and final total', () => {
    const totals = calculateBillTotals(
      [
        { id: '1', name: 'Dal Makhani', quantity: 2, unitPriceInr: 620 },
        { id: '2', name: 'Garlic Naan', quantity: 4, unitPriceInr: 140 },
      ],
      { taxRate: 0.05, serviceChargeRate: 0.05, discountInr: 200 }
    );
    assert.equal(totals.subtotalInr, 1800);
    assert.equal(totals.discountInr, 200);
    assert.equal(totals.taxInr, 80);
    assert.equal(totals.serviceChargeInr, 80);
    assert.equal(totals.finalTotalInr, 1760);
  });

  it('splits bills equally with exact rupee reconciliation', () => {
    const parts = splitAmountEqually(1000, 3);
    assert.deepEqual(parts, [334, 333, 333]);
    assert.equal(
      parts.reduce((s, v) => s + v, 0),
      1000
    );
  });

  it('splits bills proportionally by assigned items and sums to exact final total', () => {
    const items = [
      { id: 'a', name: 'Lal Maas', quantity: 1, unitPriceInr: 900, assignedTo: 'p1' },
      { id: 'b', name: 'Paneer Tikka', quantity: 1, unitPriceInr: 600, assignedTo: 'p2' },
    ];
    const totals = calculateBillTotals(items, { taxRate: 0.05, serviceChargeRate: 0.05 });
    const shares = splitByAssignedItems(items, ['p1', 'p2'], totals);
    assert.equal(shares.p1 + shares.p2, totals.finalTotalInr);
    assert.ok(shares.p1 > shares.p2);
  });

  it('derives pending, partially_paid, paid, and cancelled bill statuses', () => {
    assert.equal(
      deriveBillPaymentStatus([
        { amountInr: 500, paid: false },
        { amountInr: 500, paid: false },
      ]),
      'pending'
    );
    assert.equal(
      deriveBillPaymentStatus([
        { amountInr: 500, paid: true },
        { amountInr: 500, paid: false },
      ]),
      'partially_paid'
    );
    assert.equal(
      deriveBillPaymentStatus([
        { amountInr: 500, paid: true },
        { amountInr: 500, paid: true },
      ]),
      'paid'
    );
    assert.equal(deriveBillPaymentStatus([{ amountInr: 500, paid: true }], true), 'cancelled');
  });
});

describe('Smart Waitlist & Verified Review rules', () => {
  it('advances waitlist statuses sequentially and calculates wait time', () => {
    assert.equal(getNextWaitlistStatus('joined'), 'waiting');
    assert.equal(getNextWaitlistStatus('waiting'), 'almost_ready');
    assert.equal(getNextWaitlistStatus('almost_ready'), 'table_available');
    assert.equal(getNextWaitlistStatus('table_available'), null);
    assert.ok(computeEstimatedWaitMinutes(3, 6) > computeEstimatedWaitMinutes(1, 2));
  });

  it('gates verified reviews strictly to unreviewed completed reservations', () => {
    const eligible = findEligibleCompletedReservations(
      [
        { id: 'r1', restaurantId: 'rest-1', status: 'completed' },
        { id: 'r2', restaurantId: 'rest-1', status: 'confirmed' },
        { id: 'r3', restaurantId: 'rest-1', status: 'completed' },
        { id: 'r4', restaurantId: 'rest-2', status: 'completed' },
      ],
      'rest-1',
      ['r1']
    );
    assert.deepEqual(
      eligible.map((r) => r.id),
      ['r3']
    );
  });

  it('computes multi-dimensional averages and 5-to-1 rating distribution', () => {
    const summary = computeReviewSummary([
      { rating: 5, foodRating: 5, serviceRating: 5, ambienceRating: 5 },
      { rating: 4, foodRating: 4, serviceRating: 5, ambienceRating: 4 },
    ]);
    assert.equal(summary.averageOverall, 4.5);
    assert.equal(summary.averageService, 5);
    assert.equal(summary.distribution[0].stars, 5);
    assert.equal(summary.distribution[0].percent, 50);
    assert.equal(summary.distribution[1].stars, 4);
    assert.equal(summary.distribution[1].percent, 50);
  });
});
