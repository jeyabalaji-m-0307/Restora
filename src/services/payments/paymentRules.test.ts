import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOwnerPaymentAnalytics,
  createPurchasedGiftCard,
  filterAndSortPayments,
  generateDemoTransactionReference,
  isVenueSettlementProvider,
  mapContactPrefsToNotificationPrefs,
  mapNotificationPrefsToContactPrefs,
  MAX_AVATAR_FILE_BYTES,
  parseSavedPaymentMethods,
  redeemGiftCardBalance,
  serializeSavedPaymentMethods,
  validateAlternativeBalancePayment,
  validateCustomerProfileEdit,
  validateProfilePhotoFile,
  type DemoPaymentRecord,
} from './paymentRules';

describe('Profile 2.0 validation rules', () => {
  it('validates JPEG, PNG, and WebP profile photos up to 5 MB and rejects invalid files', () => {
    assert.equal(
      validateProfilePhotoFile({ name: 'avatar.jpg', type: 'image/jpeg', size: 1024 * 500 }).valid,
      true
    );
    assert.equal(
      validateProfilePhotoFile({ name: 'avatar.png', type: 'image/png', size: MAX_AVATAR_FILE_BYTES }).valid,
      true
    );
    assert.equal(
      validateProfilePhotoFile({ name: 'avatar.webp', type: 'image/webp', size: 2048 }).valid,
      true
    );

    const tooLarge = validateProfilePhotoFile({
      name: 'huge.png',
      type: 'image/png',
      size: MAX_AVATAR_FILE_BYTES + 1,
    });
    assert.equal(tooLarge.valid, false);
    assert.match(tooLarge.error ?? '', /5 MB/);

    const badType = validateProfilePhotoFile({
      name: 'doc.pdf',
      type: 'application/pdf',
      size: 1024,
    });
    assert.equal(badType.valid, false);
    assert.match(badType.error ?? '', /JPEG, PNG, or WebP/);
  });

  it('validates Edit Profile form fields accurately', () => {
    const validRes = validateCustomerProfileEdit({
      name: 'Ananya Sharma',
      email: 'ananya.sharma@restora.demo',
      phone: '+91 98204 11220',
      dateOfBirth: '1994-08-18',
      location: 'Mumbai, Maharashtra',
      favouriteCuisine: 'Rajasthani Royal',
    });
    assert.equal(validRes.valid, true);
    assert.deepEqual(validRes.errors, {});

    const invalidRes = validateCustomerProfileEdit({
      name: 'A',
      email: 'not-an-email',
      phone: '1234',
      dateOfBirth: '2099-01-01',
      location: '',
      favouriteCuisine: '',
    });
    assert.equal(invalidRes.valid, false);
    assert.ok(invalidRes.errors.name);
    assert.ok(invalidRes.errors.email);
    assert.ok(invalidRes.errors.phone);
    assert.ok(invalidRes.errors.dateOfBirth);
    assert.ok(invalidRes.errors.location);
    assert.ok(invalidRes.errors.favouriteCuisine);
  });
});

