import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ClipboardCheck,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { LOGIN_SCENES } from '../config/media';
import { CinematicBackground, ScrollReveal, TiltCard } from '../components/motion/MotionPrimitives';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import { useTheme } from '../hooks/useTheme';

const ROLE_CARDS = [
  {
    key: 'customer',
    to: '/login/customer',
    title: 'Customer',
    subtitle: 'Discover heritage dining rooms, pick your exact table on our interactive floor map, and save favourites.',
    icon: <UtensilsCrossed className="h-6 w-6" />,
    accentClass: 'from-[#F05A45] to-[#F5A524]',
    borderHover: 'hover:border-[#F05A45]/60',
    tag: 'Warm Culinary Marketplace',
  },
  {
    key: 'owner',
    to: '/login/owner',
    title: 'Restaurant Owner',
    subtitle: 'Orchestrate 3D floor plans, reservations, kitchen kanban, billing, QR menus, staff and revenue reports.',
    icon: <Building2 className="h-6 w-6" />,
    accentClass: 'from-[#287A61] to-[#C9A24B]',
    borderHover: 'hover:border-[#C9A24B]/60',
    tag: 'Emerald & Gold Executive Suite',
  },
  {
    key: 'staff',
    to: '/login/staff',
    title: 'Restaurant Staff',
    subtitle: 'High-contrast tablet & mobile floor service: assigned tables, live orders, and instant waiter calls.',
    icon: <ClipboardCheck className="h-6 w-6" />,
    accentClass: 'from-[#F05A45] to-[#34D399]',
    borderHover: 'hover:border-[#34D399]/60',
    tag: 'Touch-First Floor Operations',
  },
  {
    key: 'admin',
    to: '/login/admin',
    title: 'Super Admin',
    subtitle: 'Platform-wide governance, restaurant approval queue, role access control, analytics and audit feed.',
    icon: <ShieldCheck className="h-6 w-6" />,
    accentClass: 'from-[#7C5CFF] to-[#22D3EE]',
    borderHover: 'hover:border-[#22D3EE]/60',
    tag: 'Dark Command Centre',
  },
] as const;

export const LoginChooserPage: React.FC = () => {
  const { setRoleTheme } = useTheme();

  useEffect(() => {
    setRoleTheme('customer');
  }, [setRoleTheme]);

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden text-white">
      <CinematicBackground
        slides={[LOGIN_SCENES.chooser]}
        overlayClassName="bg-gradient-to-b from-[#0E0A08]/80 via-[#120D0A]/75 to-[#0E0A08]/92"
        captionPosition="bottom-left"
      />

      {/* Top Navigation */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-6 flex items-center justify-between">
        <Link to="/" className="inline-flex">
          <RestoraLogo light />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Landing
        </Link>
      </header>

      {/* Main 4-Role Grid */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-10">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-wider text-[#F5A524]">
            RESTORA · Multi-Role Hospitality Platform
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mt-2 text-white">
            Choose your workspace to sign in
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3">
            Every role opens a tailored interface with dedicated security, theme, and live hospitality tools.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {ROLE_CARDS.map((card, idx) => (
            <ScrollReveal key={card.key} delay={idx * 0.06}>
              <TiltCard className="h-full rounded-3xl">
                <Link
                  to={card.to}
                  className={`group flex flex-col justify-between h-full rounded-3xl p-6 bg-white/10 hover:bg-white/15 backdrop-blur-xl border border-white/18 ${card.borderHover} shadow-2xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A524]`}
                >
                  <div>
                    <div
                      className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${card.accentClass} text-white flex items-center justify-center shadow-lg`}
                    >
                      {card.icon}
                    </div>
                    <p className="text-[11px] font-medium text-white/65 mt-4">{card.tag}</p>
                    <h2 className="text-xl font-bold text-white mt-1">{card.title}</h2>
                    <p className="text-xs text-white/75 leading-relaxed mt-2">{card.subtitle}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/12 flex items-center justify-between text-xs font-semibold text-white">
                    <span>Continue as {card.title}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </TiltCard>
            </ScrollReveal>
          ))}
        </div>

        <div className="mt-8 text-center text-xs text-white/75 flex flex-wrap items-center justify-center gap-4">
          <span>New diner?</span>
          <Link to="/signup" className="font-semibold text-[#F5A524] hover:underline">
            Create Customer Account
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/signup/restaurant" className="font-semibold text-white hover:underline">
            Register Your Restaurant
          </Link>
        </div>
      </main>

      <footer className="relative z-10 py-5 px-6 text-center text-xs text-white/55">
        RESTORA Hospitality · Udaipur · Jaipur · Goa · Mumbai · Chennai · Delhi
      </footer>
    </div>
  );
};
