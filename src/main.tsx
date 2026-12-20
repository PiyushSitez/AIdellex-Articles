import React, { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPwaAutoUpdater } from './lib/pwaAutoUpdater';
import { initGradientSelection } from './lib/gradientSelection';

declare global {
  interface Window {
    __aidellexTriggerRecovery?: (reason?: string) => boolean;
    __aidellexIsPageRendered?: () => boolean;
    __aidellexResetRecovery?: () => void;
  }
}

interface BoundaryProps {
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class SelfHealingErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  declare readonly props: Readonly<BoundaryProps>;
  public state: BoundaryState = { hasError: false };

  constructor(props: BoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Automatically self-heal via loop-proof cache-busting reload on unexpected runtime/chunk crash
    const triggered = window.__aidellexTriggerRecovery?.('react-error-boundary');
    if (triggered) return;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-white dark:bg-[#000000] text-[#1F1F1F] dark:text-white flex flex-col items-center justify-center px-6 text-center gap-4">
          <p className="font-display font-bold text-xl">Refreshing Aidellex...</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-[#1967D2] text-white text-sm font-medium cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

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

  // Runtime blank-screen health monitor: if the page ever goes blank (black/white) after a live update
  // or navigation while online and visible, automatically self-heal with a clean refresh
  let consecutiveBlankTicks = 0;
  window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (window.location.pathname.startsWith('/admin')) return;

    const isHealthy = window.__aidellexIsPageRendered ? window.__aidellexIsPageRendered() : true;
    if (isHealthy) {
      consecutiveBlankTicks = 0;
      window.__aidellexResetRecovery?.();
    } else {
      consecutiveBlankTicks += 1;
      if (consecutiveBlankTicks >= 2) {
        consecutiveBlankTicks = 0;
        window.__aidellexTriggerRecovery?.('runtime-blank-watchdog');
      }
    }
  }, 3000);
}

// Automatically keep installed mobile PWAs and all mobile/desktop browsers synced & refreshed on updates
initPwaAutoUpdater();
initGradientSelection();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SelfHealingErrorBoundary>
      <App />
    </SelfHealingErrorBoundary>
  </StrictMode>,
);
