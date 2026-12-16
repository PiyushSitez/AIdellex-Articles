import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, X } from 'lucide-react';
import {
  ArticleTypographySettings,
  buildIsolatedArticleSrcDoc,
  doesArticleUseReactRuntime,
  generateSecureToken,
} from '../lib/articleEngine';

let cachedReactRuntimeSource = '';
let reactRuntimeFetchPromise: Promise<string> | null = null;

function loadReactRuntimeSource(): Promise<string> {
  if (cachedReactRuntimeSource) return Promise.resolve(cachedReactRuntimeSource);
  if (typeof window === 'undefined' || typeof fetch !== 'function') return Promise.resolve('');
  if (!reactRuntimeFetchPromise) {
    reactRuntimeFetchPromise = fetch('/aidellex-react-runtime.js', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (text && !text.trimStart().startsWith('<')) {
          cachedReactRuntimeSource = text;
          return text;
        }
        return '';
      })
      .catch(() => '')
      .finally(() => {
        if (!cachedReactRuntimeSource) {
          reactRuntimeFetchPromise = null;
        }
      });
  }
  return reactRuntimeFetchPromise;
}

export interface PreviewSectionSlot {
  index: number;
  name: string;
  top: number;
  left: number;
  width: number;
}

interface IsolatedArticleRendererProps {
  html: string;
  customCss?: string;
  customJs?: string;
  sectionImages?: Record<string, string[]>;
  typography?: ArticleTypographySettings;
  className?: string;
  minHeight?: number;
  title?: string;
  theme?: 'dark' | 'light';
  articleVariant?: 'iphone-18-pro';
  enableSectionImageButtons?: boolean;
  onSectionAddImage?: (sectionIndex: number, sectionName: string) => void;
  uploadingSectionIndex?: number | null;
  uploadingSectionProgress?: number;
  sectionUploadError?: { index: number; message: string } | null;
  onDismissSectionUploadError?: () => void;
  onRuntimeError?: (message: string | null) => void;
}

/**
 * IsolatedArticleRenderer
 *
 * Renders HTML5, CSS3, JavaScript, JSX, and React articles inside strictly sandboxed
 * iframes (opaque origin — no `allow-same-origin` — paired with CSP and isolated
 * local React 19 runtime execution).
 *
 * - Theme switching (Light <-> Dark) happens instantaneously (0ms) via validated postMessage
 *   without reloading the iframe or flashing.
 * - Content / CSS / JS / Font updates use double-buffered crossfade swapping so live preview
 *   edits glide smoothly without flashing or height jumps.
 */
