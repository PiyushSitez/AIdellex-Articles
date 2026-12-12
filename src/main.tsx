import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initPwaAutoUpdater} from './lib/pwaAutoUpdater';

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

// Automatically keep installed mobile PWAs and all mobile/desktop browsers synced & refreshed on updates
initPwaAutoUpdater();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
