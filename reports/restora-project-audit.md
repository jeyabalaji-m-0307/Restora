# RESTORA — Project Audit & Recovery Report

- **Repository Path**: `RESTORA/`
- **Supabase Project**: `viyvjeqwltxgrkqjhuuu`
- **Production Hosting**: `https://restora-8a4b9.web.app` (Firebase project `restora-8a4b9`)
- **Latest Verified Commit Base**: `a9bd80d` + verified post-commit hardening changes below

---

## 1. Feature Classification & Recovery Inventory

| Module / Feature | Status | Verified Notes |
|---|---|---|
| Customer Portal (`/`, `/restaurants`, `/hotels/:id`, `/reservations`) | **Working** | Reads live published Supabase `hotels` (`5`), `restaurants` (`5`), `menu_categories` (`5`), `menu_items` (`5`), and `restaurant_tables` (`5`) with showcase fallback rules separated by `source_type`. |
| Admin Network Centre (`/admin`, `/admin/dashboard`) | **Working** | Dedicated `super_admin` authentication (`PORTAL_ALLOWED_ROLES.admin`), full CRUD/import/governance panels persisted to Supabase and synced via Realtime. |
| Owner Command Centre (`/owner`, `/owner/dashboard`) | **Working** | Role-isolated (`restaurant_owner`, `super_admin`) operations, branch stats, order overview, and separated `simulated_showcase` vs live transaction metrics. |
| Staff Portal (`/staff`, `/staff/dashboard`) | **Working** | Role-isolated (`restaurant_staff`, `restaurant_owner`, `super_admin`), table/reservation reads, QR order acceptance, and KOT status progression (`preparing -> ready -> served`). |
| Authentication & Role Guards (`useAuth.tsx`, `ProtectedRoute.tsx`, `roleGuards.ts`) | **Fixed -> Working** | Fixed async profile/role hydration race (`profileLoading`, deduplicated `inFlightProfileRef`, server context fallback), prevented `/admin/`, `/owner/`, `/staff/` login loops via `resolveSafeAuthRedirect`, and added DOM autofill reads via `formAutofill.ts`. |
| Saved-Password Browser Autofill (`PortalLoginPage.tsx`, `CustomerAuthPages.tsx`, `index.css`) | **Fixed -> Working** | Added unique portal-scoped `id`s, explicit `name` attributes, DOM `ref` + `FormData` submission reads (`readCredentialFieldsFromForm`), `useAutofillSync`, and `:-webkit-autofill` keyframe/contrast rules. |
| Portal Lazy Loading & Service Worker (`App.tsx`, `lazyWithRetry.ts`, `RouteErrorBoundary.tsx`, `public/sw.js`) | **Fixed -> Working** | Upgraded SW cache to `restora-pwa-v2`, enforced network-first HTML navigation, blocked caching `text/html` fallback under `/assets/`, added chunk reload recovery and Liquid Crystal `RouteErrorBoundary`. |
| Liquid Portal Popovers (`LiquidSelection.tsx`) | **Fixed -> Working** | Guarded `LiquidPortalPopover` `createPortal` mount readiness (`portalMounted`), resolving 11 SSR/pre-mount `Target container is not a DOM element` failures. |
| QR Digital Menu & Table Ordering (`/menu`, `/menu/:token`) | **Working** | Anonymous `resolve_qr_menu` and `submit_qr_order` RPCs recalculate prices server-side and link kitchen KOT workflows cleanly. |
| Realtime Synchronization (`51` public tables in `supabase_realtime`) | **Working** | Verified WebSocket `SUBSCRIBED` and live `INSERT`/`UPDATE` event delivery for `hotels` and `restaurants`. |
| Bundled Hospitality Photography (`src/assets/images/`) | **Working** | Verified all 20 database image URLs in `hotels`, `restaurants`, `menu_items`, and `hotel_images` resolve to bundled local `.jpg` files served at HTTP `200 image/jpeg` on Firebase Hosting. |
| Google Maps Directions & Embedded Canvas (`/direction`) | **Partial (Blocked by Missing Key)** | Verified coordinate-based `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG` buttons work for all 5 hotels and 5 restaurants; embedded Google Maps JS canvas displays an explicit key notice because `VITE_GOOGLE_MAPS_API_KEY` in `.env.local` is empty. |

