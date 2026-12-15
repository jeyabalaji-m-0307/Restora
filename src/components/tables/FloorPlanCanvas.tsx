import React, { useMemo, useRef, useState } from 'react';
import {
  Box,
  Grid,
  Maximize2,
  Move,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  DemoFloorTable,
  DemoReservation,
  FloorTableCategory,
  FloorTableStatus,
} from '../../data/indianDemoData';
import type { TrackedFoodOrder } from '../../types/order';
import {
  clampPan,
  clampZoom,
  evaluateTableForParty,
  snapToGrid,
} from '../../lib/tableGeometry';
import { LiquidGlassTabs } from '../crystal';
import { TableDetailsPanel } from './TableDetailsPanel';
import { TableSeats } from './TableSeats';

export interface FloorPlanCanvasProps {
  tables: DemoFloorTable[];
  selectedTableId?: string | null;
  guestCount?: number;
  reservationDate?: string;
  reservationTime?: string;
  mode?: 'customer' | 'owner' | 'staff';
  editable?: boolean;
  reservations?: DemoReservation[];
  orders?: TrackedFoodOrder[];
  onSelectTable?: (table: DemoFloorTable) => void;
  onContinueReservation?: () => void;
  onMoveTable?: (tableId: string, x: number, y: number) => void;
  onStatusChange?: (tableId: string, status: FloorTableStatus) => void;
  onCategoryChange?: (tableId: string, category: FloorTableCategory) => void;
}

const SECTIONS = ['All', 'AC Hall', 'Rooftop', 'Garden', 'Courtyard'] as const;

/**
 * Architectural SVG Floor Blueprint Layer showing:
 * Panoramic Windows, Open Kitchen Pass, Artisanal Bar Counter,
 * Outdoor Terrace / Garden Patio, Reception Counter, Entrance & Walkways.
 */
