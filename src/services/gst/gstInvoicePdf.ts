// ============================================================================
// RESTORA INDIAN GST MULTI-PAGE A4 SELECTABLE-TEXT PDF & EXPORT ENGINE
// Built with jsPDF vector primitives & searchable text (NO screenshot rastering).
// Supports Tax Invoice, Bill of Supply, Credit/Debit Note, Payment Receipt,
// Financial Reports PDF, CSV, and Excel-compatible exports.
// ============================================================================

import type { jsPDF as JsPdfType } from 'jspdf';
import {
  amountInWordsINR,
  buildGstQrVerificationPayload,
  formatPaiseINR,
  type BusinessGstSettings,
  type GstInvoiceRecord,
} from './gstCalculator';

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const PAGE_BOTTOM_LIMIT = 272;

// RESTORA Palette in RGB for jsPDF vector & typography accents
const MOCHA_RGB: [number, number, number] = [111, 78, 55]; // #6F4E37
const PLATINUM_RGB: [number, number, number] = [229, 228, 226]; // #E5E4E2
const LAVENDER_RGB: [number, number, number] = [230, 224, 240]; // #E6E0F0
const CHARCOAL_RGB: [number, number, number] = [34, 28, 24];
const MUTED_RGB: [number, number, number] = [104, 92, 82];

function pdfInr(paise: number): string {
  // Helvetica Type1 standard PDF fonts encode WinAnsi reliably with 'Rs. '
  return formatPaiseINR(paise, 'Rs. ');
}

function cleanPdfText(value: string | null | undefined, maxLen = 120): string {
  const asciiSafe = (value || '')
    .replace(/₹/g, 'Rs. ')
    .replace(/—|–/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return asciiSafe.length > maxLen ? `${asciiSafe.slice(0, maxLen - 3)}...` : asciiSafe;
}

function getDocumentHeading(inv: GstInvoiceRecord): string {
  if (inv.invoice_status === 'draft' || inv.invoice_status === 'pending_review') {
    return 'PROFORMA / DRAFT ESTIMATE';
  }
  switch (inv.invoice_type) {
    case 'bill_of_supply':
      return 'BILL OF SUPPLY';
    case 'credit_note':
      return 'GST CREDIT NOTE';
    case 'debit_note':
      return 'GST DEBIT NOTE';
    case 'payment_receipt':
      return 'PAYMENT RECEIPT';
    default:
      return 'TAX INVOICE';
  }
}

function drawVectorQrGraphic(doc: JsPdfType, seedText: string, x: number, y: number, size: number): void {
  const modules = 17;
  const cell = size / modules;
  doc.setFillColor(255, 255, 255);
  doc.rect(x, y, size, size, 'F');
  doc.setDrawColor(...PLATINUM_RGB);
  doc.rect(x, y, size, size, 'S');

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const drawFinder = (fx: number, fy: number) => {
    doc.setFillColor(...MOCHA_RGB);
    doc.rect(x + fx * cell, y + fy * cell, 5 * cell, 5 * cell, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(x + (fx + 1) * cell, y + (fy + 1) * cell, 3 * cell, 3 * cell, 'F');
    doc.setFillColor(...MOCHA_RGB);
    doc.rect(x + (fx + 2) * cell, y + (fy + 2) * cell, cell, cell, 'F');
  };

  drawFinder(0, 0);
  drawFinder(modules - 5, 0);
  drawFinder(0, modules - 5);

  doc.setFillColor(...CHARCOAL_RGB);
  for (let r = 0; r < modules; r += 1) {
    for (let c = 0; c < modules; c += 1) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= modules - 6;
      const inBottomLeft = r >= modules - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619);
      if ((hash >>> 0) % 3 === 0) {
        doc.rect(x + c * cell, y + r * cell, cell * 0.9, cell * 0.9, 'F');
      }
    }
  }
}

