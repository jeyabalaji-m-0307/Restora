# RESTORA — Complete Final Audit & Production Readiness Verification Report

- **Project Path**: `RESTORA/`
- **Official Brand**: `RESTORA` — *Where Dining Meets Digital.*
- **Production Hosting**: `https://restora-8a4b9.web.app` (Firebase project `restora-8a4b9`)
- **Backend Database & Auth**: Supabase project `viyvjeqwltxgrkqjhuuu` (`https://viyvjeqwltxgrkqjhuuu.supabase.co`)
- **Verification Date**: `2026-12-17`
- **Final Release Classification**: **READY FOR STAGING — PRODUCTION REQUIREMENTS REMAIN**

---

## SECTION A — PROJECT OVERVIEW

- **Repository Inspected**: Existing `RESTORA` React + TypeScript + Vite 8 application, `54` PostgreSQL tables, `9` active Edge Functions (`admin-manage-platform`, `create-payment-order`, `create-staff-user`, `delete-customer-data`, `payment-webhook`, `places-search`, `restora-ai-chat`, `send-booking-email`, `verify-payment`), `public/` PWA & SEO assets, and `RESTORA/reports/`.
- **Architecture Preserved**: Existing four role-isolated portals (Customer storefront `/`, Admin `/admin`, Owner `/owner`, Staff `/staff`), Supabase client & RPC layer, showcase hotel/restaurant separation (`source_type`), Tailwind CSS tokens (`#6F4E37`, `#E5E4E2`, `#E6E0F0`), and working reservation/QR/3D/payment modules preserved without destructive resets or rewrites (`hotels=5`, `restaurants=5`, `reservations=5`, `orders=5`, `seed_manifest=227`).
- **Created Files (This Audit & Enhancement Cycle)**:
  - `RESTORA/src/lib/crystalMotion.ts` & `RESTORA/src/lib/crystalMotion.test.ts` — rAF cursor glass reflection hook (`useCursorGlassReflection`), magnetic pointer offset computation, 3D tilt math, scroll depth computation, and fine-pointer / reduced-motion checks (`4` unit tests).
  - `RESTORA/src/lib/seoMeta.ts` & `RESTORA/src/lib/seoMeta.test.ts` — Dynamic per-route `<title>`, meta description, canonical URL, Open Graph, and index/noindex resolver (`2` unit test blocks).
  - `RESTORA/public/robots.txt` & `RESTORA/public/sitemap.xml` — Search engine crawl rules and XML sitemap covering public RESTORA routes and live approved `hotels` (`5`) and `restaurants` (`5`) URLs.
  - `RESTORA/supabase/migrations/021_advisor_rls_initplan_and_security_hardening.sql` — Rewrites `auth.uid()` inside `(SELECT auth.uid())`, splits redundant `FOR ALL` policies over `FOR SELECT`, consolidates `service_requests` policies, adds `WITH CHECK` ownership checks on `UPDATE` policies, and revokes PostgREST `EXECUTE` on `public.rls_auto_enable()`.
  - `RESTORA/supabase/migrations/022_fix_self_referential_hotel_restaurant_rls.sql` — Adds `SECURITY DEFINER` status lookup functions `current_hotel_status` and `current_restaurant_status` to eliminate PostgreSQL `42P17` self-referential policy recursion during `hotels` and `restaurants` updates.
