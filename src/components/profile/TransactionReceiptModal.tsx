import React from 'react';
import { CheckCircle2, Clock, Copy, Download, Printer, Receipt, RotateCcw, XCircle } from 'lucide-react';
import { CrystalPrimaryButton, CrystalSecondaryButton, GlassModal } from '../crystal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import {
  PAYMENT_CATEGORY_LABELS,
  PAYMENT_STATUS_META,
  type DemoPaymentRecord,
} from '../../services/payments/paymentRules';

export interface TransactionReceiptModalProps {
  payment: DemoPaymentRecord | null;
  onClose: () => void;
}

export const PaymentStatusBadge: React.FC<{ status: DemoPaymentRecord['status'] }> = ({ status }) => {
  const meta = PAYMENT_STATUS_META[status];
  const styles =
    meta.tone === 'success'
      ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
      : meta.tone === 'warning'
      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
      : meta.tone === 'danger'
      ? 'bg-[#9E3A33]/15 text-[#9E3A33] dark:text-[#F4A6A0] border-[#9E3A33]/30'
      : 'bg-[#6F4E37]/15 dark:bg-[#E6E0F0]/15 text-[#4A3323] dark:text-[#E6E0F0] border-[#6F4E37]/25 dark:border-[#E6E0F0]/25';

  const Icon =
    meta.tone === 'success'
      ? CheckCircle2
      : meta.tone === 'warning'
      ? Clock
      : meta.tone === 'danger'
      ? XCircle
      : RotateCcw;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap ${styles}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};

