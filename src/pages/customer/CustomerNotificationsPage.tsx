import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
} from '../../components/crystal';
import { LiquidGlassNotification } from '../../components/notifications/LiquidGlassNotification';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import type { CustomerNotificationItem } from '../../types/order';

type FilterGroup = 'all' | 'unread' | 'bookings' | 'orders' | 'account' | 'payments';

const CATEGORY_LABELS: Record<FilterGroup, string> = {
  all: 'All Notifications',
  unread: 'Unread Only',
  bookings: 'Reservations',
  orders: 'Orders & Kitchen',
  account: 'Verification & Account',
  payments: 'Payments & Refunds',
};

function matchesGroup(n: CustomerNotificationItem, group: FilterGroup): boolean {
  if (group === 'all') return true;
  if (group === 'unread') return !n.read;
  const cat = n.category;
  if (group === 'bookings') {
    return [
      'reservation',
      'booking_confirmation',
      'booking_cancellation',
      'booking_modification',
      'reservation_reminder',
      'hotel_announcement',
    ].includes(cat);
  }
  if (group === 'orders') {
    return [
      'order_placed',
      'accepted_by_staff',
      'order_accepted',
      'kot_sent',
      'preparing',
      'food_preparation_started',
      'ready_to_serve',
      'served',
      'staff_assignment',
      'service_request',
    ].includes(cat);
  }
  if (group === 'account') {
    return ['account_registration', 'email_verification', 'mobile_verification'].includes(cat);
  }
  if (group === 'payments') {
    return ['payment_confirmation', 'refund_update'].includes(cat);
  }
  return true;
}

export const CustomerNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotification,
  } = useOrderTracking();

  const [activeGroup, setActiveGroup] = useState<FilterGroup>('all');

  const filtered = useMemo(
    () => notifications.filter((n) => matchesGroup(n, activeGroup)),
    [activeGroup, notifications]
  );

  const handleOpenBooking = (item: CustomerNotificationItem) => {
    markNotificationRead(item.id);
    if (item.reservationId) {
      navigate(`/my-bookings?highlight=${encodeURIComponent(item.reservationId)}`);
    } else if (item.orderId) {
      navigate(`/my-bookings?tab=orders&orderId=${encodeURIComponent(item.orderId)}`);
    } else if (
      item.category === 'email_verification' ||
      item.category === 'mobile_verification' ||
      item.category === 'account_registration'
    ) {
      navigate('/profile/personal-info');
    } else if (item.category === 'payment_confirmation' || item.category === 'refund_update') {
      navigate('/profile/payment-history');
    } else {
      navigate('/my-bookings');
    }
  };

  return (
    <div
      className="pt-28 pb-16 max-w-5xl mx-auto px-4 sm:px-6 space-y-6"
      data-testid="customer-notifications-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            <span>RESTORA Real-Time Inbox</span>
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1">
            Notifications &amp; Live Alerts
          </h1>
          <p className="text-xs sm:text-sm text-[var(--role-text-muted)] mt-1">
            {unreadCount > 0
              ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} synchronized from your RESTORA account.`
              : 'All caught up — real-time updates for verification, bookings, kitchen prep, and payments appear here.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/profile/personal-info">
            <CrystalSecondaryButton size="sm" leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}>
              Preferences
            </CrystalSecondaryButton>
          </Link>
          {unreadCount > 0 && (
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
              onClick={markAllNotificationsRead}
              data-testid="notifications-mark-all-btn"
            >
              Mark All as Read
            </CrystalPrimaryButton>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(CATEGORY_LABELS) as FilterGroup[]).map((group) => {
          const isSelected = activeGroup === group;
          const groupCount = notifications.filter((n) => matchesGroup(n, group)).length;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setActiveGroup(group)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                isSelected
                  ? 'crystal-mocha-surface text-white'
                  : 'bg-white/75 dark:bg-white/10 border border-[#6F4E37]/20 text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/50'
              }`}
            >
              {CATEGORY_LABELS[group]} ({groupCount})
            </button>
          );
        })}
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <GlassCard variant="strong" className="p-10 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center mx-auto">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No notifications in this category
          </h2>
          <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
            Your real-time verification confirmations, booking updates, kitchen preparation events,
            and payment receipts will stream here automatically.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <LiquidGlassNotification
              key={item.id}
              notification={item}
              onMarkRead={markNotificationRead}
              onClear={clearNotification}
              onOpenBooking={handleOpenBooking}
            />
          ))}
        </div>
      )}
    </div>
  );
};