- **Modified Files**:
  - `RESTORA/index.html` — Loaded `Cormorant Garamond` display editorial typeface alongside `Manrope` + `JetBrains Mono`; added pre-paint FOUC prevention script supporting persisted preference (`restora_crystal_mode`), OS `(prefers-color-scheme: dark)` detection, brand palette restoration (`restora_crystal_palette`), `colorScheme`, `<meta name="theme-color">`, and `<meta name="robots">` + `og:site_name`.
  - `RESTORA/src/hooks/useTheme.tsx` — Added OS dark-mode detection fallback + `prefers-color-scheme` change listener when unset and synced `colorScheme` and `<meta name="theme-color">`.
  - `RESTORA/src/index.css` — Added `--font-editorial` / `.font-editorial`, the 4-tier **RESTORA Crystal Luxury** material library (`.crystal-platinum-surface`, `.crystal-soft-luxury`, `.crystal-smoked-glass`, `.crystal-glass`), `.crystal-shimmer` skeleton sheen, light muted-text contrast refinement (`rgba(59, 40, 27, 0.74)`), `:where(...):focus-visible` outlines, and `.crystal-specular-surface` optical highlight gated to `(hover: hover) and (pointer: fine)` and `prefers-reduced-motion: no-preference`.
  - `RESTORA/src/components/motion/MotionPrimitives.tsx` — Upgraded `TiltCard` to rAF DOM style mutations via `useCursorGlassReflection` (removing per-frame `useState` updates).
  - `RESTORA/src/components/crystal/LiquidCrystal.tsx` — Wired cursor specular reflection & restrained magnetic feedback into `LiquidGlassButton`, `CrystalPrimaryButton`, and `CrystalSecondaryButton`, and added `platinum`, `luxury`, and `smoked` variants on `GlassCard`.
  - `RESTORA/src/components/crystal/GlassNavbar.tsx` & `RESTORA/src/components/navigation/Footer.tsx` — Added rAF scroll depth (`--crystal-nav-depth`) and GPU hairline scroll progress bar (`scaleX(var(--crystal-scroll-progress, 0))`) in `GlassNavbar`, and connected footer `RestoraLogo` to dark/light `mode`.
  - `RESTORA/src/components/ui/Skeleton.tsx`, `RESTORA/src/components/ui/EmptyState.tsx` & `RESTORA/src/components/visual/EditorialVisualShowcase.tsx` — Upgraded skeletons and empty states to frosted Crystal surfaces (`crystal-glass`, `crystal-shimmer`, `crystal-glass-strong`) with full light/dark parity; fixed dark-mode contrast defects in `EditorialVisualShowcase` and applied editorial serif display headings.
  - `RESTORA/src/components/virtual-dining/VirtualRestaurant3DCanvas.tsx` — Styled 3D viewport HUD pills with dark Smoked Glass border illumination (`#D9BE96` / `#E6E0F0` highlights without adding `backdrop-filter` overhead over WebGL) and surfaced active lighting preset labels.
  - `RESTORA/src/pages/HomePage.tsx` — Applied editorial typography (`font-editorial`), `.crystal-smoked-glass` luxury badge, and `.crystal-platinum-surface` floating reservation panel.
  - `RESTORA/src/components/auth/SplitPortalAuthShell.tsx` — Added Moon/Sun theme toggle across Customer, Admin, Owner, and Staff authentication screens.
  - `RESTORA/src/layouts/RoleShellLayout.tsx` — Connected Owner/Staff/Admin portal header notification dropdowns directly to live `public.notifications` Supabase Realtime subscriptions when backend auth is active instead of static fallback samples.
  - `RESTORA/src/layouts/PublicLayout.tsx` & `RESTORA/src/App.tsx` — Lazy-loaded `RestoraAiAssistant`, secondary customer routes, auth/verification pages, legal pages, and dashboards via `lazyWithRetry`, and updated `RouteDocumentTitle` to apply `resolveRouteSeoMetadata`.
  - `RESTORA/vite.config.ts` — Replaced deprecated `__dirname` with `import.meta.dirname ?? process.cwd()` and configured Vite 8 Rolldown `build.rolldownOptions.output.codeSplitting.groups`.
- **Dependencies Changed**: `0` external npm packages added or removed (`package.json` preserved).

---

## SECTION B — VISUAL EXPERIENCE

