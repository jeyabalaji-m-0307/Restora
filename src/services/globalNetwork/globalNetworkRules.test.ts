import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import { DEMO_INDIAN_RESTAURANTS as DEMO_RESTAURANTS } from '../../data/indianDemoData';
import { HOSPITALITY_GROUPS } from '../../data/globalHospitalityNetworkData';
import {
  buildBranchReservationTrends,
  buildPartnerGroupPortfolio,
  buildUnifiedGlobalCatalog,
  DEFAULT_GLOBAL_CATALOG_FILTERS,
  filterGlobalHospitalityCatalog,
  formatInternationalAddress,
  formatInternationalPhone,
  formatMockCurrencyDisplay,
  formatPropertyLocalTime,
  getBranchInventoryAlerts,
  getPropertyNetworkContext,
} from './globalNetworkRules';
import type { BranchRecord } from '../../hooks/useRestora3Ecosystem';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';

describe('RESTORA 5.0 Global Hospitality Network Rules', () => {
  it('builds a unified catalog covering hotels, resorts, restaurants, independent dining, private dining, and event venues', () => {
    const catalog = buildUnifiedGlobalCatalog(LUXURY_HOTELS, DEMO_RESTAURANTS);
    const entityTypes = new Set(catalog.map((e) => e.entityType));

    assert.ok(entityTypes.has('hotel'), 'Expected hotel entities');
    assert.ok(entityTypes.has('resort'), 'Expected resort entities');
    assert.ok(entityTypes.has('restaurant'), 'Expected restaurant entities');
    assert.ok(entityTypes.has('independent_dining'), 'Expected independent dining venues');
    assert.ok(entityTypes.has('private_dining'), 'Expected private dining spaces');
    assert.ok(entityTypes.has('event_venue'), 'Expected event venues');
    assert.ok(
      catalog.every((item) => item.isDemonstrationProperty === true),
      'Every catalog entity must be flagged as a demonstration property'
    );
  });

  it('filters global catalog accurately by country, city, collection, amenity, and price availability', () => {
    const catalog = buildUnifiedGlobalCatalog(LUXURY_HOTELS, DEMO_RESTAURANTS);

    const japanItems = filterGlobalHospitalityCatalog(catalog, {
      ...DEFAULT_GLOBAL_CATALOG_FILTERS,
      country: 'Japan',
    });
    assert.ok(japanItems.length >= 2, 'Expected Kyoto sanctuary and independent counter in Japan');
    assert.ok(japanItems.every((i) => i.country === 'Japan'));

    const onInquiryItems = filterGlobalHospitalityCatalog(catalog, {
      ...DEFAULT_GLOBAL_CATALOG_FILTERS,
      priceBand: 'on_inquiry',
    });
    assert.ok(onInquiryItems.length >= 1, 'Expected at least one venue with omitted price');
    assert.ok(onInquiryItems.every((i) => i.nativePrice === undefined));

    const franceConservatories = filterGlobalHospitalityCatalog(catalog, {
      ...DEFAULT_GLOBAL_CATALOG_FILTERS,
      country: 'France',
      collectionId: 'col-private-gala-salons',
    });
    assert.ok(franceConservatories.length >= 1);
  });

  it('formats native mock currency strictly without fake FX conversion and handles missing prices gracefully', () => {
    const jpyLabel = formatMockCurrencyDisplay(
      { amount: 145000, currency: 'JPY', unitLabel: 'per night' },
      'en-US'
    );
    assert.ok(jpyLabel.includes('145,000') && jpyLabel.includes('per night'));

    const eurLabel = formatMockCurrencyDisplay(
      { amount: 980, currency: 'EUR', unitLabel: 'per night' },
      'en-GB'
    );
    assert.ok(eurLabel.includes('980'));

    const missingLabel = formatMockCurrencyDisplay(undefined, 'en-IN');
    assert.equal(missingLabel, 'Price on inquiry (not supplied)');
  });

  it('formats international addresses according to Japanese, European, and Standard regional conventions', () => {
    const jpAddr = formatInternationalAddress({
      street: '18 Sagatenryuji Susukinobabacho',
      city: 'Kyoto',
      region: 'Kyoto Prefecture',
      postalCode: '616-8385',
      country: 'Japan',
      countryCode: 'JP',
    });
    assert.ok(jpAddr.startsWith('〒616-8385'), `Expected Japanese postal prefix, got: ${jpAddr}`);

    const euAddr = formatInternationalAddress({
      street: 'Via Regina 40',
      city: 'Bellagio',
      region: 'Lombardy',
      postalCode: '22021',
      country: 'Italy',
      countryCode: 'IT',
    });
    assert.ok(euAddr.includes('22021 Bellagio'), `Expected European postal-before-city, got: ${euAddr}`);
  });

  it('formats international phone numbers and property local time zones deterministically', () => {
    assert.equal(formatInternationalPhone('+39 031 555 0148'), '+39 031 555 0148');
    assert.equal(formatInternationalPhone(''), 'Concierge contact on request');

    const fixedDate = new Date('2026-06-15T12:00:00Z');
    const tokyoTime = formatPropertyLocalTime('Asia/Tokyo', 'en-US', fixedDate);
    assert.ok(tokyoTime.includes('Asia/Tokyo') && (tokyoTime.includes('09:00') || tokyoTime.includes('21:00')));
  });

  it('builds complete partner group portfolios with properties, participating restaurants, experiences, and honesty disclaimer', () => {
    const portfolio = buildPartnerGroupPortfolio(
      'group-aurelia-heritage',
      LUXURY_HOTELS,
      DEMO_RESTAURANTS,
      HOSPITALITY_GROUPS
    );

    assert.equal(portfolio.group.id, 'group-aurelia-heritage');
    assert.ok(portfolio.properties.length >= 4);
    assert.ok(portfolio.participatingRestaurants.length >= 3);
    assert.ok(portfolio.availableExperiences.length >= 4);
    assert.ok(portfolio.disclaimer.toLowerCase().includes('demonstration'));
  });

  it('resolves property network context linking hospitality group, private spaces, and time zone', () => {
    const surya = LUXURY_HOTELS.find((h) => h.id === 'hotel-surya-grand-palace') ?? LUXURY_HOTELS[0];
    const ctx = getPropertyNetworkContext(surya, 'en-IN', new Date('2026-06-15T12:00:00Z'));

    assert.equal(ctx.group?.id, 'group-aurelia-heritage');
    assert.ok(ctx.linkedSpaces.some((s) => s.id === 'pdr-alabaster-udaipur'));
    assert.ok(ctx.formattedPhone.startsWith('+91'));
    assert.ok(ctx.localTimeLabel.includes('Asia/Kolkata'));
  });

  it('generates 7-day branch reservation trends and branch-scoped inventory alerts for multi-property owners', () => {
    const mockBranch: BranchRecord = {
      id: 'branch-goa-1',
      name: 'Vagator Palms Coastal Deck',
      city: 'Goa',
      managerName: 'Kabir Mehta',
      status: 'open',
      activeTables: 14,
      totalTables: 18,
      dailyRevenueInr: 185000,
      dailyCovers: 124,
      staffOnDuty: 16,
      avgRating: 4.9,
      openIncidents: 0,
    };

    const trends = buildBranchReservationTrends(mockBranch);
    assert.equal(trends.length, 7);
    assert.ok(trends[5].reservations > trends[0].reservations, 'Saturday should exceed Monday');

    const mockInventory: InventoryItem[] = [
      {
        id: 'inv-1',
        name: 'Kashmiri Saffron',
        category: 'Spices & Dry',
        quantity: 4,
        minimumStock: 8,
        unit: 'packs',
        status: 'low_stock',
        purchasePriceInr: 1200,
        supplier: 'Pampore Valley Traders',
        lastUpdated: '2026-12-10',
      },
      {
        id: 'inv-2',
        name: 'Basmati Reserve',
        category: 'Spices & Dry',
        quantity: 60,
        minimumStock: 20,
        unit: 'kg',
        status: 'in_stock',
        purchasePriceInr: 220,
        supplier: 'Dehradun Heritage Mills',
        lastUpdated: '2026-12-10',
      },
    ];

    const alerts = getBranchInventoryAlerts(mockBranch, mockInventory);
    assert.equal(alerts.length, 2);
    assert.equal(alerts[0].name, 'Kashmiri Saffron');
    assert.ok(alerts[0].severity === 'critical' || alerts[0].severity === 'low');
  });
});
