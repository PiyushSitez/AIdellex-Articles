-- =========================================================================
-- AIDELLEX LOGO & BRANDING SUPABASE CONFIGURATION
-- Paste and Run this in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =========================================================================

-- 1. Ensure platform_settings table exists
CREATE TABLE IF NOT EXISTS public.platform_settings (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Allow public read of platform settings (so anyone can view site logo & configs)
DROP POLICY IF EXISTS "Enable public select for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable public select for platform_settings"
ON public.platform_settings FOR SELECT USING (true);

-- Allow authorized/public upsert for platform settings
DROP POLICY IF EXISTS "Enable upsert for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable upsert for platform_settings"
ON public.platform_settings FOR ALL USING (true) WITH CHECK (true);

-- 2. Create the 'site-assets' public storage bucket for storing logos & branding
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'site-assets',
    'site-assets',
    true,
    5242880, -- 5 MB limit
    ARRAY['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Storage Policies for site-assets bucket
-- Allow anyone to view public assets
DROP POLICY IF EXISTS "Public site-assets access" ON storage.objects;
CREATE POLICY "Public site-assets access"
ON storage.objects FOR SELECT
USING (bucket_id = 'site-assets');

-- Allow inserting images into site-assets
DROP POLICY IF EXISTS "Allow upload to site-assets" ON storage.objects;
CREATE POLICY "Allow upload to site-assets"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'site-assets');

-- Allow updating images in site-assets
DROP POLICY IF EXISTS "Allow update in site-assets" ON storage.objects;
CREATE POLICY "Allow update in site-assets"
ON storage.objects FOR UPDATE
USING (bucket_id = 'site-assets');

-- 4. (Optional) Example: Set your custom logo URL if you already have it:
-- INSERT INTO public.platform_settings (key, value)
-- VALUES ('site_logo_url', '"https://xftdvhmuzylwzdcmrefk.supabase.co/storage/v1/object/public/site-assets/logo.png"'::jsonb)
-- ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- =========================================================================
-- SETUP COMPLETED! You can now upload your logo to the 'site-assets' bucket!
-- =========================================================================
