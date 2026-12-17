# RESTORA — Supabase Database Insertion & Verification Report

- **Project Reference**: `viyvjeqwltxgrkqjhuuu` (RESTORA Production Supabase Project)
- **Hosting Deployment**: `https://restora-8a4b9.web.app`
- **Migrations Applied**: `018_sync_rls_payment_prefs_and_indexes.sql`, `019_seed_manifest_and_realtime.sql`, `020_populate_demo_and_starter_data.sql`
- **Verification Timestamp**: `2026-12-17T06:52:41.248Z`

---

## 1. Required Table-by-Table Database Verification (`54` Public Tables)

| Table Name | Before | Demo Added | Starter Added | After | Verification |
|---|---:|---:|---:|---:|---|
| `audit_logs` | 11 | 0 | 0 | 15 | PASS (System Audit — 11 pre-seed + 4 live KOT trigger logs preserved) |
| `billing_invoices` | 0 | 2 | 3 | 5 | PASS |
| `booking_events` | 0 | 2 | 3 | 5 | PASS (Trigger-generated from seeded reservations & tracked) |
| `customer_preferences` | 1 | 1 | 1 | 3 | PASS (User-PK Capped — 1 Owner preserved + Admin Demo + Staff Starter) |
| `customers` | 0 | 2 | 3 | 5 | PASS |
| `data_deletion_requests` | 0 | 0 | 0 | 0 | PASS (Compliance/Event-Driven — Intentionally 0, no fake requests) |
| `email_logs` | 0 | 0 | 0 | 0 | PASS (Email Delivery Telemetry — Intentionally 0, no fake emails) |
| `gift_cards` | 0 | 2 | 3 | 5 | PASS |
| `group_dining_plans` | 0 | 2 | 3 | 5 | PASS |
| `hotel_images` | 0 | 2 | 3 | 5 | PASS |
| `hotels` | 0 | 2 | 3 | 5 | PASS |
| `indian_locations` | 86 | 0 | 0 | 86 | PASS (Reference Catalog Preserved) |
| `inventory_items` | 0 | 2 | 3 | 5 | PASS |
| `loyalty_ledger` | 0 | 2 | 3 | 5 | PASS |
| `menu_categories` | 0 | 2 | 3 | 5 | PASS |
| `menu_items` | 0 | 2 | 3 | 5 | PASS |
| `notifications` | 6 | 2 | 3 | 11 | PASS (6 real pre-existing auth alerts preserved + 5 seeded) |
| `order_items` | 0 | 2 | 3 | 5 | PASS |
| `orders` | 0 | 2 | 3 | 5 | PASS |
| `payments` | 0 | 2 | 3 | 5 | PASS (Explicit simulated_showcase gateway records) |
| `permissions` | 33 | 0 | 0 | 33 | PASS (RBAC Reference Preserved) |
| `platform_settings` | 0 | 2 | 3 | 5 | PASS |
| `private_dining_events` | 0 | 2 | 3 | 5 | PASS |
| `profiles` | 4 | 0 | 0 | 4 | PASS (Real Auth Users Preserved) |
| `purchase_requests` | 0 | 2 | 3 | 5 | PASS |
| `qr_codes` | 0 | 2 | 3 | 5 | PASS |
| `refunds` | 0 | 2 | 3 | 5 | PASS (Simulated test adjustment workflows) |
| `regional_specialities` | 24 | 0 | 0 | 24 | PASS (Culinary Reference Preserved) |
| `reservations` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_branches` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_holidays` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_import_jobs` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_incidents` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_memberships` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_offers` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_operating_hours` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_staff` | 0 | 2 | 3 | 5 | PASS |
| `restaurant_tables` | 0 | 2 | 3 | 5 | PASS |
| `restaurants` | 0 | 2 | 3 | 5 | PASS |
| `reviews` | 0 | 2 | 3 | 5 | PASS |
| `saved_hotels` | 0 | 2 | 3 | 5 | PASS |
| `saved_restaurants` | 0 | 2 | 3 | 5 | PASS |
| `seed_manifest` | 0 | 0 | 0 | 227 | PASS (Tracks 91 demo + 136 admin_starter seeded records) |
| `service_requests` | 0 | 2 | 3 | 5 | PASS |
| `staff_tasks` | 0 | 2 | 3 | 5 | PASS |
| `stock_movements` | 0 | 2 | 3 | 5 | PASS |
| `suppliers` | 0 | 2 | 3 | 5 | PASS |
| `support_tickets` | 0 | 2 | 3 | 5 | PASS |
| `table_assignments` | 0 | 2 | 3 | 5 | PASS |
| `user_addresses` | 0 | 2 | 3 | 5 | PASS (5 DB rows under strict user_id = auth.uid() RLS) |
| `virtual_dining_layouts` | 0 | 2 | 3 | 5 | PASS |
| `virtual_seat_locks` | 0 | 2 | 3 | 5 | PASS |
| `waitlist_entries` | 0 | 2 | 3 | 5 | PASS |
| `waste_logs` | 0 | 2 | 3 | 5 | PASS |
| **TOTAL (54 tables)** | **165** | **91** | **136** | **623** | **ALL PASSED** |

