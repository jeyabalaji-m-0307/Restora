import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase as defaultSupabase } from '../lib/supabase';
import type { QrCode, QrMenuPayload, ServiceRequestType, ServiceResult } from '../types';

export interface QrOrderLineInput {
  menu_item_id: string;
  quantity: number;
  notes?: string;
}

export function createQrMenuService(client: SupabaseClient | null) {
  return {
    async resolveMenuByToken(token: string): Promise<ServiceResult<QrMenuPayload | null>> {
      if (!client) {
        return { data: null, status: 'unconfigured', error: null };
      }

      const { data, error } = await client.rpc('resolve_qr_menu', {
        p_token: token.trim(),
      });

      if (error) {
        return { data: null, status: 'error', error: error.message };
      }

      return {
        data: (data as QrMenuPayload | null) ?? null,
        status: 'success',
        error: null,
      };
    },

    async submitQrOrder(params: {
      token: string;
      guestName?: string;
      notes?: string;
      items: QrOrderLineInput[];
    }): Promise<{
      data: { order_id: string; order_number: string; total_cents: number; status: string } | null;
      error: string | null;
    }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('submit_qr_order', {
        p_token: params.token.trim(),
        p_guest_name: params.guestName || null,
        p_notes: params.notes || null,
        p_items: params.items,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return {
        data: data as { order_id: string; order_number: string; total_cents: number; status: string },
        error: null,
      };
    },

    async submitServiceRequest(params: {
      token: string;
      requestType: ServiceRequestType;
      notes?: string;
    }): Promise<{
      data: { service_request_id: string; status: string; routed_to_waiter: boolean } | null;
      error: string | null;
    }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('submit_service_request', {
        p_token: params.token.trim(),
        p_request_type: params.requestType,
        p_notes: params.notes || null,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return {
        data: data as { service_request_id: string; status: string; routed_to_waiter: boolean },
        error: null,
      };
    },

    async generateTableQrToken(tableId: string): Promise<{ data: QrCode | null; error: string | null }> {
      if (!client) {
        return { data: null, error: 'Supabase is not configured.' };
      }

      const { data, error } = await client.rpc('generate_table_qr_token', {
        p_table_id: tableId,
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return { data: data as QrCode, error: null };
    },
  };
}

export const qrMenuService = createQrMenuService(defaultSupabase);
