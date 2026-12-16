-- ============================================================================
-- Aidellex: Article Images Storage Bucket & RLS Policies
-- Non-destructive migration: inspects first, never overwrites existing bucket
-- settings, and never drops existing Storage policies.
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- STEP 1: Inspect existing bucket settings & Storage policies BEFORE changing anything
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('article-images', 'author-images');

SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;

-- STEP 2: Create 'article-images' ONLY if it does not already exist
-- (Preserves existing bucket configuration if you already customized limits/MIME types)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'article-images'
  ) THEN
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
    );
  END IF;
END $$;

-- STEP 3: Public Read Access (for published article images inside 'article-images')
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Article Images Public Read'
  ) THEN
    CREATE POLICY "Article Images Public Read"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'article-images');
  END IF;
END $$;

-- STEP 4: Upload Access (INSERT) for 'article-images' on valid raster image paths
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Article Images Upload Access'
  ) THEN
    CREATE POLICY "Article Images Upload Access"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
      bucket_id = 'article-images'
      AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'avif', 'gif')
      AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
    );
  END IF;
END $$;
