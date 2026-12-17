import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Flame,
  ReceiptText,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  GlassStatCard,
  LiquidGlassDatePicker,
  LiquidGlassSelect,
  LiquidGlassSelectionChip,
  LiquidGlassTabs,
} from '../../components/crystal';
import { KOTStatusCard } from '../../components/orders/KOTCard';
import { KitchenOperationsOverview } from '../../components/kitchen/KitchenOperationsOverview';
import { OrderStatusBadge } from '../../components/orders/OrderStatusCard';
import { OrderTrackingTimeline } from '../../components/orders/OrderTrackingTimeline';
import { StaffAssignmentCard } from '../../components/orders/StaffAssignmentCard';
import { useToast } from '../../components/ui';
import { DEMO_STAFF, formatINR } from '../../data/indianDemoData';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { formatShortClock } from '../../services/notifications/notificationService';
import { computeOwnerOrderMetrics } from '../../services/orders/orderService';
import type { TrackedOrderStatus } from '../../types/order';

export const OrdersManagement: React.FC = () => {
  const { toast } = useToast();
  const { orders, updateOrderStatus } = useOrderTracking();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const metrics = useMemo(() => computeOwnerOrderMetrics(orders), [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (staffFilter !== 'all' && o.assignedStaff?.id !== staffFilter) return false;
      if (dateFilter && o.orderDate !== dateFilter) return false;
      if (q) {
        const hay = [
          o.orderNumber,
          o.kotNumber ?? '',
          o.customerName,
          o.tableNumber,
          o.restaurantName,
          o.assignedStaff?.name ?? '',
          ...(Array.isArray(o.items) ? o.items : []).map((i) => i.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dateFilter, orders, searchQuery, staffFilter, statusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Live Orders &amp; Kitchen Oversight
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6E0F0]/90 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
              Demo Data · Frontend Simulation
            </span>
          </div>
          <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
            Monitor every active order across floor staff acceptance, KOT kitchen dispatch, and table service completion.
          </p>
        </div>
      </div>

      {/* 6 Required Owner KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <GlassStatCard
          label="Total Orders"
          value={metrics.total}
          sublabel="All active & past"
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <GlassStatCard
          label="New Orders"
          value={metrics.newOrders}
          sublabel="Awaiting staff"
          icon={<ReceiptText className="h-4 w-4" />}
        />
        <GlassStatCard
          label="Accepted Orders"
          value={metrics.accepted}
          sublabel="Accepted & KOT sent"
          icon={<UserCheck className="h-4 w-4" />}
        />
        <GlassStatCard
          label="Preparing Orders"
          value={metrics.preparing}
          sublabel="Cooking in kitchen"
          icon={<Flame className="h-4 w-4" />}
        />
        <GlassStatCard
          label="Ready to Serve"
          value={metrics.readyToServe}
          sublabel="At kitchen pass"
          icon={<BellRing className="h-4 w-4" />}
        />
        <GlassStatCard
          label="Completed Orders"
          value={metrics.completed}
          sublabel="Served to guests"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Live Kitchen Operations Overview (Read-Only Oversight) */}
      <KitchenOperationsOverview compact />

      {/* Filters & Search Bar */}
      <GlassCard variant="strong" className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="owner-orders-search"
              className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] mb-1.5"
            >
              Search Orders
            </label>
            <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-2xl bg-white/75 dark:bg-[#2A201B]/80 border border-[#6F4E37]/18 dark:border-[#E5E4E2]/20">
              <Search className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <input
                id="owner-orders-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Order ID, KOT #, guest, table, or dish..."
                className="w-full bg-transparent text-sm text-[#2C1E15] dark:text-[#F4F1F8] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <LiquidGlassSelect
              label="Assigned Staff"
              size="md"
              value={staffFilter}
              onChange={setStaffFilter}
              options={[
                { value: 'all', label: 'All Staff Members' },
                ...DEMO_STAFF.filter((s) => s.role !== 'kitchen').map((st) => ({
                  value: st.id,
                  label: st.fullName,
                  description: `${st.shift} shift`,
                })),
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <LiquidGlassDatePicker
              label="Order Date"
              placeholder="All dates"
              compact
              value={dateFilter}
              onChange={setDateFilter}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <LiquidGlassTabs
            layoutGroupId="owner-orders-status-tabs"
            size="sm"
            activeId={statusFilter}
            onChange={setStatusFilter}
            tabs={[
              { id: 'all', label: 'All', count: orders.length },
              {
                id: 'order_placed',
                label: 'Order Placed',
                count: orders.filter((o) => o.status === 'order_placed').length,
              },
              {
                id: 'accepted_by_staff',
                label: 'Accepted',
                count: orders.filter((o) => o.status === 'accepted_by_staff').length,
              },
              {
                id: 'kot_sent',
                label: 'KOT Sent',
                count: orders.filter((o) => o.status === 'kot_sent').length,
              },
              {
                id: 'preparing',
                label: 'Preparing',
                count: orders.filter((o) => o.status === 'preparing').length,
              },
              {
                id: 'ready_to_serve',
                label: 'Ready',
                count: orders.filter((o) => o.status === 'ready_to_serve').length,
              },
              {
                id: 'served',
                label: 'Served',
                count: orders.filter((o) => o.status === 'served').length,
              },
            ]}
          />

          {(searchQuery || statusFilter !== 'all' || staffFilter !== 'all' || dateFilter) && (
            <LiquidGlassSelectionChip
              label="Clear Filters"
              selected
              onRemove={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setStaffFilter('all');
                setDateFilter('');
              }}
            />
          )}
        </div>

        {/* Orders List / Table */}
        {filteredOrders.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#E6E0F0]/50 dark:bg-white/5 text-center space-y-2">
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
              No orders match your active filters
            </p>
            <CrystalSecondaryButton
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setStaffFilter('all');
                setDateFilter('');
              }}
            >
              Reset Filters
            </CrystalSecondaryButton>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                data-testid={`owner-order-row-${order.orderNumber}`}
                className="p-4 rounded-2xl bg-white/68 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {order.orderNumber}
                    </span>
                    {order.kotNumber && (
                      <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[#E6E0F0]/90 dark:bg-[#352A41] text-[#4A3323] dark:text-[#E6E0F0]">
                        {order.kotNumber}
                      </span>
                    )}
                    <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      Table {order.tableNumber} ({order.section})
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--role-text-muted)]">
                      <Clock className="h-3 w-3" />
                      {formatShortClock(order.placedAt)}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {order.customerName} · {order.restaurantName}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)] truncate">
                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                  <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    Assigned Staff: {order.assignedStaff.name}
                    {order.acceptedByStaff ? ` · Accepted by ${order.acceptedByStaff.name}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                      {formatINR(order.totalInr)}
                    </p>
                    <p className="text-[10px] text-[var(--role-text-muted)]">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} items
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => setSelectedOrderId(order.id)}
                  >
                    Details
                  </CrystalSecondaryButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Owner Order Detail & Override Modal */}
      <GlassModal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `${selectedOrder.orderNumber} · Order Inspection` : 'Order Details'}
        subtitle={
          selectedOrder
            ? `${selectedOrder.restaurantName} · Table ${selectedOrder.tableNumber} · ${selectedOrder.customerName}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <OrderStatusBadge status={selectedOrder.status} />
              <div className="w-56">
                <LiquidGlassSelect
                  ariaLabel="Update order stage"
                  size="sm"
                  panelWidth={220}
                  value={selectedOrder.status}
                  onChange={(val) => {
                    const next = val as TrackedOrderStatus;
                    updateOrderStatus(selectedOrder.id, next, selectedOrder.assignedStaff);
                    toast({
                      title: `${selectedOrder.orderNumber} updated`,
                      description: 'Synced across customer and staff views (demo simulation).',
                      variant: 'success',
                    });
                  }}
                  options={[
                    { value: 'order_placed', label: 'Order Placed' },
                    { value: 'accepted_by_staff', label: 'Accepted by Staff' },
                    { value: 'kot_sent', label: 'KOT Sent to Kitchen' },
                    { value: 'preparing', label: 'Preparing' },
                    { value: 'ready_to_serve', label: 'Ready to Serve' },
                    { value: 'served', label: 'Served' },
                  ]}
                />
              </div>
            </div>

            <OrderTrackingTimeline
              currentStatus={selectedOrder.status}
              stageTimestamps={selectedOrder.stageTimestamps}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <StaffAssignmentCard
                assignedStaff={selectedOrder.assignedStaff}
                acceptedByStaff={selectedOrder.acceptedByStaff}
                acceptedAt={selectedOrder.stageTimestamps.accepted_by_staff}
                tableNumber={selectedOrder.tableNumber}
              />
              <KOTStatusCard order={selectedOrder} />
            </div>

            <div className="p-4 rounded-2xl bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 space-y-2 text-xs">
              <p className="font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Order Line Items
              </p>
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-bold tabular-nums">
                    {formatINR(item.unitPriceInr * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#6F4E37]/12 flex justify-between font-extrabold text-sm">
                <span>Order Total (incl. {formatINR(selectedOrder.gstInr)} GST)</span>
                <span className="tabular-nums">{formatINR(selectedOrder.totalInr)}</span>
              </div>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
