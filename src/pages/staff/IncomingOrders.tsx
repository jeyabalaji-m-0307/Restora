import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  FileText,
  Flame,
  ReceiptText,
  ShieldCheck,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../../components/crystal';
import { KOTStatusCard } from '../../components/orders/KOTCard';
import { OrderStatusBadge } from '../../components/orders/OrderStatusCard';
import { OrderTrackingTimeline } from '../../components/orders/OrderTrackingTimeline';
import { StaffAssignmentCard } from '../../components/orders/StaffAssignmentCard';
import { useToast } from '../../components/ui';
import { isDemoModeEnabled } from '../../config/environment';
import { DEMO_STAFF, formatINR } from '../../data/indianDemoData';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { formatShortClock } from '../../services/notifications/notificationService';
import { filterStaffAssignedOrders } from '../../services/orders/orderService';
import type { TrackedFoodOrder, TrackedOrderStatus } from '../../types/order';

export const IncomingOrders: React.FC = () => {
  const { toast } = useToast();
  const demoAllowed = isDemoModeEnabled();
  const {
    orders,
    activeStaffId,
    activeStaff,
    setActiveStaffId,
    updateOrderStatus,
    updateKotStatus,
  } = useOrderTracking();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // In live production show active venue orders; in preview mode scope by selected staff persona
  const assignedOrders = useMemo(
    () => (demoAllowed ? filterStaffAssignedOrders(orders, activeStaffId) : orders),
    [activeStaffId, demoAllowed, orders]
  );

  const visibleOrders = useMemo(() => {
    if (statusFilter === 'all') return assignedOrders;
    return assignedOrders.filter((o) => o.status === statusFilter);
  }, [assignedOrders, statusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const handleTransition = (order: TrackedFoodOrder, nextStatus: TrackedOrderStatus) => {
    updateOrderStatus(order.id, nextStatus, activeStaff);
    const labels: Record<TrackedOrderStatus, string> = {
      order_placed: 'Order Placed',
      accepted_by_staff: `Order Accepted by ${activeStaff.name}`,
      kot_sent: 'KOT Generated & Sent to Kitchen',
      preparing: 'Order Marked Preparing',
      ready_to_serve: 'Order Marked Ready to Serve',
      served: 'Order Confirmed as Served',
    };
    toast({
      title: `${order.orderNumber} · ${labels[nextStatus]}`,
      description: 'Customer tracker and notification center updated (demo simulation).',
      variant: 'success',
    });
  };

  const handleMarkKotReceived = (order: TrackedFoodOrder) => {
    updateKotStatus(order.id, 'received');
    toast({
      title: `${order.kotNumber ?? 'KOT'} Marked Received`,
      description: `Kitchen acknowledged ticket for Table ${order.tableNumber}.`,
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6">
      {/* Staff Queue Header & Strict Staff-Only Switcher */}
      <GlassCard variant="lavender" className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Assigned Staff Queue Only
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/75 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
              Demo Simulation
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Incoming Orders for {activeStaff.name}
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Showing {assignedOrders.length} assigned {assignedOrders.length === 1 ? 'order' : 'orders'} out of {orders.length} venue orders. Orders assigned to other staff members are hidden from this queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-60">
            <LiquidGlassSelect
              ariaLabel="Active shift staff member"
              size="sm"
              panelWidth={256}
              value={activeStaffId}
              onChange={setActiveStaffId}
              options={DEMO_STAFF.filter((s) => s.role !== 'kitchen').map((st) => ({
                value: st.id,
                label: st.fullName,
                description: `${st.shift} shift`,
                badge: st.role,
              }))}
            />
          </div>
          <Link to="/staff/kitchen">
            <CrystalSecondaryButton size="sm" leftIcon={<ChefHat className="h-3.5 w-3.5" />}>
              Kitchen KOT Display
            </CrystalSecondaryButton>
          </Link>
        </div>
      </GlassCard>

      {/* Status Filter Tabs */}
      <LiquidGlassTabs
        layoutGroupId="staff-incoming-status-tabs"
        size="sm"
        activeId={statusFilter}
        onChange={setStatusFilter}
        tabs={[
          { id: 'all', label: 'All Assigned', count: assignedOrders.length },
          {
            id: 'order_placed',
            label: 'New Placed',
            count: assignedOrders.filter((o) => o.status === 'order_placed').length,
          },
          {
            id: 'accepted_by_staff',
            label: 'Accepted',
            count: assignedOrders.filter((o) => o.status === 'accepted_by_staff').length,
          },
          {
            id: 'kot_sent',
            label: 'KOT Sent',
            count: assignedOrders.filter((o) => o.status === 'kot_sent').length,
          },
          {
            id: 'preparing',
            label: 'Preparing',
            count: assignedOrders.filter((o) => o.status === 'preparing').length,
          },
          {
            id: 'ready_to_serve',
            label: 'Ready',
            count: assignedOrders.filter((o) => o.status === 'ready_to_serve').length,
          },
          {
            id: 'served',
            label: 'Served',
            count: assignedOrders.filter((o) => o.status === 'served').length,
          },
        ]}
      />

      {/* Assigned Orders Grid */}
      {visibleOrders.length === 0 ? (
        <GlassCard variant="strong" className="p-10 text-center space-y-2">
          <ReceiptText className="h-9 w-9 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No orders in this filter for {activeStaff.name}
          </h3>
          <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
            New table orders assigned to {activeStaff.name} appear here immediately when placed by a diner.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {visibleOrders.map((order) => (
            <GlassCard
              key={order.id}
              variant="strong"
              data-testid={`staff-order-card-${order.orderNumber}`}
              className="p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                {/* Order Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {order.orderNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#E6E0F0]/85 dark:bg-white/10 text-[#4A3323] dark:text-[#F4F1F8]">
                        Table {order.tableNumber} · {order.section}
                      </span>
                      {order.kotNumber && (
                        <span className="px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold bg-[#6F4E37]/14 dark:bg-[#6F4E37]/35 text-[#4A3323] dark:text-[#E6E0F0]">
                          {order.kotNumber}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
                      {order.customerName} · {order.guestCount} guests
                    </h3>
                    <p className="text-xs text-[var(--role-text-muted)] flex items-center gap-1.5 mt-0.5">
                      <span>{order.restaurantName}</span>
                      <span>·</span>
                      <Clock className="h-3 w-3" />
                      <span>Placed {formatShortClock(order.placedAt)}</span>
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                {/* Ordered Items List */}
                <div className="p-3.5 rounded-2xl bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                  <ul className="space-y-1.5 text-xs">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                          <strong className="text-[#6F4E37] dark:text-[#E6E0F0]">
                            {item.quantity}×
                          </strong>{' '}
                          {item.name}
                        </span>
                        <span className="font-bold tabular-nums shrink-0">
                          {formatINR(item.unitPriceInr * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {order.specialInstructions && (
                    <p className="text-[11px] pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 text-[#6F4E37] dark:text-[#E6E0F0] italic">
                      Note: {order.specialInstructions}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-xs font-extrabold">
                    <span>Total (incl. 5% GST)</span>
                    <span className="tabular-nums">{formatINR(order.totalInr)}</span>
                  </div>
                </div>

                {/* Compact KOT Status */}
                <KOTStatusCard order={order} compact />
              </div>

              {/* Staff Workflow Action Buttons */}
              <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <CrystalSecondaryButton
                  size="sm"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedOrderId(order.id)}
                >
                  View Order
                </CrystalSecondaryButton>

                <div className="flex flex-wrap items-center gap-2">
                  {order.status === 'order_placed' && (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                      data-testid={`accept-order-btn-${order.orderNumber}`}
                      onClick={() => handleTransition(order, 'accepted_by_staff')}
                    >
                      Accept Order
                    </CrystalPrimaryButton>
                  )}

                  {order.status === 'accepted_by_staff' && (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<FileText className="h-3.5 w-3.5" />}
                      data-testid={`generate-kot-btn-${order.orderNumber}`}
                      onClick={() => handleTransition(order, 'kot_sent')}
                    >
                      Generate KOT
                    </CrystalPrimaryButton>
                  )}

                  {order.status === 'kot_sent' && (
                    <>
                      {order.kotStatus === 'generated' && (
                        <CrystalSecondaryButton
                          size="sm"
                          leftIcon={<ReceiptText className="h-3.5 w-3.5" />}
                          onClick={() => handleMarkKotReceived(order)}
                        >
                          Mark KOT Received
                        </CrystalSecondaryButton>
                      )}
                      <CrystalPrimaryButton
                        size="sm"
                        leftIcon={<Flame className="h-3.5 w-3.5" />}
                        onClick={() => handleTransition(order, 'preparing')}
                      >
                        Update Preparing
                      </CrystalPrimaryButton>
                    </>
                  )}

                  {order.status === 'preparing' && (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<BellRing className="h-3.5 w-3.5" />}
                      data-testid={`mark-ready-btn-${order.orderNumber}`}
                      onClick={() => handleTransition(order, 'ready_to_serve')}
                    >
                      Mark Ready to Serve
                    </CrystalPrimaryButton>
                  )}

                  {order.status === 'ready_to_serve' && (
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<UtensilsCrossed className="h-3.5 w-3.5" />}
                      data-testid={`confirm-served-btn-${order.orderNumber}`}
                      onClick={() => handleTransition(order, 'served')}
                    >
                      Confirm Served
                    </CrystalPrimaryButton>
                  )}

                  {order.status === 'served' && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3E6B52] dark:text-[#CFE8D9]">
                      <CheckCircle2 className="h-4 w-4" />
                      Served &amp; Complete
                    </span>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Order Detail Modal */}
      <GlassModal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `${selectedOrder.orderNumber} · Table ${selectedOrder.tableNumber}` : 'Order Details'}
        subtitle={
          selectedOrder
            ? `${selectedOrder.restaurantName} · Guest: ${selectedOrder.customerName}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <OrderStatusBadge status={selectedOrder.status} />
              <span className="text-xs font-semibold text-[var(--role-text-muted)]">
                Booking {selectedOrder.bookingCode} · Placed {formatShortClock(selectedOrder.placedAt)}
              </span>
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
                Dishes &amp; Billing Summary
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
                <span>Grand Total (incl. {formatINR(selectedOrder.gstInr)} GST)</span>
                <span className="tabular-nums">{formatINR(selectedOrder.totalInr)}</span>
              </div>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
