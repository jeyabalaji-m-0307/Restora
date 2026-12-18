/**
 * ============================================================================
 * RESTORA ALL-INDIA HIERARCHICAL LOCATION SELECTOR
 * (src/components/navigation/IndiaLocationSelector.tsx)
 * ============================================================================
 * Country -> State / UT (all 28 States + 8 Union Territories) -> District ->
 * City -> Locality -> 6-digit PIN Code + Browser Geolocation with Distance.
 * Queries Supabase `indian_locations` when configured, alongside local
 * structured geography.
 * ============================================================================
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Compass, Globe2, Loader2, MapPin, Navigation, Search } from 'lucide-react';
import {
  INDIA_STATES_AND_UTS,
  calculateDistanceKm,
  flattenIndiaLocations,
  isValidIndianPinCode,
  type FlattenedIndiaLocation,
} from '../../data/indiaGeography';
import { livePlatformService, type LiveIndianLocationRow } from '../../services/livePlatformService';
import { Button, Input } from '../ui';

interface IndiaLocationSelectorProps {
  selectedCity: string;
  onSelectLocation: (selection: {
    label: string;
    city: string;
    district: string;
    state: string;
    pinCode: string;
    latitude?: number | null;
    longitude?: number | null;
  }) => void;
}

export const IndiaLocationSelector: React.FC<IndiaLocationSelectorProps> = ({
  selectedCity,
  onSelectLocation,
}) => {
  const [selectedStateCode, setSelectedStateCode] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [liveLocations, setLiveLocations] = useState<LiveIndianLocationRow[]>([]);
  const [loadingLive, setLoadingLive] = useState<boolean>(false);
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const staticFlat = useMemo(() => flattenIndiaLocations(), []);

  useEffect(() => {
    let active = true;
    const stateObj = INDIA_STATES_AND_UTS.find((s) => s.stateCode === selectedStateCode);
    setLoadingLive(true);
    void livePlatformService
      .fetchIndianLocations({
        state: stateObj?.state,
        query: searchTerm.trim() || undefined,
        limit: 40,
      })
      .then((rows) => {
        if (!active) return;
        setLiveLocations(rows);
        setLoadingLive(false);
      });
    return () => {
      active = false;
    };
  }, [searchTerm, selectedStateCode]);

  const combinedItems = useMemo<FlattenedIndiaLocation[]>(() => {
    const map = new Map<string, FlattenedIndiaLocation>();

    // Prefer authoritative Supabase rows when present
    for (const row of liveLocations) {
      const key = `${row.state_code}-${row.city}-${row.locality ?? ''}-${row.pin_code ?? ''}`.toLowerCase();
      map.set(key, {
        country: 'India',
        state: row.state,
        stateCode: row.state_code,
        isUnionTerritory: row.is_union_territory,
        district: row.district,
        city: row.city,
        locality: row.locality ?? row.city,
        pinCode: row.pin_code ?? '000000',
        lat: Number(row.latitude ?? 0),
        lng: Number(row.longitude ?? 0),
      });
    }

    // Merge local 28 States + 8 UTs directory filtered cleanly
    for (const item of staticFlat) {
      if (selectedStateCode !== 'ALL' && item.stateCode !== selectedStateCode) continue;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const hay = `${item.state} ${item.district} ${item.city} ${item.locality} ${item.pinCode}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      const key = `${item.stateCode}-${item.city}-${item.locality}-${item.pinCode}`.toLowerCase();
      if (!map.has(key)) {
        map.set(key, item);
      }
    }

    const list = Array.from(map.values());
    if (gpsCoords) {
      list.sort((a, b) => {
        const da = calculateDistanceKm(gpsCoords.lat, gpsCoords.lng, a.lat, a.lng);
        const db = calculateDistanceKm(gpsCoords.lat, gpsCoords.lng, b.lat, b.lng);
        return da - db;
      });
    }
    return list.slice(0, 36);
  }, [gpsCoords, liveLocations, searchTerm, selectedStateCode, staticFlat]);

  const handlePinLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!isValidIndianPinCode(cleaned)) {
      setPinError('Enter a valid 6-digit Indian PIN code (first digit 1–9).');
      return;
    }
    setPinError(null);
    setSearchTerm(cleaned);
    const exactMatch = combinedItems.find((i) => i.pinCode === cleaned) ?? staticFlat.find((i) => i.pinCode === cleaned);
    if (exactMatch) {
      onSelectLocation({
        label: `${exactMatch.city}, ${exactMatch.state}`,
        city: exactMatch.city,
        district: exactMatch.district,
        state: exactMatch.state,
        pinCode: exactMatch.pinCode,
        latitude: exactMatch.lat,
        longitude: exactMatch.lng,
      });
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setGpsError(null);
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGpsCoords(coords);
        setDetectingGps(false);

        const nearest = [...staticFlat].sort(
          (a, b) =>
            calculateDistanceKm(coords.lat, coords.lng, a.lat, a.lng) -
            calculateDistanceKm(coords.lat, coords.lng, b.lat, b.lng)
        )[0];

        if (nearest) {
          onSelectLocation({
            label: `${nearest.city}, ${nearest.state}`,
            city: nearest.city,
            district: nearest.district,
            state: nearest.state,
            pinCode: nearest.pinCode,
            latitude: coords.lat,
            longitude: coords.lng,
          });
        }
      },
      (err) => {
        setDetectingGps(false);
        setGpsError(err.message || 'Location permission declined. Please select manually.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl crystal-glass px-3 py-2 text-[11px] text-[var(--role-text)]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Globe2 className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          India · Currency: INR (₹) · All 28 States &amp; 8 Union Territories
        </span>
        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={detectingGps}
          className="inline-flex items-center gap-1 font-bold text-[#6F4E37] dark:text-cyan-300 hover:underline cursor-pointer disabled:opacity-60"
        >
          {detectingGps ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
          {detectingGps ? 'Detecting...' : 'Use My Location'}
        </button>
      </div>

      {gpsError && <p className="text-xs font-medium text-[#9E3A33] dark:text-rose-300">{gpsError}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--role-text-muted)] mb-1">
            State / Union Territory ({INDIA_STATES_AND_UTS.length})
          </label>
          <select
            value={selectedStateCode}
            onChange={(e) => setSelectedStateCode(e.target.value)}
            className="w-full rounded-xl border border-[var(--role-border)] bg-white/85 dark:bg-[#0F172A]/85 px-3 py-2 text-xs font-medium text-[var(--role-text)] focus:border-[#6F4E37] dark:focus:border-cyan-300/60 focus:outline-none"
          >
            <option value="ALL">All 28 States &amp; 8 Union Territories</option>
            {INDIA_STATES_AND_UTS.map((st) => (
              <option key={st.stateCode} value={st.stateCode}>
                {st.state} {st.isUnionTerritory ? '(UT)' : ''}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handlePinLookup} className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--role-text-muted)]">
            6-Digit Indian PIN Code
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="e.g. 600004"
              className="w-full rounded-xl border border-[var(--role-border)] bg-white/85 dark:bg-[#0F172A]/85 px-3 py-2 text-xs font-medium text-[var(--role-text)] placeholder:text-[var(--role-text-muted)]/60 focus:border-[#6F4E37] dark:focus:border-cyan-300/60 focus:outline-none"
            />
            <Button type="submit" size="sm">
              Go
            </Button>
          </div>
          {pinError && <p className="text-[11px] text-[#9E3A33] dark:text-rose-300">{pinError}</p>}
        </form>
      </div>

      <Input
        label="Search District, City, Locality or Neighborhood"
        placeholder="Search Chennai, Madurai, Kohima, Leh, Bandra, PIN..."
        leftIcon={<Search className="h-4 w-4" />}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      <div className="flex items-center justify-between text-[11px] text-[var(--role-text-muted)]">
        <span>
          {loadingLive ? 'Syncing locations from Supabase...' : `${combinedItems.length} Indian locations shown`}
        </span>
        {gpsCoords && (
          <span className="inline-flex items-center gap-1 text-[#6F4E37] dark:text-cyan-300 font-semibold">
            <Compass className="h-3 w-3" /> Sorted by distance from GPS
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
        {combinedItems.map((loc, idx) => {
          const label = `${loc.city}, ${loc.state}`;
          const isActive =
            label.toLowerCase() === selectedCity.toLowerCase() ||
            loc.city.toLowerCase() === selectedCity.toLowerCase();
          const distKm = gpsCoords
            ? calculateDistanceKm(gpsCoords.lat, gpsCoords.lng, loc.lat, loc.lng)
            : null;
          return (
            <button
              key={`${loc.stateCode}-${loc.city}-${loc.pinCode}-${idx}`}
              type="button"
              onClick={() =>
                onSelectLocation({
                  label,
                  city: loc.city,
                  district: loc.district,
                  state: loc.state,
                  pinCode: loc.pinCode,
                  latitude: loc.lat,
                  longitude: loc.lng,
                })
              }
              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#6F4E37] dark:border-cyan-300/50 bg-[#E6E0F0]/75 dark:bg-cyan-400/12 text-[var(--role-text)]'
                  : 'border-[var(--role-border)] bg-white/75 dark:bg-white/[0.04] text-[var(--role-text)] hover:border-[#6F4E37]/45 hover:bg-[#FAF8F5] dark:hover:bg-white/[0.08]'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                  {loc.city}, {loc.stateCode}
                </p>
                <p className="text-[10px] text-[var(--role-text-muted)] truncate">
                  {loc.locality} · Dist. {loc.district} · {loc.pinCode}
                  {distKm !== null ? ` · ${distKm.toFixed(1)} km` : ''}
                </p>
              </div>
              {isActive && <Check className="h-4 w-4 text-[#6F4E37] dark:text-cyan-300 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