describe('Payments 1.0 checkout, balance, filter, and owner analytics rules', () => {
  const samplePayments: DemoPaymentRecord[] = [
    {
      id: 'pay-1',
      customerId: 'RST-DINER-2048',
      customerName: 'Ananya Sharma',
      restaurantId: 'demo-rest-surya-mahal',
      restaurantName: 'Surya Mahal Lake Courtyard',
      orderId: 'ORD-4021',
      reservationId: 'RST-849201',
      tableNumber: 'R-01',
      items: [{ name: 'Mewari Lal Maas', quantity: 2, unitPriceInr: 890 }],
      subtotalInr: 1780,
      taxInr: 89,
      serviceChargeInr: 89,
      discountInr: 0,
      amount: 1958,
      currency: 'INR',
      paymentMethod: 'upi',
      provider: 'Google Pay',
      maskedIdentifier: 'ananya@okhdfcbank',
      status: 'paid_demo',
      demoTransactionReference: 'RST-DEMO-20261208-4102',
      createdAt: '2026-12-08T20:15:00',
      isSimulated: true,
    },
    {
      id: 'pay-2',
      customerId: 'RST-DINER-2048',
      customerName: 'Ananya Sharma',
      restaurantId: 'demo-rest-amber-terrace',
      restaurantName: 'Amber Terrace & Haveli Grill',
      orderId: 'ORD-4024',
      tableNumber: 'T-02',
      items: [{ name: 'Galouti Lamb Kebabs', quantity: 1, unitPriceInr: 760 }],
      subtotalInr: 760,
      taxInr: 38,
      serviceChargeInr: 38,
      discountInr: 0,
      amount: 836,
      currency: 'INR',
      paymentMethod: 'other',
      provider: 'Cash at Restaurant',
      status: 'pending',
      demoTransactionReference: 'RST-DEMO-20261210-1890',
      createdAt: '2026-12-10T19:30:00',
      isSimulated: true,
    },
    {
      id: 'pay-3',
      customerId: 'RST-DINER-2048',
      customerName: 'Ananya Sharma',
      restaurantId: 'demo-rest-vagator-palms',
      restaurantName: 'Vagator Palms Coastal Deck',
      items: [{ name: 'Konkan Pomfret', quantity: 2, unitPriceInr: 950 }],
      subtotalInr: 1900,
      taxInr: 95,
      serviceChargeInr: 95,
      discountInr: 100,
      amount: 1990,
      currency: 'INR',
      paymentMethod: 'card',
      provider: 'Visa',
      maskedIdentifier: '•••• 4821',
      status: 'refunded_demo',
      demoTransactionReference: 'RST-DEMO-20261205-7741',
      createdAt: '2026-12-05T21:10:00',
      isSimulated: true,
    },
    {
      id: 'pay-4',
      customerId: 'RST-DINER-2048',
      customerName: 'Ananya Sharma',
      restaurantId: 'demo-rest-surya-mahal',
      restaurantName: 'Surya Mahal Lake Courtyard',
      items: [{ name: 'Dal Makhani', quantity: 1, unitPriceInr: 620 }],
      subtotalInr: 620,
      taxInr: 31,
      serviceChargeInr: 31,
      discountInr: 0,
      amount: 682,
      currency: 'INR',
      paymentMethod: 'netbanking',
      provider: 'HDFC Bank (Demo)',
      status: 'failed_demo',
      demoTransactionReference: 'RST-DEMO-20261209-9930',
      createdAt: '2026-12-09T13:45:00',
      isSimulated: true,
    },
  ];

  it('generates structured demo transaction references', () => {
    const ref = generateDemoTransactionReference(new Date('2026-12-10T10:00:00'));
    assert.match(ref, /^RST-DEMO-20261210-\d{4}$/);
  });

  it('validates Gift Card and Reward Points balances accurately', () => {
    const okGift = validateAlternativeBalancePayment({
      provider: 'RESTORA Gift Card',
      finalAmountInr: 1500,
      giftCardBalanceInr: 2500,
      availableRewardPoints: 0,
    });
    assert.equal(okGift.allowed, true);

    const lowGift = validateAlternativeBalancePayment({
      provider: 'RESTORA Gift Card',
      finalAmountInr: 3000,
      giftCardBalanceInr: 2500,
      availableRewardPoints: 0,
    });
    assert.equal(lowGift.allowed, false);

    const okPts = validateAlternativeBalancePayment({
      provider: 'RESTORA Reward Points',
      finalAmountInr: 1000,
      giftCardBalanceInr: 0,
      availableRewardPoints: 2500,
    });
    assert.equal(okPts.allowed, true);
    assert.equal(okPts.requiredPoints, 2000);

    const lowPts = validateAlternativeBalancePayment({
      provider: 'RESTORA Reward Points',
      finalAmountInr: 1500,
      giftCardBalanceInr: 0,
      availableRewardPoints: 2000,
    });
    assert.equal(lowPts.allowed, false);
  });

  it('filters and sorts payment history deterministically', () => {
    const upiOnly = filterAndSortPayments(samplePayments, { category: 'upi' });
    assert.equal(upiOnly.length, 1);
    assert.equal(upiOnly[0].id, 'pay-1');

    const bySearch = filterAndSortPayments(samplePayments, { query: 'amber' });
    assert.equal(bySearch.length, 1);
    assert.equal(bySearch[0].id, 'pay-2');

    const highestFirst = filterAndSortPayments(samplePayments, { sortBy: 'amount_desc' });
    assert.equal(highestFirst[0].id, 'pay-3');
    assert.equal(highestFirst[highestFirst.length - 1].id, 'pay-4');
  });

  it('computes owner payment analytics with date range filtering', () => {
    const all = computeOwnerPaymentAnalytics(samplePayments);
    assert.equal(all.totalDemoCollectionsInr, 1958);
    assert.equal(all.paidCount, 1);
    assert.equal(all.pendingCount, 1);
    assert.equal(all.pendingAmountInr, 836);
    assert.equal(all.failedCount, 1);
    assert.equal(all.refundedCount, 1);
    assert.equal(all.refundedAmountInr, 1990);

    const recent = computeOwnerPaymentAnalytics(samplePayments, {
      start: '2026-12-09',
      end: '2026-12-10',
    });
    assert.equal(recent.paidCount, 0);
    assert.equal(recent.pendingCount, 1);
    assert.equal(recent.failedCount, 1);
  });

  it('recognizes Pay at Restaurant, Cash at Restaurant, and Pay at Counter as venue settlement options', () => {
    assert.equal(isVenueSettlementProvider('Pay at Restaurant'), true);
    assert.equal(isVenueSettlementProvider('Cash at Restaurant'), true);
    assert.equal(isVenueSettlementProvider('Pay at Counter'), true);
    assert.equal(isVenueSettlementProvider('Google Pay'), false);
  });

  it('creates personalized demo gift cards and handles valid & invalid redemptions', () => {
    const purchased = createPurchasedGiftCard({
      designId: 'restora-black-obsidian',
      amountInr: 2500,
      recipientName: 'Rohan Mehta',
      personalMessage: 'Happy Anniversary!',
      now: new Date('2026-12-12T12:00:00Z'),
    });

    assert.equal(purchased.card.balanceInr, 2500);
    assert.equal(purchased.card.recipientName, 'Rohan Mehta');
    assert.equal(purchased.historyEntry.type, 'purchased_demo');
    assert.match(purchased.demoReference, /^RST-DEMO-/);

    const partial = redeemGiftCardBalance(
      purchased.card,
      1000,
      'Dinner at Surya Mahal Lake Courtyard',
      new Date('2026-12-12T19:00:00Z')
    );
    assert.equal(partial.ok, true);
    if (partial.ok) {
      assert.equal(partial.updatedCard.balanceInr, 1500);
      assert.equal(partial.historyEntry.amountInr, -1000);
      assert.equal(partial.historyEntry.balanceAfterInr, 1500);

      const overdraw = redeemGiftCardBalance(partial.updatedCard, 2000, 'Too large');
      assert.equal(overdraw.ok, false);
    }
  });

  it('round-trips saved payment methods and contact preferences safely without raw credentials', () => {
    const serialized = serializeSavedPaymentMethods([
      {
        id: 'spm-1',
        customerId: 'user-uuid-1',
        type: 'upi',
        provider: 'Google Pay',
        maskedIdentifier: 'jeya@okaxis',
        displayLabel: 'Primary UPI',
        isPreferred: true,
        addedAt: '2026-12-17',
      },
      {
        id: 'spm-2',
        customerId: 'user-uuid-1',
        type: 'card',
        provider: 'HDFC Visa',
        maskedIdentifier: '•••• 4242',
        displayLabel: 'Dining Card',
        isPreferred: false,
        addedAt: '2026-12-17',
      },
    ]);

    assert.equal(serialized.length, 2);
    assert.equal('customerId' in serialized[0], false);

    const parsed = parseSavedPaymentMethods(serialized, 'user-uuid-1');
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0].provider, 'Google Pay');
    assert.equal(parsed[0].isPreferred, true);
    assert.equal(parsed[1].maskedIdentifier, '•••• 4242');

    // Automatically elects first method as preferred if none marked
    const autoPreferred = parseSavedPaymentMethods(
      [{ id: 'spm-3', type: 'wallet', provider: 'Paytm', maskedIdentifier: '+91••••12', isPreferred: false }],
      'user-uuid-2'
    );
    assert.equal(autoPreferred[0].isPreferred, true);

    const mapped = mapContactPrefsToNotificationPrefs({
      emailBookingUpdates: false,
      smsTableAlerts: true,
      whatsappConcierge: false,
      offerNotifications: false,
      preferredChannel: 'sms',
    });
    const roundTripped = mapNotificationPrefsToContactPrefs(mapped);
    assert.deepEqual(roundTripped, {
      emailBookingUpdates: false,
      smsTableAlerts: true,
      whatsappConcierge: false,
      offerNotifications: false,
      preferredChannel: 'sms',
    });
  });
});
