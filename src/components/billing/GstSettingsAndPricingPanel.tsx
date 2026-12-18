import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Table2,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from '../ui';
import { useGstBilling } from '../../hooks/useGstBilling';
import {
  formatPaiseINR,
  getGstComplianceWarnings,
  INDIA_STATES_GST,
  inrToPaise,
  validateGstin,
  type BusinessCategory,
  type BusinessGstSettings,
  type GstRegistrationStatus,
  type TaxClassification,
} from '../../services/gst/gstCalculator';

export interface GstSettingsAndPricingPanelProps {
  restaurantId: string;
}

export const GstSettingsAndPricingPanel: React.FC<GstSettingsAndPricingPanelProps> = ({
  restaurantId,
}) => {
  const { toast } = useToast();
  const showToast = (title: string, variant: 'success' | 'error' | 'warning' | 'info' = 'info') =>
    toast({ title, variant });
  const {
    getSettingsForRestaurant,
    saveGstSettings,
    sampleMenuItems,
    sampleTables,
    showSampleData,
    setShowSampleData,
    updateSampleMenuItem,
    updateSampleTable,
    resetSampleAccountingData,
    removeAllSampleData,
  } = useGstBilling();

  const savedSettings = getSettingsForRestaurant(restaurantId);
  const [form, setForm] = useState<BusinessGstSettings>(savedSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(savedSettings);
  }, [savedSettings]);

  const gstinCheck = form.gstin ? validateGstin(form.gstin) : null;
  const warnings = getGstComplianceWarnings(form);

  const handleSaveGstSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.gst_registration_status === 'registered_regular' && form.gstin) {
      const v = validateGstin(form.gstin);
      if (!v.valid) {
        showToast(v.error || 'Enter a valid 15-character GSTIN.', 'error');
        return;
      }
    }
    setSaving(true);
    const res = await saveGstSettings(form);
    setSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to save GST settings.', 'error');
      return;
    }
    showToast('Saved Indian GST & invoice configuration.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Sample vs Production Isolation Bar */}
      <Card className="glass-surface border-[#6F4E37]/20">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Sample Data vs Production Isolation Control
            </p>
            <p className="text-xs opacity-80">
              Demonstration menu items, tables, and sample invoices are isolated with{' '}
              <code className="px-1 rounded bg-black/5">is_sample=true</code>. Removing or resetting sample data never alters real records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={showSampleData ? 'primary' : 'secondary'}
              onClick={() => setShowSampleData(!showSampleData)}
            >
              {showSampleData ? 'SAMPLE DATA: Visible' : 'SAMPLE DATA: Hidden'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void resetSampleAccountingData().then(() =>
                  showToast('Restored clean SAMPLE dataset.', 'success')
                );
              }}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Reset SAMPLE
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void removeAllSampleData().then(() =>
                  showToast('Cleared SAMPLE billing records while keeping real data safe.', 'success')
                );
              }}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Hide &amp; Clear SAMPLE
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Compliance Warnings Banner */}
      {warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-1.5 text-xs text-amber-950 dark:text-amber-200">
          <p className="font-bold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            GST Compliance Verification Advisories
          </p>
          {warnings.map((w) => (
            <p key={w} className="pl-6 opacity-90">
              • {w}
            </p>
          ))}
        </div>
      )}

      {/* Business GST & Sequential Invoice Config Form */}
      <Card className="glass-surface">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#6F4E37]" />
              Business Indian GST, Numbering Series &amp; Banking Configuration
            </CardTitle>
            <Badge variant={form.is_gst_verified ? 'forest' : 'warning'}>
              {form.is_gst_verified ? 'OWNER VERIFIED' : 'UNVERIFIED GST CONFIG'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveGstSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label="Legal Business Name"
                value={form.legal_business_name}
                onChange={(e) => setForm({ ...form, legal_business_name: e.target.value })}
              />
              <Input
                label="Trade / Restaurant Name"
                value={form.trade_name}
                onChange={(e) => setForm({ ...form, trade_name: e.target.value })}
              />
              <div>
                <Input
                  label="GSTIN (15-Char Indian GSTIN — Never Auto-Fabricated)"
                  value={form.gstin || ''}
                  onChange={(e) =>
                    setForm({ ...form, gstin: e.target.value.toUpperCase() || null })
                  }
                  placeholder="Enter your real business GSTIN"
                />
                {gstinCheck && (
                  <p
                    className={`text-[11px] mt-1 ${
                      gstinCheck.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                    }`}
                  >
                    {gstinCheck.valid
                      ? `${gstinCheck.stateName} (${gstinCheck.stateCode}) · ${gstinCheck.note}`
                      : gstinCheck.error}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">
                  GST Registration Status
                </label>
                <select
                  value={form.gst_registration_status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gst_registration_status: e.target.value as GstRegistrationStatus,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs"
                >
                  <option value="registered_regular">Regular GST Registered (Tax Invoice)</option>
                  <option value="composition">Composition Scheme (Bill of Supply)</option>
                  <option value="unregistered">Unregistered Supplier (Bill of Supply)</option>
                  <option value="pending_verification">Pending Verification</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">
                  Hospitality Category
                </label>
                <select
                  value={form.business_category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      business_category: e.target.value as BusinessCategory,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs"
                >
                  <option value="restaurant_stand_alone">Standalone Restaurant (5% Std)</option>
                  <option value="hotel_specified_premises">Hotel Specified Premises (18%)</option>
                  <option value="hotel_standard_premises">Hotel Standard Premises</option>
                  <option value="catering">Outdoor Catering</option>
                  <option value="cloud_kitchen">Cloud Kitchen</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 opacity-80">
                  Registered State &amp; Code
                </label>
                <select
                  value={form.state_code}
                  onChange={(e) => {
                    const st = INDIA_STATES_GST.find((s) => s.code === e.target.value);
                    setForm({
                      ...form,
                      state_code: e.target.value,
                      state: st?.name || form.state,
                    });
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs"
                >
                  {INDIA_STATES_GST.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Registered Business Address"
                value={form.registered_address}
                onChange={(e) => setForm({ ...form, registered_address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <Input
                label="Invoice Prefix"
                value={form.invoice_prefix}
                onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value.toUpperCase() })}
              />
              <Input
                label="Financial Year"
                value={form.financial_year}
                onChange={(e) => setForm({ ...form, financial_year: e.target.value })}
              />
              <Input
                label="Next Invoice Seq"
                type="number"
                value={String(form.next_invoice_seq)}
                onChange={(e) =>
                  setForm({ ...form, next_invoice_seq: Math.max(1, Number(e.target.value) || 1) })
                }
              />
              <Input
                label="Default CGST %"
                type="number"
                step="0.5"
                value={String(form.default_cgst_rate)}
                onChange={(e) => {
                  const cgst = Math.max(0, Number(e.target.value) || 0);
                  setForm({
                    ...form,
                    default_cgst_rate: cgst,
                    default_sgst_rate: cgst,
                    default_igst_rate: cgst * 2,
                  });
                }}
              />
              <Input
                label="Default SGST %"
                type="number"
                step="0.5"
                value={String(form.default_sgst_rate)}
                onChange={(e) =>
                  setForm({ ...form, default_sgst_rate: Math.max(0, Number(e.target.value) || 0) })
                }
              />
              <Input
                label="Default IGST %"
                type="number"
                step="0.5"
                value={String(form.default_igst_rate)}
                onChange={(e) =>
                  setForm({ ...form, default_igst_rate: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Input
                label="Bank Name"
                value={form.bank_name || ''}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value || null })}
              />
              <Input
                label="Bank IFSC"
                value={form.bank_ifsc || ''}
                onChange={(e) => setForm({ ...form, bank_ifsc: e.target.value.toUpperCase() || null })}
              />
              <Input
                label="UPI VPA for Invoice QR"
                value={form.upi_vpa || ''}
                onChange={(e) => setForm({ ...form, upi_vpa: e.target.value || null })}
                placeholder="merchant@bankupi"
              />
              <Input
                label="Authorised Signatory Title"
                value={form.authorized_signatory || ''}
                onChange={(e) => setForm({ ...form, authorized_signatory: e.target.value || null })}
              />
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_gst_verified}
                  onChange={(e) => setForm({ ...form, is_gst_verified: e.target.checked })}
                />
                <span>Owner confirms GST details are verified against business certificate</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.require_owner_approval_before_issue}
                  onChange={(e) =>
                    setForm({ ...form, require_owner_approval_before_issue: e.target.checked })
                  }
                />
                <span>Require Owner approval before Staff can finalize Tax Invoices</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.reverse_charge_applicable}
                  onChange={(e) =>
                    setForm({ ...form, reverse_charge_applicable: e.target.checked })
                  }
                />
                <span>Reverse Charge Applicable</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.e_invoice_enabled}
                  onChange={(e) => setForm({ ...form, e_invoice_enabled: e.target.checked })}
                />
                <span>E-Invoice / E-Way Readiness Flag (IRP external credentials required)</span>
              </label>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                isLoading={saving}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Save Business GST Configuration
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Food & Menu Item GST Pricing Config (12 SAMPLE items editable live) */}
      <Card className="glass-surface">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Utensils className="h-4 w-4 text-[#6F4E37]" />
            Food &amp; Menu Item Tax Slabs, HSN/SAC &amp; Inclusive Pricing (12 SAMPLE Items)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                  <th className="py-2 pr-3">Menu Item</th>
                  <th className="py-2 px-2">HSN/SAC</th>
                  <th className="py-2 px-2">Price (₹)</th>
                  <th className="py-2 px-2">GST %</th>
                  <th className="py-2 px-2">Classification</th>
                  <th className="py-2 px-2">Mode</th>
                  <th className="py-2 px-2">Discountable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 dark:divide-white/10">
                {sampleMenuItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 pr-3 font-medium">
                      {item.name} <Badge variant="warning">SAMPLE</Badge>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        value={item.hsn_sac}
                        onChange={(e) =>
                          void updateSampleMenuItem(item.id, { hsn_sac: e.target.value })
                        }
                        className="w-20 px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-transparent font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={item.priceInr}
                        onChange={(e) =>
                          void updateSampleMenuItem(item.id, {
                            priceInr: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-transparent text-right"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={item.gst_rate}
                        onChange={(e) =>
                          void updateSampleMenuItem(item.id, { gst_rate: Number(e.target.value) })
                        }
                        className="px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-[#1E1A17]"
                      >
                        <option value={0}>0%</option>
                        <option value={5}>5%</option>
                        <option value={12}>12%</option>
                        <option value={18}>18%</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={item.tax_classification}
                        onChange={(e) =>
                          void updateSampleMenuItem(item.id, {
                            tax_classification: e.target.value as TaxClassification,
                          })
                        }
                        className="px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-[#1E1A17]"
                      >
                        <option value="taxable_restaurant">Restaurant Supply</option>
                        <option value="taxable_12">Taxable 12%</option>
                        <option value="taxable_18">Taxable 18%</option>
                        <option value="exempt">Exempt</option>
                        <option value="nil_rated">Nil Rated</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() =>
                          void updateSampleMenuItem(item.id, {
                            is_tax_inclusive: !item.is_tax_inclusive,
                          })
                        }
                        className="px-2 py-1 rounded border border-black/15 dark:border-white/15 cursor-pointer"
                      >
                        {item.is_tax_inclusive ? 'Inclusive' : 'Exclusive'}
                      </button>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={item.discount_eligible}
                        onChange={(e) =>
                          void updateSampleMenuItem(item.id, { discount_eligible: e.target.checked })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Smart Table Pricing & Reservation Charge Config (8 SAMPLE tables) */}
      <Card className="glass-surface">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Table2 className="h-4 w-4 text-[#6F4E37]" />
            Smart Table Reservation Pricing &amp; Distinct Service Tax (8 SAMPLE Tables · SAC 996332)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/10 dark:border-white/10 opacity-75">
                  <th className="py-2 pr-3">Table</th>
                  <th className="py-2 px-2">Seats</th>
                  <th className="py-2 px-2">Environment</th>
                  <th className="py-2 px-2">Reservation Charge (₹)</th>
                  <th className="py-2 px-2">Min Spend (₹)</th>
                  <th className="py-2 px-2">SAC</th>
                  <th className="py-2 px-2">Table Tax %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 dark:divide-white/10">
                {sampleTables.map((tbl) => (
                  <tr key={tbl.id}>
                    <td className="py-2 pr-3 font-medium">
                      {tbl.table_number} · {tbl.label.replace(' [SAMPLE]', '')}{' '}
                      <Badge variant="warning">SAMPLE</Badge>
                    </td>
                    <td className="py-2 px-2">{tbl.capacity}</td>
                    <td className="py-2 px-2 capitalize">{tbl.indoor_outdoor.replace('_', ' ')}</td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        value={Math.round(tbl.reservation_charge_cents / 100)}
                        onChange={(e) =>
                          void updateSampleTable(tbl.id, {
                            reservation_charge_cents: inrToPaise(
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="w-24 px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-transparent text-right"
                      />
                    </td>
                    <td className="py-2 px-2">
                      {formatPaiseINR(tbl.minimum_spend_cents)}
                    </td>
                    <td className="py-2 px-2 font-mono">{tbl.charge_sac_code}</td>
                    <td className="py-2 px-2">
                      <select
                        value={tbl.charge_gst_rate}
                        onChange={(e) =>
                          void updateSampleTable(tbl.id, {
                            charge_gst_rate: Number(e.target.value),
                          })
                        }
                        className="px-2 py-1 rounded border border-black/15 dark:border-white/15 bg-white dark:bg-[#1E1A17]"
                      >
                        <option value={0}>0%</option>
                        <option value={5}>5%</option>
                        <option value={12}>12%</option>
                        <option value={18}>18%</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
