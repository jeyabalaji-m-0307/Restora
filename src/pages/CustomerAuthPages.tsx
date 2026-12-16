import React, { useEffect, useState } from 'react';
import { UnifiedAuthFooterStrip } from '../components/auth/UnifiedAuthFooterStrip';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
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
import { RestoraLogo } from '../components/brand/RestoraLogo';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
} from '../components/crystal';
import { useToast } from '../components/ui';
import { LOGIN_SCENES } from '../config/media';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeRedirectPath } from '../lib/roleGuards';
import { COUNTRY_CALLING_CODES, normalizeToE164Phone } from '../lib/indianPhone';
import {
  customerRegisterSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../lib/validation';

const customerLoginSchema = z.object({
  email: z.string().trim().min(1, 'Please enter your email address.').email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const AuthBackdropShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen relative isolate flex items-center justify-center p-4 sm:p-8 overflow-hidden">
    <img
      src={LOGIN_SCENES.customer.src}
      alt={LOGIN_SCENES.customer.alt}
      className="absolute inset-0 h-full w-full object-cover z-0 pointer-events-none"
    />
    <div className="absolute inset-0 bg-gradient-to-br from-[#241811]/82 via-[#3B281B]/68 to-[#241811]/88 z-0 pointer-events-none" />

    <div className="relative z-10 w-full max-w-md space-y-5">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center">
          <RestoraLogo size="md" light />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E6E0F0] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back Home</span>
        </Link>
      </div>

      <GlassCard variant="strong" className="p-7 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">{title}</h1>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">{subtitle}</p>
        </div>
        {children}
      </GlassCard>

      <div className="text-center text-xs text-[#E5E4E2]/80 space-x-3">
        <Link to="/owner" className="hover:text-white underline-offset-4 hover:underline">
          Owner Portal
        </Link>
        <span>·</span>
        <Link to="/staff" className="hover:text-white underline-offset-4 hover:underline">
          Staff Portal
        </Link>
        <span>·</span>
        <Link to="/admin" className="hover:text-white underline-offset-4 hover:underline">
          Admin Console
        </Link>
      </div>
    </div>
  </div>
);

export const CustomerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    demoLogin,
    isAuthenticated,
    isDemoAvailable,
    isDemoSession,
    loading: authLoading,
    resendConfirmation,
    signIn,
  } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const returnTarget = nextPath || '/';

  const [email, setEmail] = useState(isDemoAvailable ? 'ananya.sharma@restora.demo' : '');
  const [password, setPassword] = useState(isDemoAvailable ? 'restora123' : '');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Restore / complete redirect when landing from a Supabase email confirmation link
  useEffect(() => {
    if (!authLoading && isAuthenticated && !isDemoSession) {
      navigate(returnTarget, { replace: true });
    }
  }, [authLoading, isAuthenticated, isDemoSession, navigate, returnTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customerLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials.');
      return;
    }
    setError(null);
    setNeedsVerification(false);
    setLoading(true);

    const canDemoBypass = isDemoAvailable && email.trim().toLowerCase().endsWith('.demo');
    if (isSupabaseConfigured && !canDemoBypass) {
      const res = await signIn(email, password);
      setLoading(false);
      if (res.error) {
        setError(res.error);
        setNeedsVerification(Boolean(res.requiresEmailConfirmation));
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
      setLoading(false);
      setError('Authentication backend is unavailable. Please try again shortly.');
      return;
    }

    window.setTimeout(() => {
      demoLogin('customer', { email });
      setLoading(false);
      toast({
        title: 'Welcome back to RESTORA',
        description: nextPath ? 'Resuming your saved table and dining selection.' : 'Preview session started.',
        variant: 'success',
      });
      navigate(returnTarget, { replace: true });
    }, 250);
  };

  const handleResendVerification = async () => {
    if (!email.trim()) return;
    setResending(true);
    const res = await resendConfirmation(email);
    setResending(false);
    if (res.error) {
      toast({ title: 'Could not resend email', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: 'Verification email sent',
      description: `Check ${email.trim().toLowerCase()} (and spam folder) for your confirmation link.`,
      variant: 'success',
    });
  };

  return (
    <AuthBackdropShell
      title="Customer Sign In"
      subtitle="Access your reservations, table orders, payment history, and saved RESTORA destinations."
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
          label="Email Address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          data-testid="login-email-input"
        />
        <GlassInput
          label="Password"
          type={showPass ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          leftIcon={<Lock className="h-4 w-4" />}
          data-testid="login-password-input"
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

        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--role-text-muted)] inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            Secured by Supabase Auth
          </span>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {error && (
          <div
            role="alert"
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
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Resend Verification Email
                </CrystalSecondaryButton>
                <Link
                  to={`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                  className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                >
                  Open Verification Hub →
                </Link>
              </div>
            )}
          </div>
        )}

        <CrystalPrimaryButton
          type="submit"
          size="lg"
          className="w-full"
          isLoading={loading}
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

      <p className="text-xs text-center text-[var(--role-text-muted)]">
        New to RESTORA?{' '}
        <Link
          to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
          className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
        >
          Create an account
        </Link>
      </p>

      <UnifiedAuthFooterStrip
        activeSection="customer"
        nextPath={nextPath}
        showForgotPassword={false}
      />
    </AuthBackdropShell>
  );
};

export const CustomerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
  const [awaitingVerifyEmail, setAwaitingVerifyEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const normalizedPhoneResult = React.useMemo(
    () => (phone.trim() ? normalizeToE164Phone(phone, countryCode) : null),
    [countryCode, phone]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    setError(null);
    setLoading(true);

    const canDemoBypass = isDemoAvailable && email.trim().toLowerCase().endsWith('.demo');
    if (isSupabaseConfigured && !canDemoBypass) {
      const res = await signUp(
        parsed.data.fullName,
        parsed.data.email,
        parsed.data.password,
        phoneCheck.e164
      );
      setLoading(false);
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
      setLoading(false);
      setError('Registration service is currently unavailable.');
      return;
    }

    window.setTimeout(() => {
      demoLogin('customer', { fullName, email });
      setLoading(false);
      toast({
        title: 'Account created',
        description: nextPath
          ? `Welcome, ${fullName.trim()}. Resuming your booking.`
          : `Welcome to RESTORA, ${fullName.trim()}.`,
        variant: 'success',
      });
      navigate(returnTarget, { replace: true });
    }, 250);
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
      <AuthBackdropShell
        title="Verify Your Email"
        subtitle="One quick confirmation step before signing in to RESTORA."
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
      </AuthBackdropShell>
    );
  }

  return (
    <AuthBackdropShell
      title="Create Your Account"
      subtitle="Join RESTORA to reserve exact tables, order via table QR, and manage your dining profile."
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
          label="Full Name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Ananya Sharma"
          leftIcon={<User className="h-4 w-4" />}
          data-testid="register-name-input"
        />
        <GlassInput
          label="Email Address"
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
                ? `Normalized E.164 format: ${normalizedPhoneResult.e164} · SMS OTP verified after signup inside Profile`
                : normalizedPhoneResult.error}
            </p>
          )}
        </div>
        <GlassInput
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
              className="text-[#6F4E37] dark:text-[#E6E0F0] cursor-pointer"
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
              { ok: /[A-Z]/.test(password), label: '1 uppercase (A-Z)' },
              { ok: /[0-9]/.test(password), label: '1 number (0-9)' },
              {
                ok: password.length > 0 && password === confirmPassword,
                label: 'Passwords match',
              },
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

        {error && (
          <div
            role="alert"
            className="rounded-2xl p-3 bg-[#9E3A33]/12 border border-[#9E3A33]/25 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0] flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <p className="text-[11px] text-[var(--role-text-muted)] inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <span>Secured with Supabase Authentication &amp; Row Level Security</span>
        </p>

        <CrystalPrimaryButton
          type="submit"
          size="lg"
          className="w-full"
          isLoading={loading}
          data-testid="register-submit-btn"
        >
          Create Account
        </CrystalPrimaryButton>
      </form>

      <p className="text-xs text-center text-[var(--role-text-muted)]">
        Already have an account?{' '}
        <Link
          to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
          className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
        >
          Sign in
        </Link>
      </p>

      <UnifiedAuthFooterStrip
        activeSection="register"
        nextPath={nextPath}
        showForgotPassword={false}
      />
    </AuthBackdropShell>
  );
};

export const CustomerForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid email');
      return;
    }
    setError(null);
    setLoading(true);
    const res = await requestPasswordReset(parsed.data.email);
    setLoading(false);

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
  };

  return (
    <AuthBackdropShell
      title="Forgot Password"
      subtitle="Enter your registered email address to receive a secure password reset link."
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
            to="/login"
            className="crystal-mocha-surface h-11 rounded-2xl text-sm font-semibold text-white flex items-center justify-center"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <GlassInput
            label="Email Address"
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
          <CrystalPrimaryButton type="submit" size="lg" className="w-full" isLoading={loading}>
            Send Reset Link
          </CrystalPrimaryButton>
          <p className="text-xs text-center text-[var(--role-text-muted)]">
            Remembered your password?{' '}
            <Link to="/login" className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthBackdropShell>
  );
};

export const CustomerResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, updatePassword } = useAuth();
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
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    navigate('/login', { replace: true });
  };

  return (
    <AuthBackdropShell
      title="Set New Password"
      subtitle="Enter a strong new password for your RESTORA account."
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
          <CrystalPrimaryButton type="submit" size="lg" className="w-full" isLoading={loading}>
            Update Password
          </CrystalPrimaryButton>
        </form>
      )}
    </AuthBackdropShell>
  );
};
