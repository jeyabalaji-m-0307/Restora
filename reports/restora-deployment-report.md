# RESTORA — Deployment & Portal URL Report

- **Hosting Platform**: Firebase Hosting (`restora-8a4b9`)
- **Production Origin**: `https://restora-8a4b9.web.app`
- **Firebase Console**: `https://console.firebase.google.com/project/restora-8a4b9/overview`
- **Deploy Outcome**: `+ Deploy complete!` (`44` files in `dist`, `14` new files uploaded)
- **HTTPS**: Enabled by default via Firebase Hosting
- **Hosting Config (`firebase.json`)**: `public: "dist"`, `cleanUrls: true`, `trailingSlash: false`, SPA rewrite `** -> /index.html`, security headers `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`

---

## 1. Verified Live Portal URLs (`https://restora-8a4b9.web.app`)

Architecture: Single-page React application with role-isolated portal routes and dedicated login entrypoints (`src/config/portals.ts` + `src/App.tsx`).

| Portal | Login Entry URL | Dashboard / Primary URL | HTTP Status Verified |
|---|---|---|---|
| **Customer Portal** | `https://restora-8a4b9.web.app/login` (and `/register`) | `https://restora-8a4b9.web.app/` (bookings: `/my-bookings`, profile: `/profile`) | `200 OK` |
| **Admin Network Centre** | `https://restora-8a4b9.web.app/admin` (aliases: `/admin/login`, `/login/admin`) | `https://restora-8a4b9.web.app/admin/dashboard` | `200 OK` |
| **Owner Command Centre** | `https://restora-8a4b9.web.app/owner` (aliases: `/owner/login`, `/login/owner`) | `https://restora-8a4b9.web.app/owner/dashboard` | `200 OK` |
| **Staff Portal** | `https://restora-8a4b9.web.app/staff` (aliases: `/staff/login`, `/login/staff`) | `https://restora-8a4b9.web.app/staff/dashboard` | `200 OK` |
| **Direction & Maps** | Public | `https://restora-8a4b9.web.app/direction` | `200 OK` |
| **Virtual 3D Dining** | Public | `https://restora-8a4b9.web.app/virtual-dining` | `200 OK` |
| **Digital QR Menu** | Public | `https://restora-8a4b9.web.app/menu` (and `/menu/:token`) | `200 OK` |

---

## 2. Custom Domain Mapping Configured in Code (`src/config/portals.ts`)

`src/config/portals.ts` and `src/config/appUrl.ts` also define target domain entries (`https://www.restora.in`, `https://admin.restora.in`, `https://owner.restora.in`, `https://staff.restora.in`). Custom DNS domains require manual DNS A/TXT verification in the Firebase Hosting console; the live actively serving domain verified here is `https://restora-8a4b9.web.app`.

---

## 3. Environment Configuration Status

- `.env`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` **SET** (active connected project `viyvjeqwltxgrkqjhuuu`).
- `.env.production`: `VITE_APP_ENV="production"`, `VITE_ENABLE_DEMO_MODE="false"`, `VITE_APP_URL="https://restora-8a4b9.web.app"`.
- `.env.local`: `VITE_GOOGLE_MAPS_API_KEY` is **EMPTY** (`BLOCKED` until a restricted browser Maps JavaScript API key is added and rebuilt).

---

## 4. Phase 18 Final Release Acceptance Checklist

| Requirement | Status | Notes |
|---|---|---|
| Existing project recovered & preserved | **PASS** | Preserved existing portals, branding, migrations, and routes |
| Frontend & backend errors repaired | **PASS** | Fixed auth hydration race, autofill reads, redirect loops, SW cache poisoning, `LiquidPortalPopover` mount guard |
| Supabase connected & schema verified | **PASS** | `54` public tables, `rls_enabled: true`, `51` Realtime tables |
| Applicable tables populated & counts verified | **PASS** | `227` `seed_manifest` rows (`91` demo + `136` admin_starter), post-E2E counts intact |
| Data relationships & FK integrity verified | **PASS** | `0` orphaned FKs across audited tables; cascading cleanup verified |
| Customer, Admin, Owner, Staff portals verified | **PASS** | SSR render `47/47`, build chunks `200 OK`, auth/RLS E2E `PASS` |
| Authentication, RLS & Realtime verified | **PASS** | Workflows A–F + RLS escalation checks + Realtime `INSERT`/`UPDATE` verified |
| Booking, food ordering, QR & kitchen KOT verified | **PASS** | Live `create_reservation`, `resolve_qr_menu`, `submit_qr_order`, `advance_order_kot_status` verified |
| Images verified | **PASS** | Local `.jpg` assets resolved via `dist/src/assets/images/` (`HTTP 200 image/jpeg`) |
| Google Maps integration | **PARTIAL / BLOCKED** | Google Maps Directions URLs (`destination=LAT,LNG`) **PASS**; interactive JS map canvas **BLOCKED** pending `VITE_GOOGLE_MAPS_API_KEY` |
| Automated interactive browser click-through | **BLOCKED** | Chrome remote debugging port unavailable in environment |
| Production build & Firebase Hosting deployment | **PASS** | Built in `2.01s`; deployed to `https://restora-8a4b9.web.app` |
