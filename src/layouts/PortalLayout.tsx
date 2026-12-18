import React, { useEffect, useId, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bell, Database, LogOut, Menu, X } from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import { Badge, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { NotificationItem } from '../types';

export interface PortalNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface PortalLayoutProps {
  portalName: string;
  roleLabel: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  portalName,
  roleLabel,
  navItems,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { toast } = useToast();
  const notifChannelSuffix = useId().replace(/:/g, '');

  const activeNav = navItems.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );

  // Real-time user-scoped notifications via Supabase Realtime
  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;

    supabase
      .from('notifications')
      .select('id, user_id, restaurant_id, type, title, message, metadata, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(15)
      .then(({ data }) => {
        if (active && data) {
          setNotifications(data as NotificationItem[]);
        }
      });

    const channel = supabase
      .channel(`notifications:${user.id}:${notifChannelSuffix}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const item = payload.new as NotificationItem;
          setNotifications((prev) => [item, ...prev.slice(0, 19)]);
          toast({ title: item.title, description: item.message, variant: 'info' });
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase?.removeChannel(channel);
    };
  }, [notifChannelSuffix, toast, user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    if (!supabase || !user || unreadCount === 0) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: 'Signed out', variant: 'info' });
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full crystal-glass-strong border-r border-[var(--role-border)]">
      <div className="h-16 px-5 border-b border-[var(--role-border)] flex items-center justify-between">
        <Link to="/" className="inline-flex">
          <RestoraLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close portal navigation"
          className="lg:hidden h-9 w-9 rounded-lg inline-flex items-center justify-center text-[var(--role-text-muted)] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-[var(--role-border)]">
        <p className="text-xs font-medium text-[var(--role-text-muted)]">{roleLabel}</p>
        <p className="text-sm font-bold text-[var(--role-text)] mt-0.5">{portalName}</p>
        {profile && (
          <p className="text-xs text-[var(--role-text-muted)] mt-1 truncate">{profile.full_name || profile.email}</p>
        )}
      </div>

      <nav aria-label={`${portalName} navigation`} className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#6F4E37]/12 dark:bg-cyan-400/14 text-[#6F4E37] dark:text-[#E6E0F0] font-semibold'
                  : 'text-[var(--role-text-muted)] hover:bg-[#6F4E37]/8 dark:hover:bg-white/8 hover:text-[var(--role-text)]'
              }`
            }
          >
            <span className="shrink-0 inline-flex">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-[var(--role-border)] space-y-1.5">
        {!isSupabaseConfigured && (
          <Link
            to="/setup"
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FEF7EC] dark:bg-amber-500/15 border border-[#D97706]/20 text-xs font-semibold text-[#B45309] dark:text-amber-200 hover:brightness-95 transition-colors"
          >
            <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Connect Supabase</span>
          </Link>
        )}
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--role-text-muted)] hover:bg-[#6F4E37]/8 dark:hover:bg-white/8 hover:text-[var(--role-text)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Marketplace</span>
        </Link>
        {user && (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--role-text-muted)] hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--role-bg)] text-[var(--role-text)]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={`${portalName} menu`}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] shadow-2xl"
            >
              {sidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 crystal-glass-strong border-b border-[var(--role-border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open portal sidebar"
              className="lg:hidden h-9 w-9 rounded-lg inline-flex items-center justify-center text-[var(--role-text)] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--role-text-muted)] hidden sm:inline whitespace-nowrap">
                {portalName}
              </span>
              <span className="text-[var(--role-text-muted)]/50 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[var(--role-text)] truncate">
                {activeNav?.label ?? 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            {user && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((open) => !open);
                    if (!notifOpen) void markAllRead();
                  }}
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative h-9 w-9 rounded-xl inline-flex items-center justify-center text-[var(--role-text-muted)] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#6F4E37] dark:bg-cyan-500 text-white dark:text-slate-950 text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl crystal-glass-strong border border-[var(--role-border)] shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--role-border)]">
                      <span className="text-xs font-bold text-[var(--role-text)]">Notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[var(--role-text-muted)] hover:text-[var(--role-text)] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--role-text-muted)] py-6 text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      <ul className="space-y-2 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="p-2.5 rounded-xl bg-[#6F4E37]/6 dark:bg-white/[0.05] text-xs">
                            <p className="font-semibold text-[var(--role-text)]">{n.title}</p>
                            <p className="text-[var(--role-text-muted)] mt-0.5">{n.message}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            <Badge variant={isSupabaseConfigured ? 'forest' : 'warning'}>
              {isSupabaseConfigured ? 'Live Supabase' : 'Supabase required'}
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
