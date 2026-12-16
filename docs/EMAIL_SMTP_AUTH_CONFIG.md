# RESTORA Supabase Auth, Custom SMTP (Resend) & Redirect Configuration

This document captures the exact external Supabase Dashboard configuration required so registration emails, password resets, and callback links work cleanly in production without hitting built-in mailer rate limits.

## 1. Why the Rate-Limit (`over_email_send_rate_limit`) Occurs
Supabase's default built-in mailer (`noreply@mail.app.supabase.io`) enforces a shared project-wide cap of approximately 2–4 emails per hour in addition to the per-user 60-second resend cooldown. Configuring Custom SMTP (Resend) removes this bottleneck and eliminates `429: email rate limit exceeded` during normal signups.

## 2. Supabase Auth → URL Configuration
Open **Supabase Dashboard (`viyvjeqwltxgrkqjhuuu`) → Authentication → URL Configuration**:

- **Site URL**: `https://restora-8a4b9.web.app`
- **Additional Redirect URLs**:
  - `https://restora-8a4b9.web.app/**`
  - `https://www.restora.in/**`
  - `http://localhost:3000/**`
  - `http://localhost:5173/**`

## 3. Custom SMTP Setup (Resend Recommended)
Open **Authentication → Sign In / Providers → SMTP Settings → Enable Custom SMTP**:

- **Sender email**: `noreply@restora.in` (verified domain in Resend)
- **Sender name**: `RESTORA`
- **Host**: `smtp.resend.com`
- **Port**: `465` (SSL/TLS) or `587` (STARTTLS)
- **Username**: `resend`
- **Password**: `<RESEND_API_KEY>` (server-side only — never place in `.env*` or `VITE_*`)

Also add Supabase Edge Function secrets for transactional booking emails (`supabase/functions/send-booking-email`):
```powershell
npx supabase secrets set RESEND_API_KEY="re_..." RESEND_FROM_EMAIL="RESTORA <noreply@restora.in>" --project-ref viyvjeqwltxgrkqjhuuu
```

## 4. Required DNS Records for Domain Verification (SPF / DKIM / DMARC)
Verify your sending domain (e.g. `restora.in`) in Resend and publish the exact DNS records Resend supplies:

- **SPF (`TXT`)**: Include Resend SPF mechanism (for example `v=spf1 include:_spf.resend.com ~all` merged with your existing TXT SPF record).
- **DKIM (`CNAME` or `TXT`)**: Publish all Resend `resend._domainkey` DKIM records and wait until Resend marks Domain Status as **Verified**.
- **DMARC (`TXT` at `_dmarc.restora.in`)**: `v=DMARC1; p=quarantine; rua=mailto:dmarc@restora.in`

## 5. Auth Email Templates (Scanner-Safe `token_hash` Links)
Email security prefetchers (such as Gmail link scanners) can follow `GET /verify` links before a human clicks, invalidating one-time tokens. Paste our templates from `supabase/templates/` into **Authentication → Emails (Templates)**:

- **Confirm signup** (`supabase/templates/confirm-signup.html`): `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup`
- **Reset password** (`supabase/templates/reset-password.html`): `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery`
- **Change email address** (`supabase/templates/email-change.html`): `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email_change`

Our SPA route `/auth/callback` (`src/pages/AuthVerificationPages.tsx`) calls `supabase.auth.verifyOtp()` after browser JS hydration so link scanners do not consume confirmation tokens.