---

## 2. Files Added & Modified During Final Pass

### Created Files
- `src/lib/formAutofill.ts` — `readCredentialFieldsFromForm` and `useAutofillSync` for saved-password DOM autofill synchronization.
- `src/lib/lazyWithRetry.ts` — `isChunkLoadError` and `lazyWithRetry` for dynamic chunk MIME/network recovery.
- `src/components/ui/RouteErrorBoundary.tsx` — React error boundary with cache-clearing reload and home recovery UI.
- `src/lib/loginRecovery.test.ts` — Unit tests for `readCredentialFieldsFromForm` and `isChunkLoadError`.

### Modified Files
- `src/hooks/useAuth.tsx` — Added `profileLoading`, `activeProfileUserIdRef`, `inFlightProfileRef` deduplication, extended `fetchServerAuthContext` return shape, and synchronized `onAuthStateChange`/`signOut`.
- `src/components/auth/ProtectedRoute.tsx` — Added incomplete-profile sync recovery card instead of rendering false access denial when live profile resolution is incomplete.
- `src/lib/roleGuards.ts` — Added `resolveSafeAuthRedirect` preventing login self-redirect loops and trailing-slash `/admin/` / `/owner/` / `/staff/` loops.
- `src/lib/roleGuards.test.ts` — Added unit tests for `resolveSafeAuthRedirect`.
- `src/pages/PortalLoginPage.tsx` — Wired portal-scoped input IDs, `name` attributes, refs, `useAutofillSync`, `readCredentialFieldsFromForm`, and `resolveSafeAuthRedirect`.
- `src/pages/CustomerAuthPages.tsx` — Wired customer login & registration input IDs/names, autofill hooks, and `resolveSafeAuthRedirect`.
- `src/index.css` — Added `restoraAutofillStart` keyframe and legible `:-webkit-autofill` styling for light and dark glass inputs.
- `src/components/crystal/LiquidSelection.tsx` — Guarded `LiquidPortalPopover` `createPortal` until browser mount (`portalMounted`).
- `src/App.tsx` — Wrapped lazy routes in `lazyWithRetry` and `<RouteErrorBoundary>`.
- `public/sw.js` — Bumped cache version to `restora-pwa-v2`, network-first HTML navigation, and non-HTML `/assets/` content-type cache guard.

---

## 3. Supabase Schema, RLS & Security Advisors

- **Tables**: `54` tables in `public`, all with `rls_enabled = true`.
- **Realtime**: `51` `public` tables published to `supabase_realtime`.
- **Storage Buckets**: `restaurant-images`, `menu-images`, `user-avatars`, `hotel-images` (all configured).
- **Edge Functions Active (`9`)**: `create-staff-user`, `delete-customer-data`, `send-booking-email`, `payment-webhook`, `places-search`, `restora-ai-chat`, `verify-payment`, `create-payment-order`, `admin-manage-platform`.
- **Database Insertion Status**: Verified via `execute_sql` — `seed_manifest` holds `227` tracked records (`91` `demo` + `136` `admin_starter`), all `5` seeded rows preserved in business tables (`hotels=5`, `restaurants=5`, `menu_categories=5`, `menu_items=5`, `restaurant_tables=5`, `qr_codes=5`, `reservations=5`, `orders=5`, `order_items=5`), `profiles=4`, and `audit_logs=21` (including automatic trigger rows from live KOT checks).
- **Remaining External / Advisor Notes**:
  1. `auth_leaked_password_protection` warning in Supabase Auth advisors — enable HaveIBeenPwned leaked password check in Supabase Dashboard Auth settings.
  2. `VITE_GOOGLE_MAPS_API_KEY` is currently empty in `.env.local`; add a browser referrer-restricted key to enable embedded map tiles on `/direction` (external `Get Directions` Google Maps URLs already work).
  3. `extension_in_public` (`btree_gist`) and `auth_rls_initplan` (`41` policies) reported as advisor warnings; preserved existing exclusion constraints and RLS semantics without destructive rewrites.
