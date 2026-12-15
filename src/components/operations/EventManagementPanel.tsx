import React from 'react';
import { Calendar, CheckCircle2, PartyPopper, Users, XCircle } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassStatCard,
} from '../crystal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';

export const EventManagementPanel: React.FC = () => {
  const { toast } = useToast();
  const { eventBookings, updateEventBookingStatus } = useRestoraEcosystem();

  const pendingCount = eventBookings.filter((e) => e.status === 'pending').length;
  const confirmedCount = eventBookings.filter((e) => e.status === 'confirmed').length;
  const pipelineValue = eventBookings
    .filter((e) => e.status !== 'cancelled')
    .reduce((sum, e) => sum + e.estimatedPackageInr, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
          Hospitality Events &amp; Private Salons
        </p>
        <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          Private Dining &amp; Celebration Inquiries
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassStatCard
          label="Pending Approvals"
          value={String(pendingCount)}
          sublabel="Awaiting venue confirmation"
          icon={<PartyPopper className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Confirmed Events"
          value={String(confirmedCount)}
          sublabel="Scheduled private salons"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Estimated Pipeline"
          value={formatINR(pipelineValue)}
          sublabel="Demo private dining value"
          icon={<Users className="h-5 w-5" />}
          accent="silver"
        />
      </div>

      <div className="space-y-3.5">
        {eventBookings.map((ev) => (
          <GlassCard
            key={ev.id}
            variant="strong"
            className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                  {ev.referenceCode}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    ev.status === 'confirmed'
                      ? 'bg-emerald-600 text-white'
                      : ev.status === 'completed'
                      ? 'bg-[#6F4E37] text-white'
                      : ev.status === 'cancelled'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-[#E6E0F0] dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                  }`}
                >
                  {ev.status}
                </span>
                <span className="text-xs font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                  {formatINR(ev.estimatedPackageInr)}
                </span>
              </div>

              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {ev.occasion} · {ev.guestName} ({ev.guestCount} guests)
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                <Calendar className="inline h-3.5 w-3.5 mr-1" />
                {ev.date} at {ev.time} · {ev.seatingPreference} · {ev.decorationPreference}
              </p>
              <p className="text-xs text-[var(--role-text-muted)] italic">
                &ldquo;{ev.specialRequirements}&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {ev.status === 'pending' && (
                <>
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={() => {
                      updateEventBookingStatus(ev.id, 'cancelled');
                      toast({ title: `${ev.referenceCode} marked Cancelled`, variant: 'info' });
                    }}
                    leftIcon={<XCircle className="h-3.5 w-3.5" />}
                  >
                    Decline
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton
                    size="sm"
                    onClick={() => {
                      updateEventBookingStatus(ev.id, 'confirmed');
                      toast({
                        title: `${ev.referenceCode} Confirmed`,
                        description: `${ev.occasion} locked for ${ev.date}.`,
                        variant: 'success',
                      });
                    }}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    Confirm Event
                  </CrystalPrimaryButton>
                </>
              )}
              {ev.status === 'confirmed' && (
                <CrystalPrimaryButton
                  size="sm"
                  onClick={() => {
                    updateEventBookingStatus(ev.id, 'completed');
                    toast({ title: `${ev.referenceCode} Completed`, variant: 'success' });
                  }}
                >
                  Mark Completed
                </CrystalPrimaryButton>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
