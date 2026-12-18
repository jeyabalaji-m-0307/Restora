-- Migration 023: Verified Reviews (Owner Replies, Sub-ratings, Moderation, Helpful/Report Feedback)
-- and Staff Self-Service Attendance Update Hardening
-- Idempotent & backward-compatible with all existing rows.

-- 1) Extend public.reviews for sub-ratings, verified booking tags, owner replies, moderation & feedback counts
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS food_rating smallint CHECK (food_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS service_rating smallint CHECK (service_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS ambience_rating smallint CHECK (ambience_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS booking_code text,
  ADD COLUMN IF NOT EXISTS owner_reply text,
  ADD COLUMN IF NOT EXISTS owner_replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS owner_reply_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'flagged', 'hidden')),
  ADD COLUMN IF NOT EXISTS helpful_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS report_count integer NOT NULL DEFAULT 0;

UPDATE public.reviews
SET
  food_rating = COALESCE(food_rating, rating),
  service_rating = COALESCE(service_rating, rating),
  ambience_rating = COALESCE(ambience_rating, rating),
  moderation_status = CASE WHEN is_visible = false THEN 'hidden' ELSE moderation_status END
WHERE food_rating IS NULL OR service_rating IS NULL OR ambience_rating IS NULL;

-- 2) Update reviews UPDATE RLS policy so restaurant owners can reply on their own venues
DROP POLICY IF EXISTS reviews_update_owner_or_admin ON public.reviews;
CREATE POLICY reviews_update_owner_or_admin
  ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  )
  WITH CHECK (
    customer_profile_id = (SELECT auth.uid())
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  );

-- 3) Column-level enforcement trigger on public.reviews so customers cannot forge replies/moderation
--    and owners cannot alter customer ratings/comments or override Admin visibility
CREATE OR REPLACE FUNCTION public.enforce_review_update_scope()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  -- Restaurant owner (who is not the review author) can ONLY update owner_reply fields
  IF public.is_restaurant_owner(NEW.restaurant_id) AND OLD.customer_profile_id <> v_uid THEN
    IF NEW.restaurant_id IS DISTINCT FROM OLD.restaurant_id
      OR NEW.customer_profile_id IS DISTINCT FROM OLD.customer_profile_id
      OR NEW.reservation_id IS DISTINCT FROM OLD.reservation_id
      OR NEW.author_name IS DISTINCT FROM OLD.author_name
      OR NEW.rating IS DISTINCT FROM OLD.rating
      OR NEW.food_rating IS DISTINCT FROM OLD.food_rating
      OR NEW.service_rating IS DISTINCT FROM OLD.service_rating
      OR NEW.ambience_rating IS DISTINCT FROM OLD.ambience_rating
      OR NEW.comment IS DISTINCT FROM OLD.comment
      OR NEW.is_visible IS DISTINCT FROM OLD.is_visible
      OR NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
      OR NEW.helpful_count IS DISTINCT FROM OLD.helpful_count
      OR NEW.report_count IS DISTINCT FROM OLD.report_count
    THEN
      RAISE EXCEPTION 'Restaurant owners can only update owner_reply metadata on customer reviews.';
    END IF;
    RETURN NEW;
  END IF;

  -- Review author can edit their own review ratings/comment, but not owner_reply or moderation fields
  IF OLD.customer_profile_id = v_uid THEN
    IF NEW.restaurant_id IS DISTINCT FROM OLD.restaurant_id
      OR NEW.customer_profile_id IS DISTINCT FROM OLD.customer_profile_id
      OR NEW.owner_reply IS DISTINCT FROM OLD.owner_reply
      OR NEW.owner_replied_at IS DISTINCT FROM OLD.owner_replied_at
      OR NEW.owner_reply_by IS DISTINCT FROM OLD.owner_reply_by
      OR NEW.is_visible IS DISTINCT FROM OLD.is_visible
      OR NEW.moderation_status IS DISTINCT FROM OLD.moderation_status
      OR NEW.helpful_count IS DISTINCT FROM OLD.helpful_count
      OR NEW.report_count IS DISTINCT FROM OLD.report_count
    THEN
      RAISE EXCEPTION 'Customers can only edit their own review text and ratings.';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Unauthorized review modification attempt.';
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_review_update_scope ON public.reviews;
CREATE TRIGGER trg_enforce_review_update_scope
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_review_update_scope();