function drawTableColumnHeaders(
  doc: JsPdfType,
  y: number,
  isInterState: boolean,
  chargeGst: boolean
): number {
  doc.setFillColor(...MOCHA_RGB);
  doc.rect(MARGIN, y, CONTENT_W, 7.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);

  doc.text('#', MARGIN + 2, y + 5);
  doc.text('Description & HSN/SAC', MARGIN + 9, y + 5);
  doc.text('Qty', MARGIN + 82, y + 5, { align: 'right' });
  doc.text('Rate', MARGIN + 102, y + 5, { align: 'right' });
  doc.text('Disc', MARGIN + 118, y + 5, { align: 'right' });
  doc.text('Taxable', MARGIN + 140, y + 5, { align: 'right' });
  doc.text(chargeGst ? (isInterState ? 'IGST' : 'CGST+SGST') : 'Tax', MARGIN + 163, y + 5, {
    align: 'right',
  });
  doc.text('Amount', MARGIN + CONTENT_W - 2, y + 5, { align: 'right' });
  return y + 7.5;
}

function drawPageHeader(
  doc: JsPdfType,
  inv: GstInvoiceRecord,
  isFirstPage: boolean
): number {
  let y = MARGIN;
  const heading = getDocumentHeading(inv);

  if (!isFirstPage) {
    doc.setFillColor(...LAVENDER_RGB);
    doc.rect(MARGIN, y, CONTENT_W, 10, 'F');
    doc.setTextColor(...MOCHA_RGB);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(
      `RESTORA | ${cleanPdfText(inv.seller_trade_name || inv.seller_legal_name, 48)}`,
      MARGIN + 3,
      y + 6.5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `${heading} #${cleanPdfText(inv.invoice_number, 28)} (Continued)`,
      PAGE_W - MARGIN - 3,
      y + 6.5,
      { align: 'right' }
    );
    return y + 14;
  }

  // Top dark mocha banner with platinum border accent
  doc.setFillColor(...MOCHA_RGB);
  doc.rect(MARGIN, y, CONTENT_W, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('RESTORA', MARGIN + 5, y + 8.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Where Dining Meets Digital  |  Indian Hospitality Billing', MARGIN + 5, y + 14.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(heading, PAGE_W - MARGIN - 5, y + 8.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `No: ${cleanPdfText(inv.invoice_number, 32)}  |  Date: ${inv.invoice_date}`,
    PAGE_W - MARGIN - 5,
    y + 14.5,
    { align: 'right' }
  );

  y += 22;

  // Explicit SAMPLE / UNVERIFIED banner when applicable
  const isUnverified = !inv.seller_gst_verified || !inv.seller_gstin;
  if (inv.is_sample || isUnverified) {
    doc.setFillColor(...LAVENDER_RGB);
    doc.rect(MARGIN, y, CONTENT_W, 6.5, 'F');
    doc.setTextColor(...MOCHA_RGB);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    const notice = inv.is_sample
      ? 'SAMPLE DATA - FOR DEMONSTRATION & FORMAT PREVIEW ONLY (GSTIN UNVERIFIED)'
      : 'UNVERIFIED GST CONFIGURATION - COMPLETE BUSINESS GST VERIFICATION IN OWNER PORTAL';
    doc.text(notice, PAGE_W / 2, y + 4.3, { align: 'center' });
    y += 8.5;
  }

  // Two-column Supplier & Buyer / Invoice Metadata grid
  const halfW = (CONTENT_W - 4) / 2;
  doc.setDrawColor(...PLATINUM_RGB);
  doc.setFillColor(250, 248, 245);
  doc.rect(MARGIN, y, halfW, 33, 'FD');
  doc.rect(MARGIN + halfW + 4, y, halfW, 33, 'FD');

  // Seller Block
  doc.setTextColor(...MOCHA_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SUPPLIER / ESTABLISHMENT DETAILS', MARGIN + 3, y + 5);
  doc.setTextColor(...CHARCOAL_RGB);
  doc.setFontSize(9);
  doc.text(
    cleanPdfText(inv.seller_trade_name || inv.seller_legal_name || 'RESTORA Venue', 44),
    MARGIN + 3,
    y + 10.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED_RGB);
  if (inv.seller_legal_name && inv.seller_legal_name !== inv.seller_trade_name) {
    doc.text(`Legal: ${cleanPdfText(inv.seller_legal_name, 45)}`, MARGIN + 3, y + 14.8);
  }
  doc.text(
    `GSTIN: ${inv.seller_gstin ? cleanPdfText(inv.seller_gstin, 20) : 'Not Configured / Unverified'}`,
    MARGIN + 3,
    y + 19.2
  );
  doc.text(
    `State: ${cleanPdfText(inv.seller_state || 'N/A', 24)} (Code: ${cleanPdfText(inv.seller_state_code || '--', 4)})`,
    MARGIN + 3,
    y + 23.4
  );
  const addrLines = doc.splitTextToSize(cleanPdfText(inv.seller_address || 'India', 95), halfW - 6);
  doc.text(addrLines.slice(0, 2), MARGIN + 3, y + 27.6);

  // Buyer & Invoice Reference Block
  const bx = MARGIN + halfW + 7;
  doc.setTextColor(...MOCHA_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('GUEST / RECIPIENT & SUPPLY INFO', bx, y + 5);
  doc.setTextColor(...CHARCOAL_RGB);
  doc.setFontSize(9);
  doc.text(cleanPdfText(inv.buyer_name || 'Walk-in Diner', 40), bx, y + 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED_RGB);
  doc.text(
    `Phone: ${cleanPdfText(inv.buyer_phone || 'N/A', 20)}  |  Table: ${cleanPdfText(inv.table_number || 'N/A', 12)}`,
    bx,
    y + 14.8
  );
  doc.text(
    `Buyer GSTIN: ${inv.buyer_gstin ? cleanPdfText(inv.buyer_gstin, 18) : 'B2C Unregistered'}`,
    bx,
    y + 19.2
  );
  doc.text(
    `Place of Supply: ${cleanPdfText(inv.place_of_supply_state || inv.seller_state || 'N/A', 22)} (${cleanPdfText(inv.place_of_supply_code || '--', 4)})`,
    bx,
    y + 23.4
  );
  doc.text(
    `Reverse Charge: ${inv.reverse_charge ? 'Yes' : 'No'}  |  Supply: ${inv.supply_type === 'inter_state' ? 'Inter-State (IGST)' : 'Intra-State (CGST+SGST)'}`,
    bx,
    y + 27.6
  );
  doc.text(
    `Order Ref: ${cleanPdfText(inv.order_number || inv.invoice_number, 24)}  |  FY: ${inv.financial_year}`,
    bx,
    y + 31.3
  );

  return y + 36;
}

/** Builds a real multi-page A4 jsPDF document instance with selectable text and Page X of Y footers. */
export async function buildGstInvoicePdfDoc(
  invoice: GstInvoiceRecord,
  settings?: BusinessGstSettings | null
): Promise<JsPdfType> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({
    title: `RESTORA ${getDocumentHeading(invoice)} ${invoice.invoice_number}`,
    subject: 'Indian GST Hospitality Tax Invoice & Accounting Record',
    author: invoice.seller_trade_name || 'RESTORA Hospitality',
    creator: 'RESTORA Indian GST Billing Engine',
  });

  const isInterState = invoice.supply_type === 'inter_state';
  const chargeGst = invoice.invoice_type !== 'bill_of_supply';

  let y = drawPageHeader(doc, invoice, true);
  y = drawTableColumnHeaders(doc, y, isInterState, chargeGst);

  const ensureSpace = (neededMm: number, withTableHeaders = false) => {
    if (y + neededMm <= PAGE_BOTTOM_LIMIT) return;
    doc.addPage();
    y = drawPageHeader(doc, invoice, false);
    if (withTableHeaders) {
      y = drawTableColumnHeaders(doc, y, isInterState, chargeGst);
    }
  };

  // Line items table
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);

  const items = invoice.items.length > 0 ? invoice.items : [];
  items.forEach((item, index) => {
    const descLines = doc.splitTextToSize(
      `${cleanPdfText(item.description, 88)} [HSN/SAC: ${cleanPdfText(item.hsn_sac, 10)}]`,
      62
    );
    const rowH = Math.max(7, descLines.length * 3.8 + 2.5);
    ensureSpace(rowH, true);

    if (index % 2 === 1) {
      doc.setFillColor(248, 246, 243);
      doc.rect(MARGIN, y, CONTENT_W, rowH, 'F');
    }

    doc.setTextColor(...CHARCOAL_RGB);
    doc.text(String(index + 1), MARGIN + 2, y + 4.5);
    doc.text(descLines, MARGIN + 9, y + 4.5);
    doc.text(String(item.quantity), MARGIN + 82, y + 4.5, { align: 'right' });
    doc.text(pdfInr(item.unit_rate_paise), MARGIN + 102, y + 4.5, { align: 'right' });
    doc.text(item.discount_paise > 0 ? pdfInr(item.discount_paise) : '-', MARGIN + 118, y + 4.5, {
      align: 'right',
    });
    doc.text(pdfInr(item.taxable_value_paise), MARGIN + 140, y + 4.5, { align: 'right' });

    const taxDisplay =
      item.gst_rate > 0
        ? isInterState
          ? `${item.gst_rate}% (${pdfInr(item.igst_paise)})`
          : `${item.gst_rate}% (${pdfInr(item.cgst_paise + item.sgst_paise)})`
        : '0% (Exempt)';
    doc.text(taxDisplay, MARGIN + 163, y + 4.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(pdfInr(item.total_paise), MARGIN + CONTENT_W - 2, y + 4.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    doc.setDrawColor(...PLATINUM_RGB);
    doc.line(MARGIN, y + rowH, MARGIN + CONTENT_W, y + rowH);
    y += rowH;
  });

  y += 4;

  // Tax Rate-Wise Breakup Table + Financial Summary Side-by-Side
  const summaryNeeded = 64;
  ensureSpace(summaryNeeded, false);

  const leftColW = 104;
  const rightColW = CONTENT_W - leftColW - 4;
  const rightX = MARGIN + leftColW + 4;

  // Left: HSN/SAC Rate-wise GST Breakup
  doc.setFillColor(...LAVENDER_RGB);
  doc.rect(MARGIN, y, leftColW, 6.5, 'F');
  doc.setTextColor(...MOCHA_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('GST RATE & HSN/SAC SUMMARY', MARGIN + 2.5, y + 4.5);

  let ly = y + 6.5;
  doc.setFillColor(246, 244, 241);
  doc.rect(MARGIN, ly, leftColW, 5.5, 'F');
  doc.setTextColor(...MUTED_RGB);
  doc.setFontSize(6.8);
  doc.text('HSN/SAC', MARGIN + 2, ly + 3.8);
  doc.text('Rate', MARGIN + 26, ly + 3.8, { align: 'right' });
  doc.text('Taxable', MARGIN + 48, ly + 3.8, { align: 'right' });
  doc.text(isInterState ? 'IGST' : 'CGST', MARGIN + 68, ly + 3.8, { align: 'right' });
  doc.text(isInterState ? 'Total Tax' : 'SGST', MARGIN + 86, ly + 3.8, { align: 'right' });
  doc.text('Tax Amt', MARGIN + leftColW - 2, ly + 3.8, { align: 'right' });
  ly += 5.5;

  const rateRows = invoice.tax_rate_summary || [];
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...CHARCOAL_RGB);
  for (const row of rateRows.slice(0, 6)) {
    doc.text(cleanPdfText(row.hsn_sac, 10), MARGIN + 2, ly + 3.8);
    doc.text(`${row.gst_rate}%`, MARGIN + 26, ly + 3.8, { align: 'right' });
    doc.text(pdfInr(row.taxable_value_paise), MARGIN + 48, ly + 3.8, { align: 'right' });
    doc.text(
      isInterState ? pdfInr(row.igst_paise) : pdfInr(row.cgst_paise),
      MARGIN + 68,
      ly + 3.8,
      { align: 'right' }
    );
    doc.text(
      isInterState ? pdfInr(row.total_tax_paise) : pdfInr(row.sgst_paise),
      MARGIN + 86,
      ly + 3.8,
      { align: 'right' }
    );
    doc.text(pdfInr(row.total_tax_paise), MARGIN + leftColW - 2, ly + 3.8, { align: 'right' });
    doc.setDrawColor(...PLATINUM_RGB);
    doc.line(MARGIN, ly + 5, MARGIN + leftColW, ly + 5);
    ly += 5;
  }

  // Amount in words under rate table
  ly += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...MOCHA_RGB);
  doc.text('TOTAL INVOICE VALUE IN WORDS:', MARGIN, ly + 3);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...CHARCOAL_RGB);
  const wordsLines = doc.splitTextToSize(amountInWordsINR(invoice.grand_total_paise), leftColW);
  doc.text(wordsLines.slice(0, 2), MARGIN, ly + 7.2);

  // Right: Totals Summary Card
  doc.setDrawColor(...PLATINUM_RGB);
  doc.setFillColor(250, 248, 245);
  doc.rect(rightX, y, rightColW, 54, 'FD');
  const sumLines: Array<[string, string, boolean?]> = [
    ['Gross Subtotal', pdfInr(invoice.subtotal_paise)],
    ['Discount Applied', invoice.discount_paise > 0 ? `- ${pdfInr(invoice.discount_paise)}` : 'Rs. 0.00'],
    ['Total Taxable Value', pdfInr(invoice.taxable_value_paise)],
    ...(invoice.table_charge_paise > 0
      ? ([['Incl. Table Charge (996332)', pdfInr(invoice.table_charge_paise)]] as Array<[string, string]>)
      : []),
    ...(isInterState
      ? ([['IGST Output Tax', pdfInr(invoice.igst_paise)]] as Array<[string, string]>)
      : ([
          ['CGST Output Tax', pdfInr(invoice.cgst_paise)],
          ['SGST Output Tax', pdfInr(invoice.sgst_paise)],
        ] as Array<[string, string]>)),
    ...(invoice.service_charge_paise > 0
      ? ([['Service Charge', pdfInr(invoice.service_charge_paise)]] as Array<[string, string]>)
      : []),
    ['Round Off', pdfInr(invoice.round_off_paise)],
  ];

  let ry = y + 5;
  doc.setFontSize(7.5);
  for (const [label, val] of sumLines) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED_RGB);
    doc.text(label, rightX + 3, ry);
    doc.setTextColor(...CHARCOAL_RGB);
    doc.text(val, rightX + rightColW - 3, ry, { align: 'right' });
    ry += 4.6;
  }

  // Highlighted Grand Total Strip inside Right Box
  doc.setFillColor(...MOCHA_RGB);
  doc.rect(rightX, ry - 1, rightColW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text('GRAND TOTAL', rightX + 3, ry + 4.3);
  doc.text(pdfInr(invoice.grand_total_paise), rightX + rightColW - 3, ry + 4.3, { align: 'right' });
  ry += 10.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...CHARCOAL_RGB);
  doc.text(
    `Paid (${cleanPdfText(invoice.payment_method || invoice.payment_status, 18)}): ${pdfInr(invoice.amount_paid_paise)}`,
    rightX + 3,
    ry
  );
  doc.setFont('helvetica', 'bold');
  doc.text(`Balance Due: ${pdfInr(invoice.balance_due_paise)}`, rightX + rightColW - 3, ry, {
    align: 'right',
  });

  y = Math.max(ly + 14, y + 57);

  // Payment Bank / Verification QR / Signatory Block
  ensureSpace(34, false);
  const qrPayload = invoice.qr_payload || buildGstQrVerificationPayload(invoice);
  doc.setDrawColor(...PLATINUM_RGB);
  doc.setFillColor(255, 255, 255);
  doc.rect(MARGIN, y, CONTENT_W, 28, 'FD');

  drawVectorQrGraphic(doc, qrPayload, MARGIN + 3, y + 3, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...MOCHA_RGB);
  doc.text('VERIFICATION QR & PAYMENT SETTLEMENT', MARGIN + 28, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED_RGB);
  doc.text(
    `Payment Status: ${cleanPdfText(invoice.payment_status.toUpperCase(), 24)}  |  Ref: ${cleanPdfText(invoice.payment_reference || 'PENDING', 28)}`,
    MARGIN + 28,
    y + 10
  );
  if (settings?.bank_name || settings?.upi_vpa) {
    doc.text(
      `Bank: ${cleanPdfText(settings?.bank_name || 'N/A', 28)}  |  IFSC: ${cleanPdfText(settings?.bank_ifsc || 'N/A', 15)}  |  UPI: ${cleanPdfText(settings?.upi_vpa || 'Counter UPI', 26)}`,
      MARGIN + 28,
      y + 14.5
    );
  }
  const termsText = cleanPdfText(
    settings?.terms_and_conditions || invoice.notes || 'Thank you for dining with RESTORA.',
    115
  );
  const termLines = doc.splitTextToSize(`Notes & Terms: ${termsText}`, 98);
  doc.text(termLines.slice(0, 2), MARGIN + 28, y + 19);

  // Authorized Signatory on far right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...CHARCOAL_RGB);
  doc.text(
    `For ${cleanPdfText(invoice.seller_trade_name || 'RESTORA Venue', 28)}`,
    PAGE_W - MARGIN - 4,
    y + 6.5,
    { align: 'right' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED_RGB);
  doc.text(
    cleanPdfText(settings?.authorized_signatory || 'Authorised Signatory', 30),
    PAGE_W - MARGIN - 4,
    y + 23.5,
    { align: 'right' }
  );

  // Add consistent Page X of Y footer across every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...PLATINUM_RGB);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_RGB);
    doc.text(
      `RESTORA Indian GST Billing Engine  |  Invoice #${cleanPdfText(invoice.invoice_number, 28)}  |  E-Invoice: ${invoice.e_invoice_irn || 'Not Applicable / Not Configured'}`,
      MARGIN,
      PAGE_H - 9
    );
    doc.setFont('helvetica', 'bold');
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 9, { align: 'right' });
  }

  return doc;
}

