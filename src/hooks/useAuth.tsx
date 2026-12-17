import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { buildAuthRedirectUrl } from '../config/appUrl';
import { isDemoModeEnabled } from '../config/environment';
import {
  SUSPENDED_ACCOUNT_MESSAGE,
  classifyAuthError,
  isDuplicateEmailResponse,
  isEmailNotConfirmedError,
  mapAuthErrorMessage,
} from '../lib/authErrors';
import {
  getRemainingCooldownSeconds,
  recordAuthCooldown,
} from '../lib/authRateLimit';
import {
  PORTAL_ALLOWED_ROLES,
  type AuthPortalKey,
} from '../lib/roleGuards';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { subscribeTablesWithReconnect } from '../lib/realtimeSync';
import type { Profile, UserRole } from '../types';

interface AuthActionResult {
  error: string | null;
  errorCode?: string;
  retryAfterSeconds?: number;
  role?: UserRole;
  allowedPortals?: AuthPortalKey[];
  requiresEmailConfirmation?: boolean;
  isDuplicateEmail?: boolean;
}

interface SignInOptions {
  rememberSession?: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  allowedPortals: AuthPortalKey[];
  loading: boolean;
  isAuthenticated: boolean;
  isPasswordRecovery: boolean;
  isDemoSession: boolean;
  isDemoAvailable: boolean;
  signIn: (email: string, password: string, options?: SignInOptions) => Promise<AuthActionResult>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<AuthActionResult>;
  resendConfirmation: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<Profile | null>;
  refreshSessionUser: () => Promise<User | null>;
  updateProfileDetails: (updates: {
    full_name?: string;
    phone?: string | null;
    avatar_url?: string | null;
  }) => Promise<{ error: string | null }>;
  sendMobileOtp: (e164Phone: string) => Promise<AuthActionResult>;
  verifyMobileOtp: (e164Phone: string, otpCode: string) => Promise<AuthActionResult>;
  updateEmailAddress: (newEmail: string) => Promise<AuthActionResult>;
  /** Demo role session helper — strictly disabled in production */
  demoLogin: (role: UserRole, overrides?: { fullName?: string; email?: string }) => void;
  switchDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_ROLE_STORAGE_KEY = 'restora_demo_role';
const DEMO_IDENTITY_STORAGE_KEY = 'restora_demo_identity';
const REMEMBER_SESSION_KEY = 'restora_remember_session';
const SESSION_TAB_ALIVE_KEY = 'restora_tab_alive';

function isProfileAccountActive(profile: Profile | null | undefined): boolean {
  if (!profile) return false;
  if (!profile.is_active) return false;
  if (profile.account_status && profile.account_status !== 'active') return false;
  return true;
}

function deriveAllowedPortalsForRole(role: UserRole | null | undefined): AuthPortalKey[] {
  if (!role) return [];
  return (Object.keys(PORTAL_ALLOWED_ROLES) as AuthPortalKey[]).filter((portalKey) =>
    PORTAL_ALLOWED_ROLES[portalKey].includes(role)
  );
}

async function fetchServerAuthContext(): Promise<{
  authenticated: boolean;
  role: UserRole | null;
  accountStatus?: string;
  allowedPortals: AuthPortalKey[] | null;
  isActive: boolean;
} | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_my_auth_context');
    if (error || !data || typeof data !== 'object') return null;
    const raw = data as {
      authenticated?: boolean;
      role?: unknown;
      is_active?: boolean;
      account_status?: string;
      allowed_portals?: unknown;
    };
    if (!raw.authenticated) return null;
    const active = Boolean(raw.is_active !== false && (!raw.account_status || raw.account_status === 'active'));
    const validRoles = new Set<UserRole>(['customer', 'restaurant_owner', 'restaurant_staff', 'super_admin']);
    const parsedRole =
      typeof raw.role === 'string' && validRoles.has(raw.role as UserRole)
        ? (raw.role as UserRole)
        : null;
    const validKeys = new Set<AuthPortalKey>(['admin', 'owner', 'staff', 'customer']);
    const parsedPortals = Array.isArray(raw.allowed_portals)
      ? raw.allowed_portals.filter(
          (item): item is AuthPortalKey => typeof item === 'string' && validKeys.has(item as AuthPortalKey)
        )
      : null;
    return {
      authenticated: true,
      role: parsedRole,
      accountStatus: raw.account_status,
      allowedPortals: parsedPortals,
      isActive: active,
    };
  } catch {
    return null;
  }
}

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
    .select(
      'id, email, full_name, phone, avatar_url, role, is_active, email_verified, phone_verified, phone_verified_at, account_status, created_at, updated_at'
    )
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as Profile;
}

