import React, { useState } from 'react';
import { UnifiedAuthFooterStrip } from '../components/auth/UnifiedAuthFooterStrip';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Globe2,
  Lock,
  Mail,
  Shield,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
} from '../components/crystal';
import { useToast } from '../components/ui';
import { isDemoModeEnabled } from '../config/environment';
import { LOGIN_SCENES } from '../config/media';
import { RESTORA_PORTALS } from '../config/portals';
import { useAuth } from '../hooks/useAuth';
import { canAccessRole, sanitizeRedirectPath } from '../lib/roleGuards';
import { isSupabaseConfigured } from '../lib/supabase';
import type { UserRole } from '../types';

export type PortalType = 'admin' | 'staff' | 'owner';

const portalLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const PORTAL_META: Record<
  PortalType,
  {
    title: string;
    badge: string;
    subtitle: string;
    defaultEmail: string;
    targetRoute: string;
    demoRole: UserRole;
    demoCta: string;
    scene: (typeof LOGIN_SCENES)[keyof typeof LOGIN_SCENES];
    icon: React.ReactNode;
  }
> = {
  admin: {
    title: 'Admin Console Login',
    badge: 'RESTORA · Platform Governance',
    subtitle:
      'Sign in to review restaurant approvals, oversee multi-city analytics, and manage platform partners.',
    defaultEmail: 'kavya.iyer@restora.demo',
    targetRoute: '/admin/dashboard',
    demoRole: 'super_admin',
    demoCta: 'Enter Demo Admin Dashboard',
    scene: LOGIN_SCENES.admin,
    icon: <Shield className="h-5 w-5" />,
  },
  owner: {
    title: 'Restaurant Owner Login',
    badge: 'RESTORA · Venue Operations',
    subtitle:
      'Sign in to manage floor plans, simulated reservations, QR table menus, kitchen orders, and dining analytics.',
    defaultEmail: 'vikram.mehta@suryamahal.demo',
    targetRoute: '/owner/dashboard',
    demoRole: 'restaurant_owner',
    demoCta: 'Enter Demo Owner Dashboard',
    scene: LOGIN_SCENES.owner,
    icon: <Store className="h-5 w-5" />,
  },
  staff: {
    title: 'Staff & Floor Login',
    badge: 'RESTORA · Demo Floor Service',
    subtitle:
      'Sign in for assigned tables, guest service requests, incoming orders, and simulated shift handoffs.',
    defaultEmail: 'rohan.nair@suryamahal.demo',
    targetRoute: '/staff/dashboard',
    demoRole: 'restaurant_staff',
    demoCta: 'Enter Demo Staff Portal',
    scene: LOGIN_SCENES.staff,
    icon: <Users className="h-5 w-5" />,
  },
};

