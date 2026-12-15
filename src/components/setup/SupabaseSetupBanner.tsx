import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Database, X } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

export const SupabaseSetupBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const { pathname } = useLocation();

  if (isSupabaseConfigured || dismissed || pathname === '/setup') {
    return null;
  }

  return (
    <div
      role="status"
      className="bg-[#171717] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <Database className="h-4 w-4 text-[#F05A45] shrink-0" aria-hidden="true" />
          <p className="truncate sm:whitespace-normal text-white/90">
            <strong className="font-semibold text-white">Supabase not configured.</strong>{' '}
            <span className="hidden sm:inline text-white/75">
              Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to load live restaurants and authentication.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/setup"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F05A45] hover:bg-[#D94732] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Open setup</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss Supabase configuration notice"
            className="p-1 text-white/60 hover:text-white rounded-md transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
