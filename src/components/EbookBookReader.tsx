import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal, flushSync } from 'react-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { Ebook } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface EbookBookReaderProps {
  ebook: Ebook;
  onClose: () => void;
}

type FlipDirection = 'next' | 'prev';

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.25;
const FLIP_DURATION_MS = 520;
const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function EndpaperPage({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-full h-full bg-[#FAF7F0] overflow-hidden select-none"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            side === 'left'
              ? 'linear-gradient(to left, rgba(20,16,10,0.18) 0%, rgba(20,16,10,0.05) 7%, rgba(255,255,255,0) 22%)'
              : 'linear-gradient(to right, rgba(20,16,10,0.18) 0%, rgba(20,16,10,0.05) 7%, rgba(255,255,255,0) 22%)',
        }}
      />
    </div>
  );
}

function RenderedPageFace({
  src,
  pageNumber,
  side,
}: {
  src?: string;
  pageNumber: number | null;
  side: 'left' | 'right' | 'single';
}) {
  if (!pageNumber) {
    return <EndpaperPage side={side === 'left' ? 'left' : 'right'} />;
  }

  return (
    <div className="relative w-full h-full bg-[#FFFDF9] overflow-hidden select-none">
      {src ? (
        <img
          src={src}
          alt={`Page ${pageNumber}`}
          draggable={false}
          className="w-full h-full object-contain block pointer-events-none select-none bg-[#FFFDF9]"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#FAF7F0] text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin opacity-60" />
        </div>
      )}

      {/* Subtle realistic inner spine gutter shading */}
      {side !== 'single' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              side === 'left'
                ? 'linear-gradient(to left, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.08) 4%, rgba(255,255,255,0.1) 8%, rgba(255,255,255,0) 17%)'
                : 'linear-gradient(to right, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.08) 4%, rgba(255,255,255,0.1) 8%, rgba(255,255,255,0) 17%)',
          }}
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.045)' }}
      />
    </div>
  );
}

function FrontCoverFace({
  src,
  title,
  isCustomCover,
  isLoadingFallback,
}: {
  src?: string;
  title: string;
  isCustomCover: boolean;
  isLoadingFallback?: boolean;
}) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        isCustomCover ? 'bg-[#181A1F]' : 'bg-[#FFFDF9]'
      }`}
    >
      {src ? (
        <img
          src={src}
          alt={`${title} front cover`}
          draggable={false}
          className={`w-full h-full block pointer-events-none select-none ${
            isCustomCover ? 'object-cover' : 'object-contain bg-[#FFFDF9]'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#FAF7F0] text-zinc-400">
          {isLoadingFallback ? (
            <Loader2 className="h-5 w-5 animate-spin opacity-60" />
          ) : (
            <BookOpen className="h-8 w-8 opacity-40" />
          )}
        </div>
      )}

      {/* Hardcover left spine hinge groove */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[14%]"
        style={{
          background:
            'linear-gradient(to right, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.18) 14%, rgba(255,255,255,0.2) 22%, rgba(0,0,0,0.24) 30%, rgba(0,0,0,0.06) 44%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Subtle cover outer edge sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow:
            'inset -1px 0 0 rgba(255,255,255,0.14), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.22)',
        }}
      />
    </div>
  );
}

