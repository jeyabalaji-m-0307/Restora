import { supabase } from '../lib/supabase';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadRestaurantImage(
  bucket: 'restaurant-images' | 'menu-images' | 'hotel-images',
  restaurantId: string,
  file: File
): Promise<{ publicUrl: string | null; error: string | null }> {
  if (!supabase) {
    return { publicUrl: null, error: 'Supabase is not configured.' };
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return { publicUrl: null, error: 'Only JPEG, PNG, and WebP images are supported.' };
  }

  if (file.size > MAX_BYTES) {
    return { publicUrl: null, error: 'Image must be 5 MB or smaller.' };
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const path = `${restaurantId}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (uploadError) {
    return { publicUrl: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}

export async function uploadMenuDocumentOrImage(
  listingKey: string,
  file: File
): Promise<{ publicUrl: string | null; error: string | null }> {
  if (!supabase) {
    return { publicUrl: null, error: 'Supabase is not configured.' };
  }
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
  if (!allowed.has(file.type)) {
    return { publicUrl: null, error: 'Only JPEG, PNG, WebP images or PDF menu files are supported.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { publicUrl: null, error: 'Menu file must be 10 MB or smaller.' };
  }
  const ext =
    file.type === 'application/pdf'
      ? 'pdf'
      : file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
      ? 'webp'
      : 'jpg';
  const path = `menus/${listingKey}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error: uploadError } = await supabase.storage.from('hotel-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (uploadError) {
    return { publicUrl: null, error: uploadError.message };
  }
  const { data } = supabase.storage.from('hotel-images').getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}

export async function uploadUserAvatar(
  userId: string,
  file: File
): Promise<{ publicUrl: string | null; error: string | null }> {
  if (!supabase) {
    return { publicUrl: null, error: 'Supabase is not configured.' };
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return { publicUrl: null, error: 'Only JPEG, PNG, and WebP images are supported.' };
  }
  if (file.size > MAX_BYTES) {
    return { publicUrl: null, error: 'Avatar image must be 5 MB or smaller.' };
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('user-avatars')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return { publicUrl: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from('user-avatars').getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}
