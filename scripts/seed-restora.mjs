import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

for (const candidate of ['.env', '.env.local']) {
  const full = path.join(rootDir, candidate);
  if (fs.existsSync(full)) {
    const parsed = dotenv.parse(fs.readFileSync(full, 'utf8'));
    for (const [k, v] of Object.entries(parsed)) {
      if (!process.env[k] || v) process.env[k] = v;
    }
  }
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment.');
  process.exit(1);
}

const SYSTEM_PROTECTED_TABLES = new Set([
  'profiles',
  'audit_logs',
  'data_deletion_requests',
  'email_logs',
  'seed_manifest',
]);

const REFERENCE_CATALOG_TABLES = new Set([
  'indian_locations',
  'permissions',
  'regional_specialities',
]);

const USER_BOUND_CAPPED_TABLES = new Set(['customer_preferences']);

const RLS_OWNER_PRIVATE_TABLES = new Set(['user_addresses']);

async function discoverPublicTablesViaOpenApi(bearerToken) {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Accept: 'application/openapi+json',
  };
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/`, { headers });
  if (!res.ok) {
    throw new Error(`OpenAPI schema discovery failed with HTTP ${res.status}`);
  }
  const spec = await res.json();
  const paths = Object.keys(spec.paths ?? {});
  return paths
    .map((p) => p.replace(/^\//, ''))
    .filter((name) => name && !name.startsWith('rpc/'))
    .sort();
}

async function run() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const adminEmail = process.env.RESTORA_ADMIN_EMAIL;
  const adminPassword = process.env.RESTORA_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.log(
      'RESTORA_ADMIN_EMAIL / RESTORA_ADMIN_PASSWORD not set. Pass admin credentials to run authenticated OpenAPI discovery and verify live seed_manifest counts.'
    );
    return;
  }

  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  });
  if (authErr) {
    throw new Error(`Admin authentication failed: ${authErr.message}`);
  }

  let discoveredTables = [];
  try {
    discoveredTables = await discoverPublicTablesViaOpenApi(authData.session?.access_token);
    console.log(`Discovered ${discoveredTables.length} public tables via Supabase PostgREST OpenAPI.`);
  } catch {
    // Supabase publishable keys or restricted OpenAPI mode may omit /rest/v1/ schema; fall back deterministically below.
  }

  const { data: manifestRows, error: manErr } = await supabase
    .from('seed_manifest')
    .select('table_name, record_id, seed_origin, description, adopted_at')
    .order('table_name', { ascending: true });
  if (manErr) {
    throw new Error(`Could not query seed_manifest: ${manErr.message}`);
  }

  const manifestByTable = new Map();
  for (const row of manifestRows ?? []) {
    if (!manifestByTable.has(row.table_name)) {
      manifestByTable.set(row.table_name, { demo: 0, admin_starter: 0, adopted_admin: 0 });
    }
    const counts = manifestByTable.get(row.table_name);
    if (row.seed_origin in counts) {
      counts[row.seed_origin] += 1;
    }
  }

  if (discoveredTables.length === 0) {
    discoveredTables = [
      ...new Set([
        ...manifestByTable.keys(),
        ...SYSTEM_PROTECTED_TABLES,
        ...REFERENCE_CATALOG_TABLES,
        ...USER_BOUND_CAPPED_TABLES,
        ...RLS_OWNER_PRIVATE_TABLES,
      ]),
    ].sort();
    console.log(`Loaded ${discoveredTables.length} public tables from live seed_manifest & catalog.`);
  }

  const inventory = [];
  for (const table of discoveredTables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    const stats = manifestByTable.get(table) ?? { demo: 0, admin_starter: 0, adopted_admin: 0 };
    const category = SYSTEM_PROTECTED_TABLES.has(table)
      ? 'system_protected'
      : REFERENCE_CATALOG_TABLES.has(table)
      ? 'reference_catalog'
      : USER_BOUND_CAPPED_TABLES.has(table)
      ? 'user_bound_capped'
      : RLS_OWNER_PRIVATE_TABLES.has(table)
      ? 'seeded_2demo_3starter_rls_private'
      : 'seeded_2demo_3starter';

    inventory.push({
      table,
      category,
      rowCount: error ? null : count ?? 0,
      manifestCounts: stats,
      queryError: error ? error.message : null,
    });
  }

  const manifestOutputPath = path.join(rootDir, 'supabase', 'seed-manifest.json');
  const reportPayload = {
    generatedAt: new Date().toISOString(),
    migrationBasis: [
      '019_seed_manifest_and_realtime.sql',
      '020_populate_demo_and_starter_data.sql',
    ],
    totalDiscoveredTables: discoveredTables.length,
    totalManifestEntries: manifestRows?.length ?? 0,
    tables: inventory,
  };
  fs.writeFileSync(manifestOutputPath, `${JSON.stringify(reportPayload, null, 2)}\n`);

  const incomplete = inventory.filter((entry) => {
    if (entry.category === 'seeded_2demo_3starter') {
      return (
        (entry.rowCount ?? 0) < 5 ||
        entry.manifestCounts.demo < 2 ||
        entry.manifestCounts.admin_starter + entry.manifestCounts.adopted_admin < 3
      );
    }
    if (entry.category === 'seeded_2demo_3starter_rls_private') {
      return (
        (entry.rowCount ?? 0) < 1 ||
        entry.manifestCounts.demo < 2 ||
        entry.manifestCounts.admin_starter + entry.manifestCounts.adopted_admin < 3
      );
    }
    return false;
  });

  console.log(`Updated ${manifestOutputPath}`);
  if (incomplete.length > 0) {
    console.error('Incomplete seeded tables:', incomplete);
    process.exit(1);
  }
  const seededCount = inventory.filter(
    (e) => e.category === 'seeded_2demo_3starter' || e.category === 'seeded_2demo_3starter_rls_private'
  ).length;
  console.log(
    `Verified all ${seededCount} seeded business tables meet the 2 DEMO + 3 ADMIN-STYLE STARTER requirement cleanly (${discoveredTables.length} total public tables inspected).`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
