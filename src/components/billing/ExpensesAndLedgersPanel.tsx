import React, { useMemo, useState } from 'react';
import { BookOpen, Download, PlusCircle } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from '../ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import {
  formatPaiseINR,
  inrToPaise,
  type AccountingBook,
  type BusinessExpenseRecord,
} from '../../services/gst/gstCalculator';
import {
  downloadFinancialReportPdf,
  exportCsvFile,
  exportExcelCompatibleSpreadsheet,
} from '../../services/gst/gstInvoicePdf';

export interface ExpensesAndLedgersPanelProps {
  restaurantId: string;
  viewMode:
    | 'sales_register'
    | 'purchase_register'
    | 'expenses'
    | 'ledgers'
    | 'cash_bank';
  venueName: string;
}

export const ExpensesAndLedgersPanel: React.FC<ExpensesAndLedgersPanelProps> = ({
  restaurantId,
  viewMode,
  venueName,
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });
  const {
    invoices,
    expenses,
    ledgerEntries,
    showSampleData,
    addBusinessExpense,
    toggleExpenseItc,
  } = useGstBilling();

  const [category, setCategory] = useState<BusinessExpenseRecord['category']>('ingredients');
  const [supplierName, setSupplierName] = useState('');
  const [description, setDescription] = useState('');
  const [subtotalInr, setSubtotalInr] = useState('');
  const [gstInr, setGstInr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [itcEligible, setItcEligible] = useState(false);

  const scopedInvoices = useMemo(
    () => invoices.filter((i) => !restaurantId || i.restaurant_id === restaurantId),
    [invoices, restaurantId]
  );

  const scopedExpenses = useMemo(
    () => expenses.filter((e) => !restaurantId || e.restaurant_id === restaurantId),
    [expenses, restaurantId]
  );

  const scopedLedger = useMemo(
    () => ledgerEntries.filter((l) => !restaurantId || l.restaurant_id === restaurantId),
    [ledgerEntries, restaurantId]
  );

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const subPaise = inrToPaise(Number(subtotalInr) || 0);
    const taxPaise = inrToPaise(Number(gstInr) || 0);
    if (!description.trim() || subPaise <= 0) {
      showToast('Enter expense description and positive subtotal.', 'error');
      return;
    }

    const res = await addBusinessExpense({
      restaurant_id: restaurantId,
      supplier_id: null,
      supplier_name: supplierName.trim() || 'Direct Vendor',
      category,
      description: description.trim(),
      expense_date: new Date().toISOString().slice(0, 10),
      subtotal_paise: subPaise,
      gst_paise: taxPaise,
      total_paise: subPaise + taxPaise,
      itc_eligible: itcEligible,
      itc_status: itcEligible ? 'eligible_verified' : 'ineligible',
      payment_method: paymentMethod,
      payment_status: 'paid',
      approval_status: 'approved',
      receipt_url: null,
      is_sample: showSampleData,
    });

    if (!res.ok) {
      showToast(res.error || 'Could not record expense.', 'error');
      return;
    }
    setDescription('');
    setSubtotalInr('');
    setGstInr('0');
    setSupplierName('');
    showToast('Recorded expense and posted ledger voucher.', 'success');
  };

  const handleExportRegister = (format: 'csv' | 'excel' | 'pdf') => {
    if (viewMode === 'sales_register') {
      const headers = ['Invoice No', 'Date', 'Buyer', 'Supply', 'Taxable (INR)', 'CGST+SGST/IGST', 'Grand Total', 'Status'];
      const rows = scopedInvoices.map((inv) => [
        inv.invoice_number,
        inv.invoice_date,
        inv.buyer_name,
        inv.supply_type,
        (inv.taxable_value_paise / 100).toFixed(2),
        ((inv.cgst_paise + inv.sgst_paise + inv.igst_paise) / 100).toFixed(2),
        (inv.grand_total_paise / 100).toFixed(2),
        inv.invoice_status,
      ]);
      if (format === 'csv') exportCsvFile('restora-sales-register.csv', headers, rows);
      else if (format === 'excel')
        exportExcelCompatibleSpreadsheet('restora-sales-register.xls', 'Sales Register', headers, rows);
      else
        downloadFinancialReportPdf({
          title: 'Sales Register',
          subtitle: `${scopedInvoices.length} invoices`,
          venueName,
          headers,
          rows,
          summaryPairs: [
            [
              'Total Taxable',
              formatPaiseINR(scopedInvoices.reduce((s, i) => s + i.taxable_value_paise, 0), 'Rs. '),
            ],
            [
              'Total Sales',
              formatPaiseINR(scopedInvoices.reduce((s, i) => s + i.grand_total_paise, 0), 'Rs. '),
            ],
          ],
          fileName: 'restora-sales-register',
        });
      return;
    }

    const activeExpenses =
      viewMode === 'purchase_register'
        ? scopedExpenses.filter((e) => e.category === 'food_purchases' || e.category === 'ingredients')
        : scopedExpenses;
    const headers = ['Voucher', 'Date', 'Category', 'Supplier', 'Subtotal', 'GST', 'Total', 'ITC Status'];
    const rows = activeExpenses.map((exp) => [
      exp.expense_number,
      exp.expense_date,
      exp.category,
      exp.supplier_name || 'Vendor',
      (exp.subtotal_paise / 100).toFixed(2),
      (exp.gst_paise / 100).toFixed(2),
      (exp.total_paise / 100).toFixed(2),
      exp.itc_status,
    ]);
    if (format === 'csv') exportCsvFile(`restora-${viewMode}.csv`, headers, rows);
    else if (format === 'excel')
      exportExcelCompatibleSpreadsheet(`restora-${viewMode}.xls`, viewMode.toUpperCase(), headers, rows);
    else
      downloadFinancialReportPdf({
        title: viewMode.replace(/_/g, ' ').toUpperCase(),
        subtitle: `${activeExpenses.length} entries`,
        venueName,
        headers,
        rows,
        summaryPairs: [
          [
            'Total Outflow',
            formatPaiseINR(activeExpenses.reduce((s, e) => s + e.total_paise, 0), 'Rs. '),
          ],
          [
            'Eligible ITC',
            formatPaiseINR(
              activeExpenses.filter((e) => e.itc_eligible && e.itc_status === 'eligible_verified').reduce((s, e) => s + e.gst_paise, 0),
              'Rs. '
            ),
          ],
        ],
        fileName: `restora-${viewMode}`,
      });
  };

  if (viewMode === 'sales_register') {
    return (
      <Card className="glass-surface">
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Sales Register &amp; Invoice Book</CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => handleExportRegister('csv')} leftIcon={<Download className="h-3.5 w-3.5" />}>CSV</Button>
            <Button size="sm" variant="secondary" onClick={() => handleExportRegister('excel')}>Excel (.xls)</Button>
            <Button size="sm" variant="primary" onClick={() => handleExportRegister('pdf')}>PDF Report</Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                <th className="py-2 pr-3">Voucher / Invoice #</th>
                <th className="py-2 px-2">Date</th>
                <th className="py-2 px-2">Customer / B2B</th>
                <th className="py-2 px-2 text-right">Taxable</th>
                <th className="py-2 px-2 text-right">Output GST</th>
                <th className="py-2 px-2 text-right">Grand Total</th>
                <th className="py-2 px-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10 dark:divide-white/10">
              {scopedInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2 pr-3 font-mono font-semibold">
                    {inv.invoice_number} {inv.is_sample && <Badge variant="warning">SAMPLE</Badge>}
                  </td>
                  <td className="py-2 px-2">{inv.invoice_date}</td>
                  <td className="py-2 px-2">
                    {inv.buyer_name}
                    {inv.buyer_gstin ? ` (${inv.buyer_gstin})` : ''}
                  </td>
                  <td className="py-2 px-2 text-right">{formatPaiseINR(inv.taxable_value_paise)}</td>
                  <td className="py-2 px-2 text-right">
                    {formatPaiseINR(inv.cgst_paise + inv.sgst_paise + inv.igst_paise)}
                  </td>
                  <td className="py-2 px-2 text-right font-semibold">
                    {formatPaiseINR(inv.grand_total_paise)}
                  </td>
                  <td className="py-2 px-2 uppercase text-[10px]">{inv.invoice_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    );
  }

  if (viewMode === 'purchase_register' || viewMode === 'expenses') {
    const shownExpenses =
      viewMode === 'purchase_register'
        ? scopedExpenses.filter((e) => e.category === 'food_purchases' || e.category === 'ingredients')
        : scopedExpenses;

    return (
      <div className="space-y-5">
        <Card className="glass-surface">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-[#6F4E37]" />
              Record Operating Expense / Vendor Purchase (Explicit ITC Control)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessExpenseRecord['category'])}
                  className="w-full h-10 px-2.5 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs"
                >
                  <option value="food_purchases">Food Purchases</option>
                  <option value="ingredients">Ingredients &amp; Dairy</option>
                  <option value="staff_expenses">Staff Expenses</option>
                  <option value="electricity">Electricity &amp; Gas</option>
                  <option value="rent">Rent &amp; Lease</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="delivery_charges">Delivery Charges</option>
                  <option value="marketing">Marketing</option>
                  <option value="equipment">Equipment</option>
                </select>
              </div>
              <Input
                label="Supplier / Payee"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Vendor Name"
              />
              <Input
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Supplies / Utility bill"
              />
              <Input
                label="Taxable (₹)"
                type="number"
                value={subtotalInr}
                onChange={(e) => setSubtotalInr(e.target.value)}
              />
              <Input
                label="Input GST (₹)"
                type="number"
                value={gstInr}
                onChange={(e) => setGstInr(e.target.value)}
              />
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itcEligible}
                    onChange={(e) => setItcEligible(e.target.checked)}
                  />
                  <span>ITC Eligible &amp; Verified</span>
                </label>
                <Button type="submit" size="sm" variant="primary" className="w-full">
                  Add Entry
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-surface">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">
              {viewMode === 'purchase_register' ? 'Vendor Purchase Register' : 'Expense Register'}
            </CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => handleExportRegister('csv')} leftIcon={<Download className="h-3.5 w-3.5" />}>CSV</Button>
              <Button size="sm" variant="secondary" onClick={() => handleExportRegister('excel')}>Excel (.xls)</Button>
              <Button size="sm" variant="primary" onClick={() => handleExportRegister('pdf')}>PDF</Button>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                  <th className="py-2 pr-3">Ref</th>
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2">Description</th>
                  <th className="py-2 px-2 text-right">Subtotal</th>
                  <th className="py-2 px-2 text-right">GST</th>
                  <th className="py-2 px-2 text-right">Total</th>
                  <th className="py-2 px-2">ITC Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 dark:divide-white/10">
                {shownExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2 pr-3 font-mono font-semibold">
                      {exp.expense_number} {exp.is_sample && <Badge variant="warning">SAMPLE</Badge>}
                    </td>
                    <td className="py-2 px-2">{exp.expense_date}</td>
                    <td className="py-2 px-2 capitalize">{exp.category.replace('_', ' ')}</td>
                    <td className="py-2 px-2">{exp.description}</td>
                    <td className="py-2 px-2 text-right">{formatPaiseINR(exp.subtotal_paise)}</td>
                    <td className="py-2 px-2 text-right">{formatPaiseINR(exp.gst_paise)}</td>
                    <td className="py-2 px-2 text-right font-semibold">{formatPaiseINR(exp.total_paise)}</td>
                    <td className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() =>
                          void toggleExpenseItc(
                            exp.id,
                            !exp.itc_eligible,
                            !exp.itc_eligible ? 'eligible_verified' : 'ineligible'
                          )
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={exp.itc_eligible ? 'forest' : 'neutral'}>
                          {exp.itc_eligible ? 'ITC Eligible' : 'ITC Blocked'}
                        </Badge>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Cash Book / Bank Book / Customer & Supplier Ledgers
  const targetBooks: AccountingBook[] =
    viewMode === 'cash_bank'
      ? ['cash_book', 'bank_book']
      : ['customer_ledger', 'supplier_ledger', 'gst_liability'];
  const bookRows = scopedLedger.filter((l) => targetBooks.includes(l.book));

  return (
    <Card className="glass-surface">
      <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
        <CardTitle className="text-base flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#6F4E37]" />
          {viewMode === 'cash_bank'
            ? 'Cash Book & Bank Settlement Book'
            : 'Customer Receivables, Supplier Payables & GST Ledgers'}
        </CardTitle>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              exportCsvFile(
                `restora-${viewMode}.csv`,
                ['Date', 'Voucher', 'Book', 'Account', 'Party', 'Debit', 'Credit', 'Description'],
                bookRows.map((r) => [
                  r.entry_date,
                  r.voucher_ref,
                  r.book,
                  r.account_name,
                  r.party_name || '',
                  (r.debit_paise / 100).toFixed(2),
                  (r.credit_paise / 100).toFixed(2),
                  r.description,
                ])
              )
            }
            leftIcon={<Download className="h-3.5 w-3.5" />}
          >
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 px-2">Voucher</th>
              <th className="py-2 px-2">Book</th>
              <th className="py-2 px-2">Account</th>
              <th className="py-2 px-2">Party</th>
              <th className="py-2 px-2 text-right">Debit (₹)</th>
              <th className="py-2 px-2 text-right">Credit (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {bookRows.map((row) => (
              <tr key={row.id}>
                <td className="py-2 pr-3">{row.entry_date}</td>
                <td className="py-2 px-2 font-mono">
                  {row.voucher_ref} {row.is_sample && <Badge variant="warning">SAMPLE</Badge>}
                </td>
                <td className="py-2 px-2 capitalize">{row.book.replace('_', ' ')}</td>
                <td className="py-2 px-2 font-medium">{row.account_name}</td>
                <td className="py-2 px-2">{row.party_name || '-'}</td>
                <td className="py-2 px-2 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                  {row.debit_paise > 0 ? formatPaiseINR(row.debit_paise) : '-'}
                </td>
                <td className="py-2 px-2 text-right font-semibold text-amber-700 dark:text-amber-300">
                  {row.credit_paise > 0 ? formatPaiseINR(row.credit_paise) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
};