const IsolatedArticleRendererComponent: React.FC<IsolatedArticleRendererProps> = ({
  html,
  customCss = '',
  customJs = '',
  sectionImages,
  typography,
  className = '',
  minHeight = 140,
  title = 'Article content',
  theme: themeProp,
  articleVariant,
  enableSectionImageButtons = false,
  onSectionAddImage,
  uploadingSectionIndex = null,
  uploadingSectionProgress = 0,
  sectionUploadError = null,
  onDismissSectionUploadError,
  onRuntimeError,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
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
  const sectionImagesKey =
    sectionImages && Object.keys(sectionImages).length > 0 ? JSON.stringify(sectionImages) : '';
  const runtimeOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const needsReactRuntime = doesArticleUseReactRuntime(html || '', customJs);
  const [reactRuntimeCode, setReactRuntimeCode] = useState<string>(() => cachedReactRuntimeSource);

  useEffect(() => {
    if (!needsReactRuntime || reactRuntimeCode) return;
    let cancelled = false;
    loadReactRuntimeSource().then((code) => {
      if (!cancelled && code) {
        setReactRuntimeCode(code);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [needsReactRuntime, reactRuntimeCode]);

  const buildDocForSlot = useCallback(
    (slot: 0 | 1) => {
      let parsedSectionImages: Record<string, string[]> | undefined;
      if (sectionImagesKey) {
        try {
          parsedSectionImages = JSON.parse(sectionImagesKey);
        } catch {
          parsedSectionImages = sectionImages;
        }
      }
      return buildIsolatedArticleSrcDoc({
        rawHtml: html || '',
        customCss,
        customJs,
        sectionImages: parsedSectionImages,
        typography: {
          headingFont,
          bodyFont,
          fontWeight,
          fontSize,
        },
        theme: activeThemeRef.current,
        frameId: frameIdsRef.current[slot],
        articleVariant,
        enableSectionImageButtons,
        runtimeOrigin,
        reactRuntimeCode,
      });
    },
    [
      html,
      customCss,
      customJs,
      sectionImagesKey,
      headingFont,
      bodyFont,
      fontWeight,
      fontSize,
      articleVariant,
      enableSectionImageButtons,
      runtimeOrigin,
      reactRuntimeCode,
    ]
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

  // Compute the visible viewport slice relative to the iframe's coordinate space
  // (works both for main window scrolling and scrollable preview panes like AdminPanel)
  const computeViewportSlice = useCallback(() => {
    const container = containerRef.current;
    const winH = typeof window !== 'undefined' ? window.innerHeight || 900 : 900;
    if (!container) {
      return { visibleTop: 0, visibleBottom: winH, viewportHeight: winH };
    }

    const rect = container.getBoundingClientRect();
    let clipTop = 0;
    let clipBottom = winH;

    let parent: HTMLElement | null = container.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      const style = window.getComputedStyle(parent);
      const overflowY = style.overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
        parent.scrollHeight > parent.clientHeight + 4
      ) {
        const pRect = parent.getBoundingClientRect();
        clipTop = Math.max(clipTop, pRect.top);
        clipBottom = Math.min(clipBottom, pRect.bottom);
      }
      parent = parent.parentElement;
    }

    const visibleTop = Math.round(clipTop - rect.top);
    const visibleBottom = Math.round(clipBottom - rect.top);
    const viewportHeight = Math.max(240, Math.round(clipBottom - clipTop));
    return { visibleTop, visibleBottom, viewportHeight };
  }, []);

  const pushViewportToSlot = useCallback(
    (slot: 0 | 1) => {
      const targetWindow = (slot === 0 ? iframeRef0.current : iframeRef1.current)?.contentWindow;
      if (!targetWindow) return;
      const { visibleTop, visibleBottom, viewportHeight } = computeViewportSlice();
      try {
        targetWindow.postMessage(
          {
            type: 'aidellex-viewport-sync',
            frameId: frameIdsRef.current[slot],
            visibleTop,
            visibleBottom,
            viewportHeight,
          },
          '*'
        );
      } catch {}
    },
    [computeViewportSlice]
  );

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
      customJs,
      sectionImages,
      typography: {
        headingFont,
        bodyFont,
        fontWeight,
        fontSize,
      },
      theme: activeThemeRef.current,
      frameId: frameIdsRef.current[0],
      articleVariant,
      enableSectionImageButtons,
      runtimeOrigin,
      reactRuntimeCode: cachedReactRuntimeSource,
    }),
    '',
  ]);

  const [slotHeights, setSlotHeights] = useState<[number, number]>([minHeight, minHeight]);
  const [sectionSlots, setSectionSlots] = useState<[PreviewSectionSlot[], PreviewSectionSlot[]]>([
    [],
    [],
  ]);
  const [runtimeErrors, setRuntimeErrors] = useState<[string | null, string | null]>([null, null]);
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
      window.requestAnimationFrame(() => {
        pushViewportToSlot(targetSlot);
      });
    },
    [clearSwapTimers, pushViewportToSlot]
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

    setSectionSlots((prev) => (nextSlot === 0 ? [[], prev[1]] : [prev[0], []]));
    setRuntimeErrors((prev) => (nextSlot === 0 ? [null, prev[1]] : [prev[0], null]));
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

  // Listen ONLY to validated height & section slot messages from OUR two exact iframe instances
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const win0 = iframeRef0.current?.contentWindow;
      const win1 = iframeRef1.current?.contentWindow;

      let matchedSlot: 0 | 1 | null = null;
      if (win0 && event.source === win0) matchedSlot = 0;
      else if (win1 && event.source === win1) matchedSlot = 1;
      if (matchedSlot === null) return;

      const data = event.data;
      if (!data || typeof data !== 'object' || data.frameId !== frameIdsRef.current[matchedSlot]) {
        return;
      }

      if (data.type === 'aidellex-viewport-request') {
        pushViewportToSlot(matchedSlot);
        return;
      }

      if (data.type === 'aidellex-runtime-error') {
        const errMessage =
          typeof data.message === 'string' && data.message.trim()
            ? data.message.trim()
            : 'Script runtime error inside article preview.';
        setRuntimeErrors((prev) =>
          matchedSlot === 0 ? [errMessage, prev[1]] : [prev[0], errMessage]
        );
        return;
      }

      if (data.type === 'aidellex-preview-sections' && Array.isArray(data.sections)) {
        const sanitized: PreviewSectionSlot[] = data.sections
          .filter(
            (s: any) =>
              s &&
              typeof s.index === 'number' &&
              Number.isFinite(s.index) &&
              typeof s.top === 'number' &&
              Number.isFinite(s.top)
          )
          .map((s: any) => ({
            index: s.index,
            name: typeof s.name === 'string' && s.name.trim() ? s.name.trim() : `Section ${s.index + 1}`,
            top: Math.max(0, Math.round(s.top)),
            left: typeof s.left === 'number' && Number.isFinite(s.left) ? Math.max(0, Math.round(s.left)) : 0,
            width: typeof s.width === 'number' && Number.isFinite(s.width) ? Math.max(0, Math.round(s.width)) : 0,
          }));

        setSectionSlots((prev) => {
          const current = prev[matchedSlot!];
          if (
            current.length === sanitized.length &&
            current.every(
              (item, idx) =>
                item.index === sanitized[idx].index &&
                item.name === sanitized[idx].name &&
                item.top === sanitized[idx].top &&
                item.left === sanitized[idx].left &&
                item.width === sanitized[idx].width
            )
          ) {
            return prev;
          }
          return matchedSlot === 0 ? [sanitized, prev[1]] : [prev[0], sanitized];
        });
        return;
      }

      if (
        data.type !== 'aidellex-article-height' ||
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
  }, [minHeight, pushViewportToSlot]);

  useEffect(() => {
    if (!enableSectionImageButtons) {
      setSectionSlots([[], []]);
    }
  }, [enableSectionImageButtons]);

  // Passive, rAF-throttled scroll & resize sync from parent viewport (and any scrollable ancestor)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId: number | null = null;
    let lastSentTop = Number.NaN;
    let lastSentBottom = Number.NaN;

    const flushViewport = (force = false) => {
      rafId = null;
      const { visibleTop, visibleBottom, viewportHeight } = computeViewportSlice();
      if (
        !force &&
        Math.abs(visibleTop - lastSentTop) < 3 &&
        Math.abs(visibleBottom - lastSentBottom) < 3
      ) {
        return;
      }
      lastSentTop = visibleTop;
      lastSentBottom = visibleBottom;

      const slot = activeSlotRef.current;
      const targetWindow = (slot === 0 ? iframeRef0.current : iframeRef1.current)?.contentWindow;
      if (!targetWindow) return;
      try {
        targetWindow.postMessage(
          {
            type: 'aidellex-viewport-sync',
            frameId: frameIdsRef.current[slot],
            visibleTop,
            visibleBottom,
            viewportHeight,
          },
          '*'
        );
      } catch {}
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => flushViewport(false));
    };

    // Collect scrollable ancestors so AdminPanel preview scroll also drives reveals smoothly
    const scrollTargets: Array<Window | HTMLElement> = [window];
    let parent: HTMLElement | null = containerRef.current?.parentElement ?? null;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      const overflowY = window.getComputedStyle(parent).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
        scrollTargets.push(parent);
      }
      parent = parent.parentElement;
    }

    scrollTargets.forEach((target) => {
      target.addEventListener('scroll', scheduleSync, { passive: true });
    });
    window.addEventListener('resize', scheduleSync, { passive: true });

    // Initial sync after mount
    const initRaf = window.requestAnimationFrame(() => flushViewport(true));

    return () => {
      window.cancelAnimationFrame(initRaf);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      scrollTargets.forEach((target) => {
        target.removeEventListener('scroll', scheduleSync);
      });
      window.removeEventListener('resize', scheduleSync);
    };
  }, [computeViewportSlice]);

  // Re-sync viewport coordinates whenever active iframe height settles
  useEffect(() => {
    pushViewportToSlot(activeSlot);
  }, [activeSlot, slotHeights, pushViewportToSlot]);

  const handleIframeLoad = useCallback(
    (slot: 0 | 1) => {
      // Immediately align newly loaded iframe with live website theme & parent viewport
      pushThemeToSlot(slot, activeThemeRef.current);
      pushViewportToSlot(slot);
      window.setTimeout(() => pushViewportToSlot(slot), 120);

      if (pendingSlotRef.current !== slot) return;
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
      // Brief settle window lets Google Fonts and height measurement land before smooth crossfade
      swapTimerRef.current = window.setTimeout(() => {
        commitSlotSwap(slot);
      }, 65);
    },
    [commitSlotSwap, pushThemeToSlot, pushViewportToSlot]
  );

  const visibleHeight = Math.max(minHeight, slotHeights[activeSlot]);
  const activeSectionSlots = enableSectionImageButtons ? sectionSlots[activeSlot] : [];
  const activeRuntimeError = runtimeErrors[activeSlot];
  const isAnySectionUploading = uploadingSectionIndex !== null && uploadingSectionIndex !== undefined;

  useEffect(() => {
    onRuntimeError?.(activeRuntimeError || null);
  }, [activeRuntimeError, onRuntimeError]);

  return (
    <div
      ref={containerRef}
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

      {enableSectionImageButtons && activeSectionSlots.length > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          aria-label="Section image upload controls"
        >
          {activeSectionSlots.map((slot) => {
            const isUploadingThis = uploadingSectionIndex === slot.index;
            const hasErrorThis = sectionUploadError?.index === slot.index;
            const pct = Math.max(0, Math.min(100, uploadingSectionProgress || 0));

            return (
              <div
                key={`preview-section-slot-${slot.index}-${slot.name}`}
                style={{
                  position: 'absolute',
                  top: `${slot.top}px`,
                  left: `${slot.left}px`,
                  width: slot.width > 20 ? `${slot.width}px` : '100%',
                  height: '46px',
                }}
                className="pointer-events-auto flex flex-col justify-center"
              >
                <div className="relative flex h-10 w-full items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-gray-200/90 dark:border-white/15 bg-white/95 dark:bg-[#171923]/95 px-3 shadow-sm backdrop-blur-sm transition-colors">
                  {isUploadingThis && (
                    <div
                      className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-[#1967D2] dark:bg-[#8AB4F8] transition-all duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#1967D2] dark:bg-[#8AB4F8]" />
                    <span className="truncate text-xs font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                      {slot.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-aidellex-section-btn={slot.index}
                    data-aidellex-section-name={slot.name}
                    disabled={isAnySectionUploading}
                    onClick={() => onSectionAddImage?.(slot.index, slot.name)}
                    title={`Upload image into ${slot.name}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#1967D2]/30 dark:border-[#8AB4F8]/30 bg-[#E8F0FE]/85 dark:bg-[#1967D2]/20 hover:bg-[#E8F0FE] dark:hover:bg-[#1967D2]/30 active:scale-[0.98] px-2.5 py-1 text-[11px] font-sans font-semibold text-[#1967D2] dark:text-[#8AB4F8] transition-all cursor-pointer disabled:opacity-55 disabled:cursor-wait"
                  >
                    {isUploadingThis ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    <span>{isUploadingThis ? `${pct}%` : 'Add Image'}</span>
                  </button>
                </div>

                {hasErrorThis && sectionUploadError && (
                  <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-red-200 dark:border-red-500/35 bg-red-50/95 dark:bg-red-950/95 px-2.5 py-1.5 text-[11px] font-sans text-red-700 dark:text-red-300 shadow-md">
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{sectionUploadError.message}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDismissSectionUploadError?.()}
                      className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                      aria-label="Dismiss section upload error"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const IsolatedArticleRenderer = React.memo(
  IsolatedArticleRendererComponent,
  (prev, next) =>
    prev.html === next.html &&
    prev.customCss === next.customCss &&
    prev.customJs === next.customJs &&
    JSON.stringify(prev.sectionImages || {}) === JSON.stringify(next.sectionImages || {}) &&
    prev.className === next.className &&
    prev.minHeight === next.minHeight &&
    prev.title === next.title &&
    prev.theme === next.theme &&
    prev.articleVariant === next.articleVariant &&
    prev.enableSectionImageButtons === next.enableSectionImageButtons &&
    prev.uploadingSectionIndex === next.uploadingSectionIndex &&
    prev.uploadingSectionProgress === next.uploadingSectionProgress &&
    prev.sectionUploadError?.index === next.sectionUploadError?.index &&
    prev.sectionUploadError?.message === next.sectionUploadError?.message &&
    prev.onSectionAddImage === next.onSectionAddImage &&
    prev.onDismissSectionUploadError === next.onDismissSectionUploadError &&
    prev.onRuntimeError === next.onRuntimeError &&
    prev.typography?.headingFont === next.typography?.headingFont &&
    prev.typography?.bodyFont === next.typography?.bodyFont &&
    prev.typography?.fontWeight === next.typography?.fontWeight &&
    prev.typography?.fontSize === next.typography?.fontSize
);
