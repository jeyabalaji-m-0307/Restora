ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'accepted';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'kot_sent';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'completed';
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'rejected';
