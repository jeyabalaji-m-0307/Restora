import React from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  ExternalLink,
  FileText,
  Flame,
  ReceiptText,
  Sparkles,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  formatRelativeNotificationTime,
  formatShortClock,
  getOrderNotificationCopy,
  getOrderStatusNotificationTitle,
} from '../../services/notifications/notificationService';
import type {
  CustomerNotificationCategory,
  CustomerNotificationItem,
  TrackedFoodOrder,
  TrackedOrderStatus,
} from '../../types/order';

function getCategoryIcon(category: CustomerNotificationCategory): React.ReactNode {
  switch (category) {
    case 'order_placed':
    case 'payment_confirmation':
    case 'refund_update':
      return <ReceiptText className="h-4 w-4" />;
    case 'accepted_by_staff':
    case 'order_accepted':
    case 'staff_assignment':
      return <UserCheck className="h-4 w-4" />;
    case 'kot_sent':
      return <FileText className="h-4 w-4" />;
    case 'preparing':
    case 'food_preparation_started':
      return <Flame className="h-4 w-4" />;
    case 'ready_to_serve':
    case 'reservation_reminder':
      return <BellRing className="h-4 w-4" />;
    case 'served':
      return <UtensilsCrossed className="h-4 w-4" />;
    case 'reservation':
    case 'booking_confirmation':
    case 'booking_modification':
    case 'account_registration':
    case 'email_verification':
    case 'mobile_verification':
      return <CheckCircle2 className="h-4 w-4" />;
    case 'booking_cancellation':
      return <X className="h-4 w-4" />;
    case 'service_request':
    case 'hotel_announcement':
      return <Sparkles className="h-4 w-4" />;
    default:
      return <Bell className="h-4 w-4" />;
  }
}

export interface LiquidGlassNotificationProps {
  notification: CustomerNotificationItem;
  onMarkRead?: (id: string) => void;
  onClear?: (id: string) => void;
  onOpenBooking?: (notification: CustomerNotificationItem) => void;
  compact?: boolean;
}

