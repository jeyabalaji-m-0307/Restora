import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  Plus,
  Printer,
  Receipt,
  Send,
  Split,
  Users,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import {
  PaymentStatusBadge,
  TransactionReceiptModal,
} from '../profile/TransactionReceiptModal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import {
  useRestoraEcosystem,
  type BillParticipant,
  type SmartBill,
} from '../../hooks/useRestoraEcosystem';
import {
  calculateBillTotals,
  type SplitBillMode,
} from '../../services/ecosystem/ecosystemRules';
import type { DemoPaymentRecord, DemoPaymentStatus } from '../../services/payments/paymentRules';
import { useAuth } from '../../hooks/useAuth';
import { useGstBilling } from '../../hooks/useGstBilling';
import { formatPaiseINR, type GstInvoiceRecord } from '../../services/gst/gstCalculator';
import { downloadGstInvoicePdf } from '../../services/gst/gstInvoicePdf';
import { SHOWCASE_DEFAULT_RESTAURANT_ID } from '../../services/gst/gstShowcaseData';
import { GstBillComposer } from '../billing/GstBillComposer';
import { GstInvoiceModal } from '../billing/GstInvoiceModal';
import { Badge, Button } from '../ui';

export const SmartBillingCenter: React.FC = () => {
  const { toast } = useToast();
  const { role } = useAuth();
  const { orders } = useOrderTracking();
  const {
    invoices,
    getSettingsForRestaurant,
    createDraftInvoice,
    submitInvoiceForReview,
    finalizeInvoice,
    recordInvoicePayment,
  } = useGstBilling();
  const {
    bills,
    updateBillSplitMode,
    assignBillItemToParticipant,
    updateCustomParticipantAmounts,
    toggleParticipantPaid,
    updateBillDiscountAndCharges,
    createBillFromOrder,
  } = useRestoraEcosystem();

  const {
    payments,
    recordStaffCashPayment,
    updateDemoPaymentStatus,
  } = useCustomerPayments();

  const [deskMode, setDeskMode] = useState<'gst_queue' | 'gst_composer' | 'split_pos'>('gst_queue');
  const [previewGstInv, setPreviewGstInv] = useState<GstInvoiceRecord | null>(null);
  const [selectedBillId, setSelectedBillId] = useState(bills[0]?.id ?? '');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [selectedSharedReceipt, setSelectedSharedReceipt] = useState<DemoPaymentRecord | null>(null);
  const [customDraft, setCustomDraft] = useState<Record<string, string>>({});

  const activeBill: SmartBill | undefined = useMemo(
    () => bills.find((b) => b.id === selectedBillId) ?? bills[0],
    [bills, selectedBillId]
  );

  const totals = useMemo(() => {
    if (!activeBill) return null;
    return calculateBillTotals(activeBill.items, {
      taxRate: activeBill.taxRate,
      serviceChargeRate: activeBill.serviceChargeRate,
      discountInr: activeBill.discountInr,
    });
  }, [activeBill]);

  const handleGenerateFromLatestOrder = () => {
    const candidate = orders[0];
    if (!candidate) {
      toast({ title: 'No active orders found', variant: 'info' });
      return;
    }
    const created = createBillFromOrder({
      orderId: candidate.id,
      restaurantName: candidate.restaurantName,
      tableNumber: candidate.tableNumber,
      section: candidate.section,
      guestName: candidate.customerName,
      items: candidate.items.map((item, idx) => ({
        id: `bi-${Date.now()}-${idx}`,
        name: item.name,
        quantity: item.quantity,
        unitPriceInr: item.unitPriceInr,
      })),
    });
    setSelectedBillId(created.id);
    toast({
      title: `Generated ${created.billNumber}`,
      description: `Pulled ${candidate.items.length} items from Order ${candidate.orderNumber} (Table ${candidate.tableNumber}).`,
      variant: 'success',
    });
  };

  const handleDownloadReceipt = () => {
    if (!activeBill || !totals) return;
    const lines = [
      'RESTORA — DIGITAL DINING RECEIPT (FRONTEND SIMULATION)',
      '======================================================',
      `Invoice: ${activeBill.billNumber}`,
      `Venue: ${activeBill.restaurantName}`,
      `Table: ${activeBill.tableNumber} (${activeBill.section})`,
      `Date: ${activeBill.createdAt}`,
      `Payment Status: ${activeBill.paymentStatus.toUpperCase()}`,
      '',
      'ITEMS:',
      ...activeBill.items.map(
        (it) => `- ${it.quantity}x ${it.name} @ ${formatINR(it.unitPriceInr)} = ${formatINR(it.quantity * it.unitPriceInr)}`
      ),
      '',
      `Subtotal: ${formatINR(totals.subtotalInr)}`,
      `GST (5%): ${formatINR(totals.taxInr)}`,
      `Service Charge: ${formatINR(totals.serviceChargeInr)}`,
      `Discount: -${formatINR(totals.discountInr)}`,
      `FINAL TOTAL: ${formatINR(totals.finalTotalInr)}`,
      '',
      'SPLIT SETTLEMENT:',
      ...activeBill.participants.map(
        (p) =>
          `- ${p.name}: ${formatINR(p.amountInr)} [${p.paid ? `PAID via ${p.paymentMethod ?? 'Simulated'}` : 'PENDING'}]`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBill.billNumber}-receipt.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: 'Receipt Downloaded', description: `${activeBill.billNumber}-receipt.txt`, variant: 'success' });
  };

  const applyCustomAmounts = () => {
    if (!activeBill) return;
    const parsed: Record<string, number> = {};
    for (const p of activeBill.participants) {
      parsed[p.id] = Math.max(0, Number(customDraft[p.id] ?? p.amountInr) || 0);
    }
    updateCustomParticipantAmounts(activeBill.id, parsed);
    toast({ title: 'Custom split amounts saved', variant: 'success' });
  };

  const customSum = activeBill
    ? activeBill.participants.reduce(
        (sum, p) => sum + (Number(customDraft[p.id] ?? p.amountInr) || 0),
        0
      )
    : 0;
  const customDiff = totals ? totals.finalTotalInr - customSum : 0;

  return (
    <div className="space-y-6" data-testid="smart-billing-center">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            POS, Indian GST &amp; Table Settlement Desk
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Smart Billing &amp; GST Invoicing
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Create draft GST bills, verify tax slabs, collect payments, and submit for Owner finalization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeBill && totals && (
            <CrystalSecondaryButton
              size="sm"
              onClick={() => {
                void createDraftInvoice({
                  restaurantId: SHOWCASE_DEFAULT_RESTAURANT_ID,
                  buyerName: activeBill.participants[0]?.name || 'Table Guest',
                  tableNumber: activeBill.tableNumber,
                  orderNumber: activeBill.billNumber,
                  lines: activeBill.items.map((it) => ({
                    description: it.name,
                    hsn_sac: '996331',
                    quantity: it.quantity,
                    unit_rate_paise: Math.round(it.unitPriceInr * 100),
                    gst_rate: activeBill.taxRate * 100,
                    supply_category: 'food' as const,
                  })),
                  invoiceDiscountPaise: Math.round(totals.discountInr * 100),
                  submitForReview: true,
                  isSample: true,
                }).then((res) => {
                  if (res.ok && res.invoice) {
                    setDeskMode('gst_queue');
                    setPreviewGstInv(res.invoice);
                    toast({
                      title: `Draft GST Bill ${res.invoice.invoice_number} created`,
                      description: 'Ready for Staff verification / Owner approval.',
                      variant: 'success',
                    });
                  }
                });
              }}
              leftIcon={<FileText className="h-4 w-4" />}
            >
              Convert Active Table to GST Bill
            </CrystalSecondaryButton>
          )}
          {activeBill && totals && (
            <CrystalSecondaryButton
              size="sm"
              data-testid="staff-record-cash-btn"
              onClick={() => {
                const recorded = recordStaffCashPayment({
                  restaurantName: activeBill.restaurantName,
                  orderId: activeBill.billNumber,
                  tableNumber: activeBill.tableNumber,
                  customerName: activeBill.participants[0]?.name ?? 'Walk-in Guest',
                  items: activeBill.items.map((it) => ({
                    name: it.name,
                    quantity: it.quantity,
                    unitPriceInr: it.unitPriceInr,
                  })),
                  subtotalInr: totals.subtotalInr,
                  taxInr: totals.taxInr,
                  serviceChargeInr: totals.serviceChargeInr,
                  discountInr: totals.discountInr,
                  amount: totals.finalTotalInr,
                  status: 'paid_demo',
                  provider: 'Cash at Restaurant',
                });
                setSelectedSharedReceipt(recorded);
                toast({
                  title: `Demo cash payment recorded · ${recorded.demoTransactionReference}`,
                  description: `${formatINR(recorded.amount)} for Table ${activeBill.tableNumber} synced across portals.`,
                  variant: 'success',
                });
              }}
              leftIcon={<Banknote className="h-4 w-4" />}
            >
              Record Demo Cash Payment
            </CrystalSecondaryButton>
          )}
          <CrystalPrimaryButton
            size="sm"
            onClick={handleGenerateFromLatestOrder}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Generate Bill from Live Order
          </CrystalPrimaryButton>
        </div>
      </div>

      {/* Staff Billing Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'gst_queue' as const, label: `GST Invoices & Pending (${invoices.length})` },
          { id: 'gst_composer' as const, label: 'New GST Bill (POS Composer)' },
          { id: 'split_pos' as const, label: `Table Split POS (${bills.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDeskMode(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              deskMode === tab.id
                ? 'bg-[#6F4E37] text-white border-transparent shadow-sm'
                : 'bg-white/60 dark:bg-white/[0.05] border-black/10 dark:border-white/10 text-[#2C1E15] dark:text-[#F4F1F8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {deskMode === 'gst_composer' && (
        <GstBillComposer
          restaurantId={SHOWCASE_DEFAULT_RESTAURANT_ID}
          actorMode={role === 'super_admin' ? 'admin' : role === 'restaurant_owner' ? 'owner' : 'staff'}
          onInvoiceCreated={(inv) => {
            setPreviewGstInv(inv);
            setDeskMode('gst_queue');
          }}
        />
      )}

      {deskMode === 'gst_queue' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#6F4E37]/20 bg-[#E6E0F0]/50 dark:bg-white/[0.05] px-3.5 py-2.5 text-xs flex items-center gap-2 text-[#2C1E15] dark:text-[#F4F1F8]">
            <Lock className="h-4 w-4 text-[#6F4E37] shrink-0" />
            <span>
              <strong>Staff Role Guard Active:</strong> Staff can draft bills, collect payments, and submit for Owner approval. GST registration settings, sequential numbers, and finalized invoices cannot be altered by Staff.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {invoices.map((inv) => {
              const cfg = getSettingsForRestaurant(inv.restaurant_id);
              const isLocked = ['issued', 'corrected_by_note', 'cancelled'].includes(inv.invoice_status);
              return (
                <GlassCard key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {inv.invoice_number}
                      </span>
                      {inv.is_sample && <Badge variant="warning">SAMPLE</Badge>}
                      <Badge
                        variant={
                          inv.invoice_status === 'issued'
                            ? 'forest'
                            : inv.invoice_status === 'pending_review'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {inv.invoice_status.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                      <Badge variant={inv.payment_status === 'paid' ? 'forest' : 'neutral'}>
                        {inv.payment_status.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {inv.buyer_name} · Table {inv.table_number || 'Walk-in'}
                    </p>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      Taxable {formatPaiseINR(inv.taxable_value_paise)} · GST{' '}
                      {formatPaiseINR(inv.cgst_paise + inv.sgst_paise + inv.igst_paise)} ·{' '}
                      <strong className="text-[#2C1E15] dark:text-white">
                        Grand {formatPaiseINR(inv.grand_total_paise)}
                      </strong>{' '}
                      (Due: {formatPaiseINR(inv.balance_due_paise)})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setPreviewGstInv(inv)}
                      leftIcon={<FileText className="h-3.5 w-3.5" />}
                    >
                      Preview A4
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        downloadGstInvoicePdf(inv, cfg);
                        toast({ title: `Downloaded PDF for ${inv.invoice_number}`, variant: 'success' });
                      }}
                      leftIcon={<Download className="h-3.5 w-3.5" />}
                    >
                      PDF
                    </Button>
                    {!isLocked && inv.invoice_status === 'draft' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          void submitInvoiceForReview(inv.id).then((r) => {
                            if (r.ok) {
                              toast({
                                title: `${inv.invoice_number} submitted for Owner review`,
                                variant: 'success',
                              });
                            }
                          });
                        }}
                        leftIcon={<Send className="h-3.5 w-3.5" />}
                      >
                        Send for Owner Review
                      </Button>
                    )}
                    {!isLocked && !cfg.require_owner_approval_before_issue && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          void finalizeInvoice(inv.id).then((r) => {
                            if (r.ok) toast({ title: 'Finalized sequential GST invoice', variant: 'success' });
                            else toast({ title: r.error || 'Owner approval required', variant: 'error' });
                          });
                        }}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      >
                        Issue Invoice
                      </Button>
                    )}
                    {inv.balance_due_paise > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          void recordInvoicePayment({
                            invoiceId: inv.id,
                            amountPaise: inv.balance_due_paise,
                            paymentMethod: 'UPI Counter',
                            paymentReference: `UPI-STF-${Date.now().toString().slice(-4)}`,
                          }).then((r) => {
                            if (r.ok) toast({ title: 'Payment settled cleanly', variant: 'success' });
                          });
                        }}
                        leftIcon={<Banknote className="h-3.5 w-3.5" />}
                      >
                        Collect {formatPaiseINR(inv.balance_due_paise)}
                      </Button>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {deskMode === 'split_pos' && (
      <>

      {/* Active Bills Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {bills.map((b) => {
          const bTotals = calculateBillTotals(b.items, {
            taxRate: b.taxRate,
            serviceChargeRate: b.serviceChargeRate,
            discountInr: b.discountInr,
          });
          const active = b.id === activeBill?.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setSelectedBillId(b.id);
                setCustomDraft({});
              }}
              className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                active
                  ? 'crystal-mocha-surface text-white border-transparent shadow-lg'
                  : 'crystal-glass-strong border-[#6F4E37]/14 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-extrabold">{b.billNumber}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    active
                      ? 'bg-white/20 text-white'
                      : b.paymentStatus === 'paid'
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#E6E0F0] dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
                  }`}
                >
                  {b.paymentStatus.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm font-extrabold mt-1">
                Table {b.tableNumber} · {b.section}
              </p>
              <div className="flex items-center justify-between text-xs mt-1.5 opacity-90">
                <span>{b.items.length} dishes · {b.participants.length} guests</span>
                <span className="font-extrabold tabular-nums">
                  {formatINR(bTotals.finalTotalInr)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Active Bill Workspace */}
      {activeBill && totals && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Itemized Bill Breakdown & Charges */}
          <GlassCard variant="strong" className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {activeBill.billNumber} · Table {activeBill.tableNumber}
                </h3>
                <p className="text-xs text-[var(--role-text-muted)]">
                  {activeBill.restaurantName} · {activeBill.createdAt}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <CrystalSecondaryButton
                  size="sm"
                  onClick={() => setReceiptOpen(true)}
                  leftIcon={<Printer className="h-3.5 w-3.5" />}
                >
                  Receipt
                </CrystalSecondaryButton>
                <CrystalSecondaryButton
                  size="sm"
                  onClick={handleDownloadReceipt}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  Save
                </CrystalSecondaryButton>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {activeBill.items.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{item.name}</p>
                    <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                      {item.quantity} × {formatINR(item.unitPriceInr)}
                    </p>
                  </div>

                  {activeBill.splitMode === 'by_item' && (
                    <div className="w-36">
                      <LiquidGlassSelect
                        size="sm"
                        value={item.assignedTo ?? activeBill.participants[0]?.id ?? ''}
                        onChange={(pid) =>
                          assignBillItemToParticipant(activeBill.id, item.id, pid)
                        }
                        options={activeBill.participants.map((p) => ({
                          value: p.id,
                          label: p.name,
                        }))}
                      />
                    </div>
                  )}

                  <span className="font-extrabold tabular-nums">
                    {formatINR(item.quantity * item.unitPriceInr)}
                  </span>
                </div>
              ))}
            </div>

            {/* Discount & Service Charge Controls */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
              <GlassInput
                label="Privilege Discount (INR)"
                type="number"
                min={0}
                value={String(activeBill.discountInr)}
                onChange={(e) =>
                  updateBillDiscountAndCharges(activeBill.id, {
                    discountInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
              <LiquidGlassSelect
                label="Service Charge"
                value={String(activeBill.serviceChargeRate)}
                onChange={(v) =>
                  updateBillDiscountAndCharges(activeBill.id, {
                    serviceChargeRate: Number(v),
                  })
                }
                options={[
                  { value: '0', label: 'Waived (0%)' },
                  { value: '0.05', label: 'Standard (5%)' },
                  { value: '0.1', label: 'Private Dining (10%)' },
                ]}
              />
            </div>

            {/* Totals Summary */}
            <div className="p-4 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(totals.subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>GST (5%)</span>
                <span className="tabular-nums">{formatINR(totals.taxInr)}</span>
              </div>
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>Service Charge</span>
                <span className="tabular-nums">{formatINR(totals.serviceChargeInr)}</span>
              </div>
              {totals.discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                  <span>Discount Applied</span>
                  <span className="tabular-nums">−{formatINR(totals.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold pt-2 border-t border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-white">
                <span>Final Total</span>
                <span className="tabular-nums">{formatINR(totals.finalTotalInr)}</span>
              </div>
            </div>
          </GlassCard>

          {/* Right: 3-Mode Split Bill Engine & Simulated Settlement */}
          <GlassCard variant="strong" className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Split className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Split Bill &amp; Guest Settlement
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 text-[10px] font-extrabold uppercase text-[#4A3323] dark:text-white">
                {activeBill.paymentStatus.replace('_', ' ')}
              </span>
            </div>

            <LiquidGlassTabs
              activeId={activeBill.splitMode}
              onChange={(mode) => {
                setCustomDraft({});
                updateBillSplitMode(activeBill.id, mode as SplitBillMode);
              }}
              layoutGroupId="smart-billing-split-mode"
              size="sm"
              tabs={[
                { id: 'equal', label: 'Split Equally' },
                { id: 'by_item', label: 'By Individual Items' },
                { id: 'custom', label: 'Custom Amounts' },
              ]}
            />

            {/* Equal Split Guest Count Selector */}
            {activeBill.splitMode === 'equal' && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Users className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  Split Between Guests
                </span>
                <div className="flex items-center gap-1.5">
                  {[2, 3, 4, 5, 6].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => updateBillSplitMode(activeBill.id, 'equal', cnt)}
                      className={`h-8 w-8 rounded-lg text-xs font-extrabold cursor-pointer ${
                        activeBill.participants.length === cnt
                          ? 'crystal-mocha-surface text-white'
                          : 'bg-[#E6E0F0]/75 dark:bg-white/10'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Mode Balance Indicator */}
            {activeBill.splitMode === 'custom' && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-[#E6E0F0]/60 dark:bg-white/6 text-xs">
                <span className="font-bold">
                  Remaining to allocate:{' '}
                  <strong
                    className={`tabular-nums ${
                      customDiff === 0
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {formatINR(customDiff)}
                  </strong>
                </span>
                <CrystalPrimaryButton size="sm" onClick={applyCustomAmounts}>
                  Apply Custom Split
                </CrystalPrimaryButton>
              </div>
            )}

            {/* Participant Settlement Cards */}
            <div className="space-y-3">
              {activeBill.participants.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {p.paid
                          ? `Settled via ${p.paymentMethod ?? 'Simulated'}`
                          : 'Awaiting simulated payment'}
                      </p>
                    </div>

                    {activeBill.splitMode === 'custom' ? (
                      <input
                        type="number"
                        min={0}
                        aria-label={`Custom amount for ${p.name}`}
                        value={customDraft[p.id] ?? String(p.amountInr)}
                        onChange={(e) =>
                          setCustomDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className="w-28 h-9 px-3 rounded-xl bg-white dark:bg-white/10 border border-[#6F4E37]/20 text-right text-sm font-extrabold tabular-nums"
                      />
                    ) : (
                      <span className="text-base font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                        {formatINR(p.amountInr)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/8">
                    {p.paid ? (
                      <div className="flex items-center justify-between w-full">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          Paid
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleParticipantPaid(activeBill.id, p.id)}
                          className="text-[11px] font-bold text-[var(--role-text-muted)] hover:underline cursor-pointer"
                        >
                          Mark Unpaid
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 w-full">
                        {(
                          [
                            'UPI (Simulated)',
                            'Card (Simulated)',
                            'Cash (Simulated)',
                          ] as BillParticipant['paymentMethod'][]
                        ).map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => {
                              toggleParticipantPaid(activeBill.id, p.id, method);
                              toast({
                                title: `${p.name} settled ${formatINR(p.amountInr)}`,
                                description: `${method} · Table ${activeBill.tableNumber}`,
                                variant: 'success',
                              });
                            }}
                            className="flex-1 min-w-[100px] py-1.5 px-2.5 rounded-xl bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 hover:bg-[#6F4E37] hover:text-white text-[11px] font-extrabold text-[#4A3323] dark:text-white inline-flex items-center justify-center gap-1 transition cursor-pointer"
                          >
                            <CreditCard className="h-3 w-3" />
                            <span>{method?.replace(' (Simulated)', '')}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* Synced Venue Payment Transactions & Staff Status Controls */}
      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4" data-testid="staff-shared-payments-ledger">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Shared RESTORA Payments Ledger
            </p>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Live Customer &amp; Floor Settlements ({payments.length})
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Update pending table/cash payments, inspect transaction references, and open printable
              receipts.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {payments.slice(0, 8).map((tx) => (
            <div
              key={tx.id}
              className="p-3.5 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {tx.demoTransactionReference}
                  </span>
                  <PaymentStatusBadge status={tx.status} />
                </div>
                <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {tx.customerName} · {tx.restaurantName}
                  {tx.tableNumber ? ` · Table ${tx.tableNumber}` : ''}
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {tx.provider} · {formatINR(tx.amount)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="w-44">
                  <LiquidGlassSelect
                    ariaLabel={`Update status for ${tx.demoTransactionReference}`}
                    size="sm"
                    value={tx.status}
                    onChange={(nextStatus) => {
                      updateDemoPaymentStatus(
                        tx.id,
                        nextStatus as DemoPaymentStatus,
                        `Updated by Floor Staff on ${new Date().toLocaleDateString('en-IN')}`
                      );
                      toast({
                        title: `Updated ${tx.demoTransactionReference}`,
                        description: `Status changed to ${nextStatus.replace(/_/g, ' ')}`,
                        variant: 'success',
                      });
                    }}
                    options={[
                      { value: 'paid_demo', label: 'Paid (Demo)' },
                      { value: 'pending', label: 'Pending' },
                      { value: 'partially_paid_demo', label: 'Partially Paid' },
                      { value: 'refunded_demo', label: 'Refunded (Demo)' },
                      { value: 'failed_demo', label: 'Failed (Demo)' },
                    ]}
                  />
                </div>
                <CrystalSecondaryButton
                  size="sm"
                  leftIcon={<Receipt className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedSharedReceipt(tx)}
                >
                  Receipt
                </CrystalSecondaryButton>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Printable Receipt Preview Modal (Split Bill) */}
      <GlassModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Printable Receipt Preview"
        subtitle={activeBill ? `${activeBill.billNumber} · Simulated Invoice` : undefined}
      >
        {activeBill && totals && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#1E1714] border border-[#6F4E37]/20 dark:border-white/15 space-y-3 font-mono text-xs">
              <div className="text-center border-b border-dashed border-[#6F4E37]/30 pb-3">
                <p className="text-sm font-extrabold tracking-widest">RESTORA</p>
                <p className="text-[11px]">{activeBill.restaurantName}</p>
                <p className="text-[10px] text-[var(--role-text-muted)]">
                  {activeBill.billNumber} · Table {activeBill.tableNumber} · {activeBill.createdAt}
                </p>
              </div>
              <div className="space-y-1">
                {activeBill.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span>
                      {it.quantity}x {it.name}
                    </span>
                    <span className="tabular-nums">{formatINR(it.quantity * it.unitPriceInr)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-dashed border-[#6F4E37]/30 pt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(totals.subtotalInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span>{formatINR(totals.taxInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Charge</span>
                  <span>{formatINR(totals.serviceChargeInr)}</span>
                </div>
                {totals.discountInr > 0 && (
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span>-{formatINR(totals.discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-sm pt-1">
                  <span>TOTAL</span>
                  <span>{formatINR(totals.finalTotalInr)}</span>
                </div>
              </div>
              <p className="text-[10px] text-center text-[var(--role-text-muted)] pt-2 border-t border-dashed border-[#6F4E37]/30">
                Simulated digital invoice · No real payment processed
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <CrystalSecondaryButton
                onClick={handleDownloadReceipt}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                Download .TXT
              </CrystalSecondaryButton>
              <CrystalPrimaryButton
                onClick={() => window.print()}
                leftIcon={<Receipt className="h-3.5 w-3.5" />}
              >
                Print Receipt
              </CrystalPrimaryButton>
            </div>
          </div>
        )}
      </GlassModal>

      </>
      )}

      {/* GST Invoice A4 Preview Modal */}
      <GstInvoiceModal
        invoice={previewGstInv}
        settings={previewGstInv ? getSettingsForRestaurant(previewGstInv.restaurant_id) : null}
        isOpen={Boolean(previewGstInv)}
        onClose={() => setPreviewGstInv(null)}
      />

      {/* Shared Transaction Receipt Modal */}
      <TransactionReceiptModal
        payment={selectedSharedReceipt}
        onClose={() => setSelectedSharedReceipt(null)}
      />
    </div>
  );
};