export const PortalLoginPage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const meta = PORTAL_META[portal];
  const portalDef = RESTORA_PORTALS[portal];
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { demoLogin, isDemoAvailable, signIn, signOut } = useAuth();
  const { toast } = useToast();

  const rawNext = sanitizeRedirectPath(searchParams.get('next'));
  const targetRoute =
    rawNext && rawNext.startsWith(`/${portal}/`) ? rawNext : meta.targetRoute;

  const [email, setEmail] = useState(isDemoAvailable ? meta.defaultEmail : '');
  const [password, setPassword] = useState(isDemoAvailable ? 'restora2026' : '');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = portalLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your credentials.');
      return;
    }
    setError(null);
    setLoading(true);

    const canDemoBypass = isDemoAvailable && email.trim().toLowerCase().endsWith('.demo');
    if (isSupabaseConfigured && !canDemoBypass) {
      const res = await signIn(email, password);
      setLoading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      const allowed: Record<PortalType, UserRole[]> = {
        admin: ['super_admin'],
        owner: ['restaurant_owner', 'super_admin'],
        staff: ['restaurant_staff', 'restaurant_owner', 'super_admin'],
      };
      if (!canAccessRole(res.role, allowed[portal])) {
        await signOut();
        setError(`This account (${res.role ?? 'customer'}) does not have ${portal} portal access.`);
        return;
      }
      toast({
        title: `Signed into ${meta.title.replace(' Login', '')}`,
        description: 'Authenticated via Supabase.',
        variant: 'success',
      });
      navigate(targetRoute, { replace: true });
      return;
    }

    if (!isDemoAvailable) {
      setLoading(false);
      setError('Portal authentication requires an active Supabase connection.');
      return;
    }

    window.setTimeout(() => {
      demoLogin(meta.demoRole, { email });
      setLoading(false);
      toast({
        title: `Signed into ${meta.title.replace(' Login', '')}`,
        description: 'Frontend preview session active.',
        variant: 'success',
      });
      navigate(targetRoute, { replace: true });
    }, 320);
  };

  const handleQuickDemo = () => {
    demoLogin(meta.demoRole);
    toast({
      title: `Preview workspace ready`,
      description: `Opening ${targetRoute}`,
      variant: 'info',
    });
    navigate(targetRoute, { replace: true });
  };

  return (
    <div className="min-h-screen relative isolate flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      <img
        src={meta.scene.src}
        alt={meta.scene.alt}
        className="absolute inset-0 h-full w-full object-cover z-0 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-[#241811]/86 via-[#3B281B]/72 to-[#1D151B]/90 z-0 pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left editorial identity */}
        <div className="lg:col-span-6 text-[#F7F6F4] space-y-6">
          <Link to="/" className="inline-flex items-center">
            <RestoraLogo size="lg" light showTagline />
          </Link>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-white/14 backdrop-blur-md border border-white/25 text-xs font-semibold text-[#E6E0F0]">
            {meta.icon}
            <span>{meta.badge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
            {meta.title}
          </h1>
          <p className="text-sm sm:text-base text-[#E5E4E2]/88 leading-relaxed max-w-lg">
            {meta.subtitle}
          </p>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/25 border border-white/15 text-[11px] font-mono text-[#E6E0F0]/90">
            <Globe2 className="h-3.5 w-3.5" />
            <span>
              Local: {portalDef.localBasePath} · Target Subdomain: {portalDef.productionDomain}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-[#E5E4E2]/85">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Customer Website</span>
            </Link>
            {portal !== 'owner' && (
              <Link
                to="/owner"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 transition-colors"
              >
                Owner Login
              </Link>
            )}
            {portal !== 'staff' && (
              <Link
                to="/staff"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 transition-colors"
              >
                Staff Login
              </Link>
            )}
            {portal !== 'admin' && (
              <Link
                to="/admin"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 transition-colors"
              >
                Admin Login
              </Link>
            )}
          </div>
        </div>

        {/* Right Liquid Crystal Auth Card */}
        <div className="lg:col-span-6">
          <GlassCard variant="strong" className="p-7 sm:p-9 space-y-6 max-w-md mx-auto">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                {isDemoModeEnabled() ? 'Demo Preview Portal Access' : 'RESTORA Production Portal Access'}
              </p>
              <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {isDemoModeEnabled()
                  ? 'Sign in with preview credentials'
                  : 'Sign in with your verified portal account'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <GlassInput
                label="Portal Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
              />

              <GlassInput
                label="Password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="text-[#6F4E37] dark:text-[#E6E0F0] cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              {error && (
                <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
              )}

              <CrystalPrimaryButton
                type="submit"
                size="lg"
                className="w-full"
                isLoading={loading}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Sign In to Portal
              </CrystalPrimaryButton>
            </form>

            <div className="pt-4 border-t border-[#6F4E37]/14 dark:border-white/10 space-y-2.5">
              {isDemoAvailable && (
                <>
                  <CrystalSecondaryButton
                    size="md"
                    className="w-full"
                    leftIcon={<Sparkles className="h-4 w-4" />}
                    onClick={handleQuickDemo}
                  >
                    {meta.demoCta}
                  </CrystalSecondaryButton>
                  <p className="text-[11px] text-center text-[var(--role-text-muted)]">
                    Frontend preview authentication · Role-protected via Supabase RLS.
                  </p>
                </>
              )}
              {!isDemoAvailable && (
                <p className="text-[11px] text-center text-[var(--role-text-muted)]">
                  Protected by Supabase Auth, Role Guards &amp; Row Level Security.
                </p>
              )}
              <UnifiedAuthFooterStrip activeSection={portal} />
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
