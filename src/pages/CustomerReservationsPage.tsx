import React, { useCallback, useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, Clock, Store, Users } from 'lucide-react';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  useToast,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { canCustomerChangeReservation, formatTime12Hour } from '../lib/reservationRules';
import { restaurantFormSchema, type RestaurantFormValues } from '../lib/validation';
import { reservationService } from '../services/reservationService';
import { portalService } from '../services/portalService';
import { supabase } from '../lib/supabase';
import type { Reservation, ReservationStatus } from '../types';

function statusBadgeVariant(status: ReservationStatus) {
  if (status === 'confirmed' || status === 'completed') return 'forest' as const;
  if (status === 'pending') return 'warning' as const;
  if (status === 'rejected' || status === 'cancelled' || status === 'no_show') return 'danger' as const;
  return 'neutral' as const;
}

export const CustomerReservationsPage: React.FC = () => {
  const { user, role } = useAuth();
  const { toast } = useToast();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const resChannelSuffix = useId().replace(/:/g, '');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editPartySize, setEditPartySize] = useState(2);
  const [editRequests, setEditRequests] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const {
    register: registerVenue,
    handleSubmit: handleVenueSubmit,
    reset: resetVenue,
    formState: { errors: venueErrors, isSubmitting: submittingVenue },
  } = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: { price_tier: 2 },
  });

  const loadReservations = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const res = await reservationService.getMyReservations(user.id);
    setReservations(res.data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadReservations();
  }, [loadReservations]);

  // Realtime updates for customer's own reservations
  useEffect(() => {
    if (!supabase || !user) return;
    const channel = supabase
      .channel(`customer-reservations:${user.id}:${resChannelSuffix}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
          filter: `customer_profile_id=eq.${user.id}`,
        },
        () => {
          void loadReservations();
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [loadReservations, resChannelSuffix, user]);

  const openModifyModal = (res: Reservation) => {
    setEditing(res);
    setEditDate(res.reservation_date);
    setEditTime(res.start_time.slice(0, 5));
    setEditPartySize(res.party_size);
    setEditRequests(res.special_requests ?? '');
  };

  const handleSaveModification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    const { error } = await reservationService.modifyReservation({
      reservationId: editing.id,
      reservationDate: editDate,
      startTime: editTime,
      partySize: editPartySize,
      specialRequests: editRequests,
    });
    setSavingEdit(false);

    if (error) {
      toast({ title: 'Could not modify reservation', description: error, variant: 'error' });
      return;
    }

    toast({ title: 'Reservation updated', description: `Booking ${editing.booking_code} saved.`, variant: 'success' });
    setEditing(null);
    await loadReservations();
  };

  const handleCancel = async (res: Reservation) => {
    const { error } = await reservationService.cancelReservation(res.id, 'Cancelled by customer');
    if (error) {
      toast({ title: 'Cancellation blocked', description: error, variant: 'error' });
      return;
    }
    toast({ title: 'Reservation cancelled', description: `Booking ${res.booking_code} cancelled.`, variant: 'info' });
    await loadReservations();
  };

  const onApplyRestaurant = async (values: RestaurantFormValues) => {
    if (!user) return;
    const { error } = await portalService.registerRestaurant(user.id, values);
    if (error) {
      toast({ title: 'Submission failed', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Application submitted',
      description: 'Your restaurant is in the Super Admin approval queue.',
      variant: 'success',
    });
    resetVenue();
    setApplyModalOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717]">
            My Reservations
          </h1>
          <p className="text-sm text-[#171717]/65 mt-1">
            Track upcoming seatings, booking codes, and history. Online changes close 2 hours before seating.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {role === 'customer' && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Store className="h-4 w-4" />}
              onClick={() => setApplyModalOpen(true)}
            >
              Register a Restaurant
            </Button>
          )}
          <ButtonLink to="/restaurants" size="sm">
            Book a Table
          </ButtonLink>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" rounded="2xl" />
          <Skeleton className="h-28 w-full" rounded="2xl" />
        </div>
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6 text-[#F05A45]" />}
          title="No reservations yet"
          description="Explore approved RESTORA restaurants and reserve your next table in real time."
          action={<ButtonLink to="/restaurants">Explore Restaurants</ButtonLink>}
        />
      ) : (
        <div className="space-y-4">
          {reservations.map((res) => {
            const policy = canCustomerChangeReservation(
              res.reservation_date,
              res.start_time,
              res.status
            );

            return (
              <Card key={res.id} padding="md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#171717] bg-[#F5F3EF] px-2 py-0.5 rounded">
                        {res.booking_code}
                      </span>
                      <Badge variant={statusBadgeVariant(res.status)}>{res.status}</Badge>
                    </div>

                    <h2 className="text-lg font-bold text-[#171717]">
                      {res.restaurant?.name ?? 'Restaurant'}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#171717]/70">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#F05A45]" />
                        {res.reservation_date}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#171717]/50" />
                        {formatTime12Hour(res.start_time)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-[#287A61]" />
                        {res.party_size} guests
                      </span>
                      {res.table && (
                        <span>
                          Table {res.table.table_number} ({res.table.section})
                        </span>
                      )}
                    </div>

                    {res.special_requests && (
                      <p className="text-xs text-[#171717]/60">Note: {res.special_requests}</p>
                    )}
                    {!policy.allowed && (res.status === 'pending' || res.status === 'confirmed') && (
                      <p className="text-xs text-[#B45309] font-medium">{policy.reason}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {policy.allowed && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => openModifyModal(res)}>
                          Modify
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => void handleCancel(res)}>
                          Cancel
                        </Button>
                      </>
                    )}
                    <ButtonLink to={`/restaurants/${res.restaurant_id}`} variant="ghost" size="sm">
                      View venue
                    </ButtonLink>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modify Reservation Modal */}
      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Modify ${editing?.booking_code ?? ''}`}
        description="Updates are verified against operating hours, table capacity, and simulated table availability."
        size="sm"
      >
        <form onSubmit={handleSaveModification} className="space-y-4">
          <Input
            label="Reservation date"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
            required
          />
          <Input
            label="Seating time"
            type="time"
            value={editTime}
            onChange={(e) => setEditTime(e.target.value)}
            required
          />
          <Input
            label="Party size"
            type="number"
            min={1}
            max={30}
            value={editPartySize}
            onChange={(e) => setEditPartySize(Number(e.target.value))}
            required
          />
          <Input
            label="Special requests"
            value={editRequests}
            onChange={(e) => setEditRequests(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditing(null)}>
              Close
            </Button>
            <Button type="submit" isLoading={savingEdit}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Register Restaurant Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title="Register Your Restaurant"
        description="Submitted venues enter the Super Admin approval queue. Once approved, your account unlocks the Owner Portal."
        size="md"
      >
        <form onSubmit={handleVenueSubmit(onApplyRestaurant)} className="space-y-3.5" noValidate>
          <Input label="Restaurant name" error={venueErrors.name?.message} {...registerVenue('name')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Cuisine" error={venueErrors.cuisine?.message} {...registerVenue('cuisine')} />
            <Input label="City" error={venueErrors.city?.message} {...registerVenue('city')} />
          </div>
          <Input label="Street address" error={venueErrors.address?.message} {...registerVenue('address')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Neighborhood" {...registerVenue('neighborhood')} />
            <div>
              <label htmlFor="venue-price" className="block text-sm font-medium text-[#171717] mb-1.5">
                Price range
              </label>
              <select
                id="venue-price"
                className="w-full h-11 px-3 rounded-xl border border-[#171717]/15 text-sm bg-white"
                {...registerVenue('price_tier', { valueAsNumber: true })}
              >
                <option value={1}>$ — Casual</option>
                <option value={2}>$$ — Moderate</option>
                <option value={3}>$$$ — Upscale</option>
                <option value={4}>$$$$ — Fine Dining</option>
              </select>
            </div>
          </div>
          <Input label="Description" {...registerVenue('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setApplyModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submittingVenue}>
              Submit for approval
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
