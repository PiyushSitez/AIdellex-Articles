import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArticleTypographySettings,
  buildIsolatedArticleSrcDoc,
  generateSecureToken,
} from '../lib/articleEngine';

interface IsolatedArticleRendererProps {
  html: string;
  customCss?: string;
  typography?: ArticleTypographySettings;
  className?: string;
  minHeight?: number;
  title?: string;
  theme?: 'dark' | 'light';
  articleVariant?: 'iphone-18-pro';
}

/**
 * IsolatedArticleRenderer
 *
 * Renders HTML5 & CSS3 articles inside strictly sandboxed iframes (opaque origin —
 * no `allow-same-origin` — paired with strict CSP and nonce-only resize/theme script).
 *
 * - Theme switching (Light <-> Dark) happens instantaneously (0ms) via validated postMessage
 *   without reloading the iframe or flashing.
 * - Content / CSS / Font updates use double-buffered crossfade swapping so live preview
 *   edits glide smoothly without flashing or height jumps.
 */
const IsolatedArticleRendererComponent: React.FC<IsolatedArticleRendererProps> = ({
  html,
  customCss = '',
  typography,
  className = '',
  minHeight = 140,
  title = 'Article content',
  theme: themeProp,
  articleVariant,
}) => {
  const iframeRef0 = useRef<HTMLIFrameElement>(null);
  const iframeRef1 = useRef<HTMLIFrameElement>(null);
  const frameIdsRef = useRef<[string, string]>([
    generateSecureToken(12),
    generateSecureToken(12),
  ]);

  // Sync automatically with Aidellex's live Light/Dark mode toggle (<html class="dark">)
  const [observedTheme, setObservedTheme] = useState<'dark' | 'light'>(() => {
    if (themeProp) return themeProp;
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  useEffect(() => {
    if (themeProp) {
      setObservedTheme(themeProp);
      return;
    }
    if (typeof document === 'undefined') return;
    const syncTheme = () => {
      setObservedTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [themeProp]);

  const activeTheme = themeProp || observedTheme;
  const activeThemeRef = useRef<'dark' | 'light'>(activeTheme);
  activeThemeRef.current = activeTheme;

  const headingFont = typography?.headingFont || '';
  const bodyFont = typography?.bodyFont || '';
  const fontWeight = typography?.fontWeight || '';
  const fontSize = typography?.fontSize || '';

  const buildDocForSlot = useCallback(
    (slot: 0 | 1) =>
      buildIsolatedArticleSrcDoc({
        rawHtml: html || '',
        customCss,
        typography: {
          headingFont,
          bodyFont,
          fontWeight,
          fontSize,
        },
        theme: activeThemeRef.current,
        frameId: frameIdsRef.current[slot],
        articleVariant,
      }),
    [html, customCss, headingFont, bodyFont, fontWeight, fontSize, articleVariant]
  );

  // Instant 0ms theme sync into mounted iframes without triggering any iframe reload
  const pushThemeToSlot = useCallback((slot: 0 | 1, nextTheme: 'dark' | 'light') => {
    const targetWindow = (slot === 0 ? iframeRef0.current : iframeRef1.current)?.contentWindow;
    if (!targetWindow) return;
    try {
      targetWindow.postMessage(
        {
          type: 'aidellex-theme-change',
          frameId: frameIdsRef.current[slot],
          theme: nextTheme,
        },
        '*'
      );
    } catch {}
  }, []);

  useEffect(() => {
    pushThemeToSlot(0, activeTheme);
    pushThemeToSlot(1, activeTheme);
  }, [activeTheme, pushThemeToSlot]);

  // Double-buffered iframe state: activeSlot stays visible while the inactive slot loads updates
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const activeSlotRef = useRef<0 | 1>(0);
  activeSlotRef.current = activeSlot;

  const [slotDocs, setSlotDocs] = useState<[string, string]>(() => [
    buildIsolatedArticleSrcDoc({
      rawHtml: html || '',
      customCss,
      typography: {
        headingFont,
        bodyFont,
        fontWeight,
        fontSize,
      },
      theme: activeThemeRef.current,
      frameId: frameIdsRef.current[0],
      articleVariant,
    }),
    '',
  ]);

  const [slotHeights, setSlotHeights] = useState<[number, number]>([minHeight, minHeight]);
  const pendingSlotRef = useRef<0 | 1 | null>(null);
  const swapTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const isInitialRenderRef = useRef<boolean>(true);

  const clearSwapTimers = useCallback(() => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const commitSlotSwap = useCallback(
    (targetSlot: 0 | 1) => {
      if (pendingSlotRef.current !== targetSlot) return;
      clearSwapTimers();
      pendingSlotRef.current = null;
      activeSlotRef.current = targetSlot;
      setActiveSlot(targetSlot);
    },
    [clearSwapTimers]
  );

  // Trigger smooth double-buffered update whenever content, CSS, fonts, or variant changes
  useEffect(() => {
    if (isInitialRenderRef.current) {
      isInitialRenderRef.current = false;
      return;
    }

    const nextSlot: 0 | 1 = activeSlotRef.current === 0 ? 1 : 0;
    const nextDoc = buildDocForSlot(nextSlot);

    clearSwapTimers();
    pendingSlotRef.current = nextSlot;

    setSlotDocs((prev) =>
      nextSlot === 0 ? [nextDoc, prev[1]] : [prev[0], nextDoc]
    );

    // Safety fallback ensures crossfade always completes smoothly even if a slow external image delays load
    fallbackTimerRef.current = window.setTimeout(() => {
      commitSlotSwap(nextSlot);
    }, 420);

    return () => {
      clearSwapTimers();
    };
  }, [buildDocForSlot, clearSwapTimers, commitSlotSwap]);

  // Listen ONLY to validated height messages from OUR two exact iframe instances
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const win0 = iframeRef0.current?.contentWindow;
      const win1 = iframeRef1.current?.contentWindow;

      let matchedSlot: 0 | 1 | null = null;
      if (win0 && event.source === win0) matchedSlot = 0;
      else if (win1 && event.source === win1) matchedSlot = 1;
      if (matchedSlot === null) return;

      const data = event.data;
      if (
        !data ||
        typeof data !== 'object' ||
        data.type !== 'aidellex-article-height' ||
        data.frameId !== frameIdsRef.current[matchedSlot] ||
        typeof data.height !== 'number' ||
        !Number.isFinite(data.height)
      ) {
        return;
      }

      const clamped = Math.max(minHeight, Math.min(Math.ceil(data.height), 60000));
      setSlotHeights((prev) => {
        if (prev[matchedSlot!] === clamped) return prev;
        return matchedSlot === 0 ? [clamped, prev[1]] : [prev[0], clamped];
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [minHeight]);

  const handleIframeLoad = useCallback(
    (slot: 0 | 1) => {
      // Immediately align newly loaded iframe with live website theme
      pushThemeToSlot(slot, activeThemeRef.current);

      if (pendingSlotRef.current !== slot) return;
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
      // Brief settle window lets Google Fonts and height measurement land before smooth crossfade
      swapTimerRef.current = window.setTimeout(() => {
        commitSlotSwap(slot);
      }, 65);
    },
    [commitSlotSwap, pushThemeToSlot]
  );

  const visibleHeight = Math.max(minHeight, slotHeights[activeSlot]);

  return (
    <div
      className={`relative w-full max-w-full overflow-hidden ${className}`}
      style={{
        height: `${visibleHeight}px`,
        transition: 'height 280ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {([0, 1] as const).map((slot) => {
        const doc = slotDocs[slot];
        if (!doc) return null;
        const isActive = activeSlot === slot;
        const refObj = slot === 0 ? iframeRef0 : iframeRef1;

        return (
          <iframe
            key={slot}
            ref={refObj}
            title={slot === 0 ? title : `${title} preview`}
            srcDoc={doc}
            onLoad={() => handleIframeLoad(slot)}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            scrolling="no"
            aria-hidden={!isActive}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${Math.max(minHeight, slotHeights[slot])}px`,
              border: 'none',
              display: 'block',
              background: 'transparent',
              overflow: 'hidden',
              opacity: isActive ? 1 : 0,
              transform: isActive ? 'translateY(0px)' : 'translateY(3px)',
              pointerEvents: isActive ? 'auto' : 'none',
              zIndex: isActive ? 2 : 1,
              willChange: 'opacity, transform',
              transition:
                'opacity 260ms cubic-bezier(0.16, 1, 0.3, 1), transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        );
      })}
    </div>
  );
};

export const IsolatedArticleRenderer = React.memo(
  IsolatedArticleRendererComponent,
  (prev, next) =>
    prev.html === next.html &&
    prev.customCss === next.customCss &&
    prev.className === next.className &&
    prev.minHeight === next.minHeight &&
    prev.title === next.title &&
    prev.theme === next.theme &&
    prev.articleVariant === next.articleVariant &&
    prev.typography?.headingFont === next.typography?.headingFont &&
    prev.typography?.bodyFont === next.typography?.bodyFont &&
    prev.typography?.fontWeight === next.typography?.fontWeight &&
    prev.typography?.fontSize === next.typography?.fontSize
);
