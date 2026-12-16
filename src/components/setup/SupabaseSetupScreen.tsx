import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge, Button, ButtonLink, Card, useToast } from '../ui';
import { isSupabaseConfigured, supabaseConfigStatus } from '../../lib/supabase';

const ENV_TEMPLATE = `VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-supabase-anon-key"`;

export const SupabaseSetupScreen: React.FC = () => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_TEMPLATE);
      setCopied(true);
      toast({
        title: 'Copied .env template',
        description: 'Paste into .env.local and replace with your Supabase project credentials.',
        variant: 'success',
      });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({
        title: 'Copy manually',
        description: 'Clipboard access was blocked by your browser. Select and copy the snippet below.',
        variant: 'warning',
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#F05A45]">Backend Setup</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717]">
            Supabase Environment Configuration
          </h1>
          <p className="text-sm sm:text-base text-[#171717]/65 max-w-2xl">
            RESTORA uses Supabase PostgreSQL, Auth, Realtime, Storage, and Row Level Security as
            its real backend. Configure the two public client environment variables below to connect
            your project.
          </p>
        </div>

        <Badge
          variant={isSupabaseConfigured ? 'forest' : 'warning'}
          icon={
            isSupabaseConfigured ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )
          }
        >
          {isSupabaseConfigured ? 'Connected' : 'Setup required'}
        </Badge>
      </div>

      {/* Live Environment Variable Check */}
      <Card padding="lg">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-[#F5F3EF] flex items-center justify-center text-[#171717]">
            <Database className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#171717]">Environment Variable Check</h2>
            <p className="text-xs text-[#171717]/60">
              Read directly from <code className="font-mono">import.meta.env</code> at build/runtime.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#171717]/8 border border-[#171717]/10 rounded-xl overflow-hidden">
          <div className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-semibold text-[#171717]">
                VITE_SUPABASE_URL
              </p>
              <p className="text-xs text-[#171717]/60 mt-0.5">
                Your Supabase Project URL (e.g. https://abcdefgh.supabase.co)
              </p>
            </div>
            {supabaseConfigStatus.hasValidUrl ? (
              <Badge variant="forest" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                Configured
              </Badge>
            ) : (
              <Badge variant="danger" icon={<XCircle className="h-3.5 w-3.5" />}>
                {supabaseConfigStatus.hasUrl ? 'Invalid format' : 'Missing'}
              </Badge>
            )}
          </div>

          <div className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-semibold text-[#171717]">
                VITE_SUPABASE_ANON_KEY
              </p>
              <p className="text-xs text-[#171717]/60 mt-0.5">
                Public anonymous API key (safe for browser use with Row Level Security)
              </p>
            </div>
            {supabaseConfigStatus.hasValidAnonKey ? (
              <Badge variant="forest" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                Configured
              </Badge>
            ) : (
              <Badge variant="danger" icon={<XCircle className="h-3.5 w-3.5" />}>
                {supabaseConfigStatus.hasAnonKey ? 'Invalid / placeholder' : 'Missing'}
              </Badge>
            )}
          </div>
        </div>

        {supabaseConfigStatus.issues.length > 0 && (
          <div className="mt-4 rounded-xl bg-[#FEF7EC] border border-[#D97706]/20 p-4 space-y-1">
            <p className="text-xs font-semibold text-[#B45309]">Detected issues</p>
            <ul className="text-xs text-[#92400E] list-disc pl-4 space-y-1">
              {supabaseConfigStatus.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Setup Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="lg" className="flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#171717]">How to connect Supabase</h2>
            <ol className="space-y-3 text-sm text-[#171717]/75 list-decimal pl-5">
              <li>Create or open your project in the Supabase Dashboard.</li>
              <li>
                Open <strong className="text-[#171717]">Project Settings → API</strong> and copy
                your Project URL and <code className="font-mono text-xs">anon public</code> key.
              </li>
              <li>
                Add both values to <code className="font-mono text-xs">.env.local</code> (or your
                hosting environment variables) and restart the dev server.
              </li>
            </ol>

            <div className="rounded-xl bg-[#171717] text-white/90 p-4 font-mono text-xs overflow-x-auto">
              <pre>{ENV_TEMPLATE}</pre>
            </div>
          </div>

          <div className="mt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyEnv}
              leftIcon={copied ? <Check className="h-4 w-4 text-[#287A61]" /> : <Copy className="h-4 w-4" />}
            >
              {copied ? 'Copied template' : 'Copy .env template'}
            </Button>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-[#287A61]">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#171717]">Security & RLS Architecture</h2>
            </div>

            <div className="space-y-3 text-sm text-[#171717]/75 leading-relaxed">
              <p className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-[#171717]/50 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  Never expose your <code className="font-mono text-xs">service_role</code> secret
                  key in any <code className="font-mono text-xs">VITE_*</code> variable.
                </span>
              </p>
              <p>
                All role permissions (Super Admin, Restaurant Owner, Restaurant Staff, Customer)
                will be enforced directly in PostgreSQL via Row Level Security (RLS) policies in the
                database phase — never solely in React route guards.
              </p>
              <p>
                Until Supabase is configured, RESTORA displays honest empty states rather than
                invented restaurant listings or simulated authentication.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#171717]/8 flex flex-wrap gap-2.5">
            <ButtonLink to="/" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Explore RESTORA Home
            </ButtonLink>
            <ButtonLink to="/restaurants" variant="outline">
              Browse Directory
            </ButtonLink>
          </div>
        </Card>
      </div>

      {/* Initial Super Administrator Provisioning (Server-Side Only) */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#6F4E37]/10 flex items-center justify-center text-[#6F4E37] shrink-0">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#171717]">
              Initial Super Administrator Provisioning
            </h2>
            <p className="text-sm text-[#171717]/70">
              For enterprise security, RESTORA never provisions Super Administrators from browser
              sign-up forms or client-side credentials. Run the idempotent server-side provisioning
              script locally using your Supabase <code className="font-mono text-xs">service_role</code> key.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#171717] text-white/90 p-4 font-mono text-xs overflow-x-auto">
          <pre>{`# Trusted server terminal only (never commit SUPABASE_SERVICE_ROLE_KEY)
set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
npm run provision:admin
# Verify provisioned Super Admin & portal permissions without writes:
npm run provision:admin -- --verify-only`}</pre>
        </div>

        <p className="text-xs text-[#171717]/60">
          Public registration via <code className="font-mono">/register</code> strictly enforces the{' '}
          <code className="font-mono">customer</code> role in PostgreSQL triggers. Once provisioned,
          sign in at <code className="font-mono">/admin/login</code>.
        </p>
      </Card>
    </div>
  );
};
