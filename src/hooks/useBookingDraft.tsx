import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isDemoModeEnabled } from '../config/environment';
import type { ReservationWizardStepId } from '../lib/reservationWizard';
import type { PaymentMethodCategory } from '../services/payments/paymentRules';

export interface DraftFoodLine {
  lineKey: string;
  dishId: string;
  name: string;
  unitPriceInr: number;
  quantity: number;
  dietary: 'veg' | 'non_veg' | 'vegan';
  thumbnailUrl?: string;
  spiceLevel?: 'Mild' | 'Medium' | 'Fiery';
  customizations?: string;
}

export interface RestaurantBookingDraft {
  restaurantId: string;
  date: string;
  time: string;
  durationMinutes: number;
  partySize: number;
  selectedTableId: string | null;
  selectedSeatIds: string[];
  step: ReservationWizardStepId;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  foodCart: DraftFoodLine[];
  paymentMethodCategory: PaymentMethodCategory;
  paymentProvider: string;
  updatedAt: string;
}

export interface QrCartDraft {
  tableKey: string;
  items: DraftFoodLine[];
  specialInstructions: string;
  updatedAt: string;
}

interface BookingDraftStore {
  byRestaurant: Record<string, RestaurantBookingDraft>;
  qrCarts: Record<string, QrCartDraft>;
}

const STORAGE_KEY = 'restora_booking_drafts_v1';

export function createDefaultRestaurantDraft(restaurantId: string): RestaurantBookingDraft {
  const demoAllowed = isDemoModeEnabled();
  return {
    restaurantId,
    date: new Date().toISOString().slice(0, 10),
    time: '19:30',
    durationMinutes: 90,
    partySize: 4,
    selectedTableId: null,
    selectedSeatIds: [],
    step: 'schedule',
    guestName: demoAllowed ? 'Ananya Sharma' : '',
    guestEmail: demoAllowed ? 'ananya.sharma@restora.demo' : '',
    guestPhone: demoAllowed ? '+91 98201 44120' : '',
    specialRequests: '',
    foodCart: [],
    paymentMethodCategory: 'upi',
    paymentProvider: 'Google Pay',
    updatedAt: new Date().toISOString(),
  };
}

function loadStore(): BookingDraftStore {
  if (typeof window === 'undefined') return { byRestaurant: {}, qrCarts: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { byRestaurant: {}, qrCarts: {} };
    const parsed = JSON.parse(raw) as Partial<BookingDraftStore>;
    return {
      byRestaurant: parsed.byRestaurant ?? {},
      qrCarts: parsed.qrCarts ?? {},
    };
  } catch {
    return { byRestaurant: {}, qrCarts: {} };
  }
}

interface BookingDraftContextValue {
  getRestaurantDraft: (restaurantId: string) => RestaurantBookingDraft;
  updateRestaurantDraft: (
    restaurantId: string,
    patch: Partial<Omit<RestaurantBookingDraft, 'restaurantId'>>
  ) => void;
  addDishToRestaurantDraft: (
    restaurantId: string,
    dish: Omit<DraftFoodLine, 'quantity' | 'lineKey'> & { quantity?: number }
  ) => void;
  updateDishQtyInRestaurantDraft: (restaurantId: string, lineKey: string, delta: number) => void;
  clearRestaurantDraft: (restaurantId: string) => void;
  getQrCart: (tableKey: string) => QrCartDraft;
  setQrCartItems: (tableKey: string, items: DraftFoodLine[], specialInstructions?: string) => void;
  clearQrCart: (tableKey: string) => void;
}

const BookingDraftContext = createContext<BookingDraftContextValue | null>(null);

