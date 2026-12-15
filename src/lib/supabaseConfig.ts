export interface SupabaseEnvInput {
  url?: string;
  anonKey?: string;
}

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  hasUrl: boolean;
  hasValidUrl: boolean;
  hasAnonKey: boolean;
  hasValidAnonKey: boolean;
  missingVars: ('VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY')[];
  issues: string[];
}

const PLACEHOLDER_PATTERNS = [
  'your-project-ref',
  'your-public-supabase-anon-key',
  'my_supabase',
  'placeholder',
  'example.supabase.co',
];

function containsPlaceholder(value: string): boolean {
  const lowered = value.trim().toLowerCase();
  return PLACEHOLDER_PATTERNS.some((pattern) => lowered.includes(pattern));
}

export function isValidSupabaseUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || containsPlaceholder(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    const isHttp = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    return isHttp && Boolean(parsed.hostname) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function isValidSupabaseAnonKey(rawKey: string | undefined): boolean {
  if (!rawKey) return false;
  const trimmed = rawKey.trim();
  if (trimmed.length < 20 || containsPlaceholder(trimmed)) return false;
  return !/\s/.test(trimmed);
}

export function validateSupabaseEnv(env: SupabaseEnvInput): SupabaseConfigStatus {
  const url = env.url?.trim() ?? '';
  const anonKey = env.anonKey?.trim() ?? '';

  const hasUrl = url.length > 0;
  const hasAnonKey = anonKey.length > 0;
  const hasValidUrl = isValidSupabaseUrl(url);
  const hasValidAnonKey = isValidSupabaseAnonKey(anonKey);

  const missingVars: ('VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY')[] = [];
  const issues: string[] = [];

  if (!hasUrl) {
    missingVars.push('VITE_SUPABASE_URL');
    issues.push('VITE_SUPABASE_URL is not set.');
  } else if (!hasValidUrl) {
    issues.push('VITE_SUPABASE_URL must be a valid https:// project URL (not a placeholder).');
  }

  if (!hasAnonKey) {
    missingVars.push('VITE_SUPABASE_ANON_KEY');
    issues.push('VITE_SUPABASE_ANON_KEY is not set.');
  } else if (!hasValidAnonKey) {
    issues.push('VITE_SUPABASE_ANON_KEY appears incomplete or still uses a placeholder value.');
  }

  return {
    isConfigured: hasValidUrl && hasValidAnonKey,
    hasUrl,
    hasValidUrl,
    hasAnonKey,
    hasValidAnonKey,
    missingVars,
    issues,
  };
}
