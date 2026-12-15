-- ============================================================================
-- RESTORA Migration 004: Supabase Storage Buckets & Policies
-- Run Order: 4 of 6
-- Buckets: restaurant-images, menu-images
-- Convention: upload path must start with "<restaurant_id>/<filename>"
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('restaurant-images', 'restaurant-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('menu-images', 'menu-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for restaurant & menu photography
DROP POLICY IF EXISTS "storage_public_read_restora_images" ON storage.objects;
CREATE POLICY "storage_public_read_restora_images" ON storage.objects
  FOR SELECT USING (bucket_id IN ('restaurant-images', 'menu-images'));

-- Owners and Super Admins can upload/update/delete only inside their restaurant's folder
DROP POLICY IF EXISTS "storage_owner_insert_restora_images" ON storage.objects;
CREATE POLICY "storage_owner_insert_restora_images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('restaurant-images', 'menu-images')
    AND (
      public.is_super_admin()
      OR (
        (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
        AND public.is_restaurant_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "storage_owner_update_restora_images" ON storage.objects;
CREATE POLICY "storage_owner_update_restora_images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('restaurant-images', 'menu-images')
    AND (
      public.is_super_admin()
      OR (
        (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
        AND public.is_restaurant_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "storage_owner_delete_restora_images" ON storage.objects;
CREATE POLICY "storage_owner_delete_restora_images" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('restaurant-images', 'menu-images')
    AND (
      public.is_super_admin()
      OR (
        (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
        AND public.is_restaurant_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );
