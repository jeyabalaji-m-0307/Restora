import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FastForward,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassSelect,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { useAuth } from '../../hooks/useAuth';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import type { WaitlistStatus } from '../../services/ecosystem/ecosystemRules';

const ALTERNATIVE_TIME_OPTIONS = ['18:30', '19:30', '20:30', '21:15', '22:00'];

const WAITLIST_STAGES: { status: WaitlistStatus; label: string }[] = [
  { status: 'joined', label: 'Joined' },
  { status: 'waiting', label: 'Waiting' },
  { status: 'almost_ready', label: 'Almost Ready' },
  { status: 'table_available', label: 'Table Available' },
];

const SEATING_OPTIONS = [
  { value: 'Lakeview Window', label: 'Lakeview Window' },
  { value: 'Rooftop Terrace', label: 'Rooftop Terrace' },
  { value: 'Garden Courtyard', label: 'Garden Courtyard' },
  { value: 'AC Dining Hall', label: 'AC Dining Hall' },
  { value: 'First Available Table', label: 'First Available Table' },
];

function stageIndex(status: WaitlistStatus): number {
  const idx = WAITLIST_STAGES.findIndex((s) => s.status === status);
  return idx === -1 ? 0 : idx;
}

export const WaitlistPage: React.FC = () => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { restaurants } = useLiveCatalog();
  const { pushNotification } = useOrderTracking();
  const { waitlistEntries, joinWaitlist, advanceWaitlistStatus, cancelWaitlistEntry } =
    useRestoraEcosystem();
  const demoAllowed = isDemoModeEnabled();

  const [restaurantId, setRestaurantId] = useState(restaurants[0]?.id ?? '');
  const [partySize, setPartySize] = useState('4');
  const [preferredSeating, setPreferredSeating] = useState('Lakeview Window');
  const [alternativeTimes, setAlternativeTimes] = useState<string[]>(['19:30', '21:15']);
  const [guestName, setGuestName] = useState(
    profile?.full_name ?? (demoAllowed ? 'Ananya Sharma' : '')
  );
  const [guestPhone, setGuestPhone] = useState(
    profile?.phone ?? (demoAllowed ? '+91 98204 11220' : '')
  );
  const [notes, setNotes] = useState('');

  const toggleAlternativeTime = (slot: string) => {
    setAlternativeTimes((prev) =>
      prev.includes(slot) ? prev.filter((t) => t !== slot) : [...prev, slot]
    );
  };

  const restaurantOptions = useMemo(
    () =>
      restaurants.map((r) => ({
        value: r.id,
        label: r.name,
        description: `${r.city} · ${r.cuisine}`,
      })),
    [restaurants]
  );

  const myActiveEntries = useMemo(
    () => waitlistEntries.filter((e) => e.customerId === (profile?.id ?? 'cust-1')),
    [profile?.id, waitlistEntries]
  );

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const restaurant = restaurants.find((r) => r.id === restaurantId) ?? restaurants[0];
    if (!restaurant) {
      toast({
        title: 'No restaurant available',
        description: 'Waitlist is available once a live partner restaurant is published.',
        variant: 'error',
      });
      return;
    }
    if (!guestName.trim() || !guestPhone.trim()) {
      toast({
        title: 'Guest details required',
        description: 'Please enter your name and mobile number to join the queue.',
        variant: 'info',
      });
      return;
    }

    const entry = joinWaitlist({
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      partySize: Number(partySize) || 2,
      preferredSeating,
      alternativeTimes,
      notes: notes.trim() || undefined,
    });
    setNotes('');
    toast({
      title: `Joined Waitlist at ${entry.restaurantName}`,
      description: `Queue #${entry.queuePosition} · Est. ${entry.estimatedWaitMinutes} mins (Simulated queue)`,
      variant: 'success',
    });
  };

  const handleSimulateNext = (entryId: string) => {
    const updated = advanceWaitlistStatus(entryId);
    if (!updated) return;
    if (updated.status === 'table_available') {
      pushNotification({
        title: `Waitlist Slot Open · ${updated.restaurantName}`,
        description: `Your ${updated.preferredSeating} table for ${updated.partySize} guests is now available (Simulated alert).`,
        restaurantName: updated.restaurantName,
      });
      toast({
        title: `Table Available at ${updated.restaurantName}!`,
        description: 'Simulated host alert: Your table is ready. Please check in within 10 minutes.',
        variant: 'success',
      });
    } else {
      toast({
        title: `Queue Status: ${updated.status.replace('_', ' ')}`,
        description: `Est. wait now ${updated.estimatedWaitMinutes} mins (Simulated progress).`,
        variant: 'info',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16 space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
            <Clock className="h-3.5 w-3.5" />
            Smart Waitlist &amp; Live Queue
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Skip the Lobby. Track Your Table in Real Time.
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            Join the peak-hour waitlist at any RESTORA dining room and watch your queue position
            advance seamlessly as host staff release tables.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-[#E6E0F0]/70 dark:bg-white/8 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
          Simulated Live Queue · Synced with Owner &amp; Staff Portals
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Join Waitlist Form */}
        <GlassCard variant="strong" className="lg:col-span-5 p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Join a Dining Waitlist
            </h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Instant queue ticket with live estimated wait calculation.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <LiquidGlassSelect
              label="Select Restaurant"
              value={restaurantId}
              options={restaurantOptions}
              onChange={setRestaurantId}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LiquidGlassSelect
                label="Party Size"
                value={partySize}
                options={[
                  { value: '2', label: '2 Guests' },
                  { value: '4', label: '4 Guests' },
                  { value: '6', label: '6 Guests' },
                  { value: '8', label: '8 Guests' },
                ]}
                onChange={setPartySize}
              />
              <LiquidGlassSelect
                label="Preferred Seating"
                value={preferredSeating}
                options={SEATING_OPTIONS}
                onChange={setPreferredSeating}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GlassInput
                label="Guest Name"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                required
              />
              <GlassInput
                label="Mobile Number"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                Preferred Alternative Times
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALTERNATIVE_TIME_OPTIONS.map((slot) => {
                  const chosen = alternativeTimes.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleAlternativeTime(slot)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        chosen
                          ? 'bg-[#6F4E37] text-white'
                          : 'border border-[#6F4E37]/20 bg-white/75 text-[#4A3323] hover:bg-white'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <GlassInput
              label="Special Note (Optional)"
              placeholder="e.g., High chair needed, celebrating birthday"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <CrystalPrimaryButton
              type="submit"
              data-testid="join-waitlist-submit"
              className="w-full"
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              Join Live Waitlist
            </CrystalPrimaryButton>
          </form>
        </GlassCard>

        {/* Active Waiting Room Dashboard */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Your Waiting-Room Dashboard
            </h2>
            <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
              {myActiveEntries.length} ticket{myActiveEntries.length === 1 ? '' : 's'}
            </span>
          </div>

          {myActiveEntries.length === 0 ? (
            <GlassCard variant="strong" className="p-8 text-center space-y-2">
              <Clock className="h-10 w-10 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
              <p className="font-extrabold">No Active Waitlist Tickets</p>
              <p className="text-xs text-[var(--role-text-muted)]">
                Use the form on the left to join a restaurant queue during peak dinner hours.
              </p>
            </GlassCard>
          ) : (
            myActiveEntries.map((entry) => {
              const currentIdx = stageIndex(entry.status);
              const isCancelled = entry.status === 'cancelled';
              const isReady = entry.status === 'table_available';
              const progressPct = isCancelled
                ? 0
                : isReady
                ? 100
                : Math.round(((currentIdx + 1) / WAITLIST_STAGES.length) * 100);

              return (
                <GlassCard
                  key={entry.id}
                  variant="strong"
                  data-testid={`waitlist-card-${entry.id}`}
                  className="p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            isReady
                              ? 'bg-emerald-600 text-white'
                              : isCancelled
                              ? 'bg-rose-600/15 text-rose-700 dark:text-rose-300'
                              : 'bg-[#6F4E37] text-white'
                          }`}
                        >
                          {entry.status.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-[var(--role-text-muted)]">
                          Joined {entry.joinedAt}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                        {entry.restaurantName}
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        {entry.guestName} · {entry.partySize} guests · {entry.preferredSeating}
                      </p>
                      {entry.alternativeTimes && entry.alternativeTimes.length > 0 && (
                        <p className="mt-1 text-[11px] font-medium text-[#6F4E37] dark:text-[#E6E0F0]">
                          Preferred alternatives: {entry.alternativeTimes.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-center px-3.5 py-2 rounded-2xl bg-[#E6E0F0]/70 dark:bg-white/8">
                        <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                          Queue
                        </p>
                        <p className="text-lg font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                          {isReady ? 'Now' : isCancelled ? '—' : `#${entry.queuePosition}`}
                        </p>
                      </div>
                      <div className="text-center px-3.5 py-2 rounded-2xl bg-[#6F4E37]/12 dark:bg-[#6F4E37]/30">
                        <p className="text-[10px] font-bold uppercase text-[#6F4E37] dark:text-[#E6E0F0]">
                          Est. Wait
                        </p>
                        <p className="text-lg font-extrabold tabular-nums text-[#4A3323] dark:text-white">
                          {isReady ? '0m' : isCancelled ? '—' : `${entry.estimatedWaitMinutes}m`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Table Ready Highlight Banner */}
                  {isReady && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-center gap-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                      <Bell className="h-4 w-4 shrink-0" />
                      <span>
                        Simulated Notification: Your table is ready! Please check in at the host
                        desk with your name.
                      </span>
                    </div>
                  )}

                  {/* Visual Progress Bar & 4 Stage Steps */}
                  {!isCancelled && (
                    <div className="space-y-2.5">
                      <div className="h-2.5 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full crystal-mocha-surface transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {WAITLIST_STAGES.map((stage, idx) => {
                          const completed = idx <= currentIdx;
                          return (
                            <div
                              key={stage.status}
                              className={`text-center px-2 py-1.5 rounded-xl text-[10px] font-bold border ${
                                completed
                                  ? 'bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 border-[#6F4E37]/30 text-[#2C1E15] dark:text-white'
                                  : 'bg-white/40 dark:bg-white/4 border-transparent text-[var(--role-text-muted)]'
                              }`}
                            >
                              {stage.label}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {!isCancelled && !isReady && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={() => {
                          cancelWaitlistEntry(entry.id);
                          toast({
                            title: 'Waitlist Cancelled',
                            description: `Removed from ${entry.restaurantName} queue.`,
                            variant: 'info',
                          });
                        }}
                        leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      >
                        Cancel Waitlist
                      </CrystalSecondaryButton>

                      <CrystalPrimaryButton
                        size="sm"
                        data-testid={`simulate-waitlist-next-${entry.id}`}
                        onClick={() => handleSimulateNext(entry.id)}
                        leftIcon={<FastForward className="h-3.5 w-3.5" />}
                      >
                        Simulate Next Status
                      </CrystalPrimaryButton>
                    </div>
                  )}

                  {isReady && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Host Desk Notified</span>
                      </span>
                      <Link
                        to={`/reservations?restaurant=${entry.restaurantId}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#6F4E37] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#5E402C]"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        <span>Book Available Slot</span>
                      </Link>
                    </div>
                  )}
                </GlassCard>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
