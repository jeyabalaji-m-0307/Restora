import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CalendarCheck,
  CalendarDays,
  Compass,
  Heart,
  House,
  Info,
  LogOut,
  Menu,
  Moon,
  Navigation,
  Sun,
  Tags,
  UserRound,
  Utensils,
  X,
} from 'lucide-react';
import { RestoraLogo } from '../brand/RestoraLogo';
import { NotificationCenter } from '../notifications/NotificationCenter';
import { CrystalPrimaryButton, FloatingGlassIconButton, LiquidGlassButton } from './LiquidCrystal';
import { LiquidGlassNavigation, type LiquidNavItem } from './LiquidGlassNavigation';
import { useAuth } from '../../hooks/useAuth';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useTheme } from '../../hooks/useTheme';
import { useToast } from '../ui';
import { normalizeNavPath } from '../../lib/navigationMatcher';
import { computeScrollDepthProgress } from '../../lib/crystalMotion';

const PRIMARY_NAV_ITEMS: LiquidNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    to: '/',
    exact: true,
    exactPaths: ['/', '/home', '/customer/home'],
    icon: <House className="h-3.5 w-3.5" />,
  },
  {
    id: 'explore',
    label: 'Explore',
    shortLabel: 'Explore',
    to: '/explore',
    icon: <Compass className="h-3.5 w-3.5" />,
  },
  {
    id: 'restaurants',
    label: 'Restaurants',
    shortLabel: 'Dining',
    to: '/restaurants',
    matchPaths: ['/restaurants', '/restaurant'],
    icon: <Utensils className="h-3.5 w-3.5" />,
  },
  {
    id: 'direction',
    label: 'Direction',
    shortLabel: 'Direction',
    to: '/direction',
    matchPaths: ['/direction', '/directions'],
    icon: <Navigation className="h-3.5 w-3.5" />,
  },
  {
    id: 'reservations',
    label: 'Reservations',
    shortLabel: 'Reserve',
    to: '/reservations',
    matchPaths: ['/reservations', '/customer/reservations'],
    icon: <CalendarDays className="h-3.5 w-3.5" />,
  },
  {
    id: 'my-bookings',
    label: 'My Bookings',
    shortLabel: 'Bookings',
    to: '/my-bookings',
    matchPaths: ['/my-bookings'],
    icon: <CalendarCheck className="h-3.5 w-3.5" />,
  },
  {
    id: 'offers',
    label: 'Offers',
    shortLabel: 'Offers',
    to: '/offers',
    icon: <Tags className="h-3.5 w-3.5" />,
  },
  {
    id: 'favorites',
    label: 'Favorites',
    shortLabel: 'Saved',
    to: '/favorites',
    matchPaths: ['/favorites', '/customer/favorites'],
    icon: <Heart className="h-3.5 w-3.5" />,
  },
  {
    id: 'about',
    label: 'About',
    shortLabel: 'About',
    to: '/about',
    icon: <Info className="h-3.5 w-3.5" />,
  },
];

const TABLET_LG_NAV_ITEMS: LiquidNavItem[] = PRIMARY_NAV_ITEMS.filter((item) =>
  ['home', 'explore', 'restaurants', 'direction', 'reservations'].includes(item.id)
);

const TABLET_MD_NAV_ITEMS: LiquidNavItem[] = PRIMARY_NAV_ITEMS.filter((item) =>
  ['home', 'explore', 'restaurants', 'direction'].includes(item.id)
);

const MOBILE_DOCK_ITEMS: LiquidNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    to: '/',
    exact: true,
    exactPaths: ['/', '/home', '/customer/home'],
    icon: <House className="h-4 w-4" />,
  },
  {
    id: 'explore',
    label: 'Explore',
    shortLabel: 'Explore',
    to: '/explore',
    icon: <Compass className="h-4 w-4" />,
  },
  {
    id: 'restaurants',
    label: 'Restaurants',
    shortLabel: 'Dining',
    to: '/restaurants',
    matchPaths: ['/restaurants', '/restaurant'],
    icon: <Utensils className="h-4 w-4" />,
  },
  {
    id: 'direction',
    label: 'Direction',
    shortLabel: 'Direction',
    to: '/direction',
    matchPaths: ['/direction', '/directions'],
    icon: <Navigation className="h-4 w-4" />,
  },
  {
    id: 'my-bookings',
    label: 'My Bookings',
    shortLabel: 'Bookings',
    to: '/my-bookings',
    matchPaths: ['/my-bookings', '/reservations', '/customer/reservations'],
    icon: <CalendarCheck className="h-4 w-4" />,
  },
];

