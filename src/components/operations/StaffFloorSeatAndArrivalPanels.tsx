import React, { useMemo, useState } from 'react';
import {
  Armchair,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { isDemoModeEnabled } from '../../config/environment';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  getNextArrivalStatus,
  GUEST_ARRIVAL_LABELS,
  type GuestArrivalStatus,
} from '../../services/operations/operationsCommandRules';
import type { SeatStatus } from '../../services/virtualDining/virtualDiningTypes';

const ARRIVAL_BADGE_TONE: Record<GuestArrivalStatus, string> = {
  expected: 'bg-[#E6E0F0]/85 text-[#4A3323] dark:bg-white/12 dark:text-[#E6E0F0]',
  checked_in: 'bg-amber-500/18 text-amber-900 dark:text-amber-200',
  seated: 'bg-[#6F4E37] text-white',
  completed: 'bg-emerald-600/18 text-emerald-800 dark:text-emerald-300',
  no_show: 'bg-rose-500/18 text-rose-700 dark:text-rose-300',
};

const SEAT_STATUS_ORDER: SeatStatus[] = ['available', 'reserved', 'occupied', 'unavailable'];

const SEAT_STATUS_STYLE: Record<SeatStatus, string> = {
  available:
    'bg-emerald-600/14 border-emerald-600/30 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-600/25',
  reserved:
    'bg-amber-500/16 border-amber-600/35 text-amber-900 dark:text-amber-200 hover:bg-amber-500/25',
  occupied:
    'bg-[#6F4E37] border-[#6F4E37] text-white hover:brightness-110',
  unavailable:
    'bg-stone-400/20 border-stone-500/30 text-stone-700 dark:text-stone-300 hover:bg-stone-400/30',
};

