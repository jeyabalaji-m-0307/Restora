-- ============================================================================
-- Migration 019: Seed Manifest & Additional Realtime Publication Tables
-- Tracks demo vs admin_starter vs adopted_admin origin without altering business table constraints.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.seed_manifest (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id text NOT NULL,
  seed_origin text NOT NULL CHECK (seed_origin IN ('demo', 'admin_starter', 'adopted_admin')),
  batch_key text NOT NULL DEFAULT 'restora-initial-5x',
  description text,
  adopted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  adopted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT seed_manifest_table_record_unique UNIQUE (table_name, record_id)
);

CREATE INDEX IF NOT EXISTS idx_seed_manifest_adopted_by ON public.seed_manifest (adopted_by);
CREATE INDEX IF NOT EXISTS idx_seed_manifest_table_origin ON public.seed_manifest (table_name, seed_origin);

ALTER TABLE public.seed_manifest ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "seed_manifest_select_operators" ON public.seed_manifest;
CREATE POLICY "seed_manifest_select_operators"
ON public.seed_manifest
FOR SELECT
TO authenticated
USING (
  public.is_super_admin()
  OR EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role IN ('restaurant_owner', 'restaurant_staff')
      AND p.is_active = true
  )
);

DROP POLICY IF EXISTS "seed_manifest_manage_admin" ON public.seed_manifest;
CREATE POLICY "seed_manifest_manage_admin"
ON public.seed_manifest
FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DO $$
DECLARE
  v_table text;
  v_extra text[] := ARRAY['customers', 'seed_manifest'];
BEGIN
  FOREACH v_table IN ARRAY v_extra LOOP
    EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL', v_table);
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END $$;
