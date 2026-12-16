import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  ChefHat,
  ChevronDown,
  Database,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Store,
  Sun,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { FloatingGlassIconButton, GlassSidebar, LiquidGlassSelect } from '../components/crystal';
import { useToast } from '../components/ui';
import { isDemoModeEnabled } from '../config/environment';
import { useAuth } from '../hooks/useAuth';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useTheme, type RoleThemeKey } from '../hooks/useTheme';
import { getDefaultRouteForRole } from '../lib/roleGuards';
import { resolveActiveNavId } from '../lib/navigationMatcher';
import { filterPortalQuickLinks } from '../lib/reservationWizard';
import type { UserRole } from '../types';

export interface RoleNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  badge?: string | number;
  end?: boolean;
}

interface RoleShellLayoutProps {
  roleTheme: RoleThemeKey;
  portalName: string;
  roleLabel: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  navItems: RoleNavItem[];
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const PORTAL_NOTIFICATIONS: Record<
  RoleThemeKey,
  Array<{ id: string; title: string; message: string; time: string }>
> = {
  admin: [
    {
      id: 'an-1',
      title: 'New restaurant approval pending',
      message: 'Deccan Nizam Courtyard (Hyderabad) submitted onboarding documents.',
      time: '12m ago',
    },
    {
      id: 'an-2',
      title: 'Weekly platform digest ready',
      message: 'Sample reservations increased 14% across Jaipur and Udaipur venues.',
      time: '1h ago',
    },
  ],
  owner: [
    {
      id: 'on-1',
      title: 'New reservation request',
      message: 'Rajeshwari Rathore requested Table T-03 for 6 guests at 20:00.',
      time: '5m ago',
    },
    {
      id: 'on-2',
      title: 'QR Order Placed · T-02',
      message: 'Smoked Paneer Angara Tikka ×2 and Botanical Spritz ×2 sent to kitchen.',
      time: '2m ago',
    },
  ],
  staff: [
    {
      id: 'sn-1',
      title: 'Water request · Table T-02',
      message: 'Guest requested two warm copper carafes in AC Hall.',
      time: '1m ago',
    },
    {
      id: 'sn-2',
      title: 'Order ready for pickup',
      message: 'ORD-4018 (Kesar Pistachio Rasmalai ×3) ready for Table T-03.',
      time: '4m ago',
    },
  ],
  customer: [
    {
      id: 'cn-1',
      title: 'Reservation confirmed',
      message: 'Your table R-01 at Surya Mahal Lake Courtyard is confirmed for 19:30.',
      time: '10m ago',
    },
  ],
};

function getPortalLoginPath(roleTheme: RoleThemeKey): string {
  if (roleTheme === 'admin') return '/admin';
  if (roleTheme === 'owner') return '/owner';
  if (roleTheme === 'staff') return '/staff';
  return '/login';
}

function getPortalSettingsPath(roleTheme: RoleThemeKey): string {
  if (roleTheme === 'admin') return '/admin/settings';
  if (roleTheme === 'owner') return '/owner/settings';
  if (roleTheme === 'staff') return '/staff/profile';
  return '/profile';
}

function getInitials(name?: string | null): string {
  if (!name) return 'RS';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const RoleShellLayout: React.FC<RoleShellLayoutProps> = ({
  roleTheme,
  portalName,
  roleLabel,
  welcomeTitle,
  welcomeSubtitle,
  navItems,
  headerRight,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile, role, switchDemoRole, signOut } = useAuth();
  const { notifications: liveNotifications } = useOrderTracking();
  const demoAllowed = isDemoModeEnabled();
  const { mode, toggleMode, setRoleTheme } = useTheme();
  const { toast } = useToast();

  useEffect(() => {
    setRoleTheme(roleTheme);
  }, [roleTheme, setRoleTheme]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const activeNavId = resolveActiveNavId(
    pathname,
    navItems.map((item) => ({
      id: item.to,
      to: item.to,
      exact: item.end,
      exactPaths: item.to.endsWith('/dashboard')
        ? [item.to, item.to.replace(/\/dashboard$/, '')]
        : undefined,
    }))
  );
  const activeNav = navItems.find((item) => item.to === activeNavId);
  const sampleNotifications = useMemo(
    () =>
      demoAllowed
        ? PORTAL_NOTIFICATIONS[roleTheme]
        : liveNotifications.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.description,
            time: new Date(n.timestamp).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          })),
    [demoAllowed, liveNotifications, roleTheme]
  );

  const filteredNavMatches = useMemo(
    () => filterPortalQuickLinks(searchQuery, navItems),
    [navItems, searchQuery]
  );

