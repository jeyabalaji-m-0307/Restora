import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, X } from 'lucide-react';
import { RestoraLogo } from '../brand/RestoraLogo';
import { LiquidGlassNavigation, type LiquidNavItem } from './LiquidGlassNavigation';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export interface GlassSidebarItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  badge?: string | number;
  end?: boolean;
  exactPaths?: string[];
  matchPaths?: string[];
}

export interface GlassSidebarProps {
  portalName: string;
  roleLabel: string;
  userName?: string;
  navItems: GlassSidebarItem[];
  onCloseMobile?: () => void;
  onLogout: () => void;
  layoutIdPrefix: string;
}

export const GlassSidebar: React.FC<GlassSidebarProps> = ({
  portalName,
  roleLabel,
  userName,
  navItems,
  onCloseMobile,
  onLogout,
  layoutIdPrefix,
}) => {
  const { mode, brandName } = useTheme();
  const { role } = useAuth();

  const liquidItems = useMemo<LiquidNavItem[]>(
    () =>
      navItems.map((item) => {
        const defaultExactPaths = item.to.endsWith('/dashboard')
          ? [item.to, item.to.replace(/\/dashboard$/, '')]
          : undefined;
        return {
          id: item.to,
          label: item.label,
          to: item.to,
          icon: item.icon,
          badge: item.badge,
          exact: item.end,
          exactPaths: item.exactPaths ?? defaultExactPaths,
          matchPaths: item.matchPaths,
        };
      }),
    [navItems]
  );

  return (
    <div className="flex flex-col h-full crystal-glass-strong border-r border-[#6F4E37]/14 dark:border-white/12">
      {/* Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#6F4E37]/12 dark:border-white/10">
        <Link to="/" className="inline-flex items-center">
          <RestoraLogo size="sm" light={mode === 'dark'} brandLabel={brandName} />
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation sidebar"
            className="lg:hidden h-9 w-9 rounded-xl inline-flex items-center justify-center hover:bg-[#6F4E37]/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Portal identity */}
      <div className="px-5 py-4 border-b border-[#6F4E37]/12 dark:border-white/10 bg-[#E6E0F0]/45 dark:bg-white/4">
        <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">{roleLabel}</p>
        <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5 truncate">
          {portalName}
        </p>
        {userName && (
          <p className="text-xs text-[var(--role-text-muted)] mt-0.5 truncate">{userName}</p>
        )}
      </div>

      {/* Primary Portal Navigation with Liquid Crystal Sliding Lens */}
      <div className="flex-1 p-3 overflow-y-auto">
        <LiquidGlassNavigation
          items={liquidItems}
          groupId={`portal-${layoutIdPrefix}`}
          orientation="vertical"
          ariaLabel={`${portalName} navigation`}
          onNavigate={onCloseMobile}
        />
      </div>

      {/* Footer actions */}
      <div className="p-3.5 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-1.5">
        {role !== 'restaurant_staff' && (
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-[#4A3323]/80 dark:text-[#E5E4E2]/80 hover:bg-[#E6E0F0]/60 dark:hover:bg-white/8 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <span>Customer Marketplace</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] hover:bg-[#9E3A33]/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};
