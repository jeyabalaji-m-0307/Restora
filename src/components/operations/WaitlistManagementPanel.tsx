import React from 'react';
import { Bell, CheckCircle2, Clock, FastForward, Users, XCircle } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassStatCard,
} from '../crystal';
import { useToast } from '../ui';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';

export const WaitlistManagementPanel: React.FC = () => {
  const { toast } = useToast();
  const { waitlistEntries, advanceWaitlistStatus, cancelWaitlistEntry } = useRestoraEcosystem();

  const activeCount = waitlistEntries.filter(
    (w) => w.status === 'joined' || w.status === 'waiting' || w.status === 'almost_ready'
  ).length;
  const readyCount = waitlistEntries.filter((w) => w.status === 'table_available').length;
  const totalWaitingGuests = waitlistEntries
    .filter((w) => w.status !== 'cancelled' && w.status !== 'table_available')
    .reduce((sum, w) => sum + w.partySize, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Host Desk Operations
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Smart Waitlist Queue Control
          </h2>
        </div>
        <span className="px-3 py-1 rounded-xl bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
          Shared Frontend Queue State
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassStatCard
          label="Parties in Queue"
          value={String(activeCount)}
          sublabel="Joined, Waiting & Almost Ready"
          icon={<Clock className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="Waiting Guests"
          value={String(totalWaitingGuests)}
          sublabel="Total covers awaiting tables"
          icon={<Users className="h-5 w-5" />}
          accent="lavender"
        />
        <GlassStatCard
          label="Tables Ready"
          value={String(readyCount)}
          sublabel="Notified for immediate seating"
          icon={<Bell className="h-5 w-5" />}
          accent="silver"
        />
      </div>

      <div className="space-y-3">
        {waitlistEntries.map((entry) => {
          const isTerminal =
            entry.status === 'table_available' || entry.status === 'cancelled';
          return (
            <GlassCard
              key={entry.id}
              variant="strong"
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      entry.status === 'table_available'
                        ? 'bg-emerald-600 text-white'
                        : entry.status === 'cancelled'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-[#6F4E37] text-white'
                    }`}
                  >
                    {entry.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
                    {entry.queuePosition > 0 ? `Queue #${entry.queuePosition}` : 'Called'}
                  </span>
                  <span className="text-xs text-[var(--role-text-muted)]">
                    · Joined {entry.joinedAt}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {entry.guestName}{' '}
                  <span className="text-xs font-semibold text-[var(--role-text-muted)]">
                    ({entry.partySize} guests · {entry.preferredSeating})
                  </span>
                </h3>
                <p className="text-xs text-[var(--role-text-muted)]">
                  {entry.restaurantName} · {entry.guestPhone}
                  {entry.notes ? ` · "${entry.notes}"` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isTerminal ? (
                  <>
                    <CrystalSecondaryButton
                      size="sm"
                      onClick={() => {
                        cancelWaitlistEntry(entry.id);
                        toast({
                          title: `${entry.guestName} removed from waitlist`,
                          variant: 'info',
                        });
                      }}
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                    >
                      Cancel
                    </CrystalSecondaryButton>
                    <CrystalPrimaryButton
                      size="sm"
                      onClick={() => {
                        const next = advanceWaitlistStatus(entry.id);
                        if (next) {
                          toast({
                            title: `${next.guestName} → ${next.status.replace('_', ' ')}`,
                            description:
                              next.status === 'table_available'
                                ? 'Simulated table-ready alert pushed to customer dashboard.'
                                : `Estimated wait updated to ${next.estimatedWaitMinutes} mins.`,
                            variant: 'success',
                          });
                        }
                      }}
                      leftIcon={<FastForward className="h-3.5 w-3.5" />}
                    >
                      {entry.status === 'almost_ready'
                        ? 'Notify Table Ready'
                        : 'Advance Queue'}
                    </CrystalPrimaryButton>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--role-text-muted)]">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    {entry.status === 'table_available' ? 'Guest Notified' : 'Cancelled'}
                  </span>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
};
