import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { Button, Card, Input, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { resetPasswordSchema, type ResetPasswordValues } from '../lib/validation';

export const ResetPasswordPage: React.FC = () => {
  const { updatePassword } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    setServerError(null);
    const result = await updatePassword(values.password);
    if (result.error) {
      setServerError(result.error);
      toast({ title: 'Password update failed', description: result.error, variant: 'error' });
      return;
    }

    toast({
      title: 'Password updated',
      description: 'You can now sign in with your new password.',
      variant: 'success',
    });
    navigate('/login');
  };

  return (
    <Card padding="lg">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
          Choose a new password
        </h2>
        <p className="text-sm text-[#171717]/65 mt-1">
          Set a strong password with at least 8 characters, one uppercase letter, and one number.
        </p>
      </div>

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
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="8+ chars, 1 uppercase, 1 number"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Update password
        </Button>
      </form>
    </Card>
  );
};
