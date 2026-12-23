-- ============================================================================
-- Aidellex: Article Affiliate Section Migration (Safe & Non-Destructive)
-- Paste this entire script in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Add affiliate columns to public.articles (safe if re-run)
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS affiliate_enabled BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS affiliate_image TEXT;

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS affiliate_products JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Optional validation check so affiliate_products is always a JSON array
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'articles_affiliate_products_is_array'
      AND conrelid = 'public.articles'::regclass
  ) THEN
    ALTER TABLE public.articles
      ADD CONSTRAINT articles_affiliate_products_is_array
      CHECK (jsonb_typeof(affiliate_products) = 'array');
  END IF;
END $$;

-- 3. Optional backfill from legacy author JSON fallback (if any article was saved before running this SQL)
DO $$
DECLARE
  rec RECORD;
  author_json JSONB;
  has_enabled BOOLEAN;
  img_val TEXT;
  products_val JSONB;
BEGIN
  FOR rec IN
    SELECT id, author
    FROM public.articles
    WHERE author IS NOT NULL
      AND affiliate_enabled = FALSE
      AND affiliate_image IS NULL
      AND affiliate_products = '[]'::jsonb
  LOOP
    BEGIN
      author_json := CASE
        WHEN jsonb_typeof(to_jsonb(rec.author)) = 'object' THEN to_jsonb(rec.author)
        ELSE trim(rec.author::text)::jsonb
      END;

      has_enabled := COALESCE((author_json->>'affiliateEnabled')::boolean, FALSE);
      img_val := NULLIF(trim(COALESCE(author_json->>'affiliateImage', '')), '');
      products_val := CASE
        WHEN jsonb_typeof(author_json->'affiliateProducts') = 'array'
          THEN author_json->'affiliateProducts'
        ELSE '[]'::jsonb
      END;

      IF has_enabled OR img_val IS NOT NULL OR jsonb_array_length(products_val) > 0 THEN
        UPDATE public.articles
        SET affiliate_enabled = has_enabled,
            affiliate_image = img_val,
            affiliate_products = products_val
        WHERE id = rec.id;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Skip malformed author values safely
      NULL;
    END;
  END LOOP;
END $$;

-- 4. Index for fast lookup of articles with active affiliate boxes
CREATE INDEX IF NOT EXISTS idx_articles_affiliate_enabled
  ON public.articles (affiliate_enabled)
  WHERE affiliate_enabled = TRUE;

-- 5. Verify columns exist
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'articles'
  AND column_name IN ('affiliate_enabled', 'affiliate_image', 'affiliate_products')
ORDER BY column_name;
