import React from 'react';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { UNAUTHORIZED_PORTAL_MESSAGE } from '../lib/authErrors';
import { getDefaultRouteForRole } from '../lib/roleGuards';
import { ButtonLink } from '../components/ui';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import type { UserRole } from '../types';

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  restaurant_owner: 'Restaurant Owner',
  restaurant_staff: 'Restaurant Staff',
  super_admin: 'Super Admin',
};

export const RoleNotAllowedPage: React.FC<{ requiredRoles?: UserRole[] }> = ({
  requiredRoles = [],
}) => {
  const { role } = useAuth();
  const homePath = getDefaultRouteForRole(role);

  return (
    <div className="min-h-screen bg-[var(--role-bg)] text-[var(--role-text)] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl bg-[var(--role-surface)] border border-[var(--role-border)] shadow-xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <RestoraLogo size="sm" />
        </div>

        <div className="mx-auto h-14 w-14 rounded-2xl bg-red-500/12 border border-red-500/25 flex items-center justify-center">
          <ShieldAlert className="h-7 w-7 text-[#DC2626]" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Access Restricted</h1>
          <p className="text-sm font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">
            {UNAUTHORIZED_PORTAL_MESSAGE}
          </p>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
            Signed in as{' '}
            <strong className="text-[var(--role-text)]">
              {role ? ROLE_LABELS[role] : 'Guest'}
            </strong>
            .{' '}
            {requiredRoles.length > 0 && (
              <>
                This workspace is restricted to{' '}
                <strong className="text-[var(--role-text)]">
                  {requiredRoles.map((r) => ROLE_LABELS[r]).join(' or ')}
                </strong>{' '}
                accounts.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <ButtonLink to={homePath} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Go to My Authorized Workspace
          </ButtonLink>
        </div>
      </div>
    </div>
  );
};
