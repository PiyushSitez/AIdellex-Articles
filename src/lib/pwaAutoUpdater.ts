const STORAGE_VERSION_KEY = 'aidellex_app_version';
const SESSION_RELOAD_VER_KEY = 'aidellex_auto_reloaded_version';
const SESSION_RELOAD_AT_KEY = 'aidellex_auto_reloaded_at';
const CHECK_INTERVAL_MS = 45_000;
const MIN_CHECK_GAP_MS = 8_000;
const RELOAD_COOLDOWN_MS = 20_000;

let initialized = false;
let isReloading = false;
let activeVersion: string | null = null;
let lastCheckAt = 0;

function isSafeToAutoRefresh(): boolean {
  if (typeof window === 'undefined') return false;
  // Never interrupt the site owner while editing inside the admin panel
  if (window.location.pathname.startsWith('/admin')) return false;
  // Do not reload if the browser is currently offline
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

function canReloadForVersion(targetVersion: string): boolean {
  try {
    const lastVer = sessionStorage.getItem(SESSION_RELOAD_VER_KEY);
    const lastAt = Number(sessionStorage.getItem(SESSION_RELOAD_AT_KEY) || '0');
    const now = Date.now();
    if (lastVer === targetVersion && now - lastAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    if (now - lastAt < 5_000) {
      return false;
    }
  } catch {
    // Ignore storage privacy restrictions
  }
  return true;
}

async function clearStaleCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
  } catch {
    // Ignore cache API errors
  }
}

async function triggerCleanAutoRefresh(nextVersion: string): Promise<void> {
  if (isReloading || !isSafeToAutoRefresh() || !canReloadForVersion(nextVersion)) {
    return;
  }

  isReloading = true;
  try {
    sessionStorage.setItem(SESSION_RELOAD_VER_KEY, nextVersion);
    sessionStorage.setItem(SESSION_RELOAD_AT_KEY, String(Date.now()));
    localStorage.setItem(STORAGE_VERSION_KEY, nextVersion);
  } catch {
    // Ignore storage errors in private browsing
  }

  await clearStaleCaches();
  try {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('_r', String(Date.now()));
    window.location.replace(nextUrl.toString());
  } catch {
    window.location.reload();
  }
}

async function fetchLatestServerVersion(): Promise<string | null> {
  const cacheBust = Date.now();
  try {
    const res = await fetch(`/api/app-version?_t=${cacheBust}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.version === 'string' && data.version.trim()) {
        return data.version.trim();
      }
    }
  } catch {
    // Fall back to static version.json when running on static hosting
  }

  try {
    const fallbackRes = await fetch(`/version.json?_t=${cacheBust}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (fallbackRes.ok) {
      const data = await fallbackRes.json();
      if (data && typeof data.version === 'string' && data.version.trim()) {
        return data.version.trim();
      }
    }
  } catch {
    // Offline or transient network error
  }

  return null;
}

export function initPwaAutoUpdater(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  let swRegistration: ServiceWorkerRegistration | null = null;
  let hadExistingController = false;

  const checkForAppUpdate = async (force = false) => {
    const now = Date.now();
    if (!force && now - lastCheckAt < MIN_CHECK_GAP_MS) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    lastCheckAt = now;

    // 1. Trigger native Service Worker update check (if supported)
    if (swRegistration) {
      swRegistration.update().catch(() => {});
    }

    // 2. Universal server build-version check (works in ALL mobile browsers, iOS Safari & installed PWAs)
    const latestVersion = await fetchLatestServerVersion();
    if (!latestVersion) return;

    if (!activeVersion) {
      let previouslySavedVersion: string | null = null;
      try {
        previouslySavedVersion = localStorage.getItem(STORAGE_VERSION_KEY);
      } catch {
        previouslySavedVersion = null;
      }

      activeVersion = latestVersion;
      try {
        localStorage.setItem(STORAGE_VERSION_KEY, latestVersion);
      } catch {
        // Ignore
      }

      // If this installed PWA/browser opened from a stale cached version, refresh once to load the newest build
      if (previouslySavedVersion && previouslySavedVersion !== latestVersion) {
        await triggerCleanAutoRefresh(latestVersion);
      }
      return;
    }

    if (latestVersion !== activeVersion) {
      activeVersion = latestVersion;
      await triggerCleanAutoRefresh(latestVersion);
    }
  };

  // Register Service Worker with updateViaCache: 'none' so sw.js is never stale-cached by mobile browsers
  if ('serviceWorker' in navigator) {
    hadExistingController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Only auto-refresh if an older SW was previously controlling this page (skip very first install)
      if (!hadExistingController) {
        hadExistingController = true;
        return;
      }
      void triggerCleanAutoRefresh(`sw-ctrl-${Date.now()}`);
    });

    navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
      const data = event.data;
      if (data && data.type === 'AIDELLEX_SW_ACTIVATED' && typeof data.version === 'string') {
        if (activeVersion && data.version !== activeVersion) {
          void triggerCleanAutoRefresh(data.version);
        }
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          swRegistration = reg;
          reg.update().catch(() => {});

          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                installing.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
        })
        .catch(() => {
          // Non-fatal in browsers where SW is disabled (e.g., private mode); version polling still works!
        });
    });
  }

  // Initial version check shortly after boot
  void checkForAppUpdate(true);

  // Re-check whenever user returns to the PWA or switches back to the browser tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate(false);
    }
  });

  window.addEventListener('focus', () => {
    void checkForAppUpdate(false);
  });

  // Catch iOS Safari / Android Chrome back-forward cache (bfcache) restores
  window.addEventListener('pageshow', (event: PageTransitionEvent) => {
    if (event.persisted) {
      void checkForAppUpdate(true);
    }
  });

  // Re-check immediately when mobile device regains internet connectivity
  window.addEventListener('online', () => {
    void checkForAppUpdate(true);
  });

  // Periodic background check while app/tab is open and visible
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate(false);
    }
  }, CHECK_INTERVAL_MS);
}
