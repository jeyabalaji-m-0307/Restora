/**
 * ============================================================================
 * RESTORA AUTH ERROR MAPPING & SECURITY GUARDS
 * (src/lib/authErrors.ts)
 * ============================================================================
 * Maps Supabase Auth errors into clear, customer-friendly messages without
 * leaking backend internals, and detects obfuscated duplicate signups.
 * ============================================================================
 */

export function isEmailNotConfirmedError(rawMessage: string | undefined | null): boolean {
  if (!rawMessage) return false;
  const msg = rawMessage.toLowerCase();
  return msg.includes('email not confirmed') || msg.includes('confirm your email');
}

export function isDuplicateEmailResponse(
  user: { identities?: unknown[] | null } | null | undefined
): boolean {
  return Boolean(user && Array.isArray(user.identities) && user.identities.length === 0);
}

export function mapAuthErrorMessage(rawMessage: string | undefined | null): string {
  const msg = (rawMessage ?? '').trim();
  if (!msg) {
    return 'Authentication request could not be completed. Please try again.';
  }
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return 'Incorrect email address or password. Please check your credentials and try again.';
  }
  if (isEmailNotConfirmedError(lower)) {
    return 'Your email address is not verified yet. Please check your inbox or resend the verification email below.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already registered') ||
    lower.includes('already exists') ||
    lower.includes('email_exists')
  ) {
    return 'An account with this email address already exists. Please sign in or reset your password.';
  }
  if (lower.includes('invalid format') || lower.includes('unable to validate email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('password') && (lower.includes('weak') || lower.includes('at least') || lower.includes('short'))) {
    return 'Password is too weak. Use at least 8 characters including one uppercase letter and one number.';
  }
  if (lower.includes('same password') || lower.includes('different from the old password')) {
    return 'Please choose a new password that differs from your previous password.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('security purposes')) {
    return 'Too many attempts in a short period. Please wait a minute and try again.';
  }
  if (
    lower.includes('unsupported phone provider') ||
    lower.includes('phone logins are disabled') ||
    lower.includes('sms') ||
    lower.includes('twilio')
  ) {
    return 'Mobile SMS OTP is not yet active on the authentication server. Configure Twilio / SMS provider in Supabase Auth Settings.';
  }
  if (lower.includes('phone_exists') || (lower.includes('phone') && lower.includes('already'))) {
    return 'This mobile number is already registered with another RESTORA account.';
  }
  if (
    lower.includes('token has expired') ||
    lower.includes('invalid otp') ||
    (lower.includes('otp') && lower.includes('expired')) ||
    (lower.includes('token') && lower.includes('invalid'))
  ) {
    return 'The verification code is invalid or expired. Please request a fresh OTP and try again.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('timeout')) {
    return 'Unable to connect to RESTORA authentication servers. Check your internet connection and retry.';
  }
  if (lower.includes('session missing') || lower.includes('refresh_token') || lower.includes('jwt expired')) {
    return 'Your session has expired. Please sign in again to continue.';
  }
  if (lower.includes('signup is disabled') || lower.includes('signups not allowed')) {
    return 'Account registration is currently disabled by platform administrators.';
  }
  return 'Authentication could not be completed. Please verify your details and try again.';
}