const isProfilePath = (pathname: string): boolean => {
  const clean = normalizeNavPath(pathname);
  return (
    clean === '/profile' ||
    clean.startsWith('/profile/') ||
    clean === '/customer/profile' ||
    clean.startsWith('/customer/profile/')
  );
};

interface IndependentProfilePillProps {
  variant?: 'header' | 'mobile-dock' | 'drawer';
  active: boolean;
  authenticated?: boolean;
  avatarUrl?: string | null;
  customerName?: string;
  onNavigate?: () => void;
}

const IndependentProfilePill: React.FC<IndependentProfilePillProps> = ({
  variant = 'header',
  active,
  authenticated = false,
  avatarUrl = null,
  customerName = 'Profile',
  onNavigate,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const motionProps = prefersReducedMotion
    ? {}
    : {
        whileHover: { y: -1, scale: 1.03 },
        whileTap: { scale: 0.95 },
        transition: { type: 'spring' as const, stiffness: 420, damping: 28 },
      };

  const surfaceClass = active
    ? 'bg-gradient-to-br from-[#6F4E37] via-[#5D402C] to-[#4A3323] text-white border border-[#E6E0F0]/55 shadow-[0_12px_26px_-8px_rgba(111,78,55,0.58),inset_0_1.5px_0_rgba(255,255,255,0.42),inset_0_-1px_1px_rgba(36,24,17,0.35)] dark:from-[#E6E0F0]/30 dark:via-[#6F4E37]/68 dark:to-[#4A3323]/88 dark:border-[#E6E0F0]/50'
    : 'bg-gradient-to-br from-white/78 via-[#E6E0F0]/52 to-[#E5E4E2]/65 text-[#3B281B] border border-[#6F4E37]/20 shadow-[0_8px_22px_-10px_rgba(74,51,35,0.26),inset_0_1.5px_0_rgba(255,255,255,0.92),inset_0_-1px_0_rgba(111,78,55,0.12)] hover:border-[#6F4E37]/38 hover:from-white/92 hover:via-[#E6E0F0]/72 dark:from-white/12 dark:via-[#E6E0F0]/10 dark:to-[#6F4E37]/18 dark:text-[#E5E4E2] dark:border-[#E6E0F0]/22 dark:hover:border-[#E6E0F0]/40 dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]';

  if (variant === 'mobile-dock') {
    return (
      <motion.div {...motionProps} className="shrink-0">
        <NavLink
          to="/profile"
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          aria-label="Profile"
          data-independent-profile="mobile-dock"
          data-profile-active={active ? 'true' : 'false'}
          className={`relative overflow-hidden flex flex-col items-center justify-center gap-1 min-w-[68px] h-full px-3 py-2 rounded-full backdrop-blur-2xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] ${surfaceClass}`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-2.5 top-[1px] h-[40%] rounded-full ${
              active
                ? 'bg-gradient-to-b from-white/35 via-white/10 to-transparent'
                : 'bg-gradient-to-b from-white/75 via-white/20 to-transparent dark:from-white/20 dark:via-white/5'
            }`}
          />
          <span className="relative z-10 inline-flex items-center justify-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={customerName}
                className="h-5 w-5 rounded-full object-cover ring-1 ring-[#6F4E37]/40 dark:ring-[#E6E0F0]/50"
              />
            ) : (
              <UserRound
                className={`h-4 w-4 ${active ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'}`}
                aria-hidden="true"
              />
            )}
            {authenticated && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-emerald-400 ring-1 ring-white/80"
              />
            )}
          </span>
          <span className="relative z-10 text-[10px] leading-[1.2] tracking-tight">Profile</span>
        </NavLink>
      </motion.div>
    );
  }

  if (variant === 'drawer') {
    return (
      <motion.div {...motionProps}>
        <NavLink
          to="/profile"
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          data-independent-profile="drawer"
          data-profile-active={active ? 'true' : 'false'}
          className={`relative overflow-hidden flex items-center justify-between gap-3 w-full px-4 py-2.5 rounded-full backdrop-blur-2xl text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] ${surfaceClass}`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-3 top-[1px] h-[42%] rounded-full ${
              active
                ? 'bg-gradient-to-b from-white/32 via-white/8 to-transparent'
                : 'bg-gradient-to-b from-white/75 via-white/18 to-transparent dark:from-white/20 dark:via-white/5'
            }`}
          />
          <span className="relative z-10 inline-flex items-center gap-3">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={customerName}
                className="h-6 w-6 rounded-full object-cover ring-1 ring-[#6F4E37]/40 dark:ring-[#E6E0F0]/50"
              />
            ) : (
              <UserRound
                className={`h-4 w-4 ${active ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'}`}
                aria-hidden="true"
              />
            )}
            <span>Profile</span>
          </span>
          <span
            className={`relative z-10 text-[11px] font-medium ${
              active ? 'text-[#E6E0F0]' : 'text-[#6F4E37]/75 dark:text-[#E6E0F0]/75'
            }`}
          >
            {authenticated ? 'Signed In' : 'Account'}
          </span>
        </NavLink>
      </motion.div>
    );
  }

  return (
    <motion.div {...motionProps} className="shrink-0">
      <NavLink
        to="/profile"
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        data-independent-profile="header"
        data-profile-active={active ? 'true' : 'false'}
        className={`relative overflow-hidden inline-flex items-center gap-1.5 h-10 px-4 rounded-full backdrop-blur-2xl text-[13px] font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] focus-visible:ring-offset-1 focus-visible:ring-offset-transparent ${surfaceClass}`}
      >
        {/* Top optical glass rim reflection */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-2.5 top-[1px] h-[44%] rounded-full ${
            active
              ? 'bg-gradient-to-b from-white/35 via-white/10 to-transparent'
              : 'bg-gradient-to-b from-white/80 via-white/22 to-transparent dark:from-white/22 dark:via-white/5'
          }`}
        />
        {/* Warm Mocha refractive bottom edge */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-3.5 bottom-[1px] h-[1.5px] rounded-full ${
            active
              ? 'bg-gradient-to-r from-transparent via-[#E6E0F0]/75 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#6F4E37]/30 to-transparent dark:via-[#E6E0F0]/35'
          }`}
        />
        <span className="relative z-10 inline-flex items-center">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={customerName}
              data-testid="navbar-profile-avatar-img"
              className="h-5 w-5 rounded-full object-cover ring-1 ring-[#6F4E37]/35 dark:ring-[#E6E0F0]/50"
            />
          ) : (
            <UserRound
              className={`h-3.5 w-3.5 transition-colors ${
                active ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]'
              }`}
              aria-hidden="true"
            />
          )}
          {authenticated && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-emerald-400 ring-1 ring-white/80"
            />
          )}
        </span>
        <span className="relative z-10 leading-[1.15]">Profile</span>
      </NavLink>
    </motion.div>
  );
};

