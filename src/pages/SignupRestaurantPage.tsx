import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Building2, CheckCircle2 } from 'lucide-react';
import { isDemoModeEnabled } from '../config/environment';
import { LOGIN_SCENES } from '../config/media';
import { CinematicBackground } from '../components/motion/MotionPrimitives';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import { Button, Input, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { restaurantFormSchema, type RestaurantFormValues } from '../lib/validation';
import { portalService } from '../services/portalService';
import { isSupabaseConfigured } from '../lib/supabase';

export const SignupRestaurantPage: React.FC = () => {
  const { user, demoLogin, isDemoAvailable } = useAuth();
  const { setRoleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [submittedVenue, setSubmittedVenue] = useState<string | null>(null);

  useEffect(() => {
    setRoleTheme('owner');
  }, [setRoleTheme]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: {
      name: '',
      cuisine: 'Rajasthani Royal',
      city: 'Jaipur',
      neighborhood: '',
      address: '',
      phone: '',
      email: '',
      price_tier: 3,
      description: '',
      special_offer_label: '',
    },
  });

  const onSubmit = async (values: RestaurantFormValues) => {
    if (isSupabaseConfigured && user) {
      const { error } = await portalService.registerRestaurant(user.id, values);
      if (error) {
        toast({ title: 'Submission failed', description: error, variant: 'error' });
        return;
      }
      setSubmittedVenue(values.name);
      toast({
        title: 'Restaurant submitted for approval',
        description: 'Our Super Admin team will review and activate your listing.',
        variant: 'success',
      });
      return;
    }

    if (!isDemoAvailable) {
      toast({
        title: 'Owner sign-in required',
        description: 'Please sign in first to submit a real restaurant application to Supabase.',
        variant: 'error',
      });
      navigate('/owner?next=%2Fsignup%2Frestaurant');
      return;
    }

    // Demo mode registration preview
    setSubmittedVenue(values.name);
    toast({
      title: 'Demo venue registered',
      description: `${values.name} added to demo onboarding queue.`,
      variant: 'success',
    });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--role-bg)] text-[var(--role-text)]">
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between p-10 overflow-hidden text-white">
        <CinematicBackground
          slides={[LOGIN_SCENES.owner]}
          overlayClassName="bg-gradient-to-t from-[#0D211B]/92 via-[#154538]/65 to-[#0D211B]/40"
        />
        <div className="relative z-10">
          <Link to="/">
            <RestoraLogo light />
          </Link>
        </div>
        <div className="relative z-10 mb-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C9A24B]/25 border border-[#C9A24B]/40 text-xs font-semibold text-[#F6DF9F]">
            <Building2 className="h-3.5 w-3.5" />
            Partner Onboarding
          </span>
          <h2 className="text-3xl font-bold text-white leading-tight">
            Bring your dining room to RESTORA
          </h2>
          <p className="text-sm text-white/80">
            Interactive 2D/3D floor plans, live kitchen kanban, QR menus, waiter routing, and transparent analytics built for Indian hospitality.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
        <div className="max-w-2xl w-full mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/login/owner"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--role-text-muted)] hover:text-[var(--role-text)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Owner Login
            </Link>
            <Link to="/signup" className="text-xs font-semibold text-[#F05A45] hover:underline">
              Customer signup instead
            </Link>
          </div>

          <div className="rounded-3xl bg-[var(--role-surface)] border border-[var(--role-border)] shadow-xl p-7 sm:p-9">
            {submittedVenue ? (
              <div className="text-center py-6 space-y-4">
                <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/15 flex items-center justify-center">
                  <CheckCircle2 className="h-7 w-7 text-[#16A34A]" />
                </div>
                <h1 className="text-2xl font-bold">{submittedVenue} received</h1>
                <p className="text-sm text-[var(--role-text-muted)] max-w-md mx-auto">
                  Your restaurant profile is queued for Super Admin verification. You can preview the full Owner Dashboard now.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button
                    variant="forest"
                    onClick={() => {
                      if (isDemoModeEnabled() && isDemoAvailable) {
                        demoLogin('restaurant_owner');
                      }
                      navigate('/owner/dashboard');
                    }}
                  >
                    Open Owner Dashboard
                  </Button>
                  <Button variant="outline" onClick={() => setSubmittedVenue(null)}>
                    Submit Another Venue
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold">Register Your Restaurant</h1>
                  <p className="text-xs sm:text-sm text-[var(--role-text-muted)] mt-1">
                    Provide your dining room details. All fields are validated with Zod before submission.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Restaurant name"
                    placeholder="Haveli Courtyard Kitchen"
                    error={errors.name?.message}
                    {...register('name')}
                  />
                  <Input
                    label="Primary cuisine"
                    placeholder="Rajasthani, South Indian, Mughlai..."
                    error={errors.cuisine?.message}
                    {...register('cuisine')}
                  />
                  <Input
                    label="City"
                    placeholder="Udaipur / Jaipur / Mumbai / Chennai"
                    error={errors.city?.message}
                    {...register('city')}
                  />
                  <Input
                    label="Neighborhood"
                    placeholder="Banjara Hills, Indiranagar, Colaba..."
                    error={errors.neighborhood?.message}
                    {...register('neighborhood')}
                  />
                </div>

                <Input
                  label="Full street address"
                  placeholder="14 Heritage Lane, Lake Pichola, Udaipur, Rajasthan"
                  error={errors.address?.message}
                  {...register('address')}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input label="Contact phone" placeholder="+91 98290 11220" {...register('phone')} />
                  <Input
                    label="Business email"
                    type="email"
                    placeholder="desk@haveli.in"
                    error={errors.email?.message}
                    {...register('email')}
                  />
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Price tier</label>
                    <select
                      className="w-full h-11 rounded-xl border border-[#171717]/15 bg-white text-[#171717] px-3 text-sm"
                      {...register('price_tier', { valueAsNumber: true })}
                    >
                      <option value={1}>₹ (Casual)</option>
                      <option value={2}>₹₹ (Mid-Range)</option>
                      <option value={3}>₹₹₹ (Upscale)</option>
                      <option value={4}>₹₹₹₹ (Heritage Luxury)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">Hospitality overview</label>
                  <textarea
                    rows={3}
                    placeholder="Tell diners about your culinary philosophy, seating areas (Rooftop, AC Hall, Garden)..."
                    className="w-full rounded-xl border border-[#171717]/15 bg-white text-[#171717] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#287A61]"
                    {...register('description')}
                  />
                </div>

                <Button type="submit" variant="forest" size="lg" fullWidth isLoading={isSubmitting}>
                  Submit Restaurant Application
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
