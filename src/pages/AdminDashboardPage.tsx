import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Box,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  MessageSquare,
  QrCode,
  Receipt,
  Settings,
  Share2,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Upload,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  GlassNotification,
  GlassStatCard,
  LiquidGlassDatePicker,
  LiquidGlassFilterPanel,
  LiquidGlassRadio,
  LiquidGlassSearchSuggestions,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
  LiquidGlassSwitch,
  LiquidGlassTabs,
  type DateRangeValue,
  type SearchSuggestionItem,
} from '../components/crystal';
import { NightModeCard } from '../components/crystal/NightModeCard';
import { BusinessIntelligenceCenter } from '../components/analytics/BusinessIntelligenceCenter';
import { AdminBillingOversightPanel } from '../components/billing/AdminBillingOversightPanel';
import {
  AdminReviewModerationPanel,
  AdminSupportDeskPanel,
} from '../components/operations/AdminGovernancePanels';
import {
  AdminGlobalReservationsPanel,
  AdminMembershipConfigPanel,
  AdminPropertyOnboardingAndCategoriesPanel,
} from '../components/operations/AdminNetworkUpgrades';
import { IncidentAndActivityCenter } from '../components/operations/IncidentAndActivityCenter';
import { MultiBranchControlCenter } from '../components/operations/MultiBranchControlCenter';
import { OffersManagementPanel } from '../components/operations/OfferAndSupplierPanels';
import { QrManagerPanel } from '../components/operations/QrManagerPanel';
import { AdminRestoraConnectPanel } from '../components/operations/AdminRestoraConnectPanel';
import { AdminDataImportPanel } from '../components/operations/AdminDataImportPanel';
import { AdminHotelManagementPanel } from '../components/operations/AdminHotelManagementPanel';
import { isDemoModeEnabled } from '../config/environment';
import { useToast } from '../components/ui';
import {
  DEMO_ADMIN_ACTIVITY,
  DEMO_INDIAN_RESTAURANTS,
  DEMO_OWNER_CHART_DATA,
  DEMO_STAFF,
  formatINR,
} from '../data/indianDemoData';
import { LUXURY_HOTELS } from '../data/luxuryHotelsData';
import { useAuth } from '../hooks/useAuth';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { useVirtualDining } from '../hooks/useVirtualDining';
import { RoleShellLayout, type RoleNavItem } from '../layouts/RoleShellLayout';
import { formatIsoDate } from '../lib/crystalCalendar';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dynamicBackendSync } from '../services/dynamicBackendSync';
import {
  livePlatformService,
  type LiveAuditLogRow,
  type LivePaymentRow,
  type LiveRefundRow,
} from '../services/livePlatformService';
import { portalService } from '../services/portalService';
import {
  buildNetworkPropertyGraph,
  computeNetworkOverviewMetrics,
} from '../services/hospitalityNetwork/hospitalityNetworkRules';
import {
  maskCustomerEmail,
  maskCustomerId,
} from '../services/operations/operationsCommandRules';
import type { Profile, Restaurant } from '../types';

const SAMPLE_CUSTOMERS = [
  { id: 'c1', name: 'Ananya Sharma', email: 'ananya.sharma@restora.demo', city: 'Mumbai', bookings: 12, status: 'Active' },
  { id: 'c2', name: 'Karthik Subramanian', email: 'karthik@chennai.demo', city: 'Chennai', bookings: 8, status: 'Active' },
  { id: 'c3', name: 'Rajeshwari Rathore', email: 'rajeshwari@jaipur.demo', city: 'Jaipur', bookings: 15, status: 'VIP' },
  { id: 'c4', name: 'Neha Deshmukh', email: 'neha@goa.demo', city: 'Goa', bookings: 5, status: 'Active' },
  { id: 'c5', name: 'Aarav Singhania', email: 'aarav@delhi.demo', city: 'Delhi', bookings: 9, status: 'VIP' },
];

const SAMPLE_OWNERS = [
  { id: 'o1', name: 'Vikramaditya Mehta', venue: 'Surya Mahal Lake Courtyard', city: 'Udaipur', tables: 14, plan: 'Enterprise' },
  { id: 'o2', name: 'Devansh Rathore', venue: 'Amber Terrace & Haveli Grill', city: 'Jaipur', tables: 18, plan: 'Premier' },
  { id: 'o3', name: 'Albuquerque Hospitality', venue: 'Vagator Palms Coastal Deck', city: 'Goa', tables: 22, plan: 'Premier' },
  { id: 'o4', name: 'Meenakshi Sundaram', venue: 'Dakshin Mandapam Thali Hall', city: 'Chennai', tables: 16, plan: 'Enterprise' },
  { id: 'o5', name: 'Nizam Hospitality Group', venue: 'Deccan Nizam Courtyard', city: 'Hyderabad', tables: 12, plan: 'Pending' },
];

