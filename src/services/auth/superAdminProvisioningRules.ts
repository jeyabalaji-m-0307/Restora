/**
 * Validation and idempotency rules for Initial Super Administrator provisioning.
 * Kept pure so both the server-side CLI provisioning script and unit tests
 * enforce identical security invariants without exposing secrets.
 */

export interface AdminCredentialValidation {
  valid: boolean;
  normalizedEmail: string;
  errors: string[];
}

export interface ExistingSuperAdminRecord {
  id: string;
  email: string;
  role: string;
  is_active?: boolean;
  account_status?: string;
}

export type ProvisioningPlanAction =
  | { kind: 'reject_duplicate_admin'; existingEmail: string; reason: string }
  | { kind: 'update_existing_admin'; authUserId: string; email: string }
  | { kind: 'promote_existing_auth_user'; authUserId: string; email: string }
  | { kind: 'create_new_admin'; email: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeAdminEmail(email: string): string {
  return String(email ?? '').trim().toLowerCase();
}

/**
 * Validates initial Super Administrator email and password before invoking
 * Supabase Auth Admin API from a trusted server environment.
 */
export function validateSuperAdminCredentials(
  email: string,
  password: string
): AdminCredentialValidation {
  const normalizedEmail = normalizeAdminEmail(email);
  const pwd = String(password ?? '');
  const errors: string[] = [];

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    errors.push('Administrator email must be a valid email address.');
  }

  if (pwd.length < 12) {
    errors.push('Administrator password must be at least 12 characters long.');
  }
  if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
    errors.push('Administrator password must include uppercase, lowercase, and numeric characters.');
  }

  return {
    valid: errors.length === 0,
    normalizedEmail,
    errors,
  };
}

/**
 * Determines the idempotent provisioning action given existing super_admin profiles
 * and any existing auth.users account matching the target email.
 */
export function planSuperAdminProvisioning(params: {
  targetEmail: string;
  existingSuperAdmins: ExistingSuperAdminRecord[];
  existingAuthUserId: string | null;
  allowAdditionalAdmin?: boolean;
}): ProvisioningPlanAction {
  const targetEmail = normalizeAdminEmail(params.targetEmail);
  const matchingAdmin = params.existingSuperAdmins.find(
    (row) => normalizeAdminEmail(row.email) === targetEmail
  );

  if (matchingAdmin) {
    return {
      kind: 'update_existing_admin',
      authUserId: params.existingAuthUserId ?? matchingAdmin.id,
      email: targetEmail,
    };
  }

  if (params.existingSuperAdmins.length > 0 && !params.allowAdditionalAdmin) {
    return {
      kind: 'reject_duplicate_admin',
      existingEmail: params.existingSuperAdmins[0].email,
      reason: `An active Super Administrator (${params.existingSuperAdmins[0].email}) is already provisioned. Pass --allow-additional only if an additional admin is explicitly required.`,
    };
  }

  if (params.existingAuthUserId) {
    return {
      kind: 'promote_existing_auth_user',
      authUserId: params.existingAuthUserId,
      email: targetEmail,
    };
  }

  return {
    kind: 'create_new_admin',
    email: targetEmail,
  };
}

/**
 * Verifies required portal permissions coverage for a Super Administrator.
 */
export const SUPER_ADMIN_REQUIRED_PORTALS = ['admin', 'owner', 'staff', 'customer'] as const;
