import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedTrackedOrders } from '../orders/orderService';
import {
  canTransitionKotStatus,
  computeKitchenMetrics,
  getElapsedMinutes,
  getKdsColumn,
  getNextKotAction,
  getOrderPriority,
  groupKotOrdersByColumn,
  isOrderDelayed,
} from './kdsService';

describe('kdsService pure Kitchen Display System logic', () => {
  it('enforces valid sequential KOT transitions and blocks invalid jumps', () => {
    assert.equal(canTransitionKotStatus('generated', 'received'), true);
    assert.equal(canTransitionKotStatus('generated', 'preparing'), false);
    assert.equal(canTransitionKotStatus('generated', 'completed'), false);

    assert.equal(canTransitionKotStatus('received', 'preparing'), true);
    assert.equal(canTransitionKotStatus('received', 'ready_to_serve'), false);

    assert.equal(canTransitionKotStatus('preparing', 'ready_to_serve'), true);
    assert.equal(canTransitionKotStatus('preparing', 'completed'), false);

    assert.equal(canTransitionKotStatus('ready_to_serve', 'completed'), true);
    assert.equal(canTransitionKotStatus('completed', 'received'), false);
  });

  it('maps KOT statuses into the 4 commercial KDS columns accurately', () => {
    assert.equal(getKdsColumn('not_generated'), null);
    assert.equal(getKdsColumn('generated'), 'new_orders');
    assert.equal(getKdsColumn('received'), 'new_orders');
    assert.equal(getKdsColumn('preparing'), 'preparing');
    assert.equal(getKdsColumn('ready_to_serve'), 'ready_to_serve');
    assert.equal(getKdsColumn('completed'), 'completed');
  });

  it('provides next action label for each active KOT status', () => {
    assert.equal(getNextKotAction('generated')?.nextStatus, 'received');
    assert.equal(getNextKotAction('received')?.nextStatus, 'preparing');
    assert.equal(getNextKotAction('preparing')?.nextStatus, 'ready_to_serve');
    assert.equal(getNextKotAction('ready_to_serve')?.nextStatus, 'completed');
    assert.equal(getNextKotAction('completed'), null);
  });

  it('groups seed KOT orders and computes kitchen metrics cleanly', () => {
    const orders = buildSeedTrackedOrders();
    const grouped = groupKotOrdersByColumn(orders);

    assert.equal(grouped.new_orders.length, 1);
    assert.equal(grouped.preparing.length, 1);
    assert.equal(grouped.ready_to_serve.length, 1);
    assert.equal(grouped.completed.length, 1);

    const metrics = computeKitchenMetrics(orders, Date.now());
    assert.equal(metrics.activeKotCount, 3);
    assert.equal(metrics.pendingCount, 1);
    assert.equal(metrics.preparingCount, 1);
    assert.equal(metrics.readyCount, 1);
    assert.equal(metrics.completedCount, 1);
    assert.ok(metrics.averagePrepMinutes > 0);
  });

  it('detects delayed orders deterministically when elapsed time exceeds target', () => {
    const orders = buildSeedTrackedOrders();
    const preparingOrder = {
      ...orders.find((o) => o.kotStatus === 'preparing')!,
      specialInstructions: undefined,
      guestCount: 2,
    };

    const laterNow = Date.parse(preparingOrder.placedAt) + 55 * 60000;
    assert.ok(getElapsedMinutes(preparingOrder, laterNow) > 40);
    assert.equal(isOrderDelayed(preparingOrder, laterNow), true);
    assert.equal(getOrderPriority(preparingOrder, laterNow), 'rush');

    // Completed orders are never flagged delayed
    const completedOrder = orders.find((o) => o.kotStatus === 'completed')!;
    assert.equal(isOrderDelayed(completedOrder, laterNow), false);
  });
});