> **Accounting Note**: Total `After` rows (`623`) equals `165` preserved pre-seed rows + `227` newly inserted business/config seed rows (`91` Demo + `136` Admin-Style Starter) + `227` `seed_manifest` metadata rows + `4` live `audit_logs` events recorded automatically by kitchen KOT triggers during E2E verification.

---

## 2. Frontend Synchronization Verification (`13 / 13` Flows Passed)

Executed via fresh stateless Supabase clients (`anon`, `super_admin`, `restaurant_staff`, and authenticated `customer_portal_session`) querying live persisted records:

| # | Frontend Flow | Caller Role | Retrieved Records | Status | Verified Behavior |
|---:|---|---|---:|---|---|
| 1 | Customer hotel discovery | `anon` | 5 | **PASS** | Published & approved hotels fetched anonymously without login |
| 2 | Customer restaurant discovery | `anon` | 5 | **PASS** | Published & approved restaurants fetched anonymously without login |
| 3 | Customer menu catalogue | `anon` | 5 | **PASS** | 5 categories and 5 dishes fetched publicly |
| 4 | Table availability | `anon` | 5 | **PASS** | 5 tables + 5 3D layouts synced |
| 5 | Reservation listings | `staff` | 5 | **PASS** | Operator-scoped reservations across assigned venues |
| 6 | Customer booking history | `customer_portal_session` | 1 | **PASS** | Strict customer_profile_id = auth.uid() isolation + live persisted reservation retrieval (ephemeral venue cascaded cleanly) |
| 7 | Customer order tracking | `customer_portal_session` | 1 | **PASS** | Strict customer_profile_id = auth.uid() order + nested order_items retrieval verified (ephemeral venue cascaded cleanly) |
| 8 | Admin hotel management | `super_admin` | 5 | **PASS** | 2 Demo + 3 Starter properties loaded |
| 9 | Admin restaurant management | `super_admin` | 5 | **PASS** | 2 Demo + 3 Starter restaurants loaded |
| 10 | Admin menu management | `super_admin` | 5 | **PASS** | 5 categories + 5 dishes visible for Admin editing |
| 11 | Admin reservation management | `super_admin` | 5 | **PASS** | 5 reservations + 5 table assignments synced |
| 12 | Staff assignments | `restaurant_staff` | 5 | **PASS** | 5 staff memberships, 5 table assignments, 5 floor tasks retrieved |
| 13 | Kitchen order display | `restaurant_staff` | 5 | **PASS** | 5 orders across preparing/kot_sent/ready/served/accepted + item prep statuses synced |

---

## 3. Zero-Empty-Table Audit (`54` Discovered Tables Classified)

- **Category A — Applicable Business-Data Tables (35 tables)**: `billing_invoices` (5), `customer_preferences` (3), `customers` (5), `gift_cards` (5), `group_dining_plans` (5), `hotels` (5), `inventory_items` (5), `loyalty_ledger` (5), `menu_categories` (5), `menu_items` (5), `notifications` (11), `orders` (5), `payments` (5), `private_dining_events` (5), `purchase_requests` (5), `refunds` (5), `reservations` (5), `restaurant_branches` (5), `restaurant_holidays` (5), `restaurant_import_jobs` (5), `restaurant_incidents` (5), `restaurant_offers` (5), `restaurant_operating_hours` (5), `restaurant_tables` (5), `restaurants` (5), `reviews` (5), `service_requests` (5), `staff_tasks` (5), `stock_movements` (5), `suppliers` (5), `support_tickets` (5), `user_addresses` (5), `virtual_dining_layouts` (5), `waitlist_entries` (5), `waste_logs` (5). Every table except user-PK-bound `customer_preferences` (3 rows across 1 preserved Owner + Admin + Staff without altering real customer profile or creating fake `auth.users`) meets or exceeds the 5-record target.
- **Category B — Configuration & Reference Tables (4 tables)**: `indian_locations` (86), `permissions` (33), `platform_settings` (5), `regional_specialities` (24). Official geography/RBAC/speciality reference catalogs preserved untouched; `platform_settings` seeded cleanly with `2` Demo + `3` Admin-Style Starter configs.
- **Category C — Relationship, Assignment & Media Tables (10 tables)**: `booking_events` (5), `hotel_images` (5), `order_items` (5), `qr_codes` (5), `restaurant_memberships` (5), `restaurant_staff` (5), `saved_hotels` (5), `saved_restaurants` (5), `table_assignments` (5), `virtual_seat_locks` (5). All 10 meet the 5-record target with verified non-orphan foreign keys.
- **Category D — System-Managed, Audit, Compliance & Metadata Tables (5 tables)**: `audit_logs` (15), `data_deletion_requests` (0), `email_logs` (0), `profiles` (4), `seed_manifest` (227). Real `profiles` (`4`) and `audit_logs` (`15`) were preserved safely. `data_deletion_requests` (`0`) and `email_logs` (`0`) remain cleanly empty by policy (no fake GDPR deletion requests or fabricated Resend email delivery telemetry inserted).

