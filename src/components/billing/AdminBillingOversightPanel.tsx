import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, useToast } from '../ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import {
  formatPaiseINR,
  getGstComplianceWarnings,
  summarizeGstAndAccounts,
  type GstInvoiceRecord,
} from '../../services/gst/gstCalculator';
import { downloadFinancialReportPdf, downloadGstInvoicePdf, exportCsvFile } from '../../services/gst/gstInvoicePdf';
import { GstInvoiceModal } from './GstInvoiceModal';

export interface AdminBillingOversightPanelProps {
  restaurants: Array<{ id: string; name: string; city: string }>;
}

export const AdminBillingOversightPanel: React.FC<AdminBillingOversightPanelProps> = ({
  restaurants,
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });
  const {
    settingsByRestaurant,
    getSettingsForRestaurant,
    invoices,
    expenses,
    auditEvents,
    showSampleData,
    setShowSampleData,
    resetSampleAccountingData,
    removeAllSampleData,
  } = useGstBilling();

  const [selectedInvoice, setSelectedInvoice] = useState<GstInvoiceRecord | null>(null);
  const summary = useMemo(() => summarizeGstAndAccounts(invoices, expenses), [expenses, invoices]);

  const unverifiedBusinesses = useMemo(() => {
    return Object.values(settingsByRestaurant).filter(
      (cfg) => !cfg.is_gst_verified || getGstComplianceWarnings(cfg).length > 0
    );
  }, [settingsByRestaurant]);

  const handleGlobalExportCsv = () => {
    exportCsvFile(
      'restora-admin-global-invoices.csv',
      ['Invoice No', 'Venue', 'Date', 'Type', 'Status', 'Taxable (INR)', 'GST (INR)', 'Grand Total (INR)', 'Sample?'],
      invoices.map((i) => [
        i.invoice_number,
        i.seller_trade_name,
        i.invoice_date,
        i.invoice_type,
        i.invoice_status,
        (i.taxable_value_paise / 100).toFixed(2),
        ((i.cgst_paise + i.sgst_paise + i.igst_paise) / 100).toFixed(2),
        (i.grand_total_paise / 100).toFixed(2),
        i.is_sample ? 'SAMPLE' : 'LIVE',
      ])
    );
    showToast('Exported global GST invoice ledger CSV.', 'success');
  };

  return (
    <div className="space-y-6" data-testid="admin-accounts-billing-oversight">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Platform Financial Governance &amp; Compliance
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Admin Accounts, GST &amp; Audit Oversight
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Cross-property GST verification monitor, invoice sequence checks, exceptions, and immutable audit stream.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={showSampleData ? 'primary' : 'secondary'}
            onClick={() => setShowSampleData(!showSampleData)}
          >
            {showSampleData ? 'SAMPLE Visible' : 'SAMPLE Hidden'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void resetSampleAccountingData().then(() => showToast('SAMPLE dataset reset cleanly', 'success'))}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Reset SAMPLE
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void removeAllSampleData().then(() => showToast('Cleared SAMPLE data; production preserved', 'success'))}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Clear SAMPLE
          </Button>
          <Button size="sm" variant="secondary" onClick={handleGlobalExportCsv}>
            Export CSV
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              downloadFinancialReportPdf({
                title: 'Platform-Wide GST & Accounts Oversight Report',
                subtitle: `${invoices.length} invoices · ${Object.keys(settingsByRestaurant).length} businesses`,
                venueName: 'RESTORA Hospitality Network',
                headers: ['Invoice #', 'Business', 'Buyer', 'Total (INR)', 'Status', 'Tag'],
                rows: invoices.map((i) => [
                  i.invoice_number,
                  i.seller_trade_name,
                  i.buyer_name,
                  (i.grand_total_paise / 100).toFixed(2),
                  i.invoice_status,
                  i.is_sample ? 'SAMPLE' : 'LIVE',
                ]),
                summaryPairs: [
                  ['Global Taxable Sales', formatPaiseINR(summary.grossTaxableSalesPaise, 'Rs. ')],
                  ['Global Output GST', formatPaiseINR(summary.netOutputGstPaise, 'Rs. ')],
                  ['Receivables Pending', formatPaiseINR(summary.totalReceivablesPaise, 'Rs. ')],
                ],
                fileName: 'restora-admin-gst-oversight',
              })
            }
            leftIcon={<Download className="h-3.5 w-3.5" />}
          >
            Global PDF
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-surface">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase opacity-70">Network Taxable Revenue</p>
            <p className="text-xl font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
              {formatPaiseINR(summary.grossTaxableSalesPaise)}
            </p>
            <p className="text-[11px] opacity-75">{summary.issuedCount} issued documents</p>
          </CardContent>
        </Card>
        <Card className="glass-surface">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase opacity-70">Platform Output GST</p>
            <p className="text-xl font-extrabold">{formatPaiseINR(summary.netOutputGstPaise)}</p>
            <p className="text-[11px] opacity-75">
              B2B: {formatPaiseINR(summary.b2bSalesPaise)} · B2C: {formatPaiseINR(summary.b2cSalesPaise)}
            </p>
          </CardContent>
        </Card>
        <Card className="glass-surface">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase opacity-70">Compliance Flags</p>
            <p className="text-xl font-extrabold text-amber-700 dark:text-amber-300">
              {unverifiedBusinesses.length} Properties
            </p>
            <p className="text-[11px] opacity-75">Pending GSTIN certificate verification</p>
          </CardContent>
        </Card>
        <Card className="glass-surface">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold uppercase opacity-70">Audit Trail Entries</p>
            <p className="text-xl font-extrabold">{auditEvents.length}</p>
            <p className="text-[11px] opacity-75">Append-only billing events logged</p>
          </CardContent>
        </Card>
      </div>

      {/* Business GST Compliance Matrix */}
      <Card className="glass-surface">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#6F4E37]" />
            Property GST Status, Series &amp; Category Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                <th className="py-2 pr-3">Property</th>
                <th className="py-2 px-2">Category</th>
                <th className="py-2 px-2">State (Code)</th>
                <th className="py-2 px-2">Next Invoice Ref</th>
                <th className="py-2 px-2">GSTIN</th>
                <th className="py-2 px-2">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/10">
              {(restaurants.length > 0
                ? restaurants.map((r) => ({ id: r.id, cfg: getSettingsForRestaurant(r.id) }))
                : Object.entries(settingsByRestaurant).map(([id, cfg]) => ({ id, cfg }))
              ).map(({ id, cfg }) => (
                <tr key={id}>
                  <td className="py-2 pr-3 font-semibold">{cfg.trade_name || cfg.legal_business_name}</td>
                  <td className="py-2 px-2 capitalize">{cfg.business_category.replace(/_/g, ' ')}</td>
                  <td className="py-2 px-2">
                    {cfg.state} ({cfg.state_code})
                  </td>
                  <td className="py-2 px-2 font-mono">
                    {cfg.invoice_prefix}/{cfg.financial_year}/{String(cfg.next_invoice_seq).padStart(4, '0')}
                  </td>
                  <td className="py-2 px-2 font-mono">{cfg.gstin || 'Not Configured'}</td>
                  <td className="py-2 px-2">
                    {cfg.is_gst_verified ? (
                      <Badge variant="forest" icon={<CheckCircle2 className="h-3 w-3" />}>
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="warning" icon={<AlertTriangle className="h-3 w-3" />}>
                        Unverified
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Network Invoice Monitor */}
      <Card className="glass-surface">
        <CardHeader>
          <CardTitle className="text-base">Cross-Property GST Invoice &amp; Note Monitor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-black/10 dark:border-white/10"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {inv.invoice_number}
                  </span>
                  {inv.is_sample && <Badge variant="warning">SAMPLE</Badge>}
                  <Badge variant="neutral">{inv.invoice_status.toUpperCase()}</Badge>
                </div>
                <p className="opacity-80 mt-0.5">
                  {inv.seller_trade_name} → {inv.buyer_name} · {formatPaiseINR(inv.grand_total_paise)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedInvoice(inv)}
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                >
                  Inspect A4
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => downloadGstInvoicePdf(inv, getSettingsForRestaurant(inv.restaurant_id))}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  PDF
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <GstInvoiceModal
        invoice={selectedInvoice}
        settings={selectedInvoice ? getSettingsForRestaurant(selectedInvoice.restaurant_id) : null}
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
};
