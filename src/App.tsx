import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import { RouteErrorBoundary } from './components/ui/RouteErrorBoundary';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { AuthProvider } from './hooks/useAuth';
import { LocationProvider } from './hooks/useLocation';
import { OrderTrackingProvider } from './hooks/useOrderTracking';
import { RestoraEcosystemProvider } from './hooks/useRestoraEcosystem';
import { Restora3EcosystemProvider } from './hooks/useRestora3Ecosystem';
import { VirtualDiningProvider } from './hooks/useVirtualDining';
import { BookingDraftProvider } from './hooks/useBookingDraft';
import { CustomerPaymentsProvider } from './hooks/useCustomerPayments';
import { QrRegistryProvider } from './hooks/useQrRegistry';
import { ThemeProvider } from './hooks/useTheme';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/HomePage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleNotAllowedPage } from './pages/RoleNotAllowedPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy-load portal login, customer auth, secondary discovery, verification, QR studio, 3D Virtual Dining, and operational workspaces
const PortalLoginPage = lazyWithRetry(() =>
  import('./pages/PortalLoginPage').then((m) => ({ default: m.PortalLoginPage }))
);
const CustomerLoginPage = lazyWithRetry(() =>
  import('./pages/CustomerAuthPages').then((m) => ({ default: m.CustomerLoginPage }))
);
const CustomerRegisterPage = lazyWithRetry(() =>
  import('./pages/CustomerAuthPages').then((m) => ({ default: m.CustomerRegisterPage }))
);
const AboutPage = lazyWithRetry(() =>
  import('./pages/CustomerExtraPages').then((m) => ({ default: m.AboutPage }))
);
const ExplorePage = lazyWithRetry(() =>
  import('./pages/CustomerExtraPages').then((m) => ({ default: m.ExplorePage }))
);
const FavoritesPage = lazyWithRetry(() =>
  import('./pages/CustomerExtraPages').then((m) => ({ default: m.FavoritesPage }))
);
const MyBookingsPage = lazyWithRetry(() =>
  import('./pages/CustomerExtraPages').then((m) => ({ default: m.MyBookingsPage }))
);
const OffersPage = lazyWithRetry(() =>
  import('./pages/CustomerExtraPages').then((m) => ({ default: m.OffersPage }))
);
const CustomerForgotPasswordPage = lazyWithRetry(() =>
  import('./pages/CustomerAuthPages').then((m) => ({ default: m.CustomerForgotPasswordPage }))
);
const CustomerResetPasswordPage = lazyWithRetry(() =>
  import('./pages/CustomerAuthPages').then((m) => ({ default: m.CustomerResetPasswordPage }))
);
const VerifyEmailPage = lazyWithRetry(() =>
  import('./pages/AuthVerificationPages').then((m) => ({ default: m.VerifyEmailPage }))
);
const AuthCallbackPage = lazyWithRetry(() =>
  import('./pages/AuthVerificationPages').then((m) => ({ default: m.AuthCallbackPage }))
);
const VerificationSuccessPage = lazyWithRetry(() =>
  import('./pages/AuthVerificationPages').then((m) => ({ default: m.VerificationSuccessPage }))
);
const VerificationErrorPage = lazyWithRetry(() =>
  import('./pages/AuthVerificationPages').then((m) => ({ default: m.VerificationErrorPage }))
);

