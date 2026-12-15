-- ============================================================================
-- RESTORA Migration 007: Security Hardening (RPC & Trigger Privileges)
-- ============================================================================

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refresh_restaurant_rating() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.create_reservation(uuid, uuid, date, time, integer, text, text, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_reservation(uuid, uuid, date, time, integer, text, text, text, text, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.modify_reservation(uuid, date, time, integer, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.modify_reservation(uuid, date, time, integer, uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_reservation(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_reservation(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.generate_table_qr_token(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_table_qr_token(uuid) TO authenticated;
