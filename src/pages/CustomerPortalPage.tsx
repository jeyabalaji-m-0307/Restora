import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import {
  CalendarCheck2,
  Compass,
  Heart,
  MapPin,
  QrCode,
  Sparkles,
  User,
} from 'lucide-react';
import { RoleShellLayout, type RoleNavItem } from '../layouts/RoleShellLayout';
import { RestaurantCard } from '../components/ui/RestaurantCard';
import { Button, Card, EmptyState, useToast } from '../components/ui';
import { isDemoModeEnabled } from '../config/environment';
import {
  DEMO_RESERVATIONS,
  type DemoReservation,
} from '../data/indianDemoData';
import { useAuth } from '../hooks/useAuth';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { canCustomerChangeReservation } from '../lib/reservationRules';
import { STATUS_TOKENS } from '../lib/roleGuards';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { reservationService } from '../services/reservationService';
import type { Reservation } from '../types';

const CUSTOMER_NAV: RoleNavItem[] = [
  { label: 'Dining Home', to: '/customer/home', icon: <Compass className="h-4 w-4" />, end: true },
  { label: 'My Reservations', to: '/customer/reservations', icon: <CalendarCheck2 className="h-4 w-4" /> },
  { label: 'Favorites', to: '/customer/favorites', icon: <Heart className="h-4 w-4" /> },
  { label: 'Profile', to: '/customer/profile', icon: <User className="h-4 w-4" /> },
];

