import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Mail } from 'lucide-react';
import { Button, ButtonLink, Card, Input, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { forgotPasswordSchema, type ForgotPasswordValues } from '../lib/validation';

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setServerError(null);
    const result = await requestPasswordReset(values.email);
    if (result.error) {
      setServerError(result.error);
      toast({ title: 'Could not send reset link', description: result.error, variant: 'error' });
      return;
    }

    setSentEmail(values.email);
    toast({
      title: 'Recovery email sent',
      description: 'Check your inbox for the password reset link.',
      variant: 'success',
    });
  };

  return (
    <Card padding="lg">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
          Reset your password
        </h2>
        <p className="text-sm text-[#171717]/65 mt-1">
          Enter your account email and we will send a secure Supabase recovery link.
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mb-5 rounded-xl bg-[#FEF7EC] border border-[#D97706]/25 p-3.5 text-xs text-[#92400E] flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Supabase Auth is not configured yet.{' '}
            <Link to="/setup" className="underline font-semibold text-[#171717]">
              Open Setup
            </Link>
          </span>
        </div>
      )}

      {sentEmail ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#ECF5F2] border border-[#287A61]/25 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#287A61] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[#171717]">
              <p className="font-semibold">Check your inbox</p>
              <p className="text-xs text-[#171717]/70 mt-1">
                If an account exists for <strong>{sentEmail}</strong>, a password reset link is on
                its way.
              </p>
            </div>
          </div>
          <ButtonLink to="/login" fullWidth variant="outline">
            Return to Log in
          </ButtonLink>
        </div>
      ) : (
        <>
          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 p-3.5 text-xs font-medium text-[#B91C1C]"
            >
              {serverError}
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
            <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
              Send recovery link
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#171717]/65">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[#F05A45] hover:text-[#D94732]">
              Log in
            </Link>
          </p>
        </>
      )}
    </Card>
  );
};
