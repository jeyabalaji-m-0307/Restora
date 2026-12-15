import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_INDIAN_RESTAURANTS } from '../../data/indianDemoData';
import {
  buildRestaurantComparison,
  calculateGroupSplit,
  computeDemandForecast,
  computeSustainabilityMetrics,
  computeTasteMatchScore,
  filterActivityTimeline,
  type BranchRecord,
  type FoodWasteEntry,
  type TasteProfile,
  type UnifiedActivityEntry,
} from './restora3Rules';

describe('RESTORA 3.0 pure domain rules', () => {
  it('computes personalized taste match scores with transparent reasons', () => {
    const profile: TasteProfile = {
      favoriteCuisines: ['Rajasthani', 'Royal'],
      dietaryTags: ['veg'],
      spicePreference: 'medium',
      ambience: 'heritage',
      maxPriceTier: 4,
      preferredCity: 'Udaipur',
      accessibilityRequired: false,
    };

    const topVenue = DEMO_INDIAN_RESTAURANTS[0];
    const result = computeTasteMatchScore(topVenue, profile);

    assert.equal(result.restaurantId, topVenue.id);
    assert.ok(result.score >= 75 && result.score <= 99);
    assert.ok(result.reasons.length >= 1);
  });

  it('normalizes up to 3 restaurants for comparison and picks best rated, best value, and closest', () => {
    const comparison = buildRestaurantComparison(DEMO_INDIAN_RESTAURANTS.slice(0, 5));
    assert.equal(comparison.rows.length, 3);
    assert.ok(comparison.bestRatedId);
    assert.ok(comparison.bestValueId);
    assert.ok(comparison.closestId);
  });

  it('calculates transparent INR group dining split including GST and optional service charge', () => {
    const withService = calculateGroupSplit(8, 1200, true);
    assert.equal(withService.subtotalInr, 9600);
    assert.equal(withService.gstInr, 480);
    assert.equal(withService.serviceChargeInr, 480);
    assert.equal(withService.grandTotalInr, 10560);
    assert.equal(withService.perGuestFinalInr, 1320);

    const withoutService = calculateGroupSplit(4, 1000, false);
    assert.equal(withoutService.serviceChargeInr, 0);
    assert.equal(withoutService.grandTotalInr, 4200);
    assert.equal(withoutService.perGuestFinalInr, 1050);
  });

  it('produces a deterministic 7-day simulated demand forecast from active branches', () => {
    const branches: BranchRecord[] = [
      {
        id: 'b-1',
        name: 'Surya Mahal Lake Courtyard',
        city: 'Udaipur',
        managerName: 'Vikramaditya Singh',
        status: 'open',
        activeTables: 14,
        totalTables: 18,
        dailyRevenueInr: 185000,
        dailyCovers: 120,
        staffOnDuty: 16,
        avgRating: 4.9,
        openIncidents: 1,
      },
      {
        id: 'b-2',
        name: 'Kesar Haveli Terrace',
        city: 'Jaipur',
        managerName: 'Meera Rathore',
        status: 'busy',
        activeTables: 11,
        totalTables: 12,
        dailyRevenueInr: 132000,
        dailyCovers: 95,
        staffOnDuty: 12,
        avgRating: 4.8,
        openIncidents: 0,
      },
    ];

    const forecast = computeDemandForecast(branches);
    assert.equal(forecast.length, 7);
    const mon = forecast.find((d) => d.dayLabel === 'Mon')!;
    const sat = forecast.find((d) => d.dayLabel === 'Sat')!;
    assert.ok(sat.projectedCovers > mon.projectedCovers);
    assert.ok(sat.projectedRevenueInr > mon.projectedRevenueInr);
    assert.ok(sat.recommendedStaff >= 6);
  });

  it('aggregates food waste entries and calculates diversion rate and sustainability score', () => {
    const logs: FoodWasteEntry[] = [
      {
        id: 'w1',
        date: '2026-05-10',
        branchName: 'Surya Mahal Lake Courtyard',
        itemName: 'Herb & Onion Trim',
        category: 'Prep Trim',
        weightKg: 3.5,
        estimatedLossInr: 450,
        divertedToCompost: true,
      },
      {
        id: 'w2',
        date: '2026-05-10',
        branchName: 'Surya Mahal Lake Courtyard',
        itemName: 'Buffet Rice Batch',
        category: 'Overproduction',
        weightKg: 1.5,
        estimatedLossInr: 900,
        divertedToCompost: false,
      },
    ];

    const summary = computeSustainabilityMetrics(logs);
    assert.equal(summary.totalWasteKg, 5);
    assert.equal(summary.totalLossInr, 1350);
    assert.equal(summary.compostedKg, 3.5);
    assert.equal(summary.diversionRatePct, 70);
    assert.ok(summary.sustainabilityScore >= 35 && summary.sustainabilityScore <= 98);
    assert.equal(summary.categoryBreakdown.length, 4);
  });

  it('filters unified activity timeline by portal and keyword query', () => {
    const entries: UnifiedActivityEntry[] = [
      {
        id: 'a1',
        timestamp: '10:15 AM',
        portal: 'customer',
        category: 'support',
        actor: 'Aarav Sharma',
        title: 'Support ticket opened',
        detail: 'Requested Jain thali confirmation',
      },
      {
        id: 'a2',
        timestamp: '10:20 AM',
        portal: 'owner',
        category: 'incident',
        actor: 'Vikramaditya Singh',
        title: 'Incident resolved',
        detail: 'Kitchen pass warmer calibrated',
      },
    ];

    assert.equal(filterActivityTimeline(entries, 'all', '').length, 2);
    assert.equal(filterActivityTimeline(entries, 'owner', '').length, 1);
    assert.equal(filterActivityTimeline(entries, 'all', 'jain').length, 1);
  });
});
