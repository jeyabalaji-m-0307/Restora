import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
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
import { getRemainingCooldownSeconds } from '../lib/authRateLimit';
import { COUNTRY_CALLING_CODES, normalizeToE164Phone } from '../lib/indianPhone';
import { readCredentialFieldsFromForm, useAutofillSync } from '../lib/formAutofill';
import {
  canAccessPortal,
  resolveSafeAuthRedirect,
  sanitizeRedirectPath,
} from '../lib/roleGuards';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  customerRegisterSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../lib/validation';

const customerLoginSchema = z.object({
  email: z.string().trim().min(1, 'Please enter your email address.').email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

function resolveIsolatedRecoveryLoginPath(portalParam: string | null): string {
  if (portalParam === 'admin') return '/admin/login';
  if (portalParam === 'owner') return '/owner/login';
  if (portalParam === 'staff') return '/staff/login';
  return '/login';
}

export const CustomerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const {
    demoLogin,
    isAuthenticated,
    isDemoAvailable,
    isDemoSession,
    loading: authLoading,
    resendConfirmation,
    role,
    signIn,
    signOut,
  } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const returnTarget = resolveSafeAuthRedirect(nextPath, {
    portal: 'customer',
    fallback: '/',
  });

  const [email, setEmail] = useState(isDemoAvailable ? 'ananya.sharma@restora.demo' : '');
  const [password, setPassword] = useState(isDemoAvailable ? 'restora123' : '');
  const [showPass, setShowPass] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useAutofillSync([
    { ref: emailInputRef, currentValue: email, setValue: setEmail },
    { ref: passwordInputRef, currentValue: password, setValue: setPassword },
  ]);

  useEffect(() => {
    const clean = email.trim().toLowerCase();
    if (clean) {
      setResendCooldown(getRemainingCooldownSeconds('resend', clean));
    }
  }, [email]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => setResendCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (
      !authLoading &&
      isAuthenticated &&
      !isDemoSession &&
      canAccessPortal(role, 'customer')
    ) {
      navigate(returnTarget, { replace: true });
    }
  }, [authLoading, isAuthenticated, isDemoSession, navigate, returnTarget, role]);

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

    const parsed = customerLoginSchema.safeParse({
      email: liveEmail,
      password: livePassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter valid credentials.');
      return;
    }
    submitLockRef.current = true;
    setError(null);
    setNeedsVerification(false);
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
          setNeedsVerification(Boolean(res.requiresEmailConfirmation));
          return;
        }
        if (!canAccessPortal(res.role, 'customer')) {
          await signOut();
          setError(UNAUTHORIZED_PORTAL_MESSAGE);
          return;
        }
        toast({
          title: 'Welcome back to RESTORA',
          description: nextPath
            ? 'Resuming where you left off.'
            : 'Signed in securely with your RESTORA account.',
          variant: 'success',
        });
        navigate(returnTarget, { replace: true });
        return;
      }

      if (!isDemoAvailable) {
        setError('Authentication is temporarily unavailable. Please try again.');
        return;
      }

      window.setTimeout(() => {
        demoLogin('customer', { email: parsed.data.email });
        toast({
          title: 'Welcome back to RESTORA',
          description: nextPath ? 'Resuming your saved table and dining selection.' : 'Preview session started.',
          variant: 'success',
        });
        navigate(returnTarget, { replace: true });
      }, 250);
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim() || resending || resendCooldown > 0) return;
    setResending(true);
    const res = await resendConfirmation(email);
    setResending(false);
    if (res.retryAfterSeconds) {
      setResendCooldown(res.retryAfterSeconds);
    }
    if (res.error) {
      toast({ title: 'Could not resend email', description: res.error, variant: 'error' });
      return;
    }
    setResendCooldown(60);
    toast({
      title: 'Verification email sent',
      description: `Check ${email.trim().toLowerCase()} (and spam folder) for your confirmation link.`,
      variant: 'success',
    });
  };

  return (
    <SplitPortalAuthShell
      portalBadge="RESTORA · Guest & Dining Experience"
      portalIcon={<Sparkles className="h-3.5 w-3.5" />}
      leftHeading="Discover Exceptional Dining"
      leftDescription="Reserve signature tables, explore curated regional menus across India, and experience personalized dining."
      backgroundSrc={LOGIN_SCENES.customer.src}
      backgroundAlt={LOGIN_SCENES.customer.alt}
      cardHeading="Welcome to RESTORA"
      cardSubtitle="Discover exceptional dining experiences."
      allowStorefrontLogoLink
    >
      {nextPath && (
        <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/75 dark:bg-white/10 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          <BookmarkCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Selections preserved:</strong> Sign in to return directly to your saved table,
            seats, and order.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <GlassInput
          ref={emailInputRef}
          id="customer-login-email"
          name="email"
          label="Email"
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
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          data-testid="login-email-input"
        />

        <GlassInput
          ref={passwordInputRef}
          id="customer-login-password"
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
          data-testid="login-password-input"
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
            to="/forgot-password"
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
              className="rounded-2xl p-3.5 bg-[#9E3A33]/12 border border-[#9E3A33]/25 space-y-2"
            >
              <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
              {needsVerification && (
                <div className="flex flex-wrap items-center gap-2">
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={handleResendVerification}
                    isLoading={resending}
                    disabled={resendCooldown > 0 || resending}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : 'Resend Verification Email'}
                  </CrystalSecondaryButton>
                  <Link
                    to={`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                    className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                  >
                    Open Verification Hub →
                  </Link>
                </div>
              )}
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
          data-testid="login-submit-btn"
        >
          Sign In
        </CrystalPrimaryButton>

        {isDemoAvailable && (
          <CrystalSecondaryButton
            size="md"
            className="w-full"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={() => {
              demoLogin('customer');
              toast({
                title: 'Entered Preview Diner Account',
                description: nextPath ? 'Returning to your saved dining flow.' : undefined,
                variant: 'info',
              });
              navigate(returnTarget, { replace: true });
            }}
          >
            Continue as Preview Diner
          </CrystalSecondaryButton>
        )}
      </form>

      <div className="space-y-3 pt-2 border-t border-[#6F4E37]/14 dark:border-white/10">
        <p className="text-xs text-center text-[var(--role-text-muted)]">
          New to RESTORA?{' '}
          <Link
            to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
            className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Create an account
          </Link>
        </p>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--role-text-muted)] text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
          <span>Protected by Supabase Auth &amp; Row Level Security</span>
        </div>
      </div>
    </SplitPortalAuthShell>
  );
};

export const CustomerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { demoLogin, isDemoAvailable, resendConfirmation, signUp } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const returnTarget = nextPath || '/';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [signupCooldown, setSignupCooldown] = useState(0);
  const [awaitingVerifyEmail, setAwaitingVerifyEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const clean = email.trim().toLowerCase();
    if (clean) {
      setSignupCooldown(getRemainingCooldownSeconds('signup', clean));
    }
  }, [email]);

  useEffect(() => {
    if (signupCooldown <= 0) return;
    const t = window.setInterval(() => setSignupCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [signupCooldown]);

  const normalizedPhoneResult = React.useMemo(
    () => (phone.trim() ? normalizeToE164Phone(phone, countryCode) : null),
    [countryCode, phone]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || submitLockRef.current || signupCooldown > 0) return;

    const phoneCheck = normalizeToE164Phone(phone, countryCode);
    if (!phoneCheck.valid || !phoneCheck.e164) {
      setError(phoneCheck.error ?? 'Please enter a valid 10-digit mobile number.');
      return;
    }

    const parsed = customerRegisterSchema.safeParse({
      fullName,
      email,
      phone: phoneCheck.e164,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your registration details.');
      return;
    }
    if (!termsAccepted) {
      setError('Please accept the RESTORA Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    submitLockRef.current = true;
    setError(null);
    setLoading(true);

    try {
      const canDemoBypass = isDemoAvailable && email.trim().toLowerCase().endsWith('.demo');
      if (isSupabaseConfigured && !canDemoBypass) {
        const res = await signUp(
          parsed.data.fullName,
          parsed.data.email,
          parsed.data.password,
          phoneCheck.e164
        );
        if (res.retryAfterSeconds && res.error) {
          setSignupCooldown(res.retryAfterSeconds);
        }
        if (res.error) {
          setError(res.error);
          toast({ title: 'Registration could not complete', description: res.error, variant: 'error' });
          return;
        }
        if (res.requiresEmailConfirmation) {
          const cleanRegEmail = parsed.data.email.trim().toLowerCase();
          toast({
            title: 'Account registered — verify your email',
            description: `Verification link sent to ${cleanRegEmail}.`,
            variant: 'success',
          });
          const verifyParams = new URLSearchParams({ email: cleanRegEmail });
          if (nextPath) verifyParams.set('next', nextPath);
          navigate(`/verify-email?${verifyParams.toString()}`, { replace: true });
          return;
        }
        toast({
          title: 'Account created',
          description: nextPath
            ? `Welcome, ${parsed.data.fullName}. Returning to your booking.`
            : `Welcome to RESTORA, ${parsed.data.fullName}.`,
          variant: 'success',
        });
        navigate(returnTarget, { replace: true });
        return;
      }

      if (!isDemoAvailable) {
        setError('Registration service is currently unavailable.');
        return;
      }

      window.setTimeout(() => {
        demoLogin('customer', { fullName, email });
        toast({
          title: 'Account created',
          description: nextPath
            ? `Welcome, ${fullName.trim()}. Resuming your booking.`
            : `Welcome to RESTORA, ${fullName.trim()}.`,
          variant: 'success',
        });
        navigate(returnTarget, { replace: true });
      }, 250);
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  const handleResend = async () => {
    if (!awaitingVerifyEmail) return;
    setResending(true);
    const res = await resendConfirmation(awaitingVerifyEmail);
    setResending(false);
    if (res.error) {
      toast({ title: 'Resend failed', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: 'Confirmation email resent',
      description: `Check ${awaitingVerifyEmail} for a fresh verification link.`,
      variant: 'success',
    });
  };

  if (awaitingVerifyEmail) {
    return (
      <SplitPortalAuthShell
        portalBadge="RESTORA · Email Verification"
        portalIcon={<MailCheck className="h-3.5 w-3.5" />}
        leftHeading="Verify Your Account"
        leftDescription="Complete your quick email verification step to activate bookings and personalized dining."
        backgroundSrc={LOGIN_SCENES.customer.src}
        backgroundAlt={LOGIN_SCENES.customer.alt}
        cardHeading="Verify Your Email"
        cardSubtitle="One quick confirmation step before signing in to RESTORA."
        allowStorefrontLogoLink
      >
        <div className="space-y-4" data-testid="email-verification-screen">
          <div className="rounded-2xl p-4 bg-emerald-500/12 border border-emerald-500/25 flex items-start gap-3">
            <MailCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed text-[#2C1E15] dark:text-[#F4F1F8]">
              <p className="font-extrabold">Confirmation link sent</p>
              <p>
                We sent a verification email to <strong>{awaitingVerifyEmail}</strong>. Open that
                email (and check your spam folder if needed) and click the verification link to
                activate your account.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <CrystalPrimaryButton
              size="lg"
              className="w-full"
              onClick={() =>
                navigate(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login')
              }
            >
              Proceed to Sign In
            </CrystalPrimaryButton>
            <CrystalSecondaryButton
              size="md"
              className="w-full"
              onClick={handleResend}
              isLoading={resending}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Resend Confirmation Email
            </CrystalSecondaryButton>
          </div>
        </div>
      </SplitPortalAuthShell>
    );
  }

  return (
    <SplitPortalAuthShell
      portalBadge="RESTORA · Guest Registration"
      portalIcon={<Sparkles className="h-3.5 w-3.5" />}
      leftHeading="Create Your Dining Profile"
      leftDescription="Enjoy seamless table reservations, saved Indian favorites, QR table ordering, and instant confirmation updates."
      backgroundSrc={LOGIN_SCENES.customer.src}
      backgroundAlt={LOGIN_SCENES.customer.alt}
      cardHeading="Create Your Account"
      cardSubtitle="Join RESTORA as a guest diner."
      allowStorefrontLogoLink
    >
      {nextPath && (
        <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/75 dark:bg-white/10 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          <BookmarkCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Your reservation draft is waiting:</strong> After creating and verifying your
            account, you will return directly to complete your booking.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <GlassInput
          id="customer-register-name"
          name="name"
          label="Full Name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
          leftIcon={<User className="h-4 w-4" />}
          data-testid="register-name-input"
        />

        <GlassInput
          id="customer-register-email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          data-testid="register-email-input"
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
            Mobile Number (India +91 default)
          </label>
          <div className="flex gap-2 items-start">
            <select
              aria-label="Country Calling Code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              data-testid="register-country-code-select"
              className="px-2.5 py-2.5 rounded-xl border border-[#6F4E37]/25 bg-white/75 dark:bg-white/10 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] outline-none shrink-0"
            >
              {COUNTRY_CALLING_CODES.map((opt) => (
                <option key={`${opt.country}-${opt.code}`} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex-1">
              <GlassInput
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={countryCode === '+91' ? '9876543210 (10 digits)' : 'Mobile number'}
                leftIcon={<Phone className="h-4 w-4" />}
                data-testid="register-phone-input"
              />
            </div>
          </div>
          {normalizedPhoneResult && (
            <p
              className={`text-[11px] font-medium ${
                normalizedPhoneResult.valid
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {normalizedPhoneResult.valid
                ? `Normalized E.164 format: ${normalizedPhoneResult.e164}`
                : normalizedPhoneResult.error}
            </p>
          )}
        </div>

        <GlassInput
          id="customer-register-password"
          name="password"
          label="Password"
          type={showPass ? 'text' : 'password'}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8+ chars, 1 uppercase, 1 number"
          leftIcon={<Lock className="h-4 w-4" />}
          data-testid="register-password-input"
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="text-[#6F4E37] dark:text-[#E6E0F0] hover:opacity-80 transition-opacity cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <GlassInput
          label="Confirm Password"
          type={showPass ? 'text' : 'password'}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
          leftIcon={<Lock className="h-4 w-4" />}
          data-testid="register-confirm-password-input"
        />

        {(password.length > 0 || confirmPassword.length > 0) && (
          <div className="grid grid-cols-2 gap-1.5 px-3 py-2.5 rounded-xl bg-white/55 dark:bg-white/5 border border-[#6F4E37]/15 text-[11px]">
            {[
              { ok: password.length >= 8, label: '8+ characters' },
              { ok: /[A-Z]/.test(password), label: '1 uppercase letter' },
              { ok: /[0-9]/.test(password), label: '1 number' },
              { ok: password.length > 0 && password === confirmPassword, label: 'Passwords match' },
            ].map((rule) => (
              <span
                key={rule.label}
                className={`inline-flex items-center gap-1 font-semibold ${
                  rule.ok
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[var(--role-text-muted)]'
                }`}
              >
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span>{rule.label}</span>
              </span>
            ))}
          </div>
        )}

        <label
          htmlFor="register-terms-checkbox"
          className="flex items-start gap-2.5 rounded-2xl p-3 bg-white/65 dark:bg-white/5 border border-[#6F4E37]/15 dark:border-white/12 cursor-pointer select-none"
        >
          <input
            id="register-terms-checkbox"
            data-testid="register-terms-checkbox"
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => {
              setTermsAccepted(e.target.checked);
              if (e.target.checked && error?.includes('Terms')) {
                setError(null);
              }
            }}
            className="mt-0.5 h-4 w-4 rounded accent-[#6F4E37] cursor-pointer shrink-0"
          />
          <span className="text-xs leading-relaxed text-[#3B281B] dark:text-[#E5E4E2]">
            I accept the RESTORA{' '}
            <Link
              to="/legal/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link
              to="/legal/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <AnimatePresence>
          {error && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl p-3 bg-[#9E3A33]/12 border border-[#9E3A33]/25 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] flex items-start gap-2"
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
          disabled={loading || signupCooldown > 0}
          data-testid="register-submit-btn"
        >
          {signupCooldown > 0 ? `Please wait ${signupCooldown}s` : 'Create Account'}
        </CrystalPrimaryButton>
      </form>

      <div className="space-y-3 pt-2 border-t border-[#6F4E37]/14 dark:border-white/10">
        <p className="text-xs text-center text-[var(--role-text-muted)]">
          Already have an account?{' '}
          <Link
            to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
            className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Sign in
          </Link>
        </p>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--role-text-muted)] text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
          <span>Customer registration only · Protected by Supabase Auth &amp; RLS</span>
        </div>
      </div>
    </SplitPortalAuthShell>
  );
};

export const CustomerForgotPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const portalParam = searchParams.get('portal');
  const isOperatorRecovery =
    portalParam === 'admin' || portalParam === 'owner' || portalParam === 'staff';
  const backLoginPath = resolveIsolatedRecoveryLoginPath(portalParam);

  const { requestPasswordReset } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    const clean = email.trim().toLowerCase();
    if (clean) {
      setResetCooldown(getRemainingCooldownSeconds('recovery', clean));
    }
  }, [email]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = window.setInterval(() => setResetCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [resetCooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || submitLockRef.current || resetCooldown > 0) return;

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter a valid email address.');
      return;
    }
    submitLockRef.current = true;
    setError(null);
    setLoading(true);
    try {
      const res = await requestPasswordReset(parsed.data.email);
      if (res.retryAfterSeconds) {
        setResetCooldown(res.retryAfterSeconds);
      }

      if (res.error) {
        setError(res.error);
        toast({ title: 'Could not send reset link', description: res.error, variant: 'error' });
        return;
      }

      setSentEmail(parsed.data.email);
      toast({
        title: 'Recovery email sent',
        description: 'Check your inbox for the Supabase password reset link.',
        variant: 'success',
      });
    } finally {
      setLoading(false);
      submitLockRef.current = false;
    }
  };

  return (
    <SplitPortalAuthShell
      portalBadge="RESTORA · Account Recovery"
      portalIcon={<Lock className="h-3.5 w-3.5" />}
      leftHeading="Account Security & Recovery"
      leftDescription="Reset your RESTORA credentials safely through verified Supabase Authentication recovery."
      backgroundSrc={
        portalParam === 'admin'
          ? LOGIN_SCENES.admin.src
          : portalParam === 'owner'
          ? LOGIN_SCENES.owner.src
          : portalParam === 'staff'
          ? LOGIN_SCENES.staff.src
          : LOGIN_SCENES.customer.src
      }
      backgroundAlt="RESTORA Recovery"
      cardHeading="Forgot Password"
      cardSubtitle="Enter your registered email address to receive a secure password reset link."
      allowStorefrontLogoLink={!isOperatorRecovery}
    >
      {sentEmail ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-emerald-500/12 border border-emerald-500/25 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
            <span>
              If an account exists for <strong>{sentEmail}</strong>, a Supabase password reset link
              has been dispatched to your inbox.
            </span>
          </div>
          <Link
            to={backLoginPath}
            className="crystal-mocha-surface h-11 rounded-2xl text-sm font-semibold text-white flex items-center justify-center"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <GlassInput
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
          />
          {error && (
            <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
          )}
          <CrystalPrimaryButton
            type="submit"
            size="lg"
            className="w-full"
            isLoading={loading}
            disabled={loading || resetCooldown > 0}
          >
            {resetCooldown > 0 ? `Wait ${resetCooldown}s to Resend` : 'Send Reset Link'}
          </CrystalPrimaryButton>
          <p className="text-xs text-center text-[var(--role-text-muted)]">
            Remembered your password?{' '}
            <Link
              to={backLoginPath}
              className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </SplitPortalAuthShell>
  );
};