const ArchitecturalBlueprintSvg: React.FC = () => (
  <svg
    viewBox="0 0 740 490"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full"
  >
    <defs>
      <pattern id="restora-tile-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="10" cy="10" r="0.85" fill="rgba(111,78,55,0.16)" />
      </pattern>
      <linearGradient id="restora-outdoor-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="rgba(230,224,240,0.34)" />
        <stop offset="100%" stopColor="rgba(229,228,226,0.22)" />
      </linearGradient>
    </defs>

    {/* Base architectural grid */}
    <rect x="6" y="6" width="728" height="478" rx="18" fill="url(#restora-tile-grid)" />

    {/* Outer architectural walls */}
    <rect
      x="12"
      y="12"
      width="716"
      height="466"
      rx="16"
      fill="none"
      stroke="rgba(111,78,55,0.34)"
      strokeWidth="2.2"
    />

    {/* Top Panoramic Windows Band */}
    <g>
      <rect
        x="48"
        y="8"
        width="360"
        height="10"
        rx="4"
        fill="rgba(230,224,240,0.9)"
        stroke="rgba(111,78,55,0.55)"
        strokeWidth="1.2"
      />
      <line x1="138" y1="8" x2="138" y2="18" stroke="rgba(111,78,55,0.45)" strokeWidth="1" />
      <line x1="228" y1="8" x2="228" y2="18" stroke="rgba(111,78,55,0.45)" strokeWidth="1" />
      <line x1="318" y1="8" x2="318" y2="18" stroke="rgba(111,78,55,0.45)" strokeWidth="1" />
      <text
        x="228"
        y="33"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="1.5"
        fill="rgba(111,78,55,0.75)"
      >
        PANORAMIC LAKEVIEW WINDOWS
      </text>
    </g>

    {/* Top-Right Open Kitchen Area */}
    <g>
      <rect
        x="460"
        y="20"
        width="256"
        height="42"
        rx="10"
        fill="rgba(111,78,55,0.11)"
        stroke="rgba(111,78,55,0.35)"
        strokeWidth="1.2"
      />
      <text
        x="588"
        y="38"
        textAnchor="middle"
        fontSize="9"
        fontWeight="800"
        letterSpacing="1.2"
        fill="rgba(74,51,35,0.88)"
      >
        OPEN KITCHEN &amp; CHEF PASS
      </text>
      <text
        x="588"
        y="51"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="600"
        fill="rgba(111,78,55,0.75)"
      >
        KOT Dispatch · Tandoor &amp; Plating Line
      </text>
    </g>

    {/* Right-Side Bar Area */}
    <g>
      <rect
        x="680"
        y="112"
        width="38"
        height="148"
        rx="12"
        fill="rgba(111,78,55,0.14)"
        stroke="rgba(111,78,55,0.38)"
        strokeWidth="1.2"
      />
      <text
        x="699"
        y="186"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="800"
        letterSpacing="1.3"
        fill="rgba(74,51,35,0.88)"
        transform="rotate(-90 699 186)"
      >
        BOTANICAL BAR
      </text>
    </g>

    {/* Outdoor Seating / Garden Terrace Zone */}
    <g>
      <rect
        x="468"
        y="194"
        width="198"
        height="270"
        rx="16"
        fill="url(#restora-outdoor-fill)"
        stroke="rgba(111,78,55,0.28)"
        strokeDasharray="6 4"
        strokeWidth="1.2"
      />
      <text
        x="567"
        y="212"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="800"
        letterSpacing="1.3"
        fill="rgba(111,78,55,0.78)"
      >
        OUTDOOR PATIO &amp; GARDEN
      </text>
    </g>

    {/* Main Walkways */}
    <g opacity="0.72">
      <line
        x1="24"
        y1="192"
        x2="454"
        y2="192"
        stroke="rgba(111,78,55,0.24)"
        strokeWidth="1.4"
        strokeDasharray="5 5"
      />
      <line
        x1="24"
        y1="330"
        x2="454"
        y2="330"
        stroke="rgba(111,78,55,0.24)"
        strokeWidth="1.4"
        strokeDasharray="5 5"
      />
      <text
        x="442"
        y="187"
        textAnchor="end"
        fontSize="7.5"
        fontWeight="700"
        letterSpacing="1.1"
        fill="rgba(111,78,55,0.62)"
      >
        MAIN WALKWAY
      </text>
    </g>

    {/* Zone Titles */}
    <text
      x="26"
      y="52"
      fontSize="9"
      fontWeight="800"
      letterSpacing="1.2"
      fill="rgba(111,78,55,0.75)"
    >
      AC HALL &amp; HERITAGE ARCHES
    </text>
    <text
      x="26"
      y="212"
      fontSize="9"
      fontWeight="800"
      letterSpacing="1.2"
      fill="rgba(111,78,55,0.75)"
    >
      ROOFTOP TERRACE GALLERY
    </text>
    <text
      x="26"
      y="350"
      fontSize="9"
      fontWeight="800"
      letterSpacing="1.2"
      fill="rgba(111,78,55,0.75)"
    >
      FOUNTAIN COURTYARD
    </text>

    {/* Bottom-Left Entrance & Reception Counter */}
    <g>
      <rect
        x="24"
        y="436"
        width="102"
        height="32"
        rx="10"
        fill="rgba(111,78,55,0.13)"
        stroke="rgba(111,78,55,0.4)"
        strokeWidth="1.2"
      />
      <text
        x="75"
        y="455"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        letterSpacing="1"
        fill="rgba(74,51,35,0.88)"
      >
        RECEPTION DESK
      </text>

      {/* Entrance Double Door Arch */}
      <rect
        x="140"
        y="468"
        width="92"
        height="10"
        rx="4"
        fill="rgba(111,78,55,0.85)"
      />
      <text
        x="186"
        y="462"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        letterSpacing="1.3"
        fill="rgba(111,78,55,0.82)"
      >
        MAIN ENTRANCE
      </text>
    </g>
  </svg>
);

