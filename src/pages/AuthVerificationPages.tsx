import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  MailCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
} from '../components/crystal';
import { useToast } from '../components/ui';
import { IS_PRODUCTION } from '../config/environment';
import { isLocalhostUrl, RESTORA_PRODUCTION_ORIGIN } from '../config/appUrl';
import { LOGIN_SCENES } from '../config/media';
import { useAuth } from '../hooks/useAuth';
import {
  classifyCallbackError,
  clearCallbackUrlState,
  parseAuthCallbackParams,
  runDeduplicatedAuthCallback,
} from '../lib/authCallback';
import { getRemainingCooldownSeconds } from '../lib/authRateLimit';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sanitizeRedirectPath } from '../lib/roleGuards';

const RESEND_COOLDOWN_SECONDS = 60;

const VerificationShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen relative isolate flex items-center justify-center p-4 sm:p-8 overflow-x-hidden">
    <img
      src={LOGIN_SCENES.customer.src}
      alt={LOGIN_SCENES.customer.alt}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full object-cover z-0 pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="fixed inset-0 bg-gradient-to-br from-[#241811]/82 via-[#3B281B]/68 to-[#241811]/88 z-0 pointer-events-none"
    />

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

      <GlassCard variant="strong" className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">{subtitle}</p>
        </div>

        {children}
      </GlassCard>
    </div>
  </div>
);

/**
 * 1. /verify-email — Dedicated email verification instructions, resend, & change-email hub
 */
