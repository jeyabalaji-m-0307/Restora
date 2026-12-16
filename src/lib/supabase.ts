import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { validateSupabaseEnv, type SupabaseConfigStatus } from './supabaseConfig';

const supabaseUrl =
  typeof import.meta.env !== 'undefined'
    ? (import.meta.env.VITE_SUPABASE_URL as string | undefined)
    : undefined;
const supabaseAnonKey =
  typeof import.meta.env !== 'undefined'
    ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
    : undefined;

export const supabaseConfigStatus: SupabaseConfigStatus = validateSupabaseEnv({
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
});

export const isSupabaseConfigured: boolean = supabaseConfigStatus.isConfigured;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!.trim(), supabaseAnonKey!.trim(), {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
