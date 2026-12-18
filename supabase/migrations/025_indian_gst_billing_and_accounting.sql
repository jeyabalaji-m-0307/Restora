-- Migration 025: Indian GST Billing Engine, Immutable Invoices, Food/Table Pricing Snapshots,
-- Expense & Double-Entry Accounting Ledger, and Atomic Sequential Invoice Numbering

-- 1) Business GST & Invoice Settings (per restaurant/hotel dining entity)
CREATE TABLE IF NOT EXISTS public.business_gst_settings (
  restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  legal_business_name text NOT NULL DEFAULT '',
  trade_name text NOT NULL DEFAULT '',
  gstin text,
  gst_registration_status text NOT NULL DEFAULT 'unregistered'
    CHECK (gst_registration_status IN ('registered_regular', 'composition', 'unregistered', 'pending_verification')),
  is_gst_verified boolean NOT NULL DEFAULT false,
  business_category text NOT NULL DEFAULT 'restaurant_stand_alone'
    CHECK (business_category IN ('restaurant_stand_alone', 'hotel_specified_premises', 'hotel_standard_premises', 'catering', 'cloud_kitchen')),
  registered_address text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  state_code text NOT NULL DEFAULT '',
  invoice_prefix text NOT NULL DEFAULT 'RST',
  financial_year text NOT NULL DEFAULT '2026-27',
  next_invoice_seq integer NOT NULL DEFAULT 1 CHECK (next_invoice_seq >= 1),
  default_cgst_rate numeric(5,2) NOT NULL DEFAULT 2.50,
  default_sgst_rate numeric(5,2) NOT NULL DEFAULT 2.50,
  default_igst_rate numeric(5,2) NOT NULL DEFAULT 5.00,
  tax_inclusive_menu boolean NOT NULL DEFAULT false,
  require_owner_approval_before_issue boolean NOT NULL DEFAULT false,
  reverse_charge_applicable boolean NOT NULL DEFAULT false,
  bank_name text,
  bank_account_masked text,
  bank_ifsc text,
  upi_vpa text,
  authorized_signatory text,
  terms_and_conditions text DEFAULT '1. Subject to local jurisdiction. 2. Check figures before leaving.',
  e_invoice_enabled boolean NOT NULL DEFAULT false,
  e_way_bill_enabled boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_business_gst_settings_updated_by ON public.business_gst_settings (updated_by);

-- 2) Extend existing menu_items with Indian HSN/SAC, tax classification, inclusive pricing & add-ons
ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS hsn_sac text NOT NULL DEFAULT '996331',
  ADD COLUMN IF NOT EXISTS gst_rate numeric(5,2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS tax_classification text NOT NULL DEFAULT 'taxable_restaurant'
    CHECK (tax_classification IN ('taxable_restaurant', 'taxable_18', 'taxable_12', 'exempt', 'nil_rated', 'service_9963')),
  ADD COLUMN IF NOT EXISTS is_tax_inclusive boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS discount_eligible boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS customization_options jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS addon_options jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 3) Extend existing restaurant_tables with smart table reservation pricing & distinct tax SAC 996332
ALTER TABLE public.restaurant_tables
  ADD COLUMN IF NOT EXISTS indoor_outdoor text NOT NULL DEFAULT 'indoor'
    CHECK (indoor_outdoor IN ('indoor', 'outdoor', 'rooftop', 'private_suite')),
  ADD COLUMN IF NOT EXISTS reservation_charge_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS minimum_spend_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS booking_deposit_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS charge_sac_code text NOT NULL DEFAULT '996332',
  ADD COLUMN IF NOT EXISTS charge_gst_rate numeric(5,2) NOT NULL DEFAULT 18.00;

