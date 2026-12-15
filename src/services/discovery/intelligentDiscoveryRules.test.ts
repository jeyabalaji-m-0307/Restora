import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import { mockPlatformService } from '../mockPlatformService';
import type { TasteProfile } from '../restora3/restora3Rules';
import {
  buildNearbyDiscovery,
  buildPersonalizedRecommendations,
  buildSpecialOccasionCards,
  CURATED_DINING_COLLECTIONS,
  getCuratedCollectionItems,
} from './intelligentDiscoveryRules';

const restaurants = mockPlatformService.getApprovedRestaurants();

describe('intelligentDiscoveryRules (RESTORA 5.0 Discover & Taste Personalization)', () => {
  it('updates personalized recommendations deterministically when customer taste profile changes', () => {
    const goaCoastalProfile: TasteProfile = {
      favoriteCuisines: ['Coastal', 'Seafood'],
      dietaryTags: ['seafood_lover'],
      spicePreference: 'medium',
      ambience: 'coastal',
      maxPriceTier: 4,
      preferredCity: 'Goa',
      preferredDestinations: ['Goa'],
      seatingPreference: 'outdoor',
      diningOccasions: ['Coastal Sunset'],
      accessibilityRequired: false,
    };

    const udaipurHeritageProfile: TasteProfile = {
      favoriteCuisines: ['Rajasthani'],
      dietaryTags: ['veg'],
      spicePreference: 'mild',
      ambience: 'heritage',
      maxPriceTier: 4,
      preferredCity: 'Udaipur',
      preferredDestinations: ['Udaipur'],
      seatingPreference: 'indoor',
      diningOccasions: ['Romantic Anniversary'],
      accessibilityRequired: false,
    };

    const goaRecs = buildPersonalizedRecommendations(LUXURY_HOTELS, restaurants, goaCoastalProfile, 4);
    const udaipurRecs = buildPersonalizedRecommendations(LUXURY_HOTELS, restaurants, udaipurHeritageProfile, 4);

    assert.equal(goaRecs.length, 4);
    assert.equal(udaipurRecs.length, 4);
    assert.equal(goaRecs[0].city, 'Goa');
    assert.equal(udaipurRecs[0].city, 'Udaipur');
    assert.notEqual(goaRecs[0].id, udaipurRecs[0].id);
    assert.ok(goaRecs[0].explanation.toLowerCase().includes('goa'));
    assert.ok(udaipurRecs[0].explanation.toLowerCase().includes('udaipur'));
  });

  it('produces valid detail routes for every personalized recommendation', () => {
    const profile: TasteProfile = {
      favoriteCuisines: ['North Indian'],
      dietaryTags: ['veg'],
      spicePreference: 'medium',
      ambience: 'rooftop',
      maxPriceTier: 3,
      preferredCity: 'Jaipur',
      preferredDestinations: ['Jaipur'],
      seatingPreference: 'outdoor',
      diningOccasions: ['Birthday Dinner'],
      accessibilityRequired: false,
    };

    const recs = buildPersonalizedRecommendations(LUXURY_HOTELS, restaurants, profile, 6);
    for (const item of recs) {
      assert.ok(
        item.detailRoute.startsWith('/hotels/') || item.detailRoute.startsWith('/restaurant/'),
        `Unexpected route ${item.detailRoute}`
      );
      assert.ok(item.explanation.length > 10);
      assert.ok(item.priceLabel.length > 0);
    }
  });

  it('resolves nearby destination discovery using explicitly selected location', () => {
    const mumbaiNearby = buildNearbyDiscovery('Mumbai', LUXURY_HOTELS, restaurants);
    assert.equal(mumbaiNearby.selectedCity, 'Mumbai');
    assert.ok(mumbaiNearby.localHotels.some((h) => h.city === 'Mumbai'));
    assert.ok(mumbaiNearby.localRestaurants.some((r) => r.city === 'Mumbai'));
    assert.ok(mumbaiNearby.nearbyCorridors.length >= 2);
    assert.ok(mumbaiNearby.nearbyCorridors.some((c) => c.city === 'Goa'));
  });

  it('populates every curated dining collection and special occasion card with real venues', () => {
    for (const col of CURATED_DINING_COLLECTIONS) {
      const items = getCuratedCollectionItems(col.id, LUXURY_HOTELS, restaurants);
      assert.ok(items.length >= 2, `Collection ${col.id} returned too few items`);
      for (const item of items) {
        assert.ok(item.detailRoute.startsWith('/hotels/') || item.detailRoute.startsWith('/restaurant/'));
      }
    }

    const occasions = buildSpecialOccasionCards(LUXURY_HOTELS, restaurants);
    assert.equal(occasions.length, 4);
    assert.ok(occasions.some((o) => o.occasion === 'Birthday Dinner'));
    assert.ok(occasions.some((o) => o.occasion === 'Business Meeting'));
  });
});
