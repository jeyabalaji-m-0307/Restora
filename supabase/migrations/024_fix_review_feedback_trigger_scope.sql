-- Migration 024: Allow internal review_feedback trigger to update summary counts cleanly under strict RLS
CREATE OR REPLACE FUNCTION public.enforce_review_update_scope()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF (current_user IN ('postgres', 'supabase_admin') AND current_setting('restora.internal_review_sync', true) = 'on')
    OR v_uid IS NULL
    OR public.is_super_admin() THEN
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

  PERFORM set_config('restora.internal_review_sync', 'on', true);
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
  PERFORM set_config('restora.internal_review_sync', 'off', true);

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM anon;
REVOKE EXECUTE ON FUNCTION public.sync_review_feedback_counts() FROM authenticated;