-- 4) Formal Indian GST Invoices & Credit/Debit Notes
CREATE TABLE IF NOT EXISTS public.gst_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  customer_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  parent_invoice_id uuid REFERENCES public.gst_invoices(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  invoice_type text NOT NULL DEFAULT 'tax_invoice'
    CHECK (invoice_type IN ('tax_invoice', 'bill_of_supply', 'credit_note', 'debit_note', 'payment_receipt')),
  invoice_status text NOT NULL DEFAULT 'draft'
    CHECK (invoice_status IN ('draft', 'pending_review', 'approved', 'issued', 'cancelled', 'corrected_by_note')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid', 'refund_pending', 'partially_refunded', 'refunded', 'payment_failed')),
  financial_year text NOT NULL DEFAULT '2026-27',
  invoice_date date NOT NULL DEFAULT CURRENT_DATE,
  place_of_supply_state text NOT NULL DEFAULT '',
  place_of_supply_code text NOT NULL DEFAULT '',
  supply_type text NOT NULL DEFAULT 'intra_state' CHECK (supply_type IN ('intra_state', 'inter_state')),
  reverse_charge boolean NOT NULL DEFAULT false,
  seller_legal_name text NOT NULL DEFAULT '',
  seller_trade_name text NOT NULL DEFAULT '',
  seller_gstin text,
  seller_address text NOT NULL DEFAULT '',
  seller_state text NOT NULL DEFAULT '',
  seller_state_code text NOT NULL DEFAULT '',
  seller_gst_status text NOT NULL DEFAULT 'unregistered',
  buyer_name text NOT NULL DEFAULT 'Walk-in Diner',
  buyer_email text,
  buyer_phone text,
  buyer_gstin text,
  table_number text,
  order_number text,
  staff_name text,
  subtotal_paise integer NOT NULL DEFAULT 0,
  discount_paise integer NOT NULL DEFAULT 0,
  taxable_value_paise integer NOT NULL DEFAULT 0,
  cgst_paise integer NOT NULL DEFAULT 0,
  sgst_paise integer NOT NULL DEFAULT 0,
  igst_paise integer NOT NULL DEFAULT 0,
  service_charge_paise integer NOT NULL DEFAULT 0,
  table_charge_paise integer NOT NULL DEFAULT 0,
  table_gst_paise integer NOT NULL DEFAULT 0,
  round_off_paise integer NOT NULL DEFAULT 0,
  grand_total_paise integer NOT NULL DEFAULT 0,
  amount_paid_paise integer NOT NULL DEFAULT 0,
  balance_due_paise integer NOT NULL DEFAULT 0,
  payment_method text,
  payment_reference text,
  tax_rate_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  e_invoice_irn text,
  e_invoice_status text NOT NULL DEFAULT 'not_applicable'
    CHECK (e_invoice_status IN ('not_applicable', 'ready_not_configured', 'generated', 'cancelled')),
  e_way_bill_number text,
  qr_payload text,
  notes text,
  rejection_reason text,
  is_sample boolean NOT NULL DEFAULT false,
  finalized_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_gst_invoices_rest_status ON public.gst_invoices (restaurant_id, invoice_status);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_order ON public.gst_invoices (order_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_reservation ON public.gst_invoices (reservation_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_customer ON public.gst_invoices (customer_profile_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_created_by ON public.gst_invoices (created_by);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_approved_by ON public.gst_invoices (approved_by);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_parent ON public.gst_invoices (parent_invoice_id);

-- 5) Immutable Historical Invoice Line-Item Snapshots
CREATE TABLE IF NOT EXISTS public.gst_invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL,
  description text NOT NULL,
  hsn_sac text NOT NULL DEFAULT '996331',
  quantity numeric(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_rate_paise integer NOT NULL DEFAULT 0,
  discount_paise integer NOT NULL DEFAULT 0,
  taxable_value_paise integer NOT NULL DEFAULT 0,
  gst_rate numeric(5,2) NOT NULL DEFAULT 5.00,
  cgst_paise integer NOT NULL DEFAULT 0,
  sgst_paise integer NOT NULL DEFAULT 0,
  igst_paise integer NOT NULL DEFAULT 0,
  total_paise integer NOT NULL DEFAULT 0,
  is_tax_inclusive boolean NOT NULL DEFAULT false,
  supply_category text NOT NULL DEFAULT 'food'
    CHECK (supply_category IN ('food', 'beverage', 'table_reservation', 'addon', 'service_charge')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_invoice_items_invoice ON public.gst_invoice_items (invoice_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoice_items_menu_item ON public.gst_invoice_items (menu_item_id);

-- 6) Operating Expenses Register (with explicit ITC eligibility control)
CREATE TABLE IF NOT EXISTS public.business_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  expense_number text NOT NULL,
  category text NOT NULL
    CHECK (category IN ('food_purchases', 'ingredients', 'staff_expenses', 'electricity', 'rent', 'maintenance', 'delivery_charges', 'marketing', 'equipment', 'other')),
  description text NOT NULL,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  subtotal_paise integer NOT NULL DEFAULT 0 CHECK (subtotal_paise >= 0),
  gst_paise integer NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  total_paise integer NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  itc_eligible boolean NOT NULL DEFAULT false,
  itc_status text NOT NULL DEFAULT 'ineligible' CHECK (itc_status IN ('ineligible', 'eligible_verified', 'pending_review')),
  payment_method text NOT NULL DEFAULT 'bank_transfer',
  payment_status text NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'unpaid', 'partially_paid')),
  approval_status text NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  receipt_url text,
  is_sample boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, expense_number)
);

CREATE INDEX IF NOT EXISTS idx_business_expenses_rest ON public.business_expenses (restaurant_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_business_expenses_supplier ON public.business_expenses (supplier_id);
CREATE INDEX IF NOT EXISTS idx_business_expenses_created_by ON public.business_expenses (created_by);

-- 7) Double-Entry Accounting Ledger Entries (Sales, Purchases, Expenses, Cash/Bank, Customer/Supplier, GST)
CREATE TABLE IF NOT EXISTS public.accounting_ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  voucher_ref text NOT NULL,
  voucher_type text NOT NULL
    CHECK (voucher_type IN ('sales', 'receipt', 'purchase', 'expense', 'payment_out', 'refund', 'credit_note', 'debit_note', 'journal')),
  book text NOT NULL
    CHECK (book IN ('sales_register', 'purchase_register', 'expense_register', 'cash_book', 'bank_book', 'customer_ledger', 'supplier_ledger', 'gst_liability')),
  account_name text NOT NULL,
  party_name text,
  party_id uuid,
  invoice_id uuid REFERENCES public.gst_invoices(id) ON DELETE SET NULL,
  debit_paise integer NOT NULL DEFAULT 0 CHECK (debit_paise >= 0),
  credit_paise integer NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
  description text NOT NULL DEFAULT '',
  is_sample boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accounting_ledger_rest_book ON public.accounting_ledger_entries (restaurant_id, book, entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_ledger_invoice ON public.accounting_ledger_entries (invoice_id);
CREATE INDEX IF NOT EXISTS idx_accounting_ledger_created_by ON public.accounting_ledger_entries (created_by);

-- 8) Immutable Invoice & Billing Audit Trail
CREATE TABLE IF NOT EXISTS public.invoice_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES public.gst_invoices(id) ON DELETE SET NULL,
  actor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text NOT NULL DEFAULT 'authenticated',
  action text NOT NULL,
  previous_value jsonb,
  new_value jsonb,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_audit_events_rest ON public.invoice_audit_events (restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoice_audit_events_inv ON public.invoice_audit_events (invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_audit_events_actor ON public.invoice_audit_events (actor_user_id);

-- 9) Enable RLS & Grants on all new tables
ALTER TABLE public.business_gst_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounting_ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_audit_events ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.business_gst_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.business_gst_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gst_invoices TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gst_invoice_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_expenses TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.accounting_ledger_entries TO authenticated;
GRANT SELECT, INSERT ON public.invoice_audit_events TO authenticated;

-- 10) RLS Policies (single permissive policy per action, (SELECT auth.uid()) initplan safe, WITH CHECK on UPDATE)

-- business_gst_settings
DROP POLICY IF EXISTS gst_settings_select_public ON public.business_gst_settings;
CREATE POLICY gst_settings_select_public
  ON public.business_gst_settings
  FOR SELECT
  USING (
    public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = business_gst_settings.restaurant_id AND r.status = 'approved'
    )
  );

DROP POLICY IF EXISTS gst_settings_insert_owner_admin ON public.business_gst_settings;
CREATE POLICY gst_settings_insert_owner_admin
  ON public.business_gst_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS gst_settings_update_owner_admin ON public.business_gst_settings;
CREATE POLICY gst_settings_update_owner_admin
  ON public.business_gst_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS gst_settings_delete_admin ON public.business_gst_settings;
CREATE POLICY gst_settings_delete_admin
  ON public.business_gst_settings
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin());

