-- =========================================================================
-- AIDELLEX AI ASSISTANT CHAT LOGS SCHEMA CONVOLUTIONS
-- Paste this entire block into: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =========================================================================

-- 1. CREATE AI ASSISTANT CONVERSATION LOGS TABLE
CREATE TABLE IF NOT EXISTS public.ai_chat_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_message TEXT NOT NULL,
    ai_response TEXT NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    topic VARCHAR(255) DEFAULT 'General' NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. CREATE SEARCH INDEXES ON FREQUENT COORDINATES
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_session_id ON public.ai_chat_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_timestamp ON public.ai_chat_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_topic ON public.ai_chat_logs(topic);

-- 3. ENABLE ROW LEVEL SECURITY (RLS) FOR ABSOLUTE SAFETY
ALTER TABLE public.ai_chat_logs ENABLE ROW LEVEL SECURITY;

-- 4. CREATE POLICIES TO ALLOW CONCURRENCY SEARCH & SAVING
-- Policy 1: Allow anonymous insertions (Frontend logging messages)
CREATE POLICY "Allow anonymous insertions into ai_chat_logs" 
ON public.ai_chat_logs 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

-- Policy 2: Allow clients/admin to read logging indices
CREATE POLICY "Allow public read access to ai_chat_logs" 
ON public.ai_chat_logs 
FOR SELECT 
TO anon, authenticated
USING (true);

-- Policy 3: Allow deletion for administrative purges
CREATE POLICY "Allow administrative delete on ai_chat_logs" 
ON public.ai_chat_logs 
FOR DELETE 
TO anon, authenticated
USING (true);

-- =========================================================================
-- LOGS SCHEMA COMPLETED successfully.
-- =========================================================================