export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, resendConfirmation, updateEmailAddress } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const queryEmail = searchParams.get('email')?.trim().toLowerCase() || '';
  const initialEmail = queryEmail || user?.email?.toLowerCase() || '';

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [changingEmail, setChangingEmail] = useState(false);
  const [newEmailDraft, setNewEmailDraft] = useState('');
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(() =>
    initialEmail ? getRemainingCooldownSeconds('resend', initialEmail) : 0
  );
  const resendLockRef = useRef(false);

  useEffect(() => {
    if (!emailInput && (queryEmail || user?.email)) {
      const nextEmail = (queryEmail || user?.email || '').toLowerCase();
      setEmailInput(nextEmail);
      setCooldown(getRemainingCooldownSeconds('resend', nextEmail));
    } else if (emailInput) {
      setCooldown(getRemainingCooldownSeconds('resend', emailInput));
    }
  }, [emailInput, queryEmail, user?.email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const isEmailConfirmed = Boolean(user?.email_confirmed_at || profile?.email_verified);

  useEffect(() => {
    if (isEmailConfirmed) {
      const target = nextPath
        ? `/auth/verification-success?next=${encodeURIComponent(nextPath)}`
        : '/auth/verification-success';
      navigate(target, { replace: true });
    }
  }, [isEmailConfirmed, navigate, nextPath]);

  const runningOnLocalhost =
    !IS_PRODUCTION &&
    typeof window !== 'undefined' &&
    isLocalhostUrl(window.location.origin);

  const handleResend = async () => {
    const targetEmail = emailInput.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      toast({ title: 'Enter a valid email address first', variant: 'error' });
      return;
    }
    if (cooldown > 0 || resending || resendLockRef.current) return;
    resendLockRef.current = true;
    setResending(true);
    try {
      const res = await resendConfirmation(targetEmail);
      if (res.retryAfterSeconds) {
        setCooldown(res.retryAfterSeconds);
      }
      if (res.error) {
        toast({ title: 'Could not resend email', description: res.error, variant: 'error' });
        return;
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast({
        title: 'Verification email dispatched',
        description: `Check ${targetEmail} for your RESTORA confirmation link.`,
        variant: 'success',
      });
    } finally {
      setResending(false);
      resendLockRef.current = false;
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNew = newEmailDraft.trim().toLowerCase();
    if (!cleanNew || !cleanNew.includes('@')) {
      toast({ title: 'Enter a valid replacement email address', variant: 'error' });
      return;
    }
    if (user?.id) {
      setResending(true);
      const res = await updateEmailAddress(cleanNew);
      setResending(false);
      if (res.error) {
        toast({ title: 'Email update failed', description: res.error, variant: 'error' });
        return;
      }
      setEmailInput(cleanNew);
      setChangingEmail(false);
      setNewEmailDraft('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast({
        title: 'Confirmation sent to new email',
        description: `Open the verification link sent to ${cleanNew}.`,
        variant: 'success',
      });
      return;
    }
    navigate('/register');
  };

  return (
    <VerificationShell
      title="Verify Your Email"
      subtitle="Open the confirmation link sent to your inbox to activate your RESTORA customer account."
    >
      <div className="space-y-4" data-testid="verify-email-page">
        <div className="rounded-2xl p-4 bg-emerald-500/12 border border-emerald-500/25 flex items-start gap-3">
          <MailCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed text-[#2C1E15] dark:text-[#F4F1F8]">
            <p className="font-extrabold">Confirmation link sent</p>
            <p>
              Registered Email:{' '}
              <strong className="break-all">{emailInput || 'Your registered address'}</strong>
            </p>
            <p className="text-[var(--role-text-muted)]">
              Check Inbox, Spam, or Promotions and tap the verification link. It will return you to
              RESTORA automatically.
            </p>
          </div>
        </div>

        {!queryEmail && !user?.email && (
          <GlassInput
            label="Registered Email Address"
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
          />
        )}

        {runningOnLocalhost && (
          <div className="rounded-2xl p-3 bg-amber-500/12 border border-amber-500/30 text-[11px] leading-relaxed text-[#2C1E15] dark:text-[#F4F1F8]">
            <strong>Mobile testing note:</strong> You requested confirmation from{' '}
            <code className="font-mono">{window.location.origin}</code>. Opening an email link on
            a phone will fail on <code className="font-mono">localhost</code> unless accessed via
            your reachable LAN IP, HTTPS tunnel, or deployed URL ({RESTORA_PRODUCTION_ORIGIN}).
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <CrystalPrimaryButton
            size="lg"
            className="w-full"
            onClick={handleResend}
            isLoading={resending}
            disabled={cooldown > 0}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            data-testid="verify-email-resend-btn"
          >
            {cooldown > 0
              ? `Resend Verification Email (${cooldown}s)`
              : 'Resend Verification Email'}
          </CrystalPrimaryButton>

          <CrystalSecondaryButton
            size="md"
            className="w-full"
            onClick={() => setChangingEmail((v) => !v)}
          >
            {user?.id ? 'Change Registered Email' : 'Use a Different Email Address'}
          </CrystalSecondaryButton>

          <Link
            to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
            className="text-center text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline pt-1"
          >
            Return to Sign In
          </Link>
        </div>

        {changingEmail && (
          <form
            onSubmit={handleChangeEmail}
            className="pt-3 border-t border-[#6F4E37]/15 space-y-3"
          >
            {user?.id ? (
              <>
                <GlassInput
                  label="New Email Address"
                  type="email"
                  value={newEmailDraft}
                  onChange={(e) => setNewEmailDraft(e.target.value)}
                  placeholder="newemail@example.com"
                  leftIcon={<Mail className="h-4 w-4" />}
                />
                <CrystalPrimaryButton type="submit" size="sm" className="w-full" isLoading={resending}>
                  Update Email &amp; Send Link
                </CrystalPrimaryButton>
              </>
            ) : (
              <div className="space-y-2 text-xs text-[var(--role-text-muted)]">
                <p>
                  Because your initial signup email is not yet confirmed, create a registration with
                  your preferred email address.
                </p>
                <CrystalPrimaryButton
                  type="button"
                  size="sm"
                  className="w-full"
                  onClick={() => navigate('/register')}
                >
                  Back to Registration
                </CrystalPrimaryButton>
              </div>
            )}
          </form>
        )}
      </div>
    </VerificationShell>
  );
};

/**
 * 2. /auth/callback — Processes Supabase PKCE code exchange & token_hash OTP verification once
 */
export const AuthCallbackPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshProfile, refreshSessionUser } = useAuth();
  const [statusMessage, setStatusMessage] = useState('Validating verification credentials with Supabase...');

  useEffect(() => {
    let active = true;

    const handleCallback = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          navigate('/auth/verification-error?reason=invalid&msg=Supabase%20not%20configured', {
            replace: true,
          });
        }
        return;
      }

      const parsed = parseAuthCallbackParams(location.search, location.hash);

      const failToError = (rawCode: string | null, rawMsg: string | null) => {
        const classified = classifyCallbackError(rawCode, rawMsg);
        clearCallbackUrlState('/auth/callback');
        if (!active) return;
        const params = new URLSearchParams({
          reason: classified.reason,
          ...(parsed.flow ? { flow: parsed.flow } : {}),
        });
        navigate(`/auth/verification-error?${params.toString()}`, { replace: true });
      };

      if (parsed.errorCode || parsed.errorDescription) {
        failToError(parsed.errorCode, parsed.errorDescription);
        return;
      }

      try {
        if (parsed.code) {
          setStatusMessage('Completing secure PKCE session verification...');
          const outcome = await runDeduplicatedAuthCallback(`pkce:${parsed.code}`, async () => {
            const { data, error } = await supabase!.auth.exchangeCodeForSession(parsed.code!);
            return { data, error };
          });
          if (outcome.error) {
            failToError(outcome.error.code ?? null, outcome.error.message);
            return;
          }
        } else if (parsed.tokenHash && parsed.otpType) {
          setStatusMessage('Verifying one-time confirmation token...');
          const outcome = await runDeduplicatedAuthCallback(
            `otp:${parsed.otpType}:${parsed.tokenHash}`,
            async () => {
              const { data, error } = await supabase!.auth.verifyOtp({
                token_hash: parsed.tokenHash!,
                type: parsed.otpType!,
              });
              return { data, error };
            }
          );
          if (outcome.error) {
            failToError(outcome.error.code ?? null, outcome.error.message);
            return;
          }
        } else if (parsed.hasImplicitTokens) {
          setStatusMessage('Establishing verified RESTORA session...');
          const cleanHash = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
          const hp = new URLSearchParams(cleanHash);
          const accessToken = hp.get('access_token');
          const refreshToken = hp.get('refresh_token');
          if (!accessToken || !refreshToken) {
            failToError('invalid', 'Incomplete session tokens in callback URL.');
            return;
          }
          const { error: sessionErr } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (sessionErr) {
            failToError(sessionErr.code ?? null, sessionErr.message);
            return;
          }
        } else {
          // Check whether client already completed URL exchange before mount
          const { data: existingSession } = await supabase.auth.getSession();
          if (!existingSession.session?.user) {
            failToError('missing', 'Missing authorization code or verification token.');
            return;
          }
        }

        const refreshedUser = await refreshSessionUser();
        await refreshProfile();
        clearCallbackUrlState('/auth/callback');

        if (!active) return;

        if (parsed.flow === 'recovery' || parsed.otpType === 'recovery') {
          navigate('/reset-password', { replace: true });
          return;
        }

        if (!refreshedUser || (!refreshedUser.email_confirmed_at && !refreshedUser.new_email)) {
          // Supabase confirmed OTP/code, ensure server reports confirmed user before showing success
          const { data: verifyUserCheck } = await supabase.auth.getUser();
          if (!verifyUserCheck.user?.email_confirmed_at) {
            failToError('invalid', 'Email confirmation could not be verified.');
            return;
          }
        }

        const successParams = new URLSearchParams();
        if (parsed.nextPath) successParams.set('next', parsed.nextPath);
        if (parsed.flow) successParams.set('flow', parsed.flow);
        const q = successParams.toString();
        navigate(`/auth/verification-success${q ? `?${q}` : ''}`, { replace: true });
      } catch (err) {
        failToError('network', err instanceof Error ? err.message : 'Network error during verification');
      }
    };

    void handleCallback();
    return () => {
      active = false;
    };
  }, [location.hash, location.search, navigate, refreshProfile, refreshSessionUser]);

  return (
    <VerificationShell
      title="Verifying Your Account"
      subtitle="Completing secure authentication handoff with RESTORA servers."
    >
      <div className="py-8 flex flex-col items-center text-center space-y-3" data-testid="auth-callback-loading">
        <div className="h-12 w-12 rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">{statusMessage}</p>
      </div>
    </VerificationShell>
  );
};