-- gst_invoices
DROP POLICY IF EXISTS gst_invoices_select_scoped ON public.gst_invoices;
CREATE POLICY gst_invoices_select_scoped
  ON public.gst_invoices
  FOR SELECT
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS gst_invoices_insert_scoped ON public.gst_invoices;
CREATE POLICY gst_invoices_insert_scoped
  ON public.gst_invoices
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (customer_profile_id = (SELECT auth.uid()) AND invoice_status = 'draft')
    OR public.can_access_restaurant(restaurant_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS gst_invoices_update_scoped ON public.gst_invoices;
CREATE POLICY gst_invoices_update_scoped
  ON public.gst_invoices
  FOR UPDATE
  TO authenticated
  USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS gst_invoices_delete_owner_admin ON public.gst_invoices;
CREATE POLICY gst_invoices_delete_owner_admin
  ON public.gst_invoices
  FOR DELETE
  TO authenticated
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- gst_invoice_items
DROP POLICY IF EXISTS gst_invoice_items_select_scoped ON public.gst_invoice_items;
CREATE POLICY gst_invoice_items_select_scoped
  ON public.gst_invoice_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.gst_invoices gi
      WHERE gi.id = gst_invoice_items.invoice_id
        AND (
          gi.customer_profile_id = (SELECT auth.uid())
          OR public.can_access_restaurant(gi.restaurant_id)
          OR public.is_super_admin()
        )
    )
  );

