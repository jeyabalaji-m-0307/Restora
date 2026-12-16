import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

export interface RealtimeTableSpec {
  table: string;
  filter?: string;
  event?: '*' | 'INSERT' | 'UPDATE' | 'DELETE';
}

export interface SubscribeRealtimeOptions {
  client: SupabaseClient;
  channelName: string;
  tables: RealtimeTableSpec[];
  onSync: () => void;
  debounceMs?: number;
  refreshOnFocus?: boolean;
}

/**
 * Creates a debounced scheduler so bursts of Realtime postgres_changes events
 * collapse into a single idempotent backend refetch without overlapping churn.
 */
export function createDebouncedSync(fn: () => void, delayMs = 140): {
  trigger: () => void;
  cancel: () => void;
} {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  return {
    trigger: () => {
      if (timerId !== null) clearTimeout(timerId);
      timerId = setTimeout(() => {
        timerId = null;
        fn();
      }, delayMs);
    },
    cancel: () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    },
  };
}

/**
 * Subscribes a Supabase Realtime channel across one or more Postgres tables
 * and automatically triggers debounced recovery syncs on online/visibility return.
 */
export function subscribeTablesWithReconnect(options: SubscribeRealtimeOptions): () => void {
  const {
    client,
    channelName,
    tables,
    onSync,
    debounceMs = 140,
    refreshOnFocus = true,
  } = options;

  let disposed = false;
  const scheduler = createDebouncedSync(() => {
    if (!disposed) onSync();
  }, debounceMs);

  let channel: RealtimeChannel = client.channel(channelName);
  for (const spec of tables) {
    const evt = spec.event ?? '*';
    const baseFilter = {
      schema: 'public',
      table: spec.table,
      ...(spec.filter ? { filter: spec.filter } : {}),
    };
    if (evt === 'INSERT') {
      channel = channel.on('postgres_changes', { ...baseFilter, event: 'INSERT' }, () => scheduler.trigger());
    } else if (evt === 'UPDATE') {
      channel = channel.on('postgres_changes', { ...baseFilter, event: 'UPDATE' }, () => scheduler.trigger());
    } else if (evt === 'DELETE') {
      channel = channel.on('postgres_changes', { ...baseFilter, event: 'DELETE' }, () => scheduler.trigger());
    } else {
      channel = channel.on('postgres_changes', { ...baseFilter, event: '*' }, () => scheduler.trigger());
    }
  }

  channel.subscribe((status) => {
    if (!disposed && (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT')) {
      scheduler.trigger();
    }
  });

  const handleOnline = () => {
    if (!disposed) scheduler.trigger();
  };

  const handleVisibility = () => {
    if (!disposed && typeof document !== 'undefined' && document.visibilityState === 'visible') {
      scheduler.trigger();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    if (refreshOnFocus && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
  }

  return () => {
    disposed = true;
    scheduler.cancel();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      if (refreshOnFocus && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    }
    void client.removeChannel(channel);
  };
}
