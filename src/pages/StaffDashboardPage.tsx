import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isDemoModeEnabled } from '../config/environment';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dynamicBackendSync } from '../services/dynamicBackendSync';
import { portalService } from '../services/portalService';
import {
  Armchair,
  Bell,
  CalendarCheck,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock,
  ConciergeBell,
  History,
  LayoutDashboard,
  LayoutGrid,
  Map,
  QrCode,
  Receipt,
  ShieldAlert,
  UserRound,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassNotification,
  GlassStatCard,
  LiquidGlassSelectionChip,
  LiquidGlassSwitch,
  LiquidGlassTabs,
} from '../components/crystal';
import { NightModeCard } from '../components/crystal/NightModeCard';
import { IncidentAndActivityCenter } from '../components/operations/IncidentAndActivityCenter';
import { LiveRestaurantActivity } from '../components/operations/LiveRestaurantActivity';
import { SmartBillingCenter } from '../components/operations/SmartBillingCenter';
import { StaffCommandCenter } from '../components/operations/StaffCommandCenter';
import {
  StaffGuestArrivalDesk,
  StaffIndividualSeatBoard,
} from '../components/operations/StaffFloorSeatAndArrivalPanels';
import { WaitlistManagementPanel } from '../components/operations/WaitlistManagementPanel';
import { OrderStatusBadge } from '../components/orders/OrderStatusCard';
import { FloorPlanCanvas } from '../components/tables/FloorPlanCanvas';
import { useToast } from '../components/ui';
import {
  type DemoServiceRequest,
  type FloorTableStatus,
} from '../data/indianDemoData';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../hooks/useRestora3Ecosystem';
import { useRestoraEcosystem } from '../hooks/useRestoraEcosystem';
import { RoleShellLayout, type RoleNavItem } from '../layouts/RoleShellLayout';
import { FLOOR_STATUS_LABELS, TABLE_CATEGORY_LABELS } from '../lib/tableGeometry';
import { formatRelativeNotificationTime } from '../services/notifications/notificationService';
import { filterStaffAssignedOrders } from '../services/orders/orderService';
import type { TrackedOrderStatus } from '../types/order';
import { IncomingOrders } from './staff/IncomingOrders';
import { KitchenOrders } from './staff/KitchenOrders';

const NEXT_TRACKED_STATUS: Record<TrackedOrderStatus, TrackedOrderStatus> = {
  order_placed: 'accepted_by_staff',
  accepted_by_staff: 'kot_sent',
  kot_sent: 'preparing',
  preparing: 'ready_to_serve',
  ready_to_serve: 'served',
  served: 'served',
};

const NEXT_TRACKED_LABEL: Record<TrackedOrderStatus, string> = {
  order_placed: 'Accept Order',
  accepted_by_staff: 'Generate KOT',
  kot_sent: 'Start Preparing',
  preparing: 'Mark Ready',
  ready_to_serve: 'Confirm Served',
  served: 'Served',
};

