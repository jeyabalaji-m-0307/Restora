#!/usr/bin/env node
/**
 * ============================================================================
 * RESTORA Initial Super Administrator Provisioning (Server-Side Only)
 * ============================================================================
 * Idempotent script that provisions the initial RESTORA Super Administrator
 * exclusively via the Supabase Auth Admin API from a trusted server runtime.
 *
 * Usage (interactive masked prompt recommended so secrets never hit shell history):
 *   set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
 *   npm run provision:admin
 *
 * Optional flags:
 *   --email=admin@domain.com
 *   --name="RESTORA Administrator"
 *   --allow-additional   (only when adding another admin when one already exists)
 *   --verify-only        (verifies existing super_admin status without writes)
 *
 * Security guarantees:
 * - Never exposes or writes SUPABASE_SERVICE_ROLE_KEY into Vite env or src/
 * - Never stores credentials in repository files
 * - Never logs raw passwords
 * - Prevents accidental duplicate super_admin accounts unless --allow-additional
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';

function loadDotEnvIfUnset(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getArgFlag(name) {
  return process.argv.includes(`--${name}`);
}

function getArgValue(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length).trim() : '';
}

function askQuestion(promptText) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = function _writeToOutput(str) {
      if (!muted) {
        process.stdout.write(str);
      } else if (str.includes('\n')) {
        process.stdout.write('\n');
      } else {
        process.stdout.write('*');
      }
    };
    process.stdout.write(promptText);
    muted = true;
    rl.question('', (answer) => {
      muted = false;
      rl.close();
      resolve(answer);
    });
  });
}

function validateCredentials(email, password) {
  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  const errors = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
    errors.push('Administrator email must be a valid email address.');
  }
  if (!password || password.length < 12) {
    errors.push('Administrator password must be at least 12 characters long.');
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.push('Administrator password must include uppercase, lowercase, and numeric characters.');
  }
  return { valid: errors.length === 0, normalizedEmail, errors };
}

async function findAuthUserByEmail(adminClient, targetEmail) {
  let page = 1;
  const perPage = 200;
  while (page <= 25) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`auth.admin.listUsers failed: ${error.message}`);
    const users = data?.users ?? [];
    const match = users.find((u) => String(u.email ?? '').trim().toLowerCase() === targetEmail);
    if (match) return match;
    if (users.length < perPage) break;
    page += 1;
  }
  return null;
}

async function main() {
  const rootDir = process.cwd();
  loadDotEnvIfUnset(path.join(rootDir, '.env.local'));
  loadDotEnvIfUnset(path.join(rootDir, '.env'));

  if (process.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
    console.error('SECURITY ABORT: Remove VITE_SUPABASE_SERVICE_ROLE_KEY immediately. Never prefix a service role key with VITE_.');
    process.exit(1);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing required server environment variables: SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const allowAdditional = getArgFlag('allow-additional');
  const verifyOnly = getArgFlag('verify-only');

  const { data: existingAdmins, error: adminsErr } = await adminClient
    .from('profiles')
    .select('id, email, full_name, role, is_active, account_status, email_verified')
    .eq('role', 'super_admin');

  if (adminsErr) {
    console.error(`Failed querying profiles: ${adminsErr.message}`);
    process.exit(1);
  }

  if (verifyOnly) {
    console.log(`Active super_admin count: ${(existingAdmins ?? []).filter((a) => a.is_active).length}`);
    for (const row of existingAdmins ?? []) {
      console.log(`- ${row.email} (id=${row.id}, active=${row.is_active}, status=${row.account_status ?? 'active'})`);
    }
    const { data: perms } = await adminClient
      .from('permissions')
      .select('portal, resource, action')
      .eq('role', 'super_admin');
    const portals = Array.from(new Set((perms ?? []).map((p) => p.portal)));
    console.log(`Super Admin permissions portals configured: ${portals.join(', ') || 'NONE'}`);
    process.exit(0);
  }

  const email =
    getArgValue('email') ||
    process.env.RESTORA_ADMIN_EMAIL ||
    (await askQuestion('Super Administrator Email: '));
  const fullName =
    getArgValue('name') ||
    process.env.RESTORA_ADMIN_NAME ||
    (await askQuestion('Full Name (default: RESTORA Super Administrator): ')) ||
    'RESTORA Super Administrator';
  const password =
    process.env.RESTORA_ADMIN_PASSWORD ||
    (await askHidden('Super Administrator Password (min 12 chars, upper/lower/number): '));

  const validation = validateCredentials(email, password);
  if (!validation.valid) {
    console.error('Validation failed:');
    for (const err of validation.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  const targetEmail = validation.normalizedEmail;
  const conflictingAdmin = (existingAdmins ?? []).find(
    (a) => String(a.email ?? '').trim().toLowerCase() !== targetEmail
  );

  if (conflictingAdmin && !allowAdditional) {
    console.error(
      `Provisioning blocked to prevent duplicate Super Administrator accounts. Existing Super Admin: ${conflictingAdmin.email}. Pass --allow-additional if another admin is intentional.`
    );
    process.exit(1);
  }

  const existingAuthUser = await findAuthUserByEmail(adminClient, targetEmail);
  let userId = existingAuthUser?.id ?? null;

  if (existingAuthUser) {
    const { data: updatedUser, error: updErr } = await adminClient.auth.admin.updateUserById(
      existingAuthUser.id,
      {
        password,
        email_confirm: true,
        user_metadata: {
          ...(existingAuthUser.user_metadata ?? {}),
          full_name: fullName,
        },
      }
    );
    if (updErr || !updatedUser?.user) {
      console.error(`Failed updating existing auth user: ${updErr?.message}`);
      process.exit(1);
    }
    userId = updatedUser.user.id;
    console.log(`Updated verified Auth account for ${targetEmail} (id=${userId}).`);
  } else {
    const { data: createdUser, error: createErr } = await adminClient.auth.admin.createUser({
      email: targetEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr || !createdUser?.user) {
      console.error(`Failed creating auth user: ${createErr?.message}`);
      process.exit(1);
    }
    userId = createdUser.user.id;
    console.log(`Created verified Auth account for ${targetEmail} (id=${userId}).`);
  }

  // Upsert Super Administrator profile (trigger creates customer first on insert; explicitly promote here)
  const { error: profileErr } = await adminClient.from('profiles').upsert(
    {
      id: userId,
      email: targetEmail,
      full_name: fullName,
      role: 'super_admin',
      is_active: true,
      account_status: 'active',
      email_verified: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (profileErr) {
    console.error(`Failed promoting Super Administrator profile: ${profileErr.message}`);
    process.exit(1);
  }

  const [{ data: verifiedProfile }, { data: portalPerms }] = await Promise.all([
    adminClient
      .from('profiles')
      .select('id, email, full_name, role, is_active, account_status, email_verified')
      .eq('id', userId)
      .single(),
    adminClient.from('permissions').select('portal').eq('role', 'super_admin'),
  ]);

  const activePortals = Array.from(new Set((portalPerms ?? []).map((p) => p.portal))).sort();

  await adminClient.from('audit_logs').insert({
    actor_user_id: userId,
    action: existingAuthUser ? 'super_admin_updated' : 'super_admin_provisioned',
    entity_type: 'profile',
    entity_id: userId,
    metadata: {
      email: targetEmail,
      portals: activePortals,
      source: 'server_cli_provisioning',
    },
  });

  console.log('\nProvisioning verification succeeded:');
  console.log(`  ID            : ${verifiedProfile?.id}`);
  console.log(`  Email         : ${verifiedProfile?.email}`);
  console.log(`  Role          : ${verifiedProfile?.role}`);
  console.log(`  Active        : ${verifiedProfile?.is_active} (${verifiedProfile?.account_status})`);
  console.log(`  Email Verified: ${verifiedProfile?.email_verified}`);
  console.log(`  Portals       : ${activePortals.join(', ')}`);
}

main().catch((err) => {
  console.error('Provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
