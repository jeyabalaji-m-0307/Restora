import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBranchOperationsSnapshot,
  canTransitionPurchaseRequest,
  classifyOrderIntoFiveKdsColumn,
  computeOwnerCommandMetrics,
  getNextArrivalStatus,
  getNextPurchaseRequestAction,
  groupOrdersByFiveKdsColumns,
  isDateWithinOperationsFilter,
  KDS_FIVE_COLUMNS,
  maskCustomerEmail,
  maskCustomerId,
} from './operationsCommandRules';
import type { TrackedFoodOrder } from '../../types/order';

function makeOrder(overrides: Partial<TrackedFoodOrder>): TrackedFoodOrder {
  return {
    id: 'ord-1',
    orderNumber: 'ORD-1001',
    reservationId: 'res-1',
    bookingCode: 'RST-1001',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    tableNumber: 'T-01',
    section: 'Courtyard',
    customerName: 'Aarav Sharma',
    guestCount: 2,
    orderDate: '2026-05-12',
    items: [
      {
        id: 'i1',
        dishId: 'dish-1',
        name: 'Smoked Paneer Tikka',
        quantity: 2,
        unitPriceInr: 680,
        dietary: 'veg',
        prepStatus: 'queued',
      },
    ],
    subtotalInr: 1360,
    gstInr: 68,
    totalInr: 1428,
    placedAt: '2026-05-12T18:30:00.000Z',
    status: 'order_placed',
    kotStatus: 'not_generated',
    assignedStaff: {
      id: 'st-1',
      name: 'Riya Kapoor',
      role: 'Floor Captain',
      shift: 'Evening',
      initials: 'RK',
    },
    stageTimestamps: { order_placed: '2026-05-12T18:30:00.000Z' },
    latestNotificationMessage: 'Order placed',
    isDemoData: true,
    ...overrides,
  };
}

test('KDS_FIVE_COLUMNS defines all 5 operational stages in exact sequence', () => {
  assert.deepEqual(
    KDS_FIVE_COLUMNS.map((c) => c.title),
    ['New Orders', 'Accepted', 'Preparing', 'Ready to Serve', 'Completed']
  );
});

test('groupOrdersByFiveKdsColumns routes orders across all 5 KDS columns accurately', () => {
  const orders: TrackedFoodOrder[] = [
    makeOrder({ id: 'o1', status: 'order_placed', kotStatus: 'not_generated' }),
    makeOrder({ id: 'o2', status: 'kot_sent', kotNumber: 'KOT-101', kotStatus: 'generated' }),
    makeOrder({ id: 'o3', status: 'kot_sent', kotNumber: 'KOT-102', kotStatus: 'received' }),
    makeOrder({ id: 'o4', status: 'preparing', kotNumber: 'KOT-103', kotStatus: 'preparing' }),
    makeOrder({ id: 'o5', status: 'ready_to_serve', kotNumber: 'KOT-104', kotStatus: 'ready_to_serve' }),
    makeOrder({ id: 'o6', status: 'served', kotNumber: 'KOT-105', kotStatus: 'completed' }),
  ];

  const grouped = groupOrdersByFiveKdsColumns(orders);
  assert.equal(grouped.new_orders.length, 2);
  assert.equal(grouped.accepted.length, 1);
  assert.equal(grouped.preparing.length, 1);
  assert.equal(grouped.ready_to_serve.length, 1);
  assert.equal(grouped.completed.length, 1);
  assert.equal(classifyOrderIntoFiveKdsColumn(orders[3]), 'preparing');
});

test('isDateWithinOperationsFilter handles all, today, 7d, custom, and empty ranges', () => {
  const refNow = new Date(2026, 4, 15, 12, 0, 0); // 2026-05-15

  assert.equal(isDateWithinOperationsFilter('2026-01-01', { preset: 'all' }, refNow), true);
  assert.equal(isDateWithinOperationsFilter('2026-05-15', { preset: 'today' }, refNow), true);
  assert.equal(isDateWithinOperationsFilter('2026-05-14', { preset: 'today' }, refNow), false);
  assert.equal(isDateWithinOperationsFilter('2026-05-12', { preset: '7d' }, refNow), true);
  assert.equal(isDateWithinOperationsFilter('2026-04-01', { preset: '7d' }, refNow), false);
  assert.equal(
    isDateWithinOperationsFilter(
      '2026-05-12',
      { preset: 'custom', startDate: '2026-05-10', endDate: '2026-05-14' },
      refNow
    ),
    true
  );
  assert.equal(
    isDateWithinOperationsFilter(
      '2026-05-12',
      { preset: 'custom', startDate: '2027-01-01', endDate: '2027-01-05' },
      refNow
    ),
    false
  );
});

test('maskCustomerEmail and maskCustomerId protect raw customer details in Admin views', () => {
  assert.equal(maskCustomerEmail('ananya.sharma@restora.demo'), 'an***a@restora.demo');
  assert.equal(maskCustomerEmail('a@b.com'), '***@masked.demo');
  assert.equal(maskCustomerId('cust-99412'), 'RST-CU••12');
});

test('purchase request lifecycle transitions and actions work deterministically', () => {
  assert.equal(canTransitionPurchaseRequest('requested', 'approved'), true);
  assert.equal(canTransitionPurchaseRequest('requested', 'received'), false);
  assert.equal(canTransitionPurchaseRequest('approved', 'received'), true);
  assert.equal(canTransitionPurchaseRequest('received', 'cancelled'), false);

  assert.equal(getNextPurchaseRequestAction('requested')?.nextStatus, 'approved');
  assert.equal(getNextPurchaseRequestAction('approved')?.nextStatus, 'received');
  assert.equal(getNextPurchaseRequestAction('received'), null);
});

