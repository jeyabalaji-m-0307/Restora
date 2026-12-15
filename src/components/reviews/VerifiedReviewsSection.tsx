import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquareReply,
  ShieldCheck,
  Star,
  ThumbsUp,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  GlassCard,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
} from '../crystal';
import { useToast } from '../ui';
import { isDemoModeEnabled } from '../../config/environment';
import { RESTAURANT_MEDIA } from '../../config/media';
import { useAuth } from '../../hooks/useAuth';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { createRestaurantService } from '../../services/restaurantService';
import {
  computeReviewSummary,
  findEligibleCompletedReservations,
} from '../../services/ecosystem/ecosystemRules';

export interface VerifiedReviewsSectionProps {
  restaurantId: string;
  restaurantName: string;
}

const PHOTO_OPTIONS = [
  { id: 'none', label: 'No Photo', src: '' },
  { id: 'courtyard', label: 'Courtyard View', src: RESTAURANT_MEDIA.surya_mahal.src },
  { id: 'terrace', label: 'Signature Platter', src: RESTAURANT_MEDIA.amber_terrace.src },
];

export const VerifiedReviewsSection: React.FC<VerifiedReviewsSectionProps> = ({
  restaurantId,
  restaurantName,
}) => {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const { bookings } = useOrderTracking();
  const { verifiedReviews, submitVerifiedReview, toggleReviewHelpful, awardPoints } =
    useRestoraEcosystem();
  const [liveReviews, setLiveReviews] = useState<typeof verifiedReviews>([]);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase) return;
    let active = true;
    void supabase
      .from('reviews')
      .select('id, restaurant_id, customer_profile_id, reservation_id, author_name, rating, comment, created_at')
      .eq('restaurant_id', restaurantId)
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active || !data) return;
        setLiveReviews(
          data.map((r) => ({
            id: String(r.id),
            restaurantId: String(r.restaurant_id),
            restaurantName,
            customerId: String(r.customer_profile_id ?? ''),
            authorName: String(r.author_name ?? 'Verified Diner'),
            reservationId: String(r.reservation_id ?? ''),
            bookingCode: 'VERIFIED',
            rating: Number(r.rating ?? 5),
            foodRating: Number(r.rating ?? 5),
            serviceRating: Number(r.rating ?? 5),
            ambienceRating: Number(r.rating ?? 5),
            comment: String(r.comment ?? ''),
            photos: [],
            helpfulCount: 0,
            date: new Date(String(r.created_at ?? Date.now())).toLocaleDateString('en-IN'),
          }))
        );
      });
    return () => {
      active = false;
    };
  }, [demoAllowed, restaurantId, restaurantName]);

  const [starFilter, setStarFilter] = useState<'all' | '5' | '4' | '3'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'helpful'>('recent');

  // Verified review composer state
  const [selectedReservationId, setSelectedReservationId] = useState('');
  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [ambienceRating, setAmbienceRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoChoice, setPhotoChoice] = useState('courtyard');

  const restaurantReviews = useMemo(
    () =>
      demoAllowed
        ? verifiedReviews.filter((r) => r.restaurantId === restaurantId)
        : liveReviews,
    [demoAllowed, liveReviews, restaurantId, verifiedReviews]
  );

  const summary = useMemo(
    () => computeReviewSummary(restaurantReviews),
    [restaurantReviews]
  );

  const eligibleBookings = useMemo(
    () =>
      findEligibleCompletedReservations(
        bookings,
        restaurantId,
        verifiedReviews.map((r) => r.reservationId)
      ),
    [bookings, restaurantId, verifiedReviews]
  );

  const activeReservation =
    eligibleBookings.find((b) => b.id === selectedReservationId) ?? eligibleBookings[0];

  const displayedReviews = useMemo(() => {
    const filtered = restaurantReviews.filter((r) => {
      if (starFilter === 'all') return true;
      return Math.round(r.rating) === Number(starFilter);
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') return b.rating - a.rating;
      if (sortBy === 'helpful') return b.helpfulCount - a.helpfulCount;
      return 0;
    });
  }, [restaurantReviews, sortBy, starFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReservation) return;
    if (comment.trim().length < 12) {
      toast({
        title: 'Add a bit more detail',
        description: 'Please write at least 12 characters about your dining experience.',
        variant: 'info',
      });
      return;
    }

    const overall = Math.round(((foodRating + serviceRating + ambienceRating) / 3) * 10) / 10;
    const chosenPhoto = PHOTO_OPTIONS.find((p) => p.id === photoChoice)?.src;

    if (!demoAllowed && isSupabaseConfigured && supabase && user?.id) {
      const svc = createRestaurantService(supabase);
      const res = await svc.submitReview({
        restaurantId,
        customerProfileId: user.id,
        authorName: profile?.full_name || activeReservation.guestName,
        rating: Math.max(1, Math.min(5, Math.round(overall))),
        comment: comment.trim(),
      });
      if (res.error) {
        toast({ title: 'Could not publish review', description: res.error, variant: 'error' });
        return;
      }
      setComment('');
      toast({
        title: 'Verified Review Saved to Supabase',
        description: `Linked to completed booking ${activeReservation.bookingCode}.`,
        variant: 'success',
      });
      return;
    }

    submitVerifiedReview({
      restaurantId,
      restaurantName,
      customerId: 'cust-1',
      authorName: activeReservation.guestName,
      reservationId: activeReservation.id,
      bookingCode: activeReservation.bookingCode,
      rating: overall,
      foodRating,
      serviceRating,
      ambienceRating,
      comment: comment.trim(),
      photos: chosenPhoto ? [chosenPhoto] : [],
    });

    awardPoints(250, `Verified Dining Review · ${restaurantName}`, restaurantName);
    setComment('');
    toast({
      title: 'Verified Review Published (+250 RESTORA Points)',
      description: `Linked to completed booking ${activeReservation.bookingCode}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6" data-testid="verified-reviews-section">
      {/* Rating Summary + Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              <ShieldCheck className="h-4 w-4" />
              100% Verified Diners
            </span>
            <span className="text-xs font-bold text-[var(--role-text-muted)] tabular-nums">
              {summary.totalReviews} review{summary.totalReviews === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
              {summary.totalReviews > 0 ? summary.averageOverall.toFixed(1) : '—'}
            </span>
            <div className="flex items-center gap-0.5 text-[#6F4E37] dark:text-[#E6E0F0]">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="h-4 w-4 fill-current" />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            {[
              { label: 'Food', val: summary.totalReviews > 0 ? summary.averageFood : '—' },
              { label: 'Service', val: summary.totalReviews > 0 ? summary.averageService : '—' },
              { label: 'Ambience', val: summary.totalReviews > 0 ? summary.averageAmbience : '—' },
            ].map((sub) => (
              <div
                key={sub.label}
                className="p-2.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6"
              >
                <p className="text-[10px] font-bold uppercase text-[var(--role-text-muted)]">
                  {sub.label}
                </p>
                <p className="text-sm font-extrabold tabular-nums text-[#2C1E15] dark:text-white">
                  {typeof sub.val === 'number' ? sub.val.toFixed(1) : sub.val}
                </p>
              </div>
            ))}
          </div>

          {/* 5★ to 1★ Distribution Bars */}
          <div className="space-y-1.5 pt-2">
            {summary.distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-bold tabular-nums">{row.stars}★</span>
                <div className="flex-1 h-2 rounded-full bg-[#E5E4E2]/80 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full crystal-mocha-surface"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[11px] tabular-nums text-[var(--role-text-muted)]">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Verified Reservation Review Gate & Composer */}
        <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Write a Verified Dining Review
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                Only guests with a completed RESTORA reservation at {restaurantName} can review.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 text-[10px] font-extrabold text-[#4A3323] dark:text-white">
              +250 Rewards Pts
            </span>
          </div>

          {activeReservation ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-600/25 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Verified Completed Visit: {activeReservation.bookingCode} ({activeReservation.date})
                </span>
                {eligibleBookings.length > 1 && (
                  <LiquidGlassSelect
                    size="sm"
                    value={activeReservation.id}
                    onChange={setSelectedReservationId}
                    options={eligibleBookings.map((b) => ({
                      value: b.id,
                      label: `${b.bookingCode} (${b.date})`,
                    }))}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Food Quality', val: foodRating, setter: setFoodRating },
                  { label: 'Service', val: serviceRating, setter: setServiceRating },
                  { label: 'Ambience', val: ambienceRating, setter: setAmbienceRating },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="p-3 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-1.5"
                  >
                    <p className="text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      {metric.label}
                    </p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => metric.setter(star)}
                          aria-label={`${metric.label} ${star} stars`}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              star <= metric.val
                                ? 'fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]'
                                : 'text-[#C5BDB6] dark:text-white/25'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <textarea
                rows={3}
                data-testid="verified-review-textarea"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share highlights from your dishes, table ambiance, and hospitality..."
                className="w-full rounded-2xl bg-white/85 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/14 px-4 py-3 text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[var(--role-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[var(--role-text-muted)]">
                    Attach Photo:
                  </span>
                  {PHOTO_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPhotoChoice(p.id)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                        photoChoice === p.id
                          ? 'crystal-mocha-surface text-white'
                          : 'bg-[#E6E0F0]/70 dark:bg-white/8'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <CrystalPrimaryButton
                  type="submit"
                  size="sm"
                  data-testid="submit-verified-review-btn"
                >
                  Publish Verified Review
                </CrystalPrimaryButton>
              </div>
            </form>
          ) : (
            <div className="p-5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/10 space-y-2">
              <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Completed Reservation Required
              </p>
              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                To guarantee authentic dining reviews on RESTORA, reviews unlock automatically once
                you complete a reservation at {restaurantName} (or if you have already reviewed your
                completed visit).
              </p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Filters & Review Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Ratings' },
              { id: '5', label: '5 Stars' },
              { id: '4', label: '4 Stars' },
              { id: '3', label: '3 Stars' },
            ] as const
          ).map((f) => (
            <LiquidGlassSelectionChip
              key={f.id}
              label={f.label}
              selected={starFilter === f.id}
              onClick={() => setStarFilter(f.id)}
            />
          ))}
        </div>

        <div className="w-44">
          <LiquidGlassSelect
            size="sm"
            value={sortBy}
            onChange={(v) => setSortBy(v as 'recent' | 'highest' | 'helpful')}
            options={[
              { value: 'recent', label: 'Most Recent' },
              { value: 'highest', label: 'Highest Rated' },
              { value: 'helpful', label: 'Most Helpful' },
            ]}
          />
        </div>
      </div>

      <div className="space-y-4">
        {displayedReviews.length === 0 ? (
          <GlassCard variant="strong" className="p-6 text-center text-xs text-[var(--role-text-muted)]">
            No verified reviews match this filter yet.
          </GlassCard>
        ) : (
          displayedReviews.map((rev) => (
            <GlassCard key={rev.id} variant="strong" className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {rev.authorName}
                    </h4>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Diner · {rev.bookingCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                    {rev.date} · Food {rev.foodRating}/5 · Service {rev.serviceRating}/5 · Ambience{' '}
                    {rev.ambienceRating}/5
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 text-xs font-extrabold tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {rev.rating.toFixed(1)}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
                {rev.comment}
              </p>

              {rev.photos.length > 0 && (
                <div className="flex gap-2.5 pt-1">
                  {rev.photos.map((src, idx) => (
                    <img
                      key={`${rev.id}-photo-${idx}`}
                      src={src}
                      alt={`Verified guest photo at ${rev.restaurantName}`}
                      className="h-20 w-28 rounded-xl object-cover border border-[#6F4E37]/15"
                    />
                  ))}
                </div>
              )}

              {rev.ownerReply && (
                <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border-l-4 border-[#6F4E37] space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                    <MessageSquareReply className="h-3.5 w-3.5" />
                    Response from {rev.restaurantName} · {rev.ownerReply.repliedAt}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {rev.ownerReply.text}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={() => toggleReviewHelpful(rev.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    rev.helpfulVoted
                      ? 'crystal-mocha-surface text-white'
                      : 'bg-white/70 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>Helpful ({rev.helpfulCount})</span>
                </button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};
