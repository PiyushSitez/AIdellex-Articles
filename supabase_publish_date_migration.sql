-- ============================================================================
-- Aidellex: Article Publish Date & Time Migration (Chronological Sorting)
-- Run this SQL in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Add published_at timestamp column (no default yet so existing rows start NULL for accurate backfill)
ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE;

-- Ensure human-readable publish_date column exists
ALTER TABLE public.articles
ADD COLUMN IF NOT EXISTS publish_date VARCHAR(100);

-- 2. Safely backfill published_at for existing articles using publish_date (if valid) or created_at
DO $$
DECLARE
  rec RECORD;
  parsed_ts TIMESTAMP WITH TIME ZONE;
BEGIN
  FOR rec IN
    SELECT id, publish_date, created_at
    FROM public.articles
    WHERE published_at IS NULL
  LOOP
    parsed_ts := NULL;

    IF rec.publish_date IS NOT NULL AND trim(rec.publish_date) <> '' THEN
      BEGIN
        parsed_ts := trim(rec.publish_date)::timestamptz;
      EXCEPTION WHEN OTHERS THEN
        parsed_ts := NULL;
      END;
    END IF;

    UPDATE public.articles
    SET published_at = COALESCE(parsed_ts, rec.created_at, timezone('utc'::text, now()))
    WHERE id = rec.id;
  END LOOP;
END $$;

-- 3. Set default for all future inserts when published_at is omitted
ALTER TABLE public.articles
ALTER COLUMN published_at SET DEFAULT timezone('utc'::text, now());

-- 4. Index for fast chronological sorting (newest publish date & time first)
CREATE INDEX IF NOT EXISTS idx_articles_published_at_desc
ON public.articles (published_at DESC NULLS LAST, created_at DESC);
