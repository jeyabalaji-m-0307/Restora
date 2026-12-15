-- ============================================================================
-- RESTORA Migration 008: Covering Foreign Key Performance Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_orders_customer_profile ON public.orders(customer_profile_id);
CREATE INDEX IF NOT EXISTS idx_reservations_customer_record ON public.reservations(customer_record_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_approved_by ON public.restaurants(approved_by);
CREATE INDEX IF NOT EXISTS idx_reviews_reservation ON public.reviews(reservation_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_table ON public.service_requests(table_id);
