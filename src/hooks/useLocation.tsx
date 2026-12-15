import React, { createContext, useContext, useState } from 'react';
import { POPULAR_CITIES } from '../lib/media';

interface LocationContextValue {
  location: string;
  setLocation: (city: string) => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

const STORAGE_KEY = 'restora_ui_location_pref';

function readInitialLocation(): string {
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim().length >= 2) {
      return saved.trim();
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return POPULAR_CITIES[0];
}

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocationState] = useState<string>(readInitialLocation);

  const setLocation = (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    setLocationState(trimmed);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, trimmed);
    } catch {
      // Non-critical UI preference
    }
  };

  return (
    <LocationContext.Provider value={{ location, setLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

export function useLocationPreference(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationPreference must be used within a LocationProvider');
  }
  return ctx;
}
