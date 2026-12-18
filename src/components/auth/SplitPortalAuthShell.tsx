import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { RestoraLogo } from '../brand/RestoraLogo';
import { FloatingGlassIconButton, GlassCard } from '../crystal';
import { useTheme } from '../../hooks/useTheme';

export interface SplitPortalAuthShellProps {
  portalBadge: string;
  portalIcon?: React.ReactNode;
  leftHeading: string;
  leftDescription: string;
  backgroundSrc: string;
  backgroundAlt: string;
  cardHeading: string;
  cardSubtitle: string;
  /** Only true on Customer storefront login/register so left logo can return to `/` */
  allowStorefrontLogoLink?: boolean;
  children: React.ReactNode;
}

export const SplitPortalAuthShell: React.FC<SplitPortalAuthShellProps> = ({
  portalBadge,
  portalIcon,
  leftHeading,
  leftDescription,
  backgroundSrc,
  backgroundAlt,
  cardHeading,
  cardSubtitle,
  allowStorefrontLogoLink = false,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { mode, toggleMode } = useTheme();

  return (
    <div className="min-h-screen relative isolate flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-hidden bg-[#1D1510]">
      <div className="fixed top-4 right-4 z-20">
        <FloatingGlassIconButton
          label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} crystal mode`}
          onClick={toggleMode}
          className="border-white/30 bg-white/20 text-white hover:bg-white/30 dark:bg-black/35"
        >
          {mode === 'dark' ? (
            <Sun className="h-4 w-4 text-[#E6E0F0]" />
          ) : (
            <Moon className="h-4 w-4 text-[#F7F6F4]" />
          )}
        </FloatingGlassIconButton>
      </div>
      {/* Atmospheric hospitality background image + readability scrim */}
      <img
        src={backgroundSrc}
        alt={backgroundAlt}
        className="absolute inset-0 h-full w-full object-cover z-0 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#1B120C]/90 via-[#2D1F16]/76 to-[#18131B]/92 z-0 pointer-events-none"
      />

      {/* Subtle ambient Mocha / Lavender Liquid Crystal lighting */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.06, 1], opacity: [0.42, 0.56, 0.42] }
          }
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute -top-28 -left-20 h-[420px] w-[420px] rounded-full bg-[#E6E0F0]/22 blur-3xl"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.05, 1], opacity: [0.35, 0.5, 0.35] }
          }
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute -bottom-24 right-0 h-[400px] w-[400px] rounded-full bg-[#6F4E37]/30 blur-3xl"
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Section: RESTORA Logo + Portal Identity + Editorial Statement */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 280, damping: 28 }
          }
          className="lg:col-span-6 text-[#F7F6F4] space-y-5 lg:pr-4"
        >
          <div>
            {allowStorefrontLogoLink ? (
              <Link
                to="/"
                aria-label="RESTORA Home"
                className="inline-flex items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6E0F0]/70"
              >
                <RestoraLogo size="lg" light showTagline />
              </Link>
            ) : (
              <span className="inline-flex items-center select-none">
                <RestoraLogo size="lg" light showTagline />
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-[#E5E4E2]/25 text-xs font-semibold tracking-wide text-[#E6E0F0]">
            {portalIcon}
            <span>{portalBadge}</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
              {leftHeading}
            </h1>
            <p className="text-sm sm:text-base text-[#E5E4E2]/88 leading-relaxed max-w-md">
              {leftDescription}
            </p>
          </div>
        </motion.div>

        {/* Right Section: Apple-Inspired Minimal Liquid Crystal Card */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 300, damping: 30, delay: 0.04 }
          }
          className="lg:col-span-6 w-full"
        >
          <GlassCard
            variant="strong"
            className="relative overflow-hidden p-6 sm:p-9 space-y-6 max-w-md mx-auto border border-white/65 dark:border-[#E6E0F0]/22 shadow-[0_28px_64px_-16px_rgba(20,12,8,0.62)]"
          >
            {/* Subtle top glass specular hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-[#E6E0F0]/45"
            />

            <div className="space-y-1.5">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
                {cardHeading}
              </h2>
              <p className="text-xs sm:text-[13px] text-[var(--role-text-muted)] leading-relaxed">
                {cardSubtitle}
              </p>
            </div>

            {children}
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
};
