import test from 'node:test';
import assert from 'node:assert/strict';
import { createDebouncedSync, subscribeTablesWithReconnect } from '../realtimeSync';

test('createDebouncedSync coalesces rapid change bursts and supports cancel', async () => {
  let count = 0;
  const debounced = createDebouncedSync(() => {
    count += 1;
  }, 25);

  debounced.trigger();
  debounced.trigger();
  debounced.trigger();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(count, 1);

  debounced.trigger();
  debounced.cancel();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(count, 1);
});

test('subscribeTablesWithReconnect binds tables and removes channel cleanly', () => {
  const registered: Array<{ table: string; filter?: string }> = [];
  let removed = false;
  let syncCalls = 0;
  let storedHandler: (() => void) | null = null;

  const fakeChannel = {
    on(_type: string, opts: { table: string; filter?: string }, cb: () => void) {
      registered.push({ table: opts.table, filter: opts.filter });
      storedHandler = cb;
      return this;
    },
    subscribe(cb?: (status: string) => void) {
      cb?.('SUBSCRIBED');
      return this;
    },
  };

  const fakeClient = {
    channel: () => fakeChannel,
    removeChannel: async () => {
      removed = true;
      return 'ok';
    },
  };

  const unsubscribe = subscribeTablesWithReconnect({
    client: fakeClient as unknown as Parameters<typeof subscribeTablesWithReconnect>[0]['client'],
    channelName: 'test-channel',
    tables: [
      { table: 'hotels' },
      { table: 'profiles', filter: 'id=eq.user-1' },
    ],
    onSync: () => {
      syncCalls += 1;
    },
    debounceMs: 5,
    refreshOnFocus: false,
  });

  assert.deepEqual(registered, [
    { table: 'hotels', filter: undefined },
    { table: 'profiles', filter: 'id=eq.user-1' },
  ]);

  (storedHandler as (() => void) | null)?.();
  unsubscribe();
  assert.equal(removed, true);
  assert.equal(syncCalls, 0);
});