export const LiquidGlassNotification: React.FC<LiquidGlassNotificationProps> = ({
  notification,
  onMarkRead,
  onClear,
  onOpenBooking,
  compact = false,
}) => {
  const isReady = notification.category === 'ready_to_serve';
  const isUnread = !notification.read;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2 }}
      className={`relative rounded-2xl border transition-all ${
        compact ? 'p-3' : 'p-3.5'
      } ${
        isReady
          ? 'bg-gradient-to-br from-[#6F4E37]/14 via-[#E6E0F0]/88 to-white/90 dark:from-[#6F4E37]/34 dark:via-[#2E2438]/92 dark:to-[#241C18]/92 border-[#6F4E37]/45 shadow-[0_10px_28px_-12px_rgba(111,78,55,0.45)]'
          : isUnread
          ? 'bg-gradient-to-br from-[#E6E0F0]/85 via-white/86 to-[#E5E4E2]/70 dark:from-[#33273E]/88 dark:via-[#281F1A]/88 dark:to-[#241C18]/86 border-[#6F4E37]/32 dark:border-[#E6E0F0]/28'
          : 'bg-white/62 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border ${
            isReady
              ? 'crystal-mocha-surface text-white border-white/25'
              : isUnread
              ? 'bg-[#6F4E37]/12 dark:bg-[#E6E0F0]/15 text-[#6F4E37] dark:text-[#E6E0F0] border-[#6F4E37]/25'
              : 'bg-[#E6E0F0]/65 dark:bg-white/10 text-[#6F4E37] dark:text-[#E5E4E2] border-white/60 dark:border-white/10'
          }`}
        >
          {getCategoryIcon(notification.category)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5">
              {isUnread && (
                <span
                  aria-label="Unread"
                  className="h-2 w-2 rounded-full bg-[#6F4E37] dark:bg-[#E6E0F0] shrink-0"
                />
              )}
              <p className="text-xs sm:text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                {notification.title}
              </p>
            </div>
            <span className="text-[11px] font-medium text-[var(--role-text-muted)] whitespace-nowrap shrink-0">
              {formatRelativeNotificationTime(notification.timestamp)}
            </span>
          </div>

          <p className="text-xs text-[#4A3323]/90 dark:text-[#E5E4E2]/85 mt-1 leading-relaxed">
            {notification.description}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
              <span className="truncate max-w-[165px]">{notification.restaurantName}</span>
              {notification.tableNumber && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#E6E0F0]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#F4F1F8]">
                  Table {notification.tableNumber}
                </span>
              )}
              {notification.orderNumber && (
                <span className="font-mono text-[10px] text-[var(--role-text-muted)]">
                  {notification.orderNumber}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {onOpenBooking && notification.reservationId && (
                <button
                  type="button"
                  onClick={() => onOpenBooking(notification)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#6F4E37] text-white hover:brightness-110 transition cursor-pointer"
                >
                  Open Booking
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
              {isUnread && onMarkRead && (
                <button
                  type="button"
                  onClick={() => onMarkRead(notification.id)}
                  title="Mark as read"
                  aria-label={`Mark ${notification.title} as read`}
                  className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0] hover:bg-[#6F4E37]/12 dark:hover:bg-white/10 transition cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              )}
              {onClear && (
                <button
                  type="button"
                  onClick={() => onClear(notification.id)}
                  title="Dismiss notification"
                  aria-label={`Dismiss ${notification.title}`}
                  className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[var(--role-text-muted)] hover:bg-[#6F4E37]/12 dark:hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export interface OrderStatusNotificationProps {
  status: TrackedOrderStatus;
  staffName?: string;
  timestamp?: string;
  kotNumber?: string;
  className?: string;
}

export const OrderStatusNotification: React.FC<OrderStatusNotificationProps> = ({
  status,
  staffName,
  timestamp,
  kotNumber,
  className = '',
}) => {
  const title = getOrderStatusNotificationTitle(status);
  const message = getOrderNotificationCopy(status, staffName);
  const timeLabel = formatShortClock(timestamp);

  return (
    <motion.div
      key={`${status}-${staffName ?? ''}`}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`rounded-2xl p-3.5 sm:p-4 border border-[#6F4E37]/20 dark:border-[#E6E0F0]/20 bg-gradient-to-r from-[#E6E0F0]/72 via-white/82 to-[#E5E4E2]/62 dark:from-[#2F2539]/85 dark:via-[#271F1A]/85 dark:to-[#241C18]/85 backdrop-blur-md ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-xl bg-[#6F4E37] text-white flex items-center justify-center shrink-0 shadow-sm">
          {getCategoryIcon(status)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Latest Update
              </span>
              <span className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                · {title}
              </span>
              {kotNumber && (
                <span className="px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold bg-[#6F4E37]/12 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]">
                  {kotNumber}
                </span>
              )}
            </div>
            {timeLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--role-text-muted)]">
                <Clock className="h-3 w-3" />
                {timeLabel}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#3B281B] dark:text-[#F4F1F8]/90 mt-1 leading-relaxed">
            {message}
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export interface ReadyToServeAlertProps {
  order: TrackedFoodOrder;
  onAcknowledge?: () => void;
}

export const ReadyToServeAlert: React.FC<ReadyToServeAlertProps> = ({
  order,
  onAcknowledge,
}) => {
  const staffName = order.acceptedByStaff?.name ?? order.assignedStaff.name;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl p-4 sm:p-5 border-2 border-[#6F4E37]/45 dark:border-[#E6E0F0]/45 bg-gradient-to-r from-[#6F4E37]/16 via-[#E6E0F0]/90 to-white/92 dark:from-[#6F4E37]/38 dark:via-[#32273D]/92 dark:to-[#241C18]/92 shadow-[0_14px_34px_-12px_rgba(111,78,55,0.4)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="relative h-11 w-11 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
            <Bell className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#E6E0F0] border-2 border-[#6F4E37] animate-ping" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#E6E0F0] border-2 border-[#6F4E37]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#6F4E37] text-white">
                <ChefHat className="h-3 w-3" />
                Ready to Serve
              </span>
              <span className="text-xs font-mono font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                {order.orderNumber} · Table {order.tableNumber}
              </span>
            </div>
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5 leading-snug">
              {getOrderNotificationCopy('ready_to_serve', staffName)}
            </p>
            <p className="text-xs text-[var(--role-text-muted)] mt-1">
              Assigned server: <span className="font-semibold text-[#4A3323] dark:text-[#E6E0F0]">{staffName}</span>
              {order.kotNumber ? ` · Ticket ${order.kotNumber}` : ''}
            </p>
          </div>
        </div>

        {onAcknowledge && (
          <button
            type="button"
            onClick={onAcknowledge}
            className="px-4 py-2 rounded-xl crystal-mocha-surface text-white text-xs font-bold whitespace-nowrap self-start sm:self-center hover:brightness-110 transition cursor-pointer"
          >
            Got It
          </button>
        )}
      </div>
    </motion.div>
  );
};