export function EbookBookReader({ ebook, onClose }: EbookBookReaderProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageAspect, setPageAspect] = useState(0.72);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSpread, setIsSpread] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 860 : true
  );
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageImages, setPageImages] = useState<Record<number, string>>({});

  // Which leaf direction is currently mounted for 3D folding (progress lives in DOM refs for 120fps)
  const [activeFlipDir, setActiveFlipDir] = useState<FlipDirection | null>(null);

  // Zoom & pan state (book-only zoom, NEVER browser page zoom)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isSmoothZoom, setIsSmoothZoom] = useState(false);

  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const currentIndexRef = useRef(0);
  zoomRef.current = zoom;
  panRef.current = pan;
  currentIndexRef.current = currentIndex;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);
  const openDeskLeftRef = useRef<HTMLDivElement | null>(null);
  const centerSpineRef = useRef<HTMLDivElement | null>(null);

  // Direct DOM refs for silky zero-rerender 3D page fold animation
  const leafRef = useRef<HTMLDivElement | null>(null);
  const frontShadeRef = useRef<HTMLDivElement | null>(null);
  const backShadeRef = useRef<HTMLDivElement | null>(null);
  const castShadowRef = useRef<HTMLDivElement | null>(null);
  const flipRafRef = useRef<number | null>(null);
  const pendingFlipRef = useRef<{
    dir: FlipDirection;
    progress: number;
    animating: boolean;
    commit: boolean;
  } | null>(null);

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const docVersionRef = useRef(0);
  const renderedWidthRef = useRef<Map<number, number>>(new Map());
  const inFlightRef = useRef<Set<number>>(new Set());
  const queuedTargetRef = useRef<Map<number, number>>(new Map());
  const blobUrlsRef = useRef<Map<number, string>>(new Map());
  const zoomRenderTimerRef = useRef<number | null>(null);

  // Multi-touch pinch & pointer drag state
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    initialDist: number;
    initialZoom: number;
    midX: number;
    midY: number;
    initialPanX: number;
    initialPanY: number;
  } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    mode: 'flip' | 'pan' | null;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    startPanX: number;
    startPanY: number;
    dir: FlipDirection | null;
    progress: number;
    pageWidth: number;
    velocity: number;
  }>({
    active: false,
    mode: null,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    startPanX: 0,
    startPanY: 0,
    dir: null,
    progress: 0,
    pageWidth: 400,
    velocity: 0,
  });

  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const zoomSnapTimerRef = useRef<number | null>(null);

  const hasCustomCover = Boolean(ebook.front_cover_url);

  // View 0 is ALWAYS the closed front cover (custom uploaded cover OR PDF Page 1).
  // Interior reading strictly starts at PDF Page 2 (view 1) so Page 1 NEVER repeats inside.
  const totalViews = isSpread
    ? 1 + (numPages > 1 ? Math.ceil((numPages - 1) / 2) : 0)
    : Math.max(1, numPages);
  const maxIndex = Math.max(0, totalViews - 1);

  // Track viewport size & switch between 2-page spread (desktop) and 1-page (mobile)
  useEffect(() => {
    const handleResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const nextSpread = nextW >= 860;
      setViewport({ w: nextW, h: nextH });
      setIsSpread((prevSpread) => {
        if (prevSpread !== nextSpread) {
          setCurrentIndex((prevIdx) => {
            if (prevIdx === 0) return 0; // Keep closed front cover closed across resizes
            const pageNum = prevSpread ? prevIdx * 2 : prevIdx + 1;
            return nextSpread
              ? Math.max(1, Math.floor(pageNum / 2))
              : Math.max(1, pageNum - 1);
          });
          setActiveFlipDir(null);
          pendingFlipRef.current = null;
        }
        return nextSpread;
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (currentIndex > maxIndex && numPages > 0) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex, numPages]);

  // Compute exact crisp book dimensions fitted inside viewport at 1x zoom
  const topBarH = 60;
  const bottomBarH = 74;
  const sidePad = isSpread ? 56 : 14;
  const vertPad = 20;
  const availW = Math.max(240, viewport.w - sidePad * 2);
  const availH = Math.max(220, viewport.h - topBarH - bottomBarH - vertPad * 2);

  let pageW: number;
  let pageH: number;
  if (isSpread) {
    const maxPageW = Math.min(availW / 2, 580);
    pageH = availH;
    pageW = pageH * pageAspect;
    if (pageW > maxPageW) {
      pageW = maxPageW;
      pageH = pageW / pageAspect;
    }
  } else {
    pageH = availH;
    pageW = pageH * pageAspect;
    if (pageW > availW) {
      pageW = availW;
      pageH = pageW / pageAspect;
    }
  }
  pageW = Math.round(pageW);
  pageH = Math.round(pageH);

  const scaledPageW = Math.round(pageW * zoom);
  const scaledPageH = Math.round(pageH * zoom);

  const isClosedCover = currentIndex === 0;
  const bookTotalW = isSpread && !isClosedCover ? pageW * 2 : pageW;
  const bookTotalH = pageH;

  // Clamp pan softly so zoomed book always stays reachable on screen
  const clampPan = useCallback(
    (nextX: number, nextY: number, z: number) => {
      if (z <= 1.001) return { x: 0, y: 0 };
      const scaledW = bookTotalW * z;
      const scaledH = bookTotalH * z;
      const stageW = viewport.w - 32;
      const stageH = viewport.h - topBarH - bottomBarH - 24;
      const maxX = Math.max(0, (scaledW - stageW) / 2 + 80);
      const maxY = Math.max(0, (scaledH - stageH) / 2 + 80);
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    [bookTotalW, bookTotalH, viewport.w, viewport.h]
  );

  // Smooth zoom helper anchored around a screen coordinate (defaults to center)
  const applyZoom = useCallback(
    (targetZoom: number, clientX?: number, clientY?: number, smooth = false) => {
      const clampedZ = clamp(Math.round(targetZoom * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      const prevZ = zoomRef.current;
      const prevPan = panRef.current;

      if (Math.abs(clampedZ - prevZ) < 0.001 && clampedZ === 1) {
        setIsSmoothZoom(smooth);
        setPan({ x: 0, y: 0 });
        return;
      }

      let nextX = prevPan.x;
      let nextY = prevPan.y;

      if (clampedZ <= 1.001) {
        nextX = 0;
        nextY = 0;
      } else if (clientX !== undefined && clientY !== undefined && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const cx = clientX - (rect.left + rect.width / 2);
        const cy = clientY - (rect.top + rect.height / 2);
        const ratio = clampedZ / prevZ;
        nextX = cx - (cx - prevPan.x) * ratio;
        nextY = cy - (cy - prevPan.y) * ratio;
      } else {
        const ratio = clampedZ / prevZ;
        nextX = prevPan.x * ratio;
        nextY = prevPan.y * ratio;
      }

      const safePan = clampPan(nextX, nextY, clampedZ);
      if (zoomSnapTimerRef.current) window.clearTimeout(zoomSnapTimerRef.current);
      setIsSmoothZoom(smooth);
      setZoom(clampedZ);
      setPan(safePan);

      if (smooth) {
        zoomSnapTimerRef.current = window.setTimeout(() => {
          setIsSmoothZoom(false);
          zoomSnapTimerRef.current = null;
        }, 240);
      }
    },
    [clampPan]
  );

  // Lock background page scroll + prevent Safari/Chrome browser zoom gestures while reader is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const blockGesture = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
      document.removeEventListener('gestureend', blockGesture);
    };
  }, []);

  // Intercept Ctrl+Wheel / Trackpad pinch to zoom ONLY the book (NEVER the webpage)
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      // Ctrl / Cmd + mouse wheel (or laptop trackpad pinch) -> ZOOM BOOK ONLY
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = clamp(-e.deltaY, -180, 180);
        const factor = Math.exp(delta * 0.0038);
        applyZoom(zoomRef.current * factor, e.clientX, e.clientY, false);
        return;
      }

      // Normal wheel while zoomed in -> smooth pan across the enlarged book
      if (zoomRef.current > 1.01) {
        e.preventDefault();
        const nextPan = clampPan(
          panRef.current.x - e.deltaX,
          panRef.current.y - e.deltaY,
          zoomRef.current
        );
        setIsSmoothZoom(false);
        setPan(nextPan);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [applyZoom, clampPan]);

  // Also capture global window Ctrl+wheel while modal is mounted (safety net against browser zoom)
  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    window.addEventListener('wheel', handleGlobalWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleGlobalWheel);
  }, []);

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    docVersionRef.current += 1;
    const myVersion = docVersionRef.current;

    setIsLoading(true);
    setLoadError(null);
    setNumPages(0);
    setCurrentIndex(0);
    setActiveFlipDir(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    pendingFlipRef.current = null;
    renderedWidthRef.current.clear();
    inFlightRef.current.clear();
    queuedTargetRef.current.clear();
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current.clear();
    setPageImages({});

    const loadingTask = pdfjsLib.getDocument({
      url: ebook.pdf_url,
    });

    loadingTask.promise
      .then(async (pdf) => {
        if (cancelled || docVersionRef.current !== myVersion) {
          await loadingTask.destroy().catch(() => {});
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);

        try {
          const firstPage = await pdf.getPage(1);
          const vp = firstPage.getViewport({ scale: 1 });
          if (!cancelled && docVersionRef.current === myVersion && vp.width > 0 && vp.height > 0) {
            setPageAspect(clamp(vp.width / vp.height, 0.56, 1.45));
          }
        } catch {
          // Keep default aspect ratio
        }

        if (!cancelled && docVersionRef.current === myVersion) {
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        console.error('Failed to load ebook PDF:', err);
        if (!cancelled && docVersionRef.current === myVersion) {
          setLoadError('Could not load this PDF right now. Please try again.');
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      docVersionRef.current += 1;
      if (flipRafRef.current) cancelAnimationFrame(flipRafRef.current);
      if (zoomSnapTimerRef.current) window.clearTimeout(zoomSnapTimerRef.current);
      if (zoomRenderTimerRef.current) window.clearTimeout(zoomRenderTimerRef.current);
      pdfDocRef.current = null;
      loadingTask.destroy().catch(() => {});
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current.clear();
    };
  }, [ebook.pdf_url]);

  // Render PDF page to crisp lossless PNG Blob URL (stays razor-sharp up to 3x zoom!)
  const renderPage = useCallback(async (pageNum: number, minTargetWidth = 1080) => {
    const pdf = pdfDocRef.current;
    const myVersion = docVersionRef.current;
    if (!pdf || pageNum < 1 || pageNum > pdf.numPages) return;

    const MAX_CANVAS_WIDTH = 3400;
    const MAX_CANVAS_PIXELS = 12_000_000; // Safe ceiling for iOS Safari / mobile GPUs
    const clampedTarget = Math.min(MAX_CANVAS_WIDTH, Math.max(820, Math.round(minTargetWidth)));

    const prevWidth = renderedWidthRef.current.get(pageNum) || 0;
    if (prevWidth >= clampedTarget - 60) return;

    // If a lower-res render is currently in flight, queue the sharper target so we upgrade right after
    if (inFlightRef.current.has(pageNum)) {
      const existingQueued = queuedTargetRef.current.get(pageNum) || 0;
      if (clampedTarget > existingQueued) {
        queuedTargetRef.current.set(pageNum, clampedTarget);
      }
      return;
    }

    inFlightRef.current.add(pageNum);
    try {
      const page = await pdf.getPage(pageNum);
      if (docVersionRef.current !== myVersion || !pdfDocRef.current) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const rawScale = clampedTarget / Math.max(1, baseViewport.width);
      let vp = page.getViewport({ scale: rawScale });

      // Respect mobile canvas pixel-area safety limit while keeping maximum sharpness
      const totalPixels = vp.width * vp.height;
      if (totalPixels > MAX_CANVAS_PIXELS) {
        const shrink = Math.sqrt(MAX_CANVAS_PIXELS / totalPixels);
        vp = page.getViewport({ scale: rawScale * shrink });
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));

      // Official pdfjs-dist v6 API: pass canvas only (never both canvas and canvasContext)
      await page.render({
        canvas,
        viewport: vp,
        background: '#FFFDF9',
      }).promise;

      if (docVersionRef.current !== myVersion || !pdfDocRef.current) return;

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/png');
      });
      if (!blob || docVersionRef.current !== myVersion) return;

      const objectUrl = URL.createObjectURL(blob);
      const prevUrl = blobUrlsRef.current.get(pageNum);
      blobUrlsRef.current.set(pageNum, objectUrl);
      renderedWidthRef.current.set(pageNum, canvas.width);

      setPageImages((prev) => ({ ...prev, [pageNum]: objectUrl }));

      // Safely revoke previous lower-res blob URL after swap so image never flashes blank
      if (prevUrl && prevUrl !== objectUrl) {
        window.setTimeout(() => {
          URL.revokeObjectURL(prevUrl);
        }, 400);
      }
    } catch (err: any) {
      if (err?.name !== 'RenderingCancelledException' && docVersionRef.current === myVersion) {
        console.error(`Error rendering PDF page ${pageNum}:`, err);
      }
    } finally {
      inFlightRef.current.delete(pageNum);
      const queuedWidth = queuedTargetRef.current.get(pageNum);
      if (queuedWidth && docVersionRef.current === myVersion && pdfDocRef.current) {
        queuedTargetRef.current.delete(pageNum);
        const nowRendered = renderedWidthRef.current.get(pageNum) || 0;
        if (queuedWidth > nowRendered + 60) {
          void renderPage(pageNum, queuedWidth);
        }
      }
    }
  }, []);

  // Pre-render current cover/spread/page immediately + nearby spreads for instant opening & flipping
  useEffect(() => {
    if (!numPages || isLoading) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
    const basePagePx = Math.max(pageW, isSpread ? 560 : 420);
    const baseTarget = Math.round(basePagePx * dpr);

    const currentPages: number[] = [];
    const nearbyPages: number[] = [];

    if (currentIndex === 0) {
      // Closed front cover: render PDF Page 1 only when no custom cover was uploaded
      if (!hasCustomCover) currentPages.push(1);
      // Eagerly pre-render opening interior pages (2 & 3 on desktop, 2 & 3 on mobile)
      if (isSpread) {
        currentPages.push(2, 3);
        nearbyPages.push(4, 5);
      } else {
        currentPages.push(2);
        nearbyPages.push(3, 4);
      }
    } else if (isSpread) {
      currentPages.push(currentIndex * 2, currentIndex * 2 + 1);
      const startSpread = Math.max(1, currentIndex - 1);
      const endSpread = Math.min(maxIndex, currentIndex + 2);
      for (let s = startSpread; s <= endSpread; s++) {
        nearbyPages.push(s * 2, s * 2 + 1);
      }
      if (!hasCustomCover && currentIndex === 1) nearbyPages.push(1);
    } else {
      currentPages.push(currentIndex + 1);
      const startP = Math.max(2, currentIndex);
      const endP = Math.min(numPages, currentIndex + 4);
      for (let p = startP; p <= endP; p++) nearbyPages.push(p);
      if (!hasCustomCover && currentIndex === 1) nearbyPages.push(1);
    }

    // Always ensure baseline crisp pages are loaded right away with zero delay
    currentPages.forEach((p) => {
      if (p >= 1 && p <= numPages) void renderPage(p, baseTarget);
    });
    nearbyPages.forEach((p) => {
      if (p >= 1 && p <= numPages && !currentPages.includes(p)) {
        void renderPage(p, Math.min(1300, baseTarget));
      }
    });
  }, [numPages, isLoading, currentIndex, isSpread, maxIndex, pageW, hasCustomCover, renderPage]);

  // Upgrade visible pages to razor-sharp ultra-high-res PNG shortly after zoom changes
  useEffect(() => {
    if (!numPages || isLoading || zoom <= 1.08) return;
    if (zoomRenderTimerRef.current) window.clearTimeout(zoomRenderTimerRef.current);

    zoomRenderTimerRef.current = window.setTimeout(() => {
      zoomRenderTimerRef.current = null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      const basePagePx = Math.max(pageW, isSpread ? 560 : 420);
      const zoomedTarget = Math.min(3400, Math.round(basePagePx * dpr * zoom));

      const visiblePages =
        currentIndex === 0
          ? hasCustomCover
            ? []
            : [1]
          : isSpread
            ? [currentIndex * 2, currentIndex * 2 + 1]
            : [currentIndex + 1];

      visiblePages.forEach((p) => {
        if (p >= 1 && p <= numPages) {
          void renderPage(p, zoomedTarget);
        }
      });
    }, 110);

    return () => {
      if (zoomRenderTimerRef.current) {
        window.clearTimeout(zoomRenderTimerRef.current);
        zoomRenderTimerRef.current = null;
      }
    };
  }, [numPages, isLoading, currentIndex, isSpread, pageW, zoom, hasCustomCover, renderPage]);

  // Direct DOM painter for silky 120fps folded paper & cover open/close physics (zero React rerenders per frame!)
  const paintFold = useCallback(
    (dir: FlipDirection, rawProgress: number) => {
      const p = clamp(rawProgress, 0, 1);
      const arc = Math.sin(p * Math.PI); // 0 -> 1 -> 0 overhead arc height
      const leaf = leafRef.current;
      const frontShade = frontShadeRef.current;
      const backShade = backShadeRef.current;
      const castShadow = castShadowRef.current;
      const bookEl = bookRef.current;
      const openDeskLeft = openDeskLeftRef.current;
      const centerSpine = centerSpineRef.current;

      const curIdx = currentIndexRef.current;
      const openingCover = isSpread && curIdx === 0 && dir === 'next';
      const closingCover = isSpread && curIdx === 1 && dir === 'prev';

      // Smoothly slide the desktop book between centered closed cover (-scaledPageW/2) and full open spread (0)
      if (isSpread && bookEl) {
        const halfW = scaledPageW / 2;
        if (openingCover) {
          const shiftX = -halfW * (1 - p);
          bookEl.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
          if (openDeskLeft) openDeskLeft.style.opacity = String(clamp((p - 0.12) / 0.55, 0, 1));
          if (centerSpine) centerSpine.style.opacity = String(clamp((p - 0.08) / 0.4, 0, 1));
        } else if (closingCover) {
          const shiftX = -halfW * p;
          bookEl.style.transform = `translate3d(${shiftX.toFixed(1)}px, 0, 0)`;
          if (openDeskLeft) openDeskLeft.style.opacity = String(clamp(1 - p / 0.55, 0, 1));
          if (centerSpine) centerSpine.style.opacity = String(clamp(1 - p / 0.4, 0, 1));
        }
      }

      if (leaf) {
        if (isSpread) {
          const deg = dir === 'next' ? -p * 180 : p * 180;
          const liftZ = arc * (openingCover || closingCover ? 34 : 26);
          // Slightly stiffer hardcover bend on front cover open/close vs supple interior paper fold
          const bendFactor = openingCover || closingCover ? 1.0 : 2.2;
          const bendSkew = (dir === 'next' ? -1 : 1) * arc * bendFactor;
          const bendScaleY = 1 + arc * (openingCover || closingCover ? 0.008 : 0.016);
          leaf.style.transform = `translate3d(0, 0, ${liftZ.toFixed(1)}px) rotateY(${deg.toFixed(2)}deg) skewY(${bendSkew.toFixed(2)}deg) scaleY(${bendScaleY.toFixed(4)})`;
          leaf.style.opacity = '1';
        } else {
          const deg = dir === 'next' ? -p * 118 : -(1 - p) * 118;
          const liftZ = arc * 18;
          const bendSkew = -arc * 1.8;
          leaf.style.transform = `translate3d(0, 0, ${liftZ.toFixed(1)}px) rotateY(${deg.toFixed(2)}deg) skewY(${bendSkew.toFixed(2)}deg)`;
          if (dir === 'next') {
            leaf.style.opacity = p > 0.84 ? String(clamp(1 - (p - 0.84) / 0.16, 0, 1)) : '1';
          } else {
            leaf.style.opacity = p < 0.16 ? String(clamp(p / 0.16, 0, 1)) : '1';
          }
        }
      }

      // Dynamic curved paper sheen & fold crease shadow
      if (frontShade) {
        if (isSpread) {
          frontShade.style.background =
            dir === 'next'
              ? `linear-gradient(to right, rgba(16,12,8,${(arc * 0.36).toFixed(3)}) 0%, rgba(255,255,255,${(arc * 0.16).toFixed(3)}) 34%, rgba(16,12,8,${(p * 0.22).toFixed(3)}) 78%, rgba(16,12,8,${(p * 0.32).toFixed(3)}) 100%)`
              : `linear-gradient(to left, rgba(16,12,8,${(arc * 0.36).toFixed(3)}) 0%, rgba(255,255,255,${(arc * 0.16).toFixed(3)}) 34%, rgba(16,12,8,${(p * 0.22).toFixed(3)}) 78%, rgba(16,12,8,${(p * 0.32).toFixed(3)}) 100%)`;
        } else {
          const factor = dir === 'next' ? p : 1 - p;
          frontShade.style.background = `linear-gradient(to left, rgba(16,12,8,${(factor * 0.34).toFixed(3)}) 0%, rgba(255,255,255,${(Math.sin(factor * Math.PI) * 0.14).toFixed(3)}) 42%, rgba(16,12,8,${(factor * 0.14).toFixed(3)}) 100%)`;
        }
      }

      if (backShade) {
        const tail = 1 - p;
        backShade.style.background =
          dir === 'next'
            ? `linear-gradient(to left, rgba(16,12,8,${(arc * 0.34).toFixed(3)}) 0%, rgba(255,255,255,${(arc * 0.12).toFixed(3)}) 38%, rgba(16,12,8,${(tail * 0.22).toFixed(3)}) 100%)`
            : `linear-gradient(to right, rgba(16,12,8,${(arc * 0.34).toFixed(3)}) 0%, rgba(255,255,255,${(arc * 0.12).toFixed(3)}) 38%, rgba(16,12,8,${(tail * 0.22).toFixed(3)}) 100%)`;
      }

      // Soft cast shadow sweeping over the opposite page underneath
      if (castShadow) {
        const shadowAlpha = isSpread ? arc * 0.38 : (dir === 'next' ? 1 - p : p) * 0.32;
        if (isSpread) {
          castShadow.style.background =
            dir === 'next'
              ? `linear-gradient(to left, rgba(12,10,6,${shadowAlpha.toFixed(3)}) 0%, rgba(12,10,6,${(shadowAlpha * 0.32).toFixed(3)}) 32%, transparent 68%)`
              : `linear-gradient(to right, rgba(12,10,6,${shadowAlpha.toFixed(3)}) 0%, rgba(12,10,6,${(shadowAlpha * 0.32).toFixed(3)}) 32%, transparent 68%)`;
        } else {
          castShadow.style.background = `rgba(12,10,6,${shadowAlpha.toFixed(3)})`;
        }
      }
    },
    [isSpread, scaledPageW]
  );

  // Immediately complete any in-progress animation cleanly (prevents stuck arrows!)
  const settlePendingFlip = useCallback(() => {
    if (flipRafRef.current) {
      cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
    const pending = pendingFlipRef.current;
    pendingFlipRef.current = null;
    if (!pending) return;

    flushSync(() => {
      if (pending.commit) {
        const nextIdx =
          pending.dir === 'next'
            ? Math.min(maxIndex, currentIndexRef.current + 1)
            : Math.max(0, currentIndexRef.current - 1);
        currentIndexRef.current = nextIdx;
        setCurrentIndex(nextIdx);
      }
      setActiveFlipDir(null);
    });
  }, [maxIndex]);

  // Smooth rAF spring-eased page fold completion
  const animateFlipTo = useCallback(
    (dir: FlipDirection, startProgress: number, commit: boolean) => {
      if (flipRafRef.current) {
        cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      const targetProgress = commit ? 1 : 0;
      const distance = Math.abs(targetProgress - startProgress);
      const duration = Math.max(180, Math.round(FLIP_DURATION_MS * Math.max(0.42, distance)));
      const startTime = performance.now();

      pendingFlipRef.current = { dir, progress: startProgress, animating: true, commit };

      const easeOutPaper = (t: number) => 1 - Math.pow(1 - t, 3.2);

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = clamp(elapsed / duration, 0, 1);
        const eased = easeOutPaper(t);
        const curP = startProgress + (targetProgress - startProgress) * eased;
        if (pendingFlipRef.current) pendingFlipRef.current.progress = curP;
        paintFold(dir, curP);

        if (t < 1) {
          flipRafRef.current = requestAnimationFrame(step);
        } else {
          flipRafRef.current = null;
          pendingFlipRef.current = null;
          flushSync(() => {
            if (commit) {
              const nextIdx =
                dir === 'next'
                  ? Math.min(maxIndex, currentIndexRef.current + 1)
                  : Math.max(0, currentIndexRef.current - 1);
              currentIndexRef.current = nextIdx;
              setCurrentIndex(nextIdx);
            }
            setActiveFlipDir(null);
          });
        }
      };

      flipRafRef.current = requestAnimationFrame(step);
    },
    [maxIndex, paintFold]
  );

  // Trigger smooth page fold from bottom arrow buttons or keyboard arrows
  const triggerFlip = useCallback(
    (dir: FlipDirection) => {
      if (isLoading || loadError || numPages === 0) return;

      // If user clicks arrows rapidly, finish current fold cleanly first so buttons NEVER feel stuck
      if (pendingFlipRef.current) {
        settlePendingFlip();
      }

      const curIdx = currentIndexRef.current;
      const canGo = dir === 'next' ? curIdx < maxIndex : curIdx > 0;
      if (!canGo) return;

      flushSync(() => {
        setActiveFlipDir(dir);
      });
      paintFold(dir, 0);
      animateFlipTo(dir, 0, true);
    },
    [isLoading, loadError, numPages, maxIndex, settlePendingFlip, paintFold, animateFlipTo]
  );

  // Keyboard shortcuts: ArrowLeft / ArrowRight / Escape / Ctrl+, Ctrl-, Ctrl+0
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerFlip('next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerFlip('prev');
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        applyZoom(zoomRef.current + ZOOM_STEP, undefined, undefined, true);
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        applyZoom(zoomRef.current - ZOOM_STEP, undefined, undefined, true);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        applyZoom(1, undefined, undefined, true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, triggerFlip, applyZoom]);

  // Pointer handlers:
  // - 2 fingers: smooth pinch-to-zoom ONLY the book
  // - 1 finger/mouse while zoomed in (>1.02x): smooth pan across the page
  // - 1 finger/mouse at 1x zoom: silky real-book hold-and-drag page fold
  // - Double tap / double click: toggle quick zoom (1x <-> 1.85x)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLoading || loadError || numPages === 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Start 2-finger touch pinch zoom
    if (activePointersRef.current.size === 2) {
      dragRef.current.active = false;
      if (pendingFlipRef.current && !pendingFlipRef.current.animating) {
        animateFlipTo(pendingFlipRef.current.dir, pendingFlipRef.current.progress, false);
      }
      const pts = Array.from(activePointersRef.current.values()) as Array<{ x: number; y: number }>;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = {
        initialDist: Math.max(10, dist),
        initialZoom: zoomRef.current,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        initialPanX: panRef.current.x,
        initialPanY: panRef.current.y,
      };
      return;
    }

    // Check double-tap / double-click zoom toggle
    const now = performance.now();
    const lastTap = lastTapRef.current;
    if (
      now - lastTap.time < 280 &&
      Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 32
    ) {
      lastTapRef.current = { time: 0, x: 0, y: 0 };
      const targetZ = zoomRef.current > 1.25 ? 1 : 1.85;
      applyZoom(targetZ, e.clientX, e.clientY, true);
      return;
    }
    lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };

    // If zoomed in, drag pans the enlarged book instead of flipping
    if (zoomRef.current > 1.02) {
      dragRef.current = {
        active: true,
        mode: 'pan',
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastTime: now,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
        dir: null,
        progress: 0,
        pageWidth: pageW,
        velocity: 0,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      return;
    }

    // Finish any prior flip smoothly if grabbing quickly
    if (pendingFlipRef.current) {
      settlePendingFlip();
    }

    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    const hitLeft = isSpread && currentIndex === 0 ? rect.left + rect.width / 2 : rect.left;
    // Ensure pointer started reasonably near/on the visible book or closed cover
    if (
      e.clientX < hitLeft - 24 ||
      e.clientX > rect.right + 24 ||
      e.clientY < rect.top - 24 ||
      e.clientY > rect.bottom + 24
    ) {
      return;
    }

    const relX = (e.clientX - rect.left) / rect.width;
    let initialDir: FlipDirection | null = null;
    if (isSpread) {
      if (currentIndex === 0) {
        // Closed front cover: grabbing anywhere on the cover opens the book forward (to Page 2–3)
        if (maxIndex > 0) initialDir = 'next';
      } else {
        if (relX >= 0.5 && currentIndex < maxIndex) initialDir = 'next';
        else if (relX < 0.5 && currentIndex > 0) initialDir = 'prev';
      }
      if (!initialDir) return;
    }

    dragRef.current = {
      active: true,
      mode: 'flip',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: now,
      startPanX: 0,
      startPanY: 0,
      dir: initialDir,
      progress: 0,
      pageWidth: isSpread ? rect.width / 2 : rect.width,
      velocity: 0,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Active 2-finger pinch zoom
    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(activePointersRef.current.values()) as Array<{ x: number; y: number }>;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleFactor = dist / pinchRef.current.initialDist;
      const targetZ = clamp(pinchRef.current.initialZoom * scaleFactor, MIN_ZOOM, MAX_ZOOM);

      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const cx = pinchRef.current.midX - (rect.left + rect.width / 2);
        const cy = pinchRef.current.midY - (rect.top + rect.height / 2);
        const ratio = targetZ / pinchRef.current.initialZoom;
        const curMidX = (pts[0].x + pts[1].x) / 2;
        const curMidY = (pts[0].y + pts[1].y) / 2;
        const rawX =
          cx - (cx - pinchRef.current.initialPanX) * ratio + (curMidX - pinchRef.current.midX);
        const rawY =
          cy - (cy - pinchRef.current.initialPanY) * ratio + (curMidY - pinchRef.current.midY);
        const safePan = clampPan(rawX, rawY, targetZ);
        setIsSmoothZoom(false);
        setZoom(targetZ);
        setPan(safePan);
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    if (drag.mode === 'pan') {
      const nextPan = clampPan(
        drag.startPanX + (e.clientX - drag.startX),
        drag.startPanY + (e.clientY - drag.startY),
        zoomRef.current
      );
      setIsSmoothZoom(false);
      setPan(nextPan);
      return;
    }

    if (drag.mode === 'flip') {
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime);
      drag.velocity = (e.clientX - drag.lastX) / dt;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      const dx = e.clientX - drag.startX;

      if (!drag.dir) {
        if (Math.abs(dx) < 8) return;
        if (dx < 0 && currentIndex < maxIndex) drag.dir = 'next';
        else if (dx > 0 && currentIndex > 0) drag.dir = 'prev';
        else return;
      }

      const rawProgress = drag.dir === 'next' ? -dx / drag.pageWidth : dx / drag.pageWidth;
      const progress = clamp(rawProgress, 0, 1);
      drag.progress = progress;

      // Mount turning leaf once synchronously on drag start, then paint directly via DOM ref!
      if (!pendingFlipRef.current && progress > 0.005) {
        pendingFlipRef.current = {
          dir: drag.dir,
          progress,
          animating: false,
          commit: false,
        };
        flushSync(() => {
          setActiveFlipDir(drag.dir);
        });
      }

      if (pendingFlipRef.current) {
        pendingFlipRef.current.progress = progress;
        paintFold(drag.dir, progress);
      }
    }
  };

  const handleStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (drag.mode === 'flip' && drag.dir && pendingFlipRef.current) {
      const flicked =
        drag.dir === 'next' ? drag.velocity < -0.32 : drag.velocity > 0.32;
      const shouldCommit = drag.progress > 0.16 || (drag.progress > 0.05 && flicked);
      animateFlipTo(drag.dir, drag.progress, shouldCommit);
    }
  };

  // Resolve front cover & strictly interior page numbers (PDF Page 1 NEVER repeats inside!)
  const coverSrc = ebook.front_cover_url || pageImages[1];
  const isOpeningCover = isSpread && activeFlipDir === 'next' && currentIndex === 0;
  const isClosingCover = isSpread && activeFlipDir === 'prev' && currentIndex === 1;
  const isMobileOpeningCover = !isSpread && activeFlipDir === 'next' && currentIndex === 0;
  const isMobileClosingCover = !isSpread && activeFlipDir === 'prev' && currentIndex === 1;

  const curLeftNum = isSpread ? (currentIndex === 0 ? null : currentIndex * 2) : null;
  const curRightNum = isSpread
    ? currentIndex === 0
      ? null
      : currentIndex * 2 + 1 <= numPages
        ? currentIndex * 2 + 1
        : null
    : currentIndex === 0
      ? null
      : currentIndex + 1;

  const nextLeftNum = isSpread
    ? (currentIndex + 1) * 2 <= numPages
      ? (currentIndex + 1) * 2
      : null
    : null;
  const nextRightNum = isSpread
    ? (currentIndex + 1) * 2 + 1 <= numPages
      ? (currentIndex + 1) * 2 + 1
      : null
    : currentIndex + 2 <= numPages
      ? currentIndex + 2
      : null;

  const prevLeftNum = isSpread
    ? currentIndex >= 2 && (currentIndex - 1) * 2 >= 2
      ? (currentIndex - 1) * 2
      : null
    : null;
  const prevRightNum = isSpread
    ? currentIndex >= 2 && (currentIndex - 1) * 2 + 1 <= numPages
      ? (currentIndex - 1) * 2 + 1
      : null
    : currentIndex >= 2
      ? currentIndex
      : null;

  const activeLabel = (() => {
    if (!numPages) return '—';
    if (currentIndex === 0) return `Cover / ${numPages}`;
    if (isSpread) {
      const p1 = currentIndex * 2;
      const p2 = Math.min(numPages, p1 + 1);
      return p1 === p2 ? `${p1} / ${numPages}` : `${p1}–${p2} / ${numPages}`;
    }
    return `${currentIndex + 1} / ${numPages}`;
  })();

  const canPrev = currentIndex > 0;
  const canNext = currentIndex < maxIndex;
  const zoomPercent = Math.round(zoom * 100);
  const restingBookShiftX = isSpread && currentIndex === 0 ? -scaledPageW / 2 : 0;
  const showStaticLeft =
    isSpread && currentIndex > 0 && !isClosingCover && !isOpeningCover;

  const readerContent = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${ebook.title}`}
      className="fixed inset-0 h-[100dvh] w-full z-[9999] flex flex-col bg-[#111214] text-white select-none overflow-hidden"
    >
      {/* Top Bar: Title + Zoom Controls + Close */}
      <div className="relative z-40 shrink-0 min-h-[60px] pt-[env(safe-area-inset-top)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-white/[0.08] bg-[#111214]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <BookOpen className="h-4 w-4 text-[#8AB4F8] shrink-0" />
          <h2 className="font-display font-semibold text-sm sm:text-base text-white truncate">
            {ebook.title}
          </h2>
        </div>

        {/* Book Zoom Controls */}
        {!isLoading && !loadError && (
          <div className="flex items-center gap-1 bg-white/[0.06] rounded-full px-1 py-1 shrink-0">
            <button
              type="button"
              onClick={() => applyZoom(zoom - ZOOM_STEP, undefined, undefined, true)}
              disabled={zoom <= MIN_ZOOM + 0.01}
              aria-label="Zoom out book"
              className="h-8 w-8 rounded-full hover:bg-white/[0.12] disabled:opacity-30 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer touch-manipulation"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => applyZoom(1, undefined, undefined, true)}
              title="Reset zoom"
              aria-label="Reset zoom to 100%"
              className="min-w-[46px] px-1.5 h-8 rounded-full hover:bg-white/[0.1] text-xs font-sans font-medium text-zinc-200 tabular-nums transition-colors cursor-pointer touch-manipulation"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => applyZoom(zoom + ZOOM_STEP, undefined, undefined, true)}
              disabled={zoom >= MAX_ZOOM - 0.01}
              aria-label="Zoom in book"
              className="h-8 w-8 rounded-full hover:bg-white/[0.12] disabled:opacity-30 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer touch-manipulation"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => applyZoom(1, undefined, undefined, true)}
                aria-label="Fit book to screen"
                className="hidden sm:flex h-8 w-8 rounded-full hover:bg-white/[0.12] items-center justify-center text-zinc-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close reader"
          className="h-9 w-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-[0.95] flex items-center justify-center text-zinc-200 hover:text-white transition-all cursor-pointer shrink-0 touch-manipulation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Center Book Stage (handles zoom, pan, pinch, and drag-to-fold) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerEnd}
        onPointerCancel={handleStagePointerEnd}
        style={{ touchAction: 'none' }}
        className={`relative z-10 flex-1 flex items-center justify-center overflow-hidden ${
          zoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 text-zinc-400">
            <Loader2 className="h-7 w-7 animate-spin text-[#8AB4F8]" />
            <p className="text-sm font-sans">Opening book...</p>
          </div>
        ) : loadError ? (
          <div className="max-w-sm text-center space-y-3 px-4">
            <p className="text-sm font-sans text-zinc-200">{loadError}</p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#2B7EF2] hover:bg-[#1E6FE0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          /* Pan-Only Layer — true layout dimensions keep lossless PDF PNGs razor-sharp at every zoom level! */
          <div
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
              transition: isSmoothZoom ? `transform 200ms ${FLIP_EASING}` : 'none',
            }}
            className="flex items-center justify-center"
          >
            {isSpread ? (
              /* ================= DESKTOP CLOSED COVER / 2-PAGE OPEN BOOK SPREAD ================= */
              <div
                ref={bookRef}
                style={{
                  width: scaledPageW * 2,
                  height: scaledPageH,
                  perspective: `${Math.round(2600 * Math.max(1, zoom))}px`,
                  transform: `translate3d(${restingBookShiftX}px, 0, 0)`,
                }}
                className="relative cursor-grab active:cursor-grabbing"
              >
                {/* Left Half Outer Desk Shadow + Stacked Paper Thickness (fades in when opening cover) */}
                <div
                  ref={openDeskLeftRef}
                  aria-hidden="true"
                  style={{ opacity: currentIndex === 0 ? 0 : 1 }}
                  className="pointer-events-none absolute top-0 bottom-0 left-0 w-1/2"
                >
                  <div className="absolute -left-2.5 right-0 -inset-y-2 rounded-l-[10px] bg-[#1C1E22] shadow-[-18px_32px_68px_-14px_rgba(0,0,0,0.88)]" />
                  <div className="absolute -left-1.5 top-1 bottom-1 w-2 rounded-l-[3px] bg-gradient-to-r from-[#CFC7B9] via-[#E8E2D6] to-[#FAF7F0]" />
                </div>

                {/* Right Half Outer Desk Shadow + Stacked Paper Thickness (always hugs closed cover & open right side) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 right-0 w-1/2"
                >
                  <div
                    className={`absolute left-0 -right-2.5 -inset-y-2 bg-[#1C1E22] shadow-[18px_32px_68px_-14px_rgba(0,0,0,0.88)] ${
                      currentIndex === 0 && !activeFlipDir
                        ? '-left-2 rounded-[10px]'
                        : 'rounded-r-[10px]'
                    }`}
                  />
                  <div className="absolute -right-1.5 top-1 bottom-1 w-2 rounded-r-[3px] bg-gradient-to-l from-[#CFC7B9] via-[#E8E2D6] to-[#FAF7F0]" />
                </div>

                {/* Static Base Left Page (hidden on closed cover & during cover open/close flips) */}
                {showStaticLeft && (
                  <div
                    style={{ width: scaledPageW, height: scaledPageH }}
                    className="absolute top-0 left-0 overflow-hidden rounded-l-[4px]"
                  >
                    <RenderedPageFace
                      src={
                        activeFlipDir === 'prev'
                          ? prevLeftNum
                            ? pageImages[prevLeftNum]
                            : undefined
                          : curLeftNum
                            ? pageImages[curLeftNum]
                            : undefined
                      }
                      pageNumber={activeFlipDir === 'prev' ? prevLeftNum : curLeftNum}
                      side="left"
                    />
                    {activeFlipDir === 'next' && (
                      <div
                        ref={castShadowRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                      />
                    )}
                  </div>
                )}

                {/* Static Base Right Page (shows Front Cover when resting closed; Page 3 when opening!) */}
                <div
                  style={{ width: scaledPageW, height: scaledPageH }}
                  className={`absolute top-0 right-0 overflow-hidden ${
                    currentIndex === 0 && !activeFlipDir
                      ? 'rounded-r-[6px] rounded-l-[3px]'
                      : 'rounded-r-[4px]'
                  }`}
                >
                  {currentIndex === 0 && activeFlipDir !== 'next' ? (
                    <FrontCoverFace
                      src={coverSrc}
                      title={ebook.title}
                      isCustomCover={hasCustomCover}
                      isLoadingFallback={!hasCustomCover && !pageImages[1]}
                    />
                  ) : (
                    <RenderedPageFace
                      src={
                        activeFlipDir === 'next'
                          ? nextRightNum
                            ? pageImages[nextRightNum]
                            : undefined
                          : curRightNum
                            ? pageImages[curRightNum]
                            : undefined
                      }
                      pageNumber={activeFlipDir === 'next' ? nextRightNum : curRightNum}
                      side="right"
                    />
                  )}
                  {activeFlipDir === 'prev' && (
                    <div
                      ref={castShadowRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                </div>

                {/* 3D Folding Leaf (Forward: Right -> Left; opens Cover -> Page 2–3 on view 0!) */}
                {activeFlipDir === 'next' && (
                  <div
                    ref={leafRef}
                    style={{
                      width: scaledPageW,
                      height: scaledPageH,
                      left: scaledPageW,
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      transform: 'translate3d(0,0,0) rotateY(0deg)',
                      zIndex: 20,
                    }}
                    className="pointer-events-none absolute top-0 will-change-transform"
                  >
                    <div
                      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                      className={`absolute inset-0 overflow-hidden shadow-[8px_0_28px_rgba(0,0,0,0.34)] ${
                        isOpeningCover ? 'rounded-r-[6px] rounded-l-[3px]' : 'rounded-r-[4px]'
                      }`}
                    >
                      {isOpeningCover ? (
                        <FrontCoverFace
                          src={coverSrc}
                          title={ebook.title}
                          isCustomCover={hasCustomCover}
                          isLoadingFallback={!hasCustomCover && !pageImages[1]}
                        />
                      ) : (
                        <RenderedPageFace
                          src={curRightNum ? pageImages[curRightNum] : undefined}
                          pageNumber={curRightNum}
                          side="right"
                        />
                      )}
                      <div
                        ref={frontShadeRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                      />
                    </div>
                    <div
                      style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                      className="absolute inset-0 overflow-hidden rounded-l-[4px] shadow-[-8px_0_28px_rgba(0,0,0,0.34)]"
                    >
                      <RenderedPageFace
                        src={nextLeftNum ? pageImages[nextLeftNum] : undefined}
                        pageNumber={nextLeftNum}
                        side="left"
                      />
                      <div
                        ref={backShadeRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                      />
                    </div>
                  </div>
                )}

                {/* 3D Folding Leaf (Backward: Left -> Right; closes Page 2 back to Cover on view 1!) */}
                {activeFlipDir === 'prev' && (
                  <div
                    ref={leafRef}
                    style={{
                      width: scaledPageW,
                      height: scaledPageH,
                      left: 0,
                      transformOrigin: 'right center',
                      transformStyle: 'preserve-3d',
                      transform: 'translate3d(0,0,0) rotateY(0deg)',
                      zIndex: 20,
                    }}
                    className="pointer-events-none absolute top-0 will-change-transform"
                  >
                    <div
                      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                      className="absolute inset-0 overflow-hidden rounded-l-[4px] shadow-[-8px_0_28px_rgba(0,0,0,0.34)]"
                    >
                      <RenderedPageFace
                        src={curLeftNum ? pageImages[curLeftNum] : undefined}
                        pageNumber={curLeftNum}
                        side="left"
                      />
                      <div
                        ref={frontShadeRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                      />
                    </div>
                    <div
                      style={{
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                      className={`absolute inset-0 overflow-hidden shadow-[8px_0_28px_rgba(0,0,0,0.34)] ${
                        isClosingCover ? 'rounded-r-[6px] rounded-l-[3px]' : 'rounded-r-[4px]'
                      }`}
                    >
                      {isClosingCover ? (
                        <FrontCoverFace
                          src={coverSrc}
                          title={ebook.title}
                          isCustomCover={hasCustomCover}
                          isLoadingFallback={!hasCustomCover && !pageImages[1]}
                        />
                      ) : (
                        <RenderedPageFace
                          src={prevRightNum ? pageImages[prevRightNum] : undefined}
                          pageNumber={prevRightNum}
                          side="right"
                        />
                      )}
                      <div
                        ref={backShadeRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                      />
                    </div>
                  </div>
                )}

                {/* Center Spine Crease (hidden when closed) */}
                <div
                  ref={centerSpineRef}
                  aria-hidden="true"
                  style={{ opacity: currentIndex === 0 ? 0 : 1 }}
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-black/25 z-30"
                />
              </div>
            ) : (
              /* ================= MOBILE CLOSED COVER / 1-PAGE BOOK VIEW ================= */
              <div
                ref={bookRef}
                style={{
                  width: scaledPageW,
                  height: scaledPageH,
                  perspective: `${Math.round(2000 * Math.max(1, zoom))}px`,
                }}
                className="relative"
              >
                {/* Hardcover stacked paper right edge on mobile closed cover */}
                {currentIndex === 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1 top-1.5 bottom-1.5 w-1.5 rounded-r-[3px] bg-gradient-to-l from-[#CFC7B9] via-[#E8E2D6] to-[#FAF7F0]"
                  />
                )}

                {/* Underneath Revealed Page (Cover when resting at view 0; Page 2 when opening!) */}
                <div className="absolute inset-0 rounded-[8px] overflow-hidden shadow-[0_24px_60px_-14px_rgba(0,0,0,0.88)]">
                  {currentIndex === 0 && activeFlipDir !== 'next' ? (
                    <FrontCoverFace
                      src={coverSrc}
                      title={ebook.title}
                      isCustomCover={hasCustomCover}
                      isLoadingFallback={!hasCustomCover && !pageImages[1]}
                    />
                  ) : (
                    <RenderedPageFace
                      src={
                        activeFlipDir === 'next'
                          ? nextRightNum
                            ? pageImages[nextRightNum]
                            : undefined
                          : curRightNum
                            ? pageImages[curRightNum]
                            : undefined
                      }
                      pageNumber={activeFlipDir === 'next' ? nextRightNum : curRightNum}
                      side="single"
                    />
                  )}
                  {activeFlipDir === 'next' && (
                    <div
                      ref={castShadowRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                </div>

                {/* Turning Page Forward (Cover -> Page 2 on view 0!) */}
                {activeFlipDir === 'next' && (
                  <div
                    ref={leafRef}
                    style={{
                      transformOrigin: 'left center',
                      transform: 'translate3d(0,0,0) rotateY(0deg)',
                      zIndex: 20,
                    }}
                    className="pointer-events-none absolute inset-0 rounded-[8px] overflow-hidden shadow-[14px_0_34px_rgba(0,0,0,0.48)] will-change-transform"
                  >
                    {isMobileOpeningCover ? (
                      <FrontCoverFace
                        src={coverSrc}
                        title={ebook.title}
                        isCustomCover={hasCustomCover}
                        isLoadingFallback={!hasCustomCover && !pageImages[1]}
                      />
                    ) : (
                      <RenderedPageFace
                        src={curRightNum ? pageImages[curRightNum] : undefined}
                        pageNumber={curRightNum}
                        side="single"
                      />
                    )}
                    <div
                      ref={frontShadeRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    />
                  </div>
                )}

                {/* Incoming Previous Page Backward (Page 2 -> Cover on view 1!) */}
                {activeFlipDir === 'prev' && (
                  <div
                    ref={leafRef}
                    style={{
                      transformOrigin: 'left center',
                      transform: 'translate3d(0,0,0) rotateY(-118deg)',
                      zIndex: 20,
                    }}
                    className="pointer-events-none absolute inset-0 rounded-[8px] overflow-hidden shadow-[14px_0_34px_rgba(0,0,0,0.48)] will-change-transform"
                  >
                    {isMobileClosingCover ? (
                      <FrontCoverFace
                        src={coverSrc}
                        title={ebook.title}
                        isCustomCover={hasCustomCover}
                        isLoadingFallback={!hasCustomCover && !pageImages[1]}
                      />
                    ) : (
                      <RenderedPageFace
                        src={prevRightNum ? pageImages[prevRightNum] : undefined}
                        pageNumber={prevRightNum}
                        side="single"
                      />
                    )}
                    <div
                      ref={frontShadeRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Arrow Controls (always above zoomed book layer, safe-area aware) */}
      <div className="relative z-40 shrink-0 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-6 border-t border-white/[0.08] bg-[#111214]">
        <button
          type="button"
          onClick={() => triggerFlip('prev')}
          disabled={!canPrev}
          aria-label="Previous page"
          className="h-12 w-12 rounded-full bg-white/[0.12] hover:bg-white/[0.22] disabled:opacity-25 disabled:pointer-events-none active:scale-[0.92] flex items-center justify-center text-white transition-all cursor-pointer touch-manipulation"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <span className="min-w-[88px] text-center font-sans text-xs sm:text-sm font-medium text-zinc-200 tabular-nums">
          {activeLabel}
        </span>

        <button
          type="button"
          onClick={() => triggerFlip('next')}
          disabled={!canNext}
          aria-label="Next page"
          className="h-12 w-12 rounded-full bg-white/[0.12] hover:bg-white/[0.22] disabled:opacity-25 disabled:pointer-events-none active:scale-[0.92] flex items-center justify-center text-white transition-all cursor-pointer touch-manipulation"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(readerContent, document.body);
}