DROP POLICY IF EXISTS gst_invoice_items_insert_scoped ON public.gst_invoice_items;
CREATE POLICY gst_invoice_items_insert_scoped
  ON public.gst_invoice_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gst_invoices gi
      WHERE gi.id = gst_invoice_items.invoice_id
        AND (
          gi.customer_profile_id = (SELECT auth.uid())
          OR public.can_access_restaurant(gi.restaurant_id)
          OR public.is_super_admin()
        )
    )
  );

DROP POLICY IF EXISTS gst_invoice_items_update_scoped ON public.gst_invoice_items;
CREATE POLICY gst_invoice_items_update_scoped
  ON public.gst_invoice_items
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.gst_invoices gi
      WHERE gi.id = gst_invoice_items.invoice_id
        AND (public.can_access_restaurant(gi.restaurant_id) OR public.is_super_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gst_invoices gi
      WHERE gi.id = gst_invoice_items.invoice_id
        AND (public.can_access_restaurant(gi.restaurant_id) OR public.is_super_admin())
    )
  );

DROP POLICY IF EXISTS gst_invoice_items_delete_scoped ON public.gst_invoice_items;
CREATE POLICY gst_invoice_items_delete_scoped
  ON public.gst_invoice_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.gst_invoices gi
      WHERE gi.id = gst_invoice_items.invoice_id
        AND (public.is_restaurant_owner(gi.restaurant_id) OR public.is_super_admin() OR public.is_restaurant_staff(gi.restaurant_id))
    )
  );

-- business_expenses
DROP POLICY IF EXISTS business_expenses_select_scoped ON public.business_expenses;
CREATE POLICY business_expenses_select_scoped
  ON public.business_expenses
  FOR SELECT
  TO authenticated
  USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS business_expenses_insert_owner_admin ON public.business_expenses;
