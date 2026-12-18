import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  LayoutDashboard,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Modal, useToast } from '../ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import {
  formatPaiseINR,
  getGstComplianceWarnings,
  inrToPaise,
  summarizeGstAndAccounts,
  type GstInvoiceRecord,
} from '../../services/gst/gstCalculator';
import {
  downloadFinancialReportPdf,
  downloadGstInvoicePdf,
  exportCsvFile,
  exportExcelCompatibleSpreadsheet,
} from '../../services/gst/gstInvoicePdf';
import { GstBillComposer } from './GstBillComposer';
import { GstInvoiceModal } from './GstInvoiceModal';
import { GstSettingsAndPricingPanel } from './GstSettingsAndPricingPanel';
import { ExpensesAndLedgersPanel } from './ExpensesAndLedgersPanel';
import { OwnerPaymentsDashboard } from '../operations/OwnerPaymentsDashboard';

export type OwnerAccountsTab =
  | 'dashboard'
  | 'new_bill'
  | 'running'
  | 'pending_approval'
  | 'invoices'
  | 'gst_reports'
  | 'sales_register'
  | 'purchase_register'
  | 'expenses'
  | 'payments_refunds'
  | 'ledgers'
  | 'financial_reports'
  | 'reconciliation'
  | 'gst_settings';

