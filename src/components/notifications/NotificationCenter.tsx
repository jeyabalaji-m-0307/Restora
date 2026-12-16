import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, Sparkles, X } from 'lucide-react';
import { isDemoModeEnabled } from '../../config/environment';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { clampPopoverPosition, type PopoverRect } from '../../lib/crystalCalendar';
import type { CustomerNotificationItem } from '../../types/order';
import { LiquidGlassNotification } from './LiquidGlassNotification';

export interface NotificationCenterProps {
  className?: string;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ className = '' }) => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotification,
  } = useOrderTracking();

  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<PopoverRect | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const b = buttonRef.current.getBoundingClientRect();
    const desiredWidth = Math.min(410, window.innerWidth - 24);
    const leftAligned = b.right - desiredWidth;
    setRect(
      clampPopoverPosition(
        { top: b.top, bottom: b.bottom, left: leftAligned, width: b.width },
        desiredWidth,
        460,
        window.innerWidth,
        window.innerHeight,
        10,
        12
      )
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  const handleOpenBooking = (item: CustomerNotificationItem) => {
    markNotificationRead(item.id);
    setOpen(false);
    const params = new URLSearchParams();
    if (item.reservationId) params.set('booking', item.reservationId);
    params.set('track', '1');
    navigate(`/my-bookings?${params.toString()}`);
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="notification-bell-button"
        className={`relative h-10 w-10 rounded-2xl inline-flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 ${
          open
            ? 'crystal-mocha-surface text-white'
            : 'crystal-glass text-[#4A3323] dark:text-[#F4F1F8] hover:scale-105'
        }`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-[#6F4E37] text-[#F7F6F4] border-2 border-[#EDE9F5] dark:border-[#1A1412] text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-sm"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && rect && (
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-label="Notification Center"
                data-testid="notification-center-panel"
                initial={{ opacity: 0, y: rect.placement === 'top' ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: rect.placement === 'top' ? 6 : -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  zIndex: 95,
                }}
                className="crystal-popover rounded-3xl overflow-hidden"
              >
                {/* Panel Header */}
                <div className="px-4 py-3.5 border-b border-[#6F4E37]/14 dark:border-white/12 flex items-center justify-between gap-2 bg-[#E6E0F0]/55 dark:bg-white/5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Order &amp; Dining Alerts
                      </h3>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6F4E37] text-white tabular-nums">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                      {isDemoModeEnabled()
                        ? 'Simulated alerts for demo orders & bookings'
                        : 'Real-time account, booking, and kitchen alerts'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10 transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <CheckCheck className="h-3.5 w-3.5 shrink-0" />
                        Mark all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close notifications"
                      className="h-8 w-8 rounded-xl inline-flex items-center justify-center text-[#4A3323] dark:text-[#F4F1F8] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10 transition cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Notification List */}
                <div className="p-3 space-y-2.5 max-h-[360px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <div className="h-11 w-11 rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center mx-auto">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                        You&apos;re all caught up
                      </p>
                      <p className="text-xs text-[var(--role-text-muted)] max-w-[240px] mx-auto">
                        Order status updates, kitchen progress, and reservation alerts appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <LiquidGlassNotification
                        key={item.id}
                        notification={item}
                        compact
                        onMarkRead={markNotificationRead}
                        onClear={clearNotification}
                        onOpenBooking={handleOpenBooking}
                      />
                    ))
                  )}
                </div>

                {/* Panel Footer */}
                <div className="px-4 py-2.5 border-t border-[#6F4E37]/12 dark:border-white/10 bg-white/55 dark:bg-black/20 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate('/notifications');
                    }}
                    className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                  >
                    All Notifications →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate('/my-bookings');
                    }}
                    className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                  >
                    View My Bookings
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
