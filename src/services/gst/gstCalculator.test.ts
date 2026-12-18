import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import {
  amountInWordsINR,
  buildAdjustmentNoteDraft,
  calculateGstInvoiceTotals,
  computeGstinCheckDigit,
  getGstComplianceWarnings,
  inrToPaise,
  summarizeGstAndAccounts,
  validateGstin,
  type BusinessExpenseRecord,
  type GstInvoiceRecord,
} from './gstCalculator';
import {
  buildDefaultBusinessGstSettings,
  createInitialSampleGstState,
  SAMPLE_GST_MENU_ITEMS,
  SAMPLE_GST_TABLES,
} from './gstShowcaseData';
import { buildGstInvoicePdfBytes, buildGstInvoicePdfDoc } from './gstInvoicePdf';

describe('Indian GST Billing, Pricing & Accounting Engine', () => {
  it('validates Indian GSTIN format, state code, and mod-36 check digit accurately', () => {
    const first14 = '33ABCDE1234F1Z';
    const check = computeGstinCheckDigit(first14);
    const validSynthetic = `${first14}${check}`;

    const res = validateGstin(validSynthetic);
    assert.equal(res.valid, true);
    assert.equal(res.stateCode, '33');
    assert.equal(res.stateName, 'Tamil Nadu');
    assert.equal(res.pan, 'ABCDE1234F');
    assert.match(res.note, /government portal verification is separate/i);

    const badChecksum = validateGstin(`${first14}${check === '0' ? '1' : '0'}`);
    assert.equal(badChecksum.valid, false);
    assert.match(badChecksum.error || '', /mismatch/i);

    const badState = validateGstin(`99ABCDE1234F1Z5`);
    assert.equal(badState.valid, false);
  });

  it('computes intra-state CGST + SGST (5% food + 18% table fee) and whole-rupee round-off', () => {
    const settings = buildDefaultBusinessGstSettings('rest-1', {
      state: 'Tamil Nadu',
      state_code: '33',
      gst_registration_status: 'registered_regular',
    });

    const res = calculateGstInvoiceTotals({
      settings,
      placeOfSupplyStateCode: '33',
      lines: [
        {
          description: 'Masala Dosa',
          hsn_sac: '996331',
          quantity: 2,
          unit_rate_paise: inrToPaise(90),
          gst_rate: 5,
          supply_category: 'food',
        },
        {
          description: 'Premium Table T04',
          hsn_sac: '996332',
          quantity: 1,
          unit_rate_paise: inrToPaise(149),
          gst_rate: 18,
          discount_eligible: false,
          supply_category: 'table_reservation',
        },
      ],
    });

    assert.equal(res.invoiceType, 'tax_invoice');
    assert.equal(res.supplyType, 'intra_state');
    assert.equal(res.taxableValuePaise, 32900); // ₹180 + ₹149 = ₹329.00
    assert.equal(res.tableChargePaise, 14900);
    // 5% of 18000 = 900 paise (CGST 450, SGST 450)
    // 18% of 14900 = 2682 paise (CGST 1341, SGST 1341)
    assert.equal(res.cgstPaise, 1791);
    assert.equal(res.sgstPaise, 1791);
    assert.equal(res.igstPaise, 0);
    // Raw total = 32900 + 3582 = 36482 paise (₹364.82) -> rounded ₹365.00 (+18 paise)
    assert.equal(res.roundOffPaise, 18);
    assert.equal(res.grandTotalPaise, 36500);
    assert.equal(res.taxRateSummary.length, 2);
  });

  it('computes inter-state IGST when buyer Place of Supply differs from seller state', () => {
    const settings = buildDefaultBusinessGstSettings('rest-1', {
      state: 'Tamil Nadu',
      state_code: '33',
      gst_registration_status: 'registered_regular',
    });

    const res = calculateGstInvoiceTotals({
      settings,
      placeOfSupplyStateCode: '29', // Karnataka
      lines: [
        {
          description: 'Chicken Biryani',
          hsn_sac: '996331',
          quantity: 1,
          unit_rate_paise: inrToPaise(240),
          gst_rate: 5,
          supply_category: 'food',
        },
      ],
    });

    assert.equal(res.supplyType, 'inter_state');
    assert.equal(res.cgstPaise, 0);
    assert.equal(res.sgstPaise, 0);
    assert.equal(res.igstPaise, 1200); // ₹12.00
    assert.equal(res.grandTotalPaise, 25200);
  });

  it('extracts base taxable value accurately for tax-inclusive pricing', () => {
    const settings = buildDefaultBusinessGstSettings('rest-1', {
      state: 'Karnataka',
      state_code: '29',
      gst_registration_status: 'registered_regular',
    });

    const res = calculateGstInvoiceTotals({
      settings,
      placeOfSupplyStateCode: '29',
      applyRoundOff: false,
      lines: [
        {
          description: 'Filter Coffee (Tax Inclusive ₹105)',
          hsn_sac: '996331',
          quantity: 1,
          unit_rate_paise: 10500,
          gst_rate: 5,
          is_tax_inclusive: true,
          supply_category: 'beverage',
        },
      ],
    });

    assert.equal(res.taxableValuePaise, 10000); // ₹100.00
    assert.equal(res.cgstPaise, 250);
    assert.equal(res.sgstPaise, 250);
    assert.equal(res.grandTotalPaise, 10500);
  });

  it('applies discount before GST on eligible items while preserving non-discountable items', () => {
    const settings = buildDefaultBusinessGstSettings('rest-1', {
      state: 'Tamil Nadu',
      state_code: '33',
      gst_registration_status: 'registered_regular',
    });

    const res = calculateGstInvoiceTotals({
      settings,
      placeOfSupplyStateCode: '33',
      invoiceDiscountPaise: inrToPaise(20),
      applyRoundOff: false,
      lines: [
        {
          description: 'Paneer Butter Masala',
          hsn_sac: '996331',
          quantity: 1,
          unit_rate_paise: inrToPaise(210),
          gst_rate: 5,
          discount_eligible: true,
          supply_category: 'food',
        },
        {
          description: 'Gulab Jamun',
          hsn_sac: '996331',
          quantity: 1,
          unit_rate_paise: inrToPaise(70),
          gst_rate: 5,
          discount_eligible: false,
          supply_category: 'food',
        },
      ],
    });

    assert.equal(res.items[0].discount_paise, 2000);
    assert.equal(res.items[1].discount_paise, 0);
    assert.equal(res.taxableValuePaise, 26000); // ₹190 + ₹70 = ₹260
    assert.equal(res.cgstPaise + res.sgstPaise, 1300); // 5% of ₹260 = ₹13
  });

  it('issues Bill of Supply with 0% GST for unregistered or composition suppliers', () => {
    const unregistered = buildDefaultBusinessGstSettings('rest-unreg', {
      gst_registration_status: 'unregistered',
      gstin: null,
    });
    const res = calculateGstInvoiceTotals({
      settings: unregistered,
      lines: [
        {
          description: 'Idli (2 pieces)',
          hsn_sac: '996331',
          quantity: 2,
          unit_rate_paise: inrToPaise(40),
          gst_rate: 5,
          supply_category: 'food',
        },
      ],
    });
    assert.equal(res.invoiceType, 'bill_of_supply');
    assert.equal(res.cgstPaise + res.sgstPaise + res.igstPaise, 0);
    assert.equal(res.grandTotalPaise, 8000);
    assert.ok(getGstComplianceWarnings(unregistered).some((w) => /Bill of Supply/i.test(w)));
  });

  it('creates validated Credit and Debit Notes without allowing over-crediting', () => {
    const sampleState = createInitialSampleGstState();
    const issuedInv = sampleState.invoices.find((i) => i.invoice_status === 'issued') as GstInvoiceRecord;
    issuedInv.seller_gst_status = 'registered_regular';

    const overCredit = buildAdjustmentNoteDraft(
      issuedInv,
      'credit_note',
      issuedInv.grand_total_paise + 50000,
      5,
      'Testing ceiling',
      'CN/2026-27/001'
    );
    assert.equal(overCredit.ok, false);

    const validCredit = buildAdjustmentNoteDraft(
      issuedInv,
      'credit_note',
      inrToPaise(100),
      5,
      'Short-served dish refund',
      'CN/2026-27/001'
    );
    assert.equal(validCredit.ok, true);
    if (validCredit.ok) {
      assert.equal(validCredit.draft.invoice_type, 'credit_note');
      assert.equal(validCredit.draft.grand_total_paise, 10500);
    }
  });

  it('converts paise cleanly into Indian legal Rupees/Lakhs/Crores wording', () => {
    assert.equal(amountInWordsINR(124500), 'Rupees One Thousand Two Hundred Forty Five Only');
    assert.equal(amountInWordsINR(105050), 'Rupees One Thousand Fifty and Fifty Paise Only');
    assert.equal(amountInWordsINR(12345600), 'Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six Only');
  });

  it('ships exact 12 SAMPLE menu items, 8 SAMPLE tables, and computes GSTR & ITC summaries', () => {
    assert.equal(SAMPLE_GST_MENU_ITEMS.length, 12);
    assert.equal(SAMPLE_GST_TABLES.length, 8);
    assert.equal(SAMPLE_GST_MENU_ITEMS.find((m) => m.name === 'Chicken Biryani')?.priceInr, 240);
    assert.equal(SAMPLE_GST_TABLES.find((t) => t.table_number === 'T08')?.reservation_charge_cents, 39900);

    const { invoices, expenses } = createInitialSampleGstState();
    const summary = summarizeGstAndAccounts(invoices, expenses as BusinessExpenseRecord[]);
    assert.equal(summary.issuedCount, 2);
    assert.ok(summary.totalOutputGstPaise > 0);
    assert.equal(summary.eligibleInputGstPaise, inrToPaise(3240));
    assert.equal(summary.ineligibleInputGstPaise, inrToPaise(725));
  });

  it('generates genuine multi-page selectable-text A4 PDF bytes using jsPDF (no raster screenshots)', async () => {
    const { invoices } = createInitialSampleGstState();
    const baseInv = invoices.find((i) => i.id === 'sample-inv-001') as GstInvoiceRecord;
    const settings = buildDefaultBusinessGstSettings(baseInv.restaurant_id);

    // 1. Standard invoice PDF check
    const singleBytes = await buildGstInvoicePdfBytes(baseInv, settings);
    const headerSig = Buffer.from(singleBytes.slice(0, 8)).toString('ascii');
    assert.match(headerSig, /^%PDF-1\./);

    // 2. Long 36-line dining invoice forcing true multi-page A4 output with continuation headers
    const longItems = Array.from({ length: 36 }, (_, idx) => ({
      ...baseInv.items[idx % baseInv.items.length],
      id: `multi-${idx}`,
      description: `Course ${idx + 1}: ${baseInv.items[idx % baseInv.items.length].description}`,
    }));
    const multiDoc = await buildGstInvoicePdfDoc({ ...baseInv, items: longItems }, settings);
    assert.ok(multiDoc.getNumberOfPages() >= 2, 'Expected multi-page A4 output for 36 line items');

    const multiRaw = Buffer.from(multiDoc.output('arraybuffer'));
    // Inflate compressed PDF content streams and verify selectable ASCII text is actually embedded
    let extractedPdfText = multiRaw.toString('latin1');
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
    let match: RegExpExecArray | null;
    while ((match = streamRegex.exec(extractedPdfText)) !== null) {
      const startOffset = match.index + match[0].indexOf(match[1]);
      const slice = multiRaw.subarray(startOffset, startOffset + match[1].length);
      try {
        extractedPdfText += `\n${inflateSync(slice).toString('latin1')}`;
      } catch {
        // Non-deflated streams are already plaintext
      }
    }

    assert.match(extractedPdfText, /TAX INVOICE/);
    assert.match(extractedPdfText, /996331/);
    assert.match(extractedPdfText, /996332/);
    assert.match(extractedPdfText, /GRAND TOTAL/);
    assert.match(extractedPdfText, /Page 1 of 2|Page 1 of 3/);
    assert.match(extractedPdfText, /Page 2 of 2|Page 2 of 3/);
  });
});