export const CustomerResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, role, updatePassword } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const search = window.location.search || '';
    const hash = window.location.hash || '';
    if (search.includes('code=') || search.includes('token_hash=') || hash.includes('access_token=')) {
      const qs = new URLSearchParams(search);
      if (!qs.has('flow')) qs.set('flow', 'recovery');
      navigate(`/auth/callback?${qs.toString()}${hash}`, { replace: true });
    }
  }, [navigate]);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your new password.');
      return;
    }

    setError(null);
    setLoading(true);
    const res = await updatePassword(parsed.data.password);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      toast({ title: 'Password update failed', description: res.error, variant: 'error' });
      return;
    }

    toast({
      title: 'Password updated',
      description: 'Your RESTORA password has been changed successfully.',
      variant: 'success',
    });

    const destination =
      role === 'super_admin'
        ? '/admin/login'
        : role === 'restaurant_owner'
        ? '/owner/login'
        : role === 'restaurant_staff'
        ? '/staff/login'
        : '/login';
    navigate(destination, { replace: true });
  };

  return (
    <SplitPortalAuthShell
      portalBadge="RESTORA · Password Reset"
      portalIcon={<Lock className="h-3.5 w-3.5" />}
      leftHeading="Update Your Credentials"
      leftDescription="Choose a strong new password to protect your RESTORA session and records."
      backgroundSrc={LOGIN_SCENES.customer.src}
      backgroundAlt="RESTORA Password Reset"
      cardHeading="Set New Password"
      cardSubtitle="Enter a strong new password for your RESTORA account."
      allowStorefrontLogoLink={false}
    >
      {!authLoading && !isAuthenticated ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-amber-500/12 border border-amber-500/25 text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
            Your recovery link may have expired or is missing a valid recovery token. Request a new
            password reset link to continue.
          </div>
          <Link
            to="/forgot-password"
            className="crystal-mocha-surface h-11 rounded-2xl text-sm font-semibold text-white flex items-center justify-center"
          >
            Request New Reset Link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <GlassInput
            label="New Password"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8+ chars, 1 uppercase, 1 number"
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
          <GlassInput
            label="Confirm New Password"
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            leftIcon={<Lock className="h-4 w-4" />}
          />
          {error && (
            <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>
          )}
          <CrystalPrimaryButton
            type="submit"
            size="lg"
            className="w-full"
            isLoading={loading}
            disabled={loading}
          >
            Update Password
          </CrystalPrimaryButton>
        </form>
      )}
    </SplitPortalAuthShell>
  );
};