test('guest arrival status advances cleanly from expected -> checked_in -> seated -> completed', () => {
  assert.equal(getNextArrivalStatus('expected'), 'checked_in');
  assert.equal(getNextArrivalStatus('checked_in'), 'seated');
  assert.equal(getNextArrivalStatus('seated'), 'completed');
  assert.equal(getNextArrivalStatus('completed'), null);
  assert.equal(getNextArrivalStatus('no_show'), null);
});

test('computeOwnerCommandMetrics aggregates revenue, occupancy, kitchen, and menu stats', () => {
  const metrics = computeOwnerCommandMetrics({
    payments: [
      {
        id: 'p1',
        customerId: 'c1',
        customerName: 'Ananya',
        restaurantId: 'demo-rest-surya-mahal',
        restaurantName: 'Surya Mahal',
        items: [{ name: 'Tasting Menu', quantity: 1, unitPriceInr: 2500 }],
        subtotalInr: 2500,
        taxInr: 0,
        serviceChargeInr: 0,
        discountInr: 0,
        amount: 2500,
        currency: 'INR',
        paymentMethod: 'upi',
        provider: 'UPI Demo',
        status: 'paid_demo',
        demoTransactionReference: 'TXN-1',
        createdAt: '2026-05-12T10:00:00Z',
        isSimulated: true,
      },
      {
        id: 'p2',
        customerId: 'c2',
        customerName: 'Kabir',
        restaurantId: 'demo-rest-surya-mahal',
        restaurantName: 'Surya Mahal',
        items: [{ name: 'Dinner', quantity: 1, unitPriceInr: 4200 }],
        subtotalInr: 4200,
        taxInr: 0,
        serviceChargeInr: 0,
        discountInr: 0,
        amount: 4200,
        currency: 'INR',
        paymentMethod: 'card',
        provider: 'Card Demo',
        status: 'refunded_demo',
        demoTransactionReference: 'TXN-2',
        createdAt: '2026-05-12T11:00:00Z',
        isSimulated: true,
      },
    ],
    reservations: [
      {
        id: 'r1',
        bookingCode: 'RST-1',
        restaurantId: 'demo-rest-surya-mahal',
        restaurantName: 'Surya Mahal',
        city: 'Udaipur',
        tableNumber: 'T-01',
        section: 'Courtyard',
        guestName: 'Aarav',
        guestEmail: 'aarav@demo.local',
        guestPhone: 'masked',
        partySize: 4,
        date: '2026-05-15',
        time: '20:00',
        status: 'confirmed',
      },
    ],
    tables: [
      {
        id: 't1',
        tableNumber: 'T-01',
        name: 'Lakeview',
        section: 'Courtyard',
        capacity: 4,
        minPartySize: 2,
        shape: 'round',
        tableCategory: 'four_seater',
        status: 'occupied',
        x: 20,
        y: 20,
        qrToken: 'qr-1',
        assignedWaiter: 'Riya',
        seatingNotes: 'Lake view',
      },
      {
        id: 't2',
        tableNumber: 'T-02',
        name: 'Pavilion',
        section: 'Courtyard',
        capacity: 4,
        minPartySize: 2,
        shape: 'round',
        tableCategory: 'four_seater',
        status: 'available',
        x: 40,
        y: 20,
        qrToken: 'qr-2',
        assignedWaiter: 'Riya',
        seatingNotes: 'Courtyard',
      },
    ],
    orders: [makeOrder({ id: 'o1', status: 'preparing', kotStatus: 'preparing', kotNumber: 'KOT-1' })],
    inventoryItems: [
      {
        id: 'inv-1',
        name: 'Saffron',
        category: 'Spices & Dry',
        quantity: 2,
        unit: 'kg',
        minimumStock: 5,
        purchasePriceInr: 900,
        supplier: 'Mewar Guild',
        status: 'low_stock',
        lastUpdated: 'Today',
      },
    ],
    menuItems: [],
  });

  assert.equal(metrics.mockTransactionRevenueInr, 2500);
  assert.equal(metrics.completedPaymentsCount, 1);
  assert.equal(metrics.refundedPaymentsCount, 1);
  assert.equal(metrics.tableOccupancyPct, 50);
  assert.equal(metrics.kdsPreparingCount, 1);
  assert.equal(metrics.lowStockAlertCount, 1);
  assert.equal(metrics.topMenuItems[0]?.name, 'Smoked Paneer Tikka');
});

test('buildBranchOperationsSnapshot builds branch-scoped reservations, menus, and staff', () => {
  const snap = buildBranchOperationsSnapshot({
    id: 'br-jaipur',
    name: 'Kesar Haveli Terrace',
    city: 'Jaipur',
    managerName: 'Meera Rathore',
    status: 'busy',
    activeTables: 12,
    totalTables: 15,
    dailyRevenueInr: 150000,
    dailyCovers: 100,
    staffOnDuty: 13,
    avgRating: 4.8,
    openIncidents: 0,
  });

  assert.equal(snap.occupancyPct, 80);
  assert.equal(snap.avgCheckInr, 1500);
  assert.equal(snap.reservations.length, 3);
  assert.equal(snap.signatureMenu.length, 4);
  assert.equal(snap.staffRoster[0]?.name, 'Meera Rathore');
});