---

## 4. Independent Final Verification Checks

- **Fresh Stateless Retrieval (`Anon` + Portal Sessions)**: Confirmed `0` unretrieved manifest rows across all `227` tracked entries (`227 / 227` verified directly via Supabase PostgREST).
- **Foreign-Key Integrity Check**: Audited all `106` single-column foreign-key constraints in `public.*` — **`0` orphaned references** found.
- **Duplicate Validation**: Audited `(table_name, record_id)` on `seed_manifest`, `profiles(email)`, `hotels(slug)`, `restaurants(slug)`, `reservations(booking_code)`, and `qr_codes(token)` — **`0` duplicates**.
- **Idempotent Second Seed Execution**: Re-executed the entire `020_populate_demo_and_starter_data.sql` `DO $$ ... END $$;` insertion block directly against live Supabase. Database total rows stayed **`623 -> 623`** and `seed_manifest` stayed **`227 -> 227`** (**`0` duplicates inserted**).
- **Realtime & Security Verification**: `verify_sync_e2e.mjs` confirmed live `supabase_realtime` WebSocket events (`hotels`, `restaurants`, `menu_items`, `reservations`, `orders`, `service_requests`) and strict RLS rejection of anonymous writes, Staff privilege escalation, and Owner self-promotion (`exit 0`).

---

## 5. Complete Record-Level Verification (227 Seeded Records)

Every row below was verified by actual ID, source classification, foreign-key parent relationship, database insertion timestamp, and direct Supabase PostgREST retrieval (no credentials or private PII included):