CREATE POLICY business_expenses_insert_owner_admin
  ON public.business_expenses
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS business_expenses_update_owner_admin ON public.business_expenses;
CREATE POLICY business_expenses_update_owner_admin
  ON public.business_expenses
  FOR UPDATE
  TO authenticated
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin())
  WITH CHECK (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS business_expenses_delete_owner_admin ON public.business_expenses;
CREATE POLICY business_expenses_delete_owner_admin
  ON public.business_expenses
  FOR DELETE
  TO authenticated
  USING (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin());

-- accounting_ledger_entries
DROP POLICY IF EXISTS accounting_ledger_select_scoped ON public.accounting_ledger_entries;
CREATE POLICY accounting_ledger_select_scoped
  ON public.accounting_ledger_entries
  FOR SELECT
  TO authenticated
  USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS accounting_ledger_insert_scoped ON public.accounting_ledger_entries;
CREATE POLICY accounting_ledger_insert_scoped
  ON public.accounting_ledger_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS accounting_ledger_delete_sample ON public.accounting_ledger_entries;
CREATE POLICY accounting_ledger_delete_sample
  ON public.accounting_ledger_entries
  FOR DELETE
  TO authenticated
  USING (is_sample = true AND (public.is_restaurant_owner(restaurant_id) OR public.is_super_admin()));

-- invoice_audit_events (append-only audit log)
DROP POLICY IF EXISTS invoice_audit_select_scoped ON public.invoice_audit_events;
CREATE POLICY invoice_audit_select_scoped
  ON public.invoice_audit_events
  FOR SELECT
  TO authenticated
  USING (public.can_access_restaurant(restaurant_id) OR public.is_super_admin());

DROP POLICY IF EXISTS invoice_audit_insert_scoped ON public.invoice_audit_events;
CREATE POLICY invoice_audit_insert_scoped
  ON public.invoice_audit_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND (actor_user_id IS NULL OR actor_user_id = (SELECT auth.uid()))
    AND (public.can_access_restaurant(restaurant_id) OR public.is_super_admin())
  );

-- 11) Immutability & Role-Enforcement Triggers
CREATE OR REPLACE FUNCTION public.protect_gst_invoice_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_require_approval boolean := false;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.is_sample = false AND OLD.invoice_status IN ('issued', 'corrected_by_note', 'cancelled') THEN
      RAISE EXCEPTION 'Finalized GST invoices (%) cannot be deleted. Issue a Credit/Debit Note instead.', OLD.invoice_number;
    END IF;
    RETURN OLD;
  END IF;

  IF (current_user IN ('postgres', 'supabase_admin') AND current_setting('restora.internal_invoice_finalize', true) = 'on')
    OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  -- Check Staff restrictions when modifying invoices
  IF public.is_restaurant_staff(NEW.restaurant_id)
    AND NOT public.is_restaurant_owner(NEW.restaurant_id)
    AND NOT public.is_super_admin() THEN
    SELECT COALESCE(require_owner_approval_before_issue, false)
    INTO v_require_approval
    FROM public.business_gst_settings
    WHERE restaurant_id = NEW.restaurant_id;

    IF OLD.invoice_status IN ('issued', 'corrected_by_note', 'cancelled') THEN
      -- Staff may only update payment collection fields if invoice is issued
      IF NEW.invoice_status IS DISTINCT FROM OLD.invoice_status
        OR NEW.subtotal_paise IS DISTINCT FROM OLD.subtotal_paise
        OR NEW.grand_total_paise IS DISTINCT FROM OLD.grand_total_paise
        OR NEW.invoice_number IS DISTINCT FROM OLD.invoice_number
      THEN
        RAISE EXCEPTION 'Staff cannot modify finalized GST invoice figures or numbers.';
      END IF;
      RETURN NEW;
    END IF;

    IF NEW.invoice_status = 'issued' AND v_require_approval = true THEN
      RAISE EXCEPTION 'Owner approval is required before issuing invoices at this property.';
    END IF;
  END IF;

  -- Issued invoices cannot have monetary lines, seller info, tax totals, or invoice number silently changed
  IF OLD.invoice_status IN ('issued', 'corrected_by_note', 'cancelled') AND OLD.is_sample = false THEN
    IF NEW.invoice_number IS DISTINCT FROM OLD.invoice_number
      OR NEW.invoice_type IS DISTINCT FROM OLD.invoice_type
      OR NEW.invoice_date IS DISTINCT FROM OLD.invoice_date
      OR NEW.financial_year IS DISTINCT FROM OLD.financial_year
      OR NEW.subtotal_paise IS DISTINCT FROM OLD.subtotal_paise
      OR NEW.discount_paise IS DISTINCT FROM OLD.discount_paise
      OR NEW.taxable_value_paise IS DISTINCT FROM OLD.taxable_value_paise
      OR NEW.cgst_paise IS DISTINCT FROM OLD.cgst_paise
      OR NEW.sgst_paise IS DISTINCT FROM OLD.sgst_paise
      OR NEW.igst_paise IS DISTINCT FROM OLD.igst_paise
      OR NEW.service_charge_paise IS DISTINCT FROM OLD.service_charge_paise
      OR NEW.table_charge_paise IS DISTINCT FROM OLD.table_charge_paise
      OR NEW.table_gst_paise IS DISTINCT FROM OLD.table_gst_paise
      OR NEW.grand_total_paise IS DISTINCT FROM OLD.grand_total_paise
      OR NEW.seller_legal_name IS DISTINCT FROM OLD.seller_legal_name
      OR NEW.seller_gstin IS DISTINCT FROM OLD.seller_gstin
    THEN
      RAISE EXCEPTION 'Issued GST invoice (%) amounts, GSTIN, and numbers are immutable. Create a Credit Note or Debit Note.', OLD.invoice_number;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_gst_invoice_write ON public.gst_invoices;