export const AdminDashboardPage: React.FC = () => {
  const { pathname } = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const { hotels } = useLiveCatalog();

  const [restaurants, setRestaurants] = useState<Restaurant[]>(() =>
    demoAllowed ? DEMO_INDIAN_RESTAURANTS : []
  );
  const [liveUsers, setLiveUsers] = useState<Profile[]>([]);
  const [auditLogs, setAuditLogs] = useState<LiveAuditLogRow[]>([]);
  const [livePayments, setLivePayments] = useState<LivePaymentRow[]>([]);
  const [liveRefunds, setLiveRefunds] = useState<LiveRefundRow[]>([]);
  const [liveReservationCount, setLiveReservationCount] = useState<number>(0);
  const [liveBookingsByRestaurant, setLiveBookingsByRestaurant] = useState<Record<string, number>>({});
  const [locationCount, setLocationCount] = useState<number>(0);

  const adminChannelSuffix = useId().replace(/:/g, '');

  const loadAdminSupabase = useCallback(async () => {
    if (demoAllowed || !isSupabaseConfigured || !supabase) return;
    const [overviewRes, telemetry, resRowsRes, govSettingRes] = await Promise.all([
      portalService.getAdminOverview(),
      livePlatformService.fetchAdminTelemetry(),
      supabase.from('reservations').select('restaurant_id'),
      supabase
        .from('platform_settings')
        .select('setting_value')
        .eq('setting_key', 'governance_config')
        .maybeSingle(),
    ]);
    if (overviewRes.data) {
      setRestaurants(overviewRes.data.restaurants);
      setLiveUsers(overviewRes.data.users);
    }
    setAuditLogs(telemetry.auditLogs);
    setLivePayments(telemetry.payments);
    setLiveRefunds(telemetry.refunds);
    setLocationCount(telemetry.locationCount);
    const resList = resRowsRes.data ?? [];
    setLiveReservationCount(resList.length);
    const grouped: Record<string, number> = {};
    for (const r of resList) {
      const rid = String(r.restaurant_id ?? '');
      if (rid) grouped[rid] = (grouped[rid] ?? 0) + 1;
    }
    setLiveBookingsByRestaurant(grouped);
    const cfg = govSettingRes.data?.setting_value as
      | { requireApproval?: boolean; enableQrMenus?: boolean; approvalPolicy?: string }
      | undefined;
    if (cfg && typeof cfg === 'object') {
      if (typeof cfg.requireApproval === 'boolean') setRequireApproval(cfg.requireApproval);
      if (typeof cfg.enableQrMenus === 'boolean') setEnableQrMenus(cfg.enableQrMenus);
      if (typeof cfg.approvalPolicy === 'string') setApprovalPolicy(cfg.approvalPolicy);
    }
  }, [demoAllowed]);

  useEffect(() => {
    void loadAdminSupabase();
    if (demoAllowed || !isSupabaseConfigured || !supabase) return undefined;

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-admin-portal-${adminChannelSuffix}`,
      tables: [
        { table: 'hotels' },
        { table: 'restaurants' },
        { table: 'profiles' },
        { table: 'reservations' },
        { table: 'orders' },
        { table: 'payments' },
        { table: 'refunds' },
        { table: 'audit_logs' },
        { table: 'restaurant_staff' },
        { table: 'restaurant_memberships' },
        { table: 'qr_codes' },
      ],
      onSync: () => {
        void loadAdminSupabase();
      },
    });
  }, [adminChannelSuffix, demoAllowed, loadAdminSupabase]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending' | 'suspended'>('all');
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [staffRoleFilter, setStaffRoleFilter] = useState<'all' | 'waiter' | 'host' | 'kitchen'>('all');
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [reportRange, setReportRange] = useState<DateRangeValue>(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);
    return { start: formatIsoDate(start), end: formatIsoDate(end) };
  });
  const [requireApproval, setRequireApproval] = useState(true);
  const [enableQrMenus, setEnableQrMenus] = useState(true);
  const [approvalPolicy, setApprovalPolicy] = useState('manual');
  const [inspectVenue, setInspectVenue] = useState<Restaurant | null>(null);
  const [notifications, setNotifications] = useState(
    demoAllowed
      ? [
          {
            id: 'n1',
            title: 'Pending venue review',
            message: 'Deccan Nizam Courtyard (Hyderabad) submitted FSSAI & menu imagery for onboarding.',
            time: '12m ago',
            unread: true,
          },
          {
            id: 'n2',
            title: 'High weekend reservation volume',
            message: 'Jaipur & Udaipur partner venues reached 92% Friday–Sunday capacity.',
            time: '1h ago',
            unread: true,
          },
          {
            id: 'n3',
            title: 'QR digital menu adoption milestone',
            message: '7 of 7 approved venues now serve active contactless table QR menus.',
            time: '3h ago',
            unread: false,
          },
        ]
      : []
  );

  const {
    branches,
    supportTickets,
    verifiedRestaurantIds,
    toggleRestaurantVerification,
  } = useRestora3Ecosystem();
  const { layouts } = useVirtualDining();
  const pendingCount = restaurants.filter((r) => r.status === 'pending').length;
  const openTicketsCount = supportTickets.filter((t) => t.status !== 'resolved').length;

  const navItems: RoleNavItem[] = [
    { label: 'Overview', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { label: 'Restaurants', to: '/admin/restaurants', icon: <Store className="h-4 w-4" />, badge: restaurants.length },
    { label: 'Hospitality Network', to: '/admin/hotels', icon: <Box className="h-4 w-4" />, badge: hotels.length },
    { label: 'Branch Network', to: '/admin/branches', icon: <Building2 className="h-4 w-4" />, badge: branches.length },
    { label: 'Customers', to: '/admin/customers', icon: <Users className="h-4 w-4" /> },
    { label: 'Restaurant Owners', to: '/admin/owners', icon: <Building2 className="h-4 w-4" /> },
    { label: 'Staff', to: '/admin/staff', icon: <UserCheck className="h-4 w-4" /> },
    { label: 'Approvals', to: '/admin/approvals', icon: <ClipboardCheck className="h-4 w-4" />, badge: pendingCount || undefined },
    { label: 'Data Import & Enrich', to: '/admin/import', icon: <Upload className="h-4 w-4" /> },
    { label: 'QR System Oversight', to: '/admin/qr-manager', icon: <QrCode className="h-4 w-4" /> },
    { label: 'RESTORA Connect', to: '/admin/connect', icon: <Share2 className="h-4 w-4" /> },
    { label: 'Review Moderation', to: '/admin/reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { label: 'Platform Offers', to: '/admin/offers', icon: <Tag className="h-4 w-4" /> },
    { label: 'Support Tickets', to: '/admin/support', icon: <LifeBuoy className="h-4 w-4" />, badge: openTicketsCount || undefined },
    { label: 'Accounts & Billing', to: '/admin/accounts', icon: <Receipt className="h-4 w-4" /> },
    { label: 'Audit & Activity', to: '/admin/audit', icon: <Activity className="h-4 w-4" /> },
    { label: 'Reports', to: '/admin/reports', icon: <FileBarChart className="h-4 w-4" /> },
    { label: 'Analytics', to: '/admin/analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { label: 'Notifications', to: '/admin/notifications', icon: <Bell className="h-4 w-4" />, badge: notifications.length || undefined },
    { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const section = useMemo(() => {
    if (pathname.startsWith('/admin/restaurants')) return 'restaurants';
    if (pathname.startsWith('/admin/hotels')) return 'hotels';
    if (pathname.startsWith('/admin/branches')) return 'branches';
    if (pathname.startsWith('/admin/customers')) return 'customers';
    if (pathname.startsWith('/admin/owners')) return 'owners';
    if (pathname.startsWith('/admin/staff')) return 'staff';
    if (pathname.startsWith('/admin/approvals')) return 'approvals';
    if (pathname.startsWith('/admin/import')) return 'import';
    if (pathname.startsWith('/admin/qr-manager')) return 'qr-manager';
    if (pathname.startsWith('/admin/connect')) return 'connect';
    if (pathname.startsWith('/admin/reviews')) return 'reviews';
    if (pathname.startsWith('/admin/offers')) return 'offers';
    if (pathname.startsWith('/admin/support')) return 'support';
    if (pathname.startsWith('/admin/accounts')) return 'accounts';
    if (pathname.startsWith('/admin/audit')) return 'audit';
    if (pathname.startsWith('/admin/reports')) return 'reports';
    if (pathname.startsWith('/admin/analytics')) return 'analytics';
    if (pathname.startsWith('/admin/notifications')) return 'notifications';
    if (pathname.startsWith('/admin/settings')) return 'settings';
    return 'overview';
  }, [pathname]);

  const updateVenueStatus = async (id: string, status: Restaurant['status']) => {
    if (!demoAllowed && isSupabaseConfigured && supabase && status) {
      const mapped = status === 'rejected' || status === 'suspended' || status === 'approved' ? status : 'approved';
      const res = await portalService.adminReviewRestaurant({
        restaurant_id: id,
        decision: mapped,
        rejection_reason: mapped === 'approved' ? undefined : `Updated to ${mapped} by Super Admin`,
      });
      if (res.error) {
        toast({ title: 'Could not update status in Supabase', description: res.error, variant: 'error' });
        return;
      }
      await loadAdminSupabase();
      toast({
        title: `Restaurant status updated`,
        description: `Venue marked as ${status} in Supabase.`,
        variant: status === 'approved' ? 'success' : 'info',
      });
      return;
    }

    setRestaurants((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast({
      title: `Restaurant status updated`,
      description: `Venue marked as ${status} (frontend preview).`,
      variant: status === 'approved' ? 'success' : 'info',
    });
  };

  const venueCities = useMemo(
    () => Array.from(new Set(restaurants.map((r) => r.city))).sort(),
    [restaurants]
  );

  const venueSuggestions = useMemo<SearchSuggestionItem[]>(() => {
    const cityItems: SearchSuggestionItem[] = venueCities.map((c) => ({
      id: `admin-city-${c}`,
      label: c,
      subtitle: 'Partner city',
      category: 'location',
      value: c,
    }));
    const restItems: SearchSuggestionItem[] = restaurants.map((r) => ({
      id: `admin-rest-${r.id}`,
      label: r.name,
      subtitle: `${r.cuisine} · ${r.city}`,
      category: 'restaurant',
      value: r.name,
    }));
    return [...restItems, ...cityItems];
  }, [restaurants, venueCities]);

  const filteredRestaurants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (cityFilter !== 'All' && r.city !== cityFilter) return false;
      if (q && !`${r.name} ${r.city} ${r.cuisine}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cityFilter, restaurants, search, statusFilter]);

  const liveStaffMembers = useMemo(
    () =>
      liveUsers
        .filter((u) => u.role === 'restaurant_staff')
        .map((u) => ({
          id: u.id,
          fullName: u.full_name || 'Staff Member',
          email: u.email,
          role: 'waiter' as const,
          shift: u.is_active ? 'Active Account' : 'Inactive Account',
          phone: u.phone ?? '',
          assignedTables: [] as string[],
          isActive: u.is_active,
        })),
    [liveUsers]
  );

  const staffSource = demoAllowed ? DEMO_STAFF : liveStaffMembers;

  const filteredStaff = useMemo(() => {
    if (staffRoleFilter === 'all') return staffSource;
    return staffSource.filter((st) => st.role === staffRoleFilter);
  }, [staffRoleFilter, staffSource]);

  const adminFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (cityFilter !== 'All' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const liveWeeklyGmvInr = useMemo(
    () =>
      Math.round(
        livePayments.reduce((sum, p) => {
          const st = String(p.status ?? '').toLowerCase();
          return st === 'paid' || st === 'captured' || st === 'succeeded' || st === 'paid_demo'
            ? sum + Number(p.total_cents ?? 0) / 100
            : sum;
        }, 0)
      ),
    [livePayments]
  );

  const liveChartSeries = useMemo(() => {
    if (demoAllowed) return DEMO_OWNER_CHART_DATA;
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const bucket = days.map((day) => ({ day, reservations: 0, revenueInr: 0, guests: 0 }));
    for (const p of livePayments) {
      const idx = new Date(p.created_at).getDay();
      const mapped = idx === 0 ? 6 : idx - 1;
      bucket[mapped].reservations += 1;
      bucket[mapped].revenueInr += Math.round(Number(p.total_cents ?? 0) / 100);
    }
    return bucket;
  }, [demoAllowed, livePayments]);

  const chartMultiplier = reportPeriod === 'daily' ? 0.35 : reportPeriod === 'monthly' ? 3.8 : 1;
  const scaledChartData = useMemo(
    () =>
      liveChartSeries.map((row) => ({
        ...row,
        reservations: Math.round(row.reservations * chartMultiplier),
        revenueInr: Math.round(row.revenueInr * chartMultiplier),
        guests: Math.round(row.guests * chartMultiplier),
      })),
    [chartMultiplier, liveChartSeries]
  );

  const liveActivityFeed = useMemo(() => {
    if (demoAllowed) return DEMO_ADMIN_ACTIVITY;
    return auditLogs.slice(0, 6).map((a) => ({
      id: a.id,
      actor: a.actor_role ? a.actor_role.replace(/_/g, ' ') : 'System',
      timestamp: new Date(a.created_at).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      action: a.action,
      target: a.entity_type,
      city: typeof a.metadata?.city === 'string' ? a.metadata.city : 'RESTORA Network',
    }));
  }, [auditLogs, demoAllowed]);

  return (
    <RoleShellLayout
      roleTheme="admin"
      portalName="Platform Admin Console"
      roleLabel="Super Admin"
      welcomeTitle="RESTORA Executive Governance"
      welcomeSubtitle="Monitor partner restaurants, dining velocity, approvals, and quality standards across every city."
      navItems={navItems}
    >
      {/* OVERVIEW */}
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassStatCard
              label="Total Restaurants"
              numericValue={restaurants.length}
              sublabel={`${restaurants.filter((r) => r.status === 'approved').length} live`}
              icon={<Store className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Registered Diners"
              numericValue={demoAllowed ? 14820 : liveUsers.filter((u) => u.role === 'customer').length}
              trend={demoAllowed ? '+12.4%' : undefined}
              sublabel={demoAllowed ? 'this month' : 'verified profiles'}
              icon={<Users className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Total Reservations"
              numericValue={demoAllowed ? 3428 : liveReservationCount}
              trend={demoAllowed ? '+18%' : undefined}
              sublabel={demoAllowed ? '30-day volume' : 'in Supabase'}
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Active Staff"
              numericValue={staffSource.filter((s) => s.isActive).length}
              sublabel="Across venues"
              icon={<UserCheck className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Pending Approvals"
              numericValue={pendingCount}
              sublabel="In review queue"
              icon={<ClipboardCheck className="h-5 w-5" />}
            />
            <GlassStatCard
              label={demoAllowed ? 'Weekly Sample GMV' : 'Verified Payment Volume'}
              numericValue={demoAllowed ? 590700 : liveWeeklyGmvInr}
              prefix="₹"
              formatIndian
              trend={demoAllowed ? '+14%' : undefined}
              sublabel={demoAllowed ? '7 cities' : 'settled INR'}
              icon={<BarChart3 className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Platform Reservation Velocity
                  </h2>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {demoAllowed
                      ? 'Weekly sample reservations across partner dining rooms'
                      : 'Live weekly payment & booking activity from Supabase'}
                  </p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={liveChartSeries}>
                    <defs>
                      <linearGradient id="mochaArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(111,78,55,0.14)" />
                    <XAxis dataKey="day" stroke="#6F4E37" fontSize={12} />
                    <YAxis stroke="#6F4E37" fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="reservations"
                      stroke="#6F4E37"
                      strokeWidth={2.5}
                      fill="url(#mochaArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard variant="lavender" className="lg:col-span-5 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Recent Platform Activity
                </h2>
                <Activity className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              </div>
              <div className="space-y-3">
                {liveActivityFeed.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--role-text-muted)]">
                    No live audit events recorded yet.
                  </p>
                ) : (
                  liveActivityFeed.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/10 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] capitalize">
                          {item.actor}
                        </span>
                        <span className="text-[10px] text-[var(--role-text-muted)]">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-[var(--role-text-muted)] mt-1">{item.action}</p>
                      <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] mt-1">
                        {item.target} · {item.city}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>
          </div>

          {/* Enterprise Restaurant Performance Overview Table */}
          <GlassCard variant="strong" className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Restaurant Performance Overview
                </h2>
                <p className="text-xs text-[var(--role-text-muted)]">
                  {demoAllowed
                    ? 'Partner dining rooms ranked by rating, booking volume, and weekly sample revenue'
                    : 'Live partner dining rooms ranked by rating, Supabase reservations, and recorded payments'}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                {restaurants.length} Partner Venues
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#6F4E37]/14 dark:border-white/12 text-[11px] uppercase tracking-wider text-[var(--role-text-muted)]">
                    <th className="py-3 pr-4 font-bold">Restaurant</th>
                    <th className="py-3 px-3 font-bold">City</th>
                    <th className="py-3 px-3 font-bold">Rating</th>
                    <th className="py-3 px-3 font-bold">{demoAllowed ? 'Bookings / Wk' : 'Live Bookings'}</th>
                    <th className="py-3 px-3 font-bold">{demoAllowed ? 'Weekly Sample Rev' : 'Recorded Revenue'}</th>
                    <th className="py-3 px-3 font-bold">Status</th>
                    <th className="py-3 pl-3 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                  {restaurants.slice(0, 6).map((venue, idx) => {
                    const liveVenueBookings = liveBookingsByRestaurant[venue.id] ?? 0;
                    const liveVenueRevenueInr = Math.round(
                      livePayments
                        .filter((p) => {
                          const st = String(p.status ?? '').toLowerCase();
                          return (
                            p.restaurant_id === venue.id &&
                            (st === 'paid' || st === 'captured' || st === 'succeeded' || st === 'paid_demo')
                          );
                        })
                        .reduce((sum, p) => sum + Number(p.total_cents ?? 0) / 100, 0)
                    );
                    const bookingsCount = demoAllowed ? 84 - idx * 9 : liveVenueBookings;
                    const revenueInr = demoAllowed ? 142000 - idx * 14500 : liveVenueRevenueInr;
                    return (
                      <tr
                        key={venue.id}
                        className="hover:bg-[#E6E0F0]/35 dark:hover:bg-white/5 transition-colors"
                      >
                        <td className="py-3 pr-4">
                          <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                            {venue.name}
                          </p>
                          <p className="text-[11px] text-[var(--role-text-muted)]">{venue.cuisine}</p>
                        </td>
                        <td className="py-3 px-3 font-medium">{venue.city}</td>
                        <td className="py-3 px-3 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {Number(venue.rating_avg ?? 4.7).toFixed(1)}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold tabular-nums">{bookingsCount}</td>
                        <td className="py-3 px-3 font-bold tabular-nums">
                          {formatINR(revenueInr)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold capitalize ${
                              venue.status === 'approved'
                                ? 'bg-[#E6E0F0]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
                                : 'bg-[#6F4E37]/15 text-[#6F4E37] dark:text-[#E6E0F0]'
                            }`}
                          >
                            {venue.status ?? 'approved'}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <CrystalSecondaryButton
                            size="sm"
                            onClick={() => setInspectVenue(venue)}
                          >
                            Inspect
                          </CrystalSecondaryButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {/* Global Cross-Property Reservation Overview */}
          <AdminGlobalReservationsPanel />
        </div>
      )}

      {/* RESTAURANTS DIRECTORY */}
      {section === 'restaurants' && (
        <div className="space-y-5">
          <LiquidGlassFilterPanel
            title="Directory Filters"
            activeCount={adminFilterCount}
            resultSummary={`${filteredRestaurants.length} of ${restaurants.length} venues`}
            onClearAll={() => {
              setSearch('');
              setStatusFilter('all');
              setCityFilter('All');
            }}
            chipsSlot={
              adminFilterCount > 0 ? (
                <>
                  {statusFilter !== 'all' && (
                    <LiquidGlassSelectionChip
                      label={`Status: ${statusFilter}`}
                      selected
                      onRemove={() => setStatusFilter('all')}
                    />
                  )}
                  {cityFilter !== 'All' && (
                    <LiquidGlassSelectionChip
                      label={`City: ${cityFilter}`}
                      selected
                      onRemove={() => setCityFilter('All')}
                    />
                  )}
                  {search.trim() && (
                    <LiquidGlassSelectionChip
                      label={`Query: ${search}`}
                      selected
                      onRemove={() => setSearch('')}
                    />
                  )}
                </>
              ) : undefined
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-5">
                <LiquidGlassSearchSuggestions
                  value={search}
                  onChange={setSearch}
                  suggestions={venueSuggestions}
                  storageKey="restora_admin_venue_searches"
                  placeholder="Search partner restaurants, cities, cuisines..."
                />
              </div>
              <div className="lg:col-span-3">
                <LiquidGlassSelect
                  ariaLabel="Filter by city"
                  leftIcon={<MapPin className="h-4 w-4" />}
                  value={cityFilter}
                  onChange={setCityFilter}
                  searchable
                  options={[
                    { value: 'All', label: 'All Cities', badge: `${restaurants.length}` },
                    ...venueCities.map((c) => ({
                      value: c,
                      label: c,
                      badge: `${restaurants.filter((r) => r.city === c).length}`,
                    })),
                  ]}
                />
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <LiquidGlassTabs
                  layoutGroupId="admin-venue-status-tabs"
                  size="sm"
                  activeId={statusFilter}
                  onChange={(id) =>
                    setStatusFilter(id as 'all' | 'approved' | 'pending' | 'suspended')
                  }
                  tabs={[
                    { id: 'all', label: 'All', count: restaurants.length },
                    {
                      id: 'approved',
                      label: 'Approved',
                      count: restaurants.filter((r) => r.status === 'approved').length,
                    },
                    {
                      id: 'pending',
                      label: 'Pending',
                      count: restaurants.filter((r) => r.status === 'pending').length,
                    },
                    {
                      id: 'suspended',
                      label: 'Suspended',
                      count: restaurants.filter((r) => r.status === 'suspended').length,
                    },
                  ]}
                />
              </div>
            </div>
          </LiquidGlassFilterPanel>

          <GlassCard variant="strong" className="p-6 space-y-5">

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[var(--role-text-muted)]">
                  <th className="py-3 pr-4 font-bold">Restaurant</th>
                  <th className="py-3 pr-4 font-bold">City</th>
                  <th className="py-3 pr-4 font-bold">Cuisine</th>
                  <th className="py-3 pr-4 font-bold">Rating</th>
                  <th className="py-3 pr-4 font-bold">Verification</th>
                  <th className="py-3 pr-4 font-bold">Status</th>
                  <th className="py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {filteredRestaurants.map((r) => {
                  const isVerified = verifiedRestaurantIds.includes(r.id);
                  return (
                  <tr key={r.id}>
                    <td className="py-3.5 pr-4 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {r.name}
                    </td>
                    <td className="py-3.5 pr-4">{r.city}</td>
                    <td className="py-3.5 pr-4">{r.cuisine}</td>
                    <td className="py-3.5 pr-4 tabular-nums">{r.rating_avg?.toFixed(1) ?? '—'}</td>
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => {
                          toggleRestaurantVerification(r.id, r.name);
                          toast({
                            title: isVerified ? `Verification paused for ${r.name}` : `${r.name} verified`,
                            variant: isVerified ? 'info' : 'success',
                          });
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                          isVerified
                            ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {isVerified ? 'Verified' : 'Verify Now'}
                      </button>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="px-2.5 py-1 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 font-bold capitalize text-[#4A3323] dark:text-[#E6E0F0]">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                      <CrystalSecondaryButton size="sm" onClick={() => setInspectVenue(r)}>
                        Inspect
                      </CrystalSecondaryButton>
                      {r.status !== 'approved' ? (
                        <CrystalPrimaryButton size="sm" onClick={() => updateVenueStatus(r.id, 'approved')}>
                          Approve
                        </CrystalPrimaryButton>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateVenueStatus(r.id, 'suspended')}
                          className="text-xs font-semibold text-[#9E3A33] hover:underline cursor-pointer"
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
        </div>
      )}

      {/* RESTORA HOTEL & RESTAURANT MANAGEMENT (LIVE SUPABASE + DEMO PREVIEW WHEN ENABLED) */}
      {section === 'hotels' && (
        <div className="space-y-6" data-testid="admin-luxury-hotels-panel">
          <AdminHotelManagementPanel />

          {demoAllowed && (() => {
            const networkMetrics = computeNetworkOverviewMetrics(
              LUXURY_HOTELS,
              restaurants,
              layouts
            );
            const propertyGraph = buildNetworkPropertyGraph(
              LUXURY_HOTELS,
              restaurants,
              layouts
            );
            return (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <GlassStatCard
                    label="Luxury Properties (Demo Preview)"
                    numericValue={networkMetrics.totalHotels}
                    sublabel={`${networkMetrics.totalDestinations} destination cities`}
                    icon={<Building2 className="h-5 w-5" />}
                  />
                  <GlassStatCard
                    label="Linked Dining Rooms"
                    numericValue={networkMetrics.totalRestaurants}
                    sublabel={`${networkMetrics.averageNetworkRating.toFixed(2)}★ network average`}
                    icon={<Store className="h-5 w-5" />}
                  />
                  <GlassStatCard
                    label="Active 3D Twins"
                    numericValue={networkMetrics.totalVirtualRooms}
                    sublabel="2D / 3D / VR synchronized"
                    icon={<Box className="h-5 w-5" />}
                  />
                  <GlassStatCard
                    label="Open Individual Seats"
                    numericValue={networkMetrics.totalOpenSeats}
                    sublabel={`of ${networkMetrics.totalSeats} total (${networkMetrics.occupancyPercent}% booked)`}
                    icon={<CheckCircle2 className="h-5 w-5" />}
                  />
                </div>

                <GlassCard variant="strong" className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        RESTORA Network · Multi-Property &amp; Dining Graph (Demo Dataset)
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Operational matrix connecting demo hotels, hosted restaurants, live
                        individual 3D seat inventory, and digital twin publishing status.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to="/explore?tab=hotels">
                        <CrystalSecondaryButton size="sm">Customer Discovery View</CrystalSecondaryButton>
                      </Link>
                      <Link to="/owner/virtual-studio">
                        <CrystalPrimaryButton size="sm" leftIcon={<Box className="h-3.5 w-3.5" />}>
                          Owner 3D Studio
                        </CrystalPrimaryButton>
                      </Link>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[#6F4E37]/14 dark:border-white/12 text-[11px] uppercase tracking-wider text-[var(--role-text-muted)]">
                          <th className="py-3 pr-4 font-bold">Luxury Property</th>
                          <th className="py-3 px-3 font-bold">Destination</th>
                          <th className="py-3 px-3 font-bold">Hosted Dining Venues</th>
                          <th className="py-3 px-3 font-bold">Open 3D Seats</th>
                          <th className="py-3 px-3 font-bold">Readiness</th>
                          <th className="py-3 pl-3 text-right font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                        {propertyGraph.map((row) => (
                          <tr
                            key={row.hotel.id}
                            className="hover:bg-[#E6E0F0]/30 dark:hover:bg-white/5 transition-colors"
                          >
                            <td className="py-3.5 pr-4">
                              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {row.hotel.name}
                              </p>
                              <p className="text-[11px] text-[var(--role-text-muted)]">
                                {row.hotel.starRating}-Star · {row.hotel.guestScore.toFixed(1)}★ ·{' '}
                                {row.customizedTwinsCount > 0 ? 'Owner Customized Twin' : 'Standard 3D Twin'}
                              </p>
                            </td>
                            <td className="py-3.5 px-3 font-semibold">{row.hotel.city}</td>
                            <td className="py-3.5 px-3">
                              <div className="space-y-1">
                                {row.linkedVenues.map((v) => (
                                  <Link
                                    key={v.restaurant.id}
                                    to={`/restaurant/${v.restaurant.id}`}
                                    className="block font-semibold text-[#4A3323] dark:text-[#E6E0F0] hover:underline"
                                  >
                                    {v.restaurant.name}
                                  </Link>
                                ))}
                              </div>
                            </td>
                            <td className="py-3.5 px-3 font-bold tabular-nums">
                              {row.totalOpenSeats} / {row.totalSeats}
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 font-bold tabular-nums text-[#4A3323] dark:text-[#E6E0F0]">
                                {row.readinessPercent}%
                              </span>
                            </td>
                            <td className="py-3.5 pl-3 text-right whitespace-nowrap space-x-2">
                              <Link
                                to={`/hotels/${row.hotel.id}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:underline"
                              >
                                Hotel <ArrowUpRight className="h-3 w-3" />
                              </Link>
                              <Link
                                to={`/virtual-dining/${row.hotel.primaryVirtualRestaurantId}`}
                                className="px-3 py-1.5 rounded-xl crystal-mocha-surface text-white text-xs font-bold inline-flex items-center gap-1"
                              >
                                <Box className="h-3 w-3" /> Inspect 3D
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </GlassCard>
              </>
            );
          })()}

          {/* Hotel/Restaurant Onboarding, Property Approval Workflow & Property Categories */}
          <AdminPropertyOnboardingAndCategoriesPanel />
        </div>
      )}

      {/* CUSTOMERS (PRIVACY-MASKED DIRECTORY) */}
      {section === 'customers' && (
        <GlassCard variant="strong" className="p-6 space-y-4" data-testid="admin-customers-privacy-table">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {demoAllowed ? 'Customer Directory (Privacy-Protected Sample)' : 'Customer Directory (Privacy-Protected)'}
              </h2>
              <p className="text-xs text-[var(--role-text-muted)]">
                Sensitive customer contact details and payment instruments are masked by default in Admin directories.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-600/12 text-emerald-800 dark:text-emerald-300 text-[11px] font-extrabold">
              <ShieldCheck className="h-3.5 w-3.5" />
              PII &amp; Payment Masking Active
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[var(--role-text-muted)]">
                  <th className="py-3 pr-4">Member Ref</th>
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Masked Contact</th>
                  <th className="py-3 pr-4">City</th>
                  <th className="py-3 pr-4">Bookings</th>
                  <th className="py-3">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {(demoAllowed
                  ? SAMPLE_CUSTOMERS
                  : liveUsers
                      .filter((u) => u.role === 'customer')
                      .map((u) => ({
                        id: u.id,
                        name: u.full_name,
                        email: u.email,
                        city: 'India',
                        bookings: 0,
                        status: u.is_active ? 'Active' : 'Suspended',
                      }))
                ).map((c) => (
                  <tr key={c.id}>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-[var(--role-text-muted)]">
                      {maskCustomerId(c.id)}
                    </td>
                    <td className="py-3.5 pr-4 font-bold">{c.name}</td>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-[var(--role-text-muted)]">
                      {maskCustomerEmail(c.email)}
                    </td>
                    <td className="py-3.5 pr-4">{c.city}</td>
                    <td className="py-3.5 pr-4 tabular-nums font-bold">{c.bookings}</td>
                    <td className="py-3.5">
                      <span className="px-2.5 py-1 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* OWNERS */}
      {section === 'owners' && (
        <GlassCard variant="strong" className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Restaurant Owners &amp; Partners
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(demoAllowed
              ? SAMPLE_OWNERS
              : liveUsers
                  .filter((u) => u.role === 'restaurant_owner')
                  .map((u) => {
                    const owned = restaurants.filter((r) => r.owner_id === u.id);
                    return {
                      id: u.id,
                      name: u.full_name,
                      venue: owned.map((r) => r.name).join(', ') || 'No venue registered yet',
                      city: owned[0]?.city ?? 'India',
                      tables: owned.length,
                      plan: u.is_active ? 'Verified Owner' : 'Inactive',
                    };
                  })
            ).map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">{o.name}</p>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {o.venue} · {o.city}
                  </p>
                  <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] mt-1">
                    {o.tables} tables configured
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                  {o.plan}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* STAFF */}
      {section === 'staff' && (
        <GlassCard variant="strong" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Platform Hospitality Staff Roster
              </h2>
              <p className="text-xs text-[var(--role-text-muted)]">
                Showing {filteredStaff.length} of {staffSource.length} active hospitality specialists
              </p>
            </div>
            <div className="w-full sm:w-56">
              <LiquidGlassSelect
                ariaLabel="Filter staff by role"
                size="sm"
                leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                value={staffRoleFilter}
                onChange={(val) =>
                  setStaffRoleFilter(val as 'all' | 'waiter' | 'host' | 'kitchen')
                }
                options={[
                  { value: 'all', label: 'All Staff Roles', badge: `${staffSource.length}` },
                  {
                    value: 'waiter',
                    label: 'Floor Waiters',
                    badge: `${staffSource.filter((s) => s.role === 'waiter').length}`,
                  },
                  {
                    value: 'host',
                    label: 'Concierge Hosts',
                    badge: `${staffSource.filter((s) => s.role === 'host').length}`,
                  },
                  {
                    value: 'kitchen',
                    label: 'Kitchen Brigade',
                    badge: `${staffSource.filter((s) => s.role === 'kitchen').length}`,
                  },
                ]}
              />
            </div>
          </div>
          {filteredStaff.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--role-text-muted)]">
              No live staff profiles found for this filter yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStaff.map((st) => (
                <div
                  key={st.id}
                  className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {st.fullName}
                    </p>
                    <p className="text-xs text-[var(--role-text-muted)]">{st.email}</p>
                    <p className="text-[11px] text-[#6F4E37] dark:text-[#E6E0F0] mt-1">{st.shift}</p>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold capitalize text-[#4A3323] dark:text-[#E6E0F0]">
                    {st.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* APPROVALS */}
      {section === 'approvals' && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Restaurant Onboarding Queue
          </h2>
          {restaurants.filter((r) => r.status === 'pending').length === 0 ? (
            <GlassCard variant="lavender" className="p-10 text-center space-y-2">
              <ShieldCheck className="h-10 w-10 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
              <p className="text-base font-extrabold">All venue applications reviewed</p>
              <p className="text-xs text-[var(--role-text-muted)]">
                New owner registrations will appear here for approval.
              </p>
            </GlassCard>
          ) : (
            restaurants
              .filter((r) => r.status === 'pending')
              .map((venue) => (
                <GlassCard key={venue.id} variant="strong" className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    {venue.cover_image_url && (
                      <img
                        src={venue.cover_image_url}
                        alt={venue.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-14 w-16 rounded-xl object-cover shrink-0 border border-[#6F4E37]/15"
                      />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        Pending Approval · {venue.city}
                      </p>
                      <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {venue.name}
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)] mt-0.5 max-w-xl">
                        {venue.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      onClick={() => updateVenueStatus(venue.id, 'approved')}
                    >
                      Approve Venue
                    </CrystalPrimaryButton>
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<XCircle className="h-4 w-4" />}
                      onClick={() => updateVenueStatus(venue.id, 'suspended')}
                    >
                      Decline
                    </CrystalSecondaryButton>
                  </div>
                </GlassCard>
              ))
          )}
        </div>
      )}

      {/* REPORTS (RESTORA INSIGHTS REPORTS & CSV EXPORT) */}
      {section === 'reports' && <BusinessIntelligenceCenter scope="admin" defaultTab="reports" />}

      {/* BRANCH NETWORK */}
      {section === 'branches' && <MultiBranchControlCenter mode="admin" />}

      {/* GLOBAL QR SYSTEM OVERSIGHT */}
      {section === 'qr-manager' && <QrManagerPanel mode="admin" />}

      {/* RESTORA CONNECT DEMO MANAGER */}
      {section === 'connect' && <AdminRestoraConnectPanel />}

      {/* REVIEW MODERATION */}
      {section === 'reviews' && <AdminReviewModerationPanel />}

      {/* PLATFORM OFFERS */}
      {section === 'offers' && <OffersManagementPanel scopeLabel="Platform-Wide Offer Governance" />}

      {/* SUPPORT TICKETS DESK */}
      {section === 'support' && <AdminSupportDeskPanel />}

      {/* PLATFORM ACCOUNTS & INDIAN GST OVERSIGHT */}
      {section === 'accounts' && (
        <AdminBillingOversightPanel
          restaurants={restaurants.map((r) => ({ id: r.id, name: r.name, city: r.city }))}
        />
      )}

      {/* AUDIT & UNIFIED ACTIVITY TIMELINE */}
      {section === 'audit' && (
        <div className="space-y-6">
          <GlassCard variant="strong" className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Live Supabase Audit, Payment Reconciliation &amp; Health Monitor
                </h2>
                <p className="text-xs text-[var(--role-text-muted)]">
                  Locations seeded: {locationCount} · Live Payments: {livePayments.length} · Refunds: {liveRefunds.length} · Audit Events: {auditLogs.length}
                </p>
              </div>
              <CrystalSecondaryButton size="sm" onClick={() => void loadAdminSupabase()}>
                Refresh Telemetry
              </CrystalSecondaryButton>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[var(--role-text-muted)]">
                No audit log events recorded yet in Supabase `audit_logs`.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6F4E37]/12 bg-white/60 dark:bg-white/5 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {log.action}
                      </span>{' '}
                      <span className="text-[var(--role-text-muted)]">
                        · {log.entity_type} {log.entity_id ?? ''}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--role-text-muted)]">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
          <IncidentAndActivityCenter defaultTab="timeline" portalContext="admin" />
        </div>
      )}

      {/* DATA IMPORT & ENRICHMENT PIPELINE */}
      {section === 'import' && (
        <AdminDataImportPanel onCatalogUpdated={() => void loadAdminSupabase()} />
      )}

      {/* ANALYTICS (RESTORA INSIGHTS) */}
      {section === 'analytics' && <BusinessIntelligenceCenter scope="admin" defaultTab="overview" />}

      {/* NOTIFICATIONS */}
      {section === 'notifications' && (
        <GlassCard variant="strong" className="p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Admin Notifications
          </h2>
          <div className="space-y-3">
            {notifications.map((n) => (
              <GlassNotification
                key={n.id}
                title={n.title}
                message={n.message}
                time={n.time}
                unread={n.unread}
                onDismiss={() => setNotifications((prev) => prev.filter((item) => item.id !== n.id))}
              />
            ))}
          </div>
        </GlassCard>
      )}

      {/* SETTINGS */}
      {section === 'settings' && (
        <div className="space-y-5 max-w-5xl">
          <NightModeCard />
          <GlassCard variant="strong" className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Platform Governance Settings
              </h2>
              <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
                Configure partner quality checks, QR ordering availability, and onboarding reviews.
              </p>
            </div>
            <div className="space-y-3">
              <LiquidGlassSwitch
                checked={requireApproval}
                onChange={setRequireApproval}
                label="Require Super Admin approval before public listing"
                description="New restaurant applications stay in the approval queue until verified."
              />
              <LiquidGlassSwitch
                checked={enableQrMenus}
                onChange={setEnableQrMenus}
                label="Enable contactless QR menus across all venues"
                description="Automatically activate table QR ordering portals for approved restaurants."
              />
            </div>
            <LiquidGlassRadio
              label="Partner Onboarding Verification Policy"
              value={approvalPolicy}
              onChange={setApprovalPolicy}
              direction="column"
              options={[
                {
                  value: 'manual',
                  label: 'Manual Curated Review',
                  description: 'Inspect dining photography, FSSAI license, and menu pricing before publishing.',
                },
                {
                  value: 'fast-track',
                  label: 'Fast-Track Hospitality Groups',
                  description: 'Auto-approve additional locations from verified enterprise owners.',
                },
                {
                  value: 'strict',
                  label: 'Strict Two-Step Compliance Audit',
                  description: 'Require secondary sign-off before enabling live table bookings.',
                },
              ]}
            />
            <CrystalPrimaryButton
              onClick={async () => {
                if (!demoAllowed && isSupabaseConfigured && supabase) {
                  await dynamicBackendSync.upsertPlatformSetting(
                    'governance_config',
                    { requireApproval, enableQrMenus, approvalPolicy },
                    user?.id
                  );
                  await dynamicBackendSync.insertAuditLog({
                    actor_id: user?.id ?? null,
                    action: 'admin.governance_updated',
                    entity_type: 'platform_settings',
                    entity_id: 'governance_config',
                    metadata: { requireApproval, enableQrMenus, approvalPolicy },
                  });
                  await loadAdminSupabase();
                  toast({
                    title: 'Governance settings saved to Supabase',
                    description: 'Stored in platform_settings and logged in audit_logs.',
                    variant: 'success',
                  });
                  return;
                }
                toast({ title: 'Governance preferences saved (Preview)', variant: 'success' });
              }}
            >
              Save Configuration
            </CrystalPrimaryButton>
          </GlassCard>

          {/* 5-Tier Illustrative RESTORA Membership Configuration */}
          <AdminMembershipConfigPanel />
        </div>
      )}

      {/* Inspect Modal */}
      <GlassModal
        open={Boolean(inspectVenue)}
        onClose={() => setInspectVenue(null)}
        title={inspectVenue?.name ?? ''}
        subtitle={`${inspectVenue?.cuisine ?? ''} · ${inspectVenue?.city ?? ''}`}
      >
        {inspectVenue && (
          <div className="space-y-4 text-xs">
            {inspectVenue.cover_image_url && (
              <img
                src={inspectVenue.cover_image_url}
                alt={inspectVenue.name}
                className="w-full aspect-[16/9] object-cover rounded-2xl"
              />
            )}
            <p className="text-[var(--role-text-muted)] leading-relaxed">{inspectVenue.description}</p>
            <p className="font-semibold">Address: {inspectVenue.address}</p>
            <p className="font-semibold">Contact: {inspectVenue.phone} · {inspectVenue.email}</p>
          </div>
        )}
      </GlassModal>
    </RoleShellLayout>
  );
};
