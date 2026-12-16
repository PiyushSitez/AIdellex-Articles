-- ============================================================================
-- Aidellex: Article Images Storage Bucket & Secure RLS Policies
-- Run this SQL in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Create or update the public 'article-images' storage bucket
--    Enforces 10MB max file size and strict image MIME types only (no HTML/SVG/scripts)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'article-images',
  'article-images',
  true,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Remove old policies if re-running this script cleanly
DROP POLICY IF EXISTS "Article Images Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Article Images Upload Access" ON storage.objects;
DROP POLICY IF EXISTS "Article Images Authenticated Update" ON storage.objects;
DROP POLICY IF EXISTS "Article Images Authenticated Delete" ON storage.objects;

-- 3. Public Read Access: Readers can view images inside published articles
CREATE POLICY "Article Images Public Access"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'article-images');

-- 4. Secure Upload Policy:
--    Allows image uploads ONLY to 'article-images' with valid raster image extensions
--    and collision-free timestamped paths (prevents arbitrary filenames or non-image files).
--    NOTE: Uses `TO anon, authenticated` to match Aidellex's Admin Panel client.
--          If you later enable Supabase Auth login for admins, change `TO anon, authenticated` to `TO authenticated`.
CREATE POLICY "Article Images Upload Access"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'article-images'
  AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'avif', 'gif')
  AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
);

-- 5. Restrict Update/Delete strictly to authenticated Supabase users (blocks anonymous overwrites/deletes)
CREATE POLICY "Article Images Authenticated Update"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'article-images')
WITH CHECK (bucket_id = 'article-images');

CREATE POLICY "Article Images Authenticated Delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'article-images');
