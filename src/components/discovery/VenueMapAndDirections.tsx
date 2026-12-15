import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import { CrystalPrimaryButton, CrystalSecondaryButton, GlassCard, GlassInput } from '../crystal';
import {
  buildGoogleMapsDirectionsUrl,
  INDIAN_DISCOVERY_LOCATIONS,
  type VenueGeoProfile,
} from '../../data/indianLocationsData';

interface VenueMapAndDirectionsProps {
  geo: VenueGeoProfile;
  propertyCategory?: string;
}

declare global {
  interface Window {
    google?: {
      maps?: {
        Map: new (
          el: HTMLElement,
          opts: {
            center: { lat: number; lng: number };
            zoom: number;
            mapTypeControl?: boolean;
            streetViewControl?: boolean;
          }
        ) => unknown;
        Marker: new (opts: {
          position: { lat: number; lng: number };
          map: unknown;
          title: string;
        }) => unknown;
      };
    };
  }
}

export const VenueMapAndDirections: React.FC<VenueMapAndDirectionsProps> = ({
  geo,
  propertyCategory = 'RESTORA Partner Venue',
}) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
  const hasMapsKey = Boolean(apiKey && apiKey !== 'YOUR_API_KEY');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Directions workflow state
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [manualOrigin, setManualOrigin] = useState('');
  const [geoStatus, setGeoStatus] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!hasMapsKey || !mapContainerRef.current) return;

    let cancelled = false;
    const initMap = () => {
      if (cancelled || !mapContainerRef.current || !window.google?.maps) return;
      try {
        const center = { lat: geo.demoLat, lng: geo.demoLng };
        const map = new window.google.maps.Map(mapContainerRef.current, {
          center,
          zoom: 15,
          mapTypeControl: false,
          streetViewControl: false,
        });
        new window.google.maps.Marker({
          position: center,
          map,
          title: geo.venueName,
        });
        setMapReady(true);
        setMapError(null);
      } catch {
        setMapError('Unable to initialize Google Maps canvas; using demo location preview.');
      }
    };

    if (window.google?.maps) {
      initMap();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-restora-google-maps="1"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initMap);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initMap);
      };
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.dataset.restoraGoogleMaps = '1';
    script.onload = initMap;
    script.onerror = () => {
      if (!cancelled) {
        setMapError('Could not load Google Maps script. Using demo location preview instead.');
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [apiKey, geo.demoLat, geo.demoLng, geo.venueName, hasMapsKey]);

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied');
      setGeoMessage(
        'Browser geolocation is unavailable in this environment. Enter a starting city or locality manually below.'
      );
      return;
    }
    setGeoStatus('requesting');
    setGeoMessage('Requesting browser location permission…');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOriginCoords({
          lat: Number(position.coords.latitude.toFixed(5)),
          lng: Number(position.coords.longitude.toFixed(5)),
        });
        setGeoStatus('granted');
        setGeoMessage('Current coordinates captured as your starting origin.');
      },
      (err) => {
        setGeoStatus('denied');
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was declined. Choose or enter a starting locality below.'
            : 'Unable to determine current GPS location. Choose or enter a starting locality below.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const resolvedOrigin = useMemo(() => {
    if (originCoords) return `${originCoords.lat},${originCoords.lng}`;
    if (manualOrigin.trim()) return manualOrigin.trim();
    return null;
  }, [manualOrigin, originCoords]);

  const destinationString = useMemo(
    () => `${geo.venueName}, ${geo.address}`,
    [geo.address, geo.venueName]
  );

  const googleMapsDirectionsUrl = useMemo(
    () =>
      buildGoogleMapsDirectionsUrl({
        destination: destinationString,
        origin: resolvedOrigin,
      }),
    [destinationString, resolvedOrigin]
  );

  return (
    <GlassCard variant="strong" className="p-6 space-y-5" data-testid="venue-map-panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>{propertyCategory} · Location &amp; Directions</span>
          </p>
          <h3 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            {geo.venueName}
          </h3>
          <p className="text-xs text-[var(--role-text-muted)]">
            {geo.address} · {geo.locality}, {geo.city} ({geo.pinCode})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CrystalSecondaryButton
            size="sm"
            leftIcon={<Navigation className="h-3.5 w-3.5" />}
            onClick={() => setDirectionsOpen((v) => !v)}
          >
            {directionsOpen ? 'Hide Directions Setup' : 'Get Directions'}
          </CrystalSecondaryButton>
          <a
            href={googleMapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-4 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Map Canvas or Graceful Liquid Crystal Demo Preview */}
      {hasMapsKey && !mapError ? (
        <div className="relative rounded-2xl overflow-hidden border border-[#6F4E37]/20 dark:border-white/15 h-72 bg-[#E6E0F0]/40">
          <div ref={mapContainerRef} className="h-full w-full" />
          {!mapReady && (
            <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
              Loading Google Maps…
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-[#6F4E37]/18 dark:border-white/14 bg-gradient-to-br from-[#F6F4F1] via-[#E6E0F0]/65 to-[#E5E4E2]/70 dark:from-[#261D19] dark:via-[#2E2534] dark:to-[#1F1815] p-5 sm:p-6 space-y-4 relative overflow-hidden">
          {/* Decorative Architectural Coordinate Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25 dark:opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(111,78,55,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(111,78,55,0.22) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0 shadow-md">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#6F4E37]/12 dark:bg-white/12 text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                  <Compass className="h-3 w-3" />
                  Demo Map Preview · Coordinates Marked as Sample Data
                </span>
                <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {geo.venueName}
                </p>
                <p className="text-xs text-[var(--role-text-muted)]">{geo.address}</p>
                <p className="font-mono text-[11px] text-[#6F4E37] dark:text-[#E6E0F0]">
                  Demo Coordinates: {geo.demoLat.toFixed(4)}° N, {geo.demoLng.toFixed(4)}° E
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <CrystalPrimaryButton
                size="sm"
                leftIcon={<Navigation className="h-3.5 w-3.5" />}
                onClick={() => setDirectionsOpen(true)}
              >
                Plan Directions
              </CrystalPrimaryButton>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-black/25 border border-[#6F4E37]/12 dark:border-white/10">
              <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                City &amp; Locality
              </p>
              <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                {geo.locality}, {geo.city}, {geo.state} · PIN {geo.pinCode}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/75 dark:bg-black/25 border border-[#6F4E37]/12 dark:border-white/10">
              <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                Nearby Landmarks
              </p>
              <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                {geo.landmarks.join(' · ')}
              </p>
            </div>
          </div>

          {mapError && (
            <p className="relative z-10 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>{mapError}</span>
            </p>
          )}
        </div>
      )}

      {/* Interactive Get Directions Panel */}
      {directionsOpen && (
        <div className="rounded-2xl p-5 bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/18 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Directions to {geo.venueName}
              </h4>
              <p className="text-xs text-[var(--role-text-muted)]">
                Destination: {destinationString}
              </p>
            </div>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<LocateFixed className="h-3.5 w-3.5" />}
              onClick={handleUseMyLocation}
              isLoading={geoStatus === 'requesting'}
            >
              Use My Location
            </CrystalSecondaryButton>
          </div>

          {geoMessage && (
            <p
              className={`text-xs font-medium px-3 py-2 rounded-xl ${
                geoStatus === 'granted'
                  ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-500/12 text-amber-800 dark:text-amber-200'
              }`}
            >
              {geoMessage}
            </p>
          )}

          <div className="space-y-2.5">
            <GlassInput
              label="Manual Starting Origin (Optional)"
              value={manualOrigin}
              onChange={(e) => {
                setManualOrigin(e.target.value);
                if (originCoords) setOriginCoords(null);
              }}
              placeholder="e.g. Mylapore Chennai, 600004, or Airport Terminal"
              leftIcon={<MapPin className="h-4 w-4" />}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--role-text-muted)] mr-1">
                Quick origin cities:
              </span>
              {INDIAN_DISCOVERY_LOCATIONS.slice(0, 8).map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setOriginCoords(null);
                    setManualOrigin(`${loc.localities[0]}, ${loc.city}`);
                  }}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-white/75 dark:bg-white/10 border border-[#6F4E37]/14 hover:border-[#6F4E37]/40 text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer"
                >
                  {loc.city}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Origin:{' '}
              <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">
                {resolvedOrigin ? resolvedOrigin : 'Let Google Maps pick current location'}
              </strong>
            </p>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-5 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center gap-2 shadow-md hover:opacity-95 transition-opacity"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Open in Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </GlassCard>
  );
};
