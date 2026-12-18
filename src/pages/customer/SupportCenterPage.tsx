import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassSelect,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { useAuth } from '../../hooks/useAuth';
import {
  useRestora3Ecosystem,
  type SupportTicket,
} from '../../hooks/useRestora3Ecosystem';

const FAQ_ITEMS = [
  {
    q: 'How do I modify or cancel a confirmed table reservation?',
    a: 'Open My Bookings from the top navigation bar and tap Modify Booking to update your date, time, party size, or dietary notes.',
  },
  {
    q: 'How do table settlements and payment methods work on RESTORA?',
    a: 'Guests may choose online checkout methods where enabled or settle at the restaurant counter; saved card references use tokenized metadata without storing raw card numbers.',
  },
  {
    q: 'How are accessibility and dietary preferences communicated to the restaurant?',
    a: 'Enable Step-Free Access or dietary tags in Profile → Accessibility & Taste Profile, or attach notes directly to your booking and support ticket.',
  },
  {
    q: 'How quickly does the Kitchen Display System update my order tracker?',
    a: 'Status transitions submitted in Staff or Kitchen portals update order progress across active sessions via Supabase Realtime.',
  },
];

export const SupportCenterPage: React.FC = () => {
  const { toast } = useToast();
  const { profile, user } = useAuth();
  const { supportTickets, createSupportTicket, replyToSupportTicket } =
    useRestora3Ecosystem();
  const demoAllowed = isDemoModeEnabled();

  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [customerName, setCustomerName] = useState(
    () => profile?.full_name ?? (demoAllowed ? 'RESTORA Guest' : '')
  );
  const [customerEmail, setCustomerEmail] = useState(
    () => profile?.email ?? user?.email ?? ''
  );

  useEffect(() => {
    if (profile?.full_name && !customerName) {
      setCustomerName(profile.full_name);
    }
    if ((profile?.email ?? user?.email) && !customerEmail) {
      setCustomerEmail(profile?.email ?? user?.email ?? '');
    }
  }, [customerEmail, customerName, profile?.email, profile?.full_name, user?.email]);
  const [category, setCategory] = useState<SupportTicket['category']>('Reservation');
  const [priority, setPriority] = useState<SupportTicket['priority']>('normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    supportTickets[0]?.id ?? ''
  );
  const [replyText, setReplyText] = useState('');

  const activeTicket =
    supportTickets.find((t) => t.id === selectedTicketId) ?? supportTickets[0] ?? null;

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const resolvedName = customerName.trim() || profile?.full_name || 'RESTORA Guest';
    const resolvedEmail = customerEmail.trim() || profile?.email || user?.email || '';
    const created = createSupportTicket({
      customerName: resolvedName,
      customerEmail: resolvedEmail,
      category,
      subject: subject.trim(),
      message: message.trim(),
      priority,
    });
    setSelectedTicketId(created.id);
    setSubject('');
    setMessage('');
    setNewTicketOpen(false);
    toast({
      title: `Ticket ${created.ticketCode} Created`,
      description: demoAllowed
        ? 'Synced live to the RESTORA Admin Support Desk (preview).'
        : 'Saved to RESTORA Support Desk.',
      variant: 'success',
    });
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    replyToSupportTicket(
      activeTicket.id,
      'customer',
      activeTicket.customerName,
      replyText.trim()
    );
    setReplyText('');
    toast({ title: 'Message added to ticket', variant: 'success' });
  };

  return (
    <div className="pt-6 sm:pt-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <LifeBuoy className="h-3.5 w-3.5" />
            RESTORA Concierge &amp; Help Center
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Guest Support Center
          </h1>
          <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
            Browse quick dining answers or open a concierge ticket. Tickets created here sync live
            with the Platform Admin Support Desk in this browser session.
          </p>
        </div>

        <CrystalPrimaryButton
          data-testid="open-new-ticket-btn"
          onClick={() => setNewTicketOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Open Support Ticket
        </CrystalPrimaryButton>
      </div>

      {/* Live Tickets Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Ticket List */}
        <GlassCard variant="strong" className="lg:col-span-5 p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Your Support Tickets ({supportTickets.length})
            </h2>
            <span className="text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
              Synced with Admin Desk
            </span>
          </div>
          <div className="space-y-2">
            {supportTickets.map((tkt) => {
              const selected = activeTicket?.id === tkt.id;
              return (
                <button
                  key={tkt.id}
                  type="button"
                  onClick={() => setSelectedTicketId(tkt.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                    selected
                      ? 'crystal-mocha-surface text-white border-transparent shadow-md'
                      : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/14 dark:border-white/10 hover:border-[#6F4E37]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold">
                    <span className="font-mono">{tkt.ticketCode}</span>
                    <span className="uppercase tracking-wider">
                      {tkt.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold mt-1 line-clamp-1">{tkt.subject}</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      selected ? 'text-white/80' : 'text-[var(--role-text-muted)]'
                    }`}
                  >
                    {tkt.category} · {tkt.createdAt}
                  </p>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {/* Active Ticket Thread */}
        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-4">
          {activeTicket ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#6F4E37]/12 dark:border-white/10">
                <div>
                  <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {activeTicket.ticketCode} · {activeTicket.category}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                    {activeTicket.subject}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    activeTicket.status === 'resolved'
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#E6E0F0]/90 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]'
                  }`}
                >
                  {activeTicket.status === 'resolved' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <MessageSquare className="h-3 w-3" />
                  )}
                  {activeTicket.status.replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {activeTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'customer' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                        m.sender === 'customer'
                          ? 'crystal-mocha-surface text-white rounded-br-sm'
                          : 'bg-white/85 dark:bg-white/8 border border-[#6F4E37]/14 dark:border-white/12'
                      }`}
                    >
                      <p className="text-[10px] font-extrabold opacity-80 mb-0.5">
                        {m.senderName} · {m.timestamp}
                      </p>
                      <p>{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a follow-up message to RESTORA Concierge..."
                  className="flex-1 h-11 px-4 rounded-2xl bg-white/85 dark:bg-white/8 border border-[#6F4E37]/18 dark:border-white/14 text-xs focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
                />
                <CrystalPrimaryButton
                  type="submit"
                  size="sm"
                  disabled={!replyText.trim()}
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Send
                </CrystalPrimaryButton>
              </form>
            </>
          ) : (
            <p className="text-sm text-[var(--role-text-muted)] py-8 text-center">
              Select a ticket or create a new request.
            </p>
          )}
        </GlassCard>
      </div>

      {/* Frequently Asked Questions */}
      <GlassCard variant="strong" className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="p-4 rounded-2xl bg-white/70 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10 space-y-1.5"
            >
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {item.q}
              </p>
              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
        <div className="pt-2 flex items-center gap-2 text-[11px] text-[var(--role-text-muted)]">
          <ShieldCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <span>
            Frontend preview support center — do not share real banking credentials or payment PINs.
          </span>
        </div>
      </GlassCard>

      {/* New Ticket Modal */}
      <GlassModal
        open={newTicketOpen}
        onClose={() => setNewTicketOpen(false)}
        title="Open Guest Support Ticket"
        subtitle="Your request appears immediately in the RESTORA Admin Support Desk"
      >
        <form onSubmit={handleSubmitTicket} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassInput
              label="Your Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
            <GlassInput
              label="Email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="Topic"
              value={category}
              onChange={(v) => setCategory(v as SupportTicket['category'])}
              options={[
                { value: 'Reservation', label: 'Reservation' },
                { value: 'Order & KOT', label: 'Order & KOT' },
                { value: 'Simulated Payment', label: 'Simulated Payment' },
                { value: 'Dietary / Accessibility', label: 'Dietary / Accessibility' },
                { value: 'Account', label: 'Account' },
              ]}
            />
            <LiquidGlassSelect
              label="Priority"
              value={priority}
              onChange={(v) => setPriority(v as SupportTicket['priority'])}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'priority', label: 'Priority (Same-Day Dining)' },
              ]}
            />
          </div>
          <GlassInput
            label="Subject"
            placeholder="Brief summary of your dining inquiry"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
          <div className="space-y-1.5">
            <label
              htmlFor="support-message"
              className="text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]"
            >
              Details
            </label>
            <textarea
              id="support-message"
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Include booking code, dietary notes, or accessibility details..."
              className="w-full rounded-2xl bg-white/85 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/14 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setNewTicketOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit" data-testid="submit-support-ticket-btn">
              Submit Ticket
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
