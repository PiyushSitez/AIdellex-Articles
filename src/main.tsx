import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Silently suppress Vite websocket connection and HMR errors in proxied environments
if (typeof window !== 'undefined') {
  const ignorePatterns = [
    'websocket',
    'failed to connect to websocket',
    'websocket closed without opened',
    'hmr',
    'vite'
  ];

  const shouldSuppress = (msg: string): boolean => {
    if (!msg) return false;
    const lower = msg.toLowerCase();
    return ignorePatterns.some(pattern => lower.includes(pattern));
  };

  const handleGlobalError = (event: ErrorEvent) => {
    if (shouldSuppress(event.message)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const handleGlobalRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason);
    if (shouldSuppress(msg)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  window.addEventListener('error', handleGlobalError, { capture: true });
  window.addEventListener('unhandledrejection', handleGlobalRejection, { capture: true });
}

// Register service worker for PWA support and force update for existing mobile installs
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        // Aggressively check for SW updates so already-installed mobile apps refresh icons and cache
        reg.update().catch(() => {});
        reg.onupdatefound = () => {
          const installingWorker = reg.installing;
          if (installingWorker) {
            installingWorker.onstatechange = () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New service worker activated, reload caches
                console.log('New PWA service worker installed. Assets updated.');
              }
            };
          }
        };
      })
      .catch((err) => {
        console.error('PWA Service Worker registration failed:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
