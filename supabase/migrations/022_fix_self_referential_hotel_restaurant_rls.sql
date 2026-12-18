-- Migration 022: Eliminate self-referential SELECT inside hotels & restaurants UPDATE policies
-- Prevents PostgreSQL 42P17 ("infinite recursion detected in policy") when updating hotels or restaurants.

CREATE OR REPLACE FUNCTION public.current_hotel_status(p_hotel_id uuid)
RETURNS public.restaurant_status
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT status
  FROM public.hotels
  WHERE id = p_hotel_id;
$$;

CREATE OR REPLACE FUNCTION public.current_restaurant_status(p_restaurant_id uuid)
RETURNS public.restaurant_status
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT status
  FROM public.restaurants
  WHERE id = p_restaurant_id;
$$;

REVOKE EXECUTE ON FUNCTION public.current_hotel_status(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_restaurant_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_hotel_status(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_restaurant_status(uuid) TO authenticated;

DROP POLICY IF EXISTS hotels_update_owner_or_admin ON public.hotels;
CREATE POLICY hotels_update_owner_or_admin
  ON public.hotels
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      owner_id = (SELECT auth.uid())
      AND status = public.current_hotel_status(id)
    )
  );

DROP POLICY IF EXISTS restaurants_update_owner_or_admin ON public.restaurants;
CREATE POLICY restaurants_update_owner_or_admin
  ON public.restaurants
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR public.is_super_admin()
  )
  WITH CHECK (
    public.is_super_admin()
    OR (
      owner_id = (SELECT auth.uid())
      AND status = public.current_restaurant_status(id)
    )
  );
