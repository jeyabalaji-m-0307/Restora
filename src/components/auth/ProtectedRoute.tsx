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
  const { isDemoSession, loading, isAuthenticated, profile, role, user } = useAuth();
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
