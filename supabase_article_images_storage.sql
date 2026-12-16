-- ============================================================================
-- Aidellex: Article Images Storage Bucket & Admin-Restricted RLS Policies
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

-- STEP 3: Public Read Access (ONLY for published article images inside 'article-images')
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

-- STEP 4: Restrict Uploads (INSERT) strictly to authenticated admin JWTs
-- Blocks unrestricted anonymous (`anon`) uploads completely.
-- Authorizes admin email OR `app_metadata.role = 'admin'` on valid raster image paths only.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Article Images Admin Insert'
  ) THEN
    CREATE POLICY "Article Images Admin Insert"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'article-images'
      AND (
        lower(coalesce(auth.jwt() ->> 'email', '')) = 'usearningofficial@gmail.com'
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      )
      AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'avif', 'gif')
      AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
    );
  END IF;
END $$;

-- STEP 5: Restrict UPDATE & DELETE strictly to authorized admins & valid bucket paths
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Article Images Admin Update'
  ) THEN
    CREATE POLICY "Article Images Admin Update"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
      bucket_id = 'article-images'
      AND (
        lower(coalesce(auth.jwt() ->> 'email', '')) = 'usearningofficial@gmail.com'
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      )
      AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
    )
    WITH CHECK (
      bucket_id = 'article-images'
      AND (
        lower(coalesce(auth.jwt() ->> 'email', '')) = 'usearningofficial@gmail.com'
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      )
      AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'avif', 'gif')
      AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
    );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Article Images Admin Delete'
  ) THEN
    CREATE POLICY "Article Images Admin Delete"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'article-images'
      AND (
        lower(coalesce(auth.jwt() ->> 'email', '')) = 'usearningofficial@gmail.com'
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      )
      AND name ~ '^(inline\/)?[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)$'
    );
  END IF;
END $$;

-- OPTIONAL AUDIT NOTE:
-- Review the Step 1 `pg_policies` output before removing anything.
-- If an older permissive policy such as "Article Images Upload Access" (allowing `anon` or `public` INSERT)
-- still exists from a prior run, review it first and drop ONLY that verified legacy policy manually:
--   DROP POLICY "Article Images Upload Access" ON storage.objects;
