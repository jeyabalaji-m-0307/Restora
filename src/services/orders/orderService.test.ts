import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyKotStatusUpdate,
  buildSeedTrackedOrders,
  computeOwnerOrderMetrics,
  createTrackedFoodOrder,
  filterStaffAssignedOrders,
  getProgressPercentage,
  getStepVisualState,
  transitionOrderStatus,
} from './orderService';
import {
  buildOrderNotification,
  countUnreadNotifications,
  getOrderNotificationCopy,
} from '../notifications/notificationService';

test('createTrackedFoodOrder generates unique demo ID, calculates subtotal/GST/total, and starts at order_placed', () => {
  const seed = buildSeedTrackedOrders();
  const created = createTrackedFoodOrder({
    reservationId: 'res-2',
    bookingCode: 'RST-772419',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    tableNumber: 'T-03',
    section: 'AC Hall',
    customerName: 'Rajeshwari Rathore',
    guestCount: 6,
    items: [
      {
        dishId: 'dish-1',
        name: 'Smoked Paneer Angara Tikka',
        quantity: 2,
        unitPriceInr: 540,
        dietary: 'veg',
      },
    ],
    existingOrders: seed,
    nowIso: '2026-12-10T14:00:00.000Z',
  });

  assert.match(created.orderNumber, /^ORD-\d+$/);
  assert.equal(created.status, 'order_placed');
  assert.equal(created.kotStatus, 'not_generated');
  assert.equal(created.subtotalInr, 1080);
  assert.equal(created.gstInr, 54);
  assert.equal(created.totalInr, 1134);
  assert.equal(
    created.latestNotificationMessage,
    'Your order has been successfully placed. We are waiting for your assigned staff member to accept it.'
  );
  assert.equal(getStepVisualState(created.status, 'order_placed'), 'current');
  assert.equal(getStepVisualState(created.status, 'accepted_by_staff'), 'upcoming');
  assert.equal(getStepVisualState(created.status, 'served'), 'upcoming');
});

test('full 6-stage lifecycle transitions produce exact notification copy and KOT synchronization without marking future stages complete', () => {
  const staff = {
    id: 'st-1',
    name: 'Rohan Nair',
    role: 'Senior Floor Captain',
    shift: 'Evening (17:00 – 23:30)',
    initials: 'RN',
  };

  let order = createTrackedFoodOrder({
    reservationId: 'res-test',
    bookingCode: 'RST-100001',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    tableNumber: 'T-01',
    section: 'AC Hall',
    customerName: 'Ananya Sharma',
    guestCount: 2,
    assignedStaff: staff,
    items: [
      {
        dishId: 'dish-4',
        name: 'Mewari Lal Maas',
        quantity: 1,
        unitPriceInr: 890,
        dietary: 'non_veg',
      },
    ],
  });

  // 2. Accepted by Staff
  order = transitionOrderStatus(order, 'accepted_by_staff', { staff });
  assert.equal(order.status, 'accepted_by_staff');
  assert.equal(order.acceptedByStaff?.name, 'Rohan Nair');
  assert.equal(
    order.latestNotificationMessage,
    'Your order has been accepted by Rohan Nair. Your assigned staff member will assist you with your dining experience.'
  );
  assert.equal(getStepVisualState(order.status, 'order_placed'), 'completed');
  assert.equal(getStepVisualState(order.status, 'accepted_by_staff'), 'current');
  assert.equal(getStepVisualState(order.status, 'kot_sent'), 'upcoming');

  // 3. KOT Sent to Kitchen
  order = transitionOrderStatus(order, 'kot_sent', { staff });
  assert.equal(order.status, 'kot_sent');
  assert.match(order.kotNumber ?? '', /^KOT-\d+$/);
  assert.equal(order.kotStatus, 'generated');
  assert.equal(
    order.latestNotificationMessage,
    'Your order has been forwarded to the kitchen. Your food preparation will begin shortly.'
  );

  // Kitchen marks Received -> Preparing -> Ready to Serve
  const receivedRes = applyKotStatusUpdate(order, 'received');
  order = receivedRes.updated;
  assert.equal(order.kotStatus, 'received');
  assert.equal(order.status, 'kot_sent');

  const prepRes = applyKotStatusUpdate(order, 'preparing');
  order = prepRes.updated;
  assert.equal(order.status, 'preparing');
  assert.equal(order.items[0].prepStatus, 'preparing');
  assert.equal(
    order.latestNotificationMessage,
    'The kitchen is preparing your order. We will notify you when it is ready.'
  );

  const readyRes = applyKotStatusUpdate(order, 'ready_to_serve');
  order = readyRes.updated;
  assert.equal(order.status, 'ready_to_serve');
  assert.equal(order.items[0].prepStatus, 'ready');
  assert.equal(
    order.latestNotificationMessage,
    'Your order is ready to serve! Your assigned staff member will bring it to your table shortly.'
  );
  assert.equal(getStepVisualState(order.status, 'served'), 'upcoming');

  // 6. Staff confirms Served
  order = transitionOrderStatus(order, 'served', { staff });
  assert.equal(order.status, 'served');
  assert.equal(order.kotStatus, 'completed');
  assert.equal(order.items[0].prepStatus, 'served');
  assert.equal(getProgressPercentage(order.status), 100);
  assert.equal(getStepVisualState(order.status, 'served'), 'completed');
  assert.equal(
    order.latestNotificationMessage,
    'Your order has been served. Enjoy your meal!'
  );

  const notif = buildOrderNotification(order, 'served');
  assert.equal(notif.description, getOrderNotificationCopy('served'));
  assert.equal(countUnreadNotifications([notif]), 1);
});

test('filterStaffAssignedOrders returns strictly assigned staff orders and owner metrics sum accurately', () => {
  const seed = buildSeedTrackedOrders();
  const rohanOrders = filterStaffAssignedOrders(seed, 'st-1');
  const meeraOrders = filterStaffAssignedOrders(seed, 'st-2');
  const arjunOrders = filterStaffAssignedOrders(seed, 'st-3');

  assert.ok(rohanOrders.length > 0);
  assert.ok(rohanOrders.every((o) => o.assignedStaff.id === 'st-1'));
  assert.ok(meeraOrders.every((o) => o.assignedStaff.id === 'st-2'));
  assert.ok(arjunOrders.every((o) => o.assignedStaff.id === 'st-3'));

  const metrics = computeOwnerOrderMetrics(seed);
  assert.equal(metrics.total, seed.length);
  assert.equal(
    metrics.newOrders +
      metrics.accepted +
      metrics.preparing +
      metrics.readyToServe +
      metrics.completed,
    metrics.total
  );
});
