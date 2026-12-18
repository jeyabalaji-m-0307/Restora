import React, { useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  Flag,
  LifeBuoy,
  MessageSquare,
  Send,
  Star,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
} from '../crystal';
import { useToast } from '../ui';
import { isDemoModeEnabled } from '../../config/environment';
import { livePlatformService } from '../../services/livePlatformService';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';

export const AdminReviewModerationPanel: React.FC = () => {
  const { toast } = useToast();
  const { verifiedReviews } = useRestoraEcosystem();
  const { logActivity } = useRestora3Ecosystem();
  const [moderationState, setModerationState] = useState<
    Record<string, 'approved' | 'flagged' | 'hidden'>
  >({});

  const setStatus = async (reviewId: string, customerName: string, next: 'approved' | 'flagged' | 'hidden') => {
    setModerationState((prev) => ({ ...prev, [reviewId]: next }));
    if (!isDemoModeEnabled()) {
      const res = await livePlatformService.moderateReviewAdmin(reviewId, next !== 'hidden', next);
      if (res.error) {
        toast({ title: 'Could not update review visibility', description: res.error, variant: 'error' });
        return;
      }
    }
    logActivity({
      portal: 'admin',
      category: 'governance',
      actor: 'Admin Moderation',
      title: `Review by ${customerName} marked ${next}`,
      detail: isDemoModeEnabled() ? 'Moderation queue updated locally.' : 'Review visibility & moderation status updated in Supabase.',
    });
    toast({ title: `Review marked ${next}`, variant: 'info' });
  };

  return (
    <div className="space-y-5" data-testid="admin-review-moderation">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
          Trust &amp; Quality Governance
        </p>
        <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          Review Moderation Queue ({verifiedReviews.length})
        </h2>
      </div>

      <div className="space-y-3.5">
        {verifiedReviews.map((rev) => {
          const modStatus =
            moderationState[rev.id] ??
            rev.moderationStatus ??
            (rev.isVisible === false ? 'hidden' : 'approved');
          return (
            <GlassCard key={rev.id} variant="strong" className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {rev.authorName}
                    </p>
                    <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {rev.rating.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-[var(--role-text-muted)]">
                      · {rev.restaurantName} · {rev.date}
                    </span>
                    {(rev.reportCount ?? 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold">
                        {rev.reportCount} report{rev.reportCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--role-text-muted)] mt-1.5 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    modStatus === 'approved'
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : modStatus === 'flagged'
                      ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                      : 'bg-rose-500/18 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {modStatus}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                <CrystalPrimaryButton
                  size="sm"
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => setStatus(rev.id, rev.authorName, 'approved')}
                >
                  Approve
                </CrystalPrimaryButton>
                <CrystalSecondaryButton
                  size="sm"
                  leftIcon={<Flag className="h-3.5 w-3.5" />}
                  onClick={() => setStatus(rev.id, rev.authorName, 'flagged')}
                >
                  Flag for Follow-Up
                </CrystalSecondaryButton>
                <CrystalSecondaryButton
                  size="sm"
                  leftIcon={<EyeOff className="h-3.5 w-3.5" />}
                  onClick={() => setStatus(rev.id, rev.authorName, 'hidden')}
                >
                  Hide Review
                </CrystalSecondaryButton>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
};

export const AdminSupportDeskPanel: React.FC = () => {
  const { toast } = useToast();
  const {
    supportTickets,
    replyToSupportTicket,
    updateSupportTicketStatus,
  } = useRestora3Ecosystem();
  const [selectedId, setSelectedId] = useState<string>(supportTickets[0]?.id ?? '');
  const [replyText, setReplyText] = useState('');

  const activeTicket =
    supportTickets.find((t) => t.id === selectedId) ?? supportTickets[0] ?? null;

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    replyToSupportTicket(
      activeTicket.id,
      'admin',
      'RESTORA Admin Concierge',
      replyText.trim()
    );
    setReplyText('');
    toast({
      title: `Reply sent to ${activeTicket.customerName}`,
      description: 'Visible immediately in Customer Support Center.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5" data-testid="admin-support-desk">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
          <LifeBuoy className="h-3.5 w-3.5" />
          Live Synced Customer Help Desk
        </p>
        <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          Support Tickets Desk ({supportTickets.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <GlassCard variant="strong" className="lg:col-span-5 p-4 space-y-2.5">
          {supportTickets.map((tkt) => {
            const active = activeTicket?.id === tkt.id;
            return (
              <button
                key={tkt.id}
                type="button"
                onClick={() => setSelectedId(tkt.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                  active
                    ? 'crystal-mocha-surface text-white border-transparent'
                    : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/14 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-extrabold">
                  <span className="font-mono">{tkt.ticketCode}</span>
                  <span className="uppercase">{tkt.status.replace('_', ' ')}</span>
                </div>
                <p className="text-xs font-extrabold mt-1 line-clamp-1">{tkt.subject}</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    active ? 'text-white/80' : 'text-[var(--role-text-muted)]'
                  }`}
                >
                  {tkt.customerName} · {tkt.category}
                </p>
              </button>
            );
          })}
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-4">
          {activeTicket ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#6F4E37]/12 dark:border-white/10">
                <div>
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {activeTicket.ticketCode} · {activeTicket.customerName} ({activeTicket.customerEmail})
                  </span>
                  <h3 className="text-base font-extrabold mt-0.5">{activeTicket.subject}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {activeTicket.status !== 'resolved' ? (
                    <CrystalPrimaryButton
                      size="sm"
                      onClick={() => {
                        updateSupportTicketStatus(activeTicket.id, 'resolved');
                        toast({ title: `Ticket ${activeTicket.ticketCode} resolved`, variant: 'success' });
                      }}
                    >
                      Mark Resolved
                    </CrystalPrimaryButton>
                  ) : (
                    <CrystalSecondaryButton
                      size="sm"
                      onClick={() => updateSupportTicketStatus(activeTicket.id, 'in_progress')}
                    >
                      Reopen
                    </CrystalSecondaryButton>
                  )}
                </div>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {activeTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'admin' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs ${
                        m.sender === 'admin'
                          ? 'crystal-mocha-surface text-white rounded-br-sm'
                          : 'bg-white/85 dark:bg-white/8 border border-[#6F4E37]/14 dark:border-white/12'
                      }`}
                    >
                      <p className="text-[10px] font-extrabold opacity-80 mb-0.5 inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {m.senderName} · {m.timestamp}
                      </p>
                      <p>{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an admin concierge response..."
                  className="flex-1 h-11 px-4 rounded-2xl bg-white/85 dark:bg-white/8 border border-[#6F4E37]/18 dark:border-white/14 text-xs focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
                />
                <CrystalPrimaryButton
                  type="submit"
                  size="sm"
                  disabled={!replyText.trim()}
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Reply
                </CrystalPrimaryButton>
              </form>
            </>
          ) : (
            <p className="text-xs text-[var(--role-text-muted)] py-8 text-center">
              No support tickets queued.
            </p>
          )}
        </GlassCard>
      </div>
    </div>
  );
};