export const CustomerPortalPage: React.FC = () => {
  const { user, profile, isDemoSession } = useAuth();
  const { restaurants } = useLiveCatalog();
  const { toast } = useToast();
  const demoAllowed = isDemoModeEnabled();

  const [demoReservations, setDemoReservations] = useState<DemoReservation[]>(() =>
    demoAllowed ? DEMO_RESERVATIONS : []
  );
  const [liveReservations, setLiveReservations] = useState<Reservation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('restora_favorites') ?? '[]') as string[];
      if (stored.length > 0) return stored;
      return demoAllowed ? ['demo-rest-surya-mahal', 'demo-rest-vagator-palms'] : [];
    } catch {
      return demoAllowed ? ['demo-rest-surya-mahal', 'demo-rest-vagator-palms'] : [];
    }
  });

  // Profile form state
  const [fullName, setFullName] = useState(
    profile?.full_name ?? (demoAllowed ? 'Ananya Sharma' : '')
  );
  const [phone, setPhone] = useState(profile?.phone ?? (demoAllowed ? '+91 98201 44120' : ''));
  const [preferredCity, setPreferredCity] = useState('Udaipur');
  const [dietaryPref, setDietaryPref] = useState<'all' | 'veg' | 'vegan' | 'jain'>('all');

  useEffect(() => {
    if (!isSupabaseConfigured || !user || isDemoSession) return;
    reservationService.getMyReservations(user.id).then((res) => {
      if (res.status === 'success') setLiveReservations(res.data);
    });
  }, [isDemoSession, user]);

  const favoriteRestaurants = useMemo(
    () => restaurants.filter((r) => favoriteIds.includes(r.id)),
    [favoriteIds, restaurants]
  );

  const handleCancelDemoBooking = (resItem: DemoReservation) => {
    const check = canCustomerChangeReservation(resItem.date, resItem.time, resItem.status);
    if (!check.allowed) {
      toast({ title: 'Cannot cancel booking', description: check.reason, variant: 'error' });
      return;
    }
    setDemoReservations((prev) =>
      prev.map((r) => (r.id === resItem.id ? { ...r, status: 'cancelled' } : r))
    );
    toast({
      title: `Booking ${resItem.bookingCode} cancelled`,
      description: 'Your table has been released back to the dining floor.',
      variant: 'info',
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDemoSession && isSupabaseConfigured && supabase && user?.id) {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || null,
          phone: phone.trim() || null,
        })
        .eq('id', user.id);
      if (error) {
        toast({
          title: 'Could not update profile',
          description: error.message,
          variant: 'error',
        });
        return;
      }
      toast({
        title: 'Dining profile saved',
        description: `Updated account details for ${fullName} (${preferredCity}).`,
        variant: 'success',
      });
      return;
    }
    toast({
      title: 'Dining preferences updated (Preview)',
      description: `Saved preferences for ${fullName} (${preferredCity}).`,
      variant: 'success',
    });
  };

  const upcomingCount = demoReservations.filter(
    (r) => r.status === 'confirmed' || r.status === 'pending'
  ).length;

  return (
    <RoleShellLayout
      roleTheme="customer"
      portalName="Customer Portal"
      roleLabel="Diner Workspace"
      welcomeTitle={`Namaste, ${profile?.full_name ?? 'Guest'}`}
      welcomeSubtitle="Discover heritage dining rooms across India, manage your table bookings, and revisit your favorite culinary tables."
      navItems={CUSTOMER_NAV.map((n) =>
        n.to === '/customer/reservations' ? { ...n, badge: upcomingCount } : n
      )}
      headerRight={
        <Link
          to="/restaurants"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F05A45] text-white text-xs font-semibold hover:bg-[#D94732] transition-colors"
        >
          Reserve a Table
        </Link>
      }
    >
      <Routes>
        <Route index element={<Navigate to="/customer/home" replace />} />

        {/* /customer/home */}
        <Route
          path="home"
          element={
            <div className="space-y-8">
              {/* Next Booking Spotlight + Quick QR Action */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Card className="lg:col-span-8 p-6 bg-[var(--role-surface)] border border-[var(--role-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F05A45]">
                      <Sparkles className="h-3.5 w-3.5" /> Upcoming Table Reservation
                    </span>
                    <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                      {demoReservations[0].restaurantName}
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      {demoReservations[0].date} at {demoReservations[0].time} · Table{' '}
                      <strong>{demoReservations[0].tableNumber}</strong> ({demoReservations[0].section}) ·{' '}
                      {demoReservations[0].partySize} guests
                    </p>
                  </div>
                  <div className="flex flex-col sm:items-end gap-2">
                    <span className="font-mono text-sm font-extrabold px-3 py-1 rounded-lg bg-[#FEF2F0] dark:bg-[#3A1914] text-[#F05A45]">
                      {demoReservations[0].bookingCode}
                    </span>
                    <Link
                      to="/customer/reservations"
                      className="text-xs font-semibold text-[var(--role-text-muted)] hover:text-[#F05A45]"
                    >
                      Manage booking →
                    </Link>
                  </div>
                </Card>

                <Card className="lg:col-span-4 p-6 bg-gradient-to-br from-[#287A61] to-[#1A4D3E] text-white border-0 flex flex-col justify-between gap-4">
                  <div>
                    <QrCode className="h-7 w-7 text-[#FFD9CC]" />
                    <h3 className="text-base font-bold mt-2">At Your Table?</h3>
                    <p className="text-xs text-white/80 mt-1">
                      Open the mobile QR menu to order courses or call your waiter directly.
                    </p>
                  </div>
                  <Link
                    to="/menu"
                    className="inline-flex items-center justify-center py-2.5 px-4 rounded-xl bg-white text-[#171717] text-xs font-bold hover:bg-white/90 transition-colors"
                  >
                    Open Table QR Menu
                  </Link>
                </Card>
              </div>

              {/* Recommended Heritage Tables */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                    Curated for Your Next Evening
                  </h2>
                  <Link to="/restaurants" className="text-xs font-semibold text-[#F05A45] hover:underline">
                    Explore all cities →
                  </Link>
                </div>
                {restaurants.filter((r) => r.status === 'approved').length === 0 ? (
                  <EmptyState
                    title="No published restaurants yet"
                    description="Partner restaurants approved by RESTORA Admin will appear here."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {restaurants
                      .filter((r) => r.status === 'approved')
                      .slice(0, 3)
                      .map((rest) => (
                        <RestaurantCard key={rest.id} restaurant={rest} />
                      ))}
                  </div>
                )}
              </div>
            </div>
          }
        />

        {/* /customer/reservations */}
        <Route
          path="reservations"
          element={
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                    Reservation History &amp; Bookings
                  </h2>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    Modifications and cancellations are permitted up to 2 hours before seating.
                  </p>
                </div>
                <Link to="/restaurants">
                  <Button size="sm">New Reservation</Button>
                </Link>
              </div>

              {liveReservations.length > 0 && (
                <div className="space-y-3">
                  {liveReservations.map((r) => {
                    const token = STATUS_TOKENS[r.status] ?? STATUS_TOKENS.pending;
                    return (
                      <Card
                        key={r.id}
                        className="p-5 bg-[var(--role-surface)] border border-[var(--role-border)] flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#F05A45]">
                              {r.booking_code}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${token.badgeClass}`}>
                              {token.label}
                            </span>
                          </div>
                          <h3 className="text-base font-bold mt-1">
                            {r.restaurant?.name ?? 'Restaurant'}
                          </h3>
                          <p className="text-xs text-[var(--role-text-muted)]">
                            {r.reservation_date} · {r.start_time.slice(0, 5)} · {r.party_size} guests
                          </p>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                {demoReservations.map((res) => {
                  const token = STATUS_TOKENS[res.status] ?? STATUS_TOKENS.pending;
                  const modCheck = canCustomerChangeReservation(res.date, res.time, res.status);
                  return (
                    <Card
                      key={res.id}
                      className="p-5 bg-[var(--role-surface)] border border-[var(--role-border)] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#F05A45]">
                            {res.bookingCode}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${token.badgeClass}`}
                          >
                            {token.label}
                          </span>
                          <span className="text-[11px] text-[var(--role-text-muted)] inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {res.city}
                          </span>
                        </div>
                        <h3 className="text-base font-bold">{res.restaurantName}</h3>
                        <p className="text-xs text-[var(--role-text-muted)]">
                          {res.date} at {res.time} · Table <strong>{res.tableNumber}</strong> ({res.section}) ·{' '}
                          {res.partySize} guests
                        </p>
                        {res.specialRequests && (
                          <p className="text-xs italic text-[var(--role-text-muted)]">
                            Note: &ldquo;{res.specialRequests}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/restaurants/${res.restaurantId}`}
                          className="px-3.5 py-2 rounded-xl border border-[var(--role-border)] text-xs font-semibold hover:bg-[var(--role-surface-alt)]"
                        >
                          View Venue
                        </Link>
                        {modCheck.allowed && (
                          <button
                            type="button"
                            onClick={() => handleCancelDemoBooking(res)}
                            className="px-3.5 py-2 rounded-xl bg-red-500/10 text-[#DC2626] text-xs font-semibold hover:bg-red-500/20 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          }
        />

        {/* /customer/favorites */}
        <Route
          path="favorites"
          element={
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                  Saved Dining Rooms ({favoriteRestaurants.length})
                </h2>
                {favoriteRestaurants.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFavoriteIds([]);
                      window.localStorage.setItem('restora_favorites', '[]');
                    }}
                    className="text-xs font-semibold text-[var(--role-text-muted)] hover:text-[#DC2626] cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {favoriteRestaurants.length === 0 ? (
                <EmptyState
                  title="No saved restaurants yet"
                  description="Tap the heart icon on any restaurant card to build your personal dining list."
                  action={
                    <Link to="/restaurants">
                      <Button>Discover Restaurants</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {favoriteRestaurants.map((rest) => (
                    <RestaurantCard key={rest.id} restaurant={rest} />
                  ))}
                </div>
              )}
            </div>
          }
        />

        {/* /customer/profile */}
        <Route
          path="profile"
          element={
            <Card className="p-6 max-w-2xl bg-[var(--role-surface)] border border-[var(--role-border)]">
              <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
                Diner Profile &amp; Culinary Preferences
              </h2>
              <p className="text-xs text-[var(--role-text-muted)] mt-1">
                Pre-fills your reservations and alerts kitchens to dietary requirements.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full h-11 px-3.5 rounded-xl border border-[var(--role-border)] bg-[var(--role-surface-alt)] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[var(--role-border)] bg-[var(--role-surface-alt)] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Home City</label>
                    <select
                      value={preferredCity}
                      onChange={(e) => setPreferredCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[var(--role-border)] bg-[var(--role-surface-alt)] text-sm"
                    >
                      {['Udaipur', 'Jaipur', 'Goa', 'Chennai', 'Delhi', 'Mumbai', 'Kochi', 'Hyderabad'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Dietary Preference</label>
                    <select
                      value={dietaryPref}
                      onChange={(e) => setDietaryPref(e.target.value as typeof dietaryPref)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[var(--role-border)] bg-[var(--role-surface-alt)] text-sm"
                    >
                      <option value="all">No Restriction</option>
                      <option value="veg">Pure Vegetarian</option>
                      <option value="jain">Jain Friendly</option>
                      <option value="vegan">Plant-Based / Vegan</option>
                    </select>
                  </div>
                </div>

                <Button type="submit">Save Dining Profile</Button>
              </form>
            </Card>
          }
        />
      </Routes>
    </RoleShellLayout>
  );
};