  const handlePortalSwitch = (nextRole: UserRole | 'kitchen_kds') => {
    if (nextRole === 'kitchen_kds') {
      switchDemoRole('restaurant_staff');
      toast({
        title: 'Opened Kitchen Display System (KDS)',
        description: 'Connected to shared local order & KOT state.',
        variant: 'info',
      });
      navigate('/staff/kitchen');
      return;
    }
    switchDemoRole(nextRole);
    toast({
      title: 'Switched operations portal',
      description: `Now viewing ${nextRole.replace('_', ' ')} workspace.`,
      variant: 'info',
    });
    navigate(getDefaultRouteForRole(nextRole));
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await signOut();
    toast({ title: 'Signed out of portal', variant: 'info' });
    navigate(getPortalLoginPath(roleTheme));
  };

  const handleQuickJump = (to: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(to);
  };

  return (
    <div className="min-h-screen flex bg-[var(--role-bg)] text-[var(--role-text)] transition-colors duration-200 relative overflow-x-clip">
      {/* Subtle Ambient Liquid Crystal Lighting */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#E6E0F0]/65 dark:bg-[#6F4E37]/12 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#E5E4E2]/65 dark:bg-[#3A2B3D]/18 blur-3xl" />
      </div>

      {/* Desktop Liquid Crystal Sidebar (layoutId="lens" preserved) */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        <GlassSidebar
          portalName={portalName}
          roleLabel={roleLabel}
          userName={profile?.full_name}
          navItems={navItems}
          onLogout={() => void handleLogout()}
          layoutIdPrefix={roleTheme}
        />
      </aside>

      {/* Mobile Glass Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={`${portalName} drawer`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-[#241811]/55 backdrop-blur-xs"
            />
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] shadow-2xl"
            >
              <GlassSidebar
                portalName={portalName}
                roleLabel={roleLabel}
                userName={profile?.full_name}
                navItems={navItems}
                onCloseMobile={() => setSidebarOpen(false)}
                onLogout={() => void handleLogout()}
                layoutIdPrefix={`${roleTheme}-mobile`}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Enterprise Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Enterprise Liquid Crystal Top Bar */}
        <header className="sticky top-0 z-30 h-16 crystal-glass-strong border-b border-[#6F4E37]/12 dark:border-white/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Breadcrumbs */}
          <div className="flex items-center gap-3 min-w-0">
            <FloatingGlassIconButton
              label="Open navigation sidebar"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </FloatingGlassIconButton>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--role-text-muted)] hidden sm:inline whitespace-nowrap">
                {portalName}
              </span>
              <span className="text-[var(--role-text-muted)]/50 hidden sm:inline">/</span>
              <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                {activeNav?.label ?? 'Dashboard'}
              </span>
            </nav>
          </div>

          {/* Center: Compact Portal Quick Search */}
          <div ref={searchRef} className="relative hidden xl:block w-56 2xl:w-72">
            <div className="flex items-center gap-2 h-10 px-3.5 rounded-2xl bg-white/70 dark:bg-[#2A201B]/80 border border-[#6F4E37]/16 dark:border-white/14 focus-within:ring-2 focus-within:ring-[#6F4E37]/30">
              <Search className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredNavMatches[0]) {
                    e.preventDefault();
                    handleQuickJump(filteredNavMatches[0].to);
                  }
                }}
                placeholder={`Jump within ${portalName}...`}
                aria-label={`Quick search ${portalName}`}
                className="w-full bg-transparent text-xs text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[#5A463B]/60 dark:placeholder:text-[#E5E4E2]/50 focus:outline-none"
              />
            </div>

            {searchOpen && (
              <div className="absolute left-0 right-0 mt-2 rounded-2xl crystal-glass-strong p-1.5 z-50 max-h-64 overflow-y-auto shadow-xl">
                {filteredNavMatches.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-[var(--role-text-muted)]">
                    No matching modules found.
                  </p>
                ) : (
                  filteredNavMatches.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => handleQuickJump(item.to)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/75 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <span className="text-[#6F4E37] dark:text-[#E6E0F0]">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#E6E0F0] dark:bg-white/12 text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right: Custom Actions, Portal Switcher, Theme, Notifications, Profile Menu */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {headerRight}

            {demoAllowed && (
              <div className="hidden md:block w-52">
                <LiquidGlassSelect
                  ariaLabel="Switch Operations Portal"
                  size="sm"
                  panelWidth={256}
                  value={
                    pathname.startsWith('/staff/kitchen')
                      ? 'kitchen_kds'
                      : roleTheme === 'admin'
                      ? 'super_admin'
                      : roleTheme === 'owner'
                      ? 'restaurant_owner'
                      : roleTheme === 'staff'
                      ? 'restaurant_staff'
                      : 'customer'
                  }
                  onChange={(val) => handlePortalSwitch(val as UserRole | 'kitchen_kds')}
                  options={[
                    {
                      value: 'restaurant_owner',
                      label: 'Owner Command Center',
                      description: 'Revenue, inventory, branches & floor',
                      icon: <Store className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'super_admin',
                      label: 'Admin Network Center',
                      description: 'Properties, approvals & governance',
                      icon: <Shield className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'restaurant_staff',
                      label: 'Staff Floor Command',
                      description: 'Arrivals, seats, tables & billing',
                      icon: <UserCheck className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'kitchen_kds',
                      label: 'Kitchen Display (KDS)',
                      description: '5-column live KOT production board',
                      icon: <ChefHat className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'customer',
                      label: 'Customer Storefront',
                      description: 'Discovery, 3D dining & reservations',
                      icon: <UserRound className="h-3.5 w-3.5" />,
                    },
                  ]}
                />
              </div>
            )}

            <FloatingGlassIconButton
              label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} crystal mode`}
              onClick={toggleMode}
            >
              {mode === 'dark' ? (
                <Sun className="h-4 w-4 text-[#E6E0F0]" />
              ) : (
                <Moon className="h-4 w-4 text-[#6F4E37]" />
              )}
            </FloatingGlassIconButton>

            {/* Notifications Dropdown */}
            <div ref={notifRef} className="relative">
              <FloatingGlassIconButton
                label={`Notifications (${sampleNotifications.length})`}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#6F4E37] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {sampleNotifications.length}
                </span>
              </FloatingGlassIconButton>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-3xl crystal-popover p-4 z-50 shadow-2xl">
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#6F4E37]/12 dark:border-white/10">
                    <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Portal Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {sampleNotifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--role-text-muted)]">
                      No unread portal notifications.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-72 overflow-y-auto">
                      {sampleNotifications.map((n) => (
                        <li
                          key={n.id}
                          className="p-3 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/10 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{n.title}</p>
                            <span className="text-[10px] text-[var(--role-text-muted)] shrink-0">
                              {n.time}
                            </span>
                          </div>
                          <p className="text-[var(--role-text-muted)] mt-1 leading-relaxed">
                            {n.message}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
                className="h-10 pl-1.5 pr-2.5 rounded-2xl crystal-glass inline-flex items-center gap-2 cursor-pointer hover:border-[#6F4E37]/35 transition-colors"
              >
                <span className="h-7 w-7 rounded-xl crystal-mocha-surface text-white text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                  {getInitials(profile?.full_name)}
                </span>
                <span className="hidden sm:block text-left max-w-[100px] truncate text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {profile?.full_name?.split(' ')[0] ?? 'Operator'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-3xl crystal-popover p-2.5 z-50 shadow-2xl space-y-1">
                  <div className="px-3 py-2.5 border-b border-[#6F4E37]/12 dark:border-white/10">
                    <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {profile?.full_name ?? 'RESTORA Operator'}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                      {roleLabel} · {profile?.email ?? 'Authenticated session'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(getPortalSettingsPath(roleTheme));
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span>{roleTheme === 'staff' ? 'Staff Profile' : 'Portal Settings'}</span>
                  </button>
                  {role !== 'restaurant_staff' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <UserRound className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                      <span>View Customer Storefront</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] hover:bg-[#9E3A33]/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Enterprise Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {/* Compact Enterprise Operational Header Strip (crisp, scan-first vs customer cinematic hero) */}
          <div className="rounded-2xl bg-white/85 dark:bg-[#1E1816]/90 backdrop-blur-md px-4 py-3.5 sm:px-5 sm:py-4 border border-[#6F4E37]/16 dark:border-white/12 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                <span>{roleLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--role-text-muted)] normal-case font-semibold">
                  {activeNav?.label ?? 'Overview'}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                {welcomeTitle}
              </h1>
              <p className="text-xs text-[var(--role-text-muted)] mt-0.5 max-w-2xl">
                {welcomeSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="shared-demo-env-badge"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/16 dark:border-white/12 text-[11px] font-semibold text-[#4A3323] dark:text-[#E6E0F0]"
              >
                <Database className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" aria-hidden="true" />
                <span>
                  {demoAllowed
                    ? 'Local Shared Demo State · Synced Across Portals'
                    : 'Supabase Production Connected · Live Session'}
                </span>
              </span>
            </div>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
};