- **Liquid Glass System**: Multi-layer frosted crystal panels (`.crystal-glass`, `.crystal-glass-strong`, `.crystal-popover`, `.liquid-crystal-lens`), translucent Mocha Brown (`#6F4E37`), Platinum Silver (`#E5E4E2`), and Pale Lavender (`#E6E0F0`) highlights.
- **Mouse Interactions**: rAF-throttled radial specular highlights (`--crystal-mx`, `--crystal-my`, `--crystal-glow-opacity`) across buttons, interactive `GlassCard`s, and `TiltCard`, updating DOM styles directly with `0` React re-renders per frame and disabled automatically on coarse/touch pointers (`(hover: none), (pointer: coarse)`).
- **Scroll Interactions**: `GlassNavbar` updates `--crystal-nav-depth` and GPU `scaleX` progress bar via a passive `scroll` listener + `requestAnimationFrame` without layout shifts (`motion-reduce:hidden`).
- **Light & Dark Themes**: Equivalent contrast tokens in `src/index.css`, synchronous pre-paint dark/light resolution (`localStorage` + `prefers-color-scheme`) eliminating wrong-theme FOUC, live OS listener when unconfigured, and synchronized theme toggles across storefront headers, `RoleShellLayout`, and `SplitPortalAuthShell`.
- **Animation Performance**: Reduced-motion compliance across CSS `@media (prefers-reduced-motion: reduce)`, `.restora-reduced-motion`, and Framer Motion `useReducedMotion()`.

---

## SECTION C — FUNCTIONALITY

