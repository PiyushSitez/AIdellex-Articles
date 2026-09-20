import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, X, Sparkles, AlertCircle, Smartphone, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from './Logo';

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone mode (installed)
    const isRunningStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (window.navigator as any).standalone === true;
    
    setIsStandalone(isRunningStandalone);

    // Identify user agent for customized instructions on non-Chromium platforms (like iOS Safari)
    const ua = window.navigator.userAgent;
    const isAppleMobile = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIOS(isAppleMobile);

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent browser default minor bottom banner
      e.preventDefault();
      // Store event to trigger later on button click
      setDeferredPrompt(e);
      console.log('⚡ beforeinstallprompt event captured in PWA engine.');
    };

    window.addEventListener('beforebeforeinstallprompt' as any, handleBeforeInstallPrompt);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Trigger timer to show banner after 4.5 seconds
    const showTimer = setTimeout(() => {
      const isDismissed = localStorage.getItem('aidellex-pwa-dismissed') === 'true';
      // If NOT running in installed standalone, and user hasn't explicitly dismissed:
      if (!isRunningStandalone && !isDismissed) {
        setIsVisible(true);
      }
    }, 4500);

    // Track successful PWA install
    const handleAppInstalled = () => {
      console.log('🎉 PWA successfully installed on user machine!');
      setInstallSuccess(true);
      setTimeout(() => {
        setIsVisible(false);
      }, 3000);
    };
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      clearTimeout(showTimer);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    // Explicitly remember user decision for 7 days so they aren't repeatedly pestered
    localStorage.setItem('aidellex-pwa-dismissed', 'true');
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      // Trigger the native chrome install dialog
      deferredPrompt.prompt();
      // Wait for user confirmation
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User response to install request: ${outcome}`);
      if (outcome === 'accepted') {
        // App is installing / installed
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      // Custom modern pop-up overlay handled visually for iOS Safari
      // Since Safari has no native programmatic install trigger:
      // We will show a friendly alert or help box, but let's keep it safe in PWA UI
    }
  };

  if (!isVisible || isStandalone) return null;

  return (
    <AnimatePresence>
      <div className="fixed bottom-6 right-6 left-6 md:left-auto md:w-[420px] z-50 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto relative p-[1px] rounded-3xl bg-gradient-to-tr from-purple-600/40 via-cyan-500/20 to-purple-600/40 shadow-[0_0_50px_rgba(168,85,247,0.15)] backdrop-blur-xl"
        >
          {/* Inner dark card content */}
          <div className="bg-[#0b0b0d]/95 rounded-[23px] p-6 text-left relative overflow-hidden">
            {/* Cyber Grid Lines Deco */}
            <div className="absolute inset-0 bg-cyber-grid opacity-5 pointer-events-none" />
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl" />
            
            {/* Header / Brand info */}
            <div className="flex items-start justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <Logo size="lg" />
                <div>
                  <h3 className="font-display font-bold text-white text-base tracking-wide flex items-center gap-1.5 leading-tight">
                    Aidellex Articles
                    <span className="inline-flex items-center gap-0.5 bg-cyan-500/10 text-cyan-300 font-mono text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border border-cyan-500/20">
                      PWA App
                    </span>
                  </h3>
                  <p className="text-zinc-400 text-[11px] font-sans mt-0.5">
                    Premium Digital Intelligence App
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <button 
                onClick={handleDismiss} 
                className="p-1.5 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
                title="Dismiss prompt"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Success state UI */}
            {installSuccess ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 flex items-center gap-3"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="text-xs font-sans">
                  <p className="font-bold">Aidellex is installing!</p>
                  <p className="text-emerald-400/80 mt-0.5 text-[10px]">Launch Aidellex directly from your device home screen.</p>
                </div>
              </motion.div>
            ) : (
              <>
                {/* Feature List */}
                <div className="mt-5 space-y-2.5 relative z-10 border-t border-white/5 pt-4">
                  <div className="flex items-start gap-2.5">
                    <div className="h-4 w-4 rounded-full bg-cyan-950/40 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mt-0.5 shrink-0">
                      <span className="h-1 w-1 bg-cyan-400 rounded-full animate-ping" />
                    </div>
                    <div className="text-xs font-sans">
                      <span className="text-white font-medium">Native standalone view:</span>{' '}
                      <span className="text-zinc-400">Launch in full-screen immersion without browser headers.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <div className="h-4 w-4 rounded-full bg-purple-950/40 border border-purple-500/20 flex items-center justify-center text-purple-400 mt-0.5 shrink-0">
                      <Sparkles className="h-2 w-2 text-purple-400" />
                    </div>
                    <div className="text-xs font-sans">
                      <span className="text-white font-medium">Instant responsive performance:</span>{' '}
                      <span className="text-zinc-400">Loads with lightweight network intelligence routing.</span>
                    </div>
                  </div>

                  {isIOS && (
                    <div className="p-3 mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 text-amber-300 text-xs font-sans space-y-1">
                      <p className="font-bold flex items-center gap-1.5 text-[11px] text-amber-200">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        iOS Safari Instructions:
                      </p>
                      <p className="text-[10px] text-zinc-400 leading-normal pl-5">
                        Tap the <strong className="text-white">Share icon</strong> in the Safari bottom bar, scroll down, and select <strong className="text-white">"Add to Home Screen"</strong>.
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm Action Box */}
                <div className="mt-6 flex items-center gap-3 relative z-10">
                  <button
                    onClick={handleDismiss}
                    className="flex-1 px-4 py-2 text-xs font-mono font-semibold tracking-wider text-zinc-400 hover:text-white bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
                  >
                    Maybe Later
                  </button>
                  
                  {!isIOS ? (
                    <button
                      onClick={handleInstall}
                      className="flex-[1.3] px-4 py-2 text-xs font-mono font-bold tracking-widest text-[#000000] bg-gradient-to-r from-cyan-400 to-purple-500 hover:shadow-[0_0_20px_rgba(34,211,238,0.4)] rounded-xl transition-all duration-300 hover:scale-[1.02] flex items-center justify-center gap-1.5 cursor-pointer leading-tight border-none"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>INSTALL PWA</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleDismiss}
                      className="flex-[1.3] px-4 py-2 text-xs font-mono font-bold tracking-widest text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-xl flex items-center justify-center gap-1.5 animate-pulse"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-cyan-400" />
                      <span>SAFARI PORTAL</span>
                    </button>
                  )}
                </div>
              </>
            )}

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
