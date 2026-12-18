import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import { MEDIA_ASSETS } from '../lib/media';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--role-bg)] text-[var(--role-text)]">
      {/* Left editorial photography panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0B1220] overflow-hidden flex-col justify-between p-10">
        <img
          src={MEDIA_ASSETS.heroDining}
          alt="RESTORA upscale dining room at twilight"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/45 to-[#0B1220]/55"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Link to="/" aria-label="RESTORA Home" className="inline-flex">
            <RestoraLogo variant="light" size="md" />
          </Link>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <p className="text-xs font-semibold tracking-wide text-[#E6E0F0]">
            Where Dining Meets Digital.
          </p>
          <h1 className="text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
            Hospitality infrastructure built for guests and modern dining teams.
          </h1>
          <p className="text-sm text-white/75 leading-relaxed">
            Reserve neighborhood favorites, explore digital QR menus at the table, or run floor
            operations from a unified Supabase-backed workspace.
          </p>
        </div>
      </div>

      {/* Right form container */}
      <div className="lg:col-span-7 flex flex-col min-h-screen">
        <div className="px-6 py-5 flex items-center justify-between">
          <Link to="/" className="lg:hidden inline-flex">
            <RestoraLogo size="sm" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--role-text-muted)] hover:text-[var(--role-text)] transition-colors ml-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to RESTORA</span>
          </Link>
        </div>

        <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-8">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
