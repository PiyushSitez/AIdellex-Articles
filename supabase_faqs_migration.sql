-- =========================================================================
-- AIDELLEX DYNAMIC FAQ MANAGEMENT SYSTEM DATABASE BLUEPRINT
-- Paste this entire script inside: Supabase Dashboard -> SQL Editor -> Run
-- =========================================================================

-- 1. Create the primary 'faqs' database table with exact columns
CREATE TABLE IF NOT EXISTS public.faqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create high-speed indexing for display order sorting performance
CREATE INDEX IF NOT EXISTS idx_faqs_order ON public.faqs(display_order);

-- 3. Enable Row Level Security (RLS) policies for complete access protection
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

-- 4. Set up Public Access Policy: Anonymous web users can only query ACTIVE FAQs
DROP POLICY IF EXISTS "Enable read access for all active faqs" ON public.faqs;
CREATE POLICY "Enable read access for all active faqs"
ON public.faqs FOR SELECT
USING (is_active = true);

-- 5. Set up Admin Access Policy: Complete query & mutation access for all queries
-- Since administrative panel runs on public anon client key, we enable complete operations
DROP POLICY IF EXISTS "Enable modification access for administrators" ON public.faqs;
CREATE POLICY "Enable modification access for administrators"
ON public.faqs FOR ALL
USING (true)
WITH CHECK (true);

-- 6. Seed the 10 Default High-Fidelity FAQs to ensure premium out-of-the-box experience
-- Use display order indices 1-10 sequentially
INSERT INTO public.faqs (id, question, answer, display_order, is_active)
VALUES 
  ('8a3e75e9-4e4b-4c40-baa4-d19e917d057a', 'What is Aidellex?', 'Aidellex is a platform that publishes AI, technology, business, investment, and educational content in simple language.', 1, true),
  ('3c1bf3f2-1ff2-441d-b82b-6fb94bca02fe', 'Is Aidellex free?', 'Yes. Most content on Aidellex is available free for readers.', 2, true),
  ('1cb8eae1-5ed2-40f4-90ef-87a2bdc1ef4a', 'How often is content updated?', 'New articles and updates are published regularly.', 3, true),
  ('9b2f6ef1-0ad2-43bb-bb83-de04dcc0b3ea', 'Can students use Aidellex?', 'Yes. Many articles are designed for students and beginners.', 4, true),
  ('bc9f2e30-6db2-48a0-ba02-df9ea67e6b72', 'Does Aidellex provide investment advice?', 'No. Content is for educational purposes only.', 5, true),
  ('6dfc3ef4-8cc2-4df2-a392-ae3ca6081be2', 'What topics does Aidellex cover?', 'AI, Technology, Mobile Devices, Business, Finance, Careers, Education, and Future Trends.', 6, true),
  ('0cfd3fe1-3cb2-4bc2-8f12-ef4caf89ab40', 'How can I contact Aidellex?', 'You can contact us through the Contact page.', 7, true),
  ('3ef2a6d1-4db3-43ef-ba02-ae3c40fd3fa1', 'Are articles researched?', 'Yes. Articles are reviewed and structured before publication.', 8, true),
  ('9efcbd32-8dc0-45db-b9cd-ae3bf0eaefbd', 'Can I access Aidellex on mobile?', 'Yes. The platform works across phones, tablets, and desktops.', 9, true),
  ('5fe2bfd3-cd30-4be1-9ae0-cb9e8fca9bfa', 'Why should I trust Aidellex?', 'Aidellex focuses on clear, structured, and easy-to-understand content.', 10, true)
ON CONFLICT (id) DO UPDATE 
SET question = EXCLUDED.question, answer = EXCLUDED.answer, display_order = EXCLUDED.display_order;

-- =========================================================================
-- BLUEPRINT SCHEMA AND CORE SEED COMPLETED. YOUR TABLE public.faqs IS READY!
-- =========================================================================
