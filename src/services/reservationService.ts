import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase as defaultSupabase } from '../lib/supabase';
import { livePlatformService } from './livePlatformService';
import type { AvailableTableOption, Reservation, ServiceResult } from '../types';

export function createReservationService(client: SupabaseClient | null) {
  return {
    async getAvailableTables(params: {
      restaurantId: string;
      reservationDate: string;
      startTime: string;
      partySize: number;
      durationMinutes?: number;
    }): Promise<ServiceResult<AvailableTableOption[]>> {
      if (!client) {
        return { data: [], status: 'unconfigured', error: null };
      }

      const { data, error } = await client.rpc('get_available_tables', {
        p_restaurant_id: params.restaurantId,
        p_reservation_date: params.reservationDate,
        p_start_time: params.startTime,
        p_party_size: params.partySize,
        p_duration_minutes: params.durationMinutes ?? null,
      });

      if (error) {
        return { data: [], status: 'error', error: error.message };
      }

      return {
        data: (data ?? []) as AvailableTableOption[],
        status: 'success',
        error: null,
      };
    },

    async createReservation(params: {
      restaurantId: string;
      tableId: string;
      reservationDate: string;
      startTime: string;
      partySize: number;
      guestName: string;
      guestEmail: string;
      guestPhone?: string;
      specialRequests?: string;
      durationMinutes?: number;
    }): Promise<{
      data: Reservation | null;
      error: string | null;
      emailDispatch?: { sent: boolean; status: string; error: string | null };
    }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('create_reservation', {
        p_restaurant_id: params.restaurantId,
        p_table_id: params.tableId,
        p_reservation_date: params.reservationDate,
        p_start_time: params.startTime,
        p_party_size: params.partySize,
        p_guest_name: params.guestName,
        p_guest_email: params.guestEmail,
        p_guest_phone: params.guestPhone || null,
        p_special_requests: params.specialRequests || null,
        p_duration_minutes: params.durationMinutes ?? null,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      const saved = data as Reservation;
      let emailDispatch: { sent: boolean; status: string; error: string | null } | undefined;
      try {
        const res = await livePlatformService.dispatchBookingEmail(saved.id);
        emailDispatch = { sent: res.sent, status: res.status, error: res.error };
      } catch {
        emailDispatch = { sent: false, status: 'failed', error: 'Dispatch invocation error' };
      }

      return { data: saved, error: null, emailDispatch };
    },

    async modifyReservation(params: {
      reservationId: string;
      reservationDate: string;
      startTime: string;
      partySize: number;
      tableId?: string;
      specialRequests?: string;
    }): Promise<{ data: Reservation | null; error: string | null }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('modify_reservation', {
        p_reservation_id: params.reservationId,
        p_reservation_date: params.reservationDate,
        p_start_time: params.startTime,
        p_party_size: params.partySize,
        p_table_id: params.tableId ?? null,
        p_special_requests: params.specialRequests ?? null,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return { data: data as Reservation, error: null };
    },

    async cancelReservation(
      reservationId: string,
      reason?: string
    ): Promise<{ data: Reservation | null; error: string | null }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('cancel_reservation', {
        p_reservation_id: reservationId,
        p_reason: reason || null,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      const cancelled = data as Reservation;
      try {
        await livePlatformService.dispatchBookingEmail(cancelled.id, 'booking_cancellation');
      } catch {
        // Non-fatal: cancellation already committed in PostgreSQL
      }

      return { data: cancelled, error: null };
    },

    async getMyReservations(userId: string): Promise<ServiceResult<Reservation[]>> {
      if (!client) {
        return { data: [], status: 'unconfigured', error: null };
      }

      const { data, error } = await client
        .from('reservations')
        .select(
          `id, booking_code, restaurant_id, table_id, customer_profile_id, guest_name, guest_email,
           guest_phone, party_size, reservation_date, start_time, duration_minutes, status,
           special_requests, cancellation_reason, created_at,
           restaurant:restaurants(id, name, city, address, cover_image_url),
           table:restaurant_tables(id, table_number, label, section, capacity)`
        )
        .eq('customer_profile_id', userId)
        .order('reservation_date', { ascending: false })
        .order('start_time', { ascending: false });

      if (error) {
        return { data: [], status: 'error', error: error.message };
      }

      return {
        data: (data ?? []) as unknown as Reservation[],
        status: 'success',
        error: null,
      };
    },
  };
}

export const reservationService = createReservationService(defaultSupabase);
