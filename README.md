# RESTORA — Discover. Reserve. Experience.

RESTORA is a full-stack restaurant discovery, transactional table reservation, QR digital menu ordering, and hospitality operations platform built with React, TypeScript, Tailwind CSS, and Supabase (PostgreSQL, Auth, Realtime, Storage, and Edge Functions).

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + React Router + React Hook Form + Zod + Motion + Recharts + `qrcode.react`.
- **Backend**: Supabase PostgreSQL with Row Level Security (RLS) on every table, transactional PL/pgSQL RPCs, `btree_gist` double-booking exclusion constraints, Supabase Storage buckets, Realtime channels, and Deno Edge Functions.
- **Roles**: `super_admin`, `restaurant_owner`, `restaurant_staff`, `customer`. Roles are **never** self-assignable by clients—signup always assigns `customer` via PostgreSQL trigger, owners are promoted by Super Admins upon restaurant approval, and staff accounts are provisioned via Edge Function using `SUPABASE_SERVICE_ROLE_KEY`.

---

## 1. Environment Variables

Create a `.env` file (or configure in your hosting dashboard) with **only** the public browser keys:

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-supabase-anon-key"
```

> Never put `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable. The service role key belongs strictly inside Supabase Edge Function secrets.

---

## 2. Database Setup (Exact SQL Execution Order)

Open your Supabase project → **SQL Editor**, and run these migration files **in exact numbered order**:

1. `supabase/migrations/001_extensions_and_enums.sql` — Enables `pgcrypto` and `btree_gist`, creates all role & status enums.
2. `supabase/migrations/002_core_tables.sql` — Creates all 16 core tables, indexes, foreign keys, `updated_at` triggers, rating rollups, and the `reservations_no_double_booking` `EXCLUDE USING gist` constraint.
3. `supabase/migrations/003_auth_trigger_and_rls.sql` — Creates the `handle_new_user()` signup trigger (forces `role = 'customer'`), role helper functions, RLS policies on all 16 tables with strict restaurant isolation, and enables Supabase Realtime publication.
4. `supabase/migrations/004_storage_buckets.sql` — Creates `restaurant-images` and `menu-images` Storage buckets with owner/admin upload policies.
5. `supabase/migrations/005_reservation_rpcs.sql` — Creates transactional RPCs: `get_available_tables`, `create_reservation`, `modify_reservation`, and `cancel_reservation` (enforcing capacity, operating hours, 2-hour cutoff policy, and unique `RST-XXXXXX` booking IDs).
6. `supabase/migrations/006_qr_menu_and_ordering_rpcs.sql` — Creates secure QR RPCs: `resolve_qr_menu`, `submit_qr_order`, `submit_service_request` (routed to the table's assigned waiter), and `generate_table_qr_token`.

### Optional Sample Data Seed

If you want sample restaurants, operating hours, tables, QR tokens, and menu items for testing (clearly labeled as sample data):
- Create a test owner user in **Supabase Auth** first, copy their UUID, replace `REPLACE_WITH_OWNER_USER_UUID` in `supabase/seed/sample_data.sql`, and run it in the SQL Editor.

### Promoting Your First Super Admin

After signing up with your admin email in the app, run this once in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'super_admin'
where email = 'your-admin-email@example.com';
```

---

## 3. Supabase Edge Functions Setup

Deploy the two server-side Edge Functions using the Supabase CLI:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# Configure server-side secrets (never expose to client!)
supabase secrets set ALLOWED_ORIGIN="https://your-production-domain.com"
# Note: SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY are auto-injected by Supabase

supabase functions deploy create-staff-user
supabase functions deploy admin-manage-platform
```

- `create-staff-user`: Verifies caller JWT and restaurant ownership/super_admin role before calling `auth.admin.createUser` and creating the `restaurant_staff` record.
- `admin-manage-platform`: Verifies caller is `super_admin` before approving/rejecting/suspending restaurants (promoting owners on approval) or updating user roles/active status.

---

## 4. Local Development & Testing

```bash
npm install
npm run dev
```

Run automated unit tests (reservation policy rules, role guards, open-redirect checks, Zod schemas, and service guards):

```bash
npx tsx --test src/lib/validation.test.ts src/lib/reservationRules.test.ts src/lib/roleGuards.test.ts src/services/restaurantService.test.ts
```

Build for production:

```bash
npm run build
```

---

## 5. Production Deployment

1. Build the static Vite bundle via `npm run build` (`dist/`).
2. Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or Cloud Run with SPA fallback routing (`/* -> /index.html`).
3. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment settings.
4. Add your production domain to **Supabase Auth → URL Configuration → Site URL & Redirect URLs** (including `https://your-domain.com/reset-password`) and set `ALLOWED_ORIGIN` in Edge Function secrets.

---

## 6. Clean Extensibility Hooks (Architecture Notes)

RESTORA's schema and service layer are designed to accommodate future capabilities cleanly without fake placeholders:

- **Online Payments (Stripe / Adyen)**: `orders` already includes `payment_status` (`unpaid | paid | refunded | void`) and `paid_at`. Analytics revenue widgets automatically activate as soon as a real payment webhook updates `orders.payment_status = 'paid'`.
- **Loyalty & Points**: Attach a `loyalty_accounts` / `loyalty_ledger` table keyed to `customers.id` and `profiles.id`, accruing points inside a post-order or post-reservation completion trigger.
- **Coupons & Promotions**: Add a `promotions` table scoped by `restaurant_id` (matching the existing `special_offer_label` discovery field) and validate promo codes inside `submit_qr_order`.
- **Multi-Branch Chains**: Owners already support multiple venues (`restaurants` has a 1-to-many relationship with `owner_id`, and the Owner Dashboard includes a venue switcher). Grouping branches only requires an optional `organization_id` table.
- **Multilingual / i18n**: Menu categories, menu items, and restaurant descriptions can be extended with a `translations` JSONB column or `menu_item_translations(menu_item_id, locale)` lookup table resolved inside `resolve_qr_menu`.