/**
 * 3. /auth/verification-success — Displays verified confirmation strictly after Supabase server verification
 */
export const VerificationSuccessPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, loading, refreshSessionUser } = useAuth();
  const [checkingServer, setCheckingServer] = useState(true);
  const [serverConfirmedEmail, setServerConfirmedEmail] = useState(false);

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const flow = searchParams.get('flow');

  useEffect(() => {
    let active = true;
    const verifyLiveUser = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) setCheckingServer(false);
        return;
      }
      const liveUser = await refreshSessionUser();
      if (active) {
        setServerConfirmedEmail(Boolean(liveUser?.email_confirmed_at));
        setCheckingServer(false);
      }
    };
    void verifyLiveUser();
    return () => {
      active = false;
    };
  }, [refreshSessionUser]);

  const confirmed = serverConfirmedEmail || Boolean(user?.email_confirmed_at || profile?.email_verified);
  const isPhoneVerified = Boolean(profile?.phone_verified || user?.phone_confirmed_at);

  if (loading || checkingServer) {
    return (
      <VerificationShell
        title="Confirming Verification Status"
        subtitle="Checking your live RESTORA session with Supabase..."
      >
        <div className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#6F4E37]" />
        </div>
      </VerificationShell>
    );
  }

  if (!confirmed) {
    return (
      <VerificationShell
        title="Verification Required"
        subtitle="We could not confirm a verified email session in this browser."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/25 flex items-start gap-3 text-xs">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
              Your email will show as verified once you open the confirmation link directly from
              your inbox or sign in with your verified credentials.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <CrystalPrimaryButton size="lg" className="w-full" onClick={() => navigate('/verify-email')}>
              Go to Email Verification Page
            </CrystalPrimaryButton>
            <CrystalSecondaryButton size="md" className="w-full" onClick={() => navigate('/login')}>
              Sign In to RESTORA
            </CrystalSecondaryButton>
          </div>
        </div>
      </VerificationShell>
    );
  }

  return (
    <VerificationShell
      title={flow === 'email_change' ? 'Email Updated & Verified' : 'Email Verified'}
      subtitle="Welcome back to RESTORA — Where Dining Meets Digital."
    >
      <div className="space-y-5" data-testid="verification-success-page">
        <div className="p-4 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
            <p className="font-extrabold text-sm">Your email has been successfully verified.</p>
            <p className="text-[var(--role-text-muted)]">
              Verified account: <strong>{user?.email ?? profile?.email}</strong>
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/5 border border-[#6F4E37]/15 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Email Verification
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
              Verified
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Phone className="h-4 w-4 text-[#6F4E37]" />
              Indian Mobile (+91) OTP
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                isPhoneVerified
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isPhoneVerified ? 'Verified' : 'Verify Inside Profile'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {nextPath && (
            <CrystalPrimaryButton size="lg" className="w-full" onClick={() => navigate(nextPath)}>
              Resume Reservation / Checkout
            </CrystalPrimaryButton>
          )}
          <CrystalPrimaryButton
            size="lg"
            className="w-full"
            onClick={() => navigate(isPhoneVerified ? '/' : '/profile/personal-info')}
          >
            {isPhoneVerified ? 'Explore Restaurants & Hotels' : 'Complete Mobile OTP Verification'}
          </CrystalPrimaryButton>
          <CrystalSecondaryButton size="md" className="w-full" onClick={() => navigate('/')}>
            Open RESTORA Home
          </CrystalSecondaryButton>
        </div>
      </div>
    </VerificationShell>
  );
};