-- 4) Deduplicated per-user helpful votes & abuse reports table
CREATE TABLE IF NOT EXISTS public.review_feedback (
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_helpful boolean NOT NULL DEFAULT false,
  report_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (review_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_review_feedback_user ON public.review_feedback (user_id);

ALTER TABLE public.review_feedback ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_feedback TO authenticated;

DROP POLICY IF EXISTS review_feedback_select_own_or_admin ON public.review_feedback;
CREATE POLICY review_feedback_select_own_or_admin
  ON public.review_feedback
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS review_feedback_insert_own ON public.review_feedback;
CREATE POLICY review_feedback_insert_own
  ON public.review_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND user_id = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS review_feedback_update_own ON public.review_feedback;
CREATE POLICY review_feedback_update_own
  ON public.review_feedback
  FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS review_feedback_delete_own ON public.review_feedback;
CREATE POLICY review_feedback_delete_own
  ON public.review_feedback
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.sync_review_feedback_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_review_id uuid := COALESCE(NEW.review_id, OLD.review_id);
  v_helpful integer;
  v_reports integer;
BEGIN
  SELECT
    COUNT(*) FILTER (WHERE is_helpful = true),
    COUNT(*) FILTER (WHERE report_reason IS NOT NULL AND length(trim(report_reason)) > 0)
  INTO v_helpful, v_reports
  FROM public.review_feedback
  WHERE review_id = v_review_id;

  UPDATE public.reviews
  SET
    helpful_count = COALESCE(v_helpful, 0),
    report_count = COALESCE(v_reports, 0),
    moderation_status = CASE
      WHEN COALESCE(v_reports, 0) > 0 AND moderation_status = 'approved' THEN 'flagged'
      ELSE moderation_status
    END,
    updated_at = now()
  WHERE id = v_review_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM authenticated;

DROP TRIGGER IF EXISTS trg_sync_review_feedback_counts ON public.review_feedback;
CREATE TRIGGER trg_sync_review_feedback_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.review_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_review_feedback_counts();

-- 5) Allow restaurant staff to toggle their own attendance_status safely without altering role or permissions
DROP POLICY IF EXISTS restaurant_staff_update_owner_or_admin ON public.restaurant_staff;
CREATE POLICY restaurant_staff_update_owner_or_admin
  ON public.restaurant_staff
  FOR UPDATE
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_super_admin()
  );

CREATE OR REPLACE FUNCTION public.enforce_staff_self_attendance_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL OR public.is_super_admin() OR public.is_restaurant_owner(NEW.restaurant_id) THEN
    RETURN NEW;
  END IF;

  IF OLD.user_id = v_uid THEN
    IF NEW.restaurant_id IS DISTINCT FROM OLD.restaurant_id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.staff_role IS DISTINCT FROM OLD.staff_role
      OR NEW.permissions IS DISTINCT FROM OLD.permissions
      OR NEW.is_active IS DISTINCT FROM OLD.is_active
      OR NEW.display_role IS DISTINCT FROM OLD.display_role
      OR NEW.shift IS DISTINCT FROM OLD.shift
      OR NEW.shift_days IS DISTINCT FROM OLD.shift_days
      OR NEW.assigned_zone IS DISTINCT FROM OLD.assigned_zone
    THEN
      RAISE EXCEPTION 'Staff members can only update their own attendance status.';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Unauthorized staff profile modification.';
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_staff_self_attendance_only ON public.restaurant_staff;
CREATE TRIGGER trg_enforce_staff_self_attendance_only
  BEFORE UPDATE ON public.restaurant_staff
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_staff_self_attendance_only();

-- 6) Add review_feedback to Realtime publication if supabase_realtime exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.review_feedback;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_reviews_owner_reply_by ON public.reviews (owner_reply_by);