export const TransactionReceiptModal: React.FC<TransactionReceiptModalProps> = ({
  payment,
  onClose,
}) => {
  const { toast } = useToast();

  if (!payment) return null;

  const formattedDate = new Date(payment.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopyRef = async () => {
    if (!navigator.clipboard) {
      toast({
        title: 'Clipboard unavailable',
        description: 'Copy the transaction reference manually.',
        variant: 'error',
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(payment.demoTransactionReference);
      toast({
        title: 'Transaction reference copied',
        description: payment.demoTransactionReference,
        variant: 'success',
      });
    } catch {
      toast({
        title: 'Unable to copy reference',
        description: 'Clipboard permission was blocked by your browser.',
        variant: 'error',
      });
    }
  };

  const handleDownloadTxt = () => {
    const isVerifiedReal = payment.isSimulated === false;
    const lines = [
      isVerifiedReal
        ? 'RESTORA — VERIFIED GST PAYMENT RECEIPT'
        : 'RESTORA — SIMULATED PAYMENT RECEIPT (FRONTEND DEMO)',
      '===================================================',
      `Transaction Reference : ${payment.demoTransactionReference}`,
      `Status                : ${PAYMENT_STATUS_META[payment.status].label}`,
      `Restaurant            : ${payment.restaurantName}`,
      `Guest                 : ${payment.customerName} (${payment.customerId})`,
      payment.orderId ? `Order Reference       : ${payment.orderId}` : '',
      payment.reservationId ? `Reservation Code      : ${payment.reservationId}` : '',
      payment.tableNumber ? `Table                 : ${payment.tableNumber}` : '',
      `Date & Time           : ${formattedDate}`,
      `Payment Method        : ${payment.provider} (${PAYMENT_CATEGORY_LABELS[payment.paymentMethod]})`,
      payment.maskedIdentifier
        ? `${isVerifiedReal ? 'Account Reference   ' : 'Demo Identifier     '} : ${payment.maskedIdentifier}`
        : '',
      '',
      'ITEMS:',
      ...payment.items.map(
        (it) =>
          `  ${it.quantity}x ${it.name} @ ${formatINR(it.unitPriceInr)} = ${formatINR(
            it.quantity * it.unitPriceInr
          )}`
      ),
      '',
      `Subtotal              : ${formatINR(payment.subtotalInr)}`,
      `GST (5%)              : ${formatINR(payment.taxInr)}`,
      `Service Charge        : ${formatINR(payment.serviceChargeInr)}`,
      `Discount              : -${formatINR(payment.discountInr)}`,
      `FINAL AMOUNT (INR)    : ${formatINR(payment.amount)}`,
      '',
      isVerifiedReal
        ? 'NOTICE: Verified RESTORA transaction recorded in Supabase.'
        : 'NOTICE: Simulated demonstration receipt. No real funds were processed.',
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payment.demoTransactionReference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: isVerifiedReal ? 'Receipt downloaded' : 'Demo receipt downloaded',
      variant: 'success',
    });
  };

  return (
    <GlassModal
      open={Boolean(payment)}
      onClose={onClose}
      title="Transaction Details & Receipt"
      subtitle={
        payment.isSimulated === false
          ? 'Verified RESTORA digital GST receipt'
          : 'Simulated RESTORA digital receipt · No real payment gateway was charged'
      }
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Header Summary */}
        <div className="rounded-2xl p-4 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/12 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                {payment.restaurantName}
              </p>
              <p className="text-xs text-[var(--role-text-muted)] mt-0.5 tabular-nums">
                {formattedDate}
              </p>
            </div>
            <PaymentStatusBadge status={payment.status} />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
            <div>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {payment.isSimulated === false ? 'Transaction Reference' : 'Demo Transaction Reference'}
              </p>
              <p className="text-xs font-mono font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {payment.demoTransactionReference}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer hover:bg-[#E6E0F0]"
            >
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
            <div>
              <p className="text-[11px] text-[var(--role-text-muted)]">Payment Method</p>
              <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                {payment.provider}
                {payment.maskedIdentifier ? ` · ${payment.maskedIdentifier}` : ''}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--role-text-muted)]">Order / Booking</p>
              <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {payment.orderId || payment.reservationId || 'Walk-in Table'}
                {payment.tableNumber ? ` · Table ${payment.tableNumber}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Itemized Bill Breakdown */}
        <div className="rounded-2xl p-4 bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10 space-y-2.5">
          <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-1.5">
            <Receipt className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Itemized Dining Summary</span>
          </p>
          <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/10 text-xs">
            {payment.items.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="py-1.5 flex items-center justify-between gap-2">
                <span className="text-[#2C1E15] dark:text-[#F4F1F8]">
                  {item.quantity} × {item.name}
                </span>
                <span className="font-bold tabular-nums text-[#2C1E15] dark:text-[#F4F1F8]">
                  {formatINR(item.quantity * item.unitPriceInr)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-1 text-xs">
            <div className="flex justify-between text-[var(--role-text-muted)]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(payment.subtotalInr)}</span>
            </div>
            <div className="flex justify-between text-[var(--role-text-muted)]">
              <span>GST (5%)</span>
              <span className="tabular-nums">{formatINR(payment.taxInr)}</span>
            </div>
            <div className="flex justify-between text-[var(--role-text-muted)]">
              <span>Service Charge</span>
              <span className="tabular-nums">{formatINR(payment.serviceChargeInr)}</span>
            </div>
            {payment.discountInr > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                <span>Privilege Discount</span>
                <span className="tabular-nums">-{formatINR(payment.discountInr)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              <span>Final Amount (INR)</span>
              <span className="tabular-nums">{formatINR(payment.amount)}</span>
            </div>
          </div>
        </div>

        {payment.notes && (
          <p className="text-[11px] text-[var(--role-text-muted)] px-1">
            Note: {payment.notes}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
          <CrystalSecondaryButton
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={handleDownloadTxt}
          >
            Download Receipt
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            size="sm"
            leftIcon={<Printer className="h-3.5 w-3.5" />}
            onClick={() => window.print()}
          >
            Print Receipt
          </CrystalPrimaryButton>
        </div>
      </div>
    </GlassModal>
  );
};