- **Customer Portal (`/`, `/explore`, `/restaurants`, `/hotels/:id`, `/reservations`, `/my-bookings`, `/profile`)**: Discovery without forced login, showcase + live published listings, 3D venue previews, reservation flow, profile & payment preferences verified via unit tests, SSR renders, and Supabase E2E.
- **Admin Portal (`/admin`, `/admin/dashboard`)**: Dedicated `super_admin` authentication, hotel/restaurant/menu CRUD, live Realtime propagation, and RLS governance verified via live `e2e_workflows_a_to_f.mjs` and SSR smoke tests.
- **Owner Portal (`/owner`, `/owner/dashboard`)**: Role-isolated operations, branch analytics, persisted payment views (`simulated_showcase` separated cleanly from live gateway records), and live portal notification subscription.
- **Staff Portal (`/staff`, `/staff/dashboard`)**: Role-isolated login, assigned tables, QR order verification, and KOT transitions (`preparing -> ready -> served`) verified via `e2e_workflows_a_to_f.mjs` and `verify_live_ops_shapes.ts`.
- **Booking, Orders, Menus & QR**: Atomic `get_available_tables`, `create_reservation`, `resolve_qr_menu`, `submit_qr_order` (server-recalculated pricing: `130000` cents), and `advance_order_kot_status` all executed live against Supabase.
- **AI & Notifications**: `RestoraAiAssistant` lazy-loaded (`53.00 kB` chunk) backed by `restora-ai-chat` Edge Function; live Realtime `notifications` subscriptions verified in `PortalLayout` and `RoleShellLayout`.
- **Maps (`/direction`)**: Coordinate-driven Google Maps Directions links (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`) verified cleanly via unit tests; interactive embedded JS map canvas remains **BLOCKED** until `VITE_GOOGLE_MAPS_API_KEY` is populated in `.env.local`.

---

## SECTION D — BUSINESS INFRASTRUCTURE

- **Business Onboarding, Verification, Subscriptions, Commissions, Refunds, Support & Loyalty**: Database schema and UI modules present across Supabase (`restaurants`, `hotels`, `billing_invoices`, `payments`, `refunds`, `loyalty_ledger`, `gift_cards`, `support_tickets`) with live RLS scoping verified by unit rules and `e2e_workflows_a_to_f.mjs`.
- **Live Payment Processing**: Sandbox/Edge Functions (`create-payment-order`, `verify-payment`, `payment-webhook`) exist in `supabase/functions/`, while seeded payments in `public.payments` (`5` rows) are transparently marked `simulated_showcase`; commercial gateway settlement requires live merchant API credentials/keys (`NOT TESTED` in live commercial mode).

---

## SECTION E — DATABASE AND SECURITY

- **Supabase Status**: `54` tables in `public`, all `54 / 54` with `rls_enabled = true`. Migrations tracked through `021` + `022`.
- **Database Integrity**: Post-test row audit confirmed `hotels=5`, `restaurants=5`, `reservations=5`, `orders=5`, `seed_manifest=227` (zero test pollution).
- **Supabase Advisor Remediation Results (`get_advisors`)**:
  - Performance lint `auth_rls_initplan`: reduced from **`41` -> `0`**.
  - Performance lint `multiple_permissive_policies`: reduced from **`70` -> `0`**.
  - Security lint `rls_auto_enable` public exposure: revoked from `PUBLIC`, `anon`, and `authenticated`.
  - Missing `WITH CHECK` clauses added to `gift_cards_update`, `group_plans_update`, `events_update`, `support_update`, and `waitlist_update`.
  - Fixed PostgreSQL `42P17` self-referential policy recursion on `hotels` and `restaurants` updates via `current_hotel_status(uuid)` and `current_restaurant_status(uuid)` (`Migration 022`).
- **Realtime & Auth**: `hotels:INSERT`, `restaurants:INSERT`, and `hotels:UPDATE` Realtime WebSocket delivery confirmed; Super Admin, Owner, and Staff logins verified; RLS blocks anon hotel writes, anon PII profile reads (`0` rows), unauthorized `platform_settings` edits, and owner `super_admin` self-escalation (`0` rows).

---

## SECTION F — ITEMIZED TEST & VERIFICATION CLASSIFICATION

| Verification Check / Domain | Classification | Exact Observed Outcome |
|---|---|---|
| `npm run lint` (`tsc --noEmit`) | **PASS** | `0` diagnostics, exit code `0`. |
| `npx tsx --test` (`40` files / `23` suites) | **PASS** | `189 / 189` tests passed (`0` failed, `0` skipped, `7892.60ms`). |
| Customer & Operations Route SSR (`ssr_all_routes.tsx`) | **PASS** | `38 / 38` routes rendered cleanly (`failed=0`). |
| Portal & Auth SSR Smoke (`ssr_smoke.tsx`) | **PASS** | `9 / 9` portals & dashboards rendered cleanly. |
| Live Ops Shape Normalization (`verify_live_ops_shapes.ts`) | **PASS** | Verified `5` `virtual_dining_layouts` and `5` `orders` across 5 KDS stages. |
| Live Supabase Workflows A–F (`e2e_workflows_a_to_f.mjs`) | **PASS** | `11 / 11` checks passed after `Migration 022`, including `hotels:UPDATE` Realtime & RLS boundary tests. |
| Vite 8 Production Build (`npm run build`) | **PASS** | `3,013` modules built in `4.34s`; zero `[INEFFECTIVE_DYNAMIC_IMPORT]` / `__dirname` warnings. |
| Firebase Hosting Deploy + Live HTTPS Endpoints (`restora-8a4b9`) | **PASS** | `97` files deployed (`44` uploaded); verified `16 / 16` HTTPS endpoints (`index-CxF2foVb.js`, `index-DtBpzzaz.css`, `VirtualRestaurant3DCanvas-BtFewRz_.js`, `robots.txt`, `sitemap.xml`, `sw.js`, all 4 portal routes) returned `HTTP 200` (`has_editorial_font=True`, `has_new_entry=True`). |
| Google Maps Interactive JS Tiles (`/direction`) | **BLOCKED** | `VITE_GOOGLE_MAPS_API_KEY` is empty in `.env.local` (Directions links work externally). |
| Automated Headless Chrome DevTools GUI Suite | **BLOCKED** | Chrome DevTools debugging endpoint unavailable in this environment (`DevToolsActivePort` missing). |
| Live Merchant Payment Settlement (Razorpay/Cashfree Real Money) | **NOT TESTED** | Gateway merchant production keys/webhooks not provisioned (`simulated_showcase` records remain isolated). |
| Supabase Auth HIBP Leaked Password Protection Toggle | **NOT TESTED** | Dashboard-level Auth setting flagged by `get_advisors` (`auth_leaked_password_protection`); cannot be toggled via SQL. |

---

## SECTION G — PERFORMANCE

- **Build & Code Splitting (`vite v8.4.3`)**:
  - `dist/assets/index-CxF2foVb.js`: **`507.33 kB` (`133.59 kB` gzip)** — reduced **`77.1%`** from prior monolithic `2,214.04 kB` entry bundle.
  - `dist/assets/index-DtBpzzaz.css`: **`255.35 kB` (`31.95 kB` gzip)**.
  - Shared vendor chunks: `vendor-react-DEP71z4h.js` (`257.84 kB`), `vendor-supabase-CvFWsudI.js` (`218.88 kB`), `vendor-motion-CI1Gu8nG.js` (`134.03 kB`), `vendor-icons-9G-KOfa8.js` (`42.34 kB`), `hospitality-data-DA_HlVoC.js` (`104.77 kB`).
  - Route-lazy heavy chunks: `vendor-charts-26cWyM0q.js` (`465.49 kB` raw / `130.46 kB` gzip — Admin/Owner analytics only) and `vendor-three-DAlKKmJe.js` (`824.64 kB` raw / `246.50 kB` gzip — 3D Virtual Dining only).
- **Runtime / Animation Notes**: Cursor glass reflections run via rAF DOM CSS custom properties (`0` React state re-renders per pixel); `RestoraAiAssistant` loads via `Suspense`. Live browser paint/FPS telemetry remains unverified in GUI Chrome (`BLOCKED` per Section F).

---

## SECTION H — DEPLOYMENT & VERIFIED WEBSITE URLS

- **Hosting Platform**: Firebase Hosting (`restora-8a4b9`), HTTPS active, security headers & SPA rewrite verified via `firebase.json`.
- **Verified Portal & Key Public URLs (`HTTP 200 OK`)**:
  - **Customer Storefront**: `https://restora-8a4b9.web.app/`
  - **Customer Discovery / Reservations / QR / Direction / 3D**: `/restaurants`, `/reservations`, `/menu`, `/direction`, `/virtual-dining`, `/login`, `/register`, `/profile`, `/my-bookings`
  - **Admin Portal**: `https://restora-8a4b9.web.app/admin` & `https://restora-8a4b9.web.app/admin/dashboard`
  - **Owner Portal**: `https://restora-8a4b9.web.app/owner` & `https://restora-8a4b9.web.app/owner/dashboard`
  - **Staff Portal**: `https://restora-8a4b9.web.app/staff` & `https://restora-8a4b9.web.app/staff/dashboard`
  - **SEO & PWA Assets**: `https://restora-8a4b9.web.app/robots.txt`, `https://restora-8a4b9.web.app/sitemap.xml`, `https://restora-8a4b9.web.app/manifest.webmanifest`, `https://restora-8a4b9.web.app/sw.js`
- **Backend Connectivity**: Supabase project `viyvjeqwltxgrkqjhuuu` verified live via REST, RPC, Realtime WebSockets, and Postgres advisors.

---

## SECTION I — REMAINING ISSUES & REQUIRED HUMAN ACTIONS

| Issue | Severity | Affected Module | Root Cause | Fix Attempted / Remaining Action |
|---|---|---|---|---|
| Embedded Google Maps JS canvas blocked | **High** | `/direction` map canvas | `VITE_GOOGLE_MAPS_API_KEY` empty in `.env.local` | Add restricted browser Maps JS API key to `.env.local`, rebuild `dist`, and redeploy. |
| Leaked Password Protection disabled in Auth | **Medium** | Supabase Auth (`HaveIBeenPwned`) | Supabase Auth dashboard toggle (not editable via SQL migrations) | Enable Password Strength & Leaked Password Protection inside Supabase Dashboard Auth settings. |
| Custom subdomains `*.restora.in` not live-verified | **Medium** | Multi-portal DNS routing | DNS `A`/`TXT` verification not configured in Firebase Hosting | Point `www`, `admin`, `owner`, `staff.restora.in` DNS records to Firebase Hosting if moving off `restora-8a4b9.web.app`. |
| Live GUI browser interaction / FPS visual sweep | **Medium** | Frontend UI verification | Chrome DevTools remote port unavailable in agent host | Perform manual desktop & mobile Chrome verification (light/dark cursor hover, theme switch, maps) on `https://restora-8a4b9.web.app/`. |
| Real-money Razorpay/Cashfree merchant settlement | **High (Commercial)** | `/checkout` payment settlement | Live merchant KYB/credentials not connected (`simulated_showcase` records used) | Supply merchant API keys/webhook secrets as Supabase Edge Function secrets before enabling real transactions. |
| Non-public `btree_gist` extension location warning | **Low** | Postgres `public` schema | Installed in `public` by initial Migration `001` (`reservations` exclusion constraint depends on it) | Leave intact unless scheduling a maintenance window to recreate exclusion index against a dedicated extensions schema. |

---

## SECTION J — FINAL RELEASE DECISION

### Classification: **READY FOR STAGING — PRODUCTION REQUIREMENTS REMAIN**

**Justification Supported by Evidence**:
All core codebase, theme, motion, luxury typography, next-generation discovery/concierge/menu enhancements, performance, SEO, build, live Supabase CRUD/Realtime/RLS, and Firebase Hosting checks pass end-to-end as detailed in Section K below. Commercial go-live remains explicitly scoped against external environment prerequisites (`VITE_GOOGLE_MAPS_API_KEY`, optional `GEMINI_API_KEY` Edge Function secret, Supabase Leaked Password Protection dashboard toggle, live merchant payment gateway credentials, `*.restora.in` custom subdomain DNS if desired beyond `restora-8a4b9.web.app`, and a live interactive Chrome GUI walkthrough where Chrome DevTools host access is available).

---

## K. Next-Generation Feature Delivery & Post-Edit Verification Addendum

### 1. Created & Modified Application Files (Latest Batch)
- `src/lib/searchHistory.ts` & `src/lib/searchHistory.test.ts` — SSR-safe local recent search persistence (`restora_recent_searches_v1`, max `5` items, case-insensitive deduplication) with 3 automated unit tests.
- `src/pages/RestaurantsPage.tsx` — Recent search chips with one-click clear action and cleanup of hardcoded `(Simulated)` wording when `isDemoModeEnabled()` is `false`.
- `src/pages/RestaurantDetailPage.tsx` — Automatic recently viewed property tracking (`recordRestaurantView(restaurant.id)`) plus native/clipboard Share Venue control (`Share2`).
- `src/components/assistant/RestoraAiAssistant.tsx` — Session conversation persistence (`restora_ai_chat_history_v1` in `sessionStorage`), word-by-word streaming animation (`prefersReduced` aware), context & dietary chips (`All`, `Vegetarian`, `Signature Dishes`, `Luxury Hotels`), live catalog grounded cards on fallback, and truthful `· Live Grounded` vs `· Preview` status labeling.
- `src/components/menu/EditorialMenuCatalogue.tsx` — Full-Screen Digital Menu Exploration Mode modal dialog with `Escape` handling, category tabs, dietary filters, allergen details, live cart badge, and instant Add to Order.
- `src/hooks/useRestoraEcosystem.tsx` & `src/pages/customer/RewardsPage.tsx` — Authenticated user enforcement in `redeemReward` outside demo mode and strict `isDemoModeEnabled()` gating on demo points simulation.
- `src/pages/customer/SupportCenterPage.tsx` — Hydration of `customerName` and `customerEmail` from live `useAuth()` profile (`profile?.full_name`, `profile?.email`, `user?.email`) instead of hardcoded demo strings.
- `src/index.css` & `src/components/crystal/LiquidCrystal.tsx` — Added `.crystal-midnight-navy` surface tokens (`#0F172A` to `#131D36` with cyan/turquoise edge highlights) and the `midnight` variant on `GlassCard`.

### 2. Post-Edit Verification Matrix

| Check | Command / Source | Observed Result | Classification |
| :--- | :--- | :--- | :--- |
| TypeScript Lint | `npm run lint` (`tsc --noEmit`) | `0` errors (exit code `0`) | **PASS** |
| Unit Test Suite | `npx tsx --test` (`41` `*.test.*` files) | `192/192` tests across `23` suites (`0` failed, `0` skipped, `2566.03ms`) | **PASS** |
| Route SSR Render | `ssr_all_routes.tsx` | `38/38` routes rendered cleanly (`0` failed) | **PASS** |
| Portal Login & Dashboard SSR | `ssr_smoke.tsx` | `9/9` `RENDER OK` (`admin`/`owner`/`staff` logins + dashboards, Customer auth, Profile) | **PASS** |
| Live Ops Data Shapes | `verify_live_ops_shapes.ts` | `5/5` virtual layouts, `new_orders:1, accepted:1, preparing:1, ready_to_serve:1, completed:1` | **PASS** |
| Live Supabase E2E Workflows A–F | `e2e_workflows_a_to_f.mjs` (`viyvjeqwltxgrkqjhuuu`) | `11/11` assertions passed (Admin/Owner/Staff login+RPC, Realtime `SUBSCRIBED` + events, publish cascade, reservation, QR order KOT flow, RLS isolation) | **PASS** |
| Live Supabase Table & RLS Counts | `execute_sql` on `viyvjeqwltxgrkqjhuuu` | `hotels=5`, `restaurants=5`, `reservations=5`, `orders=5`, `seed_manifest=227`, `profiles=4`, `support_tickets=5`, `loyalty_ledger=5`, `notifications=11`; `54/54` tables RLS-enabled | **PASS** |
| Supabase Advisors | `get_advisors` (`performance` & `security`) | Performance: `0` `auth_rls_initplan`, `0` `multiple_permissive_policies`, `30` `unused_index` (`INFO`). Security: `1` `extension_in_public` (`btree_gist`), `10` anon + `20` authenticated `SECURITY DEFINER` RPCs, `1` `auth_leaked_password_protection` warning | **PASS** (external Auth toggle flagged) |
| Production Bundle | `npm run build` (`vite v8.4.3`) | Built in `5.18s` (`3014` modules); `dist/index.html` `5.53 kB`, `index-C1wF3QCS.js` `509.01 kB`, `index-BoqBXwKe.css` `255.82 kB`, `vendor-three-DAlKKmJe.js` `824.64 kB`, `vendor-charts-26cWyM0q.js` `465.49 kB` | **PASS** |
| Firebase Hosting Deploy | `firebase-tools deploy --only hosting --project restora-8a4b9` | `97` files in `dist` (`42` uploaded), released to `https://restora-8a4b9.web.app` | **PASS** |
| Live HTTPS Route & Asset Audit | Live `fetch()` check across `18` paths | `18/18` returned HTTP `200`; `/` verified `bundleMatch=true` for `index-C1wF3QCS.js` & `index-BoqBXwKe.css` | **PASS** |
| Interactive Live Chrome GUI QA | Chrome DevTools host connection | Blocked because `DevToolsActivePort` is unavailable in this host environment | **BLOCKED** |

### 3. Live Portal Endpoints
- **Customer Portal**: https://restora-8a4b9.web.app/
- **Admin Command Portal**: https://restora-8a4b9.web.app/admin
- **Owner Operations Portal**: https://restora-8a4b9.web.app/owner
- **Staff Operations Portal**: https://restora-8a4b9.web.app/staff
