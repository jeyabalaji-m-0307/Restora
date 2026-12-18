import React, { useState } from 'react';
import { MessageSquareReply, ShieldCheck, Star } from 'lucide-react';
import { CrystalPrimaryButton, GlassCard } from '../crystal';
import { useToast } from '../ui';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';

export const OwnerReviewsPanel: React.FC = () => {
  const { toast } = useToast();
  const { verifiedReviews, replyToVerifiedReview } = useRestoraEcosystem();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const handleReply = (reviewId: string, authorName: string) => {
    const text = (drafts[reviewId] ?? '').trim();
    if (!text) return;
    replyToVerifiedReview(reviewId, text);
    setDrafts((prev) => ({ ...prev, [reviewId]: '' }));
    toast({
      title: `Reply published to ${authorName}`,
      description: 'Visible immediately on the public restaurant reviews tab.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
          Guest Reputation &amp; Verified Feedback
        </p>
        <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          Verified Dining Reviews &amp; Owner Responses
        </h2>
      </div>

      {verifiedReviews.length === 0 ? (
        <GlassCard variant="strong" className="p-8 text-center text-xs text-[var(--role-text-muted)]">
          No customer reviews recorded for your partner dining rooms yet.
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {verifiedReviews.map((rev) => (
          <GlassCard key={rev.id} variant="strong" className="p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {rev.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                    <ShieldCheck className="h-3 w-3" />
                    {rev.bookingCode}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {rev.restaurantName} · {rev.date} · Food {rev.foodRating}/5 · Service{' '}
                  {rev.serviceRating}/5 · Ambience {rev.ambienceRating}/5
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

            {rev.ownerReply ? (
              <div className="p-3.5 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border-l-4 border-[#6F4E37] space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                  <MessageSquareReply className="h-3.5 w-3.5" />
                  Your Published Reply · {rev.ownerReply.repliedAt}
                </p>
                <p className="text-xs text-[var(--role-text-muted)]">{rev.ownerReply.text}</p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={drafts[rev.id] ?? ''}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                  }
                  placeholder={`Write a warm owner response to ${rev.authorName}...`}
                  className="flex-1 h-10 px-3.5 rounded-xl bg-white/85 dark:bg-white/6 border border-[#6F4E37]/16 dark:border-white/14 text-xs"
                />
                <CrystalPrimaryButton
                  size="sm"
                  disabled={!(drafts[rev.id] ?? '').trim()}
                  onClick={() => handleReply(rev.id, rev.authorName)}
                >
                  Post Reply
                </CrystalPrimaryButton>
              </div>
            )}
          </GlassCard>
        ))}
        </div>
      )}
    </div>
  );
};
