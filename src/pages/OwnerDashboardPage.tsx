import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Box,
  Building2,
  CalendarCheck,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  Leaf,
  Map,
  MessageSquare,
  Package,
  PartyPopper,
  Plus,
  QrCode,
  Receipt,
  Scale,
  Settings,
  ShieldAlert,
  Sparkles,
  Tag,
  UserCheck,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassDatePicker,
  LiquidGlassRadio,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
  LiquidGlassSwitch,
  LiquidGlassTabs,
} from '../components/crystal';
import { NightModeCard } from '../components/crystal/NightModeCard';
import { BusinessIntelligenceCenter } from '../components/analytics/BusinessIntelligenceCenter';
import { OwnerAccountsPortal } from '../components/billing/OwnerAccountsPortal';
import { SHOWCASE_DEFAULT_RESTAURANT_ID } from '../services/gst/gstShowcaseData';
import { DemandForecastAndMenuIntel } from '../components/operations/DemandForecastAndMenuIntel';
import { EventManagementPanel } from '../components/operations/EventManagementPanel';
import { IncidentAndActivityCenter } from '../components/operations/IncidentAndActivityCenter';
import { InventoryManager } from '../components/operations/InventoryManager';
import { MultiBranchControlCenter } from '../components/operations/MultiBranchControlCenter';
import { OffersManagementPanel } from '../components/operations/OfferAndSupplierPanels';
import { OwnerCommandOverview } from '../components/operations/OwnerCommandOverview';
import { OwnerPaymentsDashboard } from '../components/operations/OwnerPaymentsDashboard';
import { OwnerReviewsPanel } from '../components/operations/OwnerReviewsPanel';
import { OwnerVirtualStudio } from '../components/operations/OwnerVirtualStudio';
import { QrManagerPanel } from '../components/operations/QrManagerPanel';
import { SmartBillingCenter } from '../components/operations/SmartBillingCenter';
import { StaffCommandCenter } from '../components/operations/StaffCommandCenter';
import { SustainabilityWasteTracker } from '../components/operations/SustainabilityWasteTracker';
import { WaitlistManagementPanel } from '../components/operations/WaitlistManagementPanel';
import { FloorPlanCanvas } from '../components/tables/FloorPlanCanvas';
import { isDemoModeEnabled } from '../config/environment';
import { useToast } from '../components/ui';
import {
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
  DEMO_STAFF,
  formatINR,
  type FloorTableCategory,
  type FloorTableStatus,
} from '../data/indianDemoData';
import { useAuth } from '../hooks/useAuth';
import { useCustomerPayments } from '../hooks/useCustomerPayments';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../hooks/useRestoraEcosystem';
import { RoleShellLayout, type RoleNavItem } from '../layouts/RoleShellLayout';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import { FLOOR_STATUS_LABELS, TABLE_CATEGORY_LABELS } from '../lib/tableGeometry';
import { livePlatformService, type LiveHolidayRow } from '../services/livePlatformService';
import { portalService } from '../services/portalService';
import { qrMenuService } from '../services/qrMenuService';
import { uploadRestaurantImage } from '../services/storageService';
import type { MenuItem, Restaurant } from '../types';
import { KitchenOrders } from './staff/KitchenOrders';
import { OrdersManagement } from './owner/OrdersManagement';