CREATE TRIGGER trg_protect_gst_invoice_write
  BEFORE UPDATE OR DELETE ON public.gst_invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_gst_invoice_write();

CREATE OR REPLACE FUNCTION public.protect_issued_invoice_items()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_inv_id uuid := COALESCE(NEW.invoice_id, OLD.invoice_id);
  v_status text;
  v_sample boolean;
BEGIN
  SELECT invoice_status, is_sample INTO v_status, v_sample
  FROM public.gst_invoices
  WHERE id = v_inv_id;

  IF v_sample = false AND v_status IN ('issued', 'corrected_by_note', 'cancelled') THEN
    RAISE EXCEPTION 'Line items of an issued GST invoice cannot be altered.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_issued_invoice_items ON public.gst_invoice_items;
CREATE TRIGGER trg_protect_issued_invoice_items
  BEFORE INSERT OR UPDATE OR DELETE ON public.gst_invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_issued_invoice_items();

-- 12) Atomic Server-Side Finalization & Ledger Posting RPC
CREATE OR REPLACE FUNCTION public.finalize_gst_invoice(
  p_invoice_id uuid,
  p_buyer_gstin text DEFAULT NULL
)
RETURNS public.gst_invoices
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_inv public.gst_invoices;
  v_cfg public.business_gst_settings;
  v_seq integer;
  v_fy_short text;
  v_prefix text;
  v_new_number text;
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to finalize an invoice.';
  END IF;

  SELECT * INTO v_inv FROM public.gst_invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice not found.';
  END IF;

  IF v_inv.invoice_status IN ('issued', 'corrected_by_note', 'cancelled') THEN
    RETURN v_inv;
  END IF;

  -- Lock business GST settings row atomically to prevent concurrent sequence gaps
  SELECT * INTO v_cfg
  FROM public.business_gst_settings
  WHERE restaurant_id = v_inv.restaurant_id
  FOR UPDATE;

  IF NOT (
    public.is_super_admin()
    OR public.is_restaurant_owner(v_inv.restaurant_id)
    OR (public.is_restaurant_staff(v_inv.restaurant_id) AND COALESCE(v_cfg.require_owner_approval_before_issue, false) = false)
  ) THEN
    RAISE EXCEPTION 'Insufficient permissions to finalize invoice for this business.';
  END IF;

  v_role := COALESCE((SELECT role::text FROM public.profiles WHERE id = v_uid), 'authenticated');

  IF FOUND THEN
    v_seq := v_cfg.next_invoice_seq;
    v_prefix := COALESCE(NULLIF(trim(v_cfg.invoice_prefix), ''), 'RST');
    v_fy_short := COALESCE(NULLIF(trim(v_cfg.financial_year), ''), '2026-27');
    UPDATE public.business_gst_settings
    SET next_invoice_seq = v_seq + 1, updated_at = now()
    WHERE restaurant_id = v_inv.restaurant_id;
  ELSE
    v_seq := 1;
    v_prefix := 'RST';
    v_fy_short := '2026-27';
  END IF;

  v_new_number := upper(v_prefix) || '/' || v_fy_short || '/' || lpad(v_seq::text, 4, '0');

  PERFORM set_config('restora.internal_invoice_finalize', 'on', true);
  UPDATE public.gst_invoices
  SET
    invoice_number = v_new_number,
    invoice_status = 'issued',
    approved_by = v_uid,
    buyer_gstin = COALESCE(NULLIF(trim(p_buyer_gstin), ''), buyer_gstin),
    finalized_at = now(),
    updated_at = now()
  WHERE id = p_invoice_id
  RETURNING * INTO v_inv;
  PERFORM set_config('restora.internal_invoice_finalize', 'off', true);

  -- Post balanced double-entry accounting rows (taxable_value_paise & cgst/sgst/igst include all lines incl. table charges)
  INSERT INTO public.accounting_ledger_entries
    (restaurant_id, entry_date, voucher_ref, voucher_type, book, account_name, party_name, party_id, invoice_id, debit_paise, credit_paise, description, is_sample, created_by)
  VALUES
    (v_inv.restaurant_id, v_inv.invoice_date, v_new_number, 'sales', 'customer_ledger', 'Accounts Receivable', v_inv.buyer_name, v_inv.customer_profile_id, v_inv.id, v_inv.grand_total_paise, 0, 'Finalized GST Invoice ' || v_new_number, v_inv.is_sample, v_uid),
    (v_inv.restaurant_id, v_inv.invoice_date, v_new_number, 'sales', 'sales_register', 'Hospitality Sales', v_inv.buyer_name, v_inv.customer_profile_id, v_inv.id, 0, GREATEST(0, v_inv.taxable_value_paise + v_inv.service_charge_paise), 'Taxable hospitality supply ' || v_new_number, v_inv.is_sample, v_uid);

  IF v_inv.round_off_paise > 0 THEN
    INSERT INTO public.accounting_ledger_entries
      (restaurant_id, entry_date, voucher_ref, voucher_type, book, account_name, party_name, invoice_id, debit_paise, credit_paise, description, is_sample, created_by)
    VALUES
      (v_inv.restaurant_id, v_inv.invoice_date, v_new_number, 'sales', 'sales_register', 'Round Off Adjustment', v_inv.buyer_name, v_inv.id, 0, v_inv.round_off_paise, 'Invoice round-off (+) ' || v_new_number, v_inv.is_sample, v_uid);
  ELSIF v_inv.round_off_paise < 0 THEN
    INSERT INTO public.accounting_ledger_entries
      (restaurant_id, entry_date, voucher_ref, voucher_type, book, account_name, party_name, invoice_id, debit_paise, credit_paise, description, is_sample, created_by)
    VALUES
      (v_inv.restaurant_id, v_inv.invoice_date, v_new_number, 'sales', 'sales_register', 'Round Off Adjustment', v_inv.buyer_name, v_inv.id, abs(v_inv.round_off_paise), 0, 'Invoice round-off (-) ' || v_new_number, v_inv.is_sample, v_uid);
  END IF;

  IF (v_inv.cgst_paise + v_inv.sgst_paise + v_inv.igst_paise) > 0 THEN
    INSERT INTO public.accounting_ledger_entries
      (restaurant_id, entry_date, voucher_ref, voucher_type, book, account_name, party_name, invoice_id, debit_paise, credit_paise, description, is_sample, created_by)
    VALUES
      (v_inv.restaurant_id, v_inv.invoice_date, v_new_number, 'sales', 'gst_liability', 'Output GST Payable', v_inv.buyer_name, v_inv.id, 0, v_inv.cgst_paise + v_inv.sgst_paise + v_inv.igst_paise, 'GST collected on ' || v_new_number, v_inv.is_sample, v_uid);
  END IF;

  INSERT INTO public.invoice_audit_events
    (restaurant_id, invoice_id, actor_user_id, actor_role, action, previous_value, new_value, reason)
  VALUES
    (v_inv.restaurant_id, v_inv.id, v_uid, v_role, 'invoice.finalized', jsonb_build_object('status', 'approved_or_draft'), jsonb_build_object('invoice_number', v_new_number, 'grand_total_paise', v_inv.grand_total_paise), 'Atomic backend invoice finalization');

  RETURN v_inv;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_gst_invoice(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finalize_gst_invoice(uuid, text) TO authenticated;

-- 13) Enable Realtime publication on GST & Accounting tables
DO $$
DECLARE
  t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY[
      'business_gst_settings',
      'gst_invoices',
      'gst_invoice_items',
      'business_expenses',
      'accounting_ledger_entries'
    ]
    LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      EXCEPTION WHEN duplicate_object THEN
        NULL;
      END;
    END LOOP;
  END IF;
END;
$$;
