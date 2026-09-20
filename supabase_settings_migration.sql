-- =========================================================================
-- AIDELLEX PUBLIC AI ASSISTANT ENABLE / DISABLE DYNAMIC CONFIGURATION
-- Paste this entire block inside: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =========================================================================

-- 1. Create the platform settings table with key-value capabilities
CREATE TABLE IF NOT EXISTS public.platform_settings (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Populate default visibility so that the AI Assistant is VISIBLE by default ('true')
INSERT INTO public.platform_settings (key, value)
VALUES ('ai_assistant_visible', 'true'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = 'true'::jsonb;

-- 3. Enable Row Level Security (RLS) for complete integrity
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- 4. Set up permissive security policies to verify and write changes seamlessly
DROP POLICY IF EXISTS "Enable public select for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable public select for platform_settings"
ON public.platform_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable public insert for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable public insert for platform_settings"
ON public.platform_settings FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Enable public update for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable public update for platform_settings"
ON public.platform_settings FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable public delete for platform_settings" ON public.platform_settings;
CREATE POLICY "Enable public delete for platform_settings"
ON public.platform_settings FOR DELETE USING (true);

-- =========================================================================
-- SQL SETUP COMPLETED. YOUR TABLE public.platform_settings IS READY!
-- =========================================================================
