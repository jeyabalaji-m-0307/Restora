import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  ALL_REQUIRED_VISUAL_CATEGORIES,
  VISUAL_ASSET_CATALOGUE,
  VISUAL_CATEGORY_METADATA,
  auditUniquenessAcrossSlots,
  getPrimaryAssetForCategory,
  getUniqueEditorialCollection,
  getVisualAssetsByCategory,
  validateVisualCatalogueIntegrity,
} from './visualCatalogueRules';

describe('RESTORA 5.0 — 14-Category Luxury Visual Asset Catalogue', () => {
  it('covers all 14 required hospitality visual categories with zero external URLs or false 4K/8K claims', () => {
    assert.equal(ALL_REQUIRED_VISUAL_CATEGORIES.length, 14);
    const report = validateVisualCatalogueIntegrity(VISUAL_ASSET_CATALOGUE);
    assert.equal(report.missingCategories.length, 0, `Missing categories: ${report.missingCategories.join(', ')}`);
    assert.equal(report.externalUrls.length, 0, `External URLs found: ${report.externalUrls.join(', ')}`);
    assert.equal(report.falseResolutionClaims.length, 0, `False 4K/8K claims: ${report.falseResolutionClaims.join(', ')}`);
    assert.equal(report.weakAltIds.length, 0, `Weak alt text: ${report.weakAltIds.join(', ')}`);
    assert.equal(report.valid, true);
    assert.ok(report.uniqueLocalAssets >= 25, `Expected at least 25 unique local assets, got ${report.uniqueLocalAssets}`);
  });

  it('verifies every local image file referenced in the catalogue physically exists on disk', () => {
    const missingFiles: string[] = [];
    for (const entry of VISUAL_ASSET_CATALOGUE) {
      const relativePath = entry.src.replace(/^\//, '');
      const fullPath = resolve(process.cwd(), relativePath);
      if (!existsSync(fullPath)) {
        missingFiles.push(entry.src);
      }
    }
    assert.deepEqual(missingFiles, [], `Missing local asset files: ${missingFiles.join(', ')}`);
  });

  it('provides metadata and a primary asset for every required category', () => {
    for (const category of ALL_REQUIRED_VISUAL_CATEGORIES) {
      const meta = VISUAL_CATEGORY_METADATA[category];
      assert.ok(meta, `Missing metadata for ${category}`);
      assert.ok(meta.label.length >= 6);

      const primary = getPrimaryAssetForCategory(category);
      assert.ok(primary.src.startsWith('/src/assets/images/'));
      assert.ok(getVisualAssetsByCategory(category).length >= 1);
    }
  });

  it('assembles a deduplicated multi-category editorial showcase with zero repeated images', () => {
    const editorialSet = getUniqueEditorialCollection([
      'luxury_suites',
      'swimming_pools',
      'garden_restaurants',
      'dining_chairs_and_booths',
      'gourmet_food',
      'desserts_and_beverages',
    ]);
    assert.equal(editorialSet.length, 6);
    const uniqueness = auditUniquenessAcrossSlots(
      editorialSet.map((item) => ({ label: item.title, src: item.src }))
    );
    assert.equal(uniqueness.unique, true);
    assert.deepEqual(uniqueness.duplicateSrcs, []);
  });

  it('flags external URLs and false native 4K/8K claims in integrity validation', () => {
    const invalidSample = [
      {
        ...VISUAL_ASSET_CATALOGUE[0],
        id: 'bad-entry',
        src: 'https://images.unsplash.com/photo-fake',
        deliveryNote: 'Native 8K photography',
        alt: 'Short',
      },
    ];
    const report = validateVisualCatalogueIntegrity(invalidSample);
    assert.equal(report.valid, false);
    assert.equal(report.externalUrls.length, 1);
    assert.equal(report.falseResolutionClaims.length, 1);
    assert.equal(report.weakAltIds.length, 1);
  });
});
