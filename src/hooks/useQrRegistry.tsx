import React, { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
import {
  DEMO_FLOOR_TABLES,
  DEMO_INDIAN_RESTAURANTS,
  type DemoFloorTable,
} from '../data/indianDemoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import {
  buildSeedQrRegistry,
  generateNonGuessableDemoToken,
  getBranchesForRestaurant,
  loadQrRegistry,
  saveQrRegistry,
  type QrRecordStatus,
  type TableQrRecord,
} from '../services/qr/qrRegistryService';
import type { Restaurant } from '../types';

interface QrRegistryContextValue {
  records: TableQrRecord[];
  regenerateToken: (recordId: string) => TableQrRecord | null;
  setQrStatus: (recordId: string, status: QrRecordStatus) => void;
  bulkGenerateForRestaurant: (
    restaurant: Restaurant,
    branchId: string,
    tables?: DemoFloorTable[]
  ) => TableQrRecord[];
  recordScan: (recordId: string) => void;
  getQrForRestaurantTable: (restaurantId: string, tableIdOrNumber: string) => TableQrRecord | undefined;
}

const QrRegistryContext = createContext<QrRegistryContextValue | null>(null);

export const QrRegistryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const demoAllowed = isDemoModeEnabled();
  const qrChannelSuffix = useId().replace(/:/g, '');
  const [records, setRecords] = useState<TableQrRecord[]>(() =>
    demoAllowed ? loadQrRegistry() : []
  );

  const loadLiveQrRecords = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || demoAllowed) return;
    const { data, error } = await supabase
      .from('qr_codes')
      .select(
        'id, restaurant_id, table_id, token, is_active, created_at, updated_at, last_scanned_at, branch_id, restaurants(name, city), restaurant_tables(table_number, label, section, capacity)'
      )
      .order('created_at', { ascending: false });

    if (error || !data) return;
    const mapped: TableQrRecord[] = data.map((row) => {
      const rest = (row.restaurants ?? {}) as { name?: string; city?: string };
      const tbl = (row.restaurant_tables ?? {}) as {
        table_number?: string;
        label?: string;
        section?: string;
        capacity?: number;
      };
      return {
        id: String(row.id),
        restaurantId: String(row.restaurant_id),
        restaurantName: rest.name ?? 'RESTORA Venue',
        branchId: String(row.branch_id ?? row.restaurant_id),
        branchName: rest.city ?? 'Main Branch',
        tableId: String(row.table_id),
        tableNumber: tbl.table_number ?? 'T01',
        tableName: tbl.label ?? `Table ${tbl.table_number ?? 'T01'}`,
        section: tbl.section ?? 'Main Dining',
        capacity: Number(tbl.capacity ?? 4),
        token: String(row.token),
        status: row.is_active ? 'active' : 'deactivated',
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at ?? row.created_at),
        lastScannedAt: row.last_scanned_at ? String(row.last_scanned_at) : null,
        scanCount: 0,
      };
    });
    setRecords(mapped);
  }, [demoAllowed]);

  useEffect(() => {
    if (demoAllowed) {
      saveQrRegistry(records);
    }
  }, [demoAllowed, records]);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase) return undefined;
    void loadLiveQrRecords();

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-qr-registry-${qrChannelSuffix}`,
      tables: [
        { table: 'qr_codes' },
        { table: 'restaurants' },
        { table: 'restaurant_tables' },
      ],
      onSync: () => {
        void loadLiveQrRecords();
      },
    });
  }, [demoAllowed, loadLiveQrRecords, qrChannelSuffix]);

  const regenerateToken = useCallback(
    (recordId: string): TableQrRecord | null => {
      const existing = records.find((r) => r.id === recordId);
      let updated: TableQrRecord | null = null;
      const now = new Date().toISOString();
      const freshToken = generateNonGuessableDemoToken('rst');

      if (!demoAllowed && supabase && existing) {
        void supabase
          .rpc('generate_table_qr_token', { p_table_id: existing.tableId })
          .then(() => loadLiveQrRecords());
      }

      setRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== recordId) return rec;
          updated = {
            ...rec,
            token: freshToken,
            status: 'active',
            updatedAt: now,
          };
          return updated;
        })
      );
      return updated;
    },
    [demoAllowed, loadLiveQrRecords, records]
  );

  const setQrStatus = useCallback(
    (recordId: string, status: QrRecordStatus) => {
      const now = new Date().toISOString();
      if (!demoAllowed && supabase) {
        void supabase
          .from('qr_codes')
          .update({ is_active: status === 'active' })
          .eq('id', recordId)
          .then(() => loadLiveQrRecords());
      }
      setRecords((prev) =>
        prev.map((rec) => (rec.id === recordId ? { ...rec, status, updatedAt: now } : rec))
      );
    },
    [demoAllowed, loadLiveQrRecords]
  );

  const bulkGenerateForRestaurant = useCallback(
    (
      restaurant: Restaurant,
      branchId: string,
      tables: DemoFloorTable[] = demoAllowed ? DEMO_FLOOR_TABLES : []
    ): TableQrRecord[] => {
      if (!demoAllowed && supabase) {
        for (const tbl of tables) {
          void supabase.rpc('generate_table_qr_token', { p_table_id: tbl.id });
        }
        window.setTimeout(() => void loadLiveQrRecords(), 400);
      }
      const branches = getBranchesForRestaurant(restaurant);
      const branch = branches.find((b) => b.id === branchId) ?? branches[0];
      const now = new Date().toISOString();
      const generated: TableQrRecord[] = [];

      setRecords((prev) => {
        const next = [...prev];
        for (const tbl of tables) {
          const existingIdx = next.findIndex(
            (r) =>
              r.restaurantId === restaurant.id &&
              r.branchId === branch.id &&
              r.tableId === tbl.id
          );
          const freshToken = generateNonGuessableDemoToken('rst');
          if (existingIdx >= 0) {
            const updated: TableQrRecord = {
              ...next[existingIdx],
              token: freshToken,
              status: 'active',
              updatedAt: now,
            };
            next[existingIdx] = updated;
            generated.push(updated);
          } else {
            const created: TableQrRecord = {
              id: `qr-${restaurant.id}-${branch.id}-${tbl.id}`,
              restaurantId: restaurant.id,
              restaurantName: restaurant.name,
              branchId: branch.id,
              branchName: branch.name,
              tableId: tbl.id,
              tableNumber: tbl.tableNumber,
              tableName: tbl.name,
              section: tbl.section,
              capacity: tbl.capacity,
              token: freshToken,
              status: 'active',
              createdAt: now,
              updatedAt: now,
              lastScannedAt: null,
              scanCount: 0,
            };
            next.push(created);
            generated.push(created);
          }
        }
        return next;
      });

      return generated;
    },
    [demoAllowed, loadLiveQrRecords]
  );

  const recordScan = useCallback((recordId: string) => {
    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((rec) =>
        rec.id === recordId
          ? { ...rec, lastScannedAt: now, scanCount: rec.scanCount + 1 }
          : rec
      )
    );
  }, []);

  const getQrForRestaurantTable = useCallback(
    (restaurantId: string, tableIdOrNumber: string) => {
      return records.find(
        (rec) =>
          rec.restaurantId === restaurantId &&
          (rec.tableId === tableIdOrNumber ||
            rec.tableNumber.toLowerCase() === tableIdOrNumber.toLowerCase())
      );
    },
    [records]
  );

  return (
    <QrRegistryContext.Provider
      value={{
        records,
        regenerateToken,
        setQrStatus,
        bulkGenerateForRestaurant,
        recordScan,
        getQrForRestaurantTable,
      }}
    >
      {children}
    </QrRegistryContext.Provider>
  );
};

export function useQrRegistry(): QrRegistryContextValue {
  const ctx = useContext(QrRegistryContext);
  if (!ctx) {
    // Safe fallback if rendered outside provider in isolated unit tests
    return {
      records: isDemoModeEnabled() ? buildSeedQrRegistry(DEMO_INDIAN_RESTAURANTS, DEMO_FLOOR_TABLES) : [],
      regenerateToken: () => null,
      setQrStatus: () => undefined,
      bulkGenerateForRestaurant: () => [],
      recordScan: () => undefined,
      getQrForRestaurantTable: () => undefined,
    };
  }
  return ctx;
}
