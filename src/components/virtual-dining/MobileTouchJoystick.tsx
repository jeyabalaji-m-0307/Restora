import React, { useRef, useState } from 'react';

export interface MobileTouchJoystickProps {
  onVectorChange: (dx: number, dy: number) => void;
  onTurnYaw?: (deltaRad: number) => void;
  className?: string;
}

/**
 * Ergonomic virtual touch & pointer thumbstick for walking through the 3D restaurant
 * on mobile, tablet, or touchscreens. Uses solid opaque styling (no backdrop-filter over WebGL).
 */
export const MobileTouchJoystick: React.FC<MobileTouchJoystickProps> = ({
  onVectorChange,
  onTurnYaw,
  className = '',
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const maxRadius = 34;

  const updateFromClient = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onVectorChange(Number((dx / maxRadius).toFixed(3)), Number((dy / maxRadius).toFixed(3)));
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  return (
    <div
      data-testid="mobile-touch-joystick"
      className={`flex flex-col items-center gap-2 select-none touch-none ${className}`}
    >
      <div
        ref={padRef}
        role="application"
        aria-label="Virtual movement joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          pointerIdRef.current = e.pointerId;
          (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
          setActive(true);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        className={`relative h-24 w-24 rounded-full border transition-colors flex items-center justify-center ${
          active
            ? 'bg-[#2A1E17]/95 border-[#E5C185]/70'
            : 'bg-[#1A1310]/90 border-white/25'
        } shadow-[0_8px_24px_rgba(0,0,0,0.4)]`}
      >
        {/* Subtle cardinal direction ticks */}
        <span className="absolute top-1.5 text-[9px] font-extrabold text-white/55 pointer-events-none">
          W
        </span>
        <span className="absolute bottom-1.5 text-[9px] font-extrabold text-white/55 pointer-events-none">
          S
        </span>
        <span className="absolute left-2 text-[9px] font-extrabold text-white/55 pointer-events-none">
          A
        </span>
        <span className="absolute right-2 text-[9px] font-extrabold text-white/55 pointer-events-none">
          D
        </span>

        {/* Thumbstick puck */}
        <div
          className="h-10 w-10 rounded-full bg-[#6F4E37] border-2 border-[#E5C185] shadow-md pointer-events-none"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {onTurnYaw && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Turn view left"
            onClick={(e) => {
              e.stopPropagation();
              onTurnYaw(0.28);
            }}
            className="h-7 px-2.5 rounded-lg bg-[#1A1310]/92 border border-white/20 text-[10px] font-extrabold text-white cursor-pointer"
          >
            ↺ Turn
          </button>
          <button
            type="button"
            aria-label="Turn view right"
            onClick={(e) => {
              e.stopPropagation();
              onTurnYaw(-0.28);
            }}
            className="h-7 px-2.5 rounded-lg bg-[#1A1310]/92 border border-white/20 text-[10px] font-extrabold text-white cursor-pointer"
          >
            Turn ↻
          </button>
        </div>
      )}
    </div>
  );
};
