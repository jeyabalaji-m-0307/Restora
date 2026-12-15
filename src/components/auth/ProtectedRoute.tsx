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
  const { loading, isAuthenticated, role } = useAuth();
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

  if (allowedRoles.length > 0 && !canAccessRole(role, allowedRoles)) {
    return <RoleNotAllowedPage requiredRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
