-- ============================================================================
-- Aidellex: Ebooks Table, RLS Policies & Storage Bucket Migration
-- Non-destructive & idempotent: safe to re-run without dropping existing data.
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Create public.ebooks table if it does not exist
CREATE TABLE IF NOT EXISTS public.ebooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  cover_url text NOT NULL,
  front_cover_url text,
  pdf_url text NOT NULL,
  file_size bigint,
  page_count integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Safely add optional book front cover column on existing installs
ALTER TABLE public.ebooks
  ADD COLUMN IF NOT EXISTS front_cover_url text;

-- Index for fast newest-first listing
CREATE INDEX IF NOT EXISTS idx_ebooks_created_at_desc
  ON public.ebooks (created_at DESC);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.ebooks ENABLE ROW LEVEL SECURITY;

-- Public Read Access (anyone can browse ebooks on /ebooks)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ebooks'
      AND policyname = 'Ebooks Public Read'
  ) THEN
    CREATE POLICY "Ebooks Public Read"
    ON public.ebooks
    FOR SELECT
    TO public
    USING (true);
  END IF;
END $$;

-- Owner Dashboard Insert Access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ebooks'
      AND policyname = 'Ebooks Insert Access'
  ) THEN
    CREATE POLICY "Ebooks Insert Access"
    ON public.ebooks
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);
  END IF;
END $$;

-- Owner Dashboard Update Access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ebooks'
      AND policyname = 'Ebooks Update Access'
  ) THEN
    CREATE POLICY "Ebooks Update Access"
    ON public.ebooks
    FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);
  END IF;
END $$;

-- Owner Dashboard Delete Access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'ebooks'
      AND policyname = 'Ebooks Delete Access'
  ) THEN
    CREATE POLICY "Ebooks Delete Access"
    ON public.ebooks
    FOR DELETE
    TO anon, authenticated
    USING (true);
  END IF;
END $$;

-- 3. Create 'ebooks' Storage bucket for PDF files & 1:1 cover images (50 MB limit)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'ebooks'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'ebooks',
      'ebooks',
      true,
      52428800,
      ARRAY[
        'application/pdf',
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

-- Storage Public Read Access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Ebooks Storage Public Read'
  ) THEN
    CREATE POLICY "Ebooks Storage Public Read"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'ebooks');
  END IF;
END $$;

-- Storage Upload Access (covers/ images and pdfs/ documents)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Ebooks Storage Upload Access'
  ) THEN
    CREATE POLICY "Ebooks Storage Upload Access"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
      bucket_id = 'ebooks'
      AND name ~ '^(covers\/[0-9]+-[a-z0-9]+\.(jpg|jpeg|png|webp|avif|gif)|pdfs\/[0-9]+-[a-z0-9]+\.pdf)$'
    );
  END IF;
END $$;

-- Storage Delete Access (cleanup when an ebook is deleted from Admin)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Ebooks Storage Delete Access'
  ) THEN
    CREATE POLICY "Ebooks Storage Delete Access"
    ON storage.objects
    FOR DELETE
    TO anon, authenticated
    USING (bucket_id = 'ebooks');
  END IF;
END $$;

-- 4. Verification check
SELECT id, title, cover_url, pdf_url, file_size, page_count, created_at
FROM public.ebooks
ORDER BY created_at DESC
LIMIT 10;
