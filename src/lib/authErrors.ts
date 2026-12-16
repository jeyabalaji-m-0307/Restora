/**
 * ============================================================================
 * RESTORA AUTH ERROR MAPPING, CLASSIFICATION & SECURITY GUARDS
 * (src/lib/authErrors.ts)
 * ============================================================================
 * Maps Supabase Auth errors (by structured `code`, HTTP `status`, and message)
 * into transparent, user-friendly guidance without exposing internal secrets.
 * ============================================================================
 */

export const UNAUTHORIZED_PORTAL_MESSAGE = 'You do not have permission to access this portal.';
export const SUSPENDED_ACCOUNT_MESSAGE =
  'Your account is currently inactive. Contact your administrator.';

export interface SupabaseAuthErrorLike {
  message?: string | null;
  code?: string | null;
  status?: number | null;
}

export type AuthErrorCategory =
  | 'over_email_send_rate_limit'
  | 'over_request_rate_limit'
  | 'email_address_invalid'
  | 'user_already_exists'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'otp_expired'
  | 'otp_disabled'
  | 'weak_password'
  | 'same_password'
  | 'inactive_account'
  | 'unauthorized_portal'
  | 'phone_exists'
  | 'sms_provider_unavailable'
  | 'session_expired'
  | 'signup_disabled'
  | 'network_error'
  | 'server_error';

export interface ClassifiedAuthError {
  category: AuthErrorCategory;
  message: string;
  retryAfterSeconds: number;
  isRateLimit: boolean;
  isEmailRateLimit: boolean;
}

export function isEmailNotConfirmedError(rawMessage: string | undefined | null): boolean {
  if (!rawMessage) return false;
  const msg = rawMessage.toLowerCase();
  return (
    msg.includes('email not confirmed') ||
    msg.includes('email_not_confirmed') ||
    msg.includes('confirm your email')
  );
}

export function isDuplicateEmailResponse(
  user: { identities?: unknown[] | null } | null | undefined
): boolean {
  return Boolean(user && Array.isArray(user.identities) && user.identities.length === 0);
}

export function extractRetryAfterSeconds(rawMessage: string | undefined | null): number {
  const msg = (rawMessage ?? '').toLowerCase();
  const secMatch = msg.match(/after\s+(\d+)\s*seconds?/i);
  if (secMatch) {
    const parsed = Number(secMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(300, Math.max(5, Math.ceil(parsed)));
    }
  }
  const minMatch = msg.match(/after\s+(\d+)\s*minutes?/i);
  if (minMatch) {
    const parsed = Number(minMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(900, parsed * 60);
    }
  }
  return 60;
}

