import { createClient } from '@supabase/supabase-js';

// Deep validation of Supabase URL to extract the clean main domain endpoint if needed
const rawUrl = (import.meta as any).env.VITE_SUPABASE_URL || 'https://xftdvhmuzylwzdcmrefk.supabase.co';
export const supabaseUrl = rawUrl.endsWith('/rest/v1/') || rawUrl.endsWith('/rest/v1')
  ? rawUrl.replace(/\/rest\/v1\/?$/, '') 
  : rawUrl;

export const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdGR2aG11enlsd3pkY21yZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDA0ODUsImV4cCI6MjA5NTIxNjQ4NX0.Zcuyaz6d0BT7htYQZ9DoxwM3JgksNSRhCshW7bm70Ps';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
