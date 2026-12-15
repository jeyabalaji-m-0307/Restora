import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  ShieldAlert,
  Star,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
  type LiquidSelectOption,
} from '../../components/crystal';
import { GOOGLE_MAPS_API_KEY, IS_GOOGLE_MAPS_CONFIGURED } from '../../config/environment';
import { calculateDistanceKm } from '../../data/indiaGeography';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import {
  buildVerifiedDirectionsUrl,
  hasValidCoordinates,
  loadGoogleMapsApi,
  RESTORA_GOOGLE_MAP_STYLES,
  type GoogleMapInstance,
  type GoogleMapsRuntimeNamespace,
  type GoogleMarkerInstance,
  type GoogleSymbolIcon,
} from '../../lib/googleMapsLoader';

export interface DirectionPropertyEntry {
  id: string;
  kind: 'hotel' | 'restaurant';
  name: string;
  subtitle: string;
  address: string;
  city: string;
  state: string;
  pinCode: string | null;
  imageUrl: string | null;
  rating: number | null;
  starRating: number | null;
  reviewCount: number;
  isVerified: boolean;
  latitude: number | null;
  longitude: number | null;
  detailPath: string;
}

const DEFAULT_INDIA_CENTER = { lat: 21.1458, lng: 79.0882 };

function buildMarkerIcon(
  maps: GoogleMapsRuntimeNamespace,
  isSelected: boolean,
  kind: 'hotel' | 'restaurant'
): GoogleSymbolIcon {
  return {
    path: maps.SymbolPath.CIRCLE,
    scale: isSelected ? 12 : 8.5,
    fillColor: isSelected ? '#6F4E37' : kind === 'hotel' ? '#4A3323' : '#8C6E58',
    fillOpacity: 1,
    strokeColor: isSelected ? '#E6E0F0' : '#FFFFFF',
    strokeWeight: isSelected ? 3.5 : 2,
  };
}

