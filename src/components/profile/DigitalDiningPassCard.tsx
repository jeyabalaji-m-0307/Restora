import React, { useState } from 'react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { LiquidGlassCard } from '../crystal';
import {
  getMembershipTierDefinition,
  MEMBERSHIP_BENEFITS_DISCLAIMER,
  type MembershipTier,
} from '../../services/ecosystem/ecosystemRules';
import { useToast } from '../ui';

const PASS_GRADIENTS: Record<MembershipTier, string> = {
  Explorer: 'from-[#443C36] via-[#6F5C4E] to-[#2F2823]',
  Silver: 'from-[#5A606B] via-[#838A96] to-[#3E434C]',
  Gold: 'from-[#3B281B] via-[#6F4E37] to-[#4A3323]',
  Platinum: 'from-[#302B42] via-[#5B5175] to-[#221E30]',
  'RESTORA Black': 'from-[#100E0D] via-[#261F1A] to-[#0B0908]',
};

export interface DigitalDiningPassCardProps {
  customerName: string;
  customerId: string;
  profileImage: string | null;
  membershipTier: MembershipTier;
  availablePoints: number;
  lifetimeEarnedPoints: number;
  joinedDate: string;
}

export const DigitalDiningPassCard: React.FC<DigitalDiningPassCardProps> = ({
  customerName,
  customerId,
  profileImage,
  membershipTier,
  availablePoints,
  lifetimeEarnedPoints,
  joinedDate,
}) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const tierDef = getMembershipTierDefinition(membershipTier);
  const initials = customerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handleCopyMemberId = async () => {
    if (!navigator.clipboard) {
      toast({
        title: 'Clipboard unavailable',
        description: 'Copy your Member ID manually from the card.',
        variant: 'error',
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(customerId);
      setCopied(true);
      toast({
        title: 'Member ID Copied',
        description: customerId,
        variant: 'info',
      });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({
        title: 'Unable to copy Member ID',
        description: 'Clipboard access was denied by your browser.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-5" data-testid="digital-dining-pass-panel">
      {/* Main Luxury Liquid Glass Digital Pass */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`relative overflow-hidden rounded-[30px] p-6 sm:p-8 bg-gradient-to-br ${PASS_GRADIENTS[membershipTier]} text-white border border-white/25 shadow-2xl`}
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#E6E0F0]/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Identity & Tier Metadata */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6E0F0]">
                <Crown className="h-3.5 w-3.5" />
                <span>RESTORA Digital Dining Pass</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-white/14 border border-white/25 text-[11px] font-extrabold">
                {membershipTier}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={customerName}
                  className="h-14 w-14 rounded-2xl object-cover border-2 border-white/35 shadow-md"
                />
              ) : (
                <div className="h-14 w-14 rounded-2xl bg-white/18 border border-white/30 flex items-center justify-center text-lg font-extrabold text-white shadow-inner">
                  {initials || 'RS'}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-white/70 font-semibold">
                  Member Name (Demo Profile)
                </p>
                <h3 className="text-2xl font-extrabold tracking-tight truncate">
                  {customerName}
                </h3>
                <p className="text-xs text-[#E6E0F0]/85">
                  Member since {joinedDate} · {tierDef.multiplier}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                  Demo Member ID
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold">{customerId}</span>
                  <button
                    type="button"
                    onClick={handleCopyMemberId}
                    aria-label="Copy demo membership identifier"
                    className="p-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                  Reward Balance
                </p>
                <p className="text-lg font-extrabold mt-0.5">
                  {availablePoints.toLocaleString('en-IN')} pts
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                  Lifetime Points
                </p>
                <p className="text-lg font-extrabold mt-0.5">
                  {lifetimeEarnedPoints.toLocaleString('en-IN')} pts
                </p>
              </div>
            </div>
          </div>

          {/* Right QR Representation + Explicit Demo Label */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-3">
            <div className="rounded-3xl bg-white p-4 shadow-xl border border-white/60">
              <QRCodeSVG
                value={`RESTORA-DEMO-PASS|ID:${customerId}|TIER:${membershipTier}|PTS:${availablePoints}|NON-TRANSACTIONAL`}
                size={156}
                fgColor="#2C1E15"
                bgColor="#FFFFFF"
                level="M"
              />
            </div>
            <div className="text-center space-y-1">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FCE8BF]">
                <QrCode className="h-3.5 w-3.5" />
                <span>Demo QR Code — Preview Only</span>
              </p>
              <p className="text-[11px] text-white/75 max-w-[240px]">
                Illustrative QR representation. Not valid for real venue entry or payment.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Explicit Demo QR Disclaimer Banner */}
      <div
        className="rounded-2xl p-4 bg-amber-500/10 border border-amber-600/25 flex items-start gap-3 text-xs text-[#4A3323] dark:text-[#F4E7C8]"
        data-testid="dining-pass-qr-disclaimer"
      >
        <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Demo QR Code Notice:</strong> This Digital Dining Pass and QR code are
          illustrative frontend previews generated from your local demo profile. This code is{' '}
          <strong>not a valid venue entry pass, reservation ticket, or payment credential</strong>.
        </p>
      </div>

      {/* Synced Eligible Tier Benefits */}
      <LiquidGlassCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
            <Award className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Eligible {membershipTier} Pass Benefits (Illustrative)</span>
          </h4>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Synced with Membership Tier</span>
          </span>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {tierDef.benefits.map((perk) => (
            <li
              key={perk}
              className="rounded-2xl p-3.5 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 text-xs text-[#2C1E15] dark:text-[#F4F1F8] flex items-start gap-2.5"
            >
              <CheckCircle2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <p className="text-[11px] text-[var(--role-text-muted)]">
          {MEMBERSHIP_BENEFITS_DISCLAIMER}
        </p>
      </LiquidGlassCard>
    </div>
  );
};
