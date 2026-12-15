import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import type { DemoFloorTable, FloorTableStatus } from '../../data/indianDemoData';
import {
  FLOOR_STATUS_LABELS,
  TABLE_CATEGORY_LABELS,
  computeChairPositions,
  evaluateTableForParty,
  getTableDimensions,
} from '../../lib/tableGeometry';

export interface TableSeatsProps {
  table: DemoFloorTable;
  selected?: boolean;
  inspected?: boolean;
  guestCount?: number;
  is3D?: boolean;
  compact?: boolean;
  draggable?: boolean;
  allowInspectUnavailable?: boolean;
  onSelect?: (table: DemoFloorTable) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

const STATUS_STYLE_MAP: Record<
  FloorTableStatus,
  {
    surface: string;
    border: string;
    chair: string;
    glow: string;
    shortTag: string;
    badgeBg: string;
  }
> = {
  available: {
    surface:
      'bg-gradient-to-br from-[#F7F5FA]/95 via-[#E6E0F0]/85 to-[#E5E4E2]/90 dark:from-[#2C2434]/92 dark:to-[#221A28]/92 text-[#2C1E15] dark:text-[#F4F1F8]',
    border: 'border-[#6F4E37]/38 dark:border-[#E6E0F0]/40',
    chair: '#7A5B47',
    glow: 'shadow-[0_12px_28px_rgba(111,78,55,0.22)]',
    shortTag: 'Open',
    badgeBg: 'bg-white/85 dark:bg-[#1E1714]/85 text-[#4A3323] dark:text-[#E6E0F0]',
  },
  reserved: {
    surface:
      'bg-gradient-to-br from-[#EDE8E2]/95 to-[#DDD3C8]/90 dark:from-[#332720]/90 dark:to-[#261D18]/90 text-[#4A3323] dark:text-[#E5D7CA]',
    border: 'border-[#9A7B63]/60 border-dashed',
    chair: '#9A7B63',
    glow: 'shadow-[0_10px_22px_rgba(111,78,55,0.16)]',
    shortTag: 'Rsvd',
    badgeBg: 'bg-[#6F4E37]/15 dark:bg-white/12 text-[#5B3E2B] dark:text-[#E6E0F0]',
  },
  occupied: {
    surface:
      'bg-gradient-to-br from-[#4A3323]/92 to-[#2F2016]/94 dark:from-[#4F3728]/94 dark:to-[#2D1E15]/95 text-[#F6F2EE]',
    border: 'border-[#C7B3A3]/45',
    chair: '#4A3323',
    glow: 'shadow-[0_10px_24px_rgba(44,30,21,0.3)]',
    shortTag: 'Busy',
    badgeBg: 'bg-white/16 text-[#F6F2EE]',
  },
  cleaning: {
    surface:
      'bg-gradient-to-br from-[#E5E4E2]/92 to-[#D8D4DF]/90 dark:from-[#2A2933]/92 dark:to-[#1F1E26]/92 text-[#3F3A4D] dark:text-[#DCD7E8]',
    border: 'border-[#8D84A3]/65 border-dotted',
    chair: '#8D84A3',
    glow: 'shadow-[0_10px_20px_rgba(111,100,138,0.2)]',
    shortTag: 'Prep',
    badgeBg: 'bg-[#E6E0F0]/90 dark:bg-white/12 text-[#3F3A4D] dark:text-[#E6E0F0]',
  },
  unavailable: {
    surface:
      'bg-[#E5E4E2]/65 dark:bg-[#1E1A19]/75 text-[#7A726D] dark:text-[#8E8681]',
    border: 'border-[#9C948E]/45 border-dashed',
    chair: '#9C948E',
    glow: 'shadow-none',
    shortTag: 'Held',
    badgeBg: 'bg-black/8 dark:bg-white/8 text-[#6E6661] dark:text-[#A39B96]',
  },
};

function StatusGlyph({ status }: { status: FloorTableStatus }) {
  switch (status) {
    case 'available':
      return <CheckCircle2 className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />;
    case 'reserved':
      return <CalendarClock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />;
    case 'occupied':
      return <UserCheck className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />;
    case 'cleaning':
      return <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />;
    case 'unavailable':
      return <Ban className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />;
  }
}

export const TableSeats: React.FC<TableSeatsProps> = ({
  table,
  selected = false,
  inspected = false,
  guestCount,
  is3D = false,
  compact = false,
  draggable = false,
  allowInspectUnavailable = true,
  onSelect,
  onPointerDown,
}) => {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const prevStatusRef = useRef<FloorTableStatus>(table.status);

  useEffect(() => {
    if (prevStatusRef.current !== table.status) {
      prevStatusRef.current = table.status;
      setRippleKey((k) => k + 1);
    }
  }, [table.status]);

  const scale = compact ? 0.84 : 1;
  const dims = getTableDimensions(table.shape, table.capacity);
  const chairs = computeChairPositions(table.shape, table.capacity);
  const evaluation = evaluateTableForParty(
    table.capacity,
    table.status,
    guestCount,
    table.unavailableReason
  );
  const palette = STATUS_STYLE_MAP[table.status];
  const statusLabel = FLOOR_STATUS_LABELS[table.status];
  const categoryLabel = TABLE_CATEGORY_LABELS[table.tableCategory] ?? 'Dining Table';

  const containerW = Math.round((dims.width + 62) * scale);
  const containerH = Math.round((dims.height + 62) * scale);

  const tableRadiusClass =
    table.shape === 'round'
      ? 'rounded-full'
      : table.shape === 'booth'
      ? 'rounded-2xl'
      : 'rounded-xl';

  const guestAvatars = table.guestsSeated ?? [];
  const isBlockedForCustomer = Boolean(guestCount && !evaluation.eligible);
  const isDisabled = isBlockedForCustomer && !allowInspectUnavailable;

  return (
    <motion.button
      type="button"
      data-testid={`floor-table-${table.tableNumber}`}
      data-table-status={table.status}
      data-table-selected={selected ? 'true' : 'false'}
      onPointerDown={onPointerDown}
      onClick={(e) => {
        e.stopPropagation();
        if (isDisabled) return;
        onSelect?.(table);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={`Table ${table.tableNumber}, ${table.name}, ${categoryLabel}, ${table.section}, ${table.capacity} seats, status ${statusLabel}${
        evaluation.reason ? `, ${evaluation.reason}` : ''
      }`}
      aria-pressed={selected}
      disabled={isDisabled}
      animate={{
        y: hovered && !prefersReduced ? (is3D ? -10 : -4) : 0,
        scale: selected && !prefersReduced ? 1.06 : inspected && !prefersReduced ? 1.03 : 1,
        opacity: evaluation.dimmed && !selected && !inspected ? 0.54 : 1,
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      style={{
        width: containerW,
        height: containerH,
        transformStyle: is3D ? 'preserve-3d' : undefined,
      }}
      className={`group relative inline-flex items-center justify-center select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] rounded-2xl ${
        draggable
          ? 'cursor-grab active:cursor-grabbing'
          : isBlockedForCustomer
          ? 'cursor-pointer'
          : 'cursor-pointer'
      }`}
    >
      {/* Selected Luminous Mocha Brown Liquid Glass Halo */}
      {(selected || inspected) && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.92, opacity: 0.7 }}
          animate={
            prefersReduced
              ? { opacity: 1 }
              : selected
              ? { scale: [1, 1.08, 1], opacity: [0.9, 0.45, 0.9] }
              : { scale: 1.02, opacity: 0.65 }
          }
          transition={{ duration: 1.8, repeat: selected ? Infinity : 0, ease: 'easeInOut' }}
          className={`pointer-events-none absolute inset-1 rounded-3xl border-2 ${
            selected
              ? 'border-[#6F4E37] dark:border-[#E6E0F0] shadow-[0_0_26px_rgba(111,78,55,0.48)]'
              : 'border-[#6F4E37]/50 dark:border-[#E6E0F0]/50'
          }`}
        />
      )}

      {/* Architectural Chairs around Tabletop */}
      {chairs.map((chair) => {
        const isHighlightedForParty =
          evaluation.highlightedChairs > 0 && chair.index < evaluation.highlightedChairs;
        const occupantInitial =
          table.status === 'occupied'
            ? guestAvatars[chair.index] ?? (chair.index < Math.max(2, table.capacity - 1) ? 'G' : null)
            : null;
        const chairColor = selected
          ? '#6F4E37'
          : isHighlightedForParty
          ? '#6F4E37'
          : palette.chair;

        return (
          <motion.div
            key={`${table.id}-c-${chair.index}-${rippleKey}`}
            initial={prefersReduced ? false : { scale: 0.4, opacity: 0 }}
            animate={{
              scale: hovered && !prefersReduced ? 1.1 : 1,
              opacity: 1,
            }}
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 22,
              delay: prefersReduced ? 0 : chair.index * 0.035,
            }}
            style={{
              left: '50%',
              top: '50%',
              marginLeft: Math.round(chair.dx * scale) - 9,
              marginTop: Math.round(chair.dy * scale) - 9,
              backgroundColor: chairColor,
              boxShadow: is3D
                ? `0 4px 0 rgba(0,0,0,0.32), 0 6px 10px ${chairColor}55`
                : hovered
                ? `0 0 10px ${chairColor}65`
                : '0 2px 4px rgba(0,0,0,0.16)',
            }}
            className="absolute h-[18px] w-[18px] rounded-full border-2 border-white dark:border-[#1B1411] flex items-center justify-center text-[7px] font-bold text-white"
          >
            {occupantInitial && <span>{occupantInitial}</span>}
          </motion.div>
        );
      })}

      {/* Liquid Crystal Tabletop Surface */}
      <div
        style={{
          width: Math.round(dims.width * scale),
          height: Math.round(dims.height * scale),
        }}
        className={`relative z-10 flex flex-col items-center justify-center border-2 backdrop-blur-md transition-all duration-200 overflow-hidden ${tableRadiusClass} ${
          selected
            ? 'crystal-mocha-surface text-white border-[#E6E0F0] shadow-[0_14px_30px_rgba(111,78,55,0.45)]'
            : `${palette.surface} ${palette.border}`
        } ${is3D ? 'table-3d-extrude' : hovered ? palette.glow : 'shadow-sm'}`}
      >
        {/* Subtle Glass Reflection Sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
        />

        <span className="relative z-10 text-xs font-extrabold tracking-tight leading-none">
          {table.tableNumber}
        </span>

        <span className="relative z-10 inline-flex items-center gap-0.5 text-[9px] font-bold opacity-85 mt-0.5 tabular-nums leading-none">
          <Users className="h-2.5 w-2.5" aria-hidden="true" />
          {table.capacity}
        </span>

        <span
          className={`relative z-10 mt-0.5 inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-full text-[7.5px] font-extrabold uppercase tracking-wider leading-none ${
            selected ? 'bg-white/22 text-white' : palette.badgeBg
          }`}
        >
          <StatusGlyph status={table.status} />
          <span>{selected ? 'Sel' : palette.shortTag}</span>
        </span>
      </div>

      {/* Hover / Focus Tooltip (Never color-only) */}
      {hovered && (
        <div
          role="tooltip"
          style={is3D ? { transform: 'translateZ(35px) rotateZ(20deg) rotateX(-40deg)' } : undefined}
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-2xl bg-[#241811]/95 text-white px-3.5 py-2 text-[11px] shadow-2xl border border-white/20 backdrop-blur-xl"
        >
          <p className="font-extrabold">
            {table.tableNumber} · {table.name}
          </p>
          <p className="text-[#E6E0F0] text-[10px] mt-0.5">
            {categoryLabel} · {table.section} · {table.capacity} seats · {statusLabel}
          </p>
          {evaluation.reason && (
            <p className="text-[#F4B4AE] text-[10px] font-semibold mt-0.5">{evaluation.reason}</p>
          )}
        </div>
      )}
    </motion.button>
  );
};
