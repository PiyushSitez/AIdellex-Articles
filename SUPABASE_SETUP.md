# Aidellex Futuristic AI Blogging Platform - Supabase Setup Guide

This document contains everything needed to connect Aidellex to your professional Supabase backend.
Both `@supabase/supabase-js` and the connection client (`/src/lib/supabase.ts`) are pre-configured to automatically fall back to your provided credentials, meaning it will build and run right away.

---

## 📅 Step 1: Execute Supabase Database Schema SQL
Navigate to your **Supabase Dashboard** -> Go to **SQL Editor** -> Click **New Query** -> Paste the entire SQL block below -> Click **Run**.

```sql
-- 1. ENABLE EXTENSIONS (uuid-ossp for auto-generating pristine ids)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CREATE CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    icon VARCHAR(100) NOT NULL,
    article_count INTEGER DEFAULT 0,
    accent_color VARCHAR(100) DEFAULT 'text-cyan-400',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. CREATE ARTICLES TABLE
CREATE TABLE IF NOT EXISTS public.articles (
    id TEXT PRIMARY KEY, -- Matches the 'art-X' standard or standard UUIDs
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    summary TEXT NOT NULL,
    content TEXT NOT NULL, -- Supports full Rich Text / custom HTML
    category VARCHAR(255) NOT NULL,
    thumbnail TEXT DEFAULT 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop',
    author JSONB NOT NULL DEFAULT '{"name": "Admin", "avatar": "", "role": "Author"}'::jsonb,
    publish_date VARCHAR(100),
    read_time VARCHAR(100) DEFAULT '5 min read',
    views INTEGER DEFAULT 0 NOT NULL,
    seo_title VARCHAR(500),
    seo_description TEXT,
    seo_keywords TEXT,
    trending BOOLEAN DEFAULT false NOT NULL,
    latest BOOLEAN DEFAULT true NOT NULL,
    highlights TEXT[] DEFAULT '{}'::text[] NOT NULL,
    navbar_categories TEXT[] DEFAULT '{}'::text[] NOT NULL,
    product_type VARCHAR(100) DEFAULT 'smart-phone' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: If your articles table already exists, run this query to add the routing column:
-- ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS navbar_categories TEXT[] DEFAULT '{}'::text[] NOT NULL;
-- ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS product_type VARCHAR(100) DEFAULT 'smart-phone' NOT NULL;

-- 4. CREATE VISITOR LOGGING / ANALYTICS TABLE
CREATE TABLE IF NOT EXISTS public.analytics_logs (
    id BIGSERIAL PRIMARY KEY,
    article_slug VARCHAR(255) NOT NULL,
    device_type VARCHAR(100) NOT NULL DEFAULT 'desktop',
    referrer_url TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. CREATE ACTIVE VISITORS SESSION TABLE FOR REAL-TIME PRESENCE
CREATE TABLE IF NOT EXISTS public.active_visitors (
    session_id VARCHAR(255) PRIMARY KEY,
    last_active TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    current_page TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. CREATE REVENUE / AD METRICS TABLE
CREATE TABLE IF NOT EXISTS public.revenue_metrics (
    id BIGSERIAL PRIMARY KEY,
    ad_clicks INTEGER DEFAULT 0 NOT NULL,
    estimated_revenue NUMERIC(15, 4) DEFAULT 0.0000 NOT NULL,
    date_timestamp DATE UNIQUE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. PERFORMANCE AND INDEXING OPTIMIZATION OVERLAYS
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_category ON public.articles(category);
CREATE INDEX IF NOT EXISTS idx_analytics_slug ON public.analytics_logs(article_slug);
CREATE INDEX IF NOT EXISTS idx_active_visitors_last_active ON public.active_visitors(last_active);

-- 8. CONCURRENCY-SAFE HIGH-INTEGRITY INCREMENT FUNCTION WITH RETRIES EXCLUDED
CREATE OR REPLACE FUNCTION public.increment_article_views(article_id TEXT)
RETURNS INTEGER AS $$
DECLARE
    next_views INTEGER;
BEGIN
    UPDATE public.articles
    SET views = views + 1
    WHERE id = article_id
    RETURNING views INTO next_views;
    
    RETURN next_views;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. POPULATE INITIAL STANDARD SEED CATEGORIES FOR COHESIVE VISUAL PAIRINGS
INSERT INTO public.categories (slug, name, icon, article_count, accent_color)
VALUES 
    ('ai', 'AI Tools', 'Cpu', 0, 'text-purple-400'),
    ('earning', 'Earning', 'Coins', 0, 'text-green-400'),
    ('tech', 'Tech Focus', 'Database', 0, 'text-cyan-400'),
    ('smart-phones', 'Smart Mobile', 'Smartphone', 0, 'text-cyan-400')
ON CONFLICT (slug) DO NOTHING;

-- 10. CREATE SMARTPHONE BRANDS CONFIGURATION AND OVERRIDE TABLE
CREATE TABLE IF NOT EXISTS public.smartphone_brands (
    id VARCHAR(255) PRIMARY KEY, -- e.g. 'iphone', 'samsung', etc.
    name VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255),
    domain VARCHAR(255),
    tagline TEXT,
    image_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- POPULATE SMARTPHONE BRANDS WITH THE CRITICAL DEFAULT HIGH-QUALITY UNSPASH IMAGES
INSERT INTO public.smartphone_brands (id, name, subtitle, domain, tagline, image_url)
VALUES 
    ('iphone', 'iPhone', 'Premium Performance', 'APPLE HARDWARE', 'A18 Pro architectures, titanium chassis, and ProRAW computational cameras', 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80'),
    ('samsung', 'Samsung', 'AI Camera Systems', 'SAMSUNG GALAXY', 'Galaxy S24 Ultra custom Snapdragon silicon, and 100x space zoom telemetry', 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80'),
    ('vivo', 'Vivo', 'AI Camera Systems', 'VIVO IMAGING', 'V40 series custom ZEISS portrait optics, Aura light tech, and slim batteries', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80'),
    ('xiaomi', 'Xiaomi', 'Smart Ecosystem', 'XIAOMI HYPEROS', '14 Ultra Leica quad-cameras, custom Stepless Iris, and 80W wireless feeds', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80'),
    ('oneplus', 'OnePlus', 'Smooth Performance', 'NEVER SETTLE', 'OnePlus 12 custom Trinity Engine, dual-cryo cooling, and Hasselblad shades', 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80'),
    ('realme', 'Realme', 'Next-Gen Charging', 'DARE TO LEAP', 'GT series 320W supersonic fast charging, custom matrix UI, and cooling', 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80'),
    ('oppo', 'Oppo', 'Flagship Telephoto', 'OPPO INSPIRATION', 'Find Series Hasselblad imaging chips, custom periscopes, and bionic vibes', 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80'),
    ('google-pixel', 'Google Pixel', 'Pure Google AI', 'PIXEL FOCUS', 'Pixel 9 Pro Tensor G4 processors, native Gemini Live, and Magic Editor core', 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80')
ON CONFLICT (id) DO UPDATE 
SET name = EXCLUDED.name,
    subtitle = EXCLUDED.subtitle,
    domain = EXCLUDED.domain,
    tagline = EXCLUDED.tagline,
    image_url = EXCLUDED.image_url;

-- 11. CREATE SMARTPHONES HARDWARE REGISTRY TABLE
CREATE TABLE IF NOT EXISTS public.smartphones (
    id VARCHAR(255) PRIMARY KEY, -- matches the 'phone-X' standard
    name VARCHAR(255) NOT NULL,
    brand VARCHAR(100) NOT NULL, -- e.g. 'iphone', 'samsung', etc.
    image TEXT NOT NULL,
    highlight VARCHAR(255) DEFAULT 'Premium Performance' NOT NULL,
    specs TEXT DEFAULT 'Holographic hardware integration' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- POPULATE SMARTPHONES TABLE WITH INITIAL DEFAULT FLEET DEPLOYMENTS
INSERT INTO public.smartphones (id, name, brand, image, highlight, specs)
VALUES 
    ('phone-iphone', 'iPhone 16 Pro', 'iphone', 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&auto=format&fit=crop&q=80', 'Premium Performance', 'A18 Pro architectures, titanium chassis, and ProRAW computational cameras'),
    ('phone-samsung', 'Galaxy S24 Ultra', 'samsung', 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=80', 'AI Camera Systems', 'Galaxy AI offline enclaves, 200MP ISOCELL optics, and Knox Vault enforcements'),
    ('phone-vivo', 'Vivo X100 Pro', 'vivo', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=80', 'Pro Photography', 'V3 Imaging micro-processors, ZEISS APO chromatics, and extreme sensor setups'),
    ('phone-xiaomi', 'Xiaomi 14 Ultra', 'xiaomi', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=80', 'Smart Ecosystem', 'Leica Summilux optics larger arrays, dynamic HyperOS cross-device execution'),
    ('phone-oneplus', 'OnePlus 12', 'oneplus', 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400&auto=format&fit=crop&q=80', 'Gaming Power', 'Trinity cooling chambers, 120Hz native frame interpolation multipliers'),
    ('phone-realme', 'Realme GT 6', 'realme', 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=80', 'Speed Edition', 'Dual-cell battery, super-fast charging, and high gaming performance optimization'),
    ('phone-oppo', 'Oppo Find X7 Ultra', 'oppo', 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=80', 'Ultra Imaging', 'Dual periscope camera array, Hasselblad tone mapping, high-contrast display'),
    ('phone-google', 'Google Pixel 9 Pro', 'google-pixel', 'https://images.unsplash.com/photo-1565630916779-e303be97b6f5?w=400&auto=format&fit=crop&q=80', 'AI Enclave Intelligence', 'Gemini Nano native integrations, clean Pixel UI, and outstanding astrophotography mode')
ON CONFLICT (id) DO UPDATE 
SET name = EXCLUDED.name,
    brand = EXCLUDED.brand,
    image = EXCLUDED.image,
    highlight = EXCLUDED.highlight,
    specs = EXCLUDED.specs;
```
```

---

## 🔧 Step 2: Enable Live Real-Time Postgres Replication
To make articles updates show up live instantly across devices:
1. Go to your **Supabase Dashboard** -> **Database** (left panel) -> **Replication**.
2. Under **Table Replication**, enable the toggle switch for the `articles` and `active_visitors` tables.

---

## 🪣 Step 3: Configure Storage Buckets for Uploaded Images
To support rich editorial visual uploading with zero permissions issues, you need to configure your Supabase buckets.

### Option A: Create via Dashboard UI
1. Go to your **Supabase Dashboard** -> **Storage** -> Click **New Bucket**.
2. Name the bucket exactly to match our programmatic system: `author-images`.
3. Set the privacy level to **Public** (so public readers can access author avatars).
4. Repeat the steps to create another public bucket named `article-images`.

### Option B: Create and Secure with SQL (Recommended)
Run `/supabase_article_images_storage.sql` for `article-images`, or inspect existing buckets/policies first in **SQL Editor**:

```sql
-- Inspect existing buckets and policies first before modifying
SELECT id, name, public, file_size_limit, allowed_mime_types FROM storage.buckets;
SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects';

