import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ArrowLeft, BookmarkCheck, Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react';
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
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeRedirectPath } from '../lib/roleGuards';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirmPassword: z.string().min(6, 'Please confirm your password.'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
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
  const { demoLogin, isDemoAvailable, signIn } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const returnTarget = nextPath || '/my-bookings';

  const [email, setEmail] = useState(isDemoAvailable ? 'ananya.sharma@restora.demo' : '');
  const [password, setPassword] = useState(isDemoAvailable ? 'restora123' : '');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials');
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
      toast({
        title: 'Welcome back to RESTORA',
        description: nextPath
          ? 'Resuming your saved table and dining selection.'
          : 'Signed in via Supabase Auth.',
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
        description: nextPath
          ? 'Resuming your saved table and dining selection.'
          : 'Frontend preview session started.',
        variant: 'success',
      });
      navigate(returnTarget, { replace: true });
    }, 350);
  };

  return (
    <AuthBackdropShell
      title="Customer Sign In"
      subtitle="Access your reservations, favorite restaurants, and personalized dining offers."
    >
      {nextPath && (
        <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/75 dark:bg-white/10 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          <BookmarkCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Selections preserved:</strong> Sign in or continue as a preview diner to return
            directly to your saved table, seats, and food order.
          </p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <GlassInput
          label="Email Address"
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

        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--role-text-muted)]">
            {isDemoModeEnabled() ? 'Demo preview mode' : 'Secured via Supabase Auth'}
          </span>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {error && <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>}

        <CrystalPrimaryButton type="submit" size="lg" className="w-full" isLoading={loading}>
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
    </AuthBackdropShell>
  );
};

export const CustomerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { demoLogin, isDemoAvailable, signUp } = useAuth();
  const { toast } = useToast();

  const nextPath = sanitizeRedirectPath(searchParams.get('next'));
  const returnTarget = nextPath || '/profile';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse({ fullName, email, password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your registration details.');
      return;
    }
    setError(null);
    setLoading(true);

    const canDemoBypass = isDemoAvailable && email.trim().toLowerCase().endsWith('.demo');
    if (isSupabaseConfigured && !canDemoBypass) {
      const res = await signUp(fullName, email, password);
      setLoading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.requiresEmailConfirmation) {
        toast({
          title: 'Check your email to confirm',
          description: `Verification link sent to ${email.trim()}.`,
          variant: 'info',
        });
        navigate(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login', {
          replace: true,
        });
        return;
      }
      toast({
        title: 'Account created',
        description: nextPath
          ? `Welcome, ${fullName.trim()}. Resuming your booking.`
          : `Welcome to RESTORA, ${fullName.trim()}.`,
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
        title: 'Account created (Preview)',
        description: nextPath
          ? `Welcome, ${fullName.trim()}. Resuming your booking.`
          : `Welcome to RESTORA, ${fullName.trim()}.`,
        variant: 'success',
      });
      navigate(returnTarget, { replace: true });
    }, 350);
  };

  return (
    <AuthBackdropShell
      title="Create Your Account"
      subtitle="Join RESTORA to reserve exact tables and save your favorite culinary destinations."
    >
      {nextPath && (
        <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/75 dark:bg-white/10 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
          <BookmarkCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Your reservation draft is waiting:</strong> After creating your demo account,
            you will return directly to complete your booking.
          </p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <GlassInput
          label="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Ananya Sharma"
          leftIcon={<User className="h-4 w-4" />}
        />
        <GlassInput
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
        />
        <GlassInput
          label="Password"
          type={showPass ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 characters"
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
          label="Confirm Password"
          type={showPass ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
          leftIcon={<Lock className="h-4 w-4" />}
        />

        {error && <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>}

        <p className="text-[11px] text-[var(--role-text-muted)]">
          Demo preview registration · Simulated local session only, not production authentication.
        </p>

        <CrystalPrimaryButton type="submit" size="lg" className="w-full" isLoading={loading}>
          Create Account (Preview)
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
    </AuthBackdropShell>
  );
};

export const CustomerForgotPasswordPage: React.FC = () => {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().email('Please enter a valid email address.').safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid email');
      return;
    }
    setError(null);
    setSent(true);
    toast({
      title: 'Recovery preview sent',
      description: 'In production, a password reset link will be emailed to your inbox.',
      variant: 'info',
    });
  };

  return (
    <AuthBackdropShell
      title="Reset Password"
      subtitle="Enter your email address and we will prepare password recovery instructions."
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-[#E6E0F0]/75 dark:bg-white/10 text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
            Preview recovery link simulated for <strong>{email}</strong>. Backend email delivery
            will connect during Supabase integration.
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
          />
          {error && <p className="text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>}
          <CrystalPrimaryButton type="submit" size="lg" className="w-full">
            Send Recovery Instructions
          </CrystalPrimaryButton>
        </form>
      )}
    </AuthBackdropShell>
  );
};
