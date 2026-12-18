import React, { useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Button, Badge, Modal, useToast } from '../ui';
import {
  amountInWordsINR,
  buildGstQrVerificationPayload,
  formatPaiseINR,
  type BusinessGstSettings,
  type GstInvoiceRecord,
} from '../../services/gst/gstCalculator';
import {
  downloadGstInvoicePdf,
  printGstInvoicePdf,
  shareGstInvoicePdf,
} from '../../services/gst/gstInvoicePdf';

export interface GstInvoiceModalProps {
  invoice: GstInvoiceRecord | null;
  settings?: BusinessGstSettings | null;
  isOpen: boolean;
  onClose: () => void;
}

export const GstInvoiceModal: React.FC<GstInvoiceModalProps> = ({
  invoice,
  settings,
  isOpen,
  onClose,
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });

  const qrPayload = useMemo(() => {
    if (!invoice) return '';
    return invoice.qr_payload || buildGstQrVerificationPayload(invoice);
  }, [invoice]);

  if (!invoice) return null;

  const isInterState = invoice.supply_type === 'inter_state';
  const heading =
    invoice.invoice_status === 'draft' || invoice.invoice_status === 'pending_review'
      ? 'PROFORMA / DRAFT ESTIMATE'
      : invoice.invoice_type === 'bill_of_supply'
        ? 'BILL OF SUPPLY'
        : invoice.invoice_type === 'credit_note'
          ? 'GST CREDIT NOTE'
          : invoice.invoice_type === 'debit_note'
            ? 'GST DEBIT NOTE'
            : invoice.invoice_type === 'payment_receipt'
              ? 'PAYMENT RECEIPT'
              : 'TAX INVOICE';

  const handleDownloadPdf = async () => {
    await downloadGstInvoicePdf(invoice, settings);
    showToast(`Downloaded A4 PDF for ${invoice.invoice_number}`, 'success');
  };

  const handlePrint = async () => {
    const opened = await printGstInvoicePdf(invoice, settings);
    if (opened) {
      showToast('Opened print-ready A4 GST invoice.', 'success');
    } else {
      showToast('Allow popups to print PDF directly, or download A4 PDF instead.', 'error');
    }
  };

  const handleShare = async () => {
    const outcome = await shareGstInvoicePdf(invoice, settings);
    if (outcome === 'shared') showToast('Shared GST invoice PDF.', 'success');
    else if (outcome === 'copied')
      showToast('Copied invoice summary and downloaded PDF copy.', 'success');
    else showToast('Downloaded PDF copy for sharing.', 'success');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${heading} — ${invoice.invoice_number}`}
      description="Indian GST compliant A4 document preview with real selectable-text PDF export"
      size="lg"
    >
      <div className="space-y-4">
        {/* Top Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {invoice.is_sample && <Badge variant="warning">SAMPLE DATA</Badge>}
            <Badge
              variant={
                invoice.invoice_status === 'issued'
                  ? 'forest'
                  : invoice.invoice_status === 'cancelled'
                    ? 'danger'
                    : 'warning'
              }
            >
              {invoice.invoice_status.replace(/_/g, ' ').toUpperCase()}
            </Badge>
            <Badge variant={invoice.payment_status === 'paid' ? 'forest' : 'neutral'}>
              {invoice.payment_status.replace(/_/g, ' ').toUpperCase()}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => void handleShare()} leftIcon={<Share2 className="h-3.5 w-3.5" />}>
              Share
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void handlePrint()} leftIcon={<Printer className="h-3.5 w-3.5" />}>
              Print
            </Button>
            <Button size="sm" variant="primary" onClick={() => void handleDownloadPdf()} leftIcon={<Download className="h-3.5 w-3.5" />}>
              Download A4 PDF
            </Button>
          </div>
        </div>

        {/* Unverified / Sample Notice */}
        {(!invoice.seller_gst_verified || !invoice.seller_gstin || invoice.is_sample) && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">
                {invoice.is_sample
                  ? 'SAMPLE DATA Demonstration Document'
                  : 'GST Configuration Unverified'}
              </p>
              <p className="opacity-85 mt-0.5">
                {!invoice.seller_gstin
                  ? 'Seller GSTIN has not been verified in Owner GST Settings. Tax calculation uses configured category rates for preview.'
                  : 'Verify your GST registration details in Owner Accounts -> GST Settings before tax filing.'}
              </p>
            </div>
          </div>
        )}

        {/* A4 Sheet Preview Card */}
        <div className="rounded-2xl border border-[#6F4E37]/20 bg-white dark:bg-[#191512] text-[#2C1E15] dark:text-[#F5F2F8] shadow-inner overflow-hidden">
          <div className="bg-[#6F4E37] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-bold tracking-wide font-editorial">RESTORA</p>
              <p className="text-[11px] opacity-80">Where Dining Meets Digital · Hospitality Tax Record</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold">{heading}</p>
              <p className="text-xs opacity-90">
                {invoice.invoice_number} · {invoice.invoice_date}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4 text-xs">
            {/* Supplier & Recipient Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#FAF8F5] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 p-3.5 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#D5B8A0]">
                  Supplier Establishment
                </p>
                <p className="font-semibold text-sm">
                  {invoice.seller_trade_name || invoice.seller_legal_name}
                </p>
                {invoice.seller_legal_name && (
                  <p className="opacity-75">Legal: {invoice.seller_legal_name}</p>
                )}
                <p className="font-mono">
                  GSTIN: {invoice.seller_gstin || 'Not Configured / Unverified'}
                </p>
                <p className="opacity-80">
                  State: {invoice.seller_state || 'N/A'} (Code: {invoice.seller_state_code || '--'})
                </p>
                <p className="opacity-75">{invoice.seller_address}</p>
              </div>

              <div className="rounded-xl bg-[#FAF8F5] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 p-3.5 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#D5B8A0]">
                  Recipient & Place of Supply
                </p>
                <p className="font-semibold text-sm">{invoice.buyer_name}</p>
                <p className="opacity-80">
                  Phone: {invoice.buyer_phone || 'Walk-in'} · Table: {invoice.table_number || 'Takeaway/Online'}
                </p>
                <p className="font-mono">
                  Buyer GSTIN: {invoice.buyer_gstin || 'B2C Unregistered'}
                </p>
                <p className="opacity-80">
                  Place of Supply: {invoice.place_of_supply_state || invoice.seller_state} ({invoice.place_of_supply_code || '--'})
                </p>
                <p className="opacity-75">
                  Supply: {isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'} · Reverse Charge:{' '}
                  {invoice.reverse_charge ? 'Yes' : 'No'}
                </p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#E6E0F0]/70 dark:bg-white/10 text-[11px] font-semibold">
                    <th className="py-2 px-3">Item & HSN/SAC</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Rate</th>
                    <th className="py-2 px-2 text-right">Taxable</th>
                    <th className="py-2 px-2 text-right">GST</th>
                    <th className="py-2 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3">
                        <div className="font-medium">{item.description}</div>
                        <div className="text-[10px] opacity-65">
                          SAC/HSN {item.hsn_sac} · {item.is_tax_inclusive ? 'Tax Incl.' : 'Tax Excl.'}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right">{item.quantity}</td>
                      <td className="py-2 px-2 text-right">{formatPaiseINR(item.unit_rate_paise)}</td>
                      <td className="py-2 px-2 text-right">{formatPaiseINR(item.taxable_value_paise)}</td>
                      <td className="py-2 px-2 text-right">
                        {item.gst_rate}% (
                        {formatPaiseINR(item.cgst_paise + item.sgst_paise + item.igst_paise)})
                      </td>
                      <td className="py-2 px-3 text-right font-semibold">
                        {formatPaiseINR(item.total_paise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tax Breakup & Totals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#D5B8A0]">
                  Rate-Wise Tax Summary
                </p>
                <div className="rounded-xl border border-black/10 dark:border-white/10 overflow-hidden">
                  <table className="w-full text-[11px]">
                    <thead className="bg-black/[0.04] dark:bg-white/[0.06]">
                      <tr>
                        <th className="py-1.5 px-2 text-left">SAC</th>
                        <th className="py-1.5 px-2 text-right">Rate</th>
                        <th className="py-1.5 px-2 text-right">Taxable</th>
                        <th className="py-1.5 px-2 text-right">Tax</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10 dark:divide-white/10">
                      {invoice.tax_rate_summary.map((r) => (
                        <tr key={`${r.hsn_sac}-${r.gst_rate}`}>
                          <td className="py-1.5 px-2 font-mono">{r.hsn_sac}</td>
                          <td className="py-1.5 px-2 text-right">{r.gst_rate}%</td>
                          <td className="py-1.5 px-2 text-right">
                            {formatPaiseINR(r.taxable_value_paise)}
                          </td>
                          <td className="py-1.5 px-2 text-right font-semibold">
                            {formatPaiseINR(r.total_tax_paise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] bg-[#FAF8F5] dark:bg-white/[0.04] rounded-lg px-2.5 py-2 border border-black/5">
                  <span className="font-semibold">Amount in Words: </span>
                  {amountInWordsINR(invoice.grand_total_paise)}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF8F5] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 p-3.5 space-y-1.5">
                <div className="flex justify-between">
                  <span className="opacity-75">Gross Subtotal</span>
                  <span>{formatPaiseINR(invoice.subtotal_paise)}</span>
                </div>
                {invoice.discount_paise > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Discount (Before Tax)</span>
                    <span>-{formatPaiseINR(invoice.discount_paise)}</span>
                  </div>
                )}
                <div className="flex justify-between font-medium">
                  <span>Taxable Value</span>
                  <span>{formatPaiseINR(invoice.taxable_value_paise)}</span>
                </div>
                {invoice.table_charge_paise > 0 && (
                  <div className="flex justify-between text-[11px] opacity-80">
                    <span>Incl. Table Charge (SAC 996332)</span>
                    <span>{formatPaiseINR(invoice.table_charge_paise)}</span>
                  </div>
                )}
                {isInterState ? (
                  <div className="flex justify-between">
                    <span>IGST Output</span>
                    <span>{formatPaiseINR(invoice.igst_paise)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span>CGST Output</span>
                      <span>{formatPaiseINR(invoice.cgst_paise)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST Output</span>
                      <span>{formatPaiseINR(invoice.sgst_paise)}</span>
                    </div>
                  </>
                )}
                {invoice.service_charge_paise > 0 && (
                  <div className="flex justify-between">
                    <span>Service Charge</span>
                    <span>{formatPaiseINR(invoice.service_charge_paise)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[11px] opacity-75">
                  <span>Round Off</span>
                  <span>{formatPaiseINR(invoice.round_off_paise)}</span>
                </div>
                <div className="pt-2 mt-1 border-t border-black/15 dark:border-white/15 flex justify-between text-sm font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  <span>Grand Total</span>
                  <span>{formatPaiseINR(invoice.grand_total_paise)}</span>
                </div>
                <div className="flex justify-between text-[11px] pt-1">
                  <span>Amount Paid ({invoice.payment_method || 'Pending'})</span>
                  <span>{formatPaiseINR(invoice.amount_paid_paise)}</span>
                </div>
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>Balance Due</span>
                  <span>{formatPaiseINR(invoice.balance_due_paise)}</span>
                </div>
              </div>
            </div>

            {/* Verification QR Footer */}
            <div className="rounded-xl border border-black/10 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-lg bg-white border border-black/10">
                  <QRCodeSVG value={qrPayload} size={64} fgColor="#2C1E15" />
                </div>
                <div className="space-y-0.5 text-[11px]">
                  <p className="font-semibold flex items-center gap-1.5 text-[#6F4E37] dark:text-[#D5B8A0]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    RESTORA Digital Verification Stamp
                  </p>
                  <p className="opacity-75">
                    Payment Ref: {invoice.payment_reference || 'Awaiting settlement'}
                  </p>
                  <p className="opacity-70">
                    E-Invoice IRN: {invoice.e_invoice_irn || 'Not Applicable / IRP Not Configured'}
                  </p>
                </div>
              </div>
              <div className="text-right text-[11px]">
                <p className="font-semibold flex items-center justify-end gap-1">
                  {invoice.invoice_status === 'issued' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-amber-600" />
                  )}
                  {settings?.authorized_signatory || 'Authorised Signatory'}
                </p>
                <p className="opacity-70">Generated by RESTORA Billing</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
