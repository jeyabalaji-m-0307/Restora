# RESTORA — End-to-End Test & Verification Report

- **Target Environment**: Local codebase + Live Supabase (`viyvjeqwltxgrkqjhuuu`) + Firebase Hosting (`https://restora-8a4b9.web.app`)
- **Verification Date**: `2026-12-17`

---

## 1. Automated TypeScript, Unit & SSR Route Suites

| Suite / Command | Scope | Result | Observed Output |
|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | All TypeScript sources & tests | **PASS** | Exited `0` with `0` diagnostics |
| `npx tsx --test` (23 suites) | Pure domain, auth, RBAC, autofill, chunk retry, validation, showcase, maps, QR, calendar, payments | **PASS** | `182` passed, `0` failed, `0` skipped (`duration_ms 1559.75`) |
| Route SSR Render Sweep (`ssr_all_routes.tsx`) | 38 customer/public/auth/qr/legal/operator sub-routes | **PASS** | `passed=38 failed=0` after `LiquidPortalPopover` mount guard fix |
| Portal & Login SSR Render (`ssr_smoke.tsx`) | Admin/Owner/Staff login pages, Customer login/register, Admin/Owner/Staff/Profile dashboards | **PASS** | `9 / 9` `RENDER OK` |
| `npm run build` (`vite build`) | Production client bundle + asset copy (`src/assets` -> `dist/src/assets`) | **PASS** | Built `3011` modules in `2.01s`; generated `dist/index.html`, `index-DsH1UdcV.js`, and lazy chunks |

---

## 2. Live Supabase End-to-End Workflow Verification (Workflows A–F)

Executed directly against live Supabase (`https://viyvjeqwltxgrkqjhuuu.supabase.co`) using ephemeral Admin-created verification records and full post-test cleanup:

| Workflow | Verified Operations | Result | Observed Evidence |
|---|---|---|---|
| **Portal Auth** | `signInWithPassword` + role resolution for Admin, Owner, and Staff | **PASS** | Verified UIDs: Admin (`a586f969-...`), Owner (`3ee62504-...`), Staff (`7bd6a782-...`) |
| **Workflow B (Admin)** | Admin creates hotel -> restaurant -> category -> dish -> table -> `generate_table_qr_token` | **PASS** | Inserted & verified in DB cleanly (`hotel`, `restaurant`, `qr` token generated) |
| **Workflow A (Discovery & Booking)** | Anon queries published hotel/restaurant, `get_available_tables`, `resolve_qr_menu`, and `create_reservation` | **PASS** | `tables=1`, `qrItems=1`, reservation `RST-FA9C1C` persisted and visible to Owner |
| **Workflow C (QR Order & KOT)** | `submit_qr_order` + `advance_order_kot_status` (`preparing` -> `ready` -> `served`) | **PASS** | Server recalculated `subtotal_cents=130000`; status reached `served` |
| **Workflow D (Owner & Staff)** | Owner & Staff queries across persisted hotels, restaurants, reservations, orders & payment records | **PASS** | `ownerHotels=6`, `ownerRestaurants=6`, `ownerPayments=5` (all marked `simulated_showcase`), `staffOrders=5` |
| **Workflow E (Realtime & DB Sync)** | Realtime WebSocket channel subscribed (`SUBSCRIBED`) + Admin `UPDATE` reflected on fresh query | **PASS** | Received `hotels:INSERT,restaurants:INSERT,hotels:UPDATE`; fresh read matched updated text |
| **Workflow F (RLS & Security)** | Anon hotel write, anon `profiles` read, Staff `platform_settings` write, Owner `super_admin` escalation | **PASS** | Anon write blocked, anon `profiles` read returned `0` rows, Staff write blocked, Owner escalation affected `0` rows |
| **Post-Test Database Integrity** | Fresh SQL count audit after ephemeral record cleanup | **PASS** | `hotels=5`, `restaurants=5`, `menu_categories=5`, `menu_items=5`, `restaurant_tables=5`, `qr_codes=5`, `reservations=5`, `orders=5`, `order_items=5`, `seed_manifest=227` |

---

## 3. Hosted Endpoint & Asset Verification (`https://restora-8a4b9.web.app`)

| Verification Type | Tested URLs | Result |
|---|---|---|
| Customer Public & Portal HTML Entry Routes | `/`, `/restaurants`, `/direction`, `/virtual-dining`, `/menu`, `/login`, `/register`, `/profile`, `/my-bookings`, `/admin`, `/admin/dashboard`, `/owner`, `/owner/dashboard`, `/staff`, `/staff/dashboard` | **15 / 15 PASS** (`HTTP 200`, `text/html; charset=utf-8`, referencing `index-DsH1UdcV.js`) |
| Service Worker & Production JS Bundles | `/sw.js`, `/assets/index-DsH1UdcV.js`, `/assets/AdminDashboardPage-gdduI5o-.js`, `/assets/OwnerDashboardPage-CJdwTjTj.js`, `/assets/StaffDashboardPage-Cst7674j.js`, `/assets/DirectionPage-BvXf-mI8.js`, `/assets/VirtualDiningPage-CzCSJNIs.js` | **7 / 7 PASS** (`HTTP 200`, `text/javascript; charset=utf-8`, `restora-pwa-v2` present) |
| Bundled Hospitality Images (`HEAD`) | `/src/assets/images/indian_goa_beachside_1796885996346.jpg`, `/src/assets/images/hero_restora_dining_1796883397396.jpg`, `/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg` | **3 / 3 PASS** (`HTTP 200`, `image/jpeg`) |

---

## 4. Blocked / Environment-Limited Checks

| Check | Status | Reason & Impact |
|---|---|---|
| Automated Chrome DevTools browser UI interaction | **BLOCKED** | Chrome remote debugging (`DevToolsActivePort`) was unavailable on the local workstation (`browser` subagent aborted on `mcp_chrome_devtools_list_pages`). UI routing, autofill DOM extraction, auth hydration, and route rendering were verified through automated Node/SSR suites and live Supabase RPC/HTTP checks instead. |
| Embedded Google Maps JS interactive canvas on `/direction` | **BLOCKED** | `.env.local` has empty `VITE_GOOGLE_MAPS_API_KEY`; external Google Maps Directions links (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`) remain fully operational. |
