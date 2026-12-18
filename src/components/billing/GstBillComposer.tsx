import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Plus,
  ReceiptIndianRupee,
  Send,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from '../ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import {
  calculateGstInvoiceTotals,
  formatPaiseINR,
  INDIA_STATES_GST,
  inrToPaise,
  validateGstin,
  type GstInvoiceRecord,
  type GstLineDraftInput,
} from '../../services/gst/gstCalculator';

export interface GstBillComposerProps {
  restaurantId: string;
  actorMode: 'staff' | 'owner' | 'admin';
  onInvoiceCreated?: (inv: GstInvoiceRecord) => void;
}

export const GstBillComposer: React.FC<GstBillComposerProps> = ({
  restaurantId,
  actorMode,
  onInvoiceCreated,
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });
  const {
    getSettingsForRestaurant,
    sampleMenuItems,
    sampleTables,
    showSampleData,
    createDraftInvoice,
    finalizeInvoice,
  } = useGstBilling();

  const settings = getSettingsForRestaurant(restaurantId);

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerGstin, setBuyerGstin] = useState('');
  const [posCode, setPosCode] = useState(settings.state_code || '33');
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [includeTableFee, setIncludeTableFee] = useState(false);
  const [invoiceDiscountInr, setInvoiceDiscountInr] = useState('0');
  const [serviceChargePct, setServiceChargePct] = useState('0');
  const [notes, setNotes] = useState('');
  const [draftLines, setDraftLines] = useState<GstLineDraftInput[]>([
    {
      id: 'line-init-1',
      description: 'Masala Dosa [SAMPLE]',
      hsn_sac: '996331',
      quantity: 2,
      unit_rate_paise: inrToPaise(90),
      gst_rate: 5,
      is_tax_inclusive: false,
      discount_eligible: true,
      supply_category: 'food',
    },
  ]);

  const buyerGstinStatus = useMemo(() => {
    if (!buyerGstin.trim()) return null;
    return validateGstin(buyerGstin);
  }, [buyerGstin]);

  const selectedTable = useMemo(
    () => sampleTables.find((t) => t.id === selectedTableId) || null,
    [sampleTables, selectedTableId]
  );

  const effectiveLines = useMemo(() => {
    const base = [...draftLines];
    if (selectedTable && includeTableFee && selectedTable.reservation_charge_cents > 0) {
      base.push({
        id: `tbl-fee-${selectedTable.id}`,
        description: `${selectedTable.label} Reservation Fee (SAC ${selectedTable.charge_sac_code})`,
        hsn_sac: selectedTable.charge_sac_code,
        quantity: 1,
        unit_rate_paise: selectedTable.reservation_charge_cents,
        gst_rate: selectedTable.charge_gst_rate,
        discount_eligible: false,
        supply_category: 'table_reservation',
      });
    }
    return base;
  }, [draftLines, includeTableFee, selectedTable]);

  const previewTotals = useMemo(
    () =>
      calculateGstInvoiceTotals({
        settings,
        lines: effectiveLines,
        placeOfSupplyStateCode: posCode,
        invoiceDiscountPaise: inrToPaise(Number(invoiceDiscountInr) || 0),
        serviceChargeRatePct: Number(serviceChargePct) || 0,
      }),
    [effectiveLines, invoiceDiscountInr, posCode, serviceChargePct, settings]
  );

  const addMenuItemLine = (itemId: string) => {
    const found = sampleMenuItems.find((m) => m.id === itemId);
    if (!found) return;
    setDraftLines((prev) => {
      const existingIdx = prev.findIndex((p) => p.menu_item_id === found.id);
      if (existingIdx >= 0) {
        return prev.map((p, idx) =>
          idx === existingIdx ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          menu_item_id: found.id,
          description: found.is_sample ? `${found.name} [SAMPLE]` : found.name,
          hsn_sac: found.hsn_sac,
          quantity: 1,
          unit_rate_paise: inrToPaise(found.priceInr),
          gst_rate: found.gst_rate,
          tax_classification: found.tax_classification,
          is_tax_inclusive: found.is_tax_inclusive,
          discount_eligible: found.discount_eligible,
          supply_category: found.category === 'Beverages' ? 'beverage' : 'food',
        },
      ];
    });
  };

  const addCustomLine = () => {
    setDraftLines((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        description: 'Custom Culinary / Catering Item',
        hsn_sac: '996331',
        quantity: 1,
        unit_rate_paise: inrToPaise(150),
        gst_rate: 5,
        discount_eligible: true,
        supply_category: 'food',
      },
    ]);
  };

  const handleSubmit = async (mode: 'draft' | 'review' | 'issue') => {
    if (buyerGstin.trim() && buyerGstinStatus && !buyerGstinStatus.valid) {
      showToast(buyerGstinStatus.error || 'Enter a valid 15-character Buyer GSTIN.', 'error');
      return;
    }

    const posStateName = INDIA_STATES_GST.find((s) => s.code === posCode)?.name || settings.state;
    const res = await createDraftInvoice({
      restaurantId,
      buyerName: buyerName.trim() || 'Walk-in Diner',
      buyerPhone: buyerPhone.trim() || null,
      buyerGstin: buyerGstin.trim() ? buyerGstinStatus?.normalized : null,
      placeOfSupplyStateCode: posCode,
      placeOfSupplyStateName: posStateName,
      tableNumber: selectedTable?.table_number || null,
      lines: effectiveLines,
      invoiceDiscountPaise: inrToPaise(Number(invoiceDiscountInr) || 0),
      serviceChargeRatePct: Number(serviceChargePct) || 0,
      submitForReview: mode === 'review',
      notes: notes.trim() || null,
      isSample: showSampleData && !buyerName.includes('LIVE'),
    });

    if (!res.ok || !res.invoice) {
      showToast(res.error || 'Could not save bill.', 'error');
      return;
    }

    if (mode === 'issue') {
      const fin = await finalizeInvoice(res.invoice.id, buyerGstinStatus?.normalized || null);
      if (!fin.ok) {
        showToast(fin.error || 'Draft saved; owner finalization required.', 'error');
        onInvoiceCreated?.(res.invoice);
        return;
      }
      showToast(
        `Issued GST Invoice ${(fin.invoice || res.invoice).invoice_number}`,
        'success'
      );
      onInvoiceCreated?.(fin.invoice || res.invoice);
      return;
    }

    showToast(
      mode === 'review'
        ? `Submitted ${res.invoice.invoice_number} for Owner review`
        : `Saved draft bill ${res.invoice.invoice_number}`,
      'success'
    );
    onInvoiceCreated?.(res.invoice);
  };

  const canDirectIssue =
    actorMode === 'owner' ||
    actorMode === 'admin' ||
    !settings.require_owner_approval_before_issue;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Left 2 Columns: Customer, Catalog & Editable Draft Lines */}
      <div className="xl:col-span-2 space-y-5">
        <Card className="glass-surface">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#6F4E37]" />
              Guest, Place of Supply & Table Charge Selection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Guest / Company Name"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Walk-in Diner or Corporate Name"
              />
              <Input
                label="Guest Phone"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
              />
              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">
                  Place of Supply (State Code)
                </label>
                <select
                  value={posCode}
                  onChange={(e) => setPosCode(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-sm"
                >
                  {INDIA_STATES_GST.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code} — {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
              <div>
                <Input
                  label="Buyer GSTIN (Optional B2B)"
                  value={buyerGstin}
                  onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                  placeholder="29ABCDE1234F1Z5"
                />
                {buyerGstinStatus && (
                  <p
                    className={`text-[11px] mt-1 ${
                      buyerGstinStatus.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                    }`}
                  >
                    {buyerGstinStatus.valid
                      ? `${buyerGstinStatus.stateName} · ${buyerGstinStatus.note}`
                      : buyerGstinStatus.error}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">
                  Table Selection
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedTableId(nextId);
                    const tbl = sampleTables.find((t) => t.id === nextId);
                    setIncludeTableFee(Boolean(tbl && tbl.reservation_charge_cents > 0));
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-sm"
                >
                  <option value="">Counter / Takeaway (No Table Charge)</option>
                  {sampleTables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.table_number} — {t.label.replace(' [SAMPLE]', '')} (
                      {t.reservation_charge_cents > 0
                        ? formatPaiseINR(t.reservation_charge_cents)
                        : 'Free ₹0'}
                      )
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-6">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTableFee}
                    disabled={!selectedTable || selectedTable.reservation_charge_cents <= 0}
                    onChange={(e) => setIncludeTableFee(e.target.checked)}
                    className="rounded border-black/20"
                  />
                  <span>
                    Apply configured table fee (
                    {selectedTable
                      ? `${formatPaiseINR(selectedTable.reservation_charge_cents)} + ${selectedTable.charge_gst_rate}% GST`
                      : '₹0'}
                    )
                  </span>
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Menu Item Picker */}
        <Card className="glass-surface">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Utensils className="h-4 w-4 text-[#6F4E37]" />
                Menu Catalog Quick-Add (SAMPLE 12 Dishes + Custom Item)
              </CardTitle>
            </div>
            <Button size="sm" variant="secondary" onClick={addCustomLine} leftIcon={<Plus className="h-3.5 w-3.5" />}>
              Add Custom Line
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {sampleMenuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addMenuItemLine(item.id)}
                  className="text-left p-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] hover:border-[#6F4E37] transition"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px] opacity-75">
                    <span>₹{item.priceInr}</span>
                    <span className="font-mono">{item.gst_rate}% GST</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Editable Draft Lines */}
            <div className="space-y-2 pt-2">
              {draftLines.map((line, index) => (
                <div
                  key={line.id || index}
                  className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-xs"
                >
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      value={line.description}
                      onChange={(e) =>
                        setDraftLines((prev) =>
                          prev.map((l, i) => (i === index ? { ...l, description: e.target.value } : l))
                        )
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-transparent font-medium"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setDraftLines((prev) =>
                          prev.map((l, i) =>
                            i === index ? { ...l, quantity: Math.max(1, Number(e.target.value) || 1) } : l
                          )
                        )
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-transparent text-right"
                      aria-label="Quantity"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      value={Math.round(line.unit_rate_paise / 100)}
                      onChange={(e) =>
                        setDraftLines((prev) =>
                          prev.map((l, i) =>
                            i === index
                              ? { ...l, unit_rate_paise: inrToPaise(Math.max(0, Number(e.target.value) || 0)) }
                              : l
                          )
                        )
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-transparent text-right"
                      aria-label="Rate INR"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <select
                      value={line.gst_rate}
                      onChange={(e) =>
                        setDraftLines((prev) =>
                          prev.map((l, i) =>
                            i === index ? { ...l, gst_rate: Number(e.target.value) } : l
                          )
                        )
                      }
                      className="w-full px-1.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#1E1A17]"
                    >
                      <option value={0}>0% GST</option>
                      <option value={5}>5% GST</option>
                      <option value={12}>12% GST</option>
                      <option value={18}>18% GST</option>
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftLines((prev) =>
                          prev.map((l, i) =>
                            i === index ? { ...l, is_tax_inclusive: !l.is_tax_inclusive } : l
                          )
                        )
                      }
                      className="px-1.5 py-1 rounded text-[10px] border border-black/15 dark:border-white/15"
                      title="Toggle Tax Inclusive vs Exclusive"
                    >
                      {line.is_tax_inclusive ? 'Incl' : 'Excl'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftLines((prev) => prev.filter((_, i) => i !== index))}
                      className="p-1.5 text-red-600 hover:bg-red-500/10 rounded-lg"
                      aria-label="Remove line"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Input
                label="Bill Discount (₹ Before GST)"
                type="number"
                value={invoiceDiscountInr}
                onChange={(e) => setInvoiceDiscountInr(e.target.value)}
              />
              <Input
                label="Service Charge % (Optional)"
                type="number"
                value={serviceChargePct}
                onChange={(e) => setServiceChargePct(e.target.value)}
              />
              <Input
                label="Invoice Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Dining notes / KOT ref"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Live Indian GST Summary & Action Triggers */}
      <div>
        <Card className="glass-surface sticky top-20">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ReceiptIndianRupee className="h-4 w-4 text-[#6F4E37]" />
                Live Tax Computation
              </CardTitle>
              <Badge variant={previewTotals.supplyType === 'inter_state' ? 'warning' : 'forest'}>
                {previewTotals.supplyType === 'inter_state' ? 'IGST' : 'CGST + SGST'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="opacity-75">Document Classification</span>
                <span className="font-semibold uppercase">
                  {previewTotals.invoiceType.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-75">Gross Subtotal</span>
                <span>{formatPaiseINR(previewTotals.subtotalPaise)}</span>
              </div>
              {previewTotals.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount (Pre-Tax)</span>
                  <span>-{formatPaiseINR(previewTotals.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between font-medium">
                <span>Total Taxable Value</span>
                <span>{formatPaiseINR(previewTotals.taxableValuePaise)}</span>
              </div>
              {previewTotals.tableChargePaise > 0 && (
                <div className="flex justify-between opacity-80">
                  <span>Table Charge (SAC 996332)</span>
                  <span>
                    {formatPaiseINR(previewTotals.tableChargePaise)} (+
                    {formatPaiseINR(previewTotals.tableGstPaise)} tax)
                  </span>
                </div>
              )}
              {previewTotals.supplyType === 'inter_state' ? (
                <div className="flex justify-between">
                  <span>IGST Output</span>
                  <span>{formatPaiseINR(previewTotals.igstPaise)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>CGST Output</span>
                    <span>{formatPaiseINR(previewTotals.cgstPaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST Output</span>
                    <span>{formatPaiseINR(previewTotals.sgstPaise)}</span>
                  </div>
                </>
              )}
              {previewTotals.serviceChargePaise > 0 && (
                <div className="flex justify-between">
                  <span>Service Charge</span>
                  <span>{formatPaiseINR(previewTotals.serviceChargePaise)}</span>
                </div>
              )}
              <div className="flex justify-between opacity-75">
                <span>Round Off</span>
                <span>{formatPaiseINR(previewTotals.roundOffPaise)}</span>
              </div>
              <div className="pt-2 border-t border-black/10 dark:border-white/10 flex justify-between text-base font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                <span>Grand Total</span>
                <span>{formatPaiseINR(previewTotals.grandTotalPaise)}</span>
              </div>
            </div>

            {previewTotals.warnings.length > 0 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
                {previewTotals.warnings.slice(0, 2).map((w) => (
                  <p key={w}>• {w}</p>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-2">
              <Button
                className="w-full"
                variant="secondary"
                onClick={() => void handleSubmit('draft')}
                leftIcon={<FileText className="h-4 w-4" />}
              >
                Save Draft Bill
              </Button>
              {actorMode === 'staff' && (
                <Button
                  className="w-full"
                  variant="primary"
                  onClick={() => void handleSubmit('review')}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Submit for Owner Approval
                </Button>
              )}
              {canDirectIssue && (
                <Button
                  className="w-full"
                  variant="primary"
                  onClick={() => void handleSubmit('issue')}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Finalize & Issue GST Invoice
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
