import React from 'react';
import {
  Armchair,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  MapPin,
  QrCode,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DemoReservation } from '../../data/indianDemoData';
import { buildBookingHistory } from '../../services/reservations/reservationEcosystemRules';
import { CrystalSecondaryButton, GlassModal } from '../crystal';

interface DigitalBookingPassModalProps {
  booking: DemoReservation | null;
  isOpen: boolean;
  onClose: () => void;
}

const PAYMENT_LABEL: Record<NonNullable<DemoReservation['paymentOption']>, string> = {
  pay_at_venue: 'Pay at Venue (₹0 Due Now)',
  demo_upi: 'Simulated UPI Hold',
  demo_card: 'Simulated Card Authorization',
  demo_wallet: 'RESTORA Demo Wallet',
};

export const DigitalBookingPassModal: React.FC<DigitalBookingPassModalProps> = ({
  booking,
  isOpen,
  onClose,
}) => {
  if (!booking) return null;

  const history = buildBookingHistory(booking);

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      title="Digital Booking Pass"
      subtitle={`Demo Confirmation ${booking.bookingCode} · Simulated Hospitality Pass`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Luxury Boarding Pass Surface */}
        <div className="relative overflow-hidden rounded-[24px] border border-white/85 bg-gradient-to-br from-[#2B1D16] via-[#4A3224] to-[#6F4E37] p-5 sm:p-6 text-white shadow-[0_20px_50px_-15px_rgba(44,30,22,0.5)]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E6E0F0]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>RESTORA 5.0 · Simulated Confirmation</span>
              </div>
              <h3 className="mt-1.5 text-xl font-bold tracking-tight">
                {booking.restaurantName}
              </h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-white/80">
                {booking.propertyName && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {booking.propertyName}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {booking.city}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-white/25 bg-white/10 px-3.5 py-2 text-right backdrop-blur-md">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/70">
                Confirmation No.
              </p>
              <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-white">
                {booking.bookingCode}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/70">
                <Calendar className="h-3 w-3" /> Date
              </p>
              <p className="mt-1 text-sm font-semibold">{booking.date}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/70">
                <Clock className="h-3 w-3" /> Time
              </p>
              <p className="mt-1 text-sm font-semibold">{booking.time}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/70">
                <Users className="h-3 w-3" /> Guests
              </p>
              <p className="mt-1 text-sm font-semibold">{booking.partySize} Guests</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/70">
                <Armchair className="h-3 w-3" /> Table
              </p>
              <p className="mt-1 text-sm font-semibold">
                {booking.tableNumber} · {booking.section}
              </p>
            </div>
          </div>

          {/* Seat Selection, Occasion & QR Check-in Row */}
          <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-white/15 bg-black/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 text-xs text-white/90">
              <p>
                <span className="text-white/65">Guest: </span>
                <span className="font-semibold">{booking.guestName}</span> ({booking.guestPhone})
              </p>
              {booking.selectedSeatCodes && booking.selectedSeatCodes.length > 0 && (
                <p>
                  <span className="text-white/65">3D Individual Seats: </span>
                  <span className="font-semibold text-[#E6E0F0]">
                    {booking.selectedSeatCodes.join(', ')}
                    {booking.selectedSeatType ? ` · ${booking.selectedSeatType}` : ''}
                  </span>
                </p>
              )}
              {booking.tableArrangement && (
                <p>
                  <span className="text-white/65">Group Arrangement: </span>
                  <span className="font-semibold">{booking.tableArrangement}</span>
                </p>
              )}
              {booking.occasion && (
                <p>
                  <span className="text-white/65">Occasion: </span>
                  <span className="font-semibold">{booking.occasion}</span>
                </p>
              )}
              <p className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[#E6E0F0]" />
                <span>
                  {booking.paymentOption
                    ? PAYMENT_LABEL[booking.paymentOption]
                    : 'Pay at Venue (Simulated)'}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-white p-3 text-[#2A1D15]">
              <QrCode className="h-14 w-14 text-[#2A1D15]" />
              <div className="text-[11px] leading-tight">
                <p className="font-bold uppercase tracking-[0.12em] text-[#6F4E37]">
                  Host Check-In
                </p>
                <p className="mt-0.5 font-mono font-semibold">{booking.bookingCode}</p>
                <p className="mt-0.5 text-[10px] text-[#6B5A4E]">Simulated QR Pass</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reservation History Timeline */}
        <div className="rounded-2xl border border-[#E5E4E2]/90 bg-white/75 p-4 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#6F4E37]">
            <History className="h-3.5 w-3.5" />
            <span>Reservation History</span>
          </div>
          <ol className="mt-3 space-y-2.5">
            {history.map((item, idx) => (
              <li key={`${item.timestamp}-${idx}`} className="flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6F4E37]" />
                <div>
                  <p className="font-medium text-[#2A1D15]">{item.label}</p>
                  <p className="text-[11px] text-[#7A6A5F]">{item.timestamp}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex justify-end">
          <CrystalSecondaryButton type="button" onClick={onClose}>
            Close Pass
          </CrystalSecondaryButton>
        </div>
      </div>
    </GlassModal>
  );
};