const ACCOUNTS_TABS: Array<{ id: OwnerAccountsTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Billing Dashboard', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
  { id: 'new_bill', label: 'New Bill', icon: <FilePlus2 className="h-3.5 w-3.5" /> },
  { id: 'running', label: 'Running Bills', icon: <Receipt className="h-3.5 w-3.5" /> },
  { id: 'pending_approval', label: 'Pending Approval', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
  { id: 'invoices', label: 'Invoice History', icon: <FileText className="h-3.5 w-3.5" /> },
  { id: 'gst_reports', label: 'GST & Tax Reports', icon: <FileSpreadsheet className="h-3.5 w-3.5" /> },
  { id: 'sales_register', label: 'Sales Register', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'purchase_register', label: 'Purchase Register', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'expenses', label: 'Expenses (ITC)', icon: <Wallet className="h-3.5 w-3.5" /> },
  { id: 'payments_refunds', label: 'Payments & Refunds', icon: <CreditCard className="h-3.5 w-3.5" /> },
  { id: 'ledgers', label: 'Customer & Supplier Ledgers', icon: <Scale className="h-3.5 w-3.5" /> },
  { id: 'financial_reports', label: 'Daily / Annual Reports', icon: <BarChart3 className="h-3.5 w-3.5" /> },
  { id: 'reconciliation', label: 'Reconciliation', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  { id: 'gst_settings', label: 'GST, Menu & Table Settings', icon: <Settings className="h-3.5 w-3.5" /> },
];

export interface OwnerAccountsPortalProps {
  restaurantId: string;
  restaurantName: string;
  defaultTab?: OwnerAccountsTab;
}

export const OwnerAccountsPortal: React.FC<OwnerAccountsPortalProps> = ({
  restaurantId,
  restaurantName,
  defaultTab = 'dashboard',
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });
  const {
    invoices,
    expenses,
    ledgerEntries,
    auditEvents,
    showSampleData,
    getSettingsForRestaurant,
    finalizeInvoice,
    recordInvoicePayment,
    issueAdjustmentNote,
    cancelDraftOrPendingInvoice,
  } = useGstBilling();
  const { payments } = useCustomerPayments();

  const [tab, setTab] = useState<OwnerAccountsTab>(defaultTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [previewInv, setPreviewInv] = useState<GstInvoiceRecord | null>(null);

  // Credit / Debit Note Modal state
  const [noteTarget, setNoteTarget] = useState<GstInvoiceRecord | null>(null);
  const [noteType, setNoteType] = useState<'credit_note' | 'debit_note'>('credit_note');
  const [noteAmountInr, setNoteAmountInr] = useState('100');
  const [noteRate, setNoteRate] = useState('5');
  const [noteReason, setNoteReason] = useState('');

  const settings = getSettingsForRestaurant(restaurantId);
  const warnings = getGstComplianceWarnings(settings);

  const scopedInvoices = useMemo(() => {
    const base = invoices.filter((i) => !restaurantId || i.restaurant_id === restaurantId);
    if (!searchTerm.trim()) return base;
    const q = searchTerm.trim().toLowerCase();
    return base.filter(
      (i) =>
        i.invoice_number.toLowerCase().includes(q) ||
        i.buyer_name.toLowerCase().includes(q) ||
        (i.buyer_gstin || '').toLowerCase().includes(q)
    );
  }, [invoices, restaurantId, searchTerm]);

  const scopedExpenses = useMemo(
    () => expenses.filter((e) => !restaurantId || e.restaurant_id === restaurantId),
    [expenses, restaurantId]
  );

  const gstSummary = useMemo(
    () => summarizeGstAndAccounts(scopedInvoices, scopedExpenses),
    [scopedExpenses, scopedInvoices]
  );

  const runningBills = useMemo(
    () => scopedInvoices.filter((i) => i.invoice_status === 'draft'),
    [scopedInvoices]
  );
  const pendingApprovalBills = useMemo(
    () => scopedInvoices.filter((i) => i.invoice_status === 'pending_review'),
    [scopedInvoices]
  );
  const historicalInvoices = useMemo(
    () =>
      scopedInvoices.filter((i) =>
        ['issued', 'corrected_by_note', 'cancelled'].includes(i.invoice_status)
      ),
    [scopedInvoices]
  );

  const cashCollectedPaise = useMemo(
    () =>
      ledgerEntries
        .filter((l) => l.book === 'cash_book' && (!restaurantId || l.restaurant_id === restaurantId))
        .reduce((s, l) => s + l.debit_paise - l.credit_paise, 0),
    [ledgerEntries, restaurantId]
  );
  const bankCollectedPaise = useMemo(
    () =>
      ledgerEntries
        .filter((l) => l.book === 'bank_book' && (!restaurantId || l.restaurant_id === restaurantId))
        .reduce((s, l) => s + l.debit_paise - l.credit_paise, 0),
    [ledgerEntries, restaurantId]
  );

  const handleIssueAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTarget) return;
    const res = await issueAdjustmentNote({
      parentInvoiceId: noteTarget.id,
      noteType,
      taxablePaise: inrToPaise(Number(noteAmountInr) || 0),
      gstRate: Number(noteRate) || 0,
      reason: noteReason,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not issue note.', 'error');
      return;
    }
    showToast(
      `Issued ${noteType === 'credit_note' ? 'Credit Note' : 'Debit Note'} ${res.note?.invoice_number || ''}`,
      'success'
    );
    setNoteTarget(null);
    setNoteReason('');
    if (res.note) setPreviewInv(res.note);
  };

  const handleExportGstReport = (format: 'csv' | 'excel' | 'pdf') => {
    const headers = ['HSN/SAC', 'GST Rate %', 'Taxable Value (INR)', 'CGST', 'SGST', 'IGST', 'Total Tax'];
    const rows = gstSummary.rateWiseBreakdown.map((r) => [
      r.hsn_sac,
      `${r.gst_rate}%`,
      (r.taxable_value_paise / 100).toFixed(2),
      (r.cgst_paise / 100).toFixed(2),
      (r.sgst_paise / 100).toFixed(2),
      (r.igst_paise / 100).toFixed(2),
      (r.total_tax_paise / 100).toFixed(2),
    ]);
    if (format === 'csv') exportCsvFile('restora-gstr-summary.csv', headers, rows);
    else if (format === 'excel')
      exportExcelCompatibleSpreadsheet('restora-gstr-summary.xls', 'GSTR Summary', headers, rows);
    else
      downloadFinancialReportPdf({
        title: 'GSTR-1 & Tax Rate Summary',
        subtitle: `FY ${settings.financial_year} · ${settings.state}`,
        venueName: restaurantName,
        headers,
        rows,
        summaryPairs: [
          ['Gross Taxable Sales', formatPaiseINR(gstSummary.grossTaxableSalesPaise, 'Rs. ')],
          ['Output GST', formatPaiseINR(gstSummary.netOutputGstPaise, 'Rs. ')],
          ['Eligible ITC', formatPaiseINR(gstSummary.eligibleInputGstPaise, 'Rs. ')],
          ['Net GST Payable', formatPaiseINR(gstSummary.netGstPayablePaise, 'Rs. ')],
        ],
        fileName: 'restora-gst-summary-report',
      });
  };

  return (
    <div className="space-y-6" data-testid="owner-accounts-billing-portal">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Accounts &amp; Indian GST Control Desk · {restaurantName}
            </p>
            {showSampleData && <Badge variant="warning">SAMPLE DATA INCLUDED</Badge>}
            <Badge variant={settings.is_gst_verified ? 'forest' : 'warning'}>
              {settings.is_gst_verified ? 'GST VERIFIED' : 'GST UNVERIFIED'}
            </Badge>
          </div>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
            Accounts, Billing &amp; Financial Ledgers
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Full Indian GST invoice series ({settings.invoice_prefix}/{settings.financial_year}/{settings.next_invoice_seq}), A4 PDFs, ITC expenses, and double-entry books.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setTab('gst_settings')}
            leftIcon={<Settings className="h-3.5 w-3.5" />}
          >
            GST &amp; Pricing Setup
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setTab('new_bill')}
            leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}
          >
            Create New GST Bill
          </Button>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 text-amber-950 dark:text-amber-200">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>GST Compliance Advisory:</strong> {warnings[0]}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setTab('gst_settings')}
            className="font-bold underline cursor-pointer"
          >
            Review GST Settings →
          </button>
        </div>
      )}

      {/* Multi-View Navigation Rail */}
      <div className="flex flex-wrap gap-1.5 pb-1">
        {ACCOUNTS_TABS.map((t) => {
          const badgeCount =
            t.id === 'pending_approval' && pendingApprovalBills.length > 0
              ? pendingApprovalBills.length
              : t.id === 'running' && runningBills.length > 0
                ? runningBills.length
                : undefined;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[#6F4E37] text-white border-transparent shadow-sm'
                  : 'bg-white/65 dark:bg-white/[0.05] border-black/10 dark:border-white/10 text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {badgeCount !== undefined && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. BILLING DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Gross Taxable Sales',
                val: formatPaiseINR(gstSummary.grossTaxableSalesPaise),
                sub: `${gstSummary.issuedCount} finalized invoices`,
              },
              {
                label: 'Net Output GST (CGST+SGST+IGST)',
                val: formatPaiseINR(gstSummary.netOutputGstPaise),
                sub: `CGST ${formatPaiseINR(gstSummary.outputCgstPaise)} · IGST ${formatPaiseINR(gstSummary.outputIgstPaise)}`,
              },
              {
                label: 'Net GST Liability (After ITC)',
                val: formatPaiseINR(gstSummary.netGstPayablePaise),
                sub: `Verified Input ITC: ${formatPaiseINR(gstSummary.eligibleInputGstPaise)}`,
              },
              {
                label: 'Customer Receivables & Expenses',
                val: formatPaiseINR(gstSummary.totalReceivablesPaise),
                sub: `Expenses: ${formatPaiseINR(gstSummary.totalExpensesPaise)}`,
              },
            ].map((kpi) => (
              <Card key={kpi.label} className="glass-surface">
                <CardContent className="p-4 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    {kpi.label}
                  </p>
                  <p className="text-xl font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {kpi.val}
                  </p>
                  <p className="text-[11px] opacity-75">{kpi.sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="glass-surface">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  Pending Staff Approval Queue ({pendingApprovalBills.length})
                </CardTitle>
                <Button size="sm" variant="secondary" onClick={() => setTab('pending_approval')}>
                  Review All
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {pendingApprovalBills.length === 0 ? (
                  <p className="opacity-70">No staff drafts waiting for owner verification.</p>
                ) : (
                  pendingApprovalBills.slice(0, 4).map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-black/10 dark:border-white/10"
                    >
                      <div>
                        <p className="font-bold">
                          {inv.invoice_number} · {inv.buyer_name}
                        </p>
                        <p className="opacity-75">
                          Table {inv.table_number || 'N/A'} · Grand {formatPaiseINR(inv.grand_total_paise)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          void finalizeInvoice(inv.id).then((r) => {
                            if (r.ok) showToast('Approved & issued sequential GST invoice', 'success');
                          });
                        }}
                      >
                        Approve &amp; Issue
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="glass-surface">
              <CardHeader>
                <CardTitle className="text-base">Recent Financial Audit Events</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {auditEvents.slice(0, 5).map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-black/10 dark:border-white/10"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {evt.action}
                      </span>
                      <p className="opacity-75">{evt.reason}</p>
                    </div>
                    <Badge variant="neutral">{evt.actor_role}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 2. NEW BILL */}
      {tab === 'new_bill' && (
        <GstBillComposer
          restaurantId={restaurantId}
          actorMode="owner"
          onInvoiceCreated={(inv) => {
            setPreviewInv(inv);
            setTab(inv.invoice_status === 'issued' ? 'invoices' : 'running');
          }}
        />
      )}

      {/* 3, 4, 5. RUNNING, PENDING APPROVAL & INVOICE HISTORY */}
      {(tab === 'running' || tab === 'pending_approval' || tab === 'invoices') && (
        <Card className="glass-surface">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              {tab === 'running'
                ? 'Running Open Bills'
                : tab === 'pending_approval'
                  ? 'Pending Owner Approval Queue'
                  : 'Issued Invoices, Bills of Supply & Credit/Debit Notes'}
            </CardTitle>
            <div className="w-64">
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search invoice #, buyer, GSTIN..."
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {(tab === 'running'
              ? runningBills
              : tab === 'pending_approval'
                ? pendingApprovalBills
                : historicalInvoices
            ).map((inv) => {
              const isIssued = inv.invoice_status === 'issued';
              const isMutable = ['draft', 'pending_review', 'approved'].includes(inv.invoice_status);
              return (
                <div
                  key={inv.id}
                  className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {inv.invoice_number}
                      </span>
                      <Badge variant="neutral">{inv.invoice_type.replace(/_/g, ' ').toUpperCase()}</Badge>
                      {inv.is_sample && <Badge variant="warning">SAMPLE DATA</Badge>}
                      <Badge variant={isIssued ? 'forest' : inv.invoice_status === 'cancelled' ? 'danger' : 'warning'}>
                        {inv.invoice_status.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold">
                      {inv.buyer_name} · {inv.invoice_date} · POS: {inv.place_of_supply_state}
                    </p>
                    <p className="text-xs opacity-75">
                      Taxable {formatPaiseINR(inv.taxable_value_paise)} · GST{' '}
                      {formatPaiseINR(inv.cgst_paise + inv.sgst_paise + inv.igst_paise)} ·{' '}
                      <strong>Grand {formatPaiseINR(inv.grand_total_paise)}</strong> · Due:{' '}
                      {formatPaiseINR(inv.balance_due_paise)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setPreviewInv(inv)}>
                      Preview A4
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => downloadGstInvoicePdf(inv, settings)}
                      leftIcon={<Download className="h-3.5 w-3.5" />}
                    >
                      PDF
                    </Button>
                    {isMutable && (
                      <>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            void finalizeInvoice(inv.id).then((r) => {
                              if (r.ok) showToast('Finalized official GST invoice number', 'success');
                            });
                          }}
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        >
                          Approve &amp; Issue
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void cancelDraftOrPendingInvoice(inv.id, 'Cancelled by Owner')
                          }
                        >
                          Cancel Draft
                        </Button>
                      </>
                    )}
                    {isIssued && inv.balance_due_paise > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void recordInvoicePayment({
                            invoiceId: inv.id,
                            amountPaise: inv.balance_due_paise,
                            paymentMethod: 'Bank / UPI',
                            paymentReference: `OWN-CLR-${Date.now().toString().slice(-4)}`,
                          })
                        }
                      >
                        Mark Paid
                      </Button>
                    )}
                    {isIssued &&
                      (inv.invoice_type === 'tax_invoice' || inv.invoice_type === 'bill_of_supply') && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setNoteTarget(inv);
                              setNoteType('credit_note');
                            }}
                          >
                            Credit Note
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setNoteTarget(inv);
                              setNoteType('debit_note');
                            }}
                          >
                            Debit Note
                          </Button>
                        </>
                      )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* 6. GST MANAGEMENT & TAX REPORTS */}
      {tab === 'gst_reports' && (
        <div className="space-y-5">
          <Card className="glass-surface">
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  GSTR-1 / GSTR-3B Preparation &amp; Rate-Wise GST Summary
                </CardTitle>
                <p className="text-xs opacity-75">
                  Download-ready tax schedules without false automatic portal filing claims.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleExportGstReport('csv')}>
                  Export CSV
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleExportGstReport('excel')}>
                  Export Excel (.xls)
                </Button>
                <Button size="sm" variant="primary" onClick={() => handleExportGstReport('pdf')}>
                  Export GST Summary PDF
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-black/10">
                  <p className="opacity-70">B2B Supplies (With GSTIN)</p>
                  <p className="text-base font-bold mt-0.5">{formatPaiseINR(gstSummary.b2bSalesPaise)}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-black/10">
                  <p className="opacity-70">B2C Retail Supplies</p>
                  <p className="text-base font-bold mt-0.5">{formatPaiseINR(gstSummary.b2cSalesPaise)}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-black/10">
                  <p className="opacity-70">Verified Input ITC Credit</p>
                  <p className="text-base font-bold mt-0.5 text-emerald-700 dark:text-emerald-400">
                    {formatPaiseINR(gstSummary.eligibleInputGstPaise)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-black/10">
                  <p className="opacity-70">Net GST Liability</p>
                  <p className="text-base font-bold mt-0.5 text-[#6F4E37] dark:text-[#E6E0F0]">
                    {formatPaiseINR(gstSummary.netGstPayablePaise)}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                      <th className="py-2 pr-3">HSN / SAC</th>
                      <th className="py-2 px-2 text-right">Tax Rate</th>
                      <th className="py-2 px-2 text-right">Taxable Value</th>
                      <th className="py-2 px-2 text-right">CGST</th>
                      <th className="py-2 px-2 text-right">SGST</th>
                      <th className="py-2 px-2 text-right">IGST</th>
                      <th className="py-2 px-2 text-right">Total Output Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10 dark:divide-white/10">
                    {gstSummary.rateWiseBreakdown.map((r) => (
                      <tr key={`${r.hsn_sac}-${r.gst_rate}`}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.hsn_sac}</td>
                        <td className="py-2 px-2 text-right">{r.gst_rate}%</td>
                        <td className="py-2 px-2 text-right">{formatPaiseINR(r.taxable_value_paise)}</td>
                        <td className="py-2 px-2 text-right">{formatPaiseINR(r.cgst_paise)}</td>
                        <td className="py-2 px-2 text-right">{formatPaiseINR(r.sgst_paise)}</td>
                        <td className="py-2 px-2 text-right">{formatPaiseINR(r.igst_paise)}</td>
                        <td className="py-2 px-2 text-right font-bold">{formatPaiseINR(r.total_tax_paise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-black/10 dark:border-white/10 p-3 text-xs bg-white/50 dark:bg-white/[0.03]">
                <strong>E-Invoice &amp; E-Way Bill Readiness:</strong>{' '}
                {settings.e_invoice_enabled
                  ? 'JSON payload schema ready — Government IRP/NIC API credentials are not configured, so no IRN is fabricated.'
                  : 'Disabled in Business Settings. Enable if turnover crosses statutory E-Invoice threshold.'}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 7, 8, 9, 11. REGISTERS, EXPENSES & LEDGERS */}
      {tab === 'sales_register' && (
        <ExpensesAndLedgersPanel
          restaurantId={restaurantId}
          viewMode="sales_register"
          venueName={restaurantName}
        />
      )}
      {tab === 'purchase_register' && (
        <ExpensesAndLedgersPanel
          restaurantId={restaurantId}
          viewMode="purchase_register"
          venueName={restaurantName}
        />
      )}
      {tab === 'expenses' && (
        <ExpensesAndLedgersPanel
          restaurantId={restaurantId}
          viewMode="expenses"
          venueName={restaurantName}
        />
      )}
      {tab === 'ledgers' && (
        <ExpensesAndLedgersPanel
          restaurantId={restaurantId}
          viewMode="ledgers"
          venueName={restaurantName}
        />
      )}

      {/* 10. PAYMENT & REFUND MANAGEMENT */}
      {tab === 'payments_refunds' && (
        <div className="space-y-6">
          <ExpensesAndLedgersPanel
            restaurantId={restaurantId}
            viewMode="cash_bank"
            venueName={restaurantName}
          />
          <OwnerPaymentsDashboard />
        </div>
      )}

      {/* 12. FINANCIAL REPORTS (DAILY CLOSING / MONTHLY / ANNUAL) */}
      {tab === 'financial_reports' && (
        <Card className="glass-surface">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-[#6F4E37]" />
              Daily Closing, Monthly &amp; Annual Financial Statement
            </CardTitle>
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                downloadFinancialReportPdf({
                  title: 'Financial Closing & P&L Statement',
                  subtitle: `FY ${settings.financial_year}`,
                  venueName: restaurantName,
                  headers: ['Metric', 'Amount (INR)', 'Notes'],
                  rows: [
                    ['Gross Taxable Sales', (gstSummary.grossTaxableSalesPaise / 100).toFixed(2), `${gstSummary.issuedCount} invoices`],
                    ['Total Expenses & Purchases', (gstSummary.totalExpensesPaise / 100).toFixed(2), `${scopedExpenses.length} vouchers`],
                    ['Net Output GST', (gstSummary.netOutputGstPaise / 100).toFixed(2), 'Payable after ITC check'],
                    ['Cash Book Net', (cashCollectedPaise / 100).toFixed(2), 'Counter cash register'],
                    ['Bank & UPI Settlement Net', (bankCollectedPaise / 100).toFixed(2), 'Digital settlements'],
                    ['Customer Receivables', (gstSummary.totalReceivablesPaise / 100).toFixed(2), 'Balance due'],
                  ],
                  summaryPairs: [
                    ['Sales Revenue', formatPaiseINR(gstSummary.grossTaxableSalesPaise, 'Rs. ')],
                    ['Expenses', formatPaiseINR(gstSummary.totalExpensesPaise, 'Rs. ')],
                    [
                      'Estimated Operating Margin',
                      formatPaiseINR(gstSummary.grossTaxableSalesPaise - gstSummary.totalExpensesPaise, 'Rs. '),
                    ],
                  ],
                  fileName: 'restora-financial-closing-statement',
                })
              }
            >
              Download Closing PDF
            </Button>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 space-y-1.5">
              <p className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Operating P&amp;L Snapshot</p>
              <div className="flex justify-between">
                <span>Taxable Sales Revenue</span>
                <strong>{formatPaiseINR(gstSummary.grossTaxableSalesPaise)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Purchases &amp; Overheads</span>
                <strong>{formatPaiseINR(gstSummary.totalExpensesPaise)}</strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-black/10 font-bold">
                <span>Estimated Operating Profit</span>
                <span>
                  {formatPaiseINR(gstSummary.grossTaxableSalesPaise - gstSummary.totalExpensesPaise)}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 space-y-1.5">
              <p className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Daily Settlement Books</p>
              <div className="flex justify-between">
                <span>Cash Book Net Balance</span>
                <strong>{formatPaiseINR(cashCollectedPaise)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Bank / UPI Settlement Net</span>
                <strong>{formatPaiseINR(bankCollectedPaise)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Gateway Transactions Recorded</span>
                <strong>{payments.length}</strong>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 space-y-1.5">
              <p className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Tax &amp; Balance Position</p>
              <div className="flex justify-between">
                <span>Credit Note Tax Reductions</span>
                <strong>{formatPaiseINR(gstSummary.creditNoteTaxReductionPaise)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Verified Input Tax Credit</span>
                <strong>{formatPaiseINR(gstSummary.eligibleInputGstPaise)}</strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-black/10 font-bold">
                <span>Net GST Payable</span>
                <span>{formatPaiseINR(gstSummary.netGstPayablePaise)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 13. RECONCILIATION */}
      {tab === 'reconciliation' && (
        <Card className="glass-surface">
          <CardHeader>
            <CardTitle className="text-base">
              Payment, Cash Drawer, Bank &amp; Receivables Reconciliation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border border-black/10 dark:border-white/10">
                <p className="opacity-75">Total Billed (Issued Tax Documents)</p>
                <p className="text-lg font-bold mt-1">
                  {formatPaiseINR(
                    historicalInvoices
                      .filter((i) => i.invoice_status === 'issued')
                      .reduce((s, i) => s + i.grand_total_paise, 0)
                  )}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-black/10 dark:border-white/10">
                <p className="opacity-75">Total Collected (Cash + UPI + Card + Bank)</p>
                <p className="text-lg font-bold mt-1 text-emerald-700 dark:text-emerald-400">
                  {formatPaiseINR(gstSummary.totalCollectedPaise)}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-black/10 dark:border-white/10">
                <p className="opacity-75">Unsettled Balance / Receivables</p>
                <p className="text-lg font-bold mt-1 text-amber-700 dark:text-amber-300">
                  {formatPaiseINR(gstSummary.totalReceivablesPaise)}
                </p>
              </div>
            </div>
            <p className="opacity-80">
              All settlements recorded via Staff Billing Desk, Checkout, or Owner Accounts automatically post balanced receipts into Cash Book / Bank Book and offset Customer Receivables.
            </p>
          </CardContent>
        </Card>
      )}

      {/* 14. BUSINESS GST SETTINGS, MENU TAX & TABLE PRICING */}
      {tab === 'gst_settings' && <GstSettingsAndPricingPanel restaurantId={restaurantId} />}

      {/* Invoice A4 PDF Preview Modal */}
      <GstInvoiceModal
        invoice={previewInv}
        settings={previewInv ? getSettingsForRestaurant(previewInv.restaurant_id) : settings}
        isOpen={Boolean(previewInv)}
        onClose={() => setPreviewInv(null)}
      />

      {/* Credit Note / Debit Note Issuance Modal */}
      <Modal
        isOpen={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title={
          noteType === 'credit_note'
            ? `Issue GST Credit Note — Ref ${noteTarget?.invoice_number || ''}`
            : `Issue GST Debit Note — Ref ${noteTarget?.invoice_number || ''}`
        }
        description="Finalized GST invoices remain immutable. Formal corrections emit sequential Credit or Debit Notes."
        size="md"
      >
        <form onSubmit={handleIssueAdjustment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Taxable Adjustment (₹)"
              type="number"
              value={noteAmountInr}
              onChange={(e) => setNoteAmountInr(e.target.value)}
            />
            <Input
              label="Applicable GST Rate (%)"
              type="number"
              value={noteRate}
              onChange={(e) => setNoteRate(e.target.value)}
            />
          </div>
          <Input
            label="Audit Reason (Mandatory)"
            value={noteReason}
            onChange={(e) => setNoteReason(e.target.value)}
            placeholder="e.g., Short-served item refund / post-bill discount / additional charge"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Issue {noteType === 'credit_note' ? 'Credit Note' : 'Debit Note'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
