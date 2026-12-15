import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  FileText,
  Flame,
  ReceiptText,
  Sparkles,
  Timer,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import {
  canTransitionKotStatus,
  getElapsedMinutes,
  getNextKotAction,
  getOrderPriority,
  getPreparationDurationMinutes,
  getTargetPrepMinutes,
  isOrderDelayed,
  type KotPriority,
} from '../../services/kitchen/kdsService';
import { formatShortClock } from '../../services/notifications/notificationService';
import type {
  KotReceiptStatus,
  OrderItemPrepStatus,
  TrackedFoodOrder,
} from '../../types/order';

function getKotStatusLabel(status: KotReceiptStatus): string {
  switch (status) {
    case 'not_generated':
      return 'Not Generated';
    case 'generated':
      return 'New KOT';
    case 'received':
      return 'Received';
    case 'preparing':
      return 'Preparing';
    case 'ready_to_serve':
      return 'Ready to Serve';
    case 'completed':
      return 'Completed';
  }
}

function getKotStatusTone(status: KotReceiptStatus): string {
  switch (status) {
    case 'not_generated':
      return 'bg-[#E5E4E2]/90 text-[#5A463B] dark:bg-white/10 dark:text-[#E5E4E2]';
    case 'generated':
    case 'received':
      return 'bg-[#E6E0F0] text-[#4A3323] dark:bg-[#3A2E46] dark:text-[#F4F1F8]';
    case 'preparing':
      return 'bg-[#6F4E37]/16 text-[#4A3323] border border-[#6F4E37]/30 dark:bg-[#6F4E37]/35 dark:text-[#F4F1F8]';
    case 'ready_to_serve':
      return 'bg-[#6F4E37] text-white';
    case 'completed':
      return 'bg-[#3E6B52]/16 text-[#2C4F3B] border border-[#3E6B52]/30 dark:bg-[#3E6B52]/30 dark:text-[#CFE8D9]';
  }
}

function getPriorityStyle(priority: KotPriority): { label: string; className: string } {
  switch (priority) {
    case 'vip':
      return {
        label: 'VIP',
        className:
          'bg-[#6F4E37] text-white border border-white/20',
      };
    case 'rush':
      return {
        label: 'Rush',
        className:
          'bg-[#8F352E]/15 text-[#7A2721] dark:bg-[#8F352E]/35 dark:text-[#F8C6C1] border border-[#8F352E]/35',
      };
    default:
      return {
        label: 'Standard',
        className:
          'bg-[#E5E4E2]/80 text-[#4A3323] dark:bg-white/10 dark:text-[#E5E4E2] border border-[#6F4E37]/15',
      };
  }
}

function getItemPrepBadge(status: OrderItemPrepStatus): { label: string; tone: string } {
  switch (status) {
    case 'queued':
      return {
        label: 'Queued',
        tone: 'bg-[#E5E4E2]/90 text-[#4A3323] dark:bg-white/10 dark:text-[#E5E4E2]',
      };
    case 'preparing':
      return {
        label: 'Preparing',
        tone: 'bg-[#6F4E37]/18 text-[#4A3323] dark:bg-[#6F4E37]/40 dark:text-[#F4F1F8]',
      };
    case 'ready':
      return {
        label: 'Ready',
        tone: 'bg-[#6F4E37] text-white',
      };
    case 'served':
      return {
        label: 'Served',
        tone: 'bg-[#3E6B52]/18 text-[#2C4F3B] dark:bg-[#3E6B52]/35 dark:text-[#CFE8D9]',
      };
  }
}

export interface KOTStatusCardProps {
  order: TrackedFoodOrder;
  compact?: boolean;
}

export const KOTStatusCard: React.FC<KOTStatusCardProps> = ({ order, compact = false }) => {
  const generatedClock = formatShortClock(order.kotGeneratedAt);
  const receivedClock = formatShortClock(order.kotReceivedAt);

  return (
    <div
      className={`rounded-2xl border border-[#6F4E37]/16 dark:border-white/12 bg-gradient-to-br from-[#E6E0F0]/55 via-white/75 to-[#E5E4E2]/58 dark:from-[#2D2436]/80 dark:via-[#261E1A]/85 dark:to-[#221A16]/85 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
          <FileText className="h-3.5 w-3.5" />
          Kitchen Order Ticket (KOT)
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getKotStatusTone(
            order.kotStatus
          )}`}
        >
          {getKotStatusLabel(order.kotStatus)}
        </span>
      </div>

      {order.kotNumber ? (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {order.kotNumber}
            </p>
            <span className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
              {order.items.reduce((acc, i) => acc + i.quantity, 0)} dishes
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--role-text-muted)]">
            {generatedClock && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Sent {generatedClock}
              </span>
            )}
            {receivedClock && (
              <span className="inline-flex items-center gap-1">
                <ChefHat className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
                Ack {receivedClock}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
          KOT will be issued to the kitchen as soon as {order.assignedStaff.name} accepts and sends your order.
        </p>
      )}
    </div>
  );
};

