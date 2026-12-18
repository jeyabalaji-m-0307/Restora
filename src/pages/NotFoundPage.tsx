import React from 'react';
import { Compass, Home, LogIn } from 'lucide-react';
import { ButtonLink } from '../components/ui';
import { RestoraLogo } from '../components/brand/RestoraLogo';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[75vh] bg-[var(--role-bg)] text-[var(--role-text)] flex items-center justify-center px-6 py-16">
      <div className="max-w-lg w-full rounded-3xl crystal-glass-strong border border-[var(--role-border)] shadow-xl p-8 sm:p-10 text-center space-y-5">
        <div className="flex justify-center">
          <RestoraLogo size="sm" />
        </div>
        <p className="font-mono text-5xl font-bold tracking-tight text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
          404
        </p>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            This table isn&apos;t on our floor plan
          </h1>
          <p className="text-sm text-[var(--role-text-muted)]">
            The page or link you followed may have moved. Explore our Indian heritage dining rooms or return to RESTORA Home.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <ButtonLink to="/" leftIcon={<Home className="h-4 w-4" />}>
            Back to Home
          </ButtonLink>
          <ButtonLink to="/restaurants" variant="outline" leftIcon={<Compass className="h-4 w-4" />}>
            Explore Restaurants
          </ButtonLink>
          <ButtonLink to="/login" variant="ghost" leftIcon={<LogIn className="h-4 w-4" />}>
            Guest Sign In
          </ButtonLink>
        </div>
      </div>
    </div>
  );
};
