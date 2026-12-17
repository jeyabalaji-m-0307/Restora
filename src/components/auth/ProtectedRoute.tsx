import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { canAccessRole, getLoginRouteForRole } from '../../lib/roleGuards';
import { Skeleton } from '../ui';
import { RoleNotAllowedPage } from '../../pages/RoleNotAllowedPage';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles = [],
  children,
}) => {
  const { isDemoSession, loading, isAuthenticated, profile, refreshProfile, role, signOut, user } =
    useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--role-bg)] p-8 max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56 w-full" rounded="2xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const targetLogin = getLoginRouteForRole(allowedRoles[0]);
    const nextUrl = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`${targetLogin}?next=${nextUrl}`} replace />;
  }

  if (!isDemoSession && !profile && user) {
    return (
      <div className="min-h-screen bg-[var(--role-bg)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl p-6 bg-white/80 dark:bg-[#241B17]/85 backdrop-blur-xl border border-[#6F4E37]/20 text-center space-y-4 shadow-xl">
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Completing Portal Sign-In
          </h2>
          <p className="text-xs text-[#5A463B] dark:text-[#E5E4E2]/80">
            Your session is active, but your RESTORA profile permissions have not finished syncing yet.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void refreshProfile()}
              className="px-4 py-2 rounded-xl bg-[#6F4E37] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              Retry Profile Sync
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 rounded-xl border border-[#6F4E37]/25 text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] hover:bg-black/5 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Enforce verified-email check on live sessions before unlocking protected features
  if (
    !isDemoSession &&
    user &&
    !user.email_confirmed_at &&
    !profile?.email_verified
  ) {
    const emailParam = user.email ? `email=${encodeURIComponent(user.email)}&` : '';
    const nextUrl = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/verify-email?${emailParam}next=${nextUrl}`} replace />;
  }

  if (allowedRoles.length > 0 && !canAccessRole(role, allowedRoles)) {
    return <RoleNotAllowedPage requiredRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