export const GlassNavbar: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isAuthenticated, signOut } = useAuth();
  const { customer } = useCustomerPayments();
  const { mode, toggleMode, brandName } = useTheme();
  const { toast } = useToast();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navShellRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const profileActive = isProfilePath(pathname);

  useEffect(() => {
    let rafId: number | null = null;
    const syncScroll = () => {
      rafId = null;
      const y = typeof window !== 'undefined' ? window.scrollY : 0;
      const nextScrolled = y > 18;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (navShellRef.current) {
        const depth = computeScrollDepthProgress(y, 160);
        navShellRef.current.style.setProperty('--crystal-nav-depth', depth.toFixed(3));
        const maxScroll = Math.max(
          1,
          (document.documentElement?.scrollHeight ?? 0) - window.innerHeight
        );
        const pageProgress = computeScrollDepthProgress(y, maxScroll);
        navShellRef.current.style.setProperty('--crystal-scroll-progress', pageProgress.toFixed(4));
      }
    };
    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(syncScroll);
      }
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleLogout = async () => {
    await signOut();
    setMobileOpen(false);
    toast({ title: 'Signed out', description: 'Your session has ended safely.', variant: 'info' });
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 px-3 sm:px-5 pt-2 md:pt-3 pb-1 md:pb-2 pointer-events-none">
        <div
          ref={navShellRef}
          className={`pointer-events-auto relative overflow-visible crystal-specular-surface max-w-[1400px] mx-auto rounded-3xl px-3.5 sm:px-5 transition-all duration-200 flex items-center justify-between gap-3 xl:gap-5 ${
            scrolled
              ? 'h-14 md:h-16 crystal-glass-strong shadow-lg'
              : 'h-14 md:h-[70px] crystal-glass'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-5 right-5 bottom-0 h-[1.5px] rounded-full origin-left bg-gradient-to-r from-[#6F4E37]/65 via-[#E6E0F0] to-[#6F4E37]/65 opacity-75 transition-opacity duration-200 motion-reduce:hidden"
            style={{
              transform: 'scaleX(var(--crystal-scroll-progress, 0))',
            }}
          />
          {/* Brand */}
          <Link
            to="/"
            aria-label="RESTORA Home"
            className="shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] rounded-xl"
          >
            <RestoraLogo size="sm" light={mode === 'dark'} brandLabel={brandName} />
          </Link>

          {/* Desktop Grouped Nav with Liquid Crystal Sliding Lens (xl+) */}
          <div className="hidden xl:flex items-center justify-center min-w-0">
            <LiquidGlassNavigation
              items={PRIMARY_NAV_ITEMS}
              groupId="customer-desktop-nav"
              orientation="horizontal"
              compact
              ariaLabel="Primary customer navigation"
            />
          </div>

          {/* Large Tablet / Compact Desktop Sliding Lens Nav (lg–xl) */}
          <div className="hidden lg:flex xl:hidden items-center justify-center min-w-0">
            <LiquidGlassNavigation
              items={TABLET_LG_NAV_ITEMS}
              groupId="customer-tablet-lg-nav"
              orientation="horizontal"
              compact
              ariaLabel="Tablet customer navigation"
            />
          </div>

          {/* Medium Tablet Sliding Lens Nav (md–lg) */}
          <div className="hidden md:flex lg:hidden items-center justify-center min-w-0">
            <LiquidGlassNavigation
              items={TABLET_MD_NAV_ITEMS}
              groupId="customer-tablet-md-nav"
              orientation="horizontal"
              compact
              ariaLabel="Compact customer navigation"
            />
          </div>

          {/* Right Utilities + Independent Far-Right Profile Pill (md+) */}
          <div className="hidden md:flex items-center gap-2 shrink-0 ml-1 xl:ml-3">
            <div className="flex items-center gap-1.5">
              <NotificationCenter />
              <FloatingGlassIconButton
                label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} crystal mode`}
                onClick={toggleMode}
                className="h-9 w-9 rounded-xl"
              >
                {mode === 'dark' ? (
                  <Sun className="h-4 w-4 text-[#E6E0F0]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#6F4E37]" />
                )}
              </FloatingGlassIconButton>

              {isAuthenticated ? (
                <FloatingGlassIconButton
                  label="Sign out"
                  onClick={() => void handleLogout()}
                  className="h-9 w-9 rounded-xl"
                >
                  <LogOut className="h-4 w-4" />
                </FloatingGlassIconButton>
              ) : (
                <div className="hidden lg:flex items-center gap-1.5">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-3 h-9 rounded-xl crystal-glass text-xs font-semibold text-[#3B281B] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40 transition-all duration-200 whitespace-nowrap"
                  >
                    Login
                  </Link>
                  <CrystalPrimaryButton size="sm" onClick={() => navigate('/register')}>
                    Sign Up
                  </CrystalPrimaryButton>
                </div>
              )}

              {/* Drawer trigger for tablet viewports so all 8 primary destinations remain one tap away */}
              <FloatingGlassIconButton
                label={mobileOpen ? 'Close navigation menu' : 'More navigation pages'}
                onClick={() => setMobileOpen((v) => !v)}
                className="xl:hidden h-9 w-9 rounded-xl"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </FloatingGlassIconButton>
            </div>

            {/* Clearly separated independent Liquid Glass Profile button on far right */}
            <div className="pl-2.5 ml-1 border-l border-[#6F4E37]/15 dark:border-[#E6E0F0]/18">
              <IndependentProfilePill
                variant="header"
                active={profileActive}
                authenticated={isAuthenticated}
                avatarUrl={customer.profileImage}
                customerName={customer.name}
              />
            </div>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-1.5">
            <NotificationCenter />
            <FloatingGlassIconButton
              label="Toggle color mode"
              onClick={toggleMode}
              className="h-9 w-9 rounded-xl"
            >
              {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </FloatingGlassIconButton>
            <FloatingGlassIconButton
              label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((v) => !v)}
              className="h-9 w-9 rounded-xl"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </FloatingGlassIconButton>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Navigation: Main Grouped Rail + Separate Independent Profile Button */}
      <div className="md:hidden fixed bottom-2.5 inset-x-3 z-40 pointer-events-none">
        <div className="flex items-stretch gap-2">
          <div className="pointer-events-auto flex-1 min-w-0 crystal-glass-strong rounded-[26px] p-1 shadow-[0_18px_40px_-10px_rgba(74,51,35,0.32)]">
            <LiquidGlassNavigation
              items={MOBILE_DOCK_ITEMS}
              groupId="customer-mobile-dock"
              orientation="compact-mobile"
              ariaLabel="Mobile primary navigation"
            />
          </div>
          <div className="pointer-events-auto shrink-0 flex items-stretch">
            <IndependentProfilePill
              variant="mobile-dock"
              active={profileActive}
              authenticated={isAuthenticated}
              avatarUrl={customer.profileImage}
              customerName={customer.name}
            />
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Glass Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-0 z-50 xl:hidden"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#241811]/55 backdrop-blur-xs"
            />
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm crystal-glass-strong flex flex-col"
            >
              <div className="h-16 px-5 border-b border-[#6F4E37]/12 flex items-center justify-between">
                <RestoraLogo size="sm" light={mode === 'dark'} brandLabel={brandName} />
                <FloatingGlassIconButton
                  label="Close menu"
                  onClick={() => setMobileOpen(false)}
                  className="h-9 w-9"
                >
                  <X className="h-4 w-4" />
                </FloatingGlassIconButton>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <LiquidGlassNavigation
                  items={PRIMARY_NAV_ITEMS}
                  groupId="customer-mobile-drawer"
                  orientation="vertical"
                  ariaLabel="Mobile drawer navigation"
                  onNavigate={() => setMobileOpen(false)}
                />

                {/* Separate Independent Profile Button outside the 8-item navigation group */}
                <div className="pt-3.5 mt-3.5 border-t border-[#6F4E37]/14 dark:border-[#E6E0F0]/14">
                  <IndependentProfilePill
                    variant="drawer"
                    active={profileActive}
                    authenticated={isAuthenticated}
                    avatarUrl={customer.profileImage}
                    customerName={customer.name}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
              </div>

              <div className="p-4 border-t border-[#6F4E37]/12 grid grid-cols-2 gap-2.5">
                {isAuthenticated ? (
                  <LiquidGlassButton
                    className="col-span-2"
                    onClick={() => void handleLogout()}
                  >
                    Sign Out
                  </LiquidGlassButton>
                ) : (
                  <>
                    <LiquidGlassButton
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/login');
                      }}
                    >
                      Login
                    </LiquidGlassButton>
                    <CrystalPrimaryButton
                      onClick={() => {
                        setMobileOpen(false);
                        navigate('/register');
                      }}
                    >
                      Sign Up
                    </CrystalPrimaryButton>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
