import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarCheck,
  LogOut,
  MapPin,
  Menu,
  Moon,
  QrCode,
  Sun,
  X,
} from 'lucide-react';
import { RestoraLogo } from '../brand/RestoraLogo';
import { Button, ButtonLink, useToast } from '../ui';
import { LocationModal } from './LocationModal';
import { useLocationPreference } from '../../hooks/useLocation';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { getDefaultRouteForRole } from '../../lib/roleGuards';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { location } = useLocationPreference();
  const { isAuthenticated, profile, role, signOut } = useAuth();
  const { mode, toggleMode } = useTheme();
  const { toast } = useToast();

  const [scrolled, setScrolled] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await signOut();
    setMobileMenuOpen(false);
    toast({ title: 'Signed out', variant: 'info' });
    navigate('/');
  };

  const workspaceRoute = getDefaultRouteForRole(role);
  const workspaceLabel =
    role === 'super_admin'
      ? 'Admin Console'
      : role === 'restaurant_owner'
      ? 'Owner Suite'
      : role === 'restaurant_staff'
      ? 'Staff Board'
      : 'My Dining';

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-200 backdrop-blur-xl border-b border-[var(--role-border)] ${
          scrolled
            ? 'h-14 bg-[var(--role-surface)]/92 shadow-sm'
            : 'h-[72px] bg-[var(--role-surface)]/80'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            aria-label="RESTORA Home"
            className="shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F05A45] rounded-lg"
          >
            <RestoraLogo size={scrolled ? 'sm' : 'md'} light={mode === 'dark'} />
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--role-text-muted)]"
          >
            <Link
              to="/restaurants"
              className="hover:text-[var(--role-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Restaurants
            </Link>
            <Link
              to="/menu/demo-table-01"
              className="hover:text-[var(--role-text)] transition-colors whitespace-nowrap shrink-0"
            >
              QR Menu
            </Link>
            <Link
              to="/signup/restaurant"
              className="hover:text-[var(--role-text)] transition-colors whitespace-nowrap shrink-0"
            >
              For Restaurants
            </Link>
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              aria-label={`Dining city: ${location}`}
              className="inline-flex items-center gap-1 hover:text-[var(--role-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-[#F05A45]" aria-hidden="true" />
              <span className="max-w-[130px] truncate">{location}</span>
            </button>
          </nav>

          {/* Zone 3: Theme Toggle + Primary Action */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleMode}
              aria-label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}
              className="h-9 w-9 rounded-xl border border-[var(--role-border)] bg-[var(--role-surface)] inline-flex items-center justify-center hover:bg-[var(--role-surface-alt)] transition-colors cursor-pointer"
            >
              {mode === 'dark' ? (
                <Sun className="h-4 w-4 text-[#F5A524]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--role-text)]" />
              )}
            </button>

            {isAuthenticated ? (
              <>
                <ButtonLink to={workspaceRoute} size="sm" className="btn-shine">
                  {workspaceLabel}
                </ButtonLink>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label="Sign out"
                  className="h-9 w-9 rounded-xl border border-[var(--role-border)] inline-flex items-center justify-center text-[var(--role-text-muted)] hover:text-[#DC2626] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <ButtonLink to="/login" size="sm" className="btn-shine">
                Sign In
              </ButtonLink>
            )}
          </div>

          {/* Mobile Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleMode}
              aria-label="Toggle theme"
              className="h-10 w-10 rounded-xl border border-[var(--role-border)] inline-flex items-center justify-center cursor-pointer"
            >
              {mode === 'dark' ? <Sun className="h-4 w-4 text-[#F5A524]" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="h-10 w-10 rounded-xl inline-flex items-center justify-center hover:bg-[var(--role-surface-alt)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-[var(--role-surface)] text-[var(--role-text)] shadow-2xl flex flex-col"
            >
              <div className="h-16 px-5 border-b border-[var(--role-border)] flex items-center justify-between">
                <RestoraLogo size="sm" light={mode === 'dark'} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="h-10 w-10 rounded-xl inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {isAuthenticated && profile && (
                  <div className="rounded-2xl bg-[var(--role-surface-alt)] p-3.5">
                    <p className="text-sm font-bold truncate">{profile.full_name}</p>
                    <p className="text-xs text-[var(--role-text-muted)] truncate">{profile.email}</p>
                  </div>
                )}

                <div className="space-y-1">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-3 rounded-xl text-sm font-semibold hover:bg-[var(--role-surface-alt)]"
                  >
                    Home
                  </Link>
                  <Link
                    to="/restaurants"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-3 rounded-xl text-sm font-semibold hover:bg-[var(--role-surface-alt)]"
                  >
                    Explore Restaurants
                  </Link>
                  <Link
                    to="/menu/demo-table-01"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-3 rounded-xl text-sm font-semibold hover:bg-[var(--role-surface-alt)]"
                  >
                    <QrCode className="h-4 w-4 text-[#F05A45]" />
                    <span>Demo QR Menu</span>
                  </Link>
                  <Link
                    to="/signup/restaurant"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-3 rounded-xl text-sm font-semibold hover:bg-[var(--role-surface-alt)]"
                  >
                    Partner With RESTORA
                  </Link>
                  {isAuthenticated && (
                    <Link
                      to={workspaceRoute}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-3 rounded-xl text-sm font-semibold text-[#F05A45] bg-[#F05A45]/10"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      <span>Open {workspaceLabel}</span>
                    </Link>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--role-border)] space-y-2">
                  <p className="text-xs font-semibold text-[var(--role-text-muted)]">Role Portals</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Link
                      to="/login/customer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2.5 rounded-xl bg-[var(--role-surface-alt)] font-semibold text-center"
                    >
                      Customer
                    </Link>
                    <Link
                      to="/login/owner"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2.5 rounded-xl bg-[var(--role-surface-alt)] font-semibold text-center"
                    >
                      Owner
                    </Link>
                    <Link
                      to="/login/staff"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2.5 rounded-xl bg-[var(--role-surface-alt)] font-semibold text-center"
                    >
                      Staff
                    </Link>
                    <Link
                      to="/login/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2.5 rounded-xl bg-[var(--role-surface-alt)] font-semibold text-center"
                    >
                      Super Admin
                    </Link>
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-[var(--role-border)]">
                {isAuthenticated ? (
                  <Button variant="outline" fullWidth onClick={() => void handleLogout()}>
                    Sign out
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <ButtonLink to="/login" variant="outline" fullWidth onClick={() => setMobileMenuOpen(false)}>
                      Sign In
                    </ButtonLink>
                    <ButtonLink to="/signup" fullWidth onClick={() => setMobileMenuOpen(false)}>
                      Sign Up
                    </ButtonLink>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <LocationModal isOpen={locationModalOpen} onClose={() => setLocationModalOpen(false)} />
    </>
  );
};
