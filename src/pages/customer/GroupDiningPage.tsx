import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Copy,
  IndianRupee,
  LayoutGrid,
  Plus,
  Sparkles,
  ThumbsUp,
  Users,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassSelect,
  LiquidGlassSwitch,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { formatINR } from '../../data/indianDemoData';
import { useAuth } from '../../hooks/useAuth';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import {
  buildGroupTableArrangement,
  SEATING_PREFERENCE_OPTIONS,
  SPECIAL_OCCASION_OPTIONS,
} from '../../services/reservations/reservationEcosystemRules';
import { calculateGroupSplit } from '../../services/restora3/restora3Rules';

export const GroupDiningPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile } = useAuth();
  const { restaurants } = useLiveCatalog();
  const { addBooking } = useOrderTracking();
  const { groupPlans, createGroupPlan, voteForVenue, markGroupPlanBooked } =
    useRestora3Ecosystem();

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [hostName, setHostName] = useState(
    profile?.full_name || (isDemoModeEnabled() ? 'Aarav Sharma' : '')
  );
  const [date, setDate] = useState('2026-05-28');
  const [time, setTime] = useState('20:00');
  const [guestCount, setGuestCount] = useState('8');
  const [perPersonBudget, setPerPersonBudget] = useState('1400');
  const [preferredSeatingZone, setPreferredSeatingZone] = useState('Private Dining Suite');
  const [occasion, setOccasion] = useState('Corporate Executive Dinner');
  const [specialRequests, setSpecialRequests] = useState('Shared tasting platters & welcome mocktails');
  const [dietaryText, setDietaryText] = useState('4 Vegetarian, 1 Gluten-Free');
  const [selectedVenueIds, setSelectedVenueIds] = useState<string[]>(() =>
    restaurants.slice(0, 2).map((r) => r.id)
  );
  const [includeServiceCharge, setIncludeServiceCharge] = useState(true);

  const draftArrangement = useMemo(
    () =>
      buildGroupTableArrangement({
        guestCount: Math.max(2, Number(guestCount) || 8),
        preferredZone: preferredSeatingZone,
        occasion,
        restaurantName:
          restaurants.find((r) => r.id === selectedVenueIds[0])?.name ??
          restaurants[0]?.name ??
          'RESTORA Signature Room',
        date,
        time,
      }),
    [date, guestCount, occasion, preferredSeatingZone, restaurants, selectedVenueIds, time]
  );

  const toggleVenue = (id: string) => {
    setSelectedVenueIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((v) => v !== id)
          : prev
        : prev.length < 3
        ? [...prev, id]
        : prev
    );
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const candidates = restaurants
      .filter((r) => selectedVenueIds.includes(r.id))
      .map((r, idx) => ({
        restaurantId: r.id,
        restaurantName: r.name,
        city: r.city,
        votes: idx === 0 ? 1 : 0,
      }));

    const fallbackCandidate = restaurants[0]
      ? [
          {
            restaurantId: restaurants[0].id,
            restaurantName: restaurants[0].name,
            city: restaurants[0].city,
            votes: 1,
          },
        ]
      : [];

    if (candidates.length === 0 && fallbackCandidate.length === 0) {
      toast({
        title: 'No partner venues available yet',
        description: 'Group dining plans require at least one approved partner restaurant.',
        variant: 'info',
      });
      return;
    }

    createGroupPlan({
      title: title.trim(),
      hostName: hostName.trim() || 'RESTORA Guest',
      date,
      time,
      guestCount: Math.max(2, Math.min(30, Number(guestCount) || 6)),
      estimatedPerPersonInr: Math.max(400, Number(perPersonBudget) || 1200),
      dietarySummary: dietaryText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      candidates: candidates.length > 0 ? candidates : fallbackCandidate,
    });

    toast({
      title: 'Group Dining Plan Created',
      description: 'Guests can vote on venues and convert the winner into a reservation.',
      variant: 'success',
    });
    setTitle('');
    setCreateOpen(false);
  };

  const handleCopySharedSummary = (summary: string) => {
    try {
      navigator.clipboard?.writeText(summary);
    } catch {
      // ignore clipboard restriction inside iframe
    }
    toast({
      title: 'Shared Reservation Summary Copied',
      description: 'Ready to share with your dining group.',
      variant: 'success',
    });
  };

  const handleConvertToBooking = (planId: string) => {
    const plan = groupPlans.find((p) => p.id === planId);
    if (!plan) return;
    const winner = [...plan.candidates].sort((a, b) => b.votes - a.votes)[0];
    if (!winner) return;

    const arrangement = buildGroupTableArrangement({
      guestCount: plan.guestCount,
      preferredZone: preferredSeatingZone,
      occasion: plan.title,
      restaurantName: winner.restaurantName,
      date: plan.date,
      time: plan.time,
    });

    const code = `RST-GRP-${Math.floor(1000 + Math.random() * 8999)}`;
    addBooking({
      id: `res-grp-${Date.now()}`,
      bookingCode: code,
      restaurantId: winner.restaurantId,
      restaurantName: winner.restaurantName,
      city: winner.city,
      date: plan.date,
      time: plan.time,
      partySize: plan.guestCount,
      tableNumber: arrangement.arrangementCode,
      section: arrangement.recommendedZone,
      status: 'confirmed',
      reservationType: 'group_dining',
      seatingPreference: arrangement.recommendedZone,
      tableArrangement: arrangement.arrangementLabel,
      occasion: plan.title,
      paymentOption: 'pay_at_venue',
      depositAmountInr: 0,
      guestName: plan.hostName,
      guestEmail: 'arjun.mehta@restora.in',
      guestPhone: '+91 98201 44810',
      specialRequests: `Group Plan: ${plan.title} · ${arrangement.arrangementLabel} · Dietary: ${plan.dietarySummary.join(', ')}`,
    });
    markGroupPlanBooked(plan.id, code);
    toast({
      title: `Reserved ${winner.restaurantName} (${code})`,
      description: 'Your group booking is now synced in My Bookings and the floor plan.',
      variant: 'success',
    });
  };

  return (
    <div className="pt-6 sm:pt-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Collaborative Celebration Planning · RESTORA
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Group Dining Planner
          </h1>
          <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
            Shortlist up to three dining rooms, let your group vote on favorites, coordinate
            dietary needs, calculate per-guest INR splits, and lock the winning table in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/reservations?mode=group_dining">
            <CrystalSecondaryButton size="sm">11-Step Group Booking</CrystalSecondaryButton>
          </Link>
          <Link to="/private-dining">
            <CrystalSecondaryButton size="sm">Private Dining Suites</CrystalSecondaryButton>
          </Link>
          <CrystalPrimaryButton
            data-testid="create-group-plan-btn"
            onClick={() => setCreateOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New Group Plan
          </CrystalPrimaryButton>
        </div>
      </div>

      {/* Service Charge Split Toggle */}
      <GlassCard variant="strong" className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Transparent Group Bill Split Estimator (INR)
          </p>
          <p className="text-[var(--role-text-muted)]">
            Automatically includes 5% GST and optional 5% hospitality service charge per plan.
          </p>
        </div>
        <LiquidGlassSwitch
          checked={includeServiceCharge}
          onChange={setIncludeServiceCharge}
          label="Include 5% Service Charge"
        />
      </GlassCard>

      {/* Active Group Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {groupPlans.map((plan) => {
          const split = calculateGroupSplit(
            plan.guestCount,
            plan.estimatedPerPersonInr,
            includeServiceCharge
          );
          const totalVotes = plan.candidates.reduce((s, c) => s + c.votes, 0) || 1;
          const leadingVenue = [...plan.candidates].sort((a, b) => b.votes - a.votes)[0];

          return (
            <GlassCard
              key={plan.id}
              data-testid={`group-plan-card-${plan.id}`}
              variant="strong"
              className="p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      plan.status === 'booked'
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#E6E0F0]/90 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                    }`}
                  >
                    {plan.status === 'booked' ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Booked · {plan.linkedBookingCode}
                      </>
                    ) : (
                      'Open Group Vote'
                    )}
                  </span>
                  <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5">
                    {plan.title}
                  </h2>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    Hosted by {plan.hostName}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                    Est. / Guest
                  </p>
                  <p className="text-lg font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                    {formatINR(split.perGuestFinalInr)}
                  </p>
                </div>
              </div>

              {/* Meta Strip */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/6 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span className="font-semibold tabular-nums">{plan.date}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/6 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span className="font-semibold tabular-nums">{plan.time}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white/70 dark:bg-white/6 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span className="font-semibold tabular-nums">{plan.guestCount} Guests</span>
                </div>
              </div>

              {/* Venue Voting Poll */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                  Shortlisted Venues · Tap to Vote
                </p>
                {plan.candidates.map((cand) => {
                  const pct = Math.round((cand.votes / totalVotes) * 100);
                  const isLeader = leadingVenue?.restaurantId === cand.restaurantId;
                  return (
                    <div
                      key={cand.restaurantId}
                      className="p-3 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                            {cand.restaurantName}
                            {isLeader && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#6F4E37]/12 dark:bg-[#E6E0F0]/15 text-[9px] text-[#6F4E37] dark:text-[#E6E0F0]">
                                Leading
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[var(--role-text-muted)]">{cand.city}</p>
                        </div>

                        <button
                          type="button"
                          disabled={plan.status === 'booked'}
                          onClick={() => {
                            voteForVenue(plan.id, cand.restaurantId);
                            toast({
                              title: `Voted for ${cand.restaurantName}`,
                              variant: 'info',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 hover:bg-[#6F4E37] hover:text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{cand.votes}</span>
                        </button>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E5E4E2] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full crystal-mocha-surface transition-all duration-300"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Multi-Table Arrangement & Shared Summary */}
              {(() => {
                const planArrangement = buildGroupTableArrangement({
                  guestCount: plan.guestCount,
                  preferredZone: preferredSeatingZone,
                  occasion: plan.title,
                  restaurantName: leadingVenue?.restaurantName ?? 'RESTORA Signature Room',
                  date: plan.date,
                  time: plan.time,
                });
                return (
                  <div className="p-3.5 rounded-2xl border border-[#6F4E37]/15 bg-white/75 dark:bg-white/6 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                          <LayoutGrid className="h-3 w-3" />
                          Multi-Table Arrangement · {planArrangement.tableCount} Tables ({planArrangement.arrangementCode})
                        </p>
                        <p className="mt-0.5 font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {planArrangement.arrangementLabel} · Zone: {planArrangement.recommendedZone}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                          {planArrangement.layoutNotes}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopySharedSummary(planArrangement.sharedSummary)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#6F4E37]/20 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#6F4E37] hover:bg-white cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        Share
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Dietary Notes & INR Split */}
              <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/45 dark:bg-white/5 space-y-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {plan.dietarySummary.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-lg bg-white/85 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--role-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <IndianRupee className="h-3 w-3" />
                    Group Total (incl. GST{includeServiceCharge ? ' + 5% service' : ''})
                  </span>
                  <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                    {formatINR(split.grandTotalInr)}
                  </span>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
                {plan.status === 'booked' ? (
                  <CrystalPrimaryButton
                    size="sm"
                    onClick={() => navigate('/my-bookings')}
                    leftIcon={<CalendarCheck className="h-3.5 w-3.5" />}
                  >
                    View in My Bookings
                  </CrystalPrimaryButton>
                ) : (
                  <>
                    <span className="text-[11px] font-semibold text-[var(--role-text-muted)] truncate max-w-[55%]">
                      Leader: <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{leadingVenue?.restaurantName}</strong>
                    </span>
                    <CrystalPrimaryButton
                      size="sm"
                      data-testid={`convert-group-plan-${plan.id}`}
                      onClick={() => handleConvertToBooking(plan.id)}
                      leftIcon={<CalendarCheck className="h-3.5 w-3.5" />}
                    >
                      Reserve Leading Venue
                    </CrystalPrimaryButton>
                  </>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Create Group Plan Modal */}
      <GlassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Group Dining Plan"
        subtitle="Set occasion details and shortlist up to 3 venues for group voting"
      >
        <form onSubmit={handleCreatePlan} className="space-y-3.5">
          <GlassInput
            label="Plan Title"
            placeholder="e.g., Team Milestone Dinner or Weekend Reunion"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassInput
              label="Host Name"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              required
            />
            <GlassInput
              label="Guests"
              type="number"
              min={2}
              max={30}
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <GlassInput
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <GlassInput
              label="Time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
            <GlassInput
              label="Budget / Guest (INR)"
              type="number"
              min={400}
              value={perPersonBudget}
              onChange={(e) => setPerPersonBudget(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="Preferred Seating Zone"
              value={preferredSeatingZone}
              onChange={setPreferredSeatingZone}
              options={SEATING_PREFERENCE_OPTIONS.map((s) => ({
                value: s.value,
                label: s.label,
              }))}
            />
            <LiquidGlassSelect
              label="Occasion Details"
              value={occasion}
              onChange={setOccasion}
              options={SPECIAL_OCCASION_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
              }))}
            />
          </div>
          <GlassInput
            label="Special Requests"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="e.g., Welcome mocktails, AV screen, floral centerpieces"
          />
          <GlassInput
            label="Dietary Notes (comma separated)"
            value={dietaryText}
            onChange={(e) => setDietaryText(e.target.value)}
          />
          <div className="rounded-2xl border border-[#6F4E37]/20 bg-[#F7F3FB]/80 p-3 text-xs">
            <p className="font-bold text-[#6F4E37]">
              Auto Multi-Table Arrangement: {draftArrangement.arrangementLabel} ({draftArrangement.arrangementCode})
            </p>
            <p className="mt-0.5 text-[11px] text-[#5E4A3D]">{draftArrangement.layoutNotes}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Shortlist Venues ({selectedVenueIds.length}/3)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
              {restaurants.slice(0, 6).map((r) => {
                const picked = selectedVenueIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleVenue(r.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                      picked
                        ? 'crystal-mocha-surface text-white border-transparent'
                        : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/15'
                    }`}
                  >
                    <p className="truncate">{r.name}</p>
                    <p className={`text-[10px] ${picked ? 'text-white/80' : 'text-[var(--role-text-muted)]'}`}>
                      {r.city} · {r.cuisine}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit" data-testid="submit-group-plan-btn">
              Create Plan
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
