import React, { useMemo, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { computeSeatWorldTransform } from '../../services/virtualDining/virtualDiningRules';
import type {
  SeatStatus,
  VirtualFurnitureItem,
  VirtualSeat,
  VirtualVenueLayout,
} from '../../services/virtualDining/virtualDiningTypes';

export interface Architectural2DFloorPlanProps {
  layout: VirtualVenueLayout;
  selectedSeatIds: string[];
  heldSeatIds?: string[];
  hoveredSeatId: string | null;
  activeZoneId?: string | null;
  onSelectZone?: (zoneId: string) => void;
  onHoverSeat?: (seatId: string | null) => void;
  onSelectSeat?: (seatId: string) => void;
  /** Optional owner studio mode props */
  editorMode?: boolean;
  selectedFurnitureId?: string | null;
  onSelectFurniture?: (furnitureId: string) => void;
  onMoveFurniture?: (furnitureId: string, x: number, z: number) => void;
  className?: string;
}

const SEAT_COLORS: Record<
  SeatStatus | 'selected' | 'hovered' | 'held_by_other',
  { fill: string; stroke: string }
> = {
  available: { fill: '#F7F4F0', stroke: '#6F4E37' },
  hovered: { fill: '#E6E0F0', stroke: '#6F4E37' },
  selected: { fill: '#6F4E37', stroke: '#E5C185' },
  held_by_other: { fill: '#F59E0B', stroke: '#92400E' },
  reserved: { fill: '#C8A98E', stroke: '#6F4E37' },
  occupied: { fill: '#4A3830', stroke: '#2C1E15' },
  unavailable: { fill: '#D5D2CE', stroke: '#9E9A95' },
};

export const Architectural2DFloorPlan: React.FC<Architectural2DFloorPlanProps> = ({
  layout,
  selectedSeatIds,
  heldSeatIds = [],
  hoveredSeatId,
  activeZoneId = null,
  onSelectZone,
  onHoverSeat,
  onSelectSeat,
  editorMode = false,
  selectedFurnitureId = null,
  onSelectFurniture,
  onMoveFurniture,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Map meters [-roomWidth/2..roomWidth/2, -roomDepth/2..roomDepth/2] to SVG viewBox [0..1000, 0..860]
  const padX = 50;
  const padY = 55;
  const mapW = 900;
  const mapH = 750;

  const toSvgX = (wx: number) =>
    padX + ((wx + layout.roomWidth / 2) / layout.roomWidth) * mapW;
  const toSvgY = (wz: number) =>
    padY + ((wz + layout.roomDepth / 2) / layout.roomDepth) * mapH;
  const scaleX = mapW / layout.roomWidth;
  const scaleY = mapH / layout.roomDepth;

  const clientToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 1000;
    const vy = ((clientY - rect.top) / rect.height) * 860;
    const wx = ((vx - padX) / mapW) * layout.roomWidth - layout.roomWidth / 2;
    const wz = ((vy - padY) / mapH) * layout.roomDepth - layout.roomDepth / 2;
    return {
      x: Number(Math.max(-layout.roomWidth / 2 + 1.1, Math.min(layout.roomWidth / 2 - 1.1, wx)).toFixed(2)),
      z: Number(Math.max(-layout.roomDepth / 2 + 1.1, Math.min(layout.roomDepth / 2 - 1.1, wz)).toFixed(2)),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!editorMode || !draggingId || !onMoveFurniture) return;
    const pos = clientToWorld(e.clientX, e.clientY);
    if (pos) onMoveFurniture(draggingId, pos.x, pos.z);
  };

  const handlePointerUp = () => {
    if (draggingId) setDraggingId(null);
  };

  const allSeatsWithTransforms = useMemo(() => {
    const list: Array<{
      furniture: VirtualFurnitureItem;
      seat: VirtualSeat;
      svgX: number;
      svgY: number;
    }> = [];
    for (const item of Array.isArray(layout?.furniture) ? layout.furniture : []) {
      for (const seat of Array.isArray(item?.seats) ? item.seats : []) {
        const tf = computeSeatWorldTransform(item, seat);
        list.push({
          furniture: item,
          seat,
          svgX: toSvgX(tf.x),
          svgY: toSvgY(tf.z),
        });
      }
    }
    return list;
  }, [layout.furniture, layout.roomDepth, layout.roomWidth]);

  return (
    <div
      className={`rounded-3xl border border-[#6F4E37]/16 dark:border-white/12 bg-[#FAF8F5] dark:bg-[#171210] overflow-hidden shadow-[0_20px_50px_rgba(44,30,21,0.12)] ${className}`}
      data-testid="architectural-2d-floor-plan"
    >
      {/* Clean Legend Strip */}
      <div className="px-4 py-3 border-b border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-white/85 dark:bg-[#1F1815]">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
          <Sparkles className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <span>Architectural 2D Floor Plan</span>
          <span className="font-normal text-[var(--role-text-muted)]">
            · {editorMode ? 'Drag furniture to reposition' : 'Click any individual seat'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--role-text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#6F4E37] bg-[#F7F4F0]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#E5C185] bg-[#6F4E37]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-[#6F4E37] bg-[#C8A98E]" />
            Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#4A3830]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-[#92400E] bg-[#F59E0B]" />
            Held (Other Guest)
          </span>
        </div>
      </div>

      {/* Architectural Blueprint SVG */}
      <div className="relative w-full overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox="0 0 1000 860"
          className="w-full h-auto min-w-[620px] select-none block"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          role="img"
          aria-label={`Architectural floor plan of ${layout.restaurantName}`}
        >
          <defs>
            <pattern id="archMarbleGrid" width="45" height="45" patternUnits="userSpaceOnUse">
              <path
                d="M 45 0 L 0 0 0 45"
                fill="none"
                stroke="#6F4E37"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>
            <linearGradient id="oceanStripGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1D3652" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#2B4E72" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#1A2E47" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Outer Background */}
          <rect x="0" y="0" width="1000" height="860" fill="#F6F2EC" className="dark:fill-[#15110F]" />

          {/* Panoramic Ocean Glass Vista Banner at North Edge */}
          <rect x="50" y="10" width="900" height="36" rx="10" fill="url(#oceanStripGrad)" />
          <text
            x="500"
            y="33"
            textAnchor="middle"
            fill="#F4F1F8"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2"
          >
            PANORAMIC FLOOR-TO-CEILING OCEAN GLASS FACADE
          </text>

          {/* Main Architectural Room Floor */}
          <rect
            x={padX}
            y={padY}
            width={mapW}
            height={mapH}
            rx="18"
            fill="#FDFBF8"
            stroke="#6F4E37"
            strokeOpacity="0.28"
            strokeWidth="2.5"
          />
          <rect x={padX} y={padY} width={mapW} height={mapH} rx="18" fill="url(#archMarbleGrid)" />

          {/* Architectural Dining Zones */}
          {layout.zones.map((zone) => {
            const x1 = toSvgX(zone.bounds[0]);
            const x2 = toSvgX(zone.bounds[1]);
            const y1 = toSvgY(zone.bounds[2]);
            const y2 = toSvgY(zone.bounds[3]);
            const isZoneActive = activeZoneId === zone.id;
            return (
              <g
                key={zone.id}
                onClick={() => onSelectZone?.(zone.id)}
                className={onSelectZone ? 'cursor-pointer' : undefined}
              >
                <rect
                  x={x1}
                  y={y1}
                  width={Math.max(10, x2 - x1)}
                  height={Math.max(10, y2 - y1)}
                  rx="14"
                  fill={zone.accentHex}
                  fillOpacity={isZoneActive ? '0.16' : '0.07'}
                  stroke={zone.accentHex}
                  strokeOpacity={isZoneActive ? '0.78' : '0.26'}
                  strokeWidth={isZoneActive ? '2.4' : '1.25'}
                  strokeDasharray={zone.id === 'private_dining' ? '6 4' : undefined}
                />
                <text
                  x={x1 + 12}
                  y={y1 + 20}
                  fill={zone.id === 'garden_pavilion' ? '#365137' : '#6F4E37'}
                  fillOpacity={isZoneActive ? '1' : '0.76'}
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="0.8"
                >
                  {zone.shortLabel.toUpperCase()}
                </text>
              </g>
            );
          })}

          {/* Central Grand Walkway & Reception Desk */}
          <rect
            x={toSvgX(5.2)}
            y={toSvgY(6.1)}
            width={130}
            height={42}
            rx="12"
            fill="#6F4E37"
            fillOpacity="0.16"
            stroke="#6F4E37"
            strokeWidth="1.5"
          />
          <text
            x={toSvgX(5.2) + 65}
            y={toSvgY(6.1) + 25}
            textAnchor="middle"
            fill="#4A3323"
            fontSize="10.5"
            fontWeight="700"
          >
            CONCIERGE RECEPTION
          </text>

          {/* Furniture Bodies */}
          {layout.furniture.map((item) => {
            const cx = toSvgX(item.x);
            const cy = toSvgY(item.z);
            const w = item.width * scaleX * item.scale;
            const h = item.depth * scaleY * item.scale;
            const isCircular =
              item.category === 'circular_marble_table' ||
              item.category === 'ottoman_cluster';
            const isSelectedFurn = editorMode && selectedFurnitureId === item.id;

            const fillByMaterial =
              item.materialFinish === 'carrara_marble'
                ? '#EFECE7'
                : item.materialFinish === 'espresso_walnut'
                ? '#7B563E'
                : item.materialFinish === 'mocha_velvet'
                ? '#8A6751'
                : item.materialFinish === 'lavender_velvet'
                ? '#D8CEE8'
                : '#E9E2D8';

            return (
              <g
                key={item.id}
                transform={`translate(${cx}, ${cy}) rotate(${item.rotationDeg})`}
                onPointerDown={(e) => {
                  if (!editorMode) return;
                  e.stopPropagation();
                  onSelectFurniture?.(item.id);
                  setDraggingId(item.id);
                }}
                onClick={() => {
                  if (editorMode) onSelectFurniture?.(item.id);
                }}
                className={editorMode ? 'cursor-grab active:cursor-grabbing' : undefined}
              >
                {isSelectedFurn && (
                  <rect
                    x={-w / 2 - 12}
                    y={-h / 2 - 12}
                    width={w + 24}
                    height={h + 24}
                    rx="16"
                    fill="none"
                    stroke="#6F4E37"
                    strokeWidth="2.2"
                    strokeDasharray="5 3"
                  />
                )}

                {isCircular ? (
                  <circle
                    cx={0}
                    cy={0}
                    r={Math.max(w, h) / 2}
                    fill={fillByMaterial}
                    stroke="#6F4E37"
                    strokeWidth={isSelectedFurn ? '2.5' : '1.6'}
                  />
                ) : (
                  <rect
                    x={-w / 2}
                    y={-h / 2}
                    width={w}
                    height={h}
                    rx="12"
                    fill={fillByMaterial}
                    stroke="#6F4E37"
                    strokeWidth={isSelectedFurn ? '2.5' : '1.6'}
                  />
                )}

                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fill={
                    item.materialFinish === 'espresso_walnut' ||
                    item.materialFinish === 'mocha_velvet'
                      ? '#FFFFFF'
                      : '#2C1E15'
                  }
                  fontSize="11.5"
                  fontWeight="800"
                >
                  {item.code}
                </text>
              </g>
            );
          })}

          {/* Individual Selectable Seat Nodes (T01-A, G01-A, etc.) */}
          {allSeatsWithTransforms.map(({ furniture, seat, svgX, svgY }) => {
            const isSelected = selectedSeatIds.includes(seat.id);
            const isHeldByOther = !isSelected && heldSeatIds.includes(seat.id);
            const isHovered = hoveredSeatId === seat.id;
            const visualKey = isSelected
              ? 'selected'
              : isHeldByOther
              ? 'held_by_other'
              : isHovered && seat.status === 'available'
              ? 'hovered'
              : seat.status;
            const palette = SEAT_COLORS[visualKey];
            const clickable = editorMode || seat.status === 'available' || isSelected || isHeldByOther;

            return (
              <g
                key={seat.id}
                transform={`translate(${svgX}, ${svgY})`}
                data-testid={`seat-2d-${seat.seatCode}`}
                onMouseEnter={() => onHoverSeat?.(seat.id)}
                onMouseLeave={() => onHoverSeat?.(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (editorMode) {
                    onSelectFurniture?.(furniture.id);
                  }
                  onSelectSeat?.(seat.id);
                }}
                className={clickable ? 'cursor-pointer' : 'cursor-not-allowed'}
              >
                {isSelected && (
                  <circle
                    cx={0}
                    cy={0}
                    r={18}
                    fill="none"
                    stroke="#6F4E37"
                    strokeWidth="2"
                    strokeOpacity="0.55"
                  />
                )}
                <circle
                  cx={0}
                  cy={0}
                  r={isSelected || isHovered ? 13.5 : 12}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={isSelected || isHeldByOther ? '2.5' : '1.8'}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill={isSelected || seat.status === 'occupied' || isHeldByOther ? '#FFFFFF' : '#2C1E15'}
                  fontSize="8.5"
                  fontWeight="800"
                >
                  {seat.seatCode.split('-')[1] ?? seat.seatCode}
                </text>
                <title>
                  {`${seat.seatCode} · ${furniture.label} · ${
                    isHeldByOther ? 'HELD BY ANOTHER GUEST' : seat.status.toUpperCase()
                  } · ${seat.viewPreference}`}
                </title>
              </g>
            );
          })}

          {/* South Entrance Marker */}
          <text
            x="500"
            y="835"
            textAnchor="middle"
            fill="#6F4E37"
            fontSize="11"
            fontWeight="700"
            letterSpacing="1.6"
          >
            GRAND HOTEL ATRIUM ENTRANCE · WALKWAY ACCESS
          </text>
        </svg>
      </div>

      {/* Bottom Scale Note */}
      <div className="px-4 py-2.5 border-t border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--role-text-muted)] bg-white/75 dark:bg-[#1B1512]">
        <span className="inline-flex items-center gap-1.5">
          <Eye className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          Synced live with Interactive 3D &amp; WebXR Virtual Dining ({layout.roomWidth}m × {layout.roomDepth}m)
        </span>
        <span className="font-mono tabular-nums">
          {layout.furniture.length} Arrangements · {allSeatsWithTransforms.length} Individual Seats
        </span>
      </div>
    </div>
  );
};