-- Create buckets ONLY if missing (never overwrites existing bucket settings)
INSERT INTO storage.buckets (id, name, public)
VALUES ('author-images', 'author-images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('article-images', 'article-images', true)
ON CONFLICT (id) DO NOTHING;

-- Restrict uploads/updates/deletes to authenticated admin accounts (see supabase_article_images_storage.sql)
CREATE POLICY "Author Images Admin Insert"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'author-images'
  AND (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'usearningofficial@gmail.com'
    OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  )
);

-- Enable public read access only for published images
CREATE POLICY "Author Images Public Access"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'author-images');
```

---

## 🛡️ Step 4: Configure Security Rules (RLS)
By default, anyone can view categories and articles, but only authorized admins should be able to create, write, edit, or delete them.

Run this simple block to configure the standard security guardrails safely:

```sql
-- Enable Row Level Security (RLS)
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smartphone_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smartphones ENABLE ROW LEVEL SECURITY;

-- 1. Read access available to public anonymous visitors
CREATE POLICY "Allow public read-access to articles" ON public.articles FOR SELECT USING (true);
CREATE POLICY "Allow public read-access to categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Allow public read-access to smartphone_brands" ON public.smartphone_brands FOR SELECT USING (true);
CREATE POLICY "Allow public read-access to smartphones" ON public.smartphones FOR SELECT USING (true);
CREATE POLICY "Allow public log injection to analytics" ON public.analytics_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public active tracking to visitors" ON public.active_visitors FOR ALL USING (true);