/**
 * 4. /auth/verification-error — Clear diagnostics & rate-limited resend when links expire/fail
 */
export const VerificationErrorPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { resendConfirmation } = useAuth();
  const { toast } = useToast();

  const reason = searchParams.get('reason') ?? 'invalid';
  const info = classifyCallbackError(reason, searchParams.get('msg') ?? reason);

  const [emailDraft, setEmailDraft] = useState(searchParams.get('email') ?? '');
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(() => {
    const e = searchParams.get('email')?.trim().toLowerCase() ?? '';
    return e ? getRemainingCooldownSeconds('resend', e) : 0;
  });
  const resendLockRef = useRef(false);

  useEffect(() => {
    const clean = emailDraft.trim().toLowerCase();
    if (clean) {
      setCooldown(getRemainingCooldownSeconds('resend', clean));
    }
  }, [emailDraft]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = emailDraft.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      toast({ title: 'Enter the email address you registered with', variant: 'error' });
      return;
    }
    if (cooldown > 0 || resending || resendLockRef.current) return;
    resendLockRef.current = true;
    setResending(true);
    try {
      const res = await resendConfirmation(clean);
      if (res.retryAfterSeconds) {
        setCooldown(res.retryAfterSeconds);
      }
      if (res.error) {
        toast({ title: 'Could not resend verification link', description: res.error, variant: 'error' });
        return;
      }
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast({
        title: 'Fresh confirmation email sent',
        description: `Check ${clean} and open the newest verification link.`,
        variant: 'success',
      });
    } finally {
      setResending(false);
      resendLockRef.current = false;
    }
  };

  return (
    <VerificationShell title={info.headline} subtitle={info.message}>
      <div className="space-y-4" data-testid="verification-error-page">
        <div className="rounded-2xl p-4 bg-rose-500/12 border border-rose-500/30 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-rose-700 dark:text-rose-300 shrink-0 mt-0.5" />
          <p className="text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
            {reason === 'already_used'
              ? 'If you opened this verification link from another device or email app (for example on your phone after registering on your computer), your email may already be confirmed in Supabase. Try signing in below, or request a fresh link to verify on this device.'
              : 'If your email link expired or was already used when switching browsers or devices, enter your email below to send a new confirmation link.'}
          </p>
        </div>

        {reason === 'already_used' && (
          <CrystalPrimaryButton
            type="button"
            size="lg"
            className="w-full"
            onClick={() => navigate('/login')}
          >
            Try Signing In Now
          </CrystalPrimaryButton>
        )}

        <form onSubmit={handleResend} className="space-y-3">
          <GlassInput
            label="Email Address"
            type="email"
            value={emailDraft}
            onChange={(e) => setEmailDraft(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
          />
          <CrystalPrimaryButton
            type="submit"
            size="lg"
            className="w-full"
            isLoading={resending}
            disabled={cooldown > 0}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            {cooldown > 0
              ? `Resend Available in ${cooldown}s`
              : 'Send Fresh Verification Email'}
          </CrystalPrimaryButton>
        </form>

        <div className="flex items-center justify-between text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] pt-1">
          <button type="button" onClick={() => navigate('/login')} className="hover:underline cursor-pointer">
            Sign In Instead
          </button>
          <button type="button" onClick={() => navigate('/register')} className="hover:underline cursor-pointer">
            Register New Account
          </button>
        </div>
      </div>
    </VerificationShell>
  );
};
