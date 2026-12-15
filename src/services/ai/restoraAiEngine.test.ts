import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_FLOOR_TABLES,
  DEMO_MENU_ITEMS,
  DEMO_RESERVATIONS,
} from '../../data/indianDemoData';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import { mockPlatformService } from '../mockPlatformService';
import { buildSeedTrackedOrders } from '../orders/orderService';
import { detectRestoraAiIntent, generateRestoraAiResponse } from './restoraAiEngine';
import { RESTORA_AI_SUGGESTED_PROMPTS, type RestoraAiContextData } from './restoraAiTypes';

const context: RestoraAiContextData = {
  restaurants: mockPlatformService.getApprovedRestaurants(),
  hotels: LUXURY_HOTELS,
  menuItems: DEMO_MENU_ITEMS,
  tables: DEMO_FLOOR_TABLES,
  customerBookings: DEMO_RESERVATIONS.slice(0, 1),
  customerOrders: buildSeedTrackedOrders().slice(0, 2),
};

describe('restoraAiEngine deterministic dining concierge', () => {
  it('classifies core dining intents accurately', () => {
    assert.equal(detectRestoraAiIntent('Find restaurants near me.'), 'restaurant_discovery');
    assert.equal(detectRestoraAiIntent('Recommend a restaurant for two.'), 'restaurant_discovery');
    assert.equal(detectRestoraAiIntent('Show popular dishes.'), 'food_recommendation');
    assert.equal(detectRestoraAiIntent('Find available tables.'), 'table_availability');
    assert.equal(detectRestoraAiIntent('Track my current order.'), 'order_tracking');
    assert.equal(detectRestoraAiIntent('Show my booking code'), 'booking_assistance');
    assert.equal(detectRestoraAiIntent('Help me navigate RESTORA'), 'navigation_help');
    assert.equal(detectRestoraAiIntent('What is the weather on Mars?'), 'fallback');
  });

  it('returns curated restaurant cards and handles unlisted cuisines honestly', () => {
    const res = generateRestoraAiResponse('Find Italian restaurants.', context);
    assert.equal(res.intent, 'restaurant_discovery');
    assert.ok(res.text.toLowerCase().includes('do not have an italian'));
    assert.ok((res.restaurants?.length ?? 0) > 0);
  });

  it('returns budget-sorted restaurants when asked for budget options', () => {
    const res = generateRestoraAiResponse('Explore restaurants within my budget.', context);
    assert.equal(res.intent, 'restaurant_discovery');
    assert.ok((res.restaurants?.length ?? 0) >= 2);
    assert.ok(res.restaurants![0].priceTier <= res.restaurants![1].priceTier);
  });

  it('recommends only available catalog dishes with verified dietary metadata', () => {
    const res = generateRestoraAiResponse('Show popular dishes.', context);
    assert.equal(res.intent, 'food_recommendation');
    assert.ok((res.dishes?.length ?? 0) > 0);
    for (const dish of res.dishes!) {
      const source = DEMO_MENU_ITEMS.find((m) => m.id === dish.id);
      assert.ok(source);
      assert.equal(dish.dietary, source.dietary);
    }
  });

  it('returns live available tables from shared floor state', () => {
    const res = generateRestoraAiResponse('Find available tables.', context);
    assert.equal(res.intent, 'table_availability');
    assert.ok((res.availableTables?.length ?? 0) > 0);
    assert.ok(res.availableTables!.every((t) => t.status === 'available'));
  });

  it('tracks only the passed customer orders and bookings', () => {
    const orderRes = generateRestoraAiResponse('Track my order', context);
    assert.equal(orderRes.intent, 'order_tracking');
    assert.equal(orderRes.orders?.length, 2);

    const bookingRes = generateRestoraAiResponse('Check my reservation', context);
    assert.equal(bookingRes.intent, 'booking_assistance');
    assert.equal(bookingRes.bookings?.length, 1);
  });

  it('plans luxury hotel dining occasions and returns valid hotel routes', () => {
    assert.equal(
      detectRestoraAiIntent('Plan an anniversary evening at a luxury hotel.'),
      'occasion_planning'
    );
    const planRes = generateRestoraAiResponse(
      'Plan an anniversary evening at a luxury hotel.',
      context
    );
    assert.equal(planRes.intent, 'occasion_planning');
    assert.ok((planRes.restaurants?.length ?? 0) >= 1);
    assert.ok((planRes.hotels?.length ?? 0) >= 1);
    assert.ok(
      planRes.actionLinks?.some((l) => l.to === '/hotels/hotel-surya-grand-palace')
    );

    const hotelsRes = generateRestoraAiResponse('Show luxury oceanfront hotels.', context);
    assert.equal(hotelsRes.intent, 'luxury_hotels');
    assert.ok((hotelsRes.hotels?.length ?? 0) >= 2);
    assert.ok(
      hotelsRes.actionLinks?.some((l) => l.to === '/hotels/hotel-surya-grand-palace')
    );
  });

  it('handles all 6 required RESTORA 5.0 intelligent concierge prompts with explanations and times', () => {
    assert.deepEqual(RESTORA_AI_SUGGESTED_PROMPTS, [
      'Find a luxury restaurant.',
      'Plan a birthday dinner.',
      'Find a rooftop dining experience.',
      'Discover hotels with fine dining.',
      'Recommend vegetarian restaurants.',
      'Find a restaurant for a business meeting.',
    ]);

    for (const prompt of RESTORA_AI_SUGGESTED_PROMPTS) {
      const res = generateRestoraAiResponse(prompt, context);
      assert.notEqual(res.intent, 'fallback', `Prompt "${prompt}" should not hit fallback`);
      const hasCards = (res.restaurants?.length ?? 0) > 0 || (res.hotels?.length ?? 0) > 0;
      assert.ok(hasCards, `Prompt "${prompt}" should return hotel or restaurant cards`);

      if (res.restaurants && res.restaurants.length > 0) {
        assert.ok(res.restaurants[0].explanation, `Restaurant card for "${prompt}" needs explanation`);
        assert.ok(
          (res.restaurants[0].suggestedTimes?.length ?? 0) > 0,
          `Restaurant card for "${prompt}" needs suggested booking times`
        );
      }
      if (res.hotels && res.hotels.length > 0) {
        assert.ok(res.hotels[0].explanation, `Hotel card for "${prompt}" needs explanation`);
      }
    }
  });

  it('incorporates Customer Taste Profile into deterministic restaurant ranking', () => {
    const goaContext: RestoraAiContextData = {
      ...context,
      tasteProfile: {
        favoriteCuisines: ['Coastal Goan'],
        dietaryTags: ['seafood_lover'],
        spicePreference: 'medium',
        ambience: 'coastal',
        maxPriceTier: 4,
        preferredCity: 'Goa',
        seatingPreference: 'outdoor',
        preferredDestinations: ['Goa'],
        diningOccasions: ['Sunset Sundowners'],
        accessibilityRequired: false,
      },
    };
    const res = generateRestoraAiResponse('Find a luxury restaurant.', goaContext);
    assert.equal(res.intent, 'restaurant_discovery');
    assert.equal(res.restaurants?.[0]?.city, 'Goa');
    assert.ok(res.restaurants?.[0]?.explanation?.toLowerCase().includes('goa'));
  });

  it('provides direct working RESTORA navigation routes when asked for guidance', () => {
    const res = generateRestoraAiResponse('Where can I find my favorites and profile?', context);
    assert.equal(res.intent, 'navigation_help');
    assert.ok(res.actionLinks?.some((l) => l.to === '/explore'));
    assert.ok(res.actionLinks?.some((l) => l.to === '/profile'));
  });
});
