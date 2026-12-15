import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Clock,
  Droplets,
  FileText,
  Flame,
  HandHelping,
  Minus,
  Plus,
  Receipt,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  DEMO_MENU_ITEMS,
  formatINR,
  type DemoReservation,
} from '../../data/indianDemoData';
import { formatShortClock } from '../../services/notifications/notificationService';
import type {
  AssistanceRequestAction,
  TrackedFoodOrder,
  TrackedOrderStatus,
} from '../../types/order';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassModal,
} from '../crystal/LiquidCrystal';
import {
  OrderStatusNotification,
  ReadyToServeAlert,
} from '../notifications/LiquidGlassNotification';
import { KOTStatusCard } from './KOTCard';
import { OrderTrackingTimeline } from './OrderTrackingTimeline';
import { StaffAssignmentCard } from './StaffAssignmentCard';

export function getOrderStatusMeta(status: TrackedOrderStatus): {
  label: string;
  toneClass: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'order_placed':
      return {
        label: 'Order Placed',
        toneClass:
          'bg-[#E6E0F0] text-[#4A3323] border-[#6F4E37]/20 dark:bg-[#352A41] dark:text-[#F4F1F8] dark:border-white/15',
        icon: <ReceiptText className="h-3.5 w-3.5" />,
      };
    case 'accepted_by_staff':
      return {
        label: 'Accepted by Staff',
        toneClass:
          'bg-[#E5E4E2] text-[#3B281B] border-[#6F4E37]/25 dark:bg-white/15 dark:text-[#F4F1F8] dark:border-white/15',
        icon: <UserCheck className="h-3.5 w-3.5" />,
      };
    case 'kot_sent':
      return {
        label: 'KOT Sent to Kitchen',
        toneClass:
          'bg-[#E6E0F0]/95 text-[#4A3323] border-[#6F4E37]/30 dark:bg-[#3A2D48] dark:text-[#F4F1F8] dark:border-[#E6E0F0]/25',
        icon: <FileText className="h-3.5 w-3.5" />,
      };
    case 'preparing':
      return {
        label: 'Preparing',
        toneClass:
          'bg-[#6F4E37]/16 text-[#4A3323] border-[#6F4E37]/35 dark:bg-[#6F4E37]/38 dark:text-[#F4F1F8] dark:border-[#E6E0F0]/25',
        icon: <Flame className="h-3.5 w-3.5" />,
      };
    case 'ready_to_serve':
      return {
        label: 'Ready to Serve',
        toneClass:
          'crystal-mocha-surface text-white border-white/25',
        icon: <BellRing className="h-3.5 w-3.5" />,
      };
    case 'served':
      return {
        label: 'Served',
        toneClass:
          'bg-[#3E6B52]/16 text-[#2C4F3B] border-[#3E6B52]/30 dark:bg-[#3E6B52]/30 dark:text-[#D1ECDC] dark:border-[#3E6B52]/40',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      };
  }
}

