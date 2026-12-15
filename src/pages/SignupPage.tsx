import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Button, ButtonLink, Card, Input, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { getDefaultRouteForRole } from '../lib/roleGuards';
import { signupSchema, type SignupFormValues } from '../lib/validation';

export const SignupPage: React.FC = () => {
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);
  const [awaitingVerify, setAwaitingVerify] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setAuthError(null);

    const result = await signUp(values.fullName, values.email, values.password);
    if (result.error) {
      setAuthError(result.error);
      toast({
        title: isSupabaseConfigured ? 'Registration failed' : 'Supabase not configured',
        description: result.error,
        variant: isSupabaseConfigured ? 'error' : 'warning',
      });
      return;
    }

    if (result.requiresEmailConfirmation) {
      setAwaitingVerify(values.email);
      toast({
        title: 'Verify your email',
        description: 'Check your inbox to activate your RESTORA account.',
        variant: 'success',
      });
      return;
    }

    toast({
      title: 'Account created',
      description: 'Welcome to RESTORA.',
      variant: 'success',
    });
    navigate(getDefaultRouteForRole(result.role), { replace: true });
  };

  return (
    <Card padding="lg">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
          Create your account
        </h2>
        <p className="text-sm text-[#171717]/65 mt-1">
          Start reserving tables immediately. Restaurant owners can submit a venue for approval
          after signing in.
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mb-5 rounded-xl bg-[#FEF7EC] border border-[#D97706]/25 p-3.5 text-xs text-[#92400E] flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#B45309]">Supabase Auth not connected</p>
            <p className="mt-0.5 leading-relaxed">
              Account creation requires a live Supabase project.{' '}
              <Link to="/setup" className="underline font-semibold text-[#171717]">
                Open Setup
              </Link>
            </p>
          </div>
        </div>
      )}

      {awaitingVerify ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#ECF5F2] border border-[#287A61]/25 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#287A61] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[#171717]">
              <p className="font-semibold">Confirm your email address</p>
              <p className="text-xs text-[#171717]/70 mt-1">
                We sent a verification link to <strong>{awaitingVerify}</strong>. Once confirmed,
                sign in to access RESTORA.
              </p>
            </div>
          </div>
          <ButtonLink to="/login" fullWidth>
            Go to Log in
          </ButtonLink>
        </div>
      ) : (
        <>
          {authError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 p-3.5 text-xs font-medium text-[#B91C1C]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              leftIcon={<User className="h-4 w-4" />}
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="8+ chars, 1 uppercase, 1 number"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <div className="rounded-xl bg-[#F5F3EF] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#171717]/70">
              <ShieldCheck className="h-4 w-4 text-[#287A61] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                All new accounts start with the verified Customer role in PostgreSQL. Restaurant
                ownership and staff roles are granted exclusively through backend approval or owner
                provisioning.
              </span>
            </div>

            <Button type="submit" fullWidth size="lg" isLoading={isSubmitting} className="mt-2">
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#171717]/65">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#F05A45] hover:text-[#D94732]">
              Log in
            </Link>
          </p>
        </>
      )}
    </Card>
  );
};
