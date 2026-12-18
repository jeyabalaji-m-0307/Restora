import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearRecentSearches,
  pushRecentSearch,
  readRecentSearches,
} from './searchHistory.ts';

test('readRecentSearches returns empty array safely when window is undefined (SSR)', () => {
  assert.deepEqual(readRecentSearches(), []);
});

test('pushRecentSearch deduplicates case-insensitively and enforces 5-item cap', () => {
  let list: string[] = [];
  for (const term of ['Jaipur', 'Udaipur', 'Biryani', 'Chennai', 'Goa', 'Mumbai', 'jaipur']) {
    list = pushRecentSearch(term, list);
  }
  assert.equal(list.length, 5);
  assert.equal(list[0], 'jaipur');
  assert.equal(list.filter((t) => t.toLowerCase() === 'jaipur').length, 1);
  assert.deepEqual(list, ['jaipur', 'Mumbai', 'Goa', 'Chennai', 'Biryani']);
});

test('pushRecentSearch ignores blank or single-character noise', () => {
  const base = ['Chennai'];
  assert.deepEqual(pushRecentSearch(' ', base), base);
  assert.deepEqual(pushRecentSearch('a', base), base);
  assert.deepEqual(clearRecentSearches(), []);
});
