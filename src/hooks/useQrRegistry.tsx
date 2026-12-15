import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEMO_FLOOR_TABLES,
  DEMO_INDIAN_RESTAURANTS,
  type DemoFloorTable,
} from '../data/indianDemoData';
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
  const [records, setRecords] = useState<TableQrRecord[]>(() => loadQrRegistry());

  useEffect(() => {
    saveQrRegistry(records);
  }, [records]);

  const regenerateToken = useCallback((recordId: string): TableQrRecord | null => {
    let updated: TableQrRecord | null = null;
    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.id !== recordId) return rec;
        updated = {
          ...rec,
          token: generateNonGuessableDemoToken('rst'),
          status: 'active',
          updatedAt: now,
        };
        return updated;
      })
    );
    return updated;
  }, []);

  const setQrStatus = useCallback((recordId: string, status: QrRecordStatus) => {
    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((rec) => (rec.id === recordId ? { ...rec, status, updatedAt: now } : rec))
    );
  }, []);

  const bulkGenerateForRestaurant = useCallback(
    (
      restaurant: Restaurant,
      branchId: string,
      tables: DemoFloorTable[] = DEMO_FLOOR_TABLES
    ): TableQrRecord[] => {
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
    []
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
      records: buildSeedQrRegistry(DEMO_INDIAN_RESTAURANTS, DEMO_FLOOR_TABLES),
      regenerateToken: () => null,
      setQrStatus: () => undefined,
      bulkGenerateForRestaurant: () => [],
      recordScan: () => undefined,
      getQrForRestaurantTable: () => undefined,
    };
  }
  return ctx;
}