| # | Table Name | Database Record ID | Source Classification | Parent Relationship | Inserted At (UTC) | Retrieval |
|---:|---|---|---|---|---|---|
| 1 | `billing_invoices` | `10000000-0000-4000-9700-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; order_id:10000000-0000-4000-8a00-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 2 | `billing_invoices` | `10000000-0000-4000-9700-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; order_id:10000000-0000-4000-8a00-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 3 | `billing_invoices` | `10000000-0000-4000-9700-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; order_id:10000000-0000-4000-8a00-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 4 | `billing_invoices` | `10000000-0000-4000-9700-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; order_id:10000000-0000-4000-8a00-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 5 | `billing_invoices` | `10000000-0000-4000-9700-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; order_id:10000000-0000-4000-8a00-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 6 | `booking_events` | `4e980acf-97de-4de9-b5bc-cdca189ed716` | `admin_starter` | `reservation_id:10000000-0000-4000-8900-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 7 | `booking_events` | `6101493e-c1f2-4294-a491-760427b50bb3` | `admin_starter` | `reservation_id:10000000-0000-4000-8900-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 8 | `booking_events` | `af7563cc-a36d-4b78-8700-72b03883362c` | `admin_starter` | `reservation_id:10000000-0000-4000-8900-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 9 | `booking_events` | `95d24d8b-da4f-459d-b764-f555e93b8378` | `demo` | `reservation_id:10000000-0000-4000-8900-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 10 | `booking_events` | `bf9950ed-15a2-4407-8fa9-b56e4635b841` | `demo` | `reservation_id:10000000-0000-4000-8900-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 11 | `customer_preferences` | `7bd6a782-0bbd-4c76-b9d4-fb815286c448` | `admin_starter` | `user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 12 | `customer_preferences` | `a586f969-8850-4343-bed5-aa9ebeab0c18` | `demo` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 13 | `customers` | `10000000-0000-4000-8800-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 14 | `customers` | `10000000-0000-4000-8800-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 15 | `customers` | `10000000-0000-4000-8800-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 16 | `customers` | `10000000-0000-4000-8800-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 17 | `customers` | `10000000-0000-4000-8800-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 18 | `gift_cards` | `10000000-0000-4000-9a00-000000000003` | `admin_starter` | `owner_user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 19 | `gift_cards` | `10000000-0000-4000-9a00-000000000004` | `admin_starter` | `owner_user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 20 | `gift_cards` | `10000000-0000-4000-9a00-000000000005` | `admin_starter` | `owner_user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 21 | `gift_cards` | `10000000-0000-4000-9a00-000000000001` | `demo` | `owner_user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 22 | `gift_cards` | `10000000-0000-4000-9a00-000000000002` | `demo` | `owner_user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 23 | `group_dining_plans` | `10000000-0000-4000-9b00-000000000003` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 24 | `group_dining_plans` | `10000000-0000-4000-9b00-000000000004` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 25 | `group_dining_plans` | `10000000-0000-4000-9b00-000000000005` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 26 | `group_dining_plans` | `10000000-0000-4000-9b00-000000000001` | `demo` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 27 | `group_dining_plans` | `10000000-0000-4000-9b00-000000000002` | `demo` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 28 | `hotel_images` | `10000000-0000-4000-8e00-000000000003` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000003; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 29 | `hotel_images` | `10000000-0000-4000-8e00-000000000004` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000004; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 30 | `hotel_images` | `10000000-0000-4000-8e00-000000000005` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000005; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 31 | `hotel_images` | `10000000-0000-4000-8e00-000000000001` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000001; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 32 | `hotel_images` | `10000000-0000-4000-8e00-000000000002` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000002; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 33 | `hotels` | `10000000-0000-4000-8100-000000000003` | `admin_starter` | `owner_id:profile:restaurant_owner; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 34 | `hotels` | `10000000-0000-4000-8100-000000000004` | `admin_starter` | `owner_id:profile:restaurant_owner; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 35 | `hotels` | `10000000-0000-4000-8100-000000000005` | `admin_starter` | `owner_id:profile:restaurant_owner; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 36 | `hotels` | `10000000-0000-4000-8100-000000000001` | `demo` | `owner_id:profile:restaurant_owner; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 37 | `hotels` | `10000000-0000-4000-8100-000000000002` | `demo` | `owner_id:profile:restaurant_owner; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 38 | `inventory_items` | `10000000-0000-4000-8d00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 39 | `inventory_items` | `10000000-0000-4000-8d00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 40 | `inventory_items` | `10000000-0000-4000-8d00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 41 | `inventory_items` | `10000000-0000-4000-8d00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 42 | `inventory_items` | `10000000-0000-4000-8d00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 43 | `loyalty_ledger` | `10000000-0000-4000-a200-000000000003` | `admin_starter` | `user_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 44 | `loyalty_ledger` | `10000000-0000-4000-a200-000000000004` | `admin_starter` | `user_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 45 | `loyalty_ledger` | `10000000-0000-4000-a200-000000000005` | `admin_starter` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 46 | `loyalty_ledger` | `10000000-0000-4000-a200-000000000001` | `demo` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 47 | `loyalty_ledger` | `10000000-0000-4000-a200-000000000002` | `demo` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 48 | `menu_categories` | `10000000-0000-4000-8400-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 49 | `menu_categories` | `10000000-0000-4000-8400-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 50 | `menu_categories` | `10000000-0000-4000-8400-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 51 | `menu_categories` | `10000000-0000-4000-8400-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 52 | `menu_categories` | `10000000-0000-4000-8400-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 53 | `menu_items` | `10000000-0000-4000-8500-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; category_id:10000000-0000-4000-8400-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 54 | `menu_items` | `10000000-0000-4000-8500-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; category_id:10000000-0000-4000-8400-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 55 | `menu_items` | `10000000-0000-4000-8500-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; category_id:10000000-0000-4000-8400-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 56 | `menu_items` | `10000000-0000-4000-8500-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; category_id:10000000-0000-4000-8400-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 57 | `menu_items` | `10000000-0000-4000-8500-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; category_id:10000000-0000-4000-8400-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 58 | `notifications` | `10000000-0000-4000-a300-000000000003` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000003; restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 59 | `notifications` | `10000000-0000-4000-a300-000000000004` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000004; restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 60 | `notifications` | `10000000-0000-4000-a300-000000000005` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000005; restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 61 | `notifications` | `10000000-0000-4000-a300-000000000001` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000001; restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 62 | `notifications` | `10000000-0000-4000-a300-000000000002` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000002; restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 63 | `order_items` | `10000000-0000-4000-9500-000000000003` | `admin_starter` | `order_id:10000000-0000-4000-8a00-000000000003; menu_item_id:10000000-0000-4000-8500-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 64 | `order_items` | `10000000-0000-4000-9500-000000000004` | `admin_starter` | `order_id:10000000-0000-4000-8a00-000000000004; menu_item_id:10000000-0000-4000-8500-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 65 | `order_items` | `10000000-0000-4000-9500-000000000005` | `admin_starter` | `order_id:10000000-0000-4000-8a00-000000000005; menu_item_id:10000000-0000-4000-8500-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 66 | `order_items` | `10000000-0000-4000-9500-000000000001` | `demo` | `order_id:10000000-0000-4000-8a00-000000000001; menu_item_id:10000000-0000-4000-8500-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 67 | `order_items` | `10000000-0000-4000-9500-000000000002` | `demo` | `order_id:10000000-0000-4000-8a00-000000000002; menu_item_id:10000000-0000-4000-8500-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 68 | `orders` | `10000000-0000-4000-8a00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; branch_id:10000000-0000-4000-8300-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 69 | `orders` | `10000000-0000-4000-8a00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; branch_id:10000000-0000-4000-8300-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 70 | `orders` | `10000000-0000-4000-8a00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; branch_id:10000000-0000-4000-8300-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 71 | `orders` | `10000000-0000-4000-8a00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; branch_id:10000000-0000-4000-8300-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 72 | `orders` | `10000000-0000-4000-8a00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; branch_id:10000000-0000-4000-8300-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 73 | `payments` | `10000000-0000-4000-8b00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; reservation_id:10000000-0000-4000-8900-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 74 | `payments` | `10000000-0000-4000-8b00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; reservation_id:10000000-0000-4000-8900-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 75 | `payments` | `10000000-0000-4000-8b00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; reservation_id:10000000-0000-4000-8900-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 76 | `payments` | `10000000-0000-4000-8b00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; reservation_id:10000000-0000-4000-8900-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 77 | `payments` | `10000000-0000-4000-8b00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; reservation_id:10000000-0000-4000-8900-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 78 | `platform_settings` | `membership_tier_configs` | `admin_starter` | `updated_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 79 | `platform_settings` | `property_categories` | `admin_starter` | `updated_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 80 | `platform_settings` | `restora_governance_defaults` | `admin_starter` | `updated_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 81 | `platform_settings` | `demo_feature_flags` | `demo` | `updated_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 82 | `platform_settings` | `demo_showcase_banner` | `demo` | `updated_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 83 | `private_dining_events` | `10000000-0000-4000-9c00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 84 | `private_dining_events` | `10000000-0000-4000-9c00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 85 | `private_dining_events` | `10000000-0000-4000-9c00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 86 | `private_dining_events` | `10000000-0000-4000-9c00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 87 | `private_dining_events` | `10000000-0000-4000-9c00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 88 | `purchase_requests` | `10000000-0000-4000-a500-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; supplier_id:10000000-0000-4000-8c00-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 89 | `purchase_requests` | `10000000-0000-4000-a500-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; supplier_id:10000000-0000-4000-8c00-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 90 | `purchase_requests` | `10000000-0000-4000-a500-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; supplier_id:10000000-0000-4000-8c00-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 91 | `purchase_requests` | `10000000-0000-4000-a500-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; supplier_id:10000000-0000-4000-8c00-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 92 | `purchase_requests` | `10000000-0000-4000-a500-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; supplier_id:10000000-0000-4000-8c00-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 93 | `qr_codes` | `10000000-0000-4000-9200-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; branch_id:10000000-0000-4000-8300-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 94 | `qr_codes` | `10000000-0000-4000-9200-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; branch_id:10000000-0000-4000-8300-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 95 | `qr_codes` | `10000000-0000-4000-9200-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; branch_id:10000000-0000-4000-8300-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 96 | `qr_codes` | `10000000-0000-4000-9200-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; branch_id:10000000-0000-4000-8300-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 97 | `qr_codes` | `10000000-0000-4000-9200-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; branch_id:10000000-0000-4000-8300-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 98 | `refunds` | `10000000-0000-4000-9800-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; payment_id:10000000-0000-4000-8b00-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 99 | `refunds` | `10000000-0000-4000-9800-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; payment_id:10000000-0000-4000-8b00-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 100 | `refunds` | `10000000-0000-4000-9800-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; payment_id:10000000-0000-4000-8b00-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 101 | `refunds` | `10000000-0000-4000-9800-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; payment_id:10000000-0000-4000-8b00-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 102 | `refunds` | `10000000-0000-4000-9800-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; payment_id:10000000-0000-4000-8b00-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 103 | `reservations` | `10000000-0000-4000-8900-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; table_id:10000000-0000-4000-8600-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 104 | `reservations` | `10000000-0000-4000-8900-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; table_id:10000000-0000-4000-8600-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 105 | `reservations` | `10000000-0000-4000-8900-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; table_id:10000000-0000-4000-8600-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 106 | `reservations` | `10000000-0000-4000-8900-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; table_id:10000000-0000-4000-8600-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 107 | `reservations` | `10000000-0000-4000-8900-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; table_id:10000000-0000-4000-8600-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 108 | `restaurant_branches` | `10000000-0000-4000-8300-000000000003` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000003; restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 109 | `restaurant_branches` | `10000000-0000-4000-8300-000000000004` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000004; restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 110 | `restaurant_branches` | `10000000-0000-4000-8300-000000000005` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000005; restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 111 | `restaurant_branches` | `10000000-0000-4000-8300-000000000001` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000001; restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 112 | `restaurant_branches` | `10000000-0000-4000-8300-000000000002` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000002; restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 113 | `restaurant_holidays` | `10000000-0000-4000-9000-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; branch_id:10000000-0000-4000-8300-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 114 | `restaurant_holidays` | `10000000-0000-4000-9000-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; branch_id:10000000-0000-4000-8300-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 115 | `restaurant_holidays` | `10000000-0000-4000-9000-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; branch_id:10000000-0000-4000-8300-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 116 | `restaurant_holidays` | `10000000-0000-4000-9000-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; branch_id:10000000-0000-4000-8300-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 117 | `restaurant_holidays` | `10000000-0000-4000-9000-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; branch_id:10000000-0000-4000-8300-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 118 | `restaurant_import_jobs` | `10000000-0000-4000-aa00-000000000003` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 119 | `restaurant_import_jobs` | `10000000-0000-4000-aa00-000000000004` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 120 | `restaurant_import_jobs` | `10000000-0000-4000-aa00-000000000005` | `admin_starter` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 121 | `restaurant_import_jobs` | `10000000-0000-4000-aa00-000000000001` | `demo` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 122 | `restaurant_import_jobs` | `10000000-0000-4000-aa00-000000000002` | `demo` | `created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 123 | `restaurant_incidents` | `10000000-0000-4000-a900-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 124 | `restaurant_incidents` | `10000000-0000-4000-a900-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 125 | `restaurant_incidents` | `10000000-0000-4000-a900-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 126 | `restaurant_incidents` | `10000000-0000-4000-a900-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 127 | `restaurant_incidents` | `10000000-0000-4000-a900-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 128 | `restaurant_memberships` | `10000000-0000-4000-9100-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 129 | `restaurant_memberships` | `10000000-0000-4000-9100-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 130 | `restaurant_memberships` | `10000000-0000-4000-9100-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 131 | `restaurant_memberships` | `10000000-0000-4000-9100-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 132 | `restaurant_memberships` | `10000000-0000-4000-9100-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 133 | `restaurant_offers` | `10000000-0000-4000-a800-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 134 | `restaurant_offers` | `10000000-0000-4000-a800-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 135 | `restaurant_offers` | `10000000-0000-4000-a800-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 136 | `restaurant_offers` | `10000000-0000-4000-a800-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 137 | `restaurant_offers` | `10000000-0000-4000-a800-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; created_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 138 | `restaurant_operating_hours` | `10000000-0000-4000-8f00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 139 | `restaurant_operating_hours` | `10000000-0000-4000-8f00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 140 | `restaurant_operating_hours` | `10000000-0000-4000-8f00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 141 | `restaurant_operating_hours` | `10000000-0000-4000-8f00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 142 | `restaurant_operating_hours` | `10000000-0000-4000-8f00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 143 | `restaurant_staff` | `10000000-0000-4000-8700-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 144 | `restaurant_staff` | `10000000-0000-4000-8700-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 145 | `restaurant_staff` | `10000000-0000-4000-8700-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 146 | `restaurant_staff` | `10000000-0000-4000-8700-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 147 | `restaurant_staff` | `10000000-0000-4000-8700-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 148 | `restaurant_tables` | `10000000-0000-4000-8600-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; branch_id:10000000-0000-4000-8300-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 149 | `restaurant_tables` | `10000000-0000-4000-8600-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; branch_id:10000000-0000-4000-8300-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 150 | `restaurant_tables` | `10000000-0000-4000-8600-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; branch_id:10000000-0000-4000-8300-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 151 | `restaurant_tables` | `10000000-0000-4000-8600-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; branch_id:10000000-0000-4000-8300-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 152 | `restaurant_tables` | `10000000-0000-4000-8600-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; branch_id:10000000-0000-4000-8300-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 153 | `restaurants` | `10000000-0000-4000-8200-000000000003` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000003; owner_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 154 | `restaurants` | `10000000-0000-4000-8200-000000000004` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000004; owner_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 155 | `restaurants` | `10000000-0000-4000-8200-000000000005` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000005; owner_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 156 | `restaurants` | `10000000-0000-4000-8200-000000000001` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000001; owner_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 157 | `restaurants` | `10000000-0000-4000-8200-000000000002` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000002; owner_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 158 | `reviews` | `10000000-0000-4000-9900-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; reservation_id:10000000-0000-4000-8900-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 159 | `reviews` | `10000000-0000-4000-9900-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; reservation_id:10000000-0000-4000-8900-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 160 | `reviews` | `10000000-0000-4000-9900-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; reservation_id:10000000-0000-4000-8900-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 161 | `reviews` | `10000000-0000-4000-9900-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; reservation_id:10000000-0000-4000-8900-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 162 | `reviews` | `10000000-0000-4000-9900-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; reservation_id:10000000-0000-4000-8900-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 163 | `saved_hotels` | `10000000-0000-4000-9f00-000000000003` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000003; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 164 | `saved_hotels` | `10000000-0000-4000-9f00-000000000004` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000004; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 165 | `saved_hotels` | `10000000-0000-4000-9f00-000000000005` | `admin_starter` | `hotel_id:10000000-0000-4000-8100-000000000005; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 166 | `saved_hotels` | `10000000-0000-4000-9f00-000000000001` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000001; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 167 | `saved_hotels` | `10000000-0000-4000-9f00-000000000002` | `demo` | `hotel_id:10000000-0000-4000-8100-000000000002; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 168 | `saved_restaurants` | `10000000-0000-4000-a000-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 169 | `saved_restaurants` | `10000000-0000-4000-a000-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 170 | `saved_restaurants` | `10000000-0000-4000-a000-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 171 | `saved_restaurants` | `10000000-0000-4000-a000-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 172 | `saved_restaurants` | `10000000-0000-4000-a000-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; customer_profile_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 173 | `service_requests` | `10000000-0000-4000-9600-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; table_id:10000000-0000-4000-8600-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 174 | `service_requests` | `10000000-0000-4000-9600-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; table_id:10000000-0000-4000-8600-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 175 | `service_requests` | `10000000-0000-4000-9600-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; table_id:10000000-0000-4000-8600-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 176 | `service_requests` | `10000000-0000-4000-9600-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; table_id:10000000-0000-4000-8600-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 177 | `service_requests` | `10000000-0000-4000-9600-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; table_id:10000000-0000-4000-8600-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 178 | `staff_tasks` | `10000000-0000-4000-9400-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; staff_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 179 | `staff_tasks` | `10000000-0000-4000-9400-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; staff_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 180 | `staff_tasks` | `10000000-0000-4000-9400-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; staff_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 181 | `staff_tasks` | `10000000-0000-4000-9400-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; staff_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 182 | `staff_tasks` | `10000000-0000-4000-9400-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; staff_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 183 | `stock_movements` | `10000000-0000-4000-a600-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; inventory_item_id:10000000-0000-4000-8d00-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 184 | `stock_movements` | `10000000-0000-4000-a600-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; inventory_item_id:10000000-0000-4000-8d00-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 185 | `stock_movements` | `10000000-0000-4000-a600-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; inventory_item_id:10000000-0000-4000-8d00-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 186 | `stock_movements` | `10000000-0000-4000-a600-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; inventory_item_id:10000000-0000-4000-8d00-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 187 | `stock_movements` | `10000000-0000-4000-a600-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; inventory_item_id:10000000-0000-4000-8d00-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 188 | `suppliers` | `10000000-0000-4000-8c00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 189 | `suppliers` | `10000000-0000-4000-8c00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 190 | `suppliers` | `10000000-0000-4000-8c00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 191 | `suppliers` | `10000000-0000-4000-8c00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 192 | `suppliers` | `10000000-0000-4000-8c00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 193 | `support_tickets` | `10000000-0000-4000-9001-000000000003` | `admin_starter` | `Root Entity` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 194 | `support_tickets` | `10000000-0000-4000-9001-000000000004` | `admin_starter` | `Root Entity` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 195 | `support_tickets` | `10000000-0000-4000-9001-000000000005` | `admin_starter` | `Root Entity` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 196 | `support_tickets` | `10000000-0000-4000-9001-000000000002` | `demo` | `Root Entity` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 197 | `support_tickets` | `10000000-0000-4000-a400-000000000001` | `demo` | `Root Entity` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 198 | `table_assignments` | `10000000-0000-4000-9300-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; table_id:10000000-0000-4000-8600-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 199 | `table_assignments` | `10000000-0000-4000-9300-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; table_id:10000000-0000-4000-8600-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 200 | `table_assignments` | `10000000-0000-4000-9300-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; table_id:10000000-0000-4000-8600-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 201 | `table_assignments` | `10000000-0000-4000-9300-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; table_id:10000000-0000-4000-8600-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 202 | `table_assignments` | `10000000-0000-4000-9300-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; table_id:10000000-0000-4000-8600-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 203 | `user_addresses` | `10000000-0000-4000-a100-000000000003` | `admin_starter` | `user_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 204 | `user_addresses` | `10000000-0000-4000-a100-000000000004` | `admin_starter` | `user_id:profile:restaurant_owner` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 205 | `user_addresses` | `10000000-0000-4000-a100-000000000005` | `admin_starter` | `user_id:profile:restaurant_staff` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 206 | `user_addresses` | `10000000-0000-4000-a100-000000000001` | `demo` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 207 | `user_addresses` | `10000000-0000-4000-a100-000000000002` | `demo` | `user_id:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 208 | `virtual_dining_layouts` | `10000000-0000-4000-8200-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 209 | `virtual_dining_layouts` | `10000000-0000-4000-8200-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 210 | `virtual_dining_layouts` | `10000000-0000-4000-8200-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 211 | `virtual_dining_layouts` | `10000000-0000-4000-8200-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 212 | `virtual_dining_layouts` | `10000000-0000-4000-8200-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 213 | `virtual_seat_locks` | `10000000-0000-4000-9e00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003; held_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 214 | `virtual_seat_locks` | `10000000-0000-4000-9e00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004; held_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 215 | `virtual_seat_locks` | `10000000-0000-4000-9e00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005; held_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 216 | `virtual_seat_locks` | `10000000-0000-4000-9e00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001; held_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 217 | `virtual_seat_locks` | `10000000-0000-4000-9e00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002; held_by:profile:super_admin` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 218 | `waitlist_entries` | `10000000-0000-4000-9d00-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 219 | `waitlist_entries` | `10000000-0000-4000-9d00-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 220 | `waitlist_entries` | `10000000-0000-4000-9d00-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 221 | `waitlist_entries` | `10000000-0000-4000-9d00-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 222 | `waitlist_entries` | `10000000-0000-4000-9d00-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 223 | `waste_logs` | `10000000-0000-4000-a700-000000000003` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000003` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 224 | `waste_logs` | `10000000-0000-4000-a700-000000000004` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000004` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 225 | `waste_logs` | `10000000-0000-4000-a700-000000000005` | `admin_starter` | `restaurant_id:10000000-0000-4000-8200-000000000005` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 226 | `waste_logs` | `10000000-0000-4000-a700-000000000001` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000001` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |
| 227 | `waste_logs` | `10000000-0000-4000-a700-000000000002` | `demo` | `restaurant_id:10000000-0000-4000-8200-000000000002` | `2026-12-17T06:17:57.272778+00:00` | VERIFIED |

