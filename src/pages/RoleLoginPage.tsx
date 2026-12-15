import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Building2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { LOGIN_SCENES } from '../config/media';
import { CinematicBackground } from '../components/motion/MotionPrimitives';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import { Button, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useTheme, type RoleThemeKey } from '../hooks/useTheme';
import { getDefaultRouteForRole, sanitizeRedirectPath } from '../lib/roleGuards';
import { loginSchema, type LoginFormValues } from '../lib/validation';
import type { UserRole } from '../types';

interface RoleLoginConfig {
  role: UserRole;
  themeKey: RoleThemeKey;
  sceneKey: 'customer' | 'owner' | 'staff' | 'admin';
  title: string;
  subtitle: string;
  badgeLabel: string;
  overlayClass: string;
  accentGradient: string;
  demoEmail: string;
  icon: React.ReactNode;
}

const ROLE_CONFIGS: Record<'customer' | 'owner' | 'staff' | 'admin', RoleLoginConfig> = {
  customer: {
    role: 'customer',
    themeKey: 'customer',
    sceneKey: 'customer',
    title: 'Customer Sign In',
    subtitle: 'Reserve coastal decks, royal palace courtyards, and neighbourhood icons across India.',
    badgeLabel: 'Guest & Diner Access',
    overlayClass: 'bg-gradient-to-tr from-[#26120B]/88 via-[#5C2314]/55 to-[#F5A524]/25',
    accentGradient: 'from-[#F05A45] to-[#F5A524]',
    demoEmail: 'ananya.sharma@restora.demo',
    icon: <UtensilsCrossed className="h-4 w-4" />,
  },
  owner: {
    role: 'restaurant_owner',
    themeKey: 'owner',
    sceneKey: 'owner',
    title: 'Restaurant Owner Sign In',
    subtitle: 'Manage 3D floor plans, reservations, kitchen kanban, billing, menus, and analytics.',
    badgeLabel: 'Restaurant Owner Portal',
    overlayClass: 'bg-gradient-to-tr from-[#0B1E18]/90 via-[#1A4D3E]/60 to-[#C9A24B]/22',
    accentGradient: 'from-[#287A61] to-[#C9A24B]',
    demoEmail: 'vikram.mehta@suryamahal.demo',
    icon: <Building2 className="h-4 w-4" />,
  },
  staff: {
    role: 'restaurant_staff',
    themeKey: 'staff',
    sceneKey: 'staff',
    title: 'Restaurant Staff Sign In',
    subtitle: 'Fast, touch-first service board for assigned tables, kitchen runner alerts, and guest calls.',
    badgeLabel: 'Floor & Kitchen Staff',
    overlayClass: 'bg-gradient-to-tr from-[#111111]/92 via-[#231915]/65 to-[#F05A45]/25',
    accentGradient: 'from-[#F05A45] to-[#34D399]',
    demoEmail: 'rohan.nair@suryamahal.demo',
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  admin: {
    role: 'super_admin',
    themeKey: 'admin',
    sceneKey: 'admin',
    title: 'Super Admin Console',
    subtitle: 'Approve new hospitality venues, govern user roles, and monitor platform-wide activity.',
    badgeLabel: 'Command Centre Access',
    overlayClass: 'bg-gradient-to-tr from-[#090B12]/94 via-[#1C163B]/70 to-[#22D3EE]/22',
    accentGradient: 'from-[#7C5CFF] to-[#22D3EE]',
    demoEmail: 'kavya.iyer@restora.demo',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
};

export const RoleLoginPage: React.FC<{ roleKey: 'customer' | 'owner' | 'staff' | 'admin' }> = ({
  roleKey,
}) => {
  const cfg = ROLE_CONFIGS[roleKey];
  const scene = LOGIN_SCENES[cfg.sceneKey];
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, demoLogin } = useAuth();
  const { setRoleTheme } = useTheme();
  const { toast } = useToast();

  useEffect(() => {
    setRoleTheme(cfg.themeKey);
  }, [cfg.themeKey, setRoleTheme]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectAfterLogin = (resolvedRole: UserRole) => {
    const safeNext = sanitizeRedirectPath(searchParams.get('next'));
    navigate(safeNext ?? getDefaultRouteForRole(resolvedRole), { replace: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await signIn(values.email, values.password);
    if (result.error) {
      setAuthError(result.error);
      return;
    }
    toast({ title: 'Signed in successfully', variant: 'success' });
    redirectAfterLogin(result.role ?? cfg.role);
  };

  const handleDemoLogin = () => {
    demoLogin(cfg.role);
    toast({
      title: `Demo session started`,
      description: `Exploring RESTORA as ${cfg.badgeLabel}.`,
      variant: 'success',
    });
    redirectAfterLogin(cfg.role);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--role-bg)] text-[var(--role-text)]">
      {/* Left Cinematic Indian Heritage Photo Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-10 overflow-hidden text-white">
        <CinematicBackground
          slides={[scene]}
          overlayClassName={cfg.overlayClass}
          captionPosition="bottom-left"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <RestoraLogo light />
          </Link>
          <span
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r ${cfg.accentGradient} text-xs font-bold text-white shadow-lg`}
          >
            {cfg.icon}
            {cfg.badgeLabel}
          </span>
        </div>

        <div className="relative z-10 max-w-lg mb-12">
          <p className="text-xs font-semibold tracking-wider text-white/80">
            RESTORA · {scene.location}, India
          </p>
          <h2 className="text-4xl font-bold leading-tight mt-2 text-white">
            {cfg.title}
          </h2>
          <p className="text-sm text-white/80 mt-3 leading-relaxed">{cfg.subtitle}</p>
        </div>
      </div>

      {/* Right Glass Form Column */}
      <div className="lg:col-span-6 xl:col-span-5 relative flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--role-text-muted)] hover:text-[var(--role-text)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            All role logins
          </Link>
          <Link to="/" className="lg:hidden">
            <RestoraLogo size="sm" />
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="rounded-3xl bg-[var(--role-surface)]/95 backdrop-blur-xl border border-[var(--role-border)] shadow-xl p-7 sm:p-8 space-y-6">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r ${cfg.accentGradient} text-[11px] font-bold text-white`}
              >
                {cfg.icon}
                {cfg.badgeLabel}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-3">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-[var(--role-text-muted)] mt-1">
                Sign in with your Supabase account or launch the instant interactive demo workspace.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-2xl bg-red-500/10 border border-red-500/25 p-3.5 text-xs text-red-700 dark:text-red-300"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {/* Animated Focus Input: Email */}
              <div className="space-y-1.5">
                <label htmlFor={`email-${roleKey}`} className="block text-xs font-semibold">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--role-text-muted)]" />
                  <input
                    id={`email-${roleKey}`}
                    type="email"
                    autoComplete="email"
                    placeholder={cfg.demoEmail}
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-[var(--role-surface-alt)]/60 border border-[var(--role-border)] text-sm text-[var(--role-text)] placeholder:text-[var(--role-text-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]/40 focus:border-[var(--brand-accent)] transition-all"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-[#DC2626]">{errors.email.message}</p>
                )}
              </div>

              {/* Password with Show/Hide */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor={`password-${roleKey}`} className="block text-xs font-semibold">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#F05A45] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--role-text-muted)]" />
                  <input
                    id={`password-${roleKey}`}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Minimum 8 characters"
                    className="w-full h-12 pl-10 pr-11 rounded-xl bg-[var(--role-surface-alt)]/60 border border-[var(--role-border)] text-sm text-[var(--role-text)] placeholder:text-[var(--role-text-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]/40 focus:border-[var(--brand-accent)] transition-all"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg inline-flex items-center justify-center text-[var(--role-text-muted)] hover:text-[var(--role-text)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-[#DC2626]">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={isSubmitting}
                className="btn-shine"
              >
                Sign in with Supabase
              </Button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[var(--role-border)]" />
              <span className="mx-3 text-[11px] font-semibold text-[var(--role-text-muted)]">
                or preview immediately
              </span>
              <div className="flex-grow border-t border-[var(--role-border)]" />
            </div>

            {/* Instant Demo Login Button */}
            <button
              type="button"
              onClick={handleDemoLogin}
              className={`w-full h-12 rounded-xl bg-gradient-to-r ${cfg.accentGradient} text-white text-sm font-bold shadow-md hover:opacity-95 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer btn-shine`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Demo Login as {cfg.badgeLabel.split(' ')[0]}</span>
            </button>

            <div className="text-center text-xs text-[var(--role-text-muted)] space-y-1.5 pt-1">
              {roleKey === 'customer' && (
                <p>
                  New to RESTORA?{' '}
                  <Link to="/signup" className="font-semibold text-[#F05A45] hover:underline">
                    Create customer account
                  </Link>
                </p>
              )}
              {roleKey === 'owner' && (
                <p>
                  Listing a new restaurant?{' '}
                  <Link
                    to="/signup/restaurant"
                    className="font-semibold text-[#287A61] dark:text-[#C9A24B] hover:underline"
                  >
                    Register your restaurant
                  </Link>
                </p>
              )}
              <p>
                Wrong portal?{' '}
                <Link to="/login" className="font-semibold underline">
                  Switch role at /login
                </Link>
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-[var(--role-text-muted)]">
          {scene.caption} · Protected by RESTORA Auth &amp; RLS
        </p>
      </div>
    </div>
  );
};
