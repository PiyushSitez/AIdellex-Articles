-- ====================================================================
-- AIDELLEX ADVANCED ARTICLE SORTER & PRIORITIZATION DATABASE SCHEMA
-- ====================================================================

-- Ensure uuid-ossp extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TRENDING ARTICLES ORDER TABLE
CREATE TABLE IF NOT EXISTS public.trending_articles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    article_id TEXT NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for rapid homepage loading of trending lists
CREATE INDEX IF NOT EXISTS idx_trending_articles_order ON public.trending_articles(display_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_trending_article_unique ON public.trending_articles(article_id);

-- 2. STANDARD CATEGORY PAGES SORT TABLE
CREATE TABLE IF NOT EXISTS public.category_article_order (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_slug VARCHAR(255) NOT NULL,
    article_id TEXT NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for rapid category filters
CREATE INDEX IF NOT EXISTS idx_category_article_slug_order ON public.category_article_order(category_slug, display_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_category_article_unique ON public.category_article_order(category_slug, article_id);

-- 3. BRAND / MOBILE COMPANIES SPECIAL SYSTEM TABLE
CREATE TABLE IF NOT EXISTS public.company_article_order (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_slug VARCHAR(255) NOT NULL,
    article_id TEXT NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexing for company brands page prioritization
CREATE INDEX IF NOT EXISTS idx_company_article_slug_order ON public.company_article_order(company_slug, display_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_company_article_unique ON public.company_article_order(company_slug, article_id);

-- --------------------------------------------------------------------
-- SECURITY PROTOCOLS & ROW LEVEL SECURITY (RLS) POLICIES
-- --------------------------------------------------------------------

-- Enable Row Level Security (RLS) for absolute protection
ALTER TABLE public.trending_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_article_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_article_order ENABLE ROW LEVEL SECURITY;

-- Dynamic Policy: Allow reading and writing for all clients (anon and authenticated)
CREATE POLICY "Enable public read and write for trending_articles" 
ON public.trending_articles FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Enable public read and write for category_article_order" 
ON public.category_article_order FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Enable public read and write for company_article_order" 
ON public.company_article_order FOR ALL USING (true) WITH CHECK (true);
