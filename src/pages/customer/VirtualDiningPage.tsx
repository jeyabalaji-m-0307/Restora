import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Eye,
  Footprints,
  Gamepad2,
  Glasses,
  Info,
  Layers,
  MapPin,
  Move,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
  LiquidGlassSwitch,
} from '../../components/crystal';
import { Architectural2DFloorPlan } from '../../components/virtual-dining/Architectural2DFloorPlan';
import type { VirtualCameraMode } from '../../components/virtual-dining/VirtualRestaurant3DCanvas';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  computeVenueSeatingStats,
  findSeatById,
  getSeatDisplayInfo,
} from '../../services/virtualDining/virtualDiningRules';
import type {
  DiningZoneId,
  LightingPreset,
} from '../../services/virtualDining/virtualDiningTypes';

const LazyVirtualRestaurant3DCanvas = React.lazy(
  () => import('../../components/virtual-dining/VirtualRestaurant3DCanvas')
);

type ViewMode = '2d' | '3d' | 'vr';

export const VirtualDiningPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const fromReservations = searchParams.get('from') === 'reservations';
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addBooking } = useOrderTracking();
  const { logActivity } = useRestora3Ecosystem();
  const { restaurants } = useLiveCatalog();
  const demoAllowed = isDemoModeEnabled();
  const effectiveVenueId = id ?? (demoAllowed ? 'demo-rest-surya-mahal' : restaurants[0]?.id ?? '');
  const {
    getLayout,
    sessionId,
    getSeatLocks,
    simulateOtherGuestHold,
    releaseSimulatedHold,
    getSelectedSeatIds,
    hoveredSeatId,
    setHoveredSeatId,
    toggleSeatForVenue,
    clearSelectedSeats,
    reserveSelectedSeats,
    setLightingPreset,
  } = useVirtualDining();

  const layout = getLayout(effectiveVenueId);
  const selectedSeatIds = getSelectedSeatIds(layout.restaurantId);
  const seatLocks = getSeatLocks(layout.restaurantId);
  const stats = useMemo(() => computeVenueSeatingStats(layout), [layout]);

  const heldByOtherIds = useMemo(
    () =>
      Object.values(seatLocks)
        .filter((l) => l.holderSessionId !== sessionId)
        .map((l) => l.seatId),
    [seatLocks, sessionId]
  );

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [cameraMode, setCameraMode] = useState<VirtualCameraMode>('first_person');
  const [activeZoneId, setActiveZoneId] = useState<DiningZoneId | null>('main_dining');
  const [zoneFocusNonce, setZoneFocusNonce] = useState(0);
  const [resetViewNonce, setResetViewNonce] = useState(0);
  const [leftZonesOpen, setLeftZonesOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [rightInspectorOpen, setRightInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [showTouchJoystick, setShowTouchJoystick] = useState(false);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);
  const [zoneFilter, setZoneFilter] = useState<DiningZoneId | 'all'>('all');

  const [inspectedSeatId, setInspectedSeatId] = useState<string | null>(
    () => layout.furniture[0]?.seats[0]?.id ?? null
  );

  // WebXR capability & comfort settings
  const [vrSupported, setVrSupported] = useState<boolean | null>(null);
  const [vrSessionActive, setVrSessionActive] = useState(false);
  const [vrLocomotion, setVrLocomotion] = useState<'teleport' | 'smooth'>('teleport');
  const [vrSeatedMode, setVrSeatedMode] = useState(false);
  const [vrComfortVignette, setVrComfortVignette] = useState(true);
  const [vrReducedMotion, setVrReducedMotion] = useState(false);
  const [vrSpeed, setVrSpeed] = useState(1);

  // Instant Reservation Summary form state
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bookingTime, setBookingTime] = useState('19:30');
  const [guestName, setGuestName] = useState('Aarav Sharma');
  const [guestPhone, setGuestPhone] = useState('+91 98201 44810');
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const xr = (
      navigator as Navigator & { xr?: { isSessionSupported?: (m: string) => Promise<boolean> } }
    ).xr;
    if (!xr?.isSessionSupported) {
      setVrSupported(false);
      return;
    }
    xr.isSessionSupported('immersive-vr')
      .then((ok) => {
        if (active) setVrSupported(Boolean(ok));
      })
      .catch(() => {
        if (active) setVrSupported(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const inspectedDetails = useMemo(
    () => findSeatById(layout, hoveredSeatId ?? inspectedSeatId ?? selectedSeatIds[0] ?? null),
    [hoveredSeatId, inspectedSeatId, layout, selectedSeatIds]
  );

  const inspectedDisplayInfo = useMemo(() => {
    if (!inspectedDetails) return null;
    return getSeatDisplayInfo({
      furniture: inspectedDetails.furniture,
      seat: inspectedDetails.seat,
      zones: layout.zones,
      activeLock: seatLocks[inspectedDetails.seat.id] ?? null,
      currentSessionId: sessionId,
    });
  }, [inspectedDetails, layout.zones, seatLocks, sessionId]);

  const selectedSeatEntries = useMemo(
    () =>
      selectedSeatIds
        .map((sid) => findSeatById(layout, sid))
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [layout, selectedSeatIds]
  );

  const zoneAvailabilityMap = useMemo(() => {
    const map: Record<string, { total: number; available: number }> = {};
    for (const z of layout.zones) {
      map[z.id] = { total: 0, available: 0 };
    }
    for (const f of layout.furniture) {
      const bucket = map[f.zoneId] ?? { total: 0, available: 0 };
      for (const s of f.seats) {
        bucket.total += 1;
        if (s.status === 'available' && !heldByOtherIds.includes(s.id)) {
          bucket.available += 1;
        }
      }
      map[f.zoneId] = bucket;
    }
    return map;
  }, [layout, heldByOtherIds]);

  const filteredDirectoryFurniture = useMemo(
    () =>
      zoneFilter === 'all'
        ? layout.furniture
        : layout.furniture.filter((f) => f.zoneId === zoneFilter),
    [layout.furniture, zoneFilter]
  );

  const handleZoneFocus = (zoneId: DiningZoneId) => {
    setActiveZoneId(zoneId);
    setZoneFocusNonce((n) => n + 1);
    if (viewMode === '3d') {
      setCameraMode('first_person');
    }
    const zoneLabel = layout.zones.find((z) => z.id === zoneId)?.name ?? 'Selected Zone';
    toast({
      title: `Viewing ${zoneLabel}`,
      description:
        viewMode === '3d'
          ? 'Camera glided smoothly to this dining zone.'
          : 'Highlighted zone on the Architectural Floor Plan.',
      variant: 'info',
    });
  };

  const handleSeatClick = (seatId: string) => {
    setInspectedSeatId(seatId);
    setRightInspectorOpen(true);
    const res = toggleSeatForVenue(layout.restaurantId, seatId);
    const details = findSeatById(layout, seatId);

    if (!res.ok) {
      if (res.conflictDetected) {
        setConflictAlert(
          res.reason ??
            `Seat ${details?.seat.seatCode ?? ''} is currently held by another guest in this demo session.`
        );
      }
      toast({
        title: res.conflictDetected
          ? `Seat Conflict — ${details?.seat.seatCode ?? 'Seat'}`
          : details
          ? `${details.seat.seatCode} Unavailable`
          : 'Seat Unavailable',
        description: res.reason,
        variant: 'info',
      });
      return;
    }

    setConflictAlert(null);
    toast({
      title: res.selectedNow
        ? `Selected ${details?.seat.seatCode ?? 'Seat'}`
        : `Deselected ${details?.seat.seatCode ?? 'Seat'}`,
      description: details
        ? `${details.furniture.label} · ${details.seat.viewPreference}`
        : undefined,
      variant: 'success',
    });
  };

  const handleSimulateConflictForInspected = () => {
    if (!inspectedDetails) return;
    const seatId = inspectedDetails.seat.id;
    const existingLock = seatLocks[seatId];
    if (existingLock && existingLock.holderSessionId !== sessionId) {
      releaseSimulatedHold(layout.restaurantId, seatId);
      setConflictAlert(null);
      toast({
        title: `Hold Released on ${inspectedDetails.seat.seatCode}`,
        description: 'This seat is available to select again.',
        variant: 'success',
      });
      return;
    }

    const res = simulateOtherGuestHold(
      layout.restaurantId,
      seatId,
      'Guest Session #2 (Concurrent Demo)'
    );
    if (!res.ok) {
      toast({
        title: 'Cannot simulate hold',
        description: res.reason,
        variant: 'info',
      });
      return;
    }

    toast({
      title: `Simulated Concurrent Hold on ${res.seatCode}`,
      description: `Click ${res.seatCode} now to verify conflict protection blocks double-selection.`,
      variant: 'info',
    });
  };

  const handlePreviewSeatView = (seatId: string) => {
    setInspectedSeatId(seatId);
    setViewMode('3d');
    setCameraMode('seat_preview');
    toast({
      title: 'Seated Sightline Active',
      description: 'Previewing the exact eye-level view from this chair.',
      variant: 'info',
    });
  };

  const handleConfirmSeatReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSeatEntries.length === 0) {
      toast({
        title: 'Select at least one available seat',
        description: 'Click any individual chair, booth, garden, or sofa seat first.',
        variant: 'info',
      });
      return;
    }

    const code = `RST-VD-${Math.floor(1000 + Math.random() * 8999)}`;
    const seatCodes = reserveSelectedSeats(layout.restaurantId, code, guestName.trim() || 'Guest');
    const primaryArrangement = selectedSeatEntries[0]?.furniture.code ?? 'T01';
    const primaryZone =
      layout.zones.find((z) => z.id === selectedSeatEntries[0]?.seat.zoneId)?.name ??
      'Main Dining Hall';

    addBooking({
      id: `res-vd-${Date.now()}`,
      bookingCode: code,
      restaurantId: layout.restaurantId,
      restaurantName: layout.restaurantName,
      city: layout.city,
      date: bookingDate,
      time: bookingTime,
      partySize: seatCodes.length,
      tableNumber: `${primaryArrangement} (${seatCodes.join(', ')})`,
      section: primaryZone,
      status: 'confirmed',
      guestName: guestName.trim() || 'Aarav Sharma',
      guestEmail: 'arjun.mehta@restora.in',
      guestPhone: guestPhone.trim() || '+91 98201 44810',
      specialRequests: `RESTORA Virtual Dining Exact Seats: ${seatCodes.join(', ')}`,
    });

    logActivity({
      portal: 'customer',
      category: 'reservation',
      actor: guestName.trim() || 'Aarav Sharma',
      title: `Reserved Virtual Dining seats ${seatCodes.join(', ')} at ${layout.restaurantName}`,
      detail: `${bookingDate} at ${bookingTime} · ${primaryZone}`,
    });

    setConfirmedCode(code);
    toast({
      title: `Reserved ${seatCodes.join(', ')} (${code})`,
      description: 'Synced live across 2D, 3D, VR, and My Bookings.',
      variant: 'success',
    });
  };

  const handleLightingChange = (preset: LightingPreset) => {
    setLightingPreset(layout.restaurantId, preset);
  };

  const lightingOptions: Array<{ id: LightingPreset; label: string }> = [
    { id: 'golden_twilight', label: 'Twilight' },
    { id: 'champagne_evening', label: 'Evening' },
    { id: 'candlelit_royal', label: 'Candlelit' },
    { id: 'crystal_daylight', label: 'Daylight' },
  ];

  // Responsive spatial grid giving the center 3D/2D viewport maximum architectural width
  const workspaceGridClass =
    leftZonesOpen && rightInspectorOpen
      ? 'xl:grid-cols-[248px_minmax(0,1fr)_288px]'
      : leftZonesOpen
      ? 'xl:grid-cols-[248px_minmax(0,1fr)]'
      : rightInspectorOpen
      ? 'xl:grid-cols-[minmax(0,1fr)_288px]'
      : 'xl:grid-cols-1';

  return (
    <div className="pt-4 sm:pt-5 pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
      {/* TOP SPATIAL BAR: Restaurant Name · Experience Mode Switcher · Exit / Return */}
      <div
        data-testid="vd-top-bar"
        className="rounded-3xl crystal-glass-strong border border-[#6F4E37]/15 dark:border-white/12 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--role-text-muted)]">
            <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">{layout.hotelName}</span>
            <span aria-hidden="true">·</span>
            <span>{layout.city}</span>
            <span aria-hidden="true">·</span>
            <span>
              {layout.digitalTwinStatus === 'owner_customized'
                ? 'Owner-Configured Layout'
                : 'Representative Architectural Demo'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tracking-tight truncate">
            {layout.restaurantName}
          </h1>
        </div>

        {/* Three Connected Experience Modes */}
        <div
          className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12"
          role="tablist"
          aria-label="Virtual dining experience modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === '2d'}
            data-testid="vd-mode-2d"
            onClick={() => setViewMode('2d')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              viewMode === '2d'
                ? 'crystal-mocha-surface text-white'
                : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">Overview</span>
            <span className="hidden sm:inline">Architectural Overview</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === '3d'}
            data-testid="vd-mode-3d"
            onClick={() => setViewMode('3d')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              viewMode === '3d'
                ? 'crystal-mocha-surface text-white'
                : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">3D Mode</span>
            <span className="hidden sm:inline">Interactive 3D</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'vr'}
            data-testid="vd-mode-vr"
            onClick={() => setViewMode('vr')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              viewMode === 'vr'
                ? 'crystal-mocha-surface text-white'
                : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60 dark:hover:bg-white/10'
            }`}
          >
            <Glasses className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">VR</span>
            <span className="hidden sm:inline">Immersive VR</span>
          </button>
        </div>

        {/* Exit / Return Actions + Side Panel Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="toggle-left-zones-btn"
            onClick={() => setLeftZonesOpen((v) => !v)}
            className="px-2.5 py-2 rounded-xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/15 dark:border-white/12 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center gap-1.5 cursor-pointer hover:bg-white"
            title="Toggle restaurant zone selector"
          >
            {leftZonesOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">Zones</span>
          </button>
          <button
            type="button"
            data-testid="toggle-right-inspector-btn"
            onClick={() => setRightInspectorOpen((v) => !v)}
            className="px-2.5 py-2 rounded-xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/15 dark:border-white/12 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center gap-1.5 cursor-pointer hover:bg-white"
            title="Toggle seat inspector panel"
          >
            {rightInspectorOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">Inspector</span>
          </button>

          {fromReservations ? (
            <Link
              to={`/reservations?restaurant=${layout.restaurantId}&stage=2`}
              data-testid="vd-return-reservations-link"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6F4E37] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#5E402C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Reservation ({selectedSeatIds.length})
            </Link>
          ) : (
            <Link
              to={`/restaurant/${layout.restaurantId}`}
              data-testid="vd-exit-link"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 dark:border-white/15 px-3.5 py-2 text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit Virtual Dining
            </Link>
          )}
        </div>
      </div>

      {/* Simultaneous Multi-Customer Conflict Banner */}
      {conflictAlert && (
        <div
          data-testid="seat-conflict-banner"
          role="alert"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C3409] dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">Simultaneous Seat Selection Conflict Prevented</p>
              <p className="mt-0.5">{conflictAlert}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConflictAlert(null)}
            className="font-extrabold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* MAIN SPATIAL WORKSPACE: Collapsible Left Zones · Unobstructed Center · Contextual Right Inspector */}
      <div className={`grid grid-cols-1 ${workspaceGridClass} gap-4 items-start`}>
        {/* LEFT PANEL: Collapsible Restaurant Zone Selector */}
        {leftZonesOpen && (
          <GlassCard
            variant="strong"
            className="order-2 xl:order-1 p-4 space-y-3"
            data-testid="vd-zone-selector"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <h2 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Seating Zones
                </h2>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[var(--role-text-muted)]">
                {stats.availableSeats}/{stats.totalSeats} open
              </span>
            </div>

            <div className="space-y-1.5">
              {layout.zones.map((zone) => {
                const counts = zoneAvailabilityMap[zone.id] ?? { total: 0, available: 0 };
                const isActive = activeZoneId === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    data-testid={`zone-btn-${zone.id}`}
                    onClick={() => handleZoneFocus(zone.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-2xl border transition-colors cursor-pointer ${
                      isActive
                        ? 'crystal-mocha-surface text-white border-[#6F4E37]'
                        : 'bg-white/75 dark:bg-white/5 border-[#6F4E37]/12 dark:border-white/10 text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold truncate">{zone.shortLabel}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums shrink-0 ${
                          isActive ? 'text-[#E6E0F0]' : 'text-[var(--role-text-muted)]'
                        }`}
                      >
                        {counts.available}/{counts.total} seats
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 line-clamp-1 ${
                        isActive ? 'text-white/80' : 'text-[var(--role-text-muted)]'
                      }`}
                    >
                      {zone.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-[11px] text-[var(--role-text-muted)] flex items-start gap-2">
              <Info className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
              <span>
                Click any zone to glide the 3D camera or highlight its seating arrangement on the
                architectural floor plan.
              </span>
            </div>
          </GlassCard>
        )}

        {/* CENTER VIEWPORT: Architectural Overview (2D) · Interactive 3D · Immersive VR */}
        <div className="order-1 xl:order-2 min-w-0 space-y-3">
          {viewMode === '2d' && (
            <Architectural2DFloorPlan
              layout={layout}
              selectedSeatIds={selectedSeatIds}
              heldSeatIds={heldByOtherIds}
              hoveredSeatId={hoveredSeatId}
              activeZoneId={activeZoneId}
              onSelectZone={(zid) => handleZoneFocus(zid as DiningZoneId)}
              onHoverSeat={setHoveredSeatId}
              onSelectSeat={handleSeatClick}
            />
          )}

          {viewMode === '3d' && (
            <Suspense
              fallback={
                <div className="h-[540px] lg:h-[640px] rounded-3xl bg-[#1A1310] text-white flex flex-col items-center justify-center gap-3 border border-[#6F4E37]/25">
                  <Sparkles className="h-8 w-8 text-[#E5C185]" />
                  <p className="text-sm font-extrabold">Preparing Architectural 3D Dining Room...</p>
                  <p className="text-xs text-white/70">
                    Building marble surfaces, garden courtyard, crystal chandeliers, and seating
                  </p>
                </div>
              }
            >
              <LazyVirtualRestaurant3DCanvas
                layout={layout}
                selectedSeatIds={selectedSeatIds}
                heldSeatIds={heldByOtherIds}
                hoveredSeatId={hoveredSeatId}
                activePreviewSeatId={inspectedDetails?.seat.id ?? null}
                activeZoneId={activeZoneId}
                zoneFocusNonce={zoneFocusNonce}
                resetViewNonce={resetViewNonce}
                showTouchJoystick={showTouchJoystick}
                cameraMode={cameraMode}
                onCameraModeChange={setCameraMode}
                onHoverSeat={setHoveredSeatId}
                onSelectSeat={handleSeatClick}
                onFallbackTo2D={() => setViewMode('2d')}
                onVrSessionChange={setVrSessionActive}
                vrComfortMode={{
                  locomotion: vrLocomotion,
                  seatedMode: vrSeatedMode,
                  comfortVignette: vrComfortVignette,
                  reducedMotion: vrReducedMotion,
                  speedMultiplier: vrSpeed,
                }}
              />
            </Suspense>
          )}

          {viewMode === 'vr' && (
            <GlassCard
              variant="strong"
              className="p-6 sm:p-7 space-y-6"
              data-testid="vr-mode-panel"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-extrabold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                    WebXR Immersive Dining · Capability &amp; Comfort Studio
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {vrSupported
                      ? 'WebXR Headset Ready for Immersive Entry'
                      : 'Graceful Fallback — WebXR Headset Not Detected'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--role-text-muted)] leading-relaxed">
                    {vrSupported
                      ? 'A compatible WebXR headset is connected. Choose comfortable teleportation or seated exploration height below, then enter VR inside the 3D scene to point your controller at any chair.'
                      : 'This browser or device does not report an active WebXR immersive-vr headset. Your comfort preferences below still apply directly inside Interactive 3D mode (including Seated Exploration Height and Motion Comfort Vignette), or you can inspect every seat in Architectural Overview.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <CrystalPrimaryButton
                    size="md"
                    data-testid="vr-launch-3d-btn"
                    onClick={() => setViewMode('3d')}
                    leftIcon={<Compass className="h-4 w-4" />}
                  >
                    {vrSupported
                      ? vrSessionActive
                        ? 'Return to Active VR Viewport'
                        : 'Launch 3D / Enter WebXR VR'
                      : 'Open Interactive 3D Fallback'}
                  </CrystalPrimaryButton>
                  <CrystalSecondaryButton
                    size="md"
                    data-testid="vr-return-2d-btn"
                    onClick={() => setViewMode('2d')}
                    leftIcon={<Layers className="h-4 w-4" />}
                  >
                    Architectural Overview
                  </CrystalSecondaryButton>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Comfortable Locomotion Mode
                  </p>
                  <LiquidGlassSelect
                    value={vrLocomotion}
                    onChange={(v) => setVrLocomotion(v as 'teleport' | 'smooth')}
                    options={[
                      { value: 'teleport', label: 'Teleportation (Comfortable Default)' },
                      { value: 'smooth', label: 'Smooth Glide Locomotion' },
                    ]}
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-col justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Seated Exploration Mode
                  </p>
                  <LiquidGlassSwitch
                    label={vrSeatedMode ? 'Seated Eye Level (1.25m)' : 'Standing Eye Level (1.65m)'}
                    checked={vrSeatedMode}
                    onChange={setVrSeatedMode}
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-col justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Motion Comfort Vignette
                  </p>
                  <LiquidGlassSwitch
                    label={vrComfortVignette ? 'Soft Peripheral Vignette On' : 'Vignette Off'}
                    checked={vrComfortVignette}
                    onChange={setVrComfortVignette}
                  />
                </div>

                <div className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Movement Speed</span>
                    <span className="font-mono tabular-nums">{vrSpeed.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.1}
                    value={vrSpeed}
                    onChange={(e) => setVrSpeed(Number(e.target.value))}
                    className="w-full accent-[#6F4E37]"
                  />
                  <LiquidGlassSwitch
                    label="Reduced Camera Transition Motion"
                    checked={vrReducedMotion}
                    onChange={setVrReducedMotion}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#E6E0F0]/40 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#2C1E15] dark:text-[#F4F1F8]">
                  <ShieldCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span>
                    Representative architectural demonstration environment — all selected seats stay
                    synchronized across VR, 3D, 2D, and Reservations.
                  </span>
                </div>
                <Link
                  to={`/reservations?restaurant=${layout.restaurantId}&stage=2`}
                  className="font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  Return to Reservation Flow →
                </Link>
              </div>
            </GlassCard>
          )}

          {/* BOTTOM COMPACT CONTROL DOCK (Movement · Camera · Ambience · Reset · Summary) */}
          <div
            data-testid="vd-bottom-dock"
            className="rounded-3xl crystal-glass-strong border border-[#6F4E37]/15 dark:border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            {/* Camera & Movement Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/75 dark:bg-white/8 border border-[#6F4E37]/12 dark:border-white/10">
                <button
                  type="button"
                  data-testid="cam-first-person-btn"
                  onClick={() => {
                    setViewMode('3d');
                    setCameraMode('first_person');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    viewMode === '3d' && cameraMode === 'first_person'
                      ? 'crystal-mocha-surface text-white'
                      : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>First-Person</span>
                </button>
                <button
                  type="button"
                  data-testid="cam-orbit-btn"
                  onClick={() => {
                    setViewMode('3d');
                    setCameraMode('orbit');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    viewMode === '3d' && cameraMode === 'orbit'
                      ? 'crystal-mocha-surface text-white'
                      : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60'
                  }`}
                >
                  <Move className="h-3.5 w-3.5" />
                  <span>Orbit</span>
                </button>
                {inspectedDetails && (
                  <button
                    type="button"
                    data-testid="cam-seat-preview-btn"
                    onClick={() => handlePreviewSeatView(inspectedDetails.seat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      viewMode === '3d' && cameraMode === 'seat_preview'
                        ? 'bg-[#C5A269] text-[#1A1310]'
                        : 'text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white/60'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Seated View</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="dock-reset-view-btn"
                onClick={() => {
                  setViewMode('3d');
                  setResetViewNonce((n) => n + 1);
                }}
                className="px-2.5 py-2 rounded-xl bg-white/75 dark:bg-white/8 border border-[#6F4E37]/14 dark:border-white/12 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5 cursor-pointer hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>Reset View</span>
              </button>

              <button
                type="button"
                data-testid="dock-toggle-joystick-btn"
                onClick={() => {
                  setViewMode('3d');
                  setShowTouchJoystick((v) => !v);
                }}
                className={`px-2.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showTouchJoystick
                    ? 'crystal-mocha-surface text-white border-[#6F4E37]'
                    : 'bg-white/75 dark:bg-white/8 border-[#6F4E37]/14 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8]'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Touch Joystick</span>
              </button>
            </div>

            {/* Architectural Lighting Ambience */}
            <div className="flex flex-wrap items-center gap-1">
              <Sun className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E5C185] mr-1 hidden sm:inline" />
              {lightingOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLightingChange(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    layout.lightingPreset === opt.id
                      ? 'bg-[#2C1E15] text-white dark:bg-[#E6E0F0] dark:text-[#2C1E15]'
                      : 'bg-white/70 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Live Selection Summary + Handoff CTA */}
            <div className="flex items-center gap-2.5">
              <span
                data-testid="dock-selection-summary"
                className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5"
              >
                <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                {selectedSeatEntries.length} Selected
              </span>
              <CrystalPrimaryButton
                size="sm"
                data-testid="dock-handoff-reservation-btn"
                onClick={() => navigate(`/reservations?restaurant=${layout.restaurantId}&stage=2`)}
              >
                Continue to Reservation
              </CrystalPrimaryButton>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Contextual Furniture & Individual Seat Information + Booking Summary */}
        {rightInspectorOpen && (
          <GlassCard
            variant="strong"
            className="order-3 p-4 space-y-4"
            data-testid="vd-seat-inspector"
          >
            <div>
              <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                Contextual Seat Inspector
              </p>
              <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                {inspectedDisplayInfo
                  ? `${inspectedDisplayInfo.seatCode} · ${inspectedDisplayInfo.tableCode}`
                  : 'Click Any Seat to Inspect'}
              </h2>
            </div>

            {inspectedDisplayInfo && inspectedDetails && (
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
                    <p className="text-[10px] text-[var(--role-text-muted)]">Seat Identifier</p>
                    <p className="font-extrabold font-mono text-[#2C1E15] dark:text-[#F4F1F8]">
                      {inspectedDisplayInfo.seatCode}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
                    <p className="text-[10px] text-[var(--role-text-muted)]">Capacity</p>
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {inspectedDisplayInfo.capacity} Guest
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10 space-y-1">
                  <p className="text-[10px] text-[var(--role-text-muted)]">Associated Table</p>
                  <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {inspectedDisplayInfo.tableLabel}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {inspectedDisplayInfo.seatingType} · {inspectedDisplayInfo.chairStyleLabel}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
                    <p className="text-[10px] text-[var(--role-text-muted)]">Availability</p>
                    <p className="font-extrabold capitalize text-[#2C1E15] dark:text-[#F4F1F8]">
                      {inspectedDisplayInfo.availability === 'held_by_other'
                        ? 'Held by Other'
                        : inspectedDisplayInfo.availability}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
                    <p className="text-[10px] text-[var(--role-text-muted)]">Selection Status</p>
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {selectedSeatIds.includes(inspectedDetails.seat.id)
                        ? 'Selected'
                        : 'Not Selected'}
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/10 dark:border-white/10">
                  <p className="text-[10px] text-[var(--role-text-muted)]">Zone &amp; Sightline</p>
                  <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {inspectedDisplayInfo.zoneName}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                    {inspectedDisplayInfo.viewLocation}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <CrystalPrimaryButton
                    size="sm"
                    className="w-full"
                    data-testid="toggle-inspected-seat-btn"
                    onClick={() => handleSeatClick(inspectedDetails.seat.id)}
                  >
                    {selectedSeatIds.includes(inspectedDetails.seat.id)
                      ? `Deselect ${inspectedDetails.seat.seatCode}`
                      : inspectedDisplayInfo.availability === 'held_by_other'
                      ? `Attempt Select (${inspectedDetails.seat.seatCode} Held)`
                      : inspectedDetails.seat.status === 'available'
                      ? `Select ${inspectedDetails.seat.seatCode}`
                      : `Seat ${inspectedDetails.seat.status}`}
                  </CrystalPrimaryButton>

                  <CrystalSecondaryButton
                    size="sm"
                    className="w-full"
                    data-testid="preview-seat-view-btn"
                    onClick={() => handlePreviewSeatView(inspectedDetails.seat.id)}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                  >
                    Preview Seated Sightline
                  </CrystalSecondaryButton>

                  {/* Concurrent Demo Session Conflict Protection Control */}
                  {inspectedDetails.seat.status === 'available' && (
                    <button
                      type="button"
                      data-testid="simulate-conflict-hold-btn"
                      onClick={handleSimulateConflictForInspected}
                      className="w-full px-3 py-2 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/8 hover:bg-[#E6E0F0] border border-[#6F4E37]/15 dark:border-white/12 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {inspectedDisplayInfo.availability === 'held_by_other'
                          ? `Release Simulated Hold (${inspectedDetails.seat.seatCode})`
                          : `Simulate Other Guest Hold (${inspectedDetails.seat.seatCode})`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Selected Seats Mini-Summary */}
            <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Your Selection ({selectedSeatEntries.length})
                </span>
                {selectedSeatEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearSelectedSeats(layout.restaurantId)}
                    className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>

              {selectedSeatEntries.length === 0 ? (
                <p className="text-[11px] text-[var(--role-text-muted)] leading-relaxed">
                  Click any individual chair, booth, garden, or sofa seat in 2D or 3D to add it to
                  your booking summary.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedSeatEntries.map(({ seat }) => (
                    <button
                      key={seat.id}
                      type="button"
                      onClick={() => handleSeatClick(seat.id)}
                      title={`Click to remove ${seat.seatCode}`}
                      className="px-2.5 py-1 rounded-lg crystal-mocha-surface text-white text-[11px] font-extrabold font-mono cursor-pointer"
                    >
                      {seat.seatCode} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </GlassCard>
        )}
      </div>

      {/* BELOW-STAGE DIRECTORY & DIRECT RESERVATION CONFIRMATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-1">
        {/* Complete Individual Seat Directory */}
        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                Synchronized Seat Directory
              </p>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Every Individual Seat ({stats.availableSeats} of {stats.totalSeats} Available)
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setZoneFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  zoneFilter === 'all'
                    ? 'crystal-mocha-surface text-white'
                    : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0]'
                }`}
              >
                All Zones
              </button>
              {layout.zones
                .filter((z) => z.id !== 'entrance')
                .map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setZoneFilter(z.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      zoneFilter === z.id
                        ? 'crystal-mocha-surface text-white'
                        : 'bg-white/75 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0]'
                    }`}
                  >
                    {z.shortLabel}
                  </button>
                ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {filteredDirectoryFurniture.map((furn) => (
              <div
                key={furn.id}
                className="p-3 rounded-2xl bg-white/75 dark:bg-white/5 border border-[#6F4E37]/10 dark:border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                    {furn.code} · {furn.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {furn.seats.map((s) => {
                    const isSel = selectedSeatIds.includes(s.id);
                    const isHeld = !isSel && heldByOtherIds.includes(s.id);
                    const disabled = s.status !== 'available' && !isSel && !isHeld;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={disabled}
                        data-testid={`quick-seat-${s.seatCode}`}
                        onClick={() => handleSeatClick(s.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold font-mono cursor-pointer transition-colors ${
                          isSel
                            ? 'crystal-mocha-surface text-white'
                            : isHeld
                            ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40'
                            : s.status === 'available'
                            ? 'bg-[#E6E0F0]/75 dark:bg-white/10 text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#6F4E37] hover:text-white'
                            : 'bg-[#E5E4E2]/70 dark:bg-white/5 text-[var(--role-text-muted)] line-through opacity-60 cursor-not-allowed'
                        }`}
                      >
                        {s.seatCode}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex items-start gap-2 text-[11px] text-[var(--role-text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
            <span>
              <strong>
                {layout.digitalTwinStatus === 'owner_customized'
                  ? 'Owner Customized Layout:'
                  : 'Representative Architectural Demonstration:'}
              </strong>{' '}
              {layout.digitalTwinNote}
            </span>
          </div>
        </GlassCard>

        {/* Instant Booking Summary & Direct Confirmation */}
        <GlassCard variant="strong" className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                Simulated Reservation Summary
              </p>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Selected Seats ({selectedSeatEntries.length})
              </h2>
            </div>
            <Link
              to={`/reservations?restaurant=${layout.restaurantId}&stage=2`}
              className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              Full 11-Step Flow →
            </Link>
          </div>

          {confirmedCode ? (
            <div
              className="p-4 rounded-2xl bg-emerald-600/12 border border-emerald-600/25 space-y-3"
              data-testid="vd-booking-confirmed"
            >
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-extrabold text-sm">
                <CheckCircle2 className="h-4 w-4" />
                <span>Exact Seats Confirmed ({confirmedCode})</span>
              </div>
              <p className="text-xs text-[var(--role-text-muted)]">
                Your selected seats are now locked as Reserved across Architectural Overview,
                Interactive 3D, VR, and My Bookings.
              </p>
              <div className="flex flex-wrap gap-2">
                <CrystalPrimaryButton size="sm" onClick={() => navigate('/my-bookings')}>
                  View in My Bookings
                </CrystalPrimaryButton>
                <CrystalSecondaryButton size="sm" onClick={() => setConfirmedCode(null)}>
                  Select More Seats
                </CrystalSecondaryButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirmSeatReservation} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <LiquidGlassDatePicker
                  label="Dining Date"
                  value={bookingDate}
                  onChange={setBookingDate}
                />
                <LiquidGlassSelect
                  label="Seating Time"
                  value={bookingTime}
                  onChange={setBookingTime}
                  options={[
                    { value: '18:30', label: '18:30 · Sunset' },
                    { value: '19:30', label: '19:30 · Prime Twilight' },
                    { value: '20:30', label: '20:30 · Evening' },
                    { value: '21:15', label: '21:15 · Late Dining' },
                  ]}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <GlassInput
                  label="Guest Name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  required
                />
                <GlassInput
                  label="Mobile Number"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  required
                />
              </div>
              <CrystalPrimaryButton
                type="submit"
                size="lg"
                className="w-full"
                data-testid="confirm-virtual-seats-btn"
                leftIcon={<CalendarCheck className="h-4 w-4" />}
              >
                {selectedSeatEntries.length > 0
                  ? `Reserve ${selectedSeatEntries.length} Selected Seat${
                      selectedSeatEntries.length > 1 ? 's' : ''
                    }`
                  : 'Select Seats Above to Reserve'}
              </CrystalPrimaryButton>
            </form>
          )}
        </GlassCard>
      </div>
    </div>
  );
};
