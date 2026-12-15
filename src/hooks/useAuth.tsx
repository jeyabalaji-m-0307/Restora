import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isDemoModeEnabled } from '../config/environment';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile, UserRole } from '../types';

interface AuthActionResult {
  error: string | null;
  role?: UserRole;
  requiresEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  loading: boolean;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isDemoAvailable: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (fullName: string, email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<Profile | null>;
  updateProfileDetails: (updates: {
    full_name?: string;
    phone?: string | null;
    avatar_url?: string | null;
  }) => Promise<{ error: string | null }>;
  /** Demo role session helper — strictly disabled in production */
  demoLogin: (role: UserRole, overrides?: { fullName?: string; email?: string }) => void;
  switchDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_ROLE_STORAGE_KEY = 'restora_demo_role';
const DEMO_IDENTITY_STORAGE_KEY = 'restora_demo_identity';

const DEMO_PROFILES: Record<UserRole, Profile> = {
  customer: {
    id: 'demo-customer-001',
    email: 'ananya.sharma@restora.demo',
    full_name: 'Ananya Sharma',
    phone: '+91 98201 44120',
    avatar_url: null,
    role: 'customer',
    is_active: true,
    created_at: '2026-01-12T10:00:00.000Z',
    updated_at: '2026-01-12T10:00:00.000Z',
  },
  restaurant_owner: {
    id: 'demo-owner-001',
    email: 'vikram.mehta@suryamahal.demo',
    full_name: 'Vikramaditya Mehta',
    phone: '+91 98290 77810',
    avatar_url: null,
    role: 'restaurant_owner',
    is_active: true,
    created_at: '2026-01-05T10:00:00.000Z',
    updated_at: '2026-01-05T10:00:00.000Z',
  },
  restaurant_staff: {
    id: 'demo-staff-001',
    email: 'rohan.nair@suryamahal.demo',
    full_name: 'Rohan Nair',
    phone: '+91 98451 61209',
    avatar_url: null,
    role: 'restaurant_staff',
    is_active: true,
    created_at: '2026-02-01T08:30:00.000Z',
    updated_at: '2026-02-01T08:30:00.000Z',
  },
  super_admin: {
    id: 'demo-admin-001',
    email: 'kavya.iyer@restora.demo',
    full_name: 'Kavya Iyer',
    phone: '+91 99001 10044',
    avatar_url: null,
    role: 'super_admin',
    is_active: true,
    created_at: '2025-11-01T08:00:00.000Z',
    updated_at: '2025-11-01T08:00:00.000Z',
  },
};

function readStoredDemoRole(): UserRole | null {
  if (!isDemoModeEnabled()) return null;
  try {
    const raw = window.localStorage.getItem(DEMO_ROLE_STORAGE_KEY);
    if (
      raw === 'customer' ||
      raw === 'restaurant_owner' ||
      raw === 'restaurant_staff' ||
      raw === 'super_admin'
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchProfileRow(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, is_active, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as Profile;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [demoRole, setDemoRole] = useState<UserRole | null>(() => readStoredDemoRole());
  const [demoIdentity, setDemoIdentity] = useState<{ fullName?: string; email?: string } | null>(
    () => {
      try {
        const raw = window.localStorage.getItem(DEMO_IDENTITY_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as { fullName?: string; email?: string }) : null;
      } catch {
        return null;
      }
    }
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadProfile = useCallback(async (userId: string | undefined): Promise<Profile | null> => {
    if (!userId || !supabase) {
      setProfile(null);
      return null;
    }
    const row = await fetchProfileRow(userId);
    setProfile(row);
    return row;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadProfile(data.session.user.id);
      } else {
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const demoLogin = useCallback(
    (nextRole: UserRole, overrides?: { fullName?: string; email?: string }) => {
      if (!isDemoModeEnabled()) {
        return;
      }
      setDemoRole(nextRole);
      const cleanOverrides =
        overrides && (overrides.fullName?.trim() || overrides.email?.trim())
          ? {
              fullName: overrides.fullName?.trim() || undefined,
              email: overrides.email?.trim() || undefined,
            }
          : null;
      setDemoIdentity(cleanOverrides);
      try {
        window.localStorage.setItem(DEMO_ROLE_STORAGE_KEY, nextRole);
        if (cleanOverrides) {
          window.localStorage.setItem(DEMO_IDENTITY_STORAGE_KEY, JSON.stringify(cleanOverrides));
        } else {
          window.localStorage.removeItem(DEMO_IDENTITY_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }
    },
    []
  );

  const switchDemoRole = useCallback(
    (nextRole: UserRole) => {
      demoLogin(nextRole);
    },
    [demoLogin]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error:
            'Supabase Auth is not configured yet. Use "Demo Login" below to explore this role workspace, or connect Supabase in Setup.',
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        return { error: error.message };
      }

      const loaded = await loadProfile(data.user?.id);
      if (loaded && !loaded.is_active) {
        await supabase.auth.signOut();
        return { error: 'Your account has been deactivated. Contact an administrator.' };
      }

      setDemoRole(null);
      try {
        window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      } catch {
        // ignore
      }

      return { error: null, role: loaded?.role ?? 'customer' };
    },
    [loadProfile]
  );

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error:
            'Supabase Auth is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Demo Login.',
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/login/customer`,
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (data.session?.user) {
        const loaded = await loadProfile(data.session.user.id);
        return { error: null, role: loaded?.role ?? 'customer', requiresEmailConfirmation: false };
      }

      return { error: null, role: 'customer', requiresEmailConfirmation: true };
    },
    [loadProfile]
  );

  const signOut = useCallback(async () => {
    setDemoRole(null);
    setDemoIdentity(null);
    try {
      window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      window.localStorage.removeItem(DEMO_IDENTITY_STORAGE_KEY);
    } catch {
      // ignore
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: 'Supabase Auth is not configured yet. Configure your environment variables first.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase Auth is not configured yet.' };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const refreshProfile = useCallback(async () => {
    return loadProfile(user?.id);
  }, [loadProfile, user?.id]);

  const updateProfileDetails = useCallback(
    async (updates: {
      full_name?: string;
      phone?: string | null;
      avatar_url?: string | null;
    }): Promise<{ error: string | null }> => {
      if (!supabase || !user?.id) {
        return { error: 'Authenticated Supabase session is required to save profile changes.' };
      }
      const { error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) return { error: error.message };
      await loadProfile(user.id);
      return { error: null };
    },
    [loadProfile, user?.id]
  );

  const demoAllowed = isDemoModeEnabled();
  const hasLiveSession = Boolean(user && session);
  const isDemoSession = demoAllowed && !hasLiveSession && Boolean(demoRole);
  const effectiveProfile = hasLiveSession
    ? profile
    : demoAllowed && demoRole
    ? {
        ...DEMO_PROFILES[demoRole],
        full_name: demoIdentity?.fullName || DEMO_PROFILES[demoRole].full_name,
        email: demoIdentity?.email || DEMO_PROFILES[demoRole].email,
      }
    : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile: effectiveProfile,
        role: effectiveProfile?.role ?? null,
        loading,
        isAuthenticated: hasLiveSession || isDemoSession,
        isDemoSession,
        isDemoAvailable: demoAllowed,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
        updateProfileDetails,
        demoLogin,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
