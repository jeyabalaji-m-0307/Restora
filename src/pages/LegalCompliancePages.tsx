/**
 * ============================================================================
 * RESTORA INDIAN LEGAL, PRIVACY & COMPLIANCE PAGES
 * (src/pages/LegalCompliancePages.tsx)
 * ============================================================================
 * Routes:
 *   /legal/privacy              (DPDP Act 2023 + Consent & Data Rights)
 *   /legal/terms                (IT Act, Consumer Protection & FSSAI Terms)
 *   /legal/cancellation-refund  (GST Invoicing & Razorpay Refund Policy)
 * ============================================================================
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileCheck2, Scale, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSwitch,
} from '../components/crystal';
import { useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { livePlatformService } from '../services/livePlatformService';

const LegalNoticeBanner: React.FC = () => (
  <GlassCard variant="lavender" className="p-4 flex items-start gap-3 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
    <ShieldAlert className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
    <p className="leading-relaxed">
      <strong>Commercial Compliance Review Notice:</strong> These policy templates document RESTORA&apos;s
      technical safeguards for the Digital Personal Data Protection (DPDP) Act 2023, Information Technology Act,
      Consumer Protection norms, RBI/Razorpay payment flows, and GST/FSSAI disclosures. Before commercial launch,
      the operating legal entity must have these documents reviewed and approved by qualified Indian legal counsel
      and registered grievance officer details finalized.
    </p>
  </GlassCard>
);

export const PrivacyPolicyPage: React.FC = () => {
  const { isAuthenticated, profile } = useAuth();
  const { toast } = useToast();
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);

  const handleSaveConsent = async () => {
    if (!isAuthenticated || !profile?.id) {
      toast({
        title: 'Sign in required',
        description: 'Sign in to persist your DPDP consent preferences in Supabase.',
        variant: 'info',
      });
      return;
    }
    setSavingConsent(true);
    const res = await livePlatformService.saveCustomerPreferences(profile.id, {
      dpdp_consent_analytics: analyticsConsent,
      dpdp_consent_marketing: marketingConsent,
    });
    setSavingConsent(false);
    if (res.error) {
      toast({ title: 'Could not save preferences', description: res.error, variant: 'error' });
      return;
    }
    toast({ title: 'DPDP consent preferences saved to Supabase', variant: 'success' });
  };

  return (
    <div className="pt-28 pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          RESTORA Trust &amp; DPDP Act 2023 Compliance
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
          Privacy Policy &amp; Data Rights (India)
        </h1>
      </div>

      <LegalNoticeBanner />

      <GlassCard variant="strong" className="p-6 sm:p-8 space-y-5 text-sm text-[var(--role-text)] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold">1. Purpose &amp; Scope of Collection</h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            RESTORA collects only the personal data necessary to fulfill hospitality discovery, table reservations,
            contactless table QR orders, customer notifications, and Razorpay GST settlement: Full Name, Email Address,
            normalized Indian Mobile Number (+91), dietary/seating preferences, saved addresses, and GST invoice metadata.
            Raw payment card numbers, CVVs, or UPI PINs are never stored by RESTORA.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-extrabold">2. Security Safeguards &amp; Access Controls</h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Customer and hospitality operational records are isolated in Supabase PostgreSQL behind Row Level Security
            (RLS), authenticated Supabase Auth JWTs, HTTPS transport encryption, and server-side webhook/HMAC signature
            verification. Service-role credentials remain strictly server-side inside Supabase Edge Functions.
          </p>
        </section>

        <section className="space-y-3 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
          <h2 className="text-lg font-extrabold">3. Consent &amp; Cookie Controls</h2>
          <LiquidGlassSwitch
            checked={analyticsConsent}
            onChange={setAnalyticsConsent}
            label="Essential &amp; Hospitality Performance Analytics"
            description="Helps venues size table capacity and seating preferences."
          />
          <LiquidGlassSwitch
            checked={marketingConsent}
            onChange={setMarketingConsent}
            label="Promotional Offers &amp; Culinary Dispatch"
            description="Opt in to seasonal tasting menus and verified restaurant privileges."
          />
          <div className="flex flex-wrap gap-2.5 pt-2">
            <CrystalPrimaryButton size="sm" isLoading={savingConsent} onClick={handleSaveConsent}>
              Save Consent Preferences
            </CrystalPrimaryButton>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={async () => {
                const res = await livePlatformService.exportCustomerData();
                if (res.error || !res.data) {
                  toast({ title: 'Sign in required for export', description: res.error ?? undefined, variant: 'info' });
                  return;
                }
                const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `restora-dpdp-export-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                toast({ title: 'Personal data archive downloaded', variant: 'success' });
              }}
            >
              Export My Data (JSON)
            </CrystalSecondaryButton>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={async () => {
                const res = await livePlatformService.requestCustomerDeletion(
                  'Requested via RESTORA Privacy Policy DPDP portal.'
                );
                if (res.error) {
                  toast({ title: 'Sign in required for erasure request', description: res.error, variant: 'info' });
                  return;
                }
                toast({ title: 'DPDP Deletion Request Submitted', description: res.note ?? undefined, variant: 'info' });
              }}
            >
              Request Data Deletion
            </CrystalSecondaryButton>
          </div>
        </section>
      </GlassCard>
    </div>
  );
};

export const TermsConditionsPage: React.FC = () => (
  <div className="pt-28 pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
        <Scale className="h-3.5 w-3.5" />
        Information Technology Act &amp; Consumer Protection Disclosures
      </p>
      <h1 className="text-3xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
        Terms &amp; Conditions
      </h1>
    </div>

    <LegalNoticeBanner />

    <GlassCard variant="strong" className="p-6 sm:p-8 space-y-5 text-xs text-[var(--role-text-muted)] leading-relaxed">
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          1. Marketplace Intermediary Role &amp; Partner Restaurants
        </h2>
        <p>
          RESTORA operates as a hospitality technology marketplace enabling discovery, table reservations, QR
          digital ordering, and settlement coordination across independent hotels and restaurants throughout India.
          RESTORA does not own or represent third-party hotel chains unless explicitly stated as the operating entity.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          2. FSSAI Verification &amp; Food Safety Responsibility
        </h2>
        <p>
          Every onboarded restaurant must maintain an active 14-digit FSSAI registration/license and comply with
          Food Safety and Standards Authority of India hygiene, allergen disclosure, and vegetarian/non-vegetarian
          classification guidelines. Menu prices and GSTIN disclosures are published per verified restaurant profile.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          3. QR Session &amp; Fair Usage
        </h2>
        <p>
          Unique table QR tokens authorize menu browsing and table-scoped ordering strictly for the assigned dining
          table. RESTORA validates QR tokens server-side and may deactivate compromised or expired table tokens.
        </p>
      </section>
      <div className="pt-2">
        <Link to="/legal/cancellation-refund" className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
          View Cancellation, Refund &amp; GST Invoicing Policy →
        </Link>
      </div>
    </GlassCard>
  </div>
);

export const CancellationRefundPolicyPage: React.FC = () => (
  <div className="pt-28 pb-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
        <FileCheck2 className="h-3.5 w-3.5" />
        INR Payments, GST &amp; Razorpay Settlement Rules
      </p>
      <h1 className="text-3xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
        Cancellation &amp; Refund Policy
      </h1>
    </div>

    <LegalNoticeBanner />

    <GlassCard variant="strong" className="p-6 sm:p-8 space-y-5 text-xs text-[var(--role-text-muted)] leading-relaxed">
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          1. Table Reservations &amp; Pre-Paid Deposits
        </h2>
        <p>
          Standard table bookings cancelled at least 2 hours prior to the reserved slot qualify for full deposit
          refund where a cover charge was collected online. Approved refunds are initiated back to the original UPI,
          card, or netbanking source via Razorpay and typically settle within 5–7 business days per RBI banking norms.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          2. Active Kitchen Orders (KOT Sent)
        </h2>
        <p>
          Once a floor captain accepts a QR/table order and issues a Kitchen Order Ticket (KOT), food preparation
          begins immediately. Cancellations after KOT dispatch are subject to restaurant approval or partial/full
          adjustment if dishes have already entered preparation.
        </p>
      </section>
      <section className="space-y-1.5">
        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          3. Indian GST &amp; Tax Invoices
        </h2>
        <p>
          All INR payments separate applicable CGST and SGST (typically 2.5% + 2.5% on non-specified restaurant dining
          services) or IGST as configured on the verified partner restaurant profile, with invoice numbers retained for
          statutory tax reconciliation even if personal marketing preferences are deleted.
        </p>
      </section>
    </GlassCard>
  </div>
);
