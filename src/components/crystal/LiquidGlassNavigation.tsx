import React, { useEffect, useMemo, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { resolveActiveNavId, type NavMatchItem } from '../../lib/navigationMatcher';

export interface LiquidNavItem extends NavMatchItem {
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: string | number;
}

export interface LiquidGlassNavigationProps {
  items: readonly LiquidNavItem[];
  /** Unique LayoutGroup namespace so each mounted nav bar/sidebar owns its own layoutId="lens" */
  groupId: string;
  orientation?: 'horizontal' | 'vertical' | 'compact-mobile';
  compact?: boolean;
  ariaLabel: string;
  className?: string;
  onNavigate?: () => void;
}

const LENS_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 28,
};

const REDUCED_TRANSITION = {
  duration: 0.01,
};

export const LiquidGlassNavigation: React.FC<LiquidGlassNavigationProps> = ({
  items,
  groupId,
  orientation = 'horizontal',
  compact = false,
  ariaLabel,
  className = '',
  onNavigate,
}) => {
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const hasMountedRef = useRef(false);

  const activeId = useMemo(() => resolveActiveNavId(pathname, items), [pathname, items]);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  const lensTransition = prefersReducedMotion ? REDUCED_TRANSITION : LENS_SPRING;

  const isHorizontal = orientation === 'horizontal';
  const isCompactMobile = orientation === 'compact-mobile';
  const isVertical = orientation === 'vertical';

  const navContainerClass = isHorizontal
    ? `liquid-crystal-nav-rail relative inline-flex items-center p-1 rounded-[20px] ${
        compact ? 'gap-0.5 text-xs' : 'gap-0.5 text-[13px]'
      }`
    : isCompactMobile
      ? 'liquid-crystal-nav-rail relative grid grid-flow-col auto-cols-fr items-center p-1 rounded-[22px] w-full'
      : 'relative flex flex-col gap-1';

  return (
    <LayoutGroup id={groupId}>
      <nav
        aria-label={ariaLabel}
        data-active-nav={activeId ?? ''}
        data-nav-orientation={orientation}
        className={`${navContainerClass} ${className}`.trim()}
      >
        {items.map((item) => {
          const isActive = activeId === item.id;
          const displayLabel = isCompactMobile && item.shortLabel ? item.shortLabel : item.label;

          const itemBaseClass = isHorizontal
            ? `relative ${
                compact ? 'px-2.5 py-2 rounded-2xl' : 'px-3 py-2 rounded-2xl'
              } inline-flex items-center justify-center whitespace-nowrap shrink-0 font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] focus-visible:ring-offset-1 focus-visible:ring-offset-transparent`
            : isCompactMobile
              ? 'relative flex flex-col items-center justify-center py-2 px-1 rounded-[18px] font-semibold transition-colors duration-200 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]'
              : 'relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]';

          const stateColorClass = isActive
            ? 'text-[#2C1E15] dark:text-white'
            : 'text-[#4A3323]/75 dark:text-[#E5E4E2]/72 hover:text-[#2C1E15] dark:hover:text-white hover:bg-[#E6E0F0]/45 dark:hover:bg-white/[0.06]';

          const stretchInitial =
            prefersReducedMotion || !hasMountedRef.current
              ? false
              : isVertical
                ? { scaleY: 1.07, scaleX: 0.985 }
                : { scaleX: 1.09, scaleY: 0.95 };

          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.exact}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              data-nav-item={item.id}
              data-lens-active={isActive ? 'true' : 'false'}
              className={`${itemBaseClass} ${stateColorClass}`}
            >
              {isActive && (
                <motion.div
                  layoutId="lens"
                  transition={lensTransition}
                  data-testid="liquid-crystal-lens"
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 overflow-hidden liquid-crystal-lens ${
                    isCompactMobile ? 'rounded-[18px]' : 'rounded-2xl'
                  }`}
                >
                  {/* Elastic stretch-and-settle optical inner shell */}
                  <motion.div
                    key={`stretch-${activeId}`}
                    initial={stretchInitial}
                    animate={{ scaleX: 1, scaleY: 1 }}
                    transition={lensTransition}
                    className="absolute inset-0 rounded-[inherit]"
                  >
                    {/* Top convex glass rim highlight */}
                    <span className="absolute inset-x-2 top-[1px] h-[42%] rounded-full bg-gradient-to-b from-white/70 via-white/18 to-transparent dark:from-white/24 dark:via-white/5 dark:to-transparent" />

                    {/* Subtle warm Mocha refractive bottom edge */}
                    <span className="absolute inset-x-3 bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#6F4E37]/35 to-transparent dark:via-[#E6E0F0]/35" />

                    {/* Moving light reflection sweeping across glass surface on transition */}
                    {!prefersReducedMotion && (
                      <motion.span
                        key={`reflection-${activeId}`}
                        initial={{ x: '-135%', opacity: 0 }}
                        animate={{ x: '145%', opacity: [0, 0.92, 0] }}
                        transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-y-0 -left-1/2 w-[78%] skew-x-[-20deg] liquid-crystal-lens-specular"
                      />
                    )}
                  </motion.div>
                </motion.div>
              )}

              {/* Tactile & Active Scale Layer (scale 1.1 active, 0.9 press) */}
              <motion.span
                tabIndex={-1}
                animate={{ scale: isActive && !prefersReducedMotion ? 1.1 : 1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={lensTransition}
                className={
                  isCompactMobile
                    ? 'relative z-10 flex flex-col items-center justify-center gap-1 leading-[1.2] origin-center'
                    : isVertical
                      ? 'relative z-10 flex items-center gap-3 min-w-0 flex-1 origin-left'
                      : 'relative z-10 inline-flex items-center gap-1.5 origin-center'
                }
              >
                <span
                  className={`shrink-0 inline-flex transition-colors duration-200 ${
                    isActive
                      ? 'text-[#6F4E37] dark:text-[#E6E0F0]'
                      : 'text-[#6F4E37]/78 dark:text-[#E6E0F0]/75'
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span
                  className={
                    isCompactMobile
                      ? 'text-[10px] leading-[1.2] tracking-tight truncate max-w-full px-0.5'
                      : isVertical
                        ? 'truncate'
                        : 'leading-[1.15]'
                  }
                >
                  {displayLabel}
                </span>
              </motion.span>

              {isVertical && item.badge !== undefined && (
                <span
                  className={`relative z-10 ml-2 shrink-0 px-2 py-0.5 text-[11px] font-bold rounded-lg tabular-nums transition-colors ${
                    isActive
                      ? 'bg-[#6F4E37]/16 text-[#4A3323] dark:bg-white/18 dark:text-white'
                      : 'bg-[#6F4E37]/10 text-[#6F4E37] dark:bg-white/10 dark:text-[#E6E0F0]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </LayoutGroup>
  );
};