export const BookingDraftProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<BookingDraftStore>(() => loadStore());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore storage quota errors
    }
  }, [store]);

  const getRestaurantDraft = useCallback(
    (restaurantId: string): RestaurantBookingDraft => {
      return store.byRestaurant[restaurantId] ?? createDefaultRestaurantDraft(restaurantId);
    },
    [store.byRestaurant]
  );

  const updateRestaurantDraft = useCallback(
    (restaurantId: string, patch: Partial<Omit<RestaurantBookingDraft, 'restaurantId'>>) => {
      setStore((prev) => {
        const current = prev.byRestaurant[restaurantId] ?? createDefaultRestaurantDraft(restaurantId);
        return {
          ...prev,
          byRestaurant: {
            ...prev.byRestaurant,
            [restaurantId]: {
              ...current,
              ...patch,
              restaurantId,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const addDishToRestaurantDraft = useCallback(
    (
      restaurantId: string,
      dish: Omit<DraftFoodLine, 'quantity' | 'lineKey'> & { quantity?: number }
    ) => {
      const qtyToAdd = dish.quantity ?? 1;
      const lineKey = `${dish.dishId}|${dish.spiceLevel ?? 'Medium'}|${dish.customizations ?? ''}`;
      setStore((prev) => {
        const current = prev.byRestaurant[restaurantId] ?? createDefaultRestaurantDraft(restaurantId);
        const existingIdx = current.foodCart.findIndex((l) => l.lineKey === lineKey);
        const nextCart =
          existingIdx >= 0
            ? current.foodCart.map((l, idx) =>
                idx === existingIdx ? { ...l, quantity: l.quantity + qtyToAdd } : l
              )
            : [...current.foodCart, { ...dish, lineKey, quantity: qtyToAdd }];
        return {
          ...prev,
          byRestaurant: {
            ...prev.byRestaurant,
            [restaurantId]: {
              ...current,
              foodCart: nextCart,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const updateDishQtyInRestaurantDraft = useCallback(
    (restaurantId: string, lineKey: string, delta: number) => {
      setStore((prev) => {
        const current = prev.byRestaurant[restaurantId] ?? createDefaultRestaurantDraft(restaurantId);
        const nextCart = current.foodCart
          .map((l) => (l.lineKey === lineKey ? { ...l, quantity: l.quantity + delta } : l))
          .filter((l) => l.quantity > 0);
        return {
          ...prev,
          byRestaurant: {
            ...prev.byRestaurant,
            [restaurantId]: {
              ...current,
              foodCart: nextCart,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const clearRestaurantDraft = useCallback((restaurantId: string) => {
    setStore((prev) => {
      const nextByRest = { ...prev.byRestaurant };
      delete nextByRest[restaurantId];
      return {
        ...prev,
        byRestaurant: nextByRest,
      };
    });
  }, []);

  const getQrCart = useCallback(
    (tableKey: string): QrCartDraft => {
      return (
        store.qrCarts[tableKey] ?? {
          tableKey,
          items: [],
          specialInstructions: '',
          updatedAt: new Date().toISOString(),
        }
      );
    },
    [store.qrCarts]
  );

  const setQrCartItems = useCallback(
    (tableKey: string, items: DraftFoodLine[], specialInstructions?: string) => {
      setStore((prev) => {
        const existing = prev.qrCarts[tableKey];
        return {
          ...prev,
          qrCarts: {
            ...prev.qrCarts,
            [tableKey]: {
              tableKey,
              items,
              specialInstructions: specialInstructions ?? existing?.specialInstructions ?? '',
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const clearQrCart = useCallback((tableKey: string) => {
    setStore((prev) => {
      const nextCarts = { ...prev.qrCarts };
      delete nextCarts[tableKey];
      return {
        ...prev,
        qrCarts: nextCarts,
      };
    });
  }, []);

  return (
    <BookingDraftContext.Provider
      value={{
        getRestaurantDraft,
        updateRestaurantDraft,
        addDishToRestaurantDraft,
        updateDishQtyInRestaurantDraft,
        clearRestaurantDraft,
        getQrCart,
        setQrCartItems,
        clearQrCart,
      }}
    >
      {children}
    </BookingDraftContext.Provider>
  );
};

export function useBookingDraft(): BookingDraftContextValue {
  const ctx = useContext(BookingDraftContext);
  if (!ctx) {
    throw new Error('useBookingDraft must be used within a BookingDraftProvider');
  }
  return ctx;
}
