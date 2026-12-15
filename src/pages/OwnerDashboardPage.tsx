import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  BarChart3,
  BookOpen,
  Box,
  Building2,
  CalendarCheck,
  ClipboardList,
  Clock,
  Copy,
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
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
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
import { SmartBillingCenter } from '../components/operations/SmartBillingCenter';
import { StaffCommandCenter } from '../components/operations/StaffCommandCenter';
import { SustainabilityWasteTracker } from '../components/operations/SustainabilityWasteTracker';
import { WaitlistManagementPanel } from '../components/operations/WaitlistManagementPanel';
import { FloorPlanCanvas } from '../components/tables/FloorPlanCanvas';
import { useToast } from '../components/ui';
import {
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
  DEMO_STAFF,
  formatINR,
  type FloorTableCategory,
  type FloorTableStatus,
} from '../data/indianDemoData';
import { useCustomerPayments } from '../hooks/useCustomerPayments';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../hooks/useRestoraEcosystem';
import { RoleShellLayout, type RoleNavItem } from '../layouts/RoleShellLayout';
import { FLOOR_STATUS_LABELS, TABLE_CATEGORY_LABELS } from '../lib/tableGeometry';
import type { MenuItem } from '../types';
import { OrdersManagement } from './owner/OrdersManagement';