---

## 6. RESTORA DATABASE POPULATION REPORT

- Supabase connection: **CONNECTED**
- Total discovered tables: **54**
- Applicable business tables: **46** (35 Category A + 10 Category C + 1 configurable `platform_settings` in Category B; excluding 3 static reference catalogs, 3 preserved auth/audit/manifest tables, and 2 event-driven compliance/email tables)
- Tables successfully populated: **46**
- Tables meeting five-record target: **45** (plus 1 user-PK-bound table `customer_preferences` safely capped at 3 real/internal profiles)
- Total existing records preserved: **165** (pre-seed baseline preserved intact + 4 live KOT audit logs from E2E checks)
- Total DEMO records inserted: **91**
- Total ADMIN-STYLE STARTER records inserted: **136**
- Total newly inserted records: **227** business records (+ 227 `seed_manifest` tracking rows)
- Foreign-key validation: **PASS** (106/106 FK constraints verified, 0 orphans)
- Duplicate validation: **PASS** (0 duplicates; verified across second idempotent seed execution)
- Frontend synchronization: **PASS** (13/13 customer, admin, staff, kitchen, and menu flows verified)
- Realtime validation: **PASS** (`supabase_realtime` WebSocket subscription & live INSERT/UPDATE events verified)
- Production build: **PASS** (`tsc --noEmit`, `178/178` unit tests, `vite build`, and live Hosting deploy verified)

**FINAL STATUS: COMPLETE**
