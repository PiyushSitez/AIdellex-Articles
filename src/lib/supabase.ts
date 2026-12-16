import { createClient } from '@supabase/supabase-js';

const metaEnv = typeof import.meta !== 'undefined' ? (import.meta as any).env : undefined;

// Deep validation of Supabase URL to extract the clean main domain endpoint if needed
const rawUrl =
  metaEnv?.VITE_SUPABASE_URL ||
  (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : undefined) ||
  'https://xftdvhmuzylwzdcmrefk.supabase.co';

export const supabaseUrl = rawUrl.endsWith('/rest/v1/') || rawUrl.endsWith('/rest/v1')
  ? rawUrl.replace(/\/rest\/v1\/?$/, '')
  : rawUrl;

export const supabaseAnonKey =
  metaEnv?.VITE_SUPABASE_ANON_KEY ||
  (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_ANON_KEY : undefined) ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdGR2aG11enlsd3pkY21yZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDA0ODUsImV4cCI6MjA5NTIxNjQ4NX0.Zcuyaz6d0BT7htYQZ9DoxwM3JgksNSRhCshW7bm70Ps';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