export const FloorPlanCanvas: React.FC<FloorPlanCanvasProps> = ({
  tables,
  selectedTableId,
  guestCount,
  reservationDate,
  reservationTime,
  mode = 'customer',
  editable = false,
  reservations = [],
  orders = [],
  onSelectTable,
  onContinueReservation,
  onMoveTable,
  onStatusChange,
  onCategoryChange,
}) => {
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [section, setSection] = useState<(typeof SECTIONS)[number]>('All');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ rotateX: 46, rotateZ: -20 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [panning, setPanning] = useState(false);
  const [orbiting, setOrbiting] = useState(false);
  const [inspectedTableId, setInspectedTableId] = useState<string | null>(
    selectedTableId ?? null
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const panOriginRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const orbitOriginRef = useRef<{ x: number; y: number; rx: number; rz: number } | null>(null);

  const visibleTables = useMemo(
    () => (section === 'All' ? tables : tables.filter((t) => t.section === section)),
    [section, tables]
  );

  const activeDetailsTable = useMemo(() => {
    const idToFind = inspectedTableId ?? selectedTableId;
    return tables.find((t) => t.id === idToFind) ?? null;
  }, [inspectedTableId, selectedTableId, tables]);

  const linkedReservation = useMemo(() => {
    if (!activeDetailsTable) return undefined;
    return reservations.find(
      (r) => r.tableNumber === activeDetailsTable.tableNumber && r.status !== 'cancelled'
    );
  }, [activeDetailsTable, reservations]);

  const linkedOrder = useMemo(() => {
    if (!activeDetailsTable) return undefined;
    return orders.find(
      (o) => o.tableNumber === activeDetailsTable.tableNumber && o.status !== 'served'
    );
  }, [activeDetailsTable, orders]);

  const handleTableClick = (table: DemoFloorTable) => {
    setInspectedTableId(table.id);
    if (mode === 'customer') {
      const evaluation = evaluateTableForParty(
        table.capacity,
        table.status,
        guestCount,
        table.unavailableReason
      );
      if (evaluation.eligible) {
        onSelectTable?.(table);
      }
    } else {
      onSelectTable?.(table);
    }
  };

  const handleTablePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    table: DemoFloorTable
  ) => {
    if (!editable || viewMode === '3d') return;
    e.stopPropagation();
    setDraggingId(table.id);
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: table.x,
      origY: table.y,
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode === '3d') {
      setOrbiting(true);
      orbitOriginRef.current = {
        x: e.clientX,
        y: e.clientY,
        rx: tilt.rotateX,
        rz: tilt.rotateZ,
      };
      return;
    }

    // Pan floor map in 2D mode
    setPanning(true);
    panOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      px: pan.x,
      py: pan.y,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId && dragOriginRef.current && onMoveTable) {
      const dx = (e.clientX - dragOriginRef.current.startX) / zoom;
      const dy = (e.clientY - dragOriginRef.current.startY) / zoom;
      const nextX = snapToGrid(dragOriginRef.current.origX + dx, 20, 40, 680);
      const nextY = snapToGrid(dragOriginRef.current.origY + dy, 20, 60, 400);
      onMoveTable(draggingId, nextX, nextY);
      return;
    }

    if (panning && panOriginRef.current && viewMode === '2d') {
      const dx = e.clientX - panOriginRef.current.x;
      const dy = e.clientY - panOriginRef.current.y;
      setPan(
        clampPan({ x: panOriginRef.current.px + dx, y: panOriginRef.current.py + dy }, zoom)
      );
      return;
    }

    if (orbiting && orbitOriginRef.current) {
      const dx = e.clientX - orbitOriginRef.current.x;
      const dy = e.clientY - orbitOriginRef.current.y;
      setTilt({
        rotateX: Math.max(26, Math.min(64, orbitOriginRef.current.rx - dy * 0.18)),
        rotateZ: Math.max(-45, Math.min(45, orbitOriginRef.current.rz + dx * 0.2)),
      });
    }
  };

  const handleStagePointerUp = () => {
    setDraggingId(null);
    setPanning(false);
    setOrbiting(false);
    dragOriginRef.current = null;
    panOriginRef.current = null;
    orbitOriginRef.current = null;
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTilt({ rotateX: 46, rotateZ: -20 });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Zone Filter + Zoom/Pan Controls + 2D/3D Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LiquidGlassTabs
          layoutGroupId={`floor-plan-section-tabs-${mode}`}
          size="sm"
          activeId={section}
          onChange={(id) => setSection(id as (typeof SECTIONS)[number])}
          tabs={SECTIONS.map((sec) => ({
            id: sec,
            label: sec,
            count:
              sec === 'All'
                ? tables.length
                : tables.filter((t) => t.section === sec).length,
          }))}
        />

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === '2d' ? (
            <div
              role="group"
              aria-label="Floor plan zoom controls"
              className="inline-flex items-center gap-1 p-1 rounded-2xl crystal-glass"
            >
              <button
                type="button"
                aria-label="Zoom out floor plan"
                onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                className="h-7 w-7 rounded-xl inline-flex items-center justify-center hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span
                data-testid="floor-zoom-level"
                className="px-1.5 text-[11px] font-bold tabular-nums text-[#2C1E15] dark:text-[#F4F1F8]"
              >
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in floor plan"
                onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                className="h-7 w-7 rounded-xl inline-flex items-center justify-center hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset floor plan view"
                onClick={handleResetView}
                className="h-7 px-2 rounded-xl inline-flex items-center gap-1 hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10 text-[11px] font-semibold text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleResetView}
              className="h-9 px-3 rounded-2xl crystal-glass text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              Reset Angle
            </button>
          )}

          <LiquidGlassTabs
            layoutGroupId={`floor-plan-dimension-tabs-${mode}`}
            size="sm"
            activeId={viewMode}
            onChange={(id) => setViewMode(id as '2d' | '3d')}
            tabs={[
              { id: '2d', label: '2D Plan', icon: <Grid className="h-3.5 w-3.5" /> },
              { id: '3d', label: '3D Isometric', icon: <Box className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* Interactive Architectural Floor Canvas */}
      <div
        data-testid="floor-plan-canvas"
        data-view-mode={viewMode}
        className="relative rounded-3xl border border-[#6F4E37]/18 dark:border-white/12 bg-gradient-to-br from-[#FBF9FC] via-[#F3EFF6] to-[#ECEAE8] dark:from-[#1B1615] dark:via-[#211B1D] dark:to-[#181415] p-4 sm:p-5 space-y-4"
      >
        {/* Clipped Pan/Zoom Stage Viewport so zoomed tables never overlap the legend */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerLeave={handleStagePointerUp}
          className={`relative overflow-x-auto overflow-y-hidden rounded-2xl ${
            viewMode === '3d'
              ? 'floor-3d-stage cursor-grab active:cursor-grabbing py-3'
              : panning
              ? 'cursor-grabbing'
              : 'cursor-grab'
          }`}
        >
          <div className="overflow-hidden rounded-2xl">
            <div
              className="floor-3d-plane relative mx-auto rounded-2xl transition-transform duration-150"
              style={{
                width: 740,
                height: 490,
                transform:
                  viewMode === '3d'
                    ? `rotateX(${tilt.rotateX}deg) rotateZ(${tilt.rotateZ}deg) scale(0.88)`
                    : `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
                boxShadow:
                  viewMode === '3d'
                    ? '0 26px 45px rgba(44, 30, 21, 0.25), 0 10px 0 rgba(111, 78, 55, 0.18)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.65)',
              }}
            >
              {/* Architectural SVG Blueprint */}
              <ArchitecturalBlueprintSvg />

              {/* Interactive Tables */}
              {visibleTables.map((table) => (
                <div
                  key={table.id}
                  style={{
                    position: 'absolute',
                    left: table.x,
                    top: table.y,
                    transition: draggingId === table.id ? 'none' : 'left 140ms ease, top 140ms ease',
                  }}
                >
                  <TableSeats
                    table={table}
                    selected={selectedTableId === table.id}
                    inspected={activeDetailsTable?.id === table.id && selectedTableId !== table.id}
                    guestCount={mode === 'customer' ? guestCount : undefined}
                    is3D={viewMode === '3d'}
                    draggable={editable && viewMode === '2d'}
                    allowInspectUnavailable
                    onSelect={handleTableClick}
                    onPointerDown={(e) => handleTablePointerDown(e, table)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Accessible Status Legend & Pan/Zoom Hint (Never color alone) */}
        <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3.5 text-[#4A3323] dark:text-[#E6E0F0]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#E6E0F0] border-2 border-[#6F4E37]/50" />
              Available (Open)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#6F4E37] border border-white/60" />
              Selected (Mocha)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#DDD3C8] border border-dashed border-[#6F4E37]" />
              Reserved (Rsvd)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#4A3323]" />
              Occupied (Busy)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#D8D4DF] border border-dotted border-[#8D84A3]" />
              Cleaning (Prep)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-3 w-3 rounded-full bg-[#E5E4E2] border border-dashed border-[#9C948E]" />
              Unavailable (Held)
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--role-text-muted)]">
            <Move className="h-3.5 w-3.5" />
            {viewMode === '3d'
              ? 'Drag to orbit 3D angle · tap any table to inspect'
              : editable
              ? 'Drag tables to reposition (20px grid) · drag canvas to pan'
              : 'Tap any table to inspect details · drag canvas to pan'}
          </span>
        </div>
      </div>

      {/* Liquid Glass Table Details Panel */}
      {activeDetailsTable && (
        <TableDetailsPanel
          table={activeDetailsTable}
          mode={mode}
          isConfirmedSelection={selectedTableId === activeDetailsTable.id}
          guestCount={guestCount}
          reservationDate={reservationDate}
          reservationTime={reservationTime}
          linkedReservation={linkedReservation}
          linkedOrder={linkedOrder}
          onConfirmSelectTable={onSelectTable}
          onChangeTable={() => setInspectedTableId(null)}
          onContinueReservation={onContinueReservation}
          onStatusChange={onStatusChange}
          onCategoryChange={onCategoryChange}
          onClose={() => setInspectedTableId(null)}
        />
      )}
    </div>
  );
};
