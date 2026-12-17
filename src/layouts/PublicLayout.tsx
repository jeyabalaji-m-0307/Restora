import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { GlassNavbar } from '../components/crystal';
import { Footer } from '../components/navigation/Footer';
import { lazyWithRetry } from '../lib/lazyWithRetry';

const RestoraAiAssistant = lazyWithRetry(() =>
  import('../components/assistant/RestoraAiAssistant').then((m) => ({
    default: m.RestoraAiAssistant,
  }))
);

export const PublicLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--role-bg)] text-[var(--role-text)] transition-colors duration-200 relative overflow-x-clip pb-20 md:pb-0">
      {/* Subtle Liquid Crystal ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#E6E0F0]/70 dark:bg-[#6F4E37]/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-[380px] w-[380px] rounded-full bg-[#E5E4E2]/80 dark:bg-[#3A2B3D]/25 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[340px] w-[340px] rounded-full bg-[#E6E0F0]/55 dark:bg-[#6F4E37]/10 blur-3xl" />
      </div>

      <GlassNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <Suspense fallback={null}>
        <RestoraAiAssistant />
      </Suspense>
    </div>
  );
};