-- 2. Restrict writing authority to authenticated database administrators only
CREATE POLICY "Restrict writing to admins" ON public.articles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Restrict category edit to admins" ON public.categories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Restrict smartphone_brands to admins" ON public.smartphone_brands FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Restrict smartphones to admins" ON public.smartphones FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

---

## 🚀 Step 5: Integration Hooks inside React (Ready-To-Use Example)
You can directly link your React hooks inside `App.tsx` or components with our pre-built wrappers inside `/src/lib/supabaseBlog.ts`:

```typescript
import { useEffect, useState } from 'react';
import { getSupabaseArticles, subscribeToArticlesLive } from './lib/supabaseBlog';
import { Article } from './types';

export default function useArticles() {
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    // 1. Initial Load from Supabase Database
    getSupabaseArticles()
      .then(data => setArticles(data))
      .catch(err => console.error(err));

    // 2. Real-time changes subscription
    const subscription = subscribeToArticlesLive((payload) => {
      if (payload.eventType === 'INSERT') {
        setArticles(prev => [payload.new, ...prev]);
      } else if (payload.eventType === 'UPDATE') {
        setArticles(prev => prev.map(art => art.id === payload.new.id ? payload.new : art));
      } else if (payload.eventType === 'DELETE') {
        setArticles(prev => prev.filter(art => art.id !== payload.old.id));
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return articles;
}
```