export const OwnerDashboardPage: React.FC = () => {
  const { pathname } = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const {
    bookings: reservations,
    tables,
    orders,
    updateBookingStatus,
    updateTableStatus,
    updateTableCategory,
    moveTablePosition,
    rotateTableQr,
    assignTableWaiter,
  } = useOrderTracking();

  const { waitlistEntries, eventBookings, inventoryItems } = useRestoraEcosystem();
  const { branches, incidents } = useRestora3Ecosystem();
  const { payments } = useCustomerPayments();
  const openIncidentCount = incidents.filter((i) => i.status !== 'resolved').length;

  const [selectedTableId, setSelectedTableId] = useState<string | null>(tables[0]?.id ?? null);
  const [ownerRestaurants, setOwnerRestaurants] = useState<Restaurant[]>([]);
  const [activeRestaurantId, setActiveRestaurantId] = useState<string | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => (demoAllowed ? DEMO_MENU_ITEMS : []));
  const [categories, setCategories] = useState(() => (demoAllowed ? DEMO_MENU_CATEGORIES : []));
  const [staff, setStaff] = useState(() => (demoAllowed ? DEMO_STAFF : []));
  const [holidays, setHolidays] = useState<LiveHolidayRow[]>([]);
  const [venueName, setVenueName] = useState(() =>
    demoAllowed ? 'Surya Mahal Lake Courtyard' : ''
  );
  const [venuePhone, setVenuePhone] = useState(() =>
    demoAllowed ? '+91 294 242 8810' : ''
  );
  const [venueOpenTime, setVenueOpenTime] = useState('12:00');
  const [venueCloseTime, setVenueCloseTime] = useState('23:30');
  const [gstin, setGstin] = useState('');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayTitle, setNewHolidayTitle] = useState('');

  const ownerChannelSuffix = useId().replace(/:/g, '');

  const loadOwnerSupabase = useCallback(async () => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return;

    const { data: owned } = await portalService.getOwnerRestaurants(user.id);
    setOwnerRestaurants(owned);

    if (owned.length === 0) {
      setActiveRestaurantId(null);
      setCategories([]);
      setMenuItems([]);
      setHolidays([]);
      setStaff([]);
      return;
    }

    const selectedOwned =
      owned.find((r) => r.id === activeRestaurantId) ?? owned[0];
    const targetId = selectedOwned.id;
    if (targetId !== activeRestaurantId) {
      setActiveRestaurantId(targetId);
    }
    setVenueName(selectedOwned.name ?? '');
    setVenuePhone(selectedOwned.phone ?? '');
    setAcceptOnlineBookings(selectedOwned.is_accepting_reservations ?? true);
    setDefaultDuration(String(selectedOwned.default_booking_duration_minutes ?? 90));
    const rawVenue = selectedOwned as unknown as {
      gstin?: string | null;
      fssai_license?: string | null;
    };
    setGstin(rawVenue.gstin ?? '');
    setFssaiNumber(rawVenue.fssai_license ?? '');

    const [menuRes, staffRes, holidayRows, hoursRes] = await Promise.all([
      portalService.getRestaurantMenu(targetId),
      portalService.getRestaurantStaff(targetId),
      livePlatformService.fetchRestaurantHolidays(targetId),
      portalService.getOperatingHours(targetId),
    ]);
    const firstOpenDay = hoursRes.data.find((h) => !h.is_closed);
    if (firstOpenDay) {
      setVenueOpenTime(firstOpenDay.open_time.slice(0, 5));
      setVenueCloseTime(firstOpenDay.close_time.slice(0, 5));
    }
    setCategories(menuRes.categories);
    setMenuItems(menuRes.items);
    setHolidays(holidayRows);
    setStaff(
      staffRes.data.map((s) => ({
        id: s.id,
        fullName: s.profile?.full_name ?? 'Staff Specialist',
        email: s.profile?.email ?? '',
        role:
          s.staff_role === 'kitchen'
            ? 'kitchen'
            : s.staff_role === 'host'
            ? 'host'
            : 'waiter',
        shift: s.is_active ? 'Active Shift' : 'Inactive',
        phone: s.profile?.phone ?? '',
        assignedTables: [],
        isActive: s.is_active,
      }))
    );
  }, [activeRestaurantId, demoAllowed, user?.id]);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return undefined;
    void loadOwnerSupabase();

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-owner-portal-${user.id}-${ownerChannelSuffix}`,
      tables: [
        { table: 'restaurants' },
        { table: 'menu_categories' },
        { table: 'menu_items' },
        { table: 'restaurant_staff' },
        { table: 'restaurant_memberships' },
        { table: 'restaurant_holidays' },
        { table: 'restaurant_operating_hours' },
        { table: 'restaurant_tables' },
        { table: 'qr_codes' },
      ],
      onSync: () => {
        void loadOwnerSupabase();
      },
    });
  }, [demoAllowed, loadOwnerSupabase, ownerChannelSuffix, user?.id]);

  // Add / Edit dish modal state
  const [addDishOpen, setAddDishOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [newDishName, setNewDishName] = useState('');
  const [newDishDescription, setNewDishDescription] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('650');
  const [newDishCategory, setNewDishCategory] = useState(DEMO_MENU_CATEGORIES[0]?.id ?? 'cat-mains');
  const [newDishDietary, setNewDishDietary] = useState<'veg' | 'vegan' | 'non_veg'>('veg');
  const [newDishImageUrl, setNewDishImageUrl] = useState('');
  const [uploadingDishImage, setUploadingDishImage] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addTableOpen, setAddTableOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('T01');
  const [newTableSection, setNewTableSection] = useState<'AC Hall' | 'Courtyard' | 'Garden' | 'Rooftop'>('AC Hall');
  const [newTableCapacity, setNewTableCapacity] = useState('4');

  // Liquid Crystal filter & settings states
  const [resStatusFilter, setResStatusFilter] = useState<string>('all');
  const [resDateFilter, setResDateFilter] = useState<string>('');
  const [acceptOnlineBookings, setAcceptOnlineBookings] = useState(true);
  const [enableQrOrdering, setEnableQrOrdering] = useState(true);
  const [defaultDuration, setDefaultDuration] = useState('90');

  const activeWaitlistCount = waitlistEntries.filter(
    (w) => w.status === 'joined' || w.status === 'waiting' || w.status === 'almost_ready'
  ).length;
  const lowInventoryCount = inventoryItems.filter(
    (i) => i.status === 'low_stock' || i.status === 'out_of_stock'
  ).length;

  const navItems: RoleNavItem[] = [
    { label: 'Overview', to: '/owner/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { label: 'Multi-Branch Control', to: '/owner/branches', icon: <Building2 className="h-4 w-4" />, badge: branches.length },
    { label: 'Reservations', to: '/owner/reservations', icon: <CalendarCheck className="h-4 w-4" />, badge: reservations.length },
    { label: 'Waitlist Queue', to: '/owner/waitlist', icon: <Clock className="h-4 w-4" />, badge: activeWaitlistCount || undefined },
    { label: 'Private Events', to: '/owner/events', icon: <PartyPopper className="h-4 w-4" />, badge: eventBookings.length },
    { label: 'Table Management', to: '/owner/tables', icon: <Utensils className="h-4 w-4" />, badge: tables.length },
    { label: 'Floor Plan', to: '/owner/floor-plan', icon: <Map className="h-4 w-4" /> },
    { label: 'Virtual 3D Studio', to: '/owner/virtual-studio', icon: <Box className="h-4 w-4" /> },
    { label: 'QR Code Manager', to: '/owner/qr-manager', icon: <QrCode className="h-4 w-4" /> },
    { label: 'Digital Menu', to: '/owner/menu', icon: <BookOpen className="h-4 w-4" />, badge: menuItems.length },
    { label: 'Food Categories', to: '/owner/categories', icon: <FolderKanban className="h-4 w-4" /> },
    { label: 'Smart Inventory', to: '/owner/inventory', icon: <Package className="h-4 w-4" />, badge: lowInventoryCount || undefined },
    { label: 'Orders', to: '/owner/orders', icon: <ClipboardList className="h-4 w-4" />, badge: orders.length },
    { label: 'Kitchen Display (KDS)', to: '/owner/kitchen', icon: <ChefHat className="h-4 w-4" /> },
    { label: 'Payments', to: '/owner/payments', icon: <CreditCard className="h-4 w-4" />, badge: payments.length },
    { label: 'Accounts & Billing', to: '/owner/accounts', icon: <Scale className="h-4 w-4" /> },
    { label: 'Smart Billing', to: '/owner/billing', icon: <Receipt className="h-4 w-4" /> },
    { label: 'Offers & Promos', to: '/owner/offers', icon: <Tag className="h-4 w-4" /> },
    { label: 'Staff Command', to: '/owner/staff', icon: <Users className="h-4 w-4" /> },
    { label: 'Waiter Assignments', to: '/owner/waiter-assignments', icon: <UserCheck className="h-4 w-4" /> },
    { label: 'Demand Forecast', to: '/owner/forecast', icon: <Sparkles className="h-4 w-4" /> },
    { label: 'Sustainability', to: '/owner/sustainability', icon: <Leaf className="h-4 w-4" /> },
    { label: 'Incidents & Log', to: '/owner/incidents', icon: <ShieldAlert className="h-4 w-4" />, badge: openIncidentCount || undefined },
    { label: 'BI Analytics', to: '/owner/analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { label: 'Reviews', to: '/owner/reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { label: 'Settings', to: '/owner/settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const section = useMemo(() => {
    if (pathname.startsWith('/owner/branches')) return 'branches';
    if (pathname.startsWith('/owner/reservations')) return 'reservations';
    if (pathname.startsWith('/owner/waitlist')) return 'waitlist';
    if (pathname.startsWith('/owner/events')) return 'events';
    if (pathname.startsWith('/owner/tables')) return 'tables';
    if (pathname.startsWith('/owner/floor-plan')) return 'floor-plan';
    if (pathname.startsWith('/owner/virtual-studio')) return 'virtual-studio';
    if (pathname.startsWith('/owner/qr-manager')) return 'qr-manager';
    if (pathname.startsWith('/owner/menu')) return 'menu';
    if (pathname.startsWith('/owner/categories')) return 'categories';
    if (pathname.startsWith('/owner/inventory')) return 'inventory';
    if (pathname.startsWith('/owner/orders')) return 'orders';
    if (pathname.startsWith('/owner/kitchen')) return 'kitchen';
    if (pathname.startsWith('/owner/payments')) return 'payments';
    if (pathname.startsWith('/owner/accounts') || pathname.startsWith('/owner/gst-reports')) return 'accounts';
    if (pathname.startsWith('/owner/billing')) return 'billing';
    if (pathname.startsWith('/owner/offers')) return 'offers';
    if (pathname.startsWith('/owner/staff')) return 'staff';
    if (pathname.startsWith('/owner/waiter-assignments')) return 'waiter-assignments';
    if (pathname.startsWith('/owner/forecast')) return 'forecast';
    if (pathname.startsWith('/owner/sustainability')) return 'sustainability';
    if (pathname.startsWith('/owner/incidents')) return 'incidents';
    if (pathname.startsWith('/owner/analytics')) return 'analytics';
    if (pathname.startsWith('/owner/reviews')) return 'reviews';
    if (pathname.startsWith('/owner/settings')) return 'settings';
    return 'overview';
  }, [pathname]);

  const handleMoveTable = (tableId: string, x: number, y: number) => {
    moveTablePosition(tableId, x, y);
  };

  const handleStatusChange = async (tableId: string, status: FloorTableStatus) => {
    if (!demoAllowed && isSupabaseConfigured && supabase) {
      const dbStatus =
        status === 'unavailable' || status === 'cleaning'
          ? 'inactive'
          : status;
      const res = await portalService.updateTableStatus(tableId, dbStatus);
      if (res.error) {
        toast({ title: 'Could not update table status', description: res.error, variant: 'error' });
        return;
      }
    }
    updateTableStatus(tableId, status);
    toast({ title: `Table marked ${FLOOR_STATUS_LABELS[status]}`, variant: 'info' });
  };

  const handleCategoryChange = (tableId: string, category: FloorTableCategory) => {
    updateTableCategory(tableId, category);
    toast({ title: `Table category updated to ${TABLE_CATEGORY_LABELS[category]}`, variant: 'info' });
  };

  const handleRotateQr = async (tableId: string) => {
    if (!demoAllowed && isSupabaseConfigured && supabase) {
      const res = await qrMenuService.generateTableQrToken(tableId);
      if (res.error) {
        toast({ title: 'Could not regenerate QR token', description: res.error, variant: 'error' });
        return;
      }
      toast({ title: 'QR token regenerated', description: 'Table QR URL updated in Supabase.', variant: 'success' });
    } else {
      toast({ title: 'QR token regenerated (Preview)', variant: 'success' });
    }
    rotateTableQr(tableId);
  };

  const handleAssignWaiter = async (tableId: string, waiterName: string) => {
    if (!demoAllowed && isSupabaseConfigured && supabase) {
      const staffMember = staff.find((s) => s.fullName === waiterName);
      if (staffMember) {
        const res = await portalService.assignWaiterToTable(tableId, staffMember.id, waiterName);
        if (res.error) {
          toast({ title: 'Could not assign waiter', description: res.error, variant: 'error' });
          return;
        }
      }
    }
    assignTableWaiter(tableId, waiterName);
    toast({ title: `Assigned ${waiterName}`, variant: 'success' });
  };

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    const priceInr = Math.max(100, Number(newDishPrice) || 500);
    const targetRestId = activeRestaurantId || ownerRestaurants[0]?.id;

    if (!demoAllowed && isSupabaseConfigured && supabase && targetRestId) {
      const { error } = await portalService.upsertMenuItem(targetRestId, {
        ...(editingDishId ? { id: editingDishId } : {}),
        category_id: newDishCategory || '',
        name: newDishName.trim(),
        description: newDishDescription.trim() || 'Prepared fresh in house.',
        price_cents: priceInr * 100,
        dietary: newDishDietary,
        is_available: true,
        image_url: newDishImageUrl.trim() || null,
      });
      if (error) {
        toast({ title: 'Could not save dish in Supabase', description: error, variant: 'error' });
        return;
      }
      const refreshed = await portalService.getRestaurantMenu(targetRestId);
      setMenuItems(refreshed.items);
      setEditingDishId(null);
      setNewDishName('');
      setNewDishDescription('');
      setNewDishImageUrl('');
      setAddDishOpen(false);
      toast({ title: editingDishId ? 'Dish updated in Supabase' : 'Dish saved to Supabase Menu', variant: 'success' });
      return;
    }

    if (editingDishId) {
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === editingDishId
            ? {
                ...m,
                name: newDishName.trim(),
                description: newDishDescription.trim() || m.description,
                price_cents: priceInr * 100,
                category_id: newDishCategory || m.category_id,
                dietary: newDishDietary,
                image_url: newDishImageUrl.trim() || m.image_url,
              }
            : m
        )
      );
      setEditingDishId(null);
      setNewDishName('');
      setNewDishDescription('');
      setNewDishImageUrl('');
      setAddDishOpen(false);
      toast({ title: 'Dish updated in Digital Menu', variant: 'success' });
      return;
    }

    const created: MenuItem = {
      id: `dish-${Date.now()}`,
      restaurant_id: targetRestId || 'demo-rest-surya-mahal',
      category_id: newDishCategory || categories[0]?.id || 'cat-mains',
      name: newDishName.trim(),
      description: newDishDescription.trim() || 'Chef seasonal addition created in the owner portal.',
      price_cents: priceInr * 100,
      currency: 'INR',
      image_url: newDishImageUrl.trim() || null,
      dietary: newDishDietary,
      allergens: [],
      is_available: true,
      is_featured: true,
      sort_order: menuItems.length + 1,
    };
    setMenuItems((prev) => [created, ...prev]);
    setNewDishName('');
    setNewDishDescription('');
    setNewDishImageUrl('');
    setAddDishOpen(false);
    toast({ title: 'Dish added to Digital Menu', variant: 'success' });
  };

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (resStatusFilter !== 'all' && r.status !== resStatusFilter) return false;
      if (resDateFilter && r.date !== resDateFilter) return false;
      return true;
    });
  }, [resDateFilter, resStatusFilter, reservations]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const targetRestId = activeRestaurantId || ownerRestaurants[0]?.id;
    if (!demoAllowed && isSupabaseConfigured && supabase && targetRestId) {
      const res = await portalService.createMenuCategory(targetRestId, {
        name: newCategoryName.trim(),
        description: 'Created from Owner Command Centre',
        sort_order: categories.length + 1,
      });
      if (res.error) {
        toast({ title: 'Could not create category', description: res.error, variant: 'error' });
        return;
      }
      const refreshed = await portalService.getRestaurantMenu(targetRestId);
      setCategories(refreshed.categories);
      setNewCategoryName('');
      toast({ title: 'Category saved in Supabase', variant: 'success' });
      return;
    }

    setCategories((prev) => [
      ...prev,
      {
        id: `cat-${Date.now()}`,
        restaurant_id: targetRestId || 'demo-rest-surya-mahal',
        name: newCategoryName.trim(),
        description: 'Custom menu section',
        sort_order: prev.length + 1,
        is_active: true,
      },
    ]);
    setNewCategoryName('');
    toast({ title: 'Category created', variant: 'success' });
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim()) return;
    const targetRestId = activeRestaurantId || ownerRestaurants[0]?.id;
    if (!targetRestId) {
      toast({
        title: 'Register a restaurant first',
        description: 'Create your venue profile before adding dining tables.',
        variant: 'info',
      });
      return;
    }
    if (!demoAllowed && isSupabaseConfigured && supabase) {
      const cap = Math.max(1, Number(newTableCapacity) || 4);
      const res = await portalService.upsertTable(targetRestId, {
        table_number: newTableNumber.trim().toUpperCase(),
        label: `Table ${newTableNumber.trim().toUpperCase()}`,
        section: newTableSection,
        capacity: cap,
        min_party_size: 1,
        status: 'available',
      });
      if (res.error) {
        toast({ title: 'Could not save table in Supabase', description: res.error, variant: 'error' });
        return;
      }
      setAddTableOpen(false);
      toast({ title: `Table ${newTableNumber.trim().toUpperCase()} saved to Supabase`, variant: 'success' });
    }
  };

  return (
    <RoleShellLayout
      roleTheme="owner"
      portalName={
        ownerRestaurants[0]?.name ||
        (demoAllowed ? 'Surya Mahal Lake Courtyard' : 'Owner Command Centre')
      }
      roleLabel="Restaurant Owner"
      welcomeTitle="Restaurant Operations Suite"
      welcomeSubtitle="Orchestrate live floor seating, reservations, QR table menus, kitchen orders, and revenue intelligence."
      navItems={navItems}
    >
      {!demoAllowed && ownerRestaurants.length === 0 && (
        <GlassCard variant="lavender" className="mb-6 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              No Restaurant Registered Under This Owner Account Yet
            </p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Submit your venue details to unlock live table creation, menu catalogs, QR menus, and reservations in Supabase.
            </p>
          </div>
          <CrystalPrimaryButton size="sm" onClick={() => (window.location.href = '/signup/restaurant')}>
            Register Restaurant
          </CrystalPrimaryButton>
        </GlassCard>
      )}
      {/* OVERVIEW — UNIFIED OWNER COMMAND CENTER */}
      {section === 'overview' && <OwnerCommandOverview />}

      {/* RESERVATIONS */}
      {section === 'reservations' && (
        <GlassCard variant="strong" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Reservations Ledger</h2>
              <p className="text-xs text-[var(--role-text-muted)]">
                Showing {filteredReservations.length} of {reservations.length} bookings
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-48">
                <LiquidGlassDatePicker
                  ariaLabel="Filter reservations by date"
                  size="sm"
                  compact
                  placeholder="All dates"
                  value={resDateFilter}
                  onChange={setResDateFilter}
                />
              </div>
              {resDateFilter && (
                <LiquidGlassSelectionChip
                  label={resDateFilter}
                  selected
                  onRemove={() => setResDateFilter('')}
                />
              )}
            </div>
          </div>

          <LiquidGlassTabs
            layoutGroupId="owner-reservation-status-tabs"
            size="sm"
            activeId={resStatusFilter}
            onChange={setResStatusFilter}
            tabs={[
              { id: 'all', label: 'All', count: reservations.length },
              {
                id: 'pending',
                label: 'Pending',
                count: reservations.filter((r) => r.status === 'pending').length,
              },
              {
                id: 'confirmed',
                label: 'Confirmed',
                count: reservations.filter((r) => r.status === 'confirmed').length,
              },
              {
                id: 'completed',
                label: 'Completed',
                count: reservations.filter((r) => r.status === 'completed').length,
              },
              {
                id: 'cancelled',
                label: 'Cancelled',
                count: reservations.filter((r) => r.status === 'cancelled').length,
              },
            ]}
          />

          {filteredReservations.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#E6E0F0]/50 dark:bg-white/5 text-center space-y-2">
              <p className="text-sm font-bold">No reservations match the current filter</p>
              <CrystalSecondaryButton
                size="sm"
                onClick={() => {
                  setResStatusFilter('all');
                  setResDateFilter('');
                }}
              >
                Reset Filters
              </CrystalSecondaryButton>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReservations.map((res) => (
                <div
                  key={res.id}
                  className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {res.bookingCode} · Table {res.tableNumber} ({res.section})
                    </p>
                    <p className="text-sm font-extrabold">{res.guestName}</p>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      {res.date} at {res.time} · {res.partySize} guests · {res.guestPhone}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold capitalize">
                      {res.status}
                    </span>
                    {res.status === 'pending' && (
                      <CrystalPrimaryButton
                        size="sm"
                        onClick={async () => {
                          if (!demoAllowed && isSupabaseConfigured && supabase) {
                            const r = await portalService.updateReservationStatus(res.id, 'confirmed');
                            if (r.error) {
                              toast({ title: 'Update failed', description: r.error, variant: 'error' });
                              return;
                            }
                          }
                          updateBookingStatus(res.id, 'confirmed');
                          toast({ title: 'Reservation confirmed', variant: 'success' });
                        }}
                      >
                        Confirm
                      </CrystalPrimaryButton>
                    )}
                    {res.status === 'confirmed' && (
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={async () => {
                          if (!demoAllowed && isSupabaseConfigured && supabase) {
                            const r = await portalService.updateReservationStatus(res.id, 'completed');
                            if (r.error) {
                              toast({ title: 'Update failed', description: r.error, variant: 'error' });
                              return;
                            }
                          }
                          updateBookingStatus(res.id, 'completed');
                          toast({ title: 'Reservation completed', variant: 'info' });
                        }}
                      >
                        Complete
                      </CrystalSecondaryButton>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* TABLE MANAGEMENT */}
      {section === 'tables' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Dining Tables</h2>
              <p className="text-xs text-[var(--role-text-muted)]">
                Create and manage physical table numbers linked to reservations and QR menus.
              </p>
            </div>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setAddTableOpen(true)}
            >
              Add Table
            </CrystalPrimaryButton>
          </div>
          {tables.length === 0 ? (
            <GlassCard className="p-8 text-center text-xs text-[var(--role-text-muted)]">
              No tables configured yet. Click Add Table to create your first dining table in Supabase.
            </GlassCard>
          ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tables.map((t) => (
            <GlassCard key={t.id} variant="strong" className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">{t.section}</span>
                <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-bold">
                  {FLOOR_STATUS_LABELS[t.status]}
                </span>
              </div>
              <h3 className="text-base font-extrabold">
                {t.tableNumber} · {t.name}
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                {t.capacity} seats · {TABLE_CATEGORY_LABELS[t.tableCategory]}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(['available', 'reserved', 'occupied', 'cleaning', 'unavailable'] as FloorTableStatus[]).map((st) => (
                  <LiquidGlassSelectionChip
                    key={st}
                    label={FLOOR_STATUS_LABELS[st]}
                    selected={t.status === st}
                    onClick={() => handleStatusChange(t.id, st)}
                    className="!h-7 !px-2.5 !text-[11px]"
                  />
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
          )}
        </div>
      )}

      {/* FLOOR PLAN */}
      {section === 'floor-plan' && (
        <GlassCard variant="strong" className="p-6 space-y-4">
          <div>
            <h2 className="text-lg font-extrabold">Interactive Architectural 2D &amp; 3D Floor Plan</h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Drag tables in 2D mode (20px grid snap), inspect assigned reservations &amp; active orders, or configure categories and mock table availability.
            </p>
          </div>
          <FloorPlanCanvas
            tables={tables}
            mode="owner"
            selectedTableId={selectedTableId}
            editable
            reservations={reservations}
            orders={orders}
            onSelectTable={(t) => setSelectedTableId(t.id)}
            onMoveTable={handleMoveTable}
            onStatusChange={handleStatusChange}
            onCategoryChange={handleCategoryChange}
          />
        </GlassCard>
      )}

      {/* VIRTUAL 3D ENVIRONMENT STUDIO */}
      {section === 'virtual-studio' && <OwnerVirtualStudio />}

      {/* QR CODE MANAGER */}
      {section === 'qr-manager' && (
        <QrManagerPanel mode="owner" defaultRestaurantId={activeRestaurantId ?? undefined} />
      )}

      {/* DIGITAL MENU */}
      {section === 'menu' && (
        <GlassCard variant="strong" className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Digital Menu Catalog</h2>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setAddDishOpen(true)}
            >
              Add Dish
            </CrystalPrimaryButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-xl object-cover shrink-0 border border-[#6F4E37]/15"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate">{item.name}</p>
                    <p className="text-xs text-[var(--role-text-muted)] truncate">{item.description}</p>
                    <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] mt-1 tabular-nums">
                      {formatINR(item.price_cents / 100)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] font-bold text-[var(--role-text-muted)]">
                    {item.is_available ? 'Available' : 'Sold Out'}
                  </span>
                  <LiquidGlassSwitch
                    checked={item.is_available}
                    onChange={async (next) => {
                      if (!demoAllowed && isSupabaseConfigured && supabase) {
                        const res = await portalService.toggleMenuItemAvailability(item.id, next);
                        if (res.error) {
                          toast({ title: 'Could not update availability', description: res.error, variant: 'error' });
                          return;
                        }
                      }
                      setMenuItems((prev) =>
                        prev.map((m) => (m.id === item.id ? { ...m, is_available: next } : m))
                      );
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDishId(item.id);
                      setNewDishName(item.name);
                      setNewDishDescription(item.description ?? '');
                      setNewDishPrice(String(Math.round(item.price_cents / 100)));
                      setNewDishCategory(item.category_id);
                      setNewDishDietary(item.dietary);
                      setNewDishImageUrl(item.image_url ?? '');
                      setAddDishOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-xl border border-[#6F4E37]/20 text-[11px] font-bold hover:bg-[#E6E0F0]/50 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* FOOD CATEGORIES */}
      {section === 'categories' && (
        <GlassCard variant="strong" className="p-6 space-y-5">
          <form onSubmit={handleAddCategory} className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[220px]">
              <GlassInput
                label="New Category Name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. Seasonal Tasting Plates"
              />
            </div>
            <CrystalPrimaryButton type="submit" size="md">
              Add Category
            </CrystalPrimaryButton>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 rounded-2xl bg-[#E6E0F0]/60 dark:bg-white/6 border border-[#6F4E37]/12"
              >
                <h3 className="text-sm font-extrabold">{cat.name}</h3>
                <p className="text-xs text-[var(--role-text-muted)] mt-0.5">{cat.description}</p>
                <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] mt-2">
                  {menuItems.filter((i) => i.category_id === cat.id).length} dishes linked
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* WAITLIST QUEUE */}
      {section === 'waitlist' && <WaitlistManagementPanel />}

      {/* PRIVATE EVENTS */}
      {section === 'events' && <EventManagementPanel />}

      {/* SMART INVENTORY */}
      {section === 'inventory' && <InventoryManager />}

      {/* ORDERS (Dedicated Owner Orders Management Module) */}
      {section === 'orders' && <OrdersManagement />}

      {/* KITCHEN DISPLAY SYSTEM (OWNER ACCESS) */}
      {section === 'kitchen' && <KitchenOrders />}

      {/* PAYMENTS ANALYTICS & DEMO REFUND DASHBOARD */}
      {section === 'payments' && <OwnerPaymentsDashboard />}

      {/* ACCOUNTS, INDIAN GST BILLING & LEDGERS */}
      {section === 'accounts' && (
        <OwnerAccountsPortal
          restaurantId={activeRestaurantId || SHOWCASE_DEFAULT_RESTAURANT_ID}
          restaurantName={venueName || ownerRestaurants[0]?.name || 'Coromandel Spice Salon'}
        />
      )}

      {/* SMART BILLING & SPLIT PAYMENTS */}
      {section === 'billing' && <SmartBillingCenter />}

      {/* STAFF COMMAND CENTER */}
      {section === 'staff' && <StaffCommandCenter mode="owner" />}

      {/* WAITER ASSIGNMENTS */}
      {section === 'waiter-assignments' && (
        <GlassCard variant="strong" className="p-6 space-y-4">
          <div>
            <h2 className="text-lg font-extrabold">Waiter-to-Table Assignments</h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Assign floor captains and service specialists across dining zones.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tables.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate">
                    {t.tableNumber} · {t.name}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {t.section} · {t.capacity} seats
                  </p>
                </div>
                <div className="w-44 shrink-0">
                  <LiquidGlassSelect
                    ariaLabel={`Assign waiter for ${t.tableNumber}`}
                    size="sm"
                    panelWidth={220}
                    value={t.assignedWaiter}
                    onChange={(waiter) => handleAssignWaiter(t.id, waiter)}
                    options={staff
                      .filter((s) => s.role !== 'kitchen')
                      .map((s) => ({
                        value: s.fullName,
                        label: s.fullName,
                        description: s.shift,
                        badge: s.role,
                      }))}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* MULTI-BRANCH CONTROL */}
      {section === 'branches' && <MultiBranchControlCenter mode="owner" />}

      {/* DEMAND FORECAST & MENU PERFORMANCE */}
      {section === 'forecast' && <BusinessIntelligenceCenter scope="owner" defaultTab="forecast" />}

      {/* FOOD WASTE & SUSTAINABILITY */}
      {section === 'sustainability' && <SustainabilityWasteTracker />}

      {/* INCIDENTS & UNIFIED TIMELINE */}
      {section === 'incidents' && <IncidentAndActivityCenter portalContext="owner" />}

      {/* OFFERS & PROMOTIONS */}
      {section === 'offers' && <OffersManagementPanel scopeLabel="Venue Dining Privileges" />}

      {/* BI ANALYTICS (RESTORA INSIGHTS) */}
      {section === 'analytics' && <BusinessIntelligenceCenter scope="owner" defaultTab="overview" />}

      {/* VERIFIED REVIEWS */}
      {section === 'reviews' && <OwnerReviewsPanel />}

      {/* SETTINGS */}
      {section === 'settings' && (
        <div className="space-y-5 max-w-2xl">
          <NightModeCard />
          <GlassCard variant="strong" className="p-6 space-y-5">
            <h2 className="text-lg font-extrabold">Restaurant Settings</h2>
            <GlassInput
              label="Restaurant Name"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="Enter restaurant name"
            />
            <GlassInput
              label="Concierge Phone"
              value={venuePhone}
              onChange={(e) => setVenuePhone(e.target.value)}
              placeholder="+91 ..."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <GlassInput
                label="Daily Opening Time"
                type="time"
                value={venueOpenTime}
                onChange={(e) => setVenueOpenTime(e.target.value)}
              />
              <GlassInput
                label="Daily Closing Time"
                type="time"
                value={venueCloseTime}
                onChange={(e) => setVenueCloseTime(e.target.value)}
              />
            </div>
            <div className="space-y-3 pt-1">
              <LiquidGlassSwitch
                checked={acceptOnlineBookings}
                onChange={setAcceptOnlineBookings}
                label="Accept Instant Online Reservations"
                description="Allow guests to book live floor-plan tables directly from RESTORA."
              />
              <LiquidGlassSwitch
                checked={enableQrOrdering}
                onChange={setEnableQrOrdering}
                label="Enable Contactless QR Table Ordering"
                description="Route table QR scans straight to kitchen and waiter dashboards."
              />
            </div>
            <LiquidGlassRadio
              label="Default Reservation Seating Duration"
              value={defaultDuration}
              onChange={setDefaultDuration}
              options={[
                { value: '60', label: '60 mins', description: 'Quick dining' },
                { value: '90', label: '90 mins', description: 'Standard service' },
                { value: '120', label: '120 mins', description: 'Tasting menu' },
              ]}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <GlassInput
                label="GSTIN (15-Character Indian Tax ID)"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="e.g. 33AABCU9603R1ZM"
              />
              <GlassInput
                label="FSSAI License Number (14 Digits)"
                value={fssaiNumber}
                onChange={(e) => setFssaiNumber(e.target.value)}
                placeholder="e.g. 12423008001234"
              />
            </div>

            {activeRestaurantId && (
              <div className="space-y-3 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10">
                <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Scheduled Holidays &amp; Closure Dates ({holidays.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newHolidayDate}
                    onChange={(e) => setNewHolidayDate(e.target.value)}
                    className="rounded-xl border border-[#6F4E37]/20 bg-white/80 dark:bg-white/10 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={newHolidayTitle}
                    onChange={(e) => setNewHolidayTitle(e.target.value)}
                    placeholder="Holiday reason (e.g. Diwali Maintenance)"
                    className="flex-1 min-w-[180px] rounded-xl border border-[#6F4E37]/20 bg-white/80 dark:bg-white/10 px-3 py-2 text-xs"
                  />
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={async () => {
                      if (!newHolidayDate || !newHolidayTitle.trim()) return;
                      const res = await livePlatformService.addRestaurantHoliday({
                        restaurant_id: activeRestaurantId,
                        holiday_date: newHolidayDate,
                        reason: newHolidayTitle.trim(),
                        is_closed: true,
                      });
                      if (!res.error) {
                        const rows = await livePlatformService.fetchRestaurantHolidays(activeRestaurantId);
                        setHolidays(rows);
                        setNewHolidayDate('');
                        setNewHolidayTitle('');
                        toast({ title: 'Holiday closure added', variant: 'success' });
                      }
                    }}
                  >
                    Add Holiday
                  </CrystalSecondaryButton>
                </div>
                {holidays.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {holidays.map((h) => (
                      <span
                        key={h.id}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#E6E0F0]/70 dark:bg-white/10 text-xs font-semibold"
                      >
                        {h.holiday_date} · {h.reason ?? 'Closed'}
                        <button
                          type="button"
                          onClick={async () => {
                            await livePlatformService.deleteRestaurantHoliday(h.id);
                            setHolidays((prev) => prev.filter((x) => x.id !== h.id));
                          }}
                          className="text-[#9E3A33] font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <CrystalPrimaryButton
              onClick={async () => {
                if (!demoAllowed && supabase && activeRestaurantId) {
                  const res = await portalService.updateRestaurantProfile(activeRestaurantId, {
                    ...(venueName.trim() ? { name: venueName.trim() } : {}),
                    phone: venuePhone.trim() || null,
                    is_accepting_reservations: acceptOnlineBookings,
                    default_booking_duration_minutes: Number(defaultDuration) || 90,
                  });
                  if (res.error) {
                    toast({ title: 'Could not save settings', description: res.error, variant: 'error' });
                    return;
                  }
                  const hoursSave = await portalService.saveOperatingHours(
                    activeRestaurantId,
                    [0, 1, 2, 3, 4, 5, 6].map((dow) => ({
                      day_of_week: dow,
                      open_time: venueOpenTime || '12:00',
                      close_time: venueCloseTime || '23:30',
                      is_closed: false,
                    }))
                  );
                  if (hoursSave.error) {
                    toast({ title: 'Could not update operating hours', description: hoursSave.error, variant: 'error' });
                    return;
                  }
                  await supabase
                    .from('restaurants')
                    .update({
                      gstin: gstin.trim() || null,
                      fssai_license: fssaiNumber.trim() || null,
                    })
                    .eq('id', activeRestaurantId);
                  await loadOwnerSupabase();
                  toast({
                    title: 'Venue profile, operating hours & tax IDs saved',
                    description: 'Synced across Supabase and customer discovery.',
                    variant: 'success',
                  });
                  return;
                }
                toast({ title: 'Venue settings saved (Preview)', variant: 'success' });
              }}
            >
              Save Changes
            </CrystalPrimaryButton>
          </GlassCard>
        </div>
      )}

      {/* Add Table Modal */}
      <GlassModal
        open={addTableOpen}
        onClose={() => setAddTableOpen(false)}
        title="Add Dining Table"
        subtitle="Creates a live table entry ready for reservations and unique QR generation."
      >
        <form onSubmit={handleAddTable} className="space-y-4">
          <GlassInput
            label="Table Number (e.g. T01, A-02)"
            value={newTableNumber}
            onChange={(e) => setNewTableNumber(e.target.value)}
          />
          <GlassInput
            label="Seating Capacity"
            type="number"
            value={newTableCapacity}
            onChange={(e) => setNewTableCapacity(e.target.value)}
          />
          <LiquidGlassRadio
            label="Section"
            value={newTableSection}
            onChange={(v) => setNewTableSection(v as typeof newTableSection)}
            options={[
              { value: 'AC Hall', label: 'AC Hall' },
              { value: 'Courtyard', label: 'Courtyard' },
              { value: 'Garden', label: 'Garden' },
              { value: 'Rooftop', label: 'Rooftop' },
            ]}
          />
          <CrystalPrimaryButton type="submit" className="w-full">
            Save Table
          </CrystalPrimaryButton>
        </form>
      </GlassModal>

      {/* Add / Edit Dish Modal */}
      <GlassModal
        open={addDishOpen}
        onClose={() => {
          setAddDishOpen(false);
          setEditingDishId(null);
        }}
        title={editingDishId ? 'Edit Menu Dish' : 'Add New Dish'}
        subtitle="Publishes directly to your Supabase Digital Menu Catalogue"
      >
        <form onSubmit={handleAddDish} className="space-y-4">
          <GlassInput
            label="Dish Name"
            value={newDishName}
            onChange={(e) => setNewDishName(e.target.value)}
            placeholder="e.g. Saffron Malai Kofta"
          />
          <div>
            <label className="block text-xs font-semibold mb-1.5">Description</label>
            <textarea
              rows={2}
              value={newDishDescription}
              onChange={(e) => setNewDishDescription(e.target.value)}
              placeholder="Signature ingredients, preparation style, pairing notes..."
              className="w-full p-3 rounded-2xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/5 text-xs"
            />
          </div>
          <GlassInput
            label="Price (INR)"
            type="number"
            value={newDishPrice}
            onChange={(e) => setNewDishPrice(e.target.value)}
          />
          <LiquidGlassSelect
            label="Menu Category"
            value={newDishCategory}
            onChange={setNewDishCategory}
            options={categories.map((cat) => ({
              value: cat.id,
              label: cat.name,
              description: cat.description ?? undefined,
            }))}
          />
          <LiquidGlassRadio
            label="Dietary Classification"
            value={newDishDietary}
            onChange={(val) => setNewDishDietary(val as 'veg' | 'vegan' | 'non_veg')}
            options={[
              { value: 'veg', label: 'Vegetarian' },
              { value: 'vegan', label: 'Plant-Based' },
              { value: 'non_veg', label: 'Non-Veg' },
            ]}
          />
          <div className="space-y-2">
            <label className="block text-xs font-semibold">Dish Photograph (Supabase Storage)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const restId = activeRestaurantId || ownerRestaurants[0]?.id;
                if (!file || !restId) return;
                setUploadingDishImage(true);
                const { publicUrl, error } = await uploadRestaurantImage('menu-images', restId, file);
                setUploadingDishImage(false);
                if (error) {
                  toast({ title: 'Image upload failed', description: error, variant: 'error' });
                } else if (publicUrl) {
                  setNewDishImageUrl(publicUrl);
                  toast({ title: 'Dish photograph uploaded', variant: 'success' });
                }
              }}
              className="block w-full text-xs text-[var(--role-text-muted)]"
            />
            {uploadingDishImage && (
              <p className="text-[11px] font-semibold text-[#6F4E37]">Uploading to Supabase Storage…</p>
            )}
            {newDishImageUrl && (
              <img
                src={newDishImageUrl}
                alt="Dish preview"
                className="h-24 w-36 object-cover rounded-xl border border-[#6F4E37]/20"
              />
            )}
          </div>
          <CrystalPrimaryButton type="submit" className="w-full" disabled={uploadingDishImage}>
            {editingDishId ? 'Update Dish' : 'Save Dish'}
          </CrystalPrimaryButton>
        </form>
      </GlassModal>
    </RoleShellLayout>
  );
};