// Lazy-load secondary customer detail workflows, QR studio, 3D Virtual Dining engine, Google Maps Direction view, and portal workspaces
const RestaurantDetailPage = lazyWithRetry(() =>
  import('./pages/RestaurantDetailPage').then((m) => ({ default: m.RestaurantDetailPage }))
);
const HotelDetailPage = lazyWithRetry(() =>
  import('./pages/customer/HotelDetailPage').then((m) => ({ default: m.HotelDetailPage }))
);
const ProfileDashboardPage = lazyWithRetry(() =>
  import('./pages/customer/ProfileDashboardPage').then((m) => ({ default: m.ProfileDashboardPage }))
);
const CustomerNotificationsPage = lazyWithRetry(() =>
  import('./pages/customer/CustomerNotificationsPage').then((m) => ({
    default: m.CustomerNotificationsPage,
  }))
);
const CheckoutPage = lazyWithRetry(() =>
  import('./pages/customer/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const GroupDiningPage = lazyWithRetry(() =>
  import('./pages/customer/GroupDiningPage').then((m) => ({ default: m.GroupDiningPage }))
);
const SupportCenterPage = lazyWithRetry(() =>
  import('./pages/customer/SupportCenterPage').then((m) => ({ default: m.SupportCenterPage }))
);
const RewardsPage = lazyWithRetry(() =>
  import('./pages/customer/RewardsPage').then((m) => ({ default: m.RewardsPage }))
);
const WaitlistPage = lazyWithRetry(() =>
  import('./pages/customer/WaitlistPage').then((m) => ({ default: m.WaitlistPage }))
);
const PrivateDiningPage = lazyWithRetry(() =>
  import('./pages/customer/PrivateDiningPage').then((m) => ({ default: m.PrivateDiningPage }))
);
const ReservationsHubPage = lazyWithRetry(() =>
  import('./pages/customer/ReservationsHubPage').then((m) => ({ default: m.ReservationsHubPage }))
);
const PartnerPortfolioPage = lazyWithRetry(() =>
  import('./pages/customer/PartnerPortfolioPage').then((m) => ({ default: m.PartnerPortfolioPage }))
);
const RestoraConnectPage = lazyWithRetry(() =>
  import('./pages/customer/RestoraConnectPage').then((m) => ({ default: m.RestoraConnectPage }))
);
const QrMenuPage = lazyWithRetry(() =>
  import('./pages/QrMenuPage').then((m) => ({ default: m.QrMenuPage }))
);
const SetupPage = lazyWithRetry(() =>
  import('./pages/SetupPage').then((m) => ({ default: m.SetupPage }))
);
const SignupRestaurantPage = lazyWithRetry(() =>
  import('./pages/SignupRestaurantPage').then((m) => ({ default: m.SignupRestaurantPage }))
);
const PrivacyPolicyPage = lazyWithRetry(() =>
  import('./pages/LegalCompliancePages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsConditionsPage = lazyWithRetry(() =>
  import('./pages/LegalCompliancePages').then((m) => ({ default: m.TermsConditionsPage }))
);
const CancellationRefundPolicyPage = lazyWithRetry(() =>
  import('./pages/LegalCompliancePages').then((m) => ({
    default: m.CancellationRefundPolicyPage,
  }))
);
const DirectionPage = lazyWithRetry(() =>
  import('./pages/customer/DirectionPage').then((m) => ({ default: m.DirectionPage }))
);
const VirtualDiningPage = lazyWithRetry(() =>
  import('./pages/customer/VirtualDiningPage').then((m) => ({ default: m.VirtualDiningPage }))
);
const AdminDashboardPage = lazyWithRetry(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const StaffDashboardPage = lazyWithRetry(() =>
  import('./pages/StaffDashboardPage').then((m) => ({ default: m.StaffDashboardPage }))
);
const OwnerDashboardPage = lazyWithRetry(() =>
  import('./pages/OwnerDashboardPage').then((m) => ({ default: m.OwnerDashboardPage }))
);

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/owner', title: 'Owner Command Centre | RESTORA' },
  { prefix: '/admin', title: 'Admin Network Centre | RESTORA' },
  { prefix: '/staff', title: 'Staff Portal | RESTORA' },
  { prefix: '/direction', title: 'Direction & Google Maps Navigation | RESTORA' },
  { prefix: '/restaurants', title: 'Discover Restaurants Across India | RESTORA' },
  { prefix: '/restaurant', title: 'Restaurant & Digital Menu | RESTORA' },
  { prefix: '/hotels', title: 'Hotel & Hospitality Profile | RESTORA' },
  { prefix: '/explore', title: 'Explore Indian Cities & Hospitality | RESTORA' },
  { prefix: '/reservations', title: 'Table Reservations | RESTORA' },
  { prefix: '/my-bookings', title: 'My Bookings & Order Tracking | RESTORA' },
  { prefix: '/virtual-dining', title: '3D Virtual Dining Room | RESTORA' },
  { prefix: '/menu', title: 'Digital QR Menu | RESTORA' },
  { prefix: '/profile', title: 'Customer Profile | RESTORA' },
  { prefix: '/notifications', title: 'Notifications & Alerts | RESTORA' },
  { prefix: '/offers', title: 'Dining Privileges & Offers | RESTORA' },
  { prefix: '/favorites', title: 'Saved Restaurants | RESTORA' },
  { prefix: '/support', title: 'Customer Support | RESTORA' },
  { prefix: '/legal', title: 'Legal & Privacy | RESTORA' },
  { prefix: '/signup/restaurant', title: 'Register Your Restaurant | RESTORA' },
  { prefix: '/about', title: 'About RESTORA — Where Dining Meets Digital.' },
  { prefix: '/verify-email', title: 'Verify Your Email | RESTORA' },
  { prefix: '/auth/callback', title: 'Verifying Account | RESTORA' },
  { prefix: '/auth/verification-success', title: 'Email Verified | RESTORA' },
  { prefix: '/auth/verification-error', title: 'Verification Issue | RESTORA' },
];

const RouteDocumentTitle: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const match = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
    document.title = match ? match.title : 'RESTORA — Where Dining Meets Digital.';
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      canonical.href = `${window.location.origin}${pathname}`;
    }
  }, [pathname]);
  return null;
};

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center p-6">
    <div className="crystal-glass-strong rounded-3xl px-7 py-6 text-center space-y-2 max-w-sm border border-[#6F4E37]/16 dark:border-white/12">
      <div className="h-8 w-8 rounded-full border-2 border-[#6F4E37]/25 border-t-[#6F4E37] dark:border-white/20 dark:border-t-[#E6E0F0] animate-spin mx-auto" />
      <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
        Preparing RESTORA Experience…
      </p>
      <p className="text-xs text-[var(--role-text-muted)]">
        Loading workspace modules and architectural assets
      </p>
    </div>
  </div>
);

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <OrderTrackingProvider>
              <BookingDraftProvider>
                <QrRegistryProvider>
                  <RestoraEcosystemProvider>
                    <Restora3EcosystemProvider>
                      <VirtualDiningProvider>
                        <CustomerPaymentsProvider>
                          <BrowserRouter>
                        <RouteDocumentTitle />
                        <RouteErrorBoundary>
                        <Suspense fallback={<RouteLoadingFallback />}>
                        <Routes>
                          {/* ========================================================= */}
                          {/* CUSTOMER PUBLIC & DINER ROUTES                            */}
                          {/* ========================================================= */}
                          <Route element={<PublicLayout />}>
                            <Route path="/" element={<HomePage />} />
                            <Route path="/home" element={<HomePage />} />
                            <Route path="/about" element={<AboutPage />} />
                            <Route path="/explore" element={<ExplorePage />} />
                            <Route path="/global-network" element={<ExplorePage />} />
                            <Route path="/partners" element={<PartnerPortfolioPage />} />
                            <Route path="/partners/:groupId" element={<PartnerPortfolioPage />} />
                            <Route path="/restaurants" element={<RestaurantsPage />} />
                            <Route path="/direction" element={<DirectionPage />} />
                            <Route path="/directions" element={<DirectionPage />} />
                            <Route path="/restaurant/:id" element={<RestaurantDetailPage />} />
                            <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
                            <Route path="/hotels/:id" element={<HotelDetailPage />} />
                            <Route path="/hotel/:id" element={<HotelDetailPage />} />
                            <Route path="/virtual-dining" element={<VirtualDiningPage />} />
                            <Route path="/virtual-dining/:id" element={<VirtualDiningPage />} />
                            <Route path="/reservations" element={<ReservationsHubPage />} />
                          <Route
                            path="/my-bookings"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <MyBookingsPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="/offers" element={<OffersPage />} />
                          <Route path="/favorites" element={<FavoritesPage />} />
                          <Route
                            path="/profile"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <ProfileDashboardPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/profile/:section"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <ProfileDashboardPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/notifications"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <CustomerNotificationsPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/checkout"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <CheckoutPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/checkout/:orderId"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <CheckoutPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="/group-dining" element={<GroupDiningPage />} />
                          <Route path="/support" element={<SupportCenterPage />} />
                          <Route path="/rewards" element={<RewardsPage />} />
                          <Route path="/waitlist" element={<WaitlistPage />} />
                          <Route path="/private-dining" element={<PrivateDiningPage />} />
                          <Route path="/connect" element={<RestoraConnectPage />} />
                          <Route path="/customer/home" element={<HomePage />} />
                          <Route path="/customer/reservations" element={<ReservationsHubPage />} />
                          <Route path="/customer/favorites" element={<FavoritesPage />} />
                          <Route
                            path="/customer/profile"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <ProfileDashboardPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/customer/dashboard"
                            element={
                              <ProtectedRoute allowedRoles={['customer', 'restaurant_owner', 'super_admin']}>
                                <ProfileDashboardPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="/setup" element={<SetupPage />} />
                          <Route path="/legal/privacy" element={<PrivacyPolicyPage />} />
                          <Route path="/legal/terms" element={<TermsConditionsPage />} />
                          <Route
                            path="/legal/cancellation-refund"
                            element={<CancellationRefundPolicyPage />}
                          />
                        </Route>

                    {/* Customer Authentication */}
                    <Route path="/login" element={<CustomerLoginPage />} />
                    <Route path="/login/customer" element={<CustomerLoginPage />} />
                    <Route path="/customer/login" element={<CustomerLoginPage />} />
                    <Route path="/register" element={<CustomerRegisterPage />} />
                    <Route path="/signup" element={<CustomerRegisterPage />} />
                    <Route path="/signup/restaurant" element={<SignupRestaurantPage />} />
                    <Route path="/forgot-password" element={<CustomerForgotPasswordPage />} />
                    <Route path="/reset-password" element={<CustomerResetPasswordPage />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                    <Route path="/auth/verification-success" element={<VerificationSuccessPage />} />
                    <Route path="/auth/verification-error" element={<VerificationErrorPage />} />

                    {/* ========================================================= */}
                    {/* ADMIN PORTAL (/admin shows dedicated login, NEVER /)      */}
                    {/* ========================================================= */}
                    <Route path="/admin" element={<PortalLoginPage portal="admin" />} />
                    <Route path="/admin/login" element={<PortalLoginPage portal="admin" />} />
                    <Route path="/login/admin" element={<PortalLoginPage portal="admin" />} />
                    <Route
                      path="/admin/*"
                      element={
                        <ProtectedRoute allowedRoles={['super_admin']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* ========================================================= */}
                    {/* STAFF PORTAL (/staff shows dedicated login, NEVER /)      */}
                    {/* ========================================================= */}
                    <Route path="/staff" element={<PortalLoginPage portal="staff" />} />
                    <Route path="/staff/login" element={<PortalLoginPage portal="staff" />} />
                    <Route path="/login/staff" element={<PortalLoginPage portal="staff" />} />
                    <Route
                      path="/staff/*"
                      element={
                        <ProtectedRoute
                          allowedRoles={['restaurant_staff', 'restaurant_owner', 'super_admin']}
                        >
                          <StaffDashboardPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* ========================================================= */}
                    {/* OWNER PORTAL (/owner shows dedicated login, NEVER /)      */}
                    {/* ========================================================= */}
                    <Route path="/owner" element={<PortalLoginPage portal="owner" />} />
                    <Route path="/owner/login" element={<PortalLoginPage portal="owner" />} />
                    <Route path="/login/owner" element={<PortalLoginPage portal="owner" />} />
                    <Route
                      path="/owner/*"
                      element={
                        <ProtectedRoute allowedRoles={['restaurant_owner', 'super_admin']}>
                          <OwnerDashboardPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* ========================================================= */}
                    {/* MOBILE-FIRST QR DIGITAL MENU                              */}
                    {/* ========================================================= */}
                    <Route path="/menu" element={<QrMenuPage />} />
                    <Route path="/menu/:restaurantId/:tableId" element={<QrMenuPage />} />
                    <Route path="/menu/:token" element={<QrMenuPage />} />

                    {/* Access Denied & 404 */}
                    <Route path="/unauthorized" element={<RoleNotAllowedPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                  </Suspense>
                  </RouteErrorBoundary>
                </BrowserRouter>
              </CustomerPaymentsProvider>
              </VirtualDiningProvider>
                </Restora3EcosystemProvider>
            </RestoraEcosystemProvider>
                </QrRegistryProvider>
              </BookingDraftProvider>
            </OrderTrackingProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