export interface KOTCardProps {
  order: TrackedFoodOrder;
  nowMs?: number;
  compactBoard?: boolean;
  onUpdateKotStatus: (
    orderId: string,
    kotStatus: Exclude<KotReceiptStatus, 'not_generated' | 'generated'>
  ) => void;
  onAcceptNewOrder?: (orderId: string) => void;
  onToggleItemPrep?: (orderId: string, itemId: string) => void;
}

export const KOTCard: React.FC<KOTCardProps> = ({
  order,
  nowMs = Date.now(),
  compactBoard = false,
  onUpdateKotStatus,
  onAcceptNewOrder,
  onToggleItemPrep,
}) => {
  const prefersReduced = useReducedMotion();
  const acceptingStaff = order.acceptedByStaff?.name ?? order.assignedStaff.name;
  const placedTime = formatShortClock(order.placedAt);
  const elapsedMin = getElapsedMinutes(order, nowMs);
  const prepDurationMin = getPreparationDurationMinutes(order, nowMs);
  const targetMin = getTargetPrepMinutes(order);
  const delayed = isOrderDelayed(order, nowMs);
  const priority = getOrderPriority(order, nowMs);
  const priorityBadge = getPriorityStyle(priority);
  const nextAction = getNextKotAction(order.kotStatus);

  const handlePrimaryTransition = () => {
    if (order.kotStatus === 'not_generated' && onAcceptNewOrder) {
      onAcceptNewOrder(order.id);
      return;
    }
    if (!nextAction) return;
    if (!canTransitionKotStatus(order.kotStatus, nextAction.nextStatus)) return;
    onUpdateKotStatus(order.id, nextAction.nextStatus);
  };

  return (
    <motion.article
      layout={!prefersReduced}
      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      data-testid={`kot-card-${order.kotNumber ?? order.orderNumber}`}
      data-kot-status={order.kotStatus}
      className={`rounded-3xl ${
        compactBoard ? 'p-4' : 'p-5'
      } flex flex-col justify-between gap-3.5 border transition-all ${
        delayed
          ? 'crystal-glass-strong border-[#8F352E]/50 ring-1 ring-[#8F352E]/25'
          : order.kotStatus === 'ready_to_serve'
          ? 'crystal-glass-strong border-[#6F4E37]/50 ring-2 ring-[#6F4E37]/20'
          : 'crystal-glass-strong border-white/75 dark:border-white/15'
      }`}
    >
      <div className="space-y-3">
        {/* Top Ticket Bar: Large KOT # + Priority + Status */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`font-mono ${
                  compactBoard ? 'text-base' : 'text-lg'
                } font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8] whitespace-nowrap`}
              >
                {order.kotNumber ?? 'KOT-PENDING'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${priorityBadge.className}`}
              >
                {priorityBadge.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="font-mono text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                {order.orderNumber}
              </span>
              <span className="text-[11px] text-[var(--role-text-muted)]">·</span>
              <span className="px-2 py-0.5 rounded-md bg-[#6F4E37] text-white text-[11px] font-extrabold whitespace-nowrap">
                Table {order.tableNumber}
              </span>
            </div>
          </div>

          <span
            className={`px-2 py-1 rounded-xl text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 ${getKotStatusTone(
              order.kotStatus
            )}`}
          >
            {getKotStatusLabel(order.kotStatus)}
          </span>
        </div>

        {/* Live Waiting Timer & Delayed Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-white/72 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
            <Timer className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>
              {order.kotStatus === 'completed'
                ? `Completed in ${elapsedMin}m`
                : `${elapsedMin}m elapsed`}
            </span>
          </span>

          <span className="text-[var(--role-text-muted)] font-semibold tabular-nums">
            {prepDurationMin !== null && order.kotStatus !== 'completed'
              ? `Prep ${prepDurationMin}m / Target ${targetMin}m`
              : `Target ${targetMin}m`}
          </span>

          {delayed && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#8F352E]/15 text-[#7A2721] dark:bg-[#8F352E]/35 dark:text-[#F8C6C1] text-[10px] font-extrabold">
              <AlertTriangle className="h-3 w-3" />
              Delayed
            </span>
          )}
        </div>

        {/* Guest, Waiter & Time Metadata */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] px-1">
          <div className="truncate">
            <span className="text-[var(--role-text-muted)]">Guest: </span>
            <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">
              {order.customerName} ({order.guestCount})
            </strong>
          </div>
          <div className="flex items-center justify-end gap-1 text-[var(--role-text-muted)]">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="tabular-nums">{placedTime}</span>
          </div>
          <div className="col-span-2 flex items-center gap-1.5 text-[var(--role-text-muted)] truncate">
            <UserCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
            <span className="truncate">
              Waiter: <strong className="text-[#2C1E15] dark:text-[#F4F1F8]">{acceptingStaff}</strong> ·{' '}
              {order.section}
            </span>
          </div>
        </div>

        {/* Special Kitchen Preparation Notes */}
        <div className="px-3 py-2 rounded-2xl bg-[#E6E0F0]/75 dark:bg-[#32273D]/70 border border-[#6F4E37]/20 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          <span className="font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] uppercase text-[10px] tracking-wider block">
            Special Instructions
          </span>
          <span className="font-medium leading-snug">
            {order.specialInstructions || 'Standard chef preparation · No allergen notes'}
          </span>
        </div>

        {/* Prominent Itemized Dishes */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)] px-1">
            <span>Dishes ({order.items.reduce((s, i) => s + i.quantity, 0)})</span>
            <span>Tap item to update prep</span>
          </div>
          <ul className="space-y-1.5">
            {order.items.map((item) => {
              const badge = getItemPrepBadge(item.prepStatus);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={order.kotStatus === 'completed'}
                    onClick={() => onToggleItemPrep?.(order.id, item.id)}
                    className="w-full px-3 py-2 rounded-2xl bg-white/78 dark:bg-white/6 hover:bg-[#E6E0F0]/75 dark:hover:bg-white/12 border border-[#6F4E37]/14 dark:border-white/10 flex items-start justify-between gap-2.5 text-left transition cursor-pointer disabled:cursor-default disabled:opacity-80"
                  >
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="h-6 min-w-[28px] px-1.5 rounded-lg bg-[#6F4E37] text-white text-xs font-extrabold inline-flex items-center justify-center tabular-nums shrink-0 mt-0.5">
                        {item.quantity}x
                      </span>
                      <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] leading-snug break-words min-w-0 flex-1">
                        {item.name}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap mt-0.5 ${badge.tone}`}
                    >
                      {badge.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Strict Sequential KDS Workflow Transition Control */}
      <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-2">
        {order.kotStatus === 'not_generated' && onAcceptNewOrder ? (
          <button
            type="button"
            data-testid={`kot-advance-${order.orderNumber}`}
            onClick={handlePrimaryTransition}
            className="w-full h-11 px-4 rounded-2xl crystal-mocha-surface text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            <ReceiptText className="h-4 w-4" />
            <span>Accept &amp; Issue KOT</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : nextAction ? (
          <button
            type="button"
            data-testid={`kot-advance-${order.kotNumber ?? order.orderNumber}`}
            onClick={handlePrimaryTransition}
            className="w-full h-11 px-4 rounded-2xl crystal-mocha-surface text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            {nextAction.nextStatus === 'received' && <ReceiptText className="h-4 w-4" />}
            {nextAction.nextStatus === 'preparing' && <Flame className="h-4 w-4" />}
            {nextAction.nextStatus === 'ready_to_serve' && <BellRing className="h-4 w-4" />}
            {nextAction.nextStatus === 'completed' && <UtensilsCrossed className="h-4 w-4" />}
            <span>{nextAction.label}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="w-full h-10 px-3 rounded-2xl bg-[#3E6B52]/15 dark:bg-[#3E6B52]/25 text-[#2C4F3B] dark:text-[#CFE8D9] text-xs font-extrabold inline-flex items-center justify-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            <span>Served &amp; Completed</span>
          </div>
        )}

        {/* Compact 4-stage visual progress dots */}
        <div className="grid grid-cols-4 gap-1" aria-label="Kitchen ticket stage progress">
          {(['received', 'preparing', 'ready_to_serve', 'completed'] as const).map((st, idx) => {
            const rankMap: Record<KotReceiptStatus, number> = {
              not_generated: -1,
              generated: -1,
              received: 0,
              preparing: 1,
              ready_to_serve: 2,
              completed: 3,
            };
            const reached = rankMap[order.kotStatus] >= idx;
            return (
              <span
                key={st}
                className={`h-1.5 rounded-full transition-colors ${
                  reached
                    ? 'bg-[#6F4E37] dark:bg-[#E6E0F0]'
                    : 'bg-[#6F4E37]/15 dark:bg-white/12'
                }`}
              />
            );
          })}
        </div>
      </div>
    </motion.article>
  );
};
