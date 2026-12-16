import React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Shield, Store, UserCheck, UserPlus, UserRound } from 'lucide-react';

export type RestoraAuthSection = 'customer' | 'register' | 'owner' | 'staff' | 'admin';

export interface UnifiedAuthFooterStripProps {
  activeSection: RestoraAuthSection;
  nextPath?: string | null;
  showForgotPassword?: boolean;
  showSessionPersistenceNote?: boolean;
  className?: string;
}

export const UnifiedAuthFooterStrip: React.FC<UnifiedAuthFooterStripProps> = ({
  activeSection,
  nextPath,
  showForgotPassword = true,
  showSessionPersistenceNote = true,
  className = '',
}) => {
  const loginHref = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login';
  const registerHref = nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register';

  const sections: Array<{
    id: RestoraAuthSection;
    label: string;
    to: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'customer',
      label: 'Customer Sign In',
      to: loginHref,
      icon: <UserRound className="h-3.5 w-3.5" />,
    },
    {
      id: 'register',
      label: 'Create Account',
      to: registerHref,
      icon: <UserPlus className="h-3.5 w-3.5" />,
    },
    {
      id: 'owner',
      label: 'Owner Portal',
      to: '/owner',
      icon: <Store className="h-3.5 w-3.5" />,
    },
    {
      id: 'staff',
      label: 'Staff Portal',
      to: '/staff',
      icon: <UserCheck className="h-3.5 w-3.5" />,
    },
    {
      id: 'admin',
      label: 'Admin Centre',
      to: '/admin',
      icon: <Shield className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div
      data-testid="unified-auth-strip"
      className={`pt-4 mt-4 border-t border-[#6F4E37]/14 dark:border-white/12 space-y-3 ${className}`}
    >
      {(showForgotPassword || showSessionPersistenceNote) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          {showSessionPersistenceNote && (
            <span className="text-[var(--role-text-muted)]">
              Session persists automatically via Supabase Auth
            </span>
          )}
          {showForgotPassword && (
            <Link
              to="/forgot-password"
              className="inline-flex items-center gap-1 font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              <KeyRound className="h-3 w-3" />
              Forgot Password?
            </Link>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--role-text-muted)]">
          Unified RESTORA Access
        </p>
        <div className="flex flex-wrap gap-1.5">
          {sections.map((sec) => {
            const isActive = sec.id === activeSection;
            return (
              <Link
                key={sec.id}
                to={sec.to}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all duration-150 ${
                  isActive
                    ? 'crystal-mocha-surface text-white border border-white/25'
                    : 'bg-[#E6E0F0]/55 dark:bg-white/8 text-[#3B281B] dark:text-[#E5E4E2] border border-[#6F4E37]/12 dark:border-white/10 hover:bg-[#E6E0F0]/85 dark:hover:bg-white/14'
                }`}
              >
                {sec.icon}
                <span>{sec.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};