export const DirectionPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSelectedId = searchParams.get('selected') ?? '';
  const initialCity = searchParams.get('city') ?? 'All Cities';
  const initialQuery = searchParams.get('q') ?? '';

  const { hotels, restaurants, loading } = useLiveCatalog();

  const [query, setQuery] = useState(initialQuery);
  const [cityFilter, setCityFilter] = useState(initialCity);
  const [kindFilter, setKindFilter] = useState<'all' | 'hotel' | 'restaurant'>('all');
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');

  // Browser geolocation (only requested when user explicitly clicks "Use My Location")
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  // Google Maps JS runtime refs & state
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<GoogleMapInstance | null>(null);
  const mapsNamespaceRef = useRef<GoogleMapsRuntimeNamespace | null>(null);
  const markersMapRef = useRef<Map<string, GoogleMarkerInstance>>(new Map());
  const userMarkerRef = useRef<GoogleMarkerInstance | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Unify registered hotels & approved restaurants into real property records
  const allProperties = useMemo<DirectionPropertyEntry[]>(() => {
    const hotelEntries: DirectionPropertyEntry[] = hotels.map((h) => ({
      id: h.id,
      kind: 'hotel',
      name: h.name,
      subtitle: h.propertyCategory || 'Hospitality Property',
      address: h.address || `${h.city}${h.state ? `, ${h.state}` : ''}`,
      city: h.city,
      state: h.state || h.region || 'India',
      pinCode: h.pinCode ?? null,
      imageUrl: h.heroImage || null,
      rating: Number.isFinite(h.guestScore) && h.guestScore > 0 ? Number(h.guestScore) : null,
      starRating: Number.isFinite(h.starRating) && h.starRating > 0 ? Number(h.starRating) : null,
      reviewCount: h.reviewCount ?? 0,
      isVerified: Boolean(h.isVerified),
      latitude: hasValidCoordinates(h.latitude, h.longitude) ? Number(h.latitude) : null,
      longitude: hasValidCoordinates(h.latitude, h.longitude) ? Number(h.longitude) : null,
      detailPath: `/hotels/${h.id}`,
    }));

    const restaurantEntries: DirectionPropertyEntry[] = restaurants.map((r) => ({
      id: r.id,
      kind: 'restaurant',
      name: r.name,
      subtitle: `${r.cuisine}${r.restaurant_category ? ` · ${r.restaurant_category}` : ''}`,
      address:
        r.address ||
        `${r.neighborhood ? `${r.neighborhood}, ` : ''}${r.city}${r.state ? `, ${r.state}` : ''}`,
      city: r.city,
      state: r.state || 'India',
      pinCode: r.pin_code ?? null,
      imageUrl: r.cover_image_url || null,
      rating: r.rating_avg != null && Number(r.rating_avg) > 0 ? Number(r.rating_avg) : null,
      starRating: null,
      reviewCount: r.review_count ?? 0,
      isVerified: Boolean(r.is_verified || r.status === 'approved'),
      latitude: hasValidCoordinates(r.latitude, r.longitude) ? Number(r.latitude) : null,
      longitude: hasValidCoordinates(r.latitude, r.longitude) ? Number(r.longitude) : null,
      detailPath: `/restaurant/${r.id}`,
    }));

    return [...hotelEntries, ...restaurantEntries];
  }, [hotels, restaurants]);

  // Distinct city filter options directly from real registered properties
  const cityOptions = useMemo<LiquidSelectOption[]>(() => {
    const citySet = new Set<string>();
    for (const p of allProperties) {
      if (p.city) citySet.add(p.city);
    }
    const sorted = Array.from(citySet).sort((a, b) => a.localeCompare(b));
    return [
      { value: 'All Cities', label: 'All Registered Cities', icon: <MapPin className="h-3.5 w-3.5" /> },
      ...sorted.map((c) => ({ value: c, label: c })),
    ];
  }, [allProperties]);

  // Filter & optional distance sort
  const filteredProperties = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allProperties.filter((p) => {
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      if (cityFilter !== 'All Cities' && p.city.toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.address} ${p.city} ${p.state} ${p.pinCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (userLocation) {
      return [...list].sort((a, b) => {
        const dA =
          hasValidCoordinates(a.latitude, a.longitude)
            ? calculateDistanceKm(userLocation.lat, userLocation.lng, a.latitude!, a.longitude!)
            : Number.POSITIVE_INFINITY;
        const dB =
          hasValidCoordinates(b.latitude, b.longitude)
            ? calculateDistanceKm(userLocation.lat, userLocation.lng, b.latitude!, b.longitude!)
            : Number.POSITIVE_INFINITY;
        return dA - dB;
      });
    }
    return list;
  }, [allProperties, cityFilter, kindFilter, query, userLocation]);

  // Keep selectedId synchronized
  useEffect(() => {
    if (filteredProperties.length === 0) {
      if (selectedId) setSelectedId('');
      return;
    }
    if (!selectedId || !filteredProperties.some((p) => p.id === selectedId)) {
      setSelectedId(filteredProperties[0].id);
    }
  }, [filteredProperties, selectedId]);

  const selectedProperty = useMemo(
    () => filteredProperties.find((p) => p.id === selectedId) ?? null,
    [filteredProperties, selectedId]
  );

  const selectedDirectionsUrl = useMemo(() => {
    if (!selectedProperty) return null;
    return buildVerifiedDirectionsUrl({
      latitude: selectedProperty.latitude,
      longitude: selectedProperty.longitude,
      name: selectedProperty.name,
      address: selectedProperty.address,
      city: selectedProperty.city,
      origin: userLocation,
    });
  }, [selectedProperty, userLocation]);

  const mappableCount = useMemo(
    () => filteredProperties.filter((p) => hasValidCoordinates(p.latitude, p.longitude)).length,
    [filteredProperties]
  );

  // Sync URL query params for deep links & refresh persistence
  const selectProperty = (id: string) => {
    setSelectedId(id);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('selected', id);
    if (cityFilter !== 'All Cities') nextParams.set('city', cityFilter);
    else nextParams.delete('city');
    setSearchParams(nextParams, { replace: true });
  };

  // Request user location strictly on user interaction
  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied');
      setGeoMessage('Browser geolocation is unavailable on this device.');
      return;
    }
    setGeoStatus('requesting');
    setGeoMessage('Requesting permission to locate nearby hotels and calculate routes…');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserLocation(coords);
        setGeoStatus('granted');
        setGeoMessage('Your location is active on the map and pre-filled for Directions.');
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo(coords);
          mapInstanceRef.current.setZoom(12);
        }
      },
      (err) => {
        setGeoStatus('denied');
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission declined. Google Maps will prompt for starting location when Get Directions opens.'
            : 'Unable to acquire GPS coordinates right now.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  // Initialize interactive Google Map when key is configured
  useEffect(() => {
    if (!IS_GOOGLE_MAPS_CONFIGURED || !mapContainerRef.current) return;

    let cancelled = false;
    loadGoogleMapsApi(GOOGLE_MAPS_API_KEY)
      .then((maps) => {
        if (cancelled || !mapContainerRef.current) return;
        mapsNamespaceRef.current = maps;

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new maps.Map(mapContainerRef.current, {
            center: DEFAULT_INDIA_CENTER,
            zoom: 5,
            mapTypeControl: true,
            streetViewControl: false,
            fullscreenControl: true,
            zoomControl: true,
            gestureHandling: 'greedy',
            styles: RESTORA_GOOGLE_MAP_STYLES,
          });
        }
        setMapReady(true);
        setMapError(null);
        if (mobileView === 'map') {
          window.setTimeout(() => {
            maps.event.trigger?.(mapInstanceRef.current, 'resize');
          }, 60);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setMapError(
            err instanceof Error ? err.message : 'Unable to load Google Maps JavaScript API.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mobileView]);

  // Synchronize Google Map markers with filtered real properties
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = mapsNamespaceRef.current;
    if (!mapReady || !map || !maps) return;

    // Clear old markers
    markersMapRef.current.forEach((marker) => {
      maps.event.clearInstanceListeners(marker);
      marker.setMap(null);
    });
    markersMapRef.current.clear();

    const bounds = new maps.LatLngBounds();
    let pinCount = 0;

    for (const property of filteredProperties) {
      if (!hasValidCoordinates(property.latitude, property.longitude)) continue;
      const position = { lat: Number(property.latitude), lng: Number(property.longitude) };
      const isSelected = property.id === selectedId;
      const marker = new maps.Marker({
        position,
        map,
        title: `${property.name} (${property.city})`,
        icon: buildMarkerIcon(maps, isSelected, property.kind),
        zIndex: isSelected ? 100 : 10,
      });
      marker.addListener('click', () => {
        selectProperty(property.id);
        itemRefs.current[property.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      markersMapRef.current.set(property.id, marker);
      bounds.extend(position);
      pinCount += 1;
    }

    if (userLocation) {
      if (userMarkerRef.current) {
        userMarkerRef.current.setMap(null);
      }
      userMarkerRef.current = new maps.Marker({
        position: userLocation,
        map,
        title: 'Your Current Location',
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#0EA5E9',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2.5,
        },
        zIndex: 200,
      });
      bounds.extend(userLocation);
    }

    if (pinCount > 0 && !bounds.isEmpty() && !selectedProperty) {
      map.fitBounds(bounds, 48);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredProperties, mapReady, userLocation]);

  // Update active marker highlight & pan smoothly when selection changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = mapsNamespaceRef.current;
    if (!mapReady || !map || !maps) return;

    for (const property of filteredProperties) {
      const marker = markersMapRef.current.get(property.id);
      if (!marker) continue;
      const isSelected = property.id === selectedId;
      marker.setIcon(buildMarkerIcon(maps, isSelected, property.kind));
      marker.setZIndex(isSelected ? 100 : 10);
    }

    if (selectedProperty && hasValidCoordinates(selectedProperty.latitude, selectedProperty.longitude)) {
      map.panTo({
        lat: Number(selectedProperty.latitude),
        lng: Number(selectedProperty.longitude),
      });
      map.setZoom(14);
    }
  }, [filteredProperties, mapReady, selectedId, selectedProperty]);

  const handleFitAllMarkers = () => {
    const map = mapInstanceRef.current;
    const maps = mapsNamespaceRef.current;
    if (!map || !maps) return;
    const bounds = new maps.LatLngBounds();
    let count = 0;
    for (const property of filteredProperties) {
      if (hasValidCoordinates(property.latitude, property.longitude)) {
        bounds.extend({ lat: Number(property.latitude), lng: Number(property.longitude) });
        count += 1;
      }
    }
    if (userLocation) bounds.extend(userLocation);
    if (count > 0 && !bounds.isEmpty()) {
      map.fitBounds(bounds, 56);
    }
  };

  return (
    <div className="pt-28 pb-16 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header + Search Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Navigation className="h-3.5 w-3.5" />
            <span>RESTORA Direction &amp; Google Maps Navigation</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Find &amp; Navigate to Hotels &amp; Restaurants
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            Explore registered Indian hotels and partner dining rooms by city, view verified
            coordinates, and launch turn-by-turn navigation directly in Google Maps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CrystalSecondaryButton
            size="sm"
            leftIcon={<LocateFixed className="h-4 w-4" />}
            onClick={handleUseMyLocation}
            isLoading={geoStatus === 'requesting'}
            data-testid="direction-use-my-location"
          >
            {userLocation ? 'Location Active' : 'Use My Location'}
          </CrystalSecondaryButton>

          {/* Mobile Map / List Switcher */}
          <div className="lg:hidden inline-flex p-1 rounded-2xl crystal-glass border border-[#6F4E37]/15 dark:border-white/15">
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                mobileView === 'map'
                  ? 'crystal-mocha-surface text-white'
                  : 'text-[#4A3323] dark:text-[#E5E4E2]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                mobileView === 'list'
                  ? 'crystal-mocha-surface text-white'
                  : 'text-[#4A3323] dark:text-[#E5E4E2]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List ({filteredProperties.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Geolocation Feedback Banner */}
      {geoMessage && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            geoStatus === 'granted'
              ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20'
              : 'bg-[#E6E0F0]/70 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] border border-[#6F4E37]/15'
          }`}
        >
          <span>{geoMessage}</span>
          {userLocation && (
            <button
              type="button"
              onClick={() => {
                setUserLocation(null);
                setGeoStatus('idle');
                setGeoMessage(null);
              }}
              className="underline text-[11px] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <GlassCard variant="strong" className="p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <GlassInput
              label="Search Hotels, Restaurants or Cities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by hotel name, restaurant name, locality, city, or PIN code…"
              leftIcon={<Search className="h-4 w-4" />}
              data-testid="direction-search-input"
            />
          </div>

          <div className="md:col-span-3">
            <LiquidGlassSelect
              label="City Filter"
              value={cityFilter}
              options={cityOptions}
              onChange={setCityFilter}
              searchable
              searchPlaceholder="Filter Indian cities..."
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap gap-1.5 pb-0.5">
            <LiquidGlassSelectionChip
              label={`All (${allProperties.length})`}
              selected={kindFilter === 'all'}
              onClick={() => setKindFilter('all')}
            />
            <LiquidGlassSelectionChip
              label="Hotels"
              icon={<Building2 className="h-3.5 w-3.5" />}
              selected={kindFilter === 'hotel'}
              onClick={() => setKindFilter('hotel')}
            />
            <LiquidGlassSelectionChip
              label="Restaurants"
              icon={<Utensils className="h-3.5 w-3.5" />}
              selected={kindFilter === 'restaurant'}
              onClick={() => setKindFilter('restaurant')}
            />
          </div>
        </div>
      </GlassCard>

      {/* Split-Screen Content: Left Searchable List | Right Google Maps & Selected Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Searchable Hotel & Restaurant Listings */}
        <div
          className={`lg:col-span-5 space-y-3 ${
            mobileView === 'list' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              {loading
                ? 'Loading registered venues…'
                : `${filteredProperties.length} Registered ${
                    filteredProperties.length === 1 ? 'Property' : 'Properties'
                  }`}
            </p>
            <span className="text-[11px] font-semibold text-[var(--role-text-muted)]">
              {mappableCount} with verified GPS coordinates
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="crystal-glass rounded-3xl p-4 animate-pulse flex gap-3">
                  <div className="h-20 w-20 rounded-2xl bg-[#E5E4E2] dark:bg-white/10 shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 w-2/3 rounded bg-[#E5E4E2] dark:bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-[#E6E0F0] dark:bg-white/8" />
                    <div className="h-3 w-3/4 rounded bg-[#E5E4E2] dark:bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProperties.length === 0 ? (
            <GlassCard variant="lavender" className="p-8 text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center mx-auto">
                <Compass className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  No registered hotels or restaurants match
                </h2>
                <p className="text-xs text-[var(--role-text-muted)] max-w-sm mx-auto leading-relaxed">
                  {allProperties.length === 0
                    ? 'Verified properties added by hospital partners or imported via Super Admin will appear automatically on RESTORA Direction Map.'
                    : 'Clear your city or keyword filters to view all published properties.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {allProperties.length > 0 ? (
                  <CrystalPrimaryButton
                    size="sm"
                    onClick={() => {
                      setQuery('');
                      setCityFilter('All Cities');
                      setKindFilter('all');
                    }}
                  >
                    Reset Filters
                  </CrystalPrimaryButton>
                ) : (
                  <Link to="/signup/restaurant">
                    <CrystalPrimaryButton size="sm">Register a Partner Venue</CrystalPrimaryButton>
                  </Link>
                )}
              </div>
            </GlassCard>
          ) : (
            <div className="space-y-3 lg:max-h-[650px] lg:overflow-y-auto lg:pr-1">
              {filteredProperties.map((property) => {
                const isSelected = property.id === selectedId;
                const hasCoords = hasValidCoordinates(property.latitude, property.longitude);
                const distanceKm =
                  userLocation && hasCoords
                    ? calculateDistanceKm(
                        userLocation.lat,
                        userLocation.lng,
                        property.latitude!,
                        property.longitude!
                      )
                    : null;
                const dirUrl = buildVerifiedDirectionsUrl({
                  latitude: property.latitude,
                  longitude: property.longitude,
                  name: property.name,
                  address: property.address,
                  city: property.city,
                  origin: userLocation,
                });

                return (
                  <button
                    key={property.id}
                    ref={(el) => {
                      itemRefs.current[property.id] = el;
                    }}
                    type="button"
                    onClick={() => selectProperty(property.id)}
                    data-testid={`direction-listing-${property.id}`}
                    className={`w-full text-left rounded-3xl p-4 transition-all cursor-pointer border ${
                      isSelected
                        ? 'crystal-glass-strong border-[#6F4E37] dark:border-[#E6E0F0] shadow-lg ring-1 ring-[#6F4E37]/25'
                        : 'crystal-glass border-[#6F4E37]/12 dark:border-white/10 hover:border-[#6F4E37]/35'
                    }`}
                  >
                    <div className="flex gap-3.5">
                      <div className="h-20 w-20 rounded-2xl overflow-hidden bg-[#E6E0F0]/70 dark:bg-white/10 shrink-0 flex items-center justify-center">
                        {property.imageUrl ? (
                          <img
                            src={property.imageUrl}
                            alt={property.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : property.kind === 'hotel' ? (
                          <Building2 className="h-7 w-7 text-[#6F4E37] dark:text-[#E6E0F0]" />
                        ) : (
                          <Utensils className="h-7 w-7 text-[#6F4E37] dark:text-[#E6E0F0]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                            {property.kind === 'hotel' ? (
                              <Building2 className="h-2.5 w-2.5" />
                            ) : (
                              <Utensils className="h-2.5 w-2.5" />
                            )}
                            {property.kind === 'hotel' ? 'Hotel' : 'Restaurant'}
                          </span>
                          {property.rating !== null && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                              <Star className="h-3 w-3 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
                              {property.rating.toFixed(1)}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                          {property.name}
                        </h3>
                        <p className="text-[11px] text-[var(--role-text-muted)] line-clamp-1">
                          {property.address}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {property.city}
                            {distanceKm !== null && ` · ${distanceKm.toFixed(1)} km away`}
                          </span>

                          <a
                            href={dirUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl crystal-mocha-surface text-[10px] font-bold text-white hover:opacity-95"
                          >
                            <Navigation className="h-2.5 w-2.5" />
                            <span>Directions</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Interactive Google Maps Canvas & Selected Hotel/Restaurant Info Card */}
        <div
          className={`lg:col-span-7 space-y-4 ${
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <GlassCard
            variant="strong"
            className="overflow-hidden border border-[#6F4E37]/16 dark:border-white/15 relative"
          >
            {/* Interactive Google Map Canvas OR Honest API Key Notice */}
            {IS_GOOGLE_MAPS_CONFIGURED && !mapError ? (
              <div className="relative h-[440px] sm:h-[520px] w-full bg-[#E6E0F0]/35">
                <div
                  ref={mapContainerRef}
                  data-testid="direction-google-map-canvas"
                  className="h-full w-full"
                />
                {!mapReady && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    Loading Google Maps Platform…
                  </div>
                )}

                {mapReady && mappableCount > 0 && (
                  <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<Compass className="h-3.5 w-3.5" />}
                      onClick={handleFitAllMarkers}
                    >
                      Fit All Pins ({mappableCount})
                    </CrystalSecondaryButton>
                  </div>
                )}
              </div>
            ) : (
              <div
                data-testid="direction-maps-key-notice"
                className="p-6 sm:p-8 space-y-4 bg-white/65 dark:bg-black/20"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#6F4E37]/12 dark:bg-white/12 text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                      Google Maps Platform Interactive Canvas Unavailable
                    </span>
                    <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Configure Restricted Google Maps API Key to Render Embedded Interactive Map
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)] leading-relaxed max-w-2xl">
                      {mapError ||
                        'Add a browser-restricted VITE_GOOGLE_MAPS_API_KEY (Maps JavaScript API enabled, restricted by HTTP referrer to https://restora-8a4b9.web.app/*, https://www.restora.in/*, and http://localhost:3000/*) to .env.local and rebuild.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Selected Hotel / Restaurant Information Card (Bottom Sheet / Overlay Card) */}
            {selectedProperty && selectedDirectionsUrl && (
              <div
                data-testid="direction-selected-card"
                className="p-5 sm:p-6 border-t border-[#6F4E37]/14 dark:border-white/12 bg-white/88 dark:bg-[#1E1612]/92 backdrop-blur-xl"
              >
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div className="flex gap-4 min-w-0">
                    <div className="h-20 w-24 rounded-2xl overflow-hidden bg-[#E6E0F0]/75 dark:bg-white/10 shrink-0 flex items-center justify-center">
                      {selectedProperty.imageUrl ? (
                        <img
                          src={selectedProperty.imageUrl}
                          alt={selectedProperty.name}
                          className="h-full w-full object-cover"
                        />
                      ) : selectedProperty.kind === 'hotel' ? (
                        <Building2 className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0]" />
                      ) : (
                        <Utensils className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0]" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded-lg bg-[#E6E0F0] dark:bg-white/15 text-[#4A3323] dark:text-[#E6E0F0]">
                          {selectedProperty.kind === 'hotel' ? 'Hotel Property' : 'Restaurant'}
                        </span>
                        {selectedProperty.isVerified && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        )}
                        {selectedProperty.rating !== null && (
                          <span className="inline-flex items-center gap-1 text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
                            {selectedProperty.rating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                        {selectedProperty.name}
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        {selectedProperty.address} · {selectedProperty.city}
                        {selectedProperty.pinCode ? ` (${selectedProperty.pinCode})` : ''}
                      </p>
                      {hasValidCoordinates(selectedProperty.latitude, selectedProperty.longitude) && (
                        <p className="font-mono text-[11px] text-[#6F4E37] dark:text-[#E6E0F0]">
                          Coordinates: {Number(selectedProperty.latitude).toFixed(6)},{' '}
                          {Number(selectedProperty.longitude).toFixed(6)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto justify-end">
                    <Link to={selectedProperty.detailPath}>
                      <CrystalSecondaryButton size="sm">
                        {selectedProperty.kind === 'hotel' ? 'View Hotel' : 'View Restaurant'}
                      </CrystalSecondaryButton>
                    </Link>

                    <a
                      href={selectedDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="direction-get-directions-cta"
                      className="h-10 px-4 rounded-2xl crystal-mocha-surface text-xs font-extrabold text-white inline-flex items-center gap-1.5 shadow-md hover:opacity-95 transition-opacity"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Get Directions</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
