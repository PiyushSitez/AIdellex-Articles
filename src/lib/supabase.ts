import { createClient, Session, User } from '@supabase/supabase-js';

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

export const AUTHORIZED_ADMIN_EMAIL = 'usearningofficial@gmail.com';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'aidellex_supabase_auth',
  },
});

export interface AdminAuthSnapshot {
  initialized: boolean;
  authenticated: boolean;
  session: Session | null;
  user: User | null;
}

/**
 * Authorizes an admin ONLY from server-managed JWT `app_metadata` or the verified admin email.
 * Never trusts client-writable `user_metadata` or `sessionStorage`.
 */
export function isAuthorizedAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  const appMeta = (user.app_metadata && typeof user.app_metadata === 'object' ? user.app_metadata : {}) as Record<string, any>;
  const appRole = typeof appMeta.role === 'string' ? appMeta.role.trim().toLowerCase() : '';
  const appRoles = Array.isArray(appMeta.roles)
    ? appMeta.roles.map((r) => String(r).trim().toLowerCase())
    : [];
  const emailLower = (user.email || '').trim().toLowerCase();

  return (
    appRole === 'admin' ||
    appRoles.includes('admin') ||
    emailLower === AUTHORIZED_ADMIN_EMAIL
  );
}

let authInitialized = typeof window === 'undefined';
let currentSession: Session | null = null;
let currentUser: User | null = null;
let currentAdminVerified = false;
let verifyNonce = 0;

const authListeners = new Set<() => void>();

function notifyAuthListeners() {
  authListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore individual subscriber errors
    }
  });
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('aidellex-auth-changed'));
    } catch {}
  }
}

function clearInMemoryAuth(markInitialized = true) {
  currentSession = null;
  currentUser = null;
  currentAdminVerified = false;
  if (markInitialized) authInitialized = true;
}

function isSessionExpiringSoon(session: Session | null, bufferSeconds = 60): boolean {
  if (!session?.expires_at) return false;
  return session.expires_at * 1000 <= Date.now() + bufferSeconds * 1000;
}

async function validateAndApplySession(candidate: Session | null): Promise<boolean> {
  const tokenId = ++verifyNonce;

  if (!candidate?.access_token) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    return false;
  }

  let activeSession = candidate;
  if (isSessionExpiringSoon(activeSession, 60)) {
    const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
    if (tokenId !== verifyNonce) return currentAdminVerified;
    if (refreshErr || !refreshed.session?.access_token) {
      clearInMemoryAuth(true);
      notifyAuthListeners();
      return false;
    }
    activeSession = refreshed.session;
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(activeSession.access_token);
  if (tokenId !== verifyNonce) return currentAdminVerified;

  if (userErr || !userData?.user || !isAuthorizedAdminUser(userData.user)) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    return false;
  }

  currentSession = activeSession;
  currentUser = userData.user;
  currentAdminVerified = true;
  authInitialized = true;
  notifyAuthListeners();
  return true;
}

let bootstrapPromise: Promise<AdminAuthSnapshot> | null = null;

function ensureAuthBootstrapped(): Promise<AdminAuthSnapshot> {
  if (typeof window === 'undefined') {
    return Promise.resolve(getAdminAuthSnapshot());
  }
  if (bootstrapPromise) return bootstrapPromise;

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session?.access_token) {
      verifyNonce++;
      clearInMemoryAuth(true);
      notifyAuthListeners();
      return;
    }

    if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
      if (isAuthorizedAdminUser(session.user)) {
        currentSession = session;
        currentUser = session.user;
        currentAdminVerified = true;
        authInitialized = true;
        notifyAuthListeners();
      }
      void validateAndApplySession(session);
    }
  });

  bootstrapPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      await validateAndApplySession(data.session ?? null);
    } catch {
      clearInMemoryAuth(true);
      notifyAuthListeners();
    }
    return getAdminAuthSnapshot();
  })();

  return bootstrapPromise;
}

if (typeof window !== 'undefined') {
  void ensureAuthBootstrapped();
}

export function getAdminAuthSnapshot(): AdminAuthSnapshot {
  return {
    initialized: authInitialized,
    authenticated: authInitialized && currentAdminVerified && Boolean(currentSession?.access_token),
    session: currentAdminVerified ? currentSession : null,
    user: currentAdminVerified ? currentUser : null,
  };
}

export function subscribeToAdminAuth(listener: () => void): () => void {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

export async function waitForAdminAuthReady(): Promise<AdminAuthSnapshot> {
  return ensureAuthBootstrapped();
}

export function setVerifiedAdminSession(session: Session | null, user?: User | null): boolean {
  const targetUser = user ?? session?.user ?? null;
  if (!session?.access_token || !isAuthorizedAdminUser(targetUser)) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    return false;
  }
  verifyNonce++;
  currentSession = session;
  currentUser = targetUser;
  currentAdminVerified = true;
  authInitialized = true;
  notifyAuthListeners();
  return true;
}

/**
 * Verifies a live, non-expired, server-validated Supabase Auth session for an authorized admin.
 * Automatically refreshes tokens when needed and rejects anonymous or non-admin sessions.
 */
export async function requireAuthorizedAdminSession(): Promise<{ session: Session; user: User }> {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    throw new Error('Could not verify your Supabase admin session. Please sign in again.');
  }

  let activeSession = sessionData?.session ?? null;

  if (!activeSession?.access_token || isSessionExpiringSoon(activeSession, 60)) {
    const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
    if (refreshErr || !refreshed.session?.access_token) {
      clearInMemoryAuth(true);
      notifyAuthListeners();
      throw new Error('Admin authentication required. Please sign in via AdminGuard to upload or modify images.');
    }
    activeSession = refreshed.session;
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(activeSession.access_token);
  if (userErr || !userData?.user) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    throw new Error('Your Supabase admin session expired. Please sign in again.');
  }

  if (!isAuthorizedAdminUser(userData.user)) {
    clearInMemoryAuth(true);
    notifyAuthListeners();
    throw new Error('Access denied: signed-in account does not have authorized admin privileges.');
  }

  currentSession = activeSession;
  currentUser = userData.user;
  currentAdminVerified = true;
  authInitialized = true;
  notifyAuthListeners();

  return { session: activeSession, user: userData.user };
}

export async function signOutAdminSession(): Promise<void> {
  verifyNonce++;
  clearInMemoryAuth(true);
  notifyAuthListeners();
  try {
    await supabase.auth.signOut();
  } catch {
    // Best-effort signOut
  }
}
