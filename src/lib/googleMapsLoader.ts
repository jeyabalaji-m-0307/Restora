/**
 * ============================================================================
 * RESTORA GOOGLE MAPS PLATFORM LOADER & VERIFIED DIRECTIONS UTILITIES
 * (src/lib/googleMapsLoader.ts)
 * ============================================================================
 * - Dynamically loads Google Maps JavaScript API using VITE_GOOGLE_MAPS_API_KEY.
 * - Never renders synthetic or fake map illustrations when unconfigured.
 * - Builds official Google Maps Directions URLs using real coordinates first,
 *   falling back to verified property name + full address only if coords are absent.
 * ============================================================================
 */

export interface GoogleMapsLatLngLiteral {
  lat: number;
  lng: number;
}

export interface GoogleMapInstance {
  panTo: (pos: GoogleMapsLatLngLiteral) => void;
  setZoom: (zoom: number) => void;
  setCenter: (pos: GoogleMapsLatLngLiteral) => void;
  fitBounds: (bounds: GoogleLatLngBoundsInstance, padding?: number) => void;
}

export interface GoogleMarkerInstance {
  setMap: (map: GoogleMapInstance | null) => void;
  setIcon: (icon: GoogleSymbolIcon | string) => void;
  setZIndex: (zIndex: number) => void;
  addListener: (eventName: string, handler: () => void) => { remove: () => void };
}

export interface GoogleLatLngBoundsInstance {
  extend: (pos: GoogleMapsLatLngLiteral) => void;
  isEmpty: () => boolean;
}

export interface GoogleSymbolIcon {
  path: number;
  scale: number;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWeight: number;
}

export interface GoogleMapsRuntimeNamespace {
  Map: new (
    el: HTMLElement,
    opts: {
      center: GoogleMapsLatLngLiteral;
      zoom: number;
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
      zoomControl?: boolean;
      gestureHandling?: 'greedy' | 'cooperative' | 'auto' | 'none';
      styles?: Array<Record<string, unknown>>;
    }
  ) => GoogleMapInstance;
  Marker: new (opts: {
    position: GoogleMapsLatLngLiteral;
    map: GoogleMapInstance;
    title: string;
    icon?: GoogleSymbolIcon | string;
    zIndex?: number;
  }) => GoogleMarkerInstance;
  LatLngBounds: new () => GoogleLatLngBoundsInstance;
  SymbolPath: {
    CIRCLE: number;
    FORWARD_CLOSED_ARROW: number;
  };
  event: {
    clearInstanceListeners: (instance: unknown) => void;
    trigger?: (instance: unknown, eventName: string) => void;
  };
}

let googleMapsLoadPromise: Promise<GoogleMapsRuntimeNamespace> | null = null;

function readWindowGoogleMaps(): GoogleMapsRuntimeNamespace | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { google?: { maps?: GoogleMapsRuntimeNamespace } }).google;
  return g?.maps?.Map ? g.maps : null;
}

/**
 * Checks whether a pair of coordinates represents genuine finite map coordinates.
 */
export function hasValidCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

/**
 * Builds an official Google Maps Directions URL:
 *   https://www.google.com/maps/dir/?api=1&destination=LATITUDE,LONGITUDE
 * Uses verified latitude,longitude whenever available; otherwise falls back to
 * verified property name + address + city. Optionally appends customer origin.
 */
export function buildVerifiedDirectionsUrl(params: {
  latitude?: number | null;
  longitude?: number | null;
  name?: string | null;
  address?: string | null;
  city?: string | null;
  origin?: { lat: number; lng: number } | string | null;
}): string {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');

  if (hasValidCoordinates(params.latitude, params.longitude)) {
    url.searchParams.set('destination', `${params.latitude},${params.longitude}`);
  } else {
    const parts = [params.name, params.address, params.city]
      .map((v) => (v ?? '').trim())
      .filter(Boolean);
    url.searchParams.set('destination', parts.join(', '));
  }

  if (params.origin) {
    if (typeof params.origin === 'string') {
      const trimmed = params.origin.trim();
      if (trimmed) url.searchParams.set('origin', trimmed);
    } else if (hasValidCoordinates(params.origin.lat, params.origin.lng)) {
      url.searchParams.set('origin', `${params.origin.lat},${params.origin.lng}`);
    }
  }

  return url.toString();
}

/**
 * Loads the official Google Maps JavaScript API script with HTTP-referrer
 * protected browser key (`VITE_GOOGLE_MAPS_API_KEY`).
 */
export function loadGoogleMapsApi(apiKey: string): Promise<GoogleMapsRuntimeNamespace> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey || trimmedKey === 'YOUR_API_KEY' || trimmedKey.includes('YOUR_')) {
    return Promise.reject(
      new Error('Google Maps API key (VITE_GOOGLE_MAPS_API_KEY) is not configured.')
    );
  }

  const alreadyLoaded = readWindowGoogleMaps();
  if (alreadyLoaded) {
    return Promise.resolve(alreadyLoaded);
  }

  if (googleMapsLoadPromise) {
    return googleMapsLoadPromise;
  }

  googleMapsLoadPromise = new Promise<GoogleMapsRuntimeNamespace>((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Google Maps can only be initialized in a browser environment.'));
      return;
    }

    const win = window as unknown as {
      gm_authFailure?: () => void;
    };
    const previousAuthFailure = win.gm_authFailure;
    win.gm_authFailure = () => {
      if (previousAuthFailure) previousAuthFailure();
      googleMapsLoadPromise = null;
      reject(
        new Error(
          'Google Maps rejected the API key (check HTTP referrer restrictions and Maps JavaScript API enablement).'
        )
      );
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-restora-google-maps="1"]'
    );

    const handleLoaded = () => {
      const maps = readWindowGoogleMaps();
      if (maps) {
        resolve(maps);
      } else {
        googleMapsLoadPromise = null;
        reject(new Error('Google Maps script loaded but window.google.maps was unavailable.'));
      }
    };

    if (existingScript) {
      existingScript.addEventListener('load', handleLoaded, { once: true });
      existingScript.addEventListener(
        'error',
        () => {
          googleMapsLoadPromise = null;
          reject(new Error('Failed to load Google Maps Platform JavaScript API.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      trimmedKey
    )}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.restoraGoogleMaps = '1';
    script.onload = handleLoaded;
    script.onerror = () => {
      googleMapsLoadPromise = null;
      reject(new Error('Network error while loading Google Maps Platform JavaScript API.'));
    };
    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
}

/**
 * Curated Mocha Brown & Pale Lavender Google Map style tokens matching RESTORA.
 */
export const RESTORA_GOOGLE_MAP_STYLES: Array<Record<string, unknown>> = [
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#dcd7e6' }],
  },
  {
    featureType: 'landscape',
    elementType: 'geometry',
    stylers: [{ color: '#f5f2ef' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.fill',
    stylers: [{ color: '#ffffff' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#d7cfc8' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#e8ebe6' }],
  },
  {
    featureType: 'poi.business',
    stylers: [{ visibility: 'off' }],
  },
];