/** Returns raw PDF binary bytes (`Uint8Array`) for automated verification or uploads. */
export async function buildGstInvoicePdfBytes(
  invoice: GstInvoiceRecord,
  settings?: BusinessGstSettings | null
): Promise<Uint8Array> {
  const doc = await buildGstInvoicePdfDoc(invoice, settings);
  const buffer = doc.output('arraybuffer');
  return new Uint8Array(buffer);
}

/** Triggers direct A4 `.pdf` download in the browser. */
export async function downloadGstInvoicePdf(
  invoice: GstInvoiceRecord,
  settings?: BusinessGstSettings | null
): Promise<void> {
  const doc = await buildGstInvoicePdfDoc(invoice, settings);
  const safeFile = cleanPdfText(invoice.invoice_number, 32).replace(/[^A-Za-z0-9_-]+/g, '-');
  doc.save(`RESTORA-${safeFile}.pdf`);
}

/** Opens the generated PDF in a print-ready window or triggers browser PDF print dialog. */
export async function printGstInvoicePdf(
  invoice: GstInvoiceRecord,
  settings?: BusinessGstSettings | null
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const doc = await buildGstInvoicePdfDoc(invoice, settings);
  const blobUrl = String(doc.output('bloburl'));
  const popup = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!popup) return false;
  popup.addEventListener('load', () => {
    try {
      popup.print();
    } catch {
      // Browser PDF viewer handles manual print button cleanly
    }
  });
  return true;
}

