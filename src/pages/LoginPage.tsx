import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Lock, Mail } from 'lucide-react';
import { Button, Card, Input, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { getDefaultRouteForRole, sanitizeRedirectPath } from '../lib/roleGuards';
import { loginSchema, type LoginFormValues } from '../lib/validation';

export const LoginPage: React.FC = () => {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);

    const result = await signIn(values.email, values.password);
    if (result.error) {
      setAuthError(result.error);
      toast({
        title: isSupabaseConfigured ? 'Sign in failed' : 'Supabase not configured',
        description: result.error,
        variant: isSupabaseConfigured ? 'error' : 'warning',
      });
      return;
    }

    toast({
      title: 'Signed in',
      description: 'Welcome back to RESTORA.',
      variant: 'success',
    });

    const safeNext = sanitizeRedirectPath(searchParams.get('next'));
    navigate(safeNext ?? getDefaultRouteForRole(result.role), { replace: true });
  };

  return (
    <Card padding="lg">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
          Welcome back
        </h2>
        <p className="text-sm text-[#171717]/65 mt-1">
          Sign in to manage reservations, favorite dining rooms, or your restaurant workspace.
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
              Form validation is live, and real authentication activates once you configure your
              Supabase keys.{' '}
              <Link to="/setup" className="underline font-semibold text-[#171717]">
                Open Setup
              </Link>
            </p>
          </div>
        </div>
      )}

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
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="mt-1.5 text-right">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#F05A45] hover:text-[#D94732]"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting} className="mt-2">
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#171717]/65">
        New to RESTORA?{' '}
        <Link to="/signup" className="font-semibold text-[#F05A45] hover:text-[#D94732]">
          Create an account
        </Link>
      </p>
    </Card>
  );
};
