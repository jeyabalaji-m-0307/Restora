import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeChairPositions,
  evaluateTableForParty,
  getTableDimensions,
  snapToGrid,
} from './tableGeometry';

test('computeChairPositions generates exact chair counts for all 4 table shapes', () => {
  assert.equal(computeChairPositions('round', 4).length, 4);
  assert.equal(computeChairPositions('square', 4).length, 4);
  assert.equal(computeChairPositions('rectangular', 8).length, 8);
  assert.equal(computeChairPositions('booth', 6).length, 6);

  // Dimensions scale smoothly with capacity
  const smallRound = getTableDimensions('round', 2);
  const largeRound = getTableDimensions('round', 6);
  assert.ok(largeRound.width > smallRound.width);
});

test('evaluateTableForParty highlights matching chairs and dims too-small or occupied tables', () => {
  const fit = evaluateTableForParty(6, 'available', 4);
  assert.equal(fit.eligible, true);
  assert.equal(fit.dimmed, false);
  assert.equal(fit.highlightedChairs, 4);

  const tooSmall = evaluateTableForParty(2, 'available', 4);
  assert.equal(tooSmall.eligible, false);
  assert.equal(tooSmall.dimmed, true);
  assert.equal(tooSmall.highlightedChairs, 0);

  const occupied = evaluateTableForParty(6, 'occupied', 4);
  assert.equal(occupied.eligible, false);
  assert.equal(occupied.dimmed, true);
});

test('snapToGrid aligns table coordinates to 20px grid within canvas bounds', () => {
  assert.equal(snapToGrid(113, 20, 20, 620), 120);
  assert.equal(snapToGrid(5, 20, 20, 620), 20);
  assert.equal(snapToGrid(900, 20, 20, 620), 620);
});