export const OwnerDashboardPage: React.FC = () => {
  const { pathname } = useLocation();
  const { toast } = useToast();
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
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [categories, setCategories] = useState(DEMO_MENU_CATEGORIES);
  const [staff] = useState(DEMO_STAFF);

  // Add dish modal state
  const [addDishOpen, setAddDishOpen] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('650');
  const [newDishCategory, setNewDishCategory] = useState(DEMO_MENU_CATEGORIES[0]?.id ?? 'cat-mains');
  const [newDishDietary, setNewDishDietary] = useState<'veg' | 'vegan' | 'non_veg'>('veg');
  const [newCategoryName, setNewCategoryName] = useState('');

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
    { label: 'Payments', to: '/owner/payments', icon: <CreditCard className="h-4 w-4" />, badge: payments.length },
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
    if (pathname.startsWith('/owner/payments')) return 'payments';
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

  const handleStatusChange = (tableId: string, status: FloorTableStatus) => {
    updateTableStatus(tableId, status);
    toast({ title: `Table marked ${FLOOR_STATUS_LABELS[status]}`, variant: 'info' });
  };

  const handleCategoryChange = (tableId: string, category: FloorTableCategory) => {
    updateTableCategory(tableId, category);
    toast({ title: `Table category updated to ${TABLE_CATEGORY_LABELS[category]}`, variant: 'info' });
  };

  const handleRotateQr = (tableId: string) => {
    rotateTableQr(tableId);
    toast({ title: 'QR token regenerated (Preview)', variant: 'success' });
  };

  const handleAssignWaiter = (tableId: string, waiterName: string) => {
    assignTableWaiter(tableId, waiterName);
    toast({ title: `Assigned ${waiterName}`, variant: 'success' });
  };

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    const priceInr = Math.max(100, Number(newDishPrice) || 500);
    const created: MenuItem = {
      id: `dish-${Date.now()}`,
      restaurant_id: 'demo-rest-surya-mahal',
      category_id: newDishCategory || categories[0]?.id || 'cat-mains',
      name: newDishName.trim(),
      description: 'Chef seasonal addition created in the owner portal.',
      price_cents: priceInr * 100,
      currency: 'INR',
      image_url: null,
      dietary: newDishDietary,
      allergens: [],
      is_available: true,
      is_featured: true,
      sort_order: menuItems.length + 1,
    };
    setMenuItems((prev) => [created, ...prev]);
    setNewDishName('');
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

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCategories((prev) => [
      ...prev,
      {
        id: `cat-${Date.now()}`,
        restaurant_id: 'demo-rest-surya-mahal',
        name: newCategoryName.trim(),
        description: 'Custom menu section',
        sort_order: prev.length + 1,
        is_active: true,
      },
    ]);
    setNewCategoryName('');
    toast({ title: 'Category created', variant: 'success' });
  };

  return (
    <RoleShellLayout
      roleTheme="owner"
      portalName="Surya Mahal Lake Courtyard"
      roleLabel="Restaurant Owner"
      welcomeTitle="Restaurant Operations Suite"
      welcomeSubtitle="Orchestrate live floor seating, reservations, QR table menus, kitchen orders, and revenue intelligence."
      navItems={navItems}
    >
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
                        onClick={() => {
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
                        onClick={() => {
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

      {/* VIRTUAL 3D ENVIRONMENT STUDIO (RESTORA 4.0) */}
      {section === 'virtual-studio' && <OwnerVirtualStudio />}

      {/* QR CODE MANAGER */}
      {section === 'qr-manager' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tables.map((t) => {
            const url = `${window.location.origin}/menu/${t.qrToken}`;
            return (
              <GlassCard key={t.id} variant="strong" className="p-5 flex flex-col items-center text-center space-y-3">
                <div>
                  <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">{t.section}</p>
                  <h3 className="text-base font-extrabold">{t.tableNumber} · {t.name}</h3>
                </div>
                <div className="p-3 rounded-2xl bg-white border border-[#6F4E37]/15">
                  <QRCodeSVG value={url} size={128} fgColor="#3B281B" bgColor="#FFFFFF" />
                </div>
                <p className="font-mono text-[11px] text-[var(--role-text-muted)] truncate max-w-full">
                  /menu/{t.qrToken}
                </p>
                <div className="w-full grid grid-cols-2 gap-2">
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => {
                      void navigator.clipboard?.writeText(url);
                      toast({ title: `Copied QR link for ${t.tableNumber}`, variant: 'info' });
                    }}
                  >
                    Copy
                  </CrystalSecondaryButton>
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => handleRotateQr(t.id)}
                  >
                    Rotate
                  </CrystalSecondaryButton>
                </div>
                <Link
                  to={`/menu/${t.qrToken}`}
                  className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  Preview Live QR Menu →
                </Link>
              </GlassCard>
            );
          })}
        </div>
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
                    onChange={(next) =>
                      setMenuItems((prev) =>
                        prev.map((m) => (m.id === item.id ? { ...m, is_available: next } : m))
                      )
                    }
                  />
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

      {/* PAYMENTS ANALYTICS & DEMO REFUND DASHBOARD */}
      {section === 'payments' && <OwnerPaymentsDashboard />}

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
            <GlassInput label="Restaurant Name" defaultValue="Surya Mahal Lake Courtyard" />
            <GlassInput label="Concierge Phone" defaultValue="+91 294 242 8810" />
            <GlassInput label="Opening Hours" defaultValue="12:00 PM – 11:30 PM Daily" />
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
            <CrystalPrimaryButton
              onClick={() => toast({ title: 'Venue settings saved (Preview)', variant: 'success' })}
            >
              Save Changes
            </CrystalPrimaryButton>
          </GlassCard>
        </div>
      )}

      {/* Add Dish Modal */}
      <GlassModal
        open={addDishOpen}
        onClose={() => setAddDishOpen(false)}
        title="Add New Dish"
        subtitle="Creates a dish immediately in the preview Digital Menu"
      >
        <form onSubmit={handleAddDish} className="space-y-4">
          <GlassInput
            label="Dish Name"
            value={newDishName}
            onChange={(e) => setNewDishName(e.target.value)}
            placeholder="e.g. Saffron Malai Kofta"
          />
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
          <CrystalPrimaryButton type="submit" className="w-full">
            Save Dish
          </CrystalPrimaryButton>
        </form>
      </GlassModal>
    </RoleShellLayout>
  );
};