export function classifyAuthError(
  errOrMsg: string | SupabaseAuthErrorLike | null | undefined
): ClassifiedAuthError {
  const rawMessage =
    typeof errOrMsg === 'string' ? errOrMsg : (errOrMsg?.message ?? '');
  const rawCode =
    typeof errOrMsg === 'string' ? '' : (errOrMsg?.code ?? '');
  const status =
    typeof errOrMsg === 'string' ? undefined : (errOrMsg?.status ?? undefined);

  const msg = rawMessage.trim();
  const code = rawCode.trim().toLowerCase();
  const lower = msg.toLowerCase();

  if (!msg && !code) {
    return {
      category: 'server_error',
      message: 'Authentication is temporarily unavailable. Please try again.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'over_email_send_rate_limit' ||
    lower.includes('email rate limit exceeded') ||
    lower.includes('security purposes, you can only request this after')
  ) {
    const retryAfterSeconds = extractRetryAfterSeconds(msg);
    const hasExplicitWait = /after\s+\d+\s*(seconds?|minutes?)/i.test(msg);
    return {
      category: 'over_email_send_rate_limit',
      message: hasExplicitWait
        ? `For account security, please wait ${retryAfterSeconds} seconds before requesting another verification or recovery email.`
        : 'Verification email sending limit reached for this project right now. Please wait before trying again (or configure custom SMTP such as Resend in Supabase Auth for higher delivery limits).',
      retryAfterSeconds: hasExplicitWait ? retryAfterSeconds : 120,
      isRateLimit: true,
      isEmailRateLimit: true,
    };
  }

  if (
    code === 'over_request_rate_limit' ||
    status === 429 ||
    lower.includes('too many requests') ||
    lower.includes('rate limit')
  ) {
    const retryAfterSeconds = extractRetryAfterSeconds(msg);
    return {
      category: 'over_request_rate_limit',
      message: `Too many requests in a short window. Please wait ${retryAfterSeconds} seconds and try again.`,
      retryAfterSeconds,
      isRateLimit: true,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'invalid_credentials' ||
    lower.includes('invalid login credentials') ||
    lower.includes('invalid_credentials')
  ) {
    return {
      category: 'invalid_credentials',
      message: 'Your email or password is incorrect. Please try again.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (lower.includes('inactive') || lower.includes('suspended') || lower.includes('deactivated')) {
    return {
      category: 'inactive_account',
      message: SUSPENDED_ACCOUNT_MESSAGE,
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (lower.includes('permission to access') || lower.includes('unauthorized portal')) {
    return {
      category: 'unauthorized_portal',
      message: UNAUTHORIZED_PORTAL_MESSAGE,
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (code === 'email_not_confirmed' || isEmailNotConfirmedError(lower)) {
    return {
      category: 'email_not_confirmed',
      message:
        'Your email address is not verified yet. Please check your inbox or resend the verification email below.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    lower.includes('user already registered') ||
    lower.includes('already registered') ||
    lower.includes('already exists')
  ) {
    return {
      category: 'user_already_exists',
      message:
        'An account with this email address already exists. Please sign in or reset your password.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'email_address_invalid' ||
    code === 'validation_failed' ||
    lower.includes('invalid format') ||
    lower.includes('unable to validate email') ||
    (lower.includes('email address') && lower.includes('invalid'))
  ) {
    return {
      category: 'email_address_invalid',
      message: 'Please enter a valid email address from an active mail domain.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'otp_disabled' ||
    lower.includes('otp_disabled') ||
    lower.includes('signups not allowed for otp') ||
    lower.includes('email logins are disabled')
  ) {
    return {
      category: 'otp_disabled',
      message:
        'One-time verification code login is currently disabled. Please sign in with your registered email and password.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'otp_expired' ||
    lower.includes('otp_expired') ||
    lower.includes('token has expired') ||
    lower.includes('invalid otp') ||
    (lower.includes('otp') && lower.includes('expired')) ||
    (lower.includes('token') && lower.includes('invalid'))
  ) {
    return {
      category: 'otp_expired',
      message:
        'The verification link or OTP has expired or is invalid. Request a fresh one and try again.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'weak_password' ||
    (lower.includes('password') &&
      (lower.includes('weak') || lower.includes('at least') || lower.includes('short')))
  ) {
    return {
      category: 'weak_password',
      message:
        'Password is too weak. Use at least 8 characters including one uppercase letter and one number.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'same_password' ||
    lower.includes('same password') ||
    lower.includes('different from the old password')
  ) {
    return {
      category: 'same_password',
      message: 'Please choose a new password that differs from your previous password.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    lower.includes('unsupported phone provider') ||
    lower.includes('phone logins are disabled') ||
    lower.includes('sms') ||
    lower.includes('twilio')
  ) {
    return {
      category: 'sms_provider_unavailable',
      message:
        'Mobile SMS OTP is not yet active on the authentication server. Configure Twilio / SMS provider in Supabase Auth Settings.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'phone_exists' ||
    lower.includes('phone_exists') ||
    (lower.includes('phone') && lower.includes('already'))
  ) {
    return {
      category: 'phone_exists',
      message: 'This mobile number is already registered with another RESTORA account.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused')
  ) {
    return {
      category: 'network_error',
      message: 'Unable to connect securely. Please check your internet connection.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'session_not_found' ||
    lower.includes('session missing') ||
    lower.includes('refresh_token') ||
    lower.includes('jwt expired') ||
    lower.includes('session expired')
  ) {
    return {
      category: 'session_expired',
      message: 'Your session has expired. Please sign in again.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  if (
    code === 'signup_disabled' ||
    lower.includes('signup is disabled') ||
    lower.includes('signups not allowed')
  ) {
    return {
      category: 'signup_disabled',
      message: 'Account registration is currently disabled by platform administrators.',
      retryAfterSeconds: 0,
      isRateLimit: false,
      isEmailRateLimit: false,
    };
  }

  return {
    category: 'server_error',
    message:
      status && status >= 500
        ? 'The authentication server encountered a temporary error. Please try again shortly.'
        : 'Authentication is temporarily unavailable. Please try again.',
    retryAfterSeconds: 0,
    isRateLimit: false,
    isEmailRateLimit: false,
  };
}

export function mapAuthErrorMessage(
  errOrMsg: string | SupabaseAuthErrorLike | undefined | null
): string {
  return classifyAuthError(errOrMsg).message;
}