export const StaffDashboardPage: React.FC = () => {
  const { pathname } = useLocation();
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const {
    bookings,
    tables,
    orders,
    serviceRequests: requests,
    activeStaffId,
    activeStaff,
    updateTableStatus,
    updateOrderStatus,
    updateServiceRequestStatus,
  } = useOrderTracking();

  const [liveAssignedVenue, setLiveAssignedVenue] = useState<string | null>(null);
  const [liveStaffRowId, setLiveStaffRowId] = useState<string | null>(null);
  const [liveStaffShift, setLiveStaffShift] = useState<string | null>(null);
  const [onDuty, setOnDuty] = useState(true);

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return;
    let active = true;
    void portalService.getStaffMembership(user.id).then((res) => {
      if (!active) return;
      if (res.restaurant?.name) setLiveAssignedVenue(res.restaurant.name);
      if (res.staffRecord?.id) setLiveStaffRowId(String(res.staffRecord.id));
      const rawStaff = res.staffRecord as unknown as {
        shift?: string | null;
        attendance_status?: string | null;
      } | null;
      if (rawStaff?.shift) setLiveStaffShift(rawStaff.shift);
      if (rawStaff?.attendance_status) {
        setOnDuty(rawStaff.attendance_status === 'Present');
      }
    });
    return () => {
      active = false;
    };
  }, [demoAllowed, user?.id]);

  const [tablesViewMode, setTablesViewMode] = useState<'floor' | 'cards' | 'seats'>('floor');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(tables[0]?.id ?? null);
  const [zoneFilter, setZoneFilter] = useState<string>('All');
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('all');

  const assignedOrders = useMemo(
    () => (demoAllowed ? filterStaffAssignedOrders(orders, activeStaffId) : orders),
    [activeStaffId, demoAllowed, orders]
  );

  const openRequestsCount = requests.filter((r) => r.status !== 'resolved').length;
  const activeOrdersCount = assignedOrders.filter((o) => o.status !== 'served').length;
  const activeKotCount = orders.filter(
    (o) => Boolean(o.kotNumber) && o.kotStatus !== 'not_generated' && o.kotStatus !== 'completed'
  ).length;

  const tableZones = useMemo(
    () => ['All', ...Array.from(new Set(tables.map((t) => t.section)))],
    [tables]
  );
  const visibleTables = useMemo(
    () => (zoneFilter === 'All' ? tables : tables.filter((t) => t.section === zoneFilter)),
    [tables, zoneFilter]
  );
  const visibleRequests = useMemo(
    () =>
      requestStatusFilter === 'all'
        ? requests
        : requests.filter((r) => r.status === requestStatusFilter),
    [requestStatusFilter, requests]
  );

  const { waitlistEntries, staffTasks } = useRestoraEcosystem();
  const { incidents } = useRestora3Ecosystem();
  const openIncidentsCount = incidents.filter((i) => i.status !== 'resolved').length;
  const activeWaitlistCount = waitlistEntries.filter(
    (w) => w.status === 'joined' || w.status === 'waiting' || w.status === 'almost_ready'
  ).length;
  const openTasksCount = staffTasks.filter((t) => t.status !== 'completed').length;

  const navItems: RoleNavItem[] = [
    { label: 'Dashboard', to: '/staff/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { label: 'My Tables', to: '/staff/tables', icon: <Utensils className="h-4 w-4" />, badge: tables.length },
    { label: 'Assigned Customers', to: '/staff/customers', icon: <Users className="h-4 w-4" /> },
    { label: 'Incoming Orders', to: '/staff/orders', icon: <ClipboardList className="h-4 w-4" />, badge: activeOrdersCount },
    { label: 'Kitchen Display (KOT)', to: '/staff/kitchen', icon: <ChefHat className="h-4 w-4" />, badge: activeKotCount },
    { label: 'Waitlist Desk', to: '/staff/waitlist', icon: <Clock className="h-4 w-4" />, badge: activeWaitlistCount || undefined },
    { label: 'Smart Billing', to: '/staff/billing', icon: <Receipt className="h-4 w-4" /> },
    { label: 'Shift Tasks', to: '/staff/tasks', icon: <CheckCircle2 className="h-4 w-4" />, badge: openTasksCount || undefined },
    { label: 'Service Requests', to: '/staff/requests', icon: <ConciergeBell className="h-4 w-4" />, badge: openRequestsCount },
    { label: 'Incidents & Log', to: '/staff/incidents', icon: <ShieldAlert className="h-4 w-4" />, badge: openIncidentsCount || undefined },
    { label: 'Notifications', to: '/staff/notifications', icon: <Bell className="h-4 w-4" /> },
    { label: 'Order History', to: '/staff/history', icon: <History className="h-4 w-4" /> },
    { label: 'My Profile', to: '/staff/profile', icon: <UserRound className="h-4 w-4" /> },
  ];

  const section = useMemo(() => {
    if (pathname.startsWith('/staff/tables')) return 'tables';
    if (pathname.startsWith('/staff/customers')) return 'customers';
    if (pathname.startsWith('/staff/orders')) return 'orders';
    if (pathname.startsWith('/staff/kitchen')) return 'kitchen';
    if (pathname.startsWith('/staff/waitlist')) return 'waitlist';
    if (pathname.startsWith('/staff/billing')) return 'billing';
    if (pathname.startsWith('/staff/tasks')) return 'tasks';
    if (pathname.startsWith('/staff/requests')) return 'requests';
    if (pathname.startsWith('/staff/incidents')) return 'incidents';
    if (pathname.startsWith('/staff/notifications')) return 'notifications';
    if (pathname.startsWith('/staff/history')) return 'history';
    if (pathname.startsWith('/staff/profile')) return 'profile';
    return 'dashboard';
  }, [pathname]);

  const setTableStatus = async (id: string, status: FloorTableStatus) => {
    const ok = await updateTableStatus(id, status);
    if (!ok) {
      toast({
        title: 'Table status not saved in Supabase',
        description: 'Previous table state has been restored.',
        variant: 'error',
      });
      return;
    }
    toast({ title: `Table status updated to ${FLOOR_STATUS_LABELS[status]}`, variant: 'info' });
  };

  const advanceOrder = async (id: string, currentStatus: TrackedOrderStatus) => {
    const next = NEXT_TRACKED_STATUS[currentStatus];
    const ok = await updateOrderStatus(id, next, activeStaff);
    if (!ok) {
      toast({
        title: 'Order status not updated in Supabase',
        description: 'Verify permissions or network connectivity.',
        variant: 'error',
      });
      return;
    }
    toast({ title: `Order updated · ${NEXT_TRACKED_LABEL[currentStatus]}`, variant: 'success' });
  };

  const updateRequest = async (id: string, status: DemoServiceRequest['status']) => {
    const ok = await updateServiceRequestStatus(id, status);
    if (!ok) {
      toast({
        title: 'Service request update failed',
        description: 'Unable to persist service request status.',
        variant: 'error',
      });
      return;
    }
    toast({ title: `Request marked ${status}`, variant: 'success' });
  };

  return (
    <RoleShellLayout
      roleTheme="staff"
      portalName="Staff & Floor Service"
      roleLabel={
        demoAllowed
          ? `${activeStaff.role} · ${activeStaff.name}`
          : `${profile?.full_name ?? 'Floor Specialist'} · ${liveAssignedVenue ?? 'Live Floor Shift'}`
      }
      welcomeTitle="Evening Service Floor Command"
      welcomeSubtitle="Touch-first control for assigned tables, incoming reservations, guest requests, and live Kitchen Order Tickets (KOT)."
      navItems={navItems}
      headerRight={
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl crystal-glass">
          <span className="text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] whitespace-nowrap">
            {onDuty ? 'On Duty' : 'On Break'}
          </span>
          <LiquidGlassSwitch
            checked={onDuty}
            onChange={(next) => {
              setOnDuty(next);
              toast({
                title: next ? 'Shift status: On Duty' : 'Shift status: On Break',
                description: next
                  ? 'Receiving live table orders and guest calls.'
                  : 'New floor alerts paused for break (preview).',
                variant: 'info',
              });
            }}
            aria-label="Toggle staff duty availability"
          />
        </div>
      }
    >
      {/* DASHBOARD */}
      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassStatCard
              label="Assigned Tables"
              numericValue={tables.length}
              sublabel="AC Hall & Courtyard"
              icon={<Utensils className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Active Orders"
              numericValue={activeOrdersCount}
              sublabel="In kitchen / ready"
              icon={<ClipboardList className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Open Requests"
              numericValue={openRequestsCount}
              sublabel="Guest table calls"
              icon={<ConciergeBell className="h-5 w-5" />}
            />
            <GlassStatCard
              label="Upcoming Arrivals"
              numericValue={bookings.length}
              sublabel={onDuty ? 'On Duty · 17:00–23:30' : 'Currently On Break'}
              icon={<CalendarCheck className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GlassCard variant="strong" className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Urgent Guest Requests
                </h2>
                <Link
                  to="/staff/requests"
                  className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  All Requests →
                </Link>
              </div>
              <div className="space-y-3">
                {requests.filter((r) => r.status !== 'resolved').length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--role-text-muted)]">
                    All guest table requests are resolved.
                  </p>
                ) : (
                  requests
                    .filter((r) => r.status !== 'resolved')
                    .map((req) => (
                      <div
                        key={req.id}
                        className="p-4 rounded-2xl bg-[#E6E0F0]/65 dark:bg-white/6 border border-[#6F4E37]/15 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-extrabold">
                            Table {req.tableNumber} · {req.type.replace(/_/g, ' ')}
                          </p>
                          <p className="text-xs text-[var(--role-text-muted)]">
                            {req.section} · {req.createdAgo} {req.note ? `· “${req.note}”` : ''}
                          </p>
                        </div>
                        <CrystalPrimaryButton
                          size="md"
                          onClick={() => updateRequest(req.id, 'resolved')}
                        >
                          Resolve
                        </CrystalPrimaryButton>
                      </div>
                    ))
                )}
              </div>
            </GlassCard>

            <GlassCard variant="lavender" className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Assigned Active Orders ({demoAllowed ? activeStaff.name : profile?.full_name ?? 'Live Queue'})
                </h2>
                <Link
                  to="/staff/orders"
                  className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  Open Queue →
                </Link>
              </div>
              <div className="space-y-3">
                {assignedOrders.filter((o) => o.status !== 'served').length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--role-text-muted)]">
                    No active kitchen or floor orders at the moment.
                  </p>
                ) : (
                  assignedOrders
                    .filter((o) => o.status !== 'served')
                    .slice(0, 3)
                    .map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-extrabold">
                          {ord.orderNumber} · Table {ord.tableNumber}
                        </p>
                        <p className="text-xs text-[var(--role-text-muted)]">
                          {ord.customerName} {ord.kotNumber ? `· ${ord.kotNumber}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <OrderStatusBadge status={ord.status} />
                        <CrystalPrimaryButton
                          size="sm"
                          onClick={() => advanceOrder(ord.id, ord.status)}
                        >
                          {NEXT_TRACKED_LABEL[ord.status]}
                        </CrystalPrimaryButton>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </GlassCard>
          </div>

          {/* Interactive Guest Arrival Desk (Expected -> Checked In -> Seated -> Completed) */}
          <StaffGuestArrivalDesk compact />

          {/* Individual 3D Seat Status Quick Panel */}
          <StaffIndividualSeatBoard />

          {/* Live Restaurant Activity Monitor */}
          <LiveRestaurantActivity />
        </div>
      )}

      {/* MY TABLES (Interactive Floor View + Touch Cards) */}
      {section === 'tables' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LiquidGlassTabs
              layoutGroupId="staff-tables-view-toggle"
              size="sm"
              activeId={tablesViewMode}
              onChange={(id) => setTablesViewMode(id as 'floor' | 'cards' | 'seats')}
              tabs={[
                { id: 'floor', label: 'Interactive Floor Map', icon: <Map className="h-3.5 w-3.5" /> },
                { id: 'cards', label: 'Table Cards', icon: <LayoutGrid className="h-3.5 w-3.5" />, count: tables.length },
                { id: 'seats', label: 'Individual Seats (3D)', icon: <Armchair className="h-3.5 w-3.5" /> },
              ]}
            />

            {tablesViewMode === 'cards' && (
              <LiquidGlassTabs
                layoutGroupId="staff-table-zone-tabs"
                size="sm"
                activeId={zoneFilter}
                onChange={setZoneFilter}
                tabs={tableZones.map((zone) => ({
                  id: zone,
                  label: zone,
                  count:
                    zone === 'All'
                      ? tables.length
                      : tables.filter((t) => t.section === zone).length,
                }))}
              />
            )}
          </div>

          {tablesViewMode === 'seats' ? (
            <StaffIndividualSeatBoard />
          ) : tablesViewMode === 'floor' ? (
            <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Live Service Floor Map
                </h2>
                <p className="text-xs text-[var(--role-text-muted)]">
                  Inspect assigned tables, linked reservations, guest counts, and active kitchen orders in real time.
                </p>
              </div>
              <FloorPlanCanvas
                tables={tables}
                mode="staff"
                selectedTableId={selectedTableId}
                reservations={bookings}
                orders={orders}
                onSelectTable={(t) => setSelectedTableId(t.id)}
                onStatusChange={setTableStatus}
              />
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleTables.map((t) => {
                const tableOrder = orders.find(
                  (o) => o.tableNumber === t.tableNumber && o.status !== 'served'
                );
                const tableBooking = bookings.find(
                  (b) => b.tableNumber === t.tableNumber && b.status !== 'cancelled'
                );
                return (
                  <GlassCard key={t.id} variant="strong" className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                          {t.section} · {TABLE_CATEGORY_LABELS[t.tableCategory]}
                        </p>
                        <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {t.tableNumber} · {t.name}
                        </h3>
                        <p className="text-xs text-[var(--role-text-muted)]">
                          {t.capacity} seats · {t.assignedWaiter}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                        {FLOOR_STATUS_LABELS[t.status]}
                      </span>
                    </div>

                    {(tableBooking || tableOrder) && (
                      <div className="p-3 rounded-2xl bg-[#E6E0F0]/45 dark:bg-white/6 text-[11px] space-y-1">
                        {tableBooking && (
                          <p className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                            Booking: {tableBooking.guestName} ({tableBooking.partySize} guests · {tableBooking.time})
                          </p>
                        )}
                        {tableOrder && (
                          <p className="font-semibold text-[#6F4E37] dark:text-[#E6E0F0] capitalize">
                            Order {tableOrder.orderNumber}: {tableOrder.status.replace(/_/g, ' ')}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {(['available', 'occupied', 'reserved', 'cleaning', 'unavailable'] as FloorTableStatus[]).map((st) => (
                        <LiquidGlassSelectionChip
                          key={st}
                          label={FLOOR_STATUS_LABELS[st]}
                          selected={t.status === st}
                          onClick={() => setTableStatus(t.id, st)}
                          className="w-full justify-center min-h-[38px]"
                        />
                      ))}
                    </div>

                    <Link
                      to={`/menu/${t.qrToken}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      <span>Open Table QR Menu</span>
                    </Link>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ASSIGNED CUSTOMERS & GUEST ARRIVALS */}
      {section === 'customers' && <StaffGuestArrivalDesk />}

      {/* INCOMING ORDERS (Dedicated Staff Module — Assigned Staff Only) */}
      {section === 'orders' && <IncomingOrders />}

      {/* KITCHEN ORDER TICKETS (Dedicated Tablet/KDS Display) */}
      {section === 'kitchen' && <KitchenOrders />}

      {/* WAITLIST DESK */}
      {section === 'waitlist' && <WaitlistManagementPanel />}

      {/* SMART BILLING */}
      {section === 'billing' && <SmartBillingCenter />}

      {/* SHIFT TASKS */}
      {section === 'tasks' && <StaffCommandCenter mode="staff" />}

      {/* SERVICE REQUESTS */}
      {section === 'requests' && (
        <div className="space-y-4">
          <LiquidGlassTabs
            layoutGroupId="staff-request-status-tabs"
            size="sm"
            activeId={requestStatusFilter}
            onChange={setRequestStatusFilter}
            tabs={[
              { id: 'all', label: 'All Requests', count: requests.length },
              { id: 'open', label: 'Open', count: requests.filter((r) => r.status === 'open').length },
              {
                id: 'acknowledged',
                label: 'Acknowledged',
                count: requests.filter((r) => r.status === 'acknowledged').length,
              },
              {
                id: 'resolved',
                label: 'Resolved',
                count: requests.filter((r) => r.status === 'resolved').length,
              },
            ]}
          />

          <div className="space-y-3">
            {visibleRequests.map((req) => (
              <GlassCard key={req.id} variant="strong" className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold capitalize">
                    Table {req.tableNumber} · {req.type.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {req.section} · Assigned to {req.assignedWaiter} · {req.createdAgo}
                  </p>
                  {req.note && <p className="text-xs italic mt-1">“{req.note}”</p>}
                </div>
                <div className="flex items-center gap-2">
                  {req.status === 'open' && (
                    <CrystalSecondaryButton size="sm" onClick={() => updateRequest(req.id, 'acknowledged')}>
                      Acknowledge
                    </CrystalSecondaryButton>
                  )}
                  {req.status !== 'resolved' ? (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      onClick={() => updateRequest(req.id, 'resolved')}
                    >
                      Resolve
                    </CrystalPrimaryButton>
                  ) : (
                    <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">Resolved</span>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {section === 'notifications' && (
        <GlassCard variant="strong" className="p-6 space-y-3">
          <h2 className="text-lg font-extrabold">Live Shift Notifications</h2>
          {assignedOrders.slice(0, 4).map((ord) => (
            <GlassNotification
              key={ord.id}
              title={`${ord.orderNumber} · Table ${ord.tableNumber}${ord.kotNumber ? ` (${ord.kotNumber})` : ''}`}
              message={ord.latestNotificationMessage}
              time={formatRelativeNotificationTime(ord.placedAt)}
              unread={ord.status === 'order_placed' || ord.status === 'ready_to_serve'}
            />
          ))}
        </GlassCard>
      )}

      {/* INCIDENTS & TIMELINE */}
      {section === 'incidents' && <IncidentAndActivityCenter portalContext="staff" />}

      {/* HISTORY */}
      {section === 'history' && (
        <GlassCard variant="strong" className="p-6 space-y-3">
          <h2 className="text-lg font-extrabold">Assigned Order History ({activeStaff.name})</h2>
          {assignedOrders.map((o) => (
            <div
              key={o.id}
              className="p-4 rounded-2xl bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-extrabold">
                  {o.orderNumber} · Table {o.tableNumber} ({o.customerName})
                </p>
                <p className="text-[var(--role-text-muted)]">
                  {formatRelativeNotificationTime(o.placedAt)} {o.kotNumber ? `· ${o.kotNumber}` : ''}
                </p>
              </div>
              <OrderStatusBadge status={o.status} />
            </div>
          ))}
        </GlassCard>
      )}

      {/* PROFILE */}
      {section === 'profile' && (
        <div className="space-y-5 max-w-2xl">
          <NightModeCard />
          <GlassCard variant="strong" className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">Staff Profile &amp; Availability</h2>
              <span className="px-3 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                {onDuty ? 'On Duty' : 'On Break'}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <p><strong>Name:</strong> {profile?.full_name || activeStaff.name}</p>
              <p><strong>Role:</strong> {profile?.role ? profile.role.replace(/_/g, ' ') : activeStaff.role}</p>
              <p>
                <strong>Venue:</strong>{' '}
                {liveAssignedVenue ??
                  (demoAllowed ? 'Surya Mahal Lake Courtyard · Udaipur' : 'Pending venue assignment')}
              </p>
              <p>
                <strong>Shift:</strong>{' '}
                {liveStaffShift ?? (demoAllowed ? 'Evening (17:00 – 23:30 IST)' : 'Standard Shift')}
              </p>
              <p>
                <strong>Assigned Tables:</strong>{' '}
                {(() => {
                  const nameMatch = (profile?.full_name ?? activeStaff.name).toLowerCase();
                  const assigned = tables
                    .filter((t) => t.assignedWaiter.toLowerCase() === nameMatch)
                    .map((t) => t.tableNumber);
                  if (assigned.length > 0) return assigned.join(', ');
                  return tables.length > 0
                    ? tables.slice(0, 6).map((t) => t.tableNumber).join(', ')
                    : 'None assigned yet';
                })()}
              </p>
            </div>
            <div className="pt-4 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Accept Incoming Floor Alerts
                </p>
                <p className="text-xs text-[var(--role-text-muted)]">
                  Toggle off while stepping away for a scheduled shift break.
                </p>
              </div>
              <LiquidGlassSwitch
                checked={onDuty}
                onChange={async (next) => {
                  setOnDuty(next);
                  const nextAttendance = next ? 'Present' : 'On Break';
                  if (!demoAllowed && liveStaffRowId) {
                    await dynamicBackendSync.updateStaffRow(liveStaffRowId, {
                      attendance_status: nextAttendance,
                    });
                  }
                  toast({
                    title: next ? 'Shift status: On Duty' : 'Shift status: On Break',
                    description: !demoAllowed && liveStaffRowId
                      ? 'Synced to restaurant_staff attendance in Supabase.'
                      : undefined,
                    variant: 'info',
                  });
                }}
                aria-label="Accept incoming floor alerts"
              />
            </div>
          </GlassCard>
        </div>
      )}
    </RoleShellLayout>
  );
};
