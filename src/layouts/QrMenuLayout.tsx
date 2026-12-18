import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';

export const QrMenuLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--role-bg)] text-[var(--role-text)]">
      <header className="sticky top-0 z-30 h-14 crystal-glass-strong border-b border-[var(--role-border)] px-4">
        <div className="max-w-2xl mx-auto h-full flex items-center justify-between gap-4">
          <Link to="/" aria-label="RESTORA Home" className="inline-flex">
            <RestoraLogo size="sm" />
          </Link>
          <Link
            to="/restaurants"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--role-text-muted)] hover:text-[var(--role-text)] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All restaurants</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8">
        <Outlet />
      </main>

      <footer className="py-6 text-center text-xs text-[var(--role-text-muted)] border-t border-[var(--role-border)]">
        Powered by RESTORA · Where Dining Meets Digital.
      </footer>
    </div>
  );
};