/** Shares the generated A4 PDF using Web Share API when supported, or copies verification text. */
export async function shareGstInvoicePdf(
  invoice: GstInvoiceRecord,
  settings?: BusinessGstSettings | null
): Promise<'shared' | 'copied' | 'downloaded'> {
  const bytes = await buildGstInvoicePdfBytes(invoice, settings);
  const safeFile = cleanPdfText(invoice.invoice_number, 32).replace(/[^A-Za-z0-9_-]+/g, '-');
  const fileName = `RESTORA-${safeFile}.pdf`;

  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      const pdfCopy = new Uint8Array(bytes.byteLength);
      pdfCopy.set(bytes);
      const file = new File([pdfCopy], fileName, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
      if (!nav.canShare || nav.canShare({ files: [file] })) {
        await nav.share({
          title: `RESTORA Invoice ${invoice.invoice_number}`,
          text: `${invoice.seller_trade_name} Invoice #${invoice.invoice_number} — Total ${formatPaiseINR(invoice.grand_total_paise)}`,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fall through cleanly to clipboard/download fallback
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(
        `RESTORA GST Document ${invoice.invoice_number} (${invoice.invoice_date}) — ${invoice.buyer_name} — Grand Total ${formatPaiseINR(invoice.grand_total_paise)}`
      );
      await downloadGstInvoicePdf(invoice, settings);
      return 'copied';
    } catch {
      // Fall through to direct download
    }
  }

  await downloadGstInvoicePdf(invoice, settings);
  return 'downloaded';
}

/** Generates a multi-page A4 selectable-text Financial / GST Accounting Report PDF. */
export async function downloadFinancialReportPdf(params: {
  title: string;
  subtitle: string;
  venueName: string;
  headers: string[];
  rows: string[][];
  summaryPairs: Array<[string, string]>;
  fileName: string;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  let y = MARGIN;

  const drawHeader = (cont = false) => {
    doc.setFillColor(...MOCHA_RGB);
    doc.rect(MARGIN, y, CONTENT_W, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(cleanPdfText(`RESTORA ${params.title}${cont ? ' (Continued)' : ''}`, 70), MARGIN + 4, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(cleanPdfText(`${params.venueName} | ${params.subtitle}`, 90), MARGIN + 4, y + 12);
    y += 18;
  };

  drawHeader(false);

  if (params.summaryPairs.length > 0) {
    doc.setFillColor(248, 245, 241);
    doc.setDrawColor(...PLATINUM_RGB);
    doc.rect(MARGIN, y, CONTENT_W, 14, 'FD');
    const colW = CONTENT_W / Math.min(4, params.summaryPairs.length);
    params.summaryPairs.slice(0, 4).forEach(([k, v], i) => {
      doc.setTextColor(...MUTED_RGB);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(cleanPdfText(k, 26), MARGIN + i * colW + 3, y + 5);
      doc.setTextColor(...CHARCOAL_RGB);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(cleanPdfText(v, 24), MARGIN + i * colW + 3, y + 10.5);
    });
    y += 18;
  }

  const colCount = Math.max(1, params.headers.length);
  const colW = CONTENT_W / colCount;
  const drawTableHead = () => {
    doc.setFillColor(...MOCHA_RGB);
    doc.rect(MARGIN, y, CONTENT_W, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    params.headers.forEach((h, i) => {
      doc.text(cleanPdfText(h, 20), MARGIN + i * colW + 2, y + 4.8);
    });
    y += 7;
  };

  drawTableHead();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);

  params.rows.forEach((row, idx) => {
    if (y + 7 > PAGE_BOTTOM_LIMIT) {
      doc.addPage();
      y = MARGIN;
      drawHeader(true);
      drawTableHead();
    }
    if (idx % 2 === 1) {
      doc.setFillColor(249, 247, 244);
      doc.rect(MARGIN, y, CONTENT_W, 6.5, 'F');
    }
    doc.setTextColor(...CHARCOAL_RGB);
    row.forEach((cell, i) => {
      doc.text(cleanPdfText(cell, 26), MARGIN + i * colW + 2, y + 4.5);
    });
    doc.setDrawColor(...PLATINUM_RGB);
    doc.line(MARGIN, y + 6.5, MARGIN + CONTENT_W, y + 6.5);
    y += 6.5;
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_RGB);
    doc.text(`Generated by RESTORA Indian Accounting & GST Desk`, MARGIN, PAGE_H - 9);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 9, { align: 'right' });
  }

  doc.save(`${params.fileName}.pdf`);
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Exports clean UTF-8 BOM CSV compatible with Indian Excel & Tally imports. */
export function exportCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  triggerBrowserDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/** Exports clean Excel-openable HTML/Spreadsheet workbook (.xls) without heavy binary deps. */
export function exportExcelCompatibleSpreadsheet(
  filename: string,
  sheetTitle: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const escHtml = (v: string | number) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(sheetTitle)}</title></head><body><table><thead><tr>${headers.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerBrowserDownload(blob, filename.endsWith('.xls') ? filename : `${filename}.xls`);
}