async function ensureProfileRow(authUser: User): Promise<Profile | null> {
  if (!supabase) return null;
  const existing = await fetchProfileRow(authUser.id);
  if (existing) return existing;

  // Missing-profile recovery: create customer row strictly for auth.uid() = id
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    String(meta.full_name ?? '').trim() ||
    authUser.email?.split('@')[0] ||
    'RESTORA Customer';
  const phone = String(meta.phone ?? '').trim() || null;

  await supabase.from('profiles').upsert(
    {
      id: authUser.id,
      email: (authUser.email ?? '').toLowerCase(),
      full_name: fullName,
      phone,
      role: 'customer',
      is_active: true,
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );

  return fetchProfileRow(authUser.id);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allowedPortals, setAllowedPortals] = useState<AuthPortalKey[]>([]);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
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
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const initialResolvedRef = useRef(false);
  const activeProfileUserIdRef = useRef<string | null>(null);
  const inFlightProfileRef = useRef<Map<string, Promise<Profile | null>>>(new Map());
  const inFlightOpsRef = useRef<Set<'signIn' | 'signUp' | 'resend' | 'reset'>>(new Set());

  const loadProfile = useCallback(async (authUser: User | null | undefined): Promise<Profile | null> => {
    if (!authUser?.id || !supabase) {
      activeProfileUserIdRef.current = null;
      setProfile(null);
      setAllowedPortals([]);
      setProfileLoading(false);
      return null;
    }

    const existingPromise = inFlightProfileRef.current.get(authUser.id);
    if (existingPromise) {
      return existingPromise;
    }

    setProfileLoading(true);
    const task = (async (): Promise<Profile | null> => {
      try {
        const [row, serverCtx] = await Promise.all([
          ensureProfileRow(authUser),
          fetchServerAuthContext(),
        ]);

        const effectiveRow: Profile | null =
          row ??
          (serverCtx?.authenticated && serverCtx.role
            ? {
                id: authUser.id,
                full_name:
                  String(authUser.user_metadata?.full_name ?? authUser.user_metadata?.name ?? '') ||
                  (authUser.email ? authUser.email.split('@')[0] : 'RESTORA User'),
                email: authUser.email ?? '',
                phone: authUser.phone ?? null,
                avatar_url:
                  (authUser.user_metadata?.avatar_url as string | undefined) ?? null,
                role: serverCtx.role,
                is_active: serverCtx.isActive,
                account_status: serverCtx.accountStatus as Profile['account_status'],
                email_verified: Boolean(authUser.email_confirmed_at),
                phone_verified: Boolean(authUser.phone_confirmed_at),
                created_at: authUser.created_at ?? new Date().toISOString(),
                updated_at: authUser.updated_at ?? new Date().toISOString(),
              }
            : null);

        if (
          effectiveRow &&
          (!isProfileAccountActive(effectiveRow) || (serverCtx && !serverCtx.isActive))
        ) {
          await supabase.auth.signOut();
          activeProfileUserIdRef.current = null;
          setSession(null);
          setUser(null);
          setProfile(null);
          setAllowedPortals([]);
          return { ...effectiveRow, is_active: false };
        }

        activeProfileUserIdRef.current = effectiveRow ? effectiveRow.id : null;
        setProfile(effectiveRow);
        setAllowedPortals(
          serverCtx?.allowedPortals ?? deriveAllowedPortalsForRole(effectiveRow?.role)
        );
        return effectiveRow;
      } finally {
        inFlightProfileRef.current.delete(authUser.id);
        setProfileLoading(false);
      }
    })();

    inFlightProfileRef.current.set(authUser.id, task);
    return task;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    initialResolvedRef.current = false;

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'INITIAL_SESSION' && initialResolvedRef.current) return;
      initialResolvedRef.current = true;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }

      if (nextSession?.user) {
        const authUser = nextSession.user;
        const needsProfileHydration = activeProfileUserIdRef.current !== authUser.id;
        if (needsProfileHydration) {
          activeProfileUserIdRef.current = null;
          setProfile(null);
          setAllowedPortals([]);
          setProfileLoading(true);
        }

        setSession(nextSession);
        setUser(authUser);

        if (needsProfileHydration) {
          // Defer DB fetch outside onAuthStateChange synchronous callback to prevent Supabase deadlock
          window.setTimeout(() => {
            if (mounted) {
              void loadProfile(authUser).finally(() => {
                if (mounted) setLoading(false);
              });
            }
          }, 0);
        } else {
          setLoading(false);
        }
      } else {
        activeProfileUserIdRef.current = null;
        setSession(nextSession);
        setUser(null);
        setProfile(null);
        setAllowedPortals([]);
        setProfileLoading(false);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      initialResolvedRef.current = true;
      setSession(data.session);
      if (data.session?.user && supabase) {
        let ephemeralExpired = false;
        try {
          if (
            window.localStorage.getItem(REMEMBER_SESSION_KEY) === '0' &&
            !window.sessionStorage.getItem(SESSION_TAB_ALIVE_KEY)
          ) {
            ephemeralExpired = true;
          } else {
            window.sessionStorage.setItem(SESSION_TAB_ALIVE_KEY, '1');
          }
        } catch {
          // ignore storage errors
        }

        if (ephemeralExpired) {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          setAllowedPortals([]);
          if (mounted) setLoading(false);
          return;
        }

        const { data: liveUserRes, error: liveUserErr } = await supabase.auth.getUser();
        if (liveUserErr || !liveUserRes?.user) {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          setAllowedPortals([]);
        } else {
          setUser(liveUserRes.user);
          await loadProfile(liveUserRes.user);
        }
      } else {
        setUser(null);
        setProfile(null);
        setAllowedPortals([]);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const demoLogin = useCallback(
    (nextRole: UserRole, overrides?: { fullName?: string; email?: string }) => {
      if (!isDemoModeEnabled()) return;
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
    async (
      email: string,
      password: string,
      options?: SignInOptions
    ): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Authentication is temporarily unavailable. Please try again.',
        };
      }

      if (inFlightOpsRef.current.has('signIn')) {
        return { error: 'Sign-in is already in progress. Please wait.' };
      }
      inFlightOpsRef.current.add('signIn');

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error) {
          const errObj = error as { message?: string; code?: string; status?: number };
          const classified = classifyAuthError(errObj);
          const needsVerify =
            classified.category === 'email_not_confirmed' || isEmailNotConfirmedError(error.message);
          return {
            error: classified.message,
            errorCode: classified.category,
            retryAfterSeconds: classified.retryAfterSeconds || undefined,
            requiresEmailConfirmation: needsVerify,
          };
        }

        if (!data.user || !data.session) {
          return { error: 'Authentication is temporarily unavailable. Please try again.' };
        }

        try {
          const remember = options?.rememberSession !== false;
          window.localStorage.setItem(REMEMBER_SESSION_KEY, remember ? '1' : '0');
          window.sessionStorage.setItem(SESSION_TAB_ALIVE_KEY, '1');
        } catch {
          // ignore storage errors
        }

        const loaded = await loadProfile(data.user);
        if (!loaded) {
          await supabase.auth.signOut();
          return { error: 'Authentication is temporarily unavailable. Please try again.' };
        }
        if (!isProfileAccountActive(loaded)) {
          await supabase.auth.signOut();
          return { error: SUSPENDED_ACCOUNT_MESSAGE };
        }

        setSession(data.session);
        setUser(data.user);
        setDemoRole(null);
        try {
          window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
          window.localStorage.removeItem(DEMO_IDENTITY_STORAGE_KEY);
        } catch {
          // ignore
        }

        return {
          error: null,
          role: loaded.role,
          allowedPortals: deriveAllowedPortalsForRole(loaded.role),
        };
      } catch (err) {
        const classified = classifyAuthError(err instanceof Error ? err.message : 'Network error');
        return {
          error: classified.message,
          errorCode: classified.category,
        };
      } finally {
        inFlightOpsRef.current.delete('signIn');
      }
    },
    [loadProfile]
  );

  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      phone?: string
    ): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase) {
        return {
          error: 'Authentication service is not configured. Check your Supabase environment settings.',
        };
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const cleanPhone = (phone ?? '').trim();

      const activeCooldown = getRemainingCooldownSeconds('signup', cleanEmail);
      if (activeCooldown > 0) {
        return {
          error: `Please wait ${activeCooldown} seconds before submitting another registration request.`,
          errorCode: 'over_email_send_rate_limit',
          retryAfterSeconds: activeCooldown,
        };
      }

      if (inFlightOpsRef.current.has('signUp')) {
        return { error: 'Registration request already in progress. Please wait.' };
      }
      inFlightOpsRef.current.add('signUp');

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              ...(cleanPhone ? { phone: cleanPhone } : {}),
            },
            emailRedirectTo: buildAuthRedirectUrl('/auth/callback?flow=signup'),
          },
        });

        if (error) {
          const errObj = error as { message?: string; code?: string; status?: number };
          const classified = classifyAuthError(errObj);
          if (classified.isRateLimit) {
            recordAuthCooldown('signup', cleanEmail, classified.retryAfterSeconds || 60);
          }
          return {
            error: classified.message,
            errorCode: classified.category,
            retryAfterSeconds: classified.retryAfterSeconds || undefined,
            isDuplicateEmail: classified.category === 'user_already_exists',
          };
        }

        if (isDuplicateEmailResponse(data.user)) {
          return {
            error:
              'An account with this email address already exists. Please sign in or reset your password.',
            errorCode: 'user_already_exists',
            isDuplicateEmail: true,
          };
        }

        if (data.session?.user) {
          setSession(data.session);
          setUser(data.session.user);
          const loaded = await loadProfile(data.session.user);
          return {
            error: null,
            role: loaded?.role ?? 'customer',
            requiresEmailConfirmation: false,
          };
        }

        // Start 60s verification email resend cooldown immediately upon confirmation email dispatch
        recordAuthCooldown('resend', cleanEmail, 60);
        return {
          error: null,
          role: 'customer',
          requiresEmailConfirmation: true,
          retryAfterSeconds: 60,
        };
      } catch (err) {
        const classified = classifyAuthError(err instanceof Error ? err.message : 'Network error');
        return {
          error: classified.message,
          errorCode: classified.category,
        };
      } finally {
        inFlightOpsRef.current.delete('signUp');
      }
    },
    [loadProfile]
  );

  const resendConfirmation = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Authentication service is not configured.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    const activeCooldown = getRemainingCooldownSeconds('resend', cleanEmail);
    if (activeCooldown > 0) {
      return {
        error: `Please wait ${activeCooldown} seconds before requesting another verification email.`,
        errorCode: 'over_email_send_rate_limit',
        retryAfterSeconds: activeCooldown,
      };
    }
    if (inFlightOpsRef.current.has('resend')) {
      return { error: 'Verification email dispatch is already in progress.' };
    }
    inFlightOpsRef.current.add('resend');

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: buildAuthRedirectUrl('/auth/callback?flow=signup'),
        },
      });
      if (error) {
        const errObj = error as { message?: string; code?: string; status?: number };
        const classified = classifyAuthError(errObj);
        if (classified.isRateLimit) {
          recordAuthCooldown('resend', cleanEmail, classified.retryAfterSeconds || 60);
        }
        return {
          error: classified.message,
          errorCode: classified.category,
          retryAfterSeconds: classified.retryAfterSeconds || undefined,
        };
      }
      recordAuthCooldown('resend', cleanEmail, 60);
      return { error: null, retryAfterSeconds: 60 };
    } catch (err) {
      const classified = classifyAuthError(err instanceof Error ? err.message : 'Network error');
      return {
        error: classified.message,
        errorCode: classified.category,
      };
    } finally {
      inFlightOpsRef.current.delete('resend');
    }
  }, []);

  const signOut = useCallback(async () => {
    setDemoRole(null);
    setDemoIdentity(null);
    setIsPasswordRecovery(false);
    try {
      window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      window.localStorage.removeItem(DEMO_IDENTITY_STORAGE_KEY);
      window.localStorage.removeItem(REMEMBER_SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_TAB_ALIVE_KEY);
    } catch {
      // ignore
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    activeProfileUserIdRef.current = null;
    setProfileLoading(false);
    setSession(null);
    setUser(null);
    setProfile(null);
    setAllowedPortals([]);
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: 'Supabase Auth is not configured yet. Configure your environment variables first.',
      };
    }
    const cleanEmail = email.trim().toLowerCase();
    const activeCooldown = getRemainingCooldownSeconds('recovery', cleanEmail);
    if (activeCooldown > 0) {
      return {
        error: `Please wait ${activeCooldown} seconds before requesting another password reset email.`,
        errorCode: 'over_email_send_rate_limit',
        retryAfterSeconds: activeCooldown,
      };
    }
    if (inFlightOpsRef.current.has('reset')) {
      return { error: 'Password reset request is already in progress.' };
    }
    inFlightOpsRef.current.add('reset');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: buildAuthRedirectUrl('/auth/callback?flow=recovery'),
      });
      if (error) {
        const errObj = error as { message?: string; code?: string; status?: number };
        const classified = classifyAuthError(errObj);
        if (classified.isRateLimit) {
          recordAuthCooldown('recovery', cleanEmail, classified.retryAfterSeconds || 60);
        }
        return {
          error: classified.message,
          errorCode: classified.category,
          retryAfterSeconds: classified.retryAfterSeconds || undefined,
        };
      }
      recordAuthCooldown('recovery', cleanEmail, 60);
      return { error: null, retryAfterSeconds: 60 };
    } catch (err) {
      const classified = classifyAuthError(err instanceof Error ? err.message : 'Network error');
      return {
        error: classified.message,
        errorCode: classified.category,
      };
    } finally {
      inFlightOpsRef.current.delete('reset');
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase Auth is not configured yet.' };
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: mapAuthErrorMessage(error.message) };
      setIsPasswordRecovery(false);
      return { error: null };
    } catch (err) {
      return {
        error: mapAuthErrorMessage(err instanceof Error ? err.message : 'Network error'),
      };
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    return loadProfile(user);
  }, [loadProfile, user]);

  const updateProfileDetails = useCallback(
    async (updates: {
      full_name?: string;
      phone?: string | null;
      avatar_url?: string | null;
    }): Promise<{ error: string | null }> => {
      if (!supabase || !user?.id) {
        return { error: 'Authenticated Supabase session is required to save profile changes.' };
      }

      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.full_name !== undefined) payload.full_name = updates.full_name.trim();
      if (updates.phone !== undefined) payload.phone = updates.phone ? updates.phone.trim() : null;
      if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id);

      if (error) return { error: error.message };
      await loadProfile(user);
      return { error: null };
    },
    [loadProfile, user]
  );

  const refreshSessionUser = useCallback(async (): Promise<User | null> => {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data: sessionRes } = await supabase.auth.getSession();
      if (!sessionRes.session) {
        setSession(null);
        setUser(null);
        return null;
      }
      setSession(sessionRes.session);
      const { data: userRes, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userRes.user) {
        return sessionRes.session.user ?? null;
      }
      setUser(userRes.user);
      return userRes.user;
    } catch {
      return null;
    }
  }, []);

  const otpAttemptsRef = useRef<Record<string, number>>({});

  const sendMobileOtp = useCallback(
    async (e164Phone: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase || !user?.id) {
        return { error: 'Authenticated Supabase session is required to verify a mobile number.' };
      }
      const normalized = e164Phone.trim();
      if (!/^\+\d{8,15}$/.test(normalized)) {
        return { error: 'Enter a valid mobile number in international +E.164 format (e.g., +919876543210).' };
      }
      try {
        const { error } = await supabase.auth.updateUser({ phone: normalized });
        if (error) {
          return { error: mapAuthErrorMessage(error.message) };
        }
        otpAttemptsRef.current[normalized] = 0;
        return { error: null };
      } catch (err) {
        return {
          error: mapAuthErrorMessage(err instanceof Error ? err.message : 'Network error'),
        };
      }
    },
    [user?.id]
  );

  const verifyMobileOtp = useCallback(
    async (e164Phone: string, otpCode: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase || !user?.id) {
        return { error: 'Authenticated Supabase session is required to verify OTP.' };
      }
      const normalized = e164Phone.trim();
      const cleanToken = otpCode.trim();
      if (!/^\d{4,8}$/.test(cleanToken)) {
        return { error: 'Enter the numeric OTP code sent to your mobile number.' };
      }
      const attempts = otpAttemptsRef.current[normalized] ?? 0;
      if (attempts >= 5) {
        return {
          error: 'Too many incorrect OTP attempts. Please wait and request a fresh verification code.',
        };
      }
      try {
        const { error } = await supabase.auth.verifyOtp({
          phone: normalized,
          token: cleanToken,
          type: 'phone_change',
        });
        if (error) {
          otpAttemptsRef.current[normalized] = attempts + 1;
          return { error: mapAuthErrorMessage(error.message) };
        }
        otpAttemptsRef.current[normalized] = 0;
        const { data: sessionData } = await supabase.auth.refreshSession();
        const { data: serverUserRes } = await supabase.auth.getUser();
        const verifiedUser = serverUserRes?.user ?? sessionData.session?.user ?? null;
        if (!verifiedUser?.phone_confirmed_at) {
          return { error: 'Server did not confirm phone verification status. Please try again.' };
        }
        if (sessionData.session) setSession(sessionData.session);
        setUser(verifiedUser);
        await loadProfile(verifiedUser);
        return { error: null };
      } catch (err) {
        return {
          error: mapAuthErrorMessage(err instanceof Error ? err.message : 'Network error'),
        };
      }
    },
    [loadProfile, user?.id]
  );

  const updateEmailAddress = useCallback(
    async (newEmail: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured || !supabase || !user?.id) {
        return { error: 'Authenticated Supabase session is required to update email.' };
      }
      try {
        const { error } = await supabase.auth.updateUser(
          { email: newEmail.trim().toLowerCase() },
          { emailRedirectTo: buildAuthRedirectUrl('/auth/callback?flow=email_change') }
        );
        if (error) {
          return { error: mapAuthErrorMessage(error.message) };
        }
        await loadProfile(user);
        return { error: null, requiresEmailConfirmation: true };
      } catch (err) {
        return {
          error: mapAuthErrorMessage(err instanceof Error ? err.message : 'Network error'),
        };
      }
    },
    [loadProfile, user]
  );

  const demoAllowed = isDemoModeEnabled();

  useEffect(() => {
    if (demoAllowed || !isSupabaseConfigured || !supabase || !user?.id) return undefined;
    const currentUser = user;
    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `restora-profile-sync-${currentUser.id}`,
      tables: [
        { table: 'profiles', filter: `id=eq.${currentUser.id}` },
        { table: 'restaurant_memberships', filter: `user_id=eq.${currentUser.id}` },
      ],
      onSync: () => {
        void loadProfile(currentUser);
      },
    });
  }, [demoAllowed, loadProfile, user]);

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
        allowedPortals: hasLiveSession
          ? allowedPortals
          : deriveAllowedPortalsForRole(effectiveProfile?.role),
        loading: loading || (hasLiveSession && profileLoading),
        isAuthenticated: hasLiveSession || isDemoSession,
        isPasswordRecovery,
        isDemoSession,
        isDemoAvailable: demoAllowed,
        signIn,
        signUp,
        resendConfirmation,
        signOut,
        requestPasswordReset,
        updatePassword,
        refreshProfile,
        refreshSessionUser,
        updateProfileDetails,
        sendMobileOtp,
        verifyMobileOtp,
        updateEmailAddress,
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
