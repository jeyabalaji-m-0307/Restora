import React, { useState } from 'react';
import { BellRing, CheckCircle2, Clock, Sparkles, Users, XCircle } from 'lucide-react';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem, type WaitlistEntry } from '../../hooks/useRestoraEcosystem';
import { CrystalPrimaryButton, CrystalSecondaryButton } from '../crystal';
import { useToast } from '../ui';

interface SmartWaitlistDrawerCardProps {
  restaurantId: string;
  restaurantName: string;
  date: string;
  requestedTime: string;
  partySize: number;
  seatingPreference: string;
  guestName: string;
  guestPhone: string;
  onClaimAvailableSlot: (claimedTime: string) => void;
}

const ALTERNATIVE_TIMES = ['18:30', '19:30', '21:15', '22:00'];

export const SmartWaitlistDrawerCard: React.FC<SmartWaitlistDrawerCardProps> = ({
  restaurantId,
  restaurantName,
  date,
  requestedTime,
  partySize,
  seatingPreference,
  guestName,
  guestPhone,
  onClaimAvailableSlot,
}) => {
  const { joinWaitlist, markWaitlistTableAvailable, cancelWaitlistEntry, waitlistEntries } =
    useRestoraEcosystem();
  const { pushNotification } = useOrderTracking();
  const { toast } = useToast();

  const [selectedAlternatives, setSelectedAlternatives] = useState<string[]>(['19:30', '21:15']);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState(guestName || 'Ananya Sharma');
  const [phoneInput, setPhoneInput] = useState(guestPhone || '+91 98201 44120');

  const activeEntry: WaitlistEntry | undefined = activeEntryId
    ? waitlistEntries.find((w) => w.id === activeEntryId)
    : undefined;

  const toggleAlternativeTime = (slot: string) => {
    setSelectedAlternatives((prev) =>
      prev.includes(slot) ? prev.filter((t) => t !== slot) : [...prev, slot]
    );
  };

  const handleJoinWaitlist = () => {
    const entry = joinWaitlist({
      restaurantId,
      restaurantName,
      guestName: nameInput.trim() || 'Ananya Sharma',
      guestPhone: phoneInput.trim() || '+91 98201 44120',
      partySize,
      preferredSeating: seatingPreference,
      requestedDate: date,
      requestedTime,
      alternativeTimes: selectedAlternatives,
      notes: `Requested ${date} at ${requestedTime}. Flexible alternatives: ${selectedAlternatives.join(', ') || 'Any open slot'}.`,
    });
    setActiveEntryId(entry.id);
    toast({
      title: `Joined Waitlist (#${entry.queuePosition})`,
      description: `Simulated queue position #${entry.queuePosition} for ${restaurantName}.`,
      variant: 'success',
    });
  };

  const handleSimulateSlotOpen = () => {
    if (!activeEntry) return;
    markWaitlistTableAvailable(activeEntry.id);
    const openTime = selectedAlternatives[0] ?? requestedTime;
    pushNotification({
      title: 'Waitlist Slot Now Available',
      description: `A ${seatingPreference} table for ${partySize} guests just opened at ${restaurantName} (${openTime}). Simulated waitlist alert.`,
      restaurantName,
    });
    toast({
      title: 'Simulated Slot Available',
      description: `A table just opened for ${openTime}. You can claim it now.`,
      variant: 'success',
    });
  };

  const handleCancelWaitlist = () => {
    if (!activeEntry) return;
    cancelWaitlistEntry(activeEntry.id);
    setActiveEntryId(null);
    toast({
      title: 'Waitlist Cancelled',
      description: 'Your simulated queue hold has been released.',
      variant: 'info',
    });
  };

  return (
    <div className="mt-4 rounded-[22px] border border-amber-300/70 bg-gradient-to-br from-amber-50/85 via-white/85 to-[#EFEAF7]/85 p-4 sm:p-5 backdrop-blur-xl shadow-[0_14px_34px_-14px_rgba(111,78,55,0.22)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-amber-800">
            <Clock className="h-3.5 w-3.5" />
            Peak Slot Full · Smart Waitlist (Simulated)
          </span>
          <h4 className="mt-1 text-base font-semibold text-[#2A1D15]">
            {requestedTime} on {date} is currently Waitlist Only
          </h4>
          <p className="mt-0.5 text-xs text-[#6B5A4E]">
            Join the priority simulated queue, choose preferred alternative times, and receive an instant simulated opening alert.
          </p>
        </div>
      </div>

      {!activeEntry || activeEntry.status === 'cancelled' ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#4E3B2F]">
              Preferred alternative times (optional)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALTERNATIVE_TIMES.map((slot) => {
                const chosen = selectedAlternatives.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleAlternativeTime(slot)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      chosen
                        ? 'bg-[#6F4E37] text-white shadow-sm'
                        : 'border border-[#D8CFC8] bg-white/80 text-[#4E3B2F] hover:bg-white'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B5A4E]">
                Guest Name
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-sm text-[#2A1D15] outline-none focus:border-[#6F4E37]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B5A4E]">
                Alert Contact Phone
              </label>
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-sm text-[#2A1D15] outline-none focus:border-[#6F4E37]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CrystalPrimaryButton type="button" onClick={handleJoinWaitlist}>
              <Sparkles className="h-4 w-4 mr-1.5" />
              Join Simulated Waitlist
            </CrystalPrimaryButton>
            <span className="text-xs text-[#7A6A5F]">
              Or pick any green / amber time slot above for instant booking.
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-white/90 bg-white/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6F4E37]">
                Live Demo Waitlist Status
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <span className="text-lg font-bold text-[#2A1D15]">
                  {activeEntry.status === 'table_available'
                    ? 'Slot Ready to Claim!'
                    : `Queue Position #${activeEntry.queuePosition}`}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#E6E0F0]/80 px-2.5 py-0.5 text-xs font-semibold text-[#4E3B2F]">
                  <Users className="h-3.5 w-3.5" />
                  {activeEntry.partySize} Guests
                </span>
                {activeEntry.status !== 'table_available' && (
                  <span className="text-xs font-medium text-[#6B5A4E]">
                    Est. wait ~{activeEntry.estimatedWaitMinutes} mins
                  </span>
                )}
              </div>
              {activeEntry.alternativeTimes && activeEntry.alternativeTimes.length > 0 && (
                <p className="mt-1.5 text-xs text-[#6B5A4E]">
                  Preferred alternatives: {activeEntry.alternativeTimes.join(' · ')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeEntry.status !== 'table_available' ? (
                <CrystalPrimaryButton
                  type="button"
                  size="sm"
                  onClick={handleSimulateSlotOpen}
                >
                  <BellRing className="h-3.5 w-3.5 mr-1.5" />
                  Simulate Slot Available Alert
                </CrystalPrimaryButton>
              ) : (
                <CrystalPrimaryButton
                  type="button"
                  size="sm"
                  onClick={() =>
                    onClaimAvailableSlot(selectedAlternatives[0] ?? '19:30')
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  Claim Open Slot ({selectedAlternatives[0] ?? '19:30'})
                </CrystalPrimaryButton>
              )}
              <CrystalSecondaryButton
                type="button"
                size="sm"
                onClick={handleCancelWaitlist}
              >
                <XCircle className="h-3.5 w-3.5 mr-1" />
                Cancel Waitlist
              </CrystalSecondaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