export const StaffGuestArrivalDesk: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { toast } = useToast();
  const { bookings, tables, updateTableStatus, updateBookingStatus } = useOrderTracking();
  const { guestArrivalByBookingId, updateGuestArrivalStatus } = useRestora3Ecosystem();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const enrichedBookings = useMemo(
    () =>
      bookings.map((b) => {
        const defaultArrival: GuestArrivalStatus =
          b.status === 'completed'
            ? 'completed'
            : b.status === 'cancelled'
            ? 'no_show'
            : 'expected';
        return {
          ...b,
          arrivalStatus: guestArrivalByBookingId[b.id] ?? b.arrivalStatus ?? defaultArrival,
        };
      }),
    [bookings, guestArrivalByBookingId]
  );

  const visibleBookings = useMemo(() => {
    const list =
      statusFilter === 'all'
        ? enrichedBookings
        : enrichedBookings.filter((b) => b.arrivalStatus === statusFilter);
    return compact ? list.slice(0, 4) : list;
  }, [compact, enrichedBookings, statusFilter]);

  const handleSetArrival = (
    bookingId: string,
    guestName: string,
    tableNumber: string,
    nextStatus: GuestArrivalStatus
  ) => {
    updateGuestArrivalStatus(bookingId, guestName, nextStatus);
    const matchedTable = tables.find((t) => t.tableNumber === tableNumber);
    if (nextStatus === 'checked_in') {
      updateBookingStatus(bookingId, 'confirmed', 'checked_in');
    } else if (nextStatus === 'seated') {
      updateBookingStatus(bookingId, 'confirmed', 'seated');
      if (matchedTable) updateTableStatus(matchedTable.id, 'occupied');
    } else if (nextStatus === 'completed') {
      updateBookingStatus(bookingId, 'completed', 'completed');
      if (matchedTable) updateTableStatus(matchedTable.id, 'cleaning');
    } else if (nextStatus === 'no_show') {
      updateBookingStatus(bookingId, 'cancelled', 'no_show');
      if (matchedTable) updateTableStatus(matchedTable.id, 'available');
    } else {
      updateBookingStatus(bookingId, 'pending', 'expected');
    }
    toast({
      title: `${guestName} marked ${GUEST_ARRIVAL_LABELS[nextStatus]}`,
      description:
        nextStatus === 'seated'
          ? `Table ${tableNumber} synced to Occupied across Floor & Owner portals.`
          : nextStatus === 'completed'
          ? `Table ${tableNumber} queued for Cleaning.`
          : isDemoModeEnabled()
          ? 'Arrival desk updated in shared session state.'
          : 'Arrival status saved live to Supabase reservations.',
      variant: 'success',
    });
  };

  return (
    <GlassCard variant="strong" className="p-5 space-y-4" data-testid="staff-guest-arrival-desk">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <CalendarCheck className="h-3.5 w-3.5" />
            Host &amp; Floor Arrival Sync
          </p>
          <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Incoming Reservations &amp; Guest Arrival Status
          </h2>
        </div>

        <LiquidGlassTabs
          layoutGroupId={compact ? 'staff-arrival-tabs-compact' : 'staff-arrival-tabs-full'}
          size="sm"
          activeId={statusFilter}
          onChange={setStatusFilter}
          tabs={[
            { id: 'all', label: 'All', count: enrichedBookings.length },
            {
              id: 'expected',
              label: 'Expected',
              count: enrichedBookings.filter((b) => b.arrivalStatus === 'expected').length,
            },
            {
              id: 'checked_in',
              label: 'Checked In',
              count: enrichedBookings.filter((b) => b.arrivalStatus === 'checked_in').length,
            },
            {
              id: 'seated',
              label: 'Seated',
              count: enrichedBookings.filter((b) => b.arrivalStatus === 'seated').length,
            },
          ]}
        />
      </div>

      {visibleBookings.length === 0 ? (
        <div className="p-6 rounded-xl bg-[#F7F4FA]/70 dark:bg-white/4 border border-dashed border-[#6F4E37]/18 text-center text-xs text-[var(--role-text-muted)]">
          No reservations in this arrival stage.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleBookings.map((b) => {
            const nextStatus = getNextArrivalStatus(b.arrivalStatus);
            return (
              <div
                key={b.id}
                data-testid={`arrival-card-${b.bookingCode}`}
                className="p-4 rounded-2xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {b.bookingCode} · Table {b.tableNumber} ({b.section})
                    </span>
                    <span
                      data-testid={`arrival-status-${b.bookingCode}`}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${ARRIVAL_BADGE_TONE[b.arrivalStatus]}`}
                    >
                      {GUEST_ARRIVAL_LABELS[b.arrivalStatus]}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {b.guestName}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {b.date} at {b.time} · {b.partySize} guests
                    {b.specialRequests ? ` · “${b.specialRequests}”` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/8">
                  {nextStatus ? (
                    <CrystalPrimaryButton
                      size="sm"
                      data-testid={`arrival-advance-${b.bookingCode}`}
                      onClick={() => handleSetArrival(b.id, b.guestName, b.tableNumber, nextStatus)}
                      leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                    >
                      Mark {GUEST_ARRIVAL_LABELS[nextStatus]}
                      <ArrowRight className="h-3 w-3 ml-1" />
                    </CrystalPrimaryButton>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Visit Closed
                    </span>
                  )}
                  {b.arrivalStatus !== 'no_show' && b.arrivalStatus !== 'completed' && (
                    <CrystalSecondaryButton
                      size="sm"
                      onClick={() => handleSetArrival(b.id, b.guestName, b.tableNumber, 'no_show')}
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                    >
                      No-Show
                    </CrystalSecondaryButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
};

export const StaffIndividualSeatBoard: React.FC = () => {
  const { toast } = useToast();
  const { getLayout, setSeatStatus } = useVirtualDining();
  const { bookings } = useOrderTracking();
  const { restaurants } = useLiveCatalog();
  const demoAllowed = isDemoModeEnabled();
  const restaurantId = demoAllowed
    ? 'demo-rest-surya-mahal'
    : (bookings[0]?.restaurantId ?? restaurants[0]?.id ?? '');
  const layout = getLayout(restaurantId || 'unassigned');
  const [zoneFilter, setZoneFilter] = useState<string>('all');

  const seatSummary = useMemo(() => {
    let available = 0;
    let reserved = 0;
    let occupied = 0;
    let unavailable = 0;
    for (const f of Array.isArray(layout?.furniture) ? layout.furniture : []) {
      for (const s of Array.isArray(f?.seats) ? f.seats : []) {
        if (s.status === 'available') available += 1;
        else if (s.status === 'reserved') reserved += 1;
        else if (s.status === 'occupied') occupied += 1;
        else unavailable += 1;
      }
    }
    return { available, reserved, occupied, unavailable, total: available + reserved + occupied + unavailable };
  }, [layout]);

  const visibleFurniture = useMemo(
    () =>
      zoneFilter === 'all'
        ? layout.furniture
        : layout.furniture.filter((f) => f.zoneId === zoneFilter),
    [layout.furniture, zoneFilter]
  );

  const handleCycleSeat = (furnitureId: string, seatId: string, seatCode: string, current: SeatStatus) => {
    const idx = SEAT_STATUS_ORDER.indexOf(current);
    const next = SEAT_STATUS_ORDER[(idx + 1) % SEAT_STATUS_ORDER.length];
    setSeatStatus(restaurantId, furnitureId, seatId, next);
    toast({
      title: `Seat ${seatCode} → ${next.toUpperCase()}`,
      description: 'Synced immediately with 3D Virtual Dining & Owner Studio.',
      variant: 'info',
    });
  };

  return (
    <GlassCard variant="strong" className="p-5 space-y-4" data-testid="staff-individual-seat-board">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Armchair className="h-3.5 w-3.5" />
            Live 3D Spatial Seat Sync
          </p>
          <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Individual Seat Status Matrix ({seatSummary.total} Seats)
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Click any individual seat pill to cycle status (Available → Reserved → Occupied → Unavailable). Changes reflect immediately in Customer 3D Virtual Dining.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-600/14 text-emerald-800 dark:text-emerald-200 tabular-nums">
            Available: {seatSummary.available}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/16 text-amber-900 dark:text-amber-200 tabular-nums">
            Reserved: {seatSummary.reserved}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#6F4E37] text-white tabular-nums">
            Occupied: {seatSummary.occupied}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-stone-400/20 text-stone-700 dark:text-stone-300 tabular-nums">
            Unavailable: {seatSummary.unavailable}
          </span>
        </div>
      </div>

      {/* Zone Filters */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setZoneFilter('all')}
          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
            zoneFilter === 'all'
              ? 'bg-[#6F4E37] text-white'
              : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0]'
          }`}
        >
          All Zones ({layout.furniture.length})
        </button>
        {layout.zones
          .filter((z) => layout.furniture.some((f) => f.zoneId === z.id))
          .map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setZoneFilter(z.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                zoneFilter === z.id
                  ? 'bg-[#6F4E37] text-white'
                  : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0]'
              }`}
            >
              {z.shortLabel}
            </button>
          ))}
      </div>

      {/* Furniture & Individual Seats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {visibleFurniture.map((item) => {
          const zoneName = layout.zones.find((z) => z.id === item.zoneId)?.shortLabel ?? item.zoneId;
          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                    {zoneName} · {item.code}
                  </p>
                  <h3 className="text-sm font-extrabold truncate">{item.label}</h3>
                </div>
                <span className="text-[11px] font-bold text-[var(--role-text-muted)] tabular-nums shrink-0">
                  {(Array.isArray(item.seats) ? item.seats : []).filter((s) => s.status === 'available').length}/{(Array.isArray(item.seats) ? item.seats : []).length} free
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(Array.isArray(item.seats) ? item.seats : []).map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    data-testid={`staff-seat-btn-${seat.seatCode}`}
                    onClick={() => handleCycleSeat(item.id, seat.id, seat.seatCode, seat.status)}
                    className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${SEAT_STATUS_STYLE[seat.status]}`}
                  >
                    <p className="font-mono text-[11px] font-extrabold leading-tight">
                      {seat.seatCode}
                    </p>
                    <p className="text-[10px] font-semibold capitalize opacity-90">
                      {seat.status}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
};
