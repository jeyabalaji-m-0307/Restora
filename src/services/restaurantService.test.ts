import test from 'node:test';
import assert from 'node:assert/strict';
import { createRestaurantService } from './restaurantService';

test('restaurantService returns honest unconfigured empty states when Supabase client is null', async () => {
  const service = createRestaurantService(null);

  const [popular, topRated, nearby, newlyAdded, offers, reviews, detail] = await Promise.all([
    service.getPopular(),
    service.getTopRated(),
    service.getNearby('San Francisco, CA'),
    service.getNewlyAdded(),
    service.getSpecialOffers(),
    service.getRecentReviews(),
    service.getRestaurantById('abc-123'),
  ]);

  assert.equal(popular.status, 'unconfigured');
  assert.deepEqual(popular.data, []);

  assert.equal(topRated.status, 'unconfigured');
  assert.deepEqual(topRated.data, []);

  assert.equal(nearby.status, 'unconfigured');
  assert.deepEqual(nearby.data, []);

  assert.equal(newlyAdded.status, 'unconfigured');
  assert.deepEqual(newlyAdded.data, []);

  assert.equal(offers.status, 'unconfigured');
  assert.deepEqual(offers.data, []);

  assert.equal(reviews.status, 'unconfigured');
  assert.deepEqual(reviews.data, []);

  assert.equal(detail.status, 'unconfigured');
  assert.equal(detail.data, null);
});