export interface OrderStatusBadgeProps {
  status: TrackedOrderStatus;
  className?: string;
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  status,
  className = '',
}) => {
  const meta = getOrderStatusMeta(status);
  return (
    <span
      data-testid="order-status-badge"
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${meta.toneClass} ${className}`}
    >
      {meta.icon}
      {meta.label}
    </span>
  );
};

export interface OrderProgressCardProps {
  order: TrackedFoodOrder;
  defaultExpanded?: boolean;
  onAssistanceRequest?: (action: AssistanceRequestAction) => void;
}

export const OrderProgressCard: React.FC<OrderProgressCardProps> = ({
  order,
  defaultExpanded = false,
  onAssistanceRequest,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [readyAcknowledged, setReadyAcknowledged] = useState(false);
  const [recentAssistance, setRecentAssistance] = useState<string | null>(null);

  const staffName = order.acceptedByStaff?.name ?? order.assignedStaff.name;
  const placedClock = formatShortClock(order.placedAt);
  const totalDishCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  const triggerAssistance = (
    type: AssistanceRequestAction['type'],
    label: string
  ) => {
    onAssistanceRequest?.({
      type,
      label,
      reservationId: order.reservationId,
      restaurantName: order.restaurantName,
      tableNumber: order.tableNumber,
      section: order.section,
      assignedStaffName: staffName,
    });
    setRecentAssistance(`${label} sent to ${staffName} (demo simulation)`);
    window.setTimeout(() => setRecentAssistance(null), 4000);
  };

  return (
    <div
      data-testid={`order-progress-card-${order.orderNumber}`}
      className="mt-4 pt-4 border-t border-[#6F4E37]/14 dark:border-white/12 space-y-3.5"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {order.restaurantCoverUrl ? (
            <img
              src={order.restaurantCoverUrl}
              alt={order.restaurantName}
              className="h-12 w-12 rounded-2xl object-cover border border-white/70 dark:border-white/15 shrink-0"
            />
          ) : (
            <div className="h-12 w-12 rounded-2xl bg-[#E6E0F0] dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center shrink-0">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Your Dining Experience
              </span>
              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-white/75 dark:bg-white/10 text-[#2C1E15] dark:text-[#F4F1F8]">
                {order.orderNumber}
              </span>
              {order.kotNumber && (
                <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[#E6E0F0]/90 dark:bg-[#352A41] text-[#4A3323] dark:text-[#E6E0F0]">
                  {order.kotNumber}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--role-text-muted)] mt-1">
              <span>{totalDishCount} items · {formatINR(order.totalInr)}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Placed {placedClock}
              </span>
              <span>Staff: {staffName}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            data-testid={`track-order-toggle-${order.orderNumber}`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl crystal-glass text-xs font-bold text-[#3B281B] dark:text-[#F4F1F8] hover:scale-[1.01] transition cursor-pointer"
          >
            <span>{expanded ? 'Hide Tracker' : 'Track Your Order'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] transition-transform ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Prominent Ready to Serve Alert */}
      {order.status === 'ready_to_serve' && !readyAcknowledged && (
        <ReadyToServeAlert
          order={order}
          onAcknowledge={() => setReadyAcknowledged(true)}
        />
      )}

      {/* Always-visible latest status notification */}
      <OrderStatusNotification
        status={order.status}
        staffName={staffName}
        timestamp={order.stageTimestamps[order.status] ?? order.placedAt}
        kotNumber={order.kotNumber}
      />

      {/* Expandable Full Live Tracking Panel */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-1 space-y-4">
              {/* 6-Stage Responsive Timeline */}
              <OrderTrackingTimeline
                currentStatus={order.status}
                stageTimestamps={order.stageTimestamps}
              />

              {/* Assigned Staff + KOT Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <StaffAssignmentCard
                  assignedStaff={order.assignedStaff}
                  acceptedByStaff={order.acceptedByStaff}
                  acceptedAt={order.stageTimestamps.accepted_by_staff}
                  tableNumber={order.tableNumber}
                />
                <KOTStatusCard order={order} />
              </div>

              {/* Ordered Dishes & Pricing Summary */}
              <div className="rounded-2xl p-4 bg-white/62 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/10">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                    Ordered Dishes
                  </h4>
                  <span className="text-[11px] font-semibold text-[var(--role-text-muted)]">
                    Table {order.tableNumber} · {order.section}
                  </span>
                </div>

                <ul className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.name}
                            className="h-10 w-10 rounded-xl object-cover border border-white/70 dark:border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                            <UtensilsCrossed className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[var(--role-text-muted)]">
                            Qty {item.quantity} × {formatINR(item.unitPriceInr)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums shrink-0">
                        {formatINR(item.unitPriceInr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.specialInstructions && (
                  <p className="mt-3 pt-2.5 border-t border-[#6F4E37]/10 dark:border-white/10 text-xs text-[var(--role-text-muted)]">
                    <span className="font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      Dining Note:{' '}
                    </span>
                    {order.specialInstructions}
                  </p>
                )}

                <div className="mt-3 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-1 text-xs">
                  <div className="flex justify-between text-[var(--role-text-muted)]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(order.subtotalInr)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--role-text-muted)]">
                    <span>GST (5%)</span>
                    <span className="tabular-nums">{formatINR(order.gstInr)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] pt-1">
                    <span>Order Total</span>
                    <span className="tabular-nums">{formatINR(order.totalInr)}</span>
                  </div>
                </div>
              </div>

              {/* Need Assistance? Action Bar */}
              <div className="rounded-2xl p-4 bg-[#E6E0F0]/55 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    Need Assistance at Table {order.tableNumber}?
                  </p>
                  <span className="text-[11px] text-[var(--role-text-muted)]">
                    Simulated table service · Notifies {staffName}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<Bell className="h-3.5 w-3.5" />}
                    onClick={() => triggerAssistance('call_waiter', 'Call Waiter')}
                  >
                    Call Waiter
                  </CrystalSecondaryButton>
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<Droplets className="h-3.5 w-3.5" />}
                    onClick={() => triggerAssistance('request_water', 'Request Water')}
                  >
                    Request Water
                  </CrystalSecondaryButton>
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<HandHelping className="h-3.5 w-3.5" />}
                    onClick={() =>
                      triggerAssistance('request_assistance', 'Request Assistance')
                    }
                  >
                    Request Assistance
                  </CrystalSecondaryButton>
                  <CrystalSecondaryButton
                    size="sm"
                    leftIcon={<Receipt className="h-3.5 w-3.5" />}
                    onClick={() => triggerAssistance('request_bill', 'Request Bill')}
                  >
                    Request Bill
                  </CrystalSecondaryButton>
                </div>

                {recentAssistance && (
                  <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {recentAssistance}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export interface QuickOrderFoodModalProps {
  open: boolean;
  onClose: () => void;
  reservation: DemoReservation | null;
  onSubmitOrder: (payload: {
    items: Array<{
      dishId: string;
      name: string;
      quantity: number;
      unitPriceInr: number;
      dietary: 'veg' | 'non_veg' | 'vegan';
      thumbnailUrl?: string;
    }>;
    specialInstructions?: string;
  }) => void;
}

export const QuickOrderFoodModal: React.FC<QuickOrderFoodModalProps> = ({
  open,
  onClose,
  reservation,
  onSubmitOrder,
}) => {
  const [quantities, setQuantities] = useState<Record<string, number>>(() => ({
    [DEMO_MENU_ITEMS[0].id]: 1,
    [DEMO_MENU_ITEMS[2].id]: 1,
  }));
  const [notes, setNotes] = useState('');

  const availableDishes = useMemo(
    () => DEMO_MENU_ITEMS.filter((d) => d.is_available).slice(0, 8),
    []
  );

  const selectedItems = useMemo(
    () =>
      availableDishes
        .filter((d) => (quantities[d.id] ?? 0) > 0)
        .map((d) => ({
          dishId: d.id,
          name: d.name,
          quantity: quantities[d.id],
          unitPriceInr: Math.round(d.price_cents / 100),
          dietary: d.dietary,
          thumbnailUrl: d.image_url ?? undefined,
        })),
    [availableDishes, quantities]
  );

  const subtotal = selectedItems.reduce(
    (sum, i) => sum + i.unitPriceInr * i.quantity,
    0
  );
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;

  const adjustQty = (dishId: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[dishId] ?? 0) + delta);
      return { ...prev, [dishId]: next };
    });
  };

  if (!reservation) return null;

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={`Order Food · ${reservation.restaurantName}`}
      subtitle={`Reservation ${reservation.bookingCode} · Table ${reservation.tableNumber} (${reservation.section})`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="px-3.5 py-2.5 rounded-2xl bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/16 text-xs text-[#3B281B] dark:text-[#F4F1F8]">
          Select dishes for your table reservation. Once placed, your order enters live tracking across your booking, assigned staff portal, and kitchen KOT display (frontend simulation).
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
          {availableDishes.map((dish) => {
            const qty = quantities[dish.id] ?? 0;
            return (
              <div
                key={dish.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition ${
                  qty > 0
                    ? 'bg-[#E6E0F0]/65 dark:bg-[#32273D]/70 border-[#6F4E37]/30'
                    : 'bg-white/62 dark:bg-white/5 border-[#6F4E37]/12 dark:border-white/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {dish.image_url && (
                    <img
                      src={dish.image_url}
                      alt={dish.name}
                      className="h-12 w-12 rounded-xl object-cover shrink-0 border border-white/70"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {dish.name}
                    </p>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      {formatINR(Math.round(dish.price_cents / 100))} ·{' '}
                      {dish.dietary === 'veg'
                        ? 'Vegetarian'
                        : dish.dietary === 'vegan'
                        ? 'Plant-Based'
                        : 'Non-Veg'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Decrease ${dish.name}`}
                    onClick={() => adjustQty(dish.id, -1)}
                    disabled={qty === 0}
                    className="h-8 w-8 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#F4F1F8] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-extrabold tabular-nums text-[#2C1E15] dark:text-[#F4F1F8]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${dish.name}`}
                    onClick={() => adjustQty(dish.id, 1)}
                    className="h-8 w-8 rounded-xl crystal-mocha-surface text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="quick-order-notes"
            className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]"
          >
            Special Kitchen Instructions (optional)
          </label>
          <input
            id="quick-order-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Less spice, serve starters first, nut allergy..."
            className="w-full h-11 px-3.5 rounded-2xl bg-white/75 dark:bg-[#2A201B]/80 border border-[#6F4E37]/18 dark:border-[#E5E4E2]/20 text-sm text-[#2C1E15] dark:text-[#F4F1F8] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/35"
          />
        </div>

        <div className="p-4 rounded-2xl bg-white/70 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/10 space-y-1 text-xs">
          <div className="flex justify-between text-[var(--role-text-muted)]">
            <span>Subtotal ({selectedItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
            <span className="tabular-nums">{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between text-[var(--role-text-muted)]">
            <span>GST (5%)</span>
            <span className="tabular-nums">{formatINR(gst)}</span>
          </div>
          <div className="flex justify-between text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] pt-1">
            <span>Total</span>
            <span className="tabular-nums">{formatINR(total)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <CrystalSecondaryButton onClick={onClose}>Cancel</CrystalSecondaryButton>
          <CrystalPrimaryButton
            disabled={selectedItems.length === 0}
            leftIcon={<ShoppingBag className="h-4 w-4" />}
            data-testid="confirm-place-food-order-btn"
            onClick={() => {
              onSubmitOrder({
                items: selectedItems,
                specialInstructions: notes.trim() || undefined,
              });
              setNotes('');
              onClose();
            }}
          >
            Place Food Order · {formatINR(total)}
          </CrystalPrimaryButton>
        </div>
      </div>
    </GlassModal>
  );
};
