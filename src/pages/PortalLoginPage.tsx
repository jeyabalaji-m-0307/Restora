import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { SplitPortalAuthShell } from '../components/auth/SplitPortalAuthShell';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassInput,
} from '../components/crystal';
import { useToast } from '../components/ui';
import { LOGIN_SCENES } from '../config/media';
import { useAuth } from '../hooks/useAuth';
import { UNAUTHORIZED_PORTAL_MESSAGE } from '../lib/authErrors';
import { readCredentialFieldsFromForm, useAutofillSync } from '../lib/formAutofill';
import {
  canAccessPortal,
  resolveSafeAuthRedirect,
} from '../lib/roleGuards';
import { isSupabaseConfigured } from '../lib/supabase';
import type { UserRole } from '../types';

export type PortalType = 'admin' | 'staff' | 'owner';

const portalLoginSchema = z.object({
  email: z.string().trim().min(1, 'Please enter your registered email address.').email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const PORTAL_META: Record<
  PortalType,
  {
    badge: string;
    leftHeading: string;
    leftDescription: string;
    cardHeading: string;
    cardSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    submitLabel: string;
    defaultEmail: string;
    targetRoute: string;
    demoRole: UserRole;
    demoCta: string;
    scene: (typeof LOGIN_SCENES)[keyof typeof LOGIN_SCENES];
    icon: React.ReactNode;
  }
> = {
  admin: {
    badge: 'RESTORA Administrator Portal',
    leftHeading: 'Platform Command & Governance',
    leftDescription:
      'Oversee verified partner properties, governance policies, user accounts, and hospitality network health across every region.',
    cardHeading: 'RESTORA Administration',
    cardSubtitle: 'Secure access to the RESTORA management infrastructure.',
    emailLabel: 'Administrator Email',
    emailPlaceholder: 'admin@restora.in',
    submitLabel: 'Sign In to Administrator',
    defaultEmail: 'kavya.iyer@restora.demo',
    targetRoute: '/admin/dashboard',
    demoRole: 'super_admin',
    demoCta: 'Enter Demo Admin Dashboard',
    scene: LOGIN_SCENES.admin,
    icon: <Shield className="h-3.5 w-3.5" />,
  },
  owner: {
    badge: 'RESTORA Restaurant Owner Portal',
    leftHeading: 'Elevate Every Dining Service',
    leftDescription:
      'Orchestrate your dining rooms, live reservations, digital QR catalogues, kitchen performance, and hospitality teams.',
    cardHeading: 'Restaurant Owner Access',
    cardSubtitle: 'Manage your restaurant operations with RESTORA.',
    emailLabel: 'Registered Owner Email',
    emailPlaceholder: 'owner@restaurant.in',
    submitLabel: 'Sign In to Owner Portal',
    defaultEmail: 'vikram.mehta@suryamahal.demo',
    targetRoute: '/owner/dashboard',
    demoRole: 'restaurant_owner',
    demoCta: 'Enter Demo Owner Dashboard',
    scene: LOGIN_SCENES.owner,
    icon: <Store className="h-3.5 w-3.5" />,
  },
  staff: {
    badge: 'RESTORA Staff Operations Portal',
    leftHeading: 'Seamless Hospitality in Motion',
    leftDescription:
      'Coordinate guest arrivals, table assignments, live Kitchen Order Tickets, and instant floor requests throughout each shift.',
    cardHeading: 'RESTORA Staff Access',
    cardSubtitle: 'Your restaurant operations workspace.',
    emailLabel: 'Registered Staff Email',
    emailPlaceholder: 'staff@restaurant.in',
    submitLabel: 'Sign In to Staff Portal',
    defaultEmail: 'rohan.nair@suryamahal.demo',
    targetRoute: '/staff/dashboard',
    demoRole: 'restaurant_staff',
    demoCta: 'Enter Demo Staff Portal',
    scene: LOGIN_SCENES.staff,
    icon: <Users className="h-3.5 w-3.5" />,
  },
};

export const PortalLoginPage: React.FC<{ portal: PortalType }> = ({ portal }) => {
  const meta = PORTAL_META[portal];
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const {
    demoLogin,
    isAuthenticated,
    isDemoAvailable,
    isDemoSession,
    loading: authLoading,
    role,
    signIn,
    signOut,
  } = useAuth();
  const { toast } = useToast();

  const targetRoute = resolveSafeAuthRedirect(searchParams.get('next'), {
    portal,
    fallback: meta.targetRoute,
  });

  const [email, setEmail] = useState(isDemoAvailable ? meta.defaultEmail : '');
  const [password, setPassword] = useState(isDemoAvailable ? 'restora2026' : '');
  const [showPass, setShowPass] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useAutofillSync([
    { ref: emailInputRef, currentValue: email, setValue: setEmail },
    { ref: passwordInputRef, currentValue: password, setValue: setPassword },
  ]);

  useEffect(() => {
    setError(null);
  }, [portal]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && !isDemoSession && canAccessPortal(role, portal)) {
      navigate(targetRoute, { replace: true });
    }
  }, [authLoading, isAuthenticated, isDemoSession, navigate, portal, role, targetRoute]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || submitLockRef.current) return;

    const { email: liveEmail, password: livePassword } = readCredentialFieldsFromForm(
      e.currentTarget,
      {
        email: { ref: emailInputRef, fallback: email },
        password: { ref: passwordInputRef, fallback: password },
      }
    );
    if (liveEmail !== email) setEmail(liveEmail);
    if (livePassword !== password) setPassword(livePassword);

    const parsed = portalLoginSchema.safeParse({ email: liveEmail, password: livePassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please verify your credentials.');
      return;
    }

    submitLockRef.current = true;
    setError(null);
    setLoading(true);

    try {
      const canDemoBypass =
        isDemoAvailable && parsed.data.email.trim().toLowerCase().endsWith('.demo');
      if (isSupabaseConfigured && !canDemoBypass) {
        const res = await signIn(parsed.data.email, parsed.data.password, {
          rememberSession,
        });

        if (res.error) {
          setError(res.error);
          return;
        }

        if (!canAccessPortal(res.role, portal)) {
          await signOut();
          setError(UNAUTHORIZED_PORTAL_MESSAGE);
          return;
        }

        toast({
          title: `Signed in to ${meta.cardHeading}`,
          description: 'Authenticated via Supabase.',
          variant: 'success',
        });
        navigate(targetRoute, { replace: true });
        return;
      }

      if (!isDemoAvailable) {
        setError('Authentication is temporarily unavailable. Please try again.');
        return;
      }

      window.setTimeout(() => {
        demoLogin(meta.demoRole, { email: parsed.data.email });
        toast({
          title: `Signed in to ${meta.cardHeading}`,
          description: 'Frontend preview session active.',
          variant: 'success',
        });
        navigate(targetRoute, { replace: true });
      }, 280);
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleQuickDemo = () => {
    demoLogin(meta.demoRole);
    toast({
      title: 'Preview workspace ready',
      description: `Opening ${targetRoute}`,
      variant: 'info',
    });
    navigate(targetRoute, { replace: true });
  };

  return (
    <SplitPortalAuthShell
      portalBadge={meta.badge}
      portalIcon={meta.icon}
      leftHeading={meta.leftHeading}
      leftDescription={meta.leftDescription}
      backgroundSrc={meta.scene.src}
      backgroundAlt={meta.scene.alt}
      cardHeading={meta.cardHeading}
      cardSubtitle={meta.cardSubtitle}
      allowStorefrontLogoLink={false}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <GlassInput
          ref={emailInputRef}
          id={`portal-${portal}-email`}
          name="email"
          label={meta.emailLabel}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onInput={(e) => setEmail((e.currentTarget as HTMLInputElement).value)}
          onAnimationStart={(e) => {
            if (e.animationName === 'restoraAutofillStart') {
              const v = e.currentTarget.value;
              if (v) setEmail(v);
            }
          }}
          placeholder={meta.emailPlaceholder}
          leftIcon={<Mail className="h-4 w-4" />}
          data-testid={`portal-login-email-${portal}`}
        />

        <GlassInput
          ref={passwordInputRef}
          id={`portal-${portal}-password`}
          name="password"
          label="Password"
          type={showPass ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onInput={(e) => setPassword((e.currentTarget as HTMLInputElement).value)}
          onAnimationStart={(e) => {
            if (e.animationName === 'restoraAutofillStart') {
              const v = e.currentTarget.value;
              if (v) setPassword(v);
            }
          }}
          placeholder="Enter your password"
          leftIcon={<Lock className="h-4 w-4" />}
          data-testid={`portal-login-password-${portal}`}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="text-[#6F4E37] dark:text-[#E6E0F0] hover:opacity-80 transition-opacity cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={showPass ? 'hide' : 'show'}
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[var(--role-text-muted)]">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#6F4E37] cursor-pointer"
            />
            <span>Remember session</span>
          </label>
          <Link
            to={`/forgot-password?portal=${portal}`}
            className="font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl p-3.5 bg-[#9E3A33]/12 border border-[#9E3A33]/28 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <CrystalPrimaryButton
          type="submit"
          size="lg"
          className="w-full"
          isLoading={loading}
          disabled={loading}
          rightIcon={<ArrowRight className="h-4 w-4" />}
          data-testid={`portal-login-submit-${portal}`}
        >
          {meta.submitLabel}
        </CrystalPrimaryButton>
      </form>

      {isDemoAvailable && (
        <div className="pt-3 border-t border-[#6F4E37]/14 dark:border-white/10">
          <CrystalSecondaryButton
            size="md"
            className="w-full"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={handleQuickDemo}
          >
            {meta.demoCta}
          </CrystalSecondaryButton>
        </div>
      )}

      <div className="pt-3 border-t border-[#6F4E37]/14 dark:border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-[var(--role-text-muted)] text-center">
        <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        <span>Protected by Supabase Auth, Role Guards &amp; Row Level Security</span>
      </div>
    </SplitPortalAuthShell>
  );
};
