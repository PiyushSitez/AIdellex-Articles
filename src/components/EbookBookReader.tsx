import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Ebook } from '../types';
import { playPageTurnSound, unlockPageTurnAudio } from '../lib/pageTurnSound';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface EbookBookReaderProps {
  ebook: Ebook;
  onClose: () => void;
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.25;
const ZOOM_OVERLAY_THRESHOLD = 1.04;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TOP_BAR_H = 60;
const BOTTOM_BAR_H = 74;
const VERT_PAD = 18;
const MIN_SPREAD_PAGE_W = 270;

function computeBookLayout(vpW: number, vpH: number, aspect: number) {
  const safeAspect = clamp(aspect || 0.72, 0.56, 1.45);
  const availH = Math.max(220, vpH - TOP_BAR_H - BOTTOM_BAR_H - VERT_PAD * 2);

  // Comfortable breathing room on left & right sides when showing two pages side-by-side
  const spreadSidePad = vpW >= 1080 ? 56 : vpW >= 820 ? 36 : vpW >= 680 ? 28 : 20;
  const maxSpreadPageW = Math.min((vpW - spreadSidePad * 2) / 2, 580);
  const twoPageW = Math.min(availH * safeAspect, maxSpreadPageW);

  // Show both pages side-by-side whenever the display fits left + right pages with breathing room left over:
  // 1) Tablets, foldables, laptops & desktops where each page stays comfortably readable (>= 270px wide)
  // 2) Wide landscape screens (e.g. phone sideways >= 600px) where significant empty side space remains
  const hasComfortableSpread =
    twoPageW >= MIN_SPREAD_PAGE_W && twoPageW * 2 + spreadSidePad * 2 <= vpW;
  const hasLandscapeRoom =
    vpW >= 600 && twoPageW >= 145 && vpW - twoPageW * 2 >= 120;

  if (hasComfortableSpread || hasLandscapeRoom) {
    return {
      isSpread: true,
      pageW: Math.round(twoPageW),
      pageH: Math.round(twoPageW / safeAspect),
      sidePad: spreadSidePad,
    };
  }

  // Compact / mobile screen: show 1 full, readable page
  const singleSidePad = vpW >= 520 ? 20 : 12;
  const singleAvailW = Math.max(240, vpW - singleSidePad * 2);
  let pageH = availH;
  let pageW = pageH * safeAspect;
  if (pageW > singleAvailW) {
    pageW = singleAvailW;
    pageH = pageW / safeAspect;
  }

  return {
    isSpread: false,
    pageW: Math.round(pageW),
    pageH: Math.round(pageH),
    sidePad: singleSidePad,
  };
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function ZoomedPageFace({
  src,
  alt,
  side,
  isCustomCover = false,
}: {
  src?: string;
  alt: string;
  side: 'left' | 'right' | 'single' | 'cover';
  isCustomCover?: boolean;
}) {
  const isCover = side === 'cover';
  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        isCover && isCustomCover ? 'bg-[#181A1F]' : 'bg-[#FFFDF9]'
      }`}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={`w-full h-full block pointer-events-none select-none ${
            isCover && isCustomCover ? 'object-cover' : 'object-contain bg-[#FFFDF9]'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#FAF7F0] text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin opacity-60" />
        </div>
      )}

      {isCover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[14%]"
          style={{
            background:
              'linear-gradient(to right, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.16) 15%, rgba(255,255,255,0.18) 23%, rgba(0,0,0,0.22) 32%, rgba(0,0,0,0) 100%)',
          }}
        />
      )}

      {(side === 'left' || side === 'right') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              side === 'left'
                ? 'linear-gradient(to left, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4%, rgba(255,255,255,0.08) 9%, rgba(255,255,255,0) 18%)'
                : 'linear-gradient(to right, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4%, rgba(255,255,255,0.08) 9%, rgba(255,255,255,0) 18%)',
          }}
        />
      )}
    </div>
  );
}

/**
 * Normalizes a StPageFlip slot index to the canonical left page of its desktop spread.
 * Slot 0 = Front Cover (closed alone).
 * Slot 1,2 = Spread (PDF Page 2, 3); Slot 3,4 = Spread (PDF Page 4, 5); etc.
 */
function getDesktopSpreadSlots(slot: number, numPages: number): { leftSlot: number | null; rightSlot: number | null } {
  if (slot <= 0) return { leftSlot: null, rightSlot: null };
  const leftSlot = slot % 2 === 1 ? slot : slot - 1;
  if (numPages % 2 === 0 && leftSlot === numPages - 1) {
    return { leftSlot, rightSlot: null };
  }
  const rightSlot = leftSlot + 1 < numPages ? leftSlot + 1 : null;
  return { leftSlot, rightSlot };
}

export function EbookBookReader({ ebook, onClose }: EbookBookReaderProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageAspect, setPageAspect] = useState(0.72);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Dynamically decide single-page (compact/mobile) vs two-page spread (space left on both sides)
  const { isSpread, pageW, pageH } = computeBookLayout(viewport.w, viewport.h, pageAspect);

  // Slot 0 = Front Cover (custom uploaded cover OR PDF Page 1).
  // Slot k (k >= 1) = PDF Page k + 1 (so PDF Page 1 NEVER repeats inside!).
  const [currentSlot, setCurrentSlot] = useState(0);
  const [pageImages, setPageImages] = useState<Record<number, string>>({});

  // Smooth entrance / exit state
  const [isEntered, setIsEntered] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  // Zoom & pan state (book-only zoom, NEVER browser page zoom)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isSmoothZoom, setIsSmoothZoom] = useState(false);

  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const currentSlotRef = useRef(0);
  const numPagesRef = useRef(0);
  const isSpreadRef = useRef(isSpread);
  zoomRef.current = zoom;
  panRef.current = pan;
  currentSlotRef.current = currentSlot;
  numPagesRef.current = numPages;
  isSpreadRef.current = isSpread;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const flipMountRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const pageImgElsRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const builtConfigRef = useRef<{ w: number; h: number; isSpread: boolean; numPages: number } | null>(null);
  const resizeTimerRef = useRef<number | null>(null);
  const [flipSizeVersion, setFlipSizeVersion] = useState(0);

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const docVersionRef = useRef(0);
  const renderedWidthRef = useRef<Map<number, number>>(new Map());
  const inFlightRef = useRef<Set<number>>(new Set());
  const queuedTargetRef = useRef<Map<number, number>>(new Map());
  const blobUrlsRef = useRef<Map<number, string>>(new Map());
  const zoomRenderTimerRef = useRef<number | null>(null);
  const bgQueueTimerRef = useRef<number | null>(null);
  const isFlippingRef = useRef(false);
  const isMountedRef = useRef(true);
  const lastSoundAtRef = useRef(0);
  const soundPlayedForFlipRef = useRef(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aidellex-ebook-sound') !== 'off';
    } catch {
      return true;
    }
  });
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const triggerTurnSound = useCallback((isHardcover = false) => {
    if (!soundEnabledRef.current) return;
    const now = performance.now();
    if (now - lastSoundAtRef.current < 190) return;
    lastSoundAtRef.current = now;
    playPageTurnSound({ isHardcover });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      try {
        localStorage.setItem('aidellex-ebook-sound', next ? 'on' : 'off');
      } catch {
        // Ignore storage restrictions
      }
      if (next) {
        unlockPageTurnAudio();
        playPageTurnSound({ isHardcover: false });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (bgQueueTimerRef.current) window.clearTimeout(bgQueueTimerRef.current);
    };
  }, []);

  // Touch pinch & zoom-pan pointer state
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    initialDist: number;
    initialZoom: number;
    midX: number;
    midY: number;
    initialPanX: number;
    initialPanY: number;
  } | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
  });
  const [isPinching, setIsPinching] = useState(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const zoomSnapTimerRef = useRef<number | null>(null);

  const hasCustomCover = Boolean(ebook.front_cover_url);
  const isZoomedCrisp = zoom > ZOOM_OVERLAY_THRESHOLD;
  const isClosedCover = currentSlot === 0;

  // Smooth open/close transition
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsEntered(true));
    return () => {
      cancelAnimationFrame(raf);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setIsEntered(false);
    closeTimerRef.current = window.setTimeout(() => onClose(), 180);
  }, [isClosing, onClose]);

  // Track viewport size & debounce PageFlip rebuild on large resize / breakpoint switch
  useEffect(() => {
    const handleResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      setViewport({ w: nextW, h: nextH });

      if (resizeTimerRef.current) window.clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = window.setTimeout(() => {
        resizeTimerRef.current = null;
        setFlipSizeVersion((v) => v + 1);
      }, 160);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimerRef.current) window.clearTimeout(resizeTimerRef.current);
    };
  }, []);

  // Page dimensions & spread mode are dynamically computed by computeBookLayout above

  const scaledPageW = Math.round(pageW * zoom);
  const scaledPageH = Math.round(pageH * zoom);
  const isStandaloneBack =
    isSpread && numPages >= 2 && numPages % 2 === 0 && currentSlot === numPages - 1;
  const bookTotalW = isSpread && !isClosedCover && !isStandaloneBack ? pageW * 2 : pageW;
  const bookTotalH = pageH;

  const clampPan = useCallback(
    (nextX: number, nextY: number, z: number) => {
      if (z <= 1.001) return { x: 0, y: 0 };
      const scaledW = bookTotalW * z;
      const scaledH = bookTotalH * z;
      const stageRect = stageRef.current?.getBoundingClientRect();
      const stageW = stageRect?.width ?? viewport.w;
      const stageH = stageRect?.height ?? Math.max(220, viewport.h - TOP_BAR_H - BOTTOM_BAR_H);
      const maxX = scaledW > stageW ? (scaledW - stageW) / 2 + 24 : 0;
      const maxY = scaledH > stageH ? (scaledH - stageH) / 2 + 24 : 0;
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    [bookTotalW, bookTotalH, viewport.w, viewport.h]
  );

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
      zoomRef.current = clampedZ;
      panRef.current = safePan;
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

  // Lock background page scroll + prevent browser gesture zoom
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    const blockGesture = (e: Event) => e.preventDefault();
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

  // Intercept Ctrl+Wheel / Trackpad pinch to zoom ONLY the book (NEVER webpage zoom)
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const delta = clamp(-e.deltaY, -180, 180);
        const factor = Math.exp(delta * 0.0038);
        applyZoom(zoomRef.current * factor, e.clientX, e.clientY, false);
        return;
      }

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

  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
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
    setCurrentSlot(0);
    currentSlotRef.current = 0;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    renderedWidthRef.current.clear();
    inFlightRef.current.clear();
    queuedTargetRef.current.clear();
    pageImgElsRef.current.clear();
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current.clear();
    setPageImages({});

    const loadingTask = pdfjsLib.getDocument({ url: ebook.pdf_url });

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
          // Keep default portrait aspect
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
      if (zoomSnapTimerRef.current) window.clearTimeout(zoomSnapTimerRef.current);
      if (zoomRenderTimerRef.current) window.clearTimeout(zoomRenderTimerRef.current);
      pdfDocRef.current = null;
      loadingTask.destroy().catch(() => {});
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current.clear();
    };
  }, [ebook.pdf_url]);

  // Render PDF page to crisp lossless PNG Blob URL (razor-sharp up to 3x zoom!)
  const renderPage = useCallback(async (pageNum: number, minTargetWidth = 1080) => {
    const pdf = pdfDocRef.current;
    const myVersion = docVersionRef.current;
    if (!pdf || pageNum < 1 || pageNum > pdf.numPages) return;

    const isMobileLayout = !isSpreadRef.current;
    const MAX_CANVAS_WIDTH = isMobileLayout ? 2200 : 3400;
    const MAX_CANVAS_PIXELS = isMobileLayout ? 7_500_000 : 12_000_000;
    const clampedTarget = Math.min(MAX_CANVAS_WIDTH, Math.max(720, Math.round(minTargetWidth)));

    const prevWidth = renderedWidthRef.current.get(pageNum) || 0;
    if (prevWidth >= clampedTarget - 60) return;

    if (inFlightRef.current.has(pageNum)) {
      const existingQueued = queuedTargetRef.current.get(pageNum) || 0;
      if (clampedTarget > existingQueued) {
        queuedTargetRef.current.set(pageNum, clampedTarget);
      }
      return;
    }

    inFlightRef.current.add(pageNum);
    let canvas: HTMLCanvasElement | null = null;
    try {
      const page = await pdf.getPage(pageNum);
      if (docVersionRef.current !== myVersion || !pdfDocRef.current) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const rawScale = clampedTarget / Math.max(1, baseViewport.width);
      let vp = page.getViewport({ scale: rawScale });

      const totalPixels = vp.width * vp.height;
      if (totalPixels > MAX_CANVAS_PIXELS) {
        const shrink = Math.sqrt(MAX_CANVAS_PIXELS / totalPixels);
        vp = page.getViewport({ scale: rawScale * shrink });
      }

      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const renderedW = canvas.width;

      await page.render({
        canvas,
        viewport: vp,
        background: '#FFFDF9',
      }).promise;

      if (docVersionRef.current !== myVersion || !pdfDocRef.current) return;

      // Fast, low-RAM WebP at 1x browsing resolution; lossless PNG for razor-sharp zoomed reading
      const useLossless = renderedW > 1350;
      const mimeType = useLossless ? 'image/png' : 'image/webp';
      let blob = await new Promise<Blob | null>((resolve) => {
        canvas?.toBlob((b) => resolve(b), mimeType, useLossless ? undefined : 0.88);
      });
      // Safe fallback to PNG if browser doesn't support WebP canvas encoding
      if (!blob && mimeType !== 'image/png') {
        blob = await new Promise<Blob | null>((resolve) => {
          canvas?.toBlob((b) => resolve(b), 'image/png');
        });
      }

      // Immediately release mobile canvas backing store RAM instead of waiting for GC
      canvas.width = 0;
      canvas.height = 0;
      canvas = null;

      if (!blob || docVersionRef.current !== myVersion) return;

      const objectUrl = URL.createObjectURL(blob);
      const prevUrl = blobUrlsRef.current.get(pageNum);
      blobUrlsRef.current.set(pageNum, objectUrl);
      renderedWidthRef.current.set(pageNum, renderedW);

      // Update StPageFlip live DOM img immediately (zero flipbook re-init!)
      const liveImg = pageImgElsRef.current.get(pageNum);
      if (liveImg) {
        liveImg.src = objectUrl;
        liveImg.style.opacity = '1';
      }

      setPageImages((prev) => ({ ...prev, [pageNum]: objectUrl }));

      if (prevUrl && prevUrl !== objectUrl) {
        window.setTimeout(() => URL.revokeObjectURL(prevUrl), 450);
      }
    } catch (err: any) {
      if (err?.name !== 'RenderingCancelledException' && docVersionRef.current === myVersion) {
        console.error(`Error rendering PDF page ${pageNum}:`, err);
      }
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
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

  // Initialize / rebuild StPageFlip imperatively (React never fights StPageFlip DOM mutations!)
  useEffect(() => {
    const mount = flipMountRef.current;
    if (!mount || isLoading || loadError || numPages <= 0) return;

    const prevCfg = builtConfigRef.current;
    const sizeChanged =
      !prevCfg ||
      prevCfg.isSpread !== isSpread ||
      prevCfg.numPages !== numPages ||
      Math.abs(prevCfg.w - pageW) > 10 ||
      Math.abs(prevCfg.h - pageH) > 10;

    if (!sizeChanged && pageFlipRef.current) return;

    // Destroy prior instance safely before mounting fresh book container
    if (pageFlipRef.current) {
      try {
        pageFlipRef.current.destroy();
      } catch {
        // Ignore teardown issues
      }
      pageFlipRef.current = null;
    }
    pageImgElsRef.current.clear();
    mount.innerHTML = '';

    const bookEl = document.createElement('div');
    bookEl.className = 'aidellex-flipbook';
    bookEl.style.touchAction = 'none';
    mount.appendChild(bookEl);

    const pageNodes: HTMLElement[] = [];

    for (let slot = 0; slot < numPages; slot++) {
      const isCover = slot === 0;
      const isBackStandalone = isSpread && numPages >= 2 && numPages % 2 === 0 && slot === numPages - 1;
      const pdfPageNum = isCover ? (hasCustomCover ? null : 1) : slot + 1;

      const pageDiv = document.createElement('div');
      pageDiv.setAttribute('data-density', isCover || isBackStandalone ? 'hard' : 'soft');
      pageDiv.style.width = `${pageW}px`;
      pageDiv.style.height = `${pageH}px`;
      pageDiv.style.overflow = 'hidden';
      pageDiv.style.backgroundColor = isCover && hasCustomCover ? '#181A1F' : '#FFFDF9';
      pageDiv.style.position = 'relative';
      pageDiv.style.userSelect = 'none';
      pageDiv.style.contain = 'layout paint';
      pageDiv.style.boxShadow =
        isCover && isSpread
          ? '0 18px 42px -12px rgba(0,0,0,0.62)'
          : 'inset 0 0 0 1px rgba(0,0,0,0.035)';

      const img = document.createElement('img');
      img.draggable = false;
      img.decoding = 'async';
      img.alt = isCover ? `${ebook.title} cover` : `Page ${pdfPageNum}`;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.display = 'block';
      img.style.pointerEvents = 'none';
      img.style.userSelect = 'none';
      img.style.objectFit = isCover && hasCustomCover ? 'cover' : 'contain';
      img.style.transform = 'translateZ(0)';
      img.style.backfaceVisibility = 'hidden';

      if (isCover && ebook.front_cover_url) {
        img.src = ebook.front_cover_url;
        img.style.opacity = '1';
      } else if (pdfPageNum) {
        const existingUrl = blobUrlsRef.current.get(pdfPageNum);
        if (existingUrl) {
          img.src = existingUrl;
          img.style.opacity = '1';
        } else {
          img.style.opacity = '0';
        }
        pageImgElsRef.current.set(pdfPageNum, img);
      }

      pageDiv.appendChild(img);

      // Subtle hardcover hinge groove on Front Cover
      if (isCover) {
        const hinge = document.createElement('div');
        hinge.setAttribute('aria-hidden', 'true');
        hinge.style.position = 'absolute';
        hinge.style.top = '0';
        hinge.style.bottom = '0';
        hinge.style.left = '0';
        hinge.style.width = '14%';
        hinge.style.pointerEvents = 'none';
        hinge.style.background =
          'linear-gradient(to right, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.14) 15%, rgba(255,255,255,0.16) 23%, rgba(0,0,0,0.2) 32%, rgba(0,0,0,0) 100%)';
        pageDiv.appendChild(hinge);
      } else if (isSpread) {
        // Subtle realistic inner spine gutter shading
        const isLeftPage = slot % 2 === 1;
        const gutter = document.createElement('div');
        gutter.setAttribute('aria-hidden', 'true');
        gutter.style.position = 'absolute';
        gutter.style.inset = '0';
        gutter.style.pointerEvents = 'none';
        gutter.style.background = isLeftPage
          ? 'linear-gradient(to left, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4%, rgba(255,255,255,0.08) 9%, rgba(255,255,255,0) 18%)'
          : 'linear-gradient(to right, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4%, rgba(255,255,255,0.08) 9%, rgba(255,255,255,0) 18%)';
        pageDiv.appendChild(gutter);
      }

      bookEl.appendChild(pageDiv);
      pageNodes.push(pageDiv);
    }

    const startSlot = clamp(currentSlotRef.current, 0, Math.max(0, numPages - 1));

    const pf = new PageFlip(bookEl, {
      width: pageW,
      height: pageH,
      size: 'fixed',
      minWidth: pageW,
      maxWidth: pageW,
      minHeight: pageH,
      maxHeight: pageH,
      startPage: startSlot,
      drawShadow: true,
      maxShadowOpacity: isSpread ? 0.44 : 0.26,
      flippingTime: isSpread ? 680 : 500,
      usePortrait: !isSpread,
      showCover: true,
      autoSize: true,
      mobileScrollSupport: false,
      clickEventForward: false,
      useMouseEvents: true,
      swipeDistance: isSpread ? 24 : 16,
      showPageCorners: false,
      disableFlipByClick: false,
    });

    pf.on('changeState', (e) => {
      const state = typeof e.data === 'string' ? e.data : 'read';
      isFlippingRef.current = state === 'flipping' || state === 'user_fold';
      if (state === 'flipping' && !soundPlayedForFlipRef.current) {
        soundPlayedForFlipRef.current = true;
        triggerTurnSound(currentSlotRef.current === 0);
      } else if (state === 'user_fold') {
        soundPlayedForFlipRef.current = false;
        unlockPageTurnAudio();
      } else if (state === 'read') {
        soundPlayedForFlipRef.current = false;
      }
    });

    pf.on('flip', (e) => {
      const nextSlot = typeof e.data === 'number' ? e.data : 0;
      const prevSlot = currentSlotRef.current;
      isFlippingRef.current = false;
      currentSlotRef.current = nextSlot;
      setCurrentSlot(nextSlot);
      if (nextSlot !== prevSlot && !soundPlayedForFlipRef.current) {
        triggerTurnSound(prevSlot === 0 || nextSlot === 0);
      }
      soundPlayedForFlipRef.current = false;
    });

    pf.loadFromHTML(pageNodes);
    pageFlipRef.current = pf;
    builtConfigRef.current = { w: pageW, h: pageH, isSpread, numPages };

    return () => {
      if (pageFlipRef.current) {
        try {
          pageFlipRef.current.destroy();
        } catch {
          // Ignore teardown issues
        }
        pageFlipRef.current = null;
      }
      pageImgElsRef.current.clear();
      builtConfigRef.current = null;
    };
  }, [isLoading, loadError, numPages, isSpread, pageW, pageH, hasCustomCover, ebook.front_cover_url, ebook.title, flipSizeVersion]);

  // Priority sequential render queue: renders visible pages immediately, then pre-renders
  // nearby pages ONE AT A TIME with breathing room (pauses during active page turns!)
  useEffect(() => {
    if (!numPages || isLoading) return;
    let cancelled = false;
    if (bgQueueTimerRef.current) {
      window.clearTimeout(bgQueueTimerRef.current);
      bgQueueTimerRef.current = null;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isSpread ? 2.0 : 1.6);
    const basePagePx = isSpread ? Math.max(pageW, 520) : Math.max(pageW, 380);
    const baseTarget = isSpread
      ? Math.min(1320, Math.round(basePagePx * dpr))
      : Math.min(1040, Math.round(basePagePx * dpr));
    const preloadTarget = isSpread ? Math.min(1150, baseTarget) : Math.min(920, baseTarget);

    const priorityPages: number[] = [];
    const nearbyPages: number[] = [];

    if (currentSlot === 0) {
      if (!hasCustomCover) priorityPages.push(1);
      priorityPages.push(2);
      if (isSpread) priorityPages.push(3);
      else nearbyPages.push(3);
      nearbyPages.push(4, 5);
    } else if (isSpread) {
      const { leftSlot, rightSlot } = getDesktopSpreadSlots(currentSlot, numPages);
      if (leftSlot !== null) priorityPages.push(leftSlot + 1);
      if (rightSlot !== null) priorityPages.push(rightSlot + 1);
      const centerPdf = leftSlot !== null ? leftSlot + 1 : currentSlot + 1;
      for (let p = centerPdf + 2; p <= Math.min(numPages, centerPdf + 4); p++) nearbyPages.push(p);
      if (centerPdf - 1 >= 2) nearbyPages.push(centerPdf - 1, centerPdf - 2);
      if (!hasCustomCover && centerPdf <= 3) nearbyPages.push(1);
    } else {
      const curPdf = currentSlot + 1;
      priorityPages.push(curPdf);
      // Light mobile window: next 2 pages ahead + 1 page behind (huge RAM & CPU savings!)
      if (curPdf + 1 <= numPages) nearbyPages.push(curPdf + 1);
      if (curPdf - 1 >= 2) nearbyPages.push(curPdf - 1);
      if (curPdf + 2 <= numPages) nearbyPages.push(curPdf + 2);
      if (!hasCustomCover && curPdf === 2) nearbyPages.push(1);
    }

    const queue: Array<{ page: number; target: number }> = [];
    const seen = new Set<number>();
    priorityPages.forEach((p) => {
      if (p >= 1 && p <= numPages && !seen.has(p)) {
        seen.add(p);
        queue.push({ page: p, target: baseTarget });
      }
    });
    nearbyPages.forEach((p) => {
      if (p >= 1 && p <= numPages && !seen.has(p)) {
        seen.add(p);
        queue.push({ page: p, target: preloadTarget });
      }
    });

    const runNext = async () => {
      if (cancelled || !isMountedRef.current || queue.length === 0) return;

      // Never fight the user's finger or page-turn animation on mobile CPU
      if (isFlippingRef.current) {
        bgQueueTimerRef.current = window.setTimeout(() => void runNext(), 160);
        return;
      }

      const item = queue.shift()!;
      const alreadyW = renderedWidthRef.current.get(item.page) || 0;
      if (alreadyW < item.target - 60) {
        await renderPage(item.page, item.target);
        if (cancelled || !isMountedRef.current) return;
        // Brief idle gap lets mobile compositor flush frames smoothly before next preload
        bgQueueTimerRef.current = window.setTimeout(() => void runNext(), isSpread ? 60 : 120);
      } else {
        void runNext();
      }
    };

    void runNext();

    return () => {
      cancelled = true;
      if (bgQueueTimerRef.current) {
        window.clearTimeout(bgQueueTimerRef.current);
        bgQueueTimerRef.current = null;
      }
    };
  }, [numPages, isLoading, currentSlot, isSpread, pageW, hasCustomCover, renderPage]);

  // Upgrade visible pages to razor-sharp ultra-high-res PNG when zoomed in
  useEffect(() => {
    if (!numPages || isLoading || zoom <= 1.08) return;
    if (zoomRenderTimerRef.current) window.clearTimeout(zoomRenderTimerRef.current);

    zoomRenderTimerRef.current = window.setTimeout(() => {
      zoomRenderTimerRef.current = null;
      const dpr = Math.min(window.devicePixelRatio || 1, isSpread ? 2.25 : 2.0);
      const basePagePx = Math.max(pageW, isSpread ? 560 : 420);
      const zoomedTarget = Math.min(
        isSpread ? 3400 : 2200,
        Math.round(basePagePx * dpr * zoom)
      );

      const visiblePages: number[] = [];
      if (currentSlot === 0) {
        if (!hasCustomCover) visiblePages.push(1);
      } else if (isSpread) {
        const { leftSlot, rightSlot } = getDesktopSpreadSlots(currentSlot, numPages);
        if (leftSlot !== null) visiblePages.push(leftSlot + 1);
        if (rightSlot !== null) visiblePages.push(rightSlot + 1);
      } else {
        visiblePages.push(currentSlot + 1);
      }

      visiblePages.forEach((p) => {
        if (p >= 1 && p <= numPages) void renderPage(p, zoomedTarget);
      });
    }, 110);

    return () => {
      if (zoomRenderTimerRef.current) {
        window.clearTimeout(zoomRenderTimerRef.current);
        zoomRenderTimerRef.current = null;
      }
    };
  }, [numPages, isLoading, currentSlot, isSpread, pageW, zoom, hasCustomCover, renderPage]);

  // Compute exact next/prev step for zoomed view syncing & button disabled state
  const getNextSlot = useCallback(
    (slot: number): number | null => {
      const total = numPagesRef.current;
      if (total <= 1) return null;
      if (isSpreadRef.current) {
        if (slot === 0) return 1;
        const { leftSlot, rightSlot } = getDesktopSpreadSlots(slot, total);
        if (rightSlot !== null && rightSlot + 1 < total) return rightSlot + 1;
        if (leftSlot !== null && rightSlot === null) return null;
        return null;
      }
      return slot + 1 < total ? slot + 1 : null;
    },
    []
  );

  const getPrevSlot = useCallback((slot: number): number | null => {
    if (slot <= 0) return null;
    if (isSpreadRef.current) {
      if (slot <= 2) return 0;
      const { leftSlot } = getDesktopSpreadSlots(slot, numPagesRef.current);
      if (leftSlot === null || leftSlot <= 1) return 0;
      return Math.max(0, leftSlot - 2);
    }
    return slot - 1;
  }, []);

  // Trigger page turn (StPageFlip curved turn at 1x, instant crisp sync when zoomed in!)
  const triggerFlip = useCallback(
    (dir: 'next' | 'prev') => {
      if (isLoading || loadError || numPages === 0) return;

      const cur = currentSlotRef.current;
      const target = dir === 'next' ? getNextSlot(cur) : getPrevSlot(cur);
      if (target === null) return;

      if (zoomRef.current > ZOOM_OVERLAY_THRESHOLD) {
        triggerTurnSound(cur === 0 || target === 0);
        currentSlotRef.current = target;
        setCurrentSlot(target);
        try {
          pageFlipRef.current?.turnToPage(target);
        } catch {
          // Ignore
        }
        return;
      }

      const pf = pageFlipRef.current;
      if (!pf) return;
      unlockPageTurnAudio();
      try {
        if (dir === 'next') {
          pf.flipNext('bottom');
        } else {
          pf.flipPrev('bottom');
        }
      } catch {
        // Ignore rapid click race inside StPageFlip
      }
    },
    [isLoading, loadError, numPages, getNextSlot, getPrevSlot, triggerTurnSound]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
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
  }, [handleClose, triggerFlip, applyZoom]);

  // Safely cancel an in-progress StPageFlip drag without triggering a page turn (used on pinch start & quick swipe handoff)
  const abortActiveFlip = useCallback((pf: PageFlip) => {
    try {
      pf.userStop({ x: 0, y: 0 }, true);
      const render = pf.getRender?.();
      const fc = pf.getFlipController?.();
      render?.finishAnimation?.();
      render?.setBottomPage?.(null);
      render?.setFlippingPage?.(null);
      render?.clearShadow?.();
      fc?.reset?.();
      fc?.setState?.('read');
      pf.update?.();
      isFlippingRef.current = false;
      soundPlayedForFlipRef.current = false;
    } catch {
      // Safe ignore
    }
  }, []);

  // Unified capture-phase touch controller for mobile & tablet:
  // Completely replaces StPageFlip's built-in touch handlers (which had a 250ms drag delay,
  // rejected diagonal swipes > 32px, flipped backward from the left 40% in portrait mode,
  // and accidentally turned pages when lifting fingers after pinch-zoom!).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    type TouchGesture = {
      mode: 'idle' | 'pending' | 'flip' | 'pan' | 'pinch';
      isMultiTouch: boolean;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      startTime: number;
      flipDir: 'next' | 'prev' | null;
      anchorX: number;
      anchorY: number;
      startPanX: number;
      startPanY: number;
      pinchDist: number;
      pinchZoom: number;
      pinchMidX: number;
      pinchMidY: number;
      pinchPanX: number;
      pinchPanY: number;
    };

    const g: TouchGesture = {
      mode: 'idle',
      isMultiTouch: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      flipDir: null,
      anchorX: 0,
      anchorY: 0,
      startPanX: 0,
      startPanY: 0,
      pinchDist: 10,
      pinchZoom: 1,
      pinchMidX: 0,
      pinchMidY: 0,
      pinchPanX: 0,
      pinchPanY: 0,
    };

    const isInteractiveTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('button, a, input, [role="button"]'));
    };

    const getBookBoxSize = () => {
      const box = flipMountRef.current?.getBoundingClientRect();
      return {
        w: box?.width || (isSpreadRef.current ? pageW * 2 : pageW),
        h: box?.height || pageH,
      };
    };

    const beginPinch = (touches: TouchList) => {
      const t0 = touches[0];
      const t1 = touches[1];
      const pf = pageFlipRef.current;

      // Immediately abort any half-started 1-finger flip if fingers landed slightly staggered
      if (g.mode === 'flip' && pf) {
        abortActiveFlip(pf);
      }

      g.mode = 'pinch';
      g.isMultiTouch = true;
      g.flipDir = null;
      g.pinchDist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      g.pinchZoom = zoomRef.current;
      g.pinchMidX = (t0.clientX + t1.clientX) / 2;
      g.pinchMidY = (t0.clientY + t1.clientY) / 2;
      g.pinchPanX = panRef.current.x;
      g.pinchPanY = panRef.current.y;
      setIsPinching(true);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isInteractiveTarget(e.target)) return;
      if (isLoading || loadError || numPagesRef.current === 0) return;

      // Always intercept touch events inside the stage so StPageFlip's buggy touch handlers never fire
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      unlockPageTurnAudio();

      if (e.touches.length >= 2) {
        beginPinch(e.touches);
        return;
      }

      if (g.isMultiTouch) return;

      const t = e.touches[0];
      g.startX = t.clientX;
      g.startY = t.clientY;
      g.lastX = t.clientX;
      g.lastY = t.clientY;
      g.startTime = performance.now();
      g.flipDir = null;

      if (zoomRef.current > ZOOM_OVERLAY_THRESHOLD) {
        g.mode = 'pan';
        g.startPanX = panRef.current.x;
        g.startPanY = panRef.current.y;
      } else {
        g.mode = 'pending';
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isInteractiveTarget(e.target) && g.mode === 'idle') return;
      if (isLoading || loadError || numPagesRef.current === 0) return;

      e.stopPropagation();
      if (e.cancelable) e.preventDefault();

      if (e.touches.length >= 2) {
        if (g.mode !== 'pinch') {
          beginPinch(e.touches);
          return;
        }
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const targetZ = clamp(g.pinchZoom * (dist / g.pinchDist), MIN_ZOOM, MAX_ZOOM);

        const rect = el.getBoundingClientRect();
        const cx = g.pinchMidX - (rect.left + rect.width / 2);
        const cy = g.pinchMidY - (rect.top + rect.height / 2);
        const ratio = targetZ / g.pinchZoom;
        const curMidX = (t0.clientX + t1.clientX) / 2;
        const curMidY = (t0.clientY + t1.clientY) / 2;
        const rawX = cx - (cx - g.pinchPanX) * ratio + (curMidX - g.pinchMidX);
        const rawY = cy - (cy - g.pinchPanY) * ratio + (curMidY - g.pinchMidY);
        const safePan = clampPan(rawX, rawY, targetZ);

        zoomRef.current = targetZ;
        panRef.current = safePan;
        setIsSmoothZoom(false);
        setZoom(targetZ);
        setPan(safePan);
        return;
      }

      if (g.isMultiTouch || e.touches.length !== 1) return;

      const t = e.touches[0];
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;
      g.lastX = t.clientX;
      g.lastY = t.clientY;

      if (g.mode === 'pan') {
        const nextPan = clampPan(g.startPanX + dx, g.startPanY + dy, zoomRef.current);
        panRef.current = nextPan;
        setIsSmoothZoom(false);
        setPan(nextPan);
        return;
      }

      const pf = pageFlipRef.current;
      if (!pf) return;

      if (g.mode === 'pending') {
        // Require a tiny deliberate horizontal move before starting live curved page peel
        if (Math.abs(dx) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 0.55) return;

        const dir: 'next' | 'prev' = dx < 0 ? 'next' : 'prev';
        const curSlot = currentSlotRef.current;
        const target = dir === 'next' ? getNextSlot(curSlot) : getPrevSlot(curSlot);
        if (target === null) return;

        const { w: bookW, h: bookH } = getBookBoxSize();
        const stageRect = flipMountRef.current?.getBoundingClientRect();
        const relY = stageRect
          ? clamp(g.startY - stageRect.top, 24, bookH - 24)
          : bookH * 0.85;

        // Anchor the synthetic corner cleanly on the RIGHT edge for NEXT or LEFT edge for PREV
        // so swiping left/right works from ANYWHERE on the phone screen (fixes StPageFlip portrait bug!)
        g.mode = 'flip';
        g.flipDir = dir;
        g.anchorX = dir === 'next' ? bookW - 8 : 8;
        g.anchorY = relY >= bookH * 0.4 ? Math.max(bookH * 0.65, relY) : Math.min(bookH * 0.35, relY);

        try {
          pf.startUserTouch({ x: g.anchorX, y: g.anchorY });
        } catch {
          g.mode = 'idle';
          return;
        }
      }

      if (g.mode === 'flip' && g.flipDir) {
        const { w: bookW, h: bookH } = getBookBoxSize();
        // Responsive 1.35x horizontal drag mapping so both NEXT and PREV turn effortlessly with a thumb
        const mappedX =
          g.flipDir === 'next'
            ? clamp(g.anchorX + dx * 1.35, -bookW * 0.85, bookW - 2)
            : clamp(g.anchorX + dx * 1.35, 2, bookW * 1.85);
        const mappedY = clamp(g.anchorY + dy * 0.3, 8, bookH - 8);
        try {
          pf.userMove({ x: mappedX, y: mappedY }, true);
        } catch {
          // Ignore transient drag errors
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (g.mode === 'idle' && isInteractiveTarget(e.target)) return;

      e.stopPropagation();

      // Wait until ALL fingers leave the screen after a pinch-zoom — never turn a page!
      if (g.isMultiTouch) {
        if (e.touches.length === 0) {
          g.mode = 'idle';
          g.isMultiTouch = false;
          g.flipDir = null;
          setIsPinching(false);
          // Gently snap back to 100% if pinched slightly below 104%
          if (zoomRef.current <= ZOOM_OVERLAY_THRESHOLD && zoomRef.current > 0.96) {
            applyZoom(1, undefined, undefined, true);
          }
        }
        return;
      }

      if (e.touches.length > 0) return;

      const changed = e.changedTouches[0];
      const endX = changed ? changed.clientX : g.lastX;
      const endY = changed ? changed.clientY : g.lastY;
      const dx = endX - g.startX;
      const dy = endY - g.startY;
      const elapsed = performance.now() - g.startTime;
      const pf = pageFlipRef.current;

      if (g.mode === 'flip' && g.flipDir && pf) {
        const dir = g.flipDir;
        const { w: bookW, h: bookH } = getBookBoxSize();
        const velocity = Math.abs(dx) / Math.max(1, elapsed);
        const isIntentionalSwipe =
          (dir === 'next' && dx <= -22) || (dir === 'prev' && dx >= 22);
        // Symmetric, light threshold for BOTH next and previous pages (~56px drag or gentle flick!)
        const minDragToFlip = Math.min(60, bookW * 0.16);
        const shouldCompleteFlip =
          isIntentionalSwipe && (Math.abs(dx) >= minDragToFlip || velocity >= 0.22);

        const fc = pf.getFlipController?.();
        const calc = fc?.getCalculation?.();
        const bounds = pf.getBoundsRect?.();

        // Bypass StPageFlip's buggy stopMove() (which requires dragging ALL the way to x <= 0
        // off the left edge of the phone for NEXT page!) and animate seamlessly from the exact release point.
        try {
          pf.userStop({ x: 0, y: 0 }, true);
        } catch {
          // Ignore
        }

        if (calc && bounds && fc?.animateFlippingTo) {
          const pos = calc.getPosition();
          const corner = calc.getCorner();
          const destY = corner === 'bottom' ? bounds.height : 0;
          if (shouldCompleteFlip) {
            fc.setState?.('flipping');
            fc.animateFlippingTo(pos, { x: -bounds.pageWidth, y: destY }, true);
          } else {
            fc.animateFlippingTo(pos, { x: bounds.pageWidth, y: destY }, false);
          }
        } else if (shouldCompleteFlip) {
          abortActiveFlip(pf);
          const corner: 'top' | 'bottom' = g.anchorY < bookH * 0.45 ? 'top' : 'bottom';
          try {
            if (dir === 'next') pf.flipNext(corner);
            else pf.flipPrev(corner);
          } catch {
            // Safe ignore
          }
        } else {
          abortActiveFlip(pf);
        }
      } else if (g.mode === 'pending' || g.mode === 'pan') {
        // Quick tap: handle double-tap zoom toggle cleanly (zero accidental page turn!)
        const moved = Math.hypot(dx, dy);
        if (moved < 14 && elapsed < 320) {
          const now = performance.now();
          const lastTap = lastTapRef.current;
          if (
            now - lastTap.time < 300 &&
            Math.hypot(endX - lastTap.x, endY - lastTap.y) < 40
          ) {
            lastTapRef.current = { time: 0, x: 0, y: 0 };
            applyZoom(zoomRef.current > 1.25 ? 1 : 1.85, endX, endY, true);
          } else {
            lastTapRef.current = { time: now, x: endX, y: endY };
          }
        }
      }

      g.mode = 'idle';
      g.flipDir = null;
    };

    const handleTouchCancel = (e: TouchEvent) => {
      e.stopPropagation();
      const pf = pageFlipRef.current;
      if (g.mode === 'flip' && pf) {
        abortActiveFlip(pf);
      }
      g.mode = 'idle';
      g.isMultiTouch = false;
      g.flipDir = null;
      setIsPinching(false);
    };

    el.addEventListener('touchstart', handleTouchStart, { capture: true, passive: false });
    el.addEventListener('touchmove', handleTouchMove, { capture: true, passive: false });
    el.addEventListener('touchend', handleTouchEnd, { capture: true, passive: false });
    el.addEventListener('touchcancel', handleTouchCancel, { capture: true, passive: false });
    return () => {
      el.removeEventListener('touchstart', handleTouchStart, { capture: true });
      el.removeEventListener('touchmove', handleTouchMove, { capture: true });
      el.removeEventListener('touchend', handleTouchEnd, { capture: true });
      el.removeEventListener('touchcancel', handleTouchCancel, { capture: true });
    };
  }, [
    isLoading,
    loadError,
    pageW,
    pageH,
    applyZoom,
    clampPan,
    getNextSlot,
    getPrevSlot,
    abortActiveFlip,
  ]);

  // Stage pointer handlers for DESKTOP mouse double-click zoom and panning while zoomed in.
  // Touch input is 100% handled by the dedicated capture-phase touch controller above.
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (isLoading || loadError || numPages === 0) return;
    unlockPageTurnAudio();

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Double-click quick zoom toggle
    const now = performance.now();
    const lastTap = lastTapRef.current;
    if (
      now - lastTap.time < 280 &&
      Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 32
    ) {
      lastTapRef.current = { time: 0, x: 0, y: 0 };
      applyZoom(zoomRef.current > 1.25 ? 1 : 1.85, e.clientX, e.clientY, true);
      return;
    }
    lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };

    if (zoomRef.current > ZOOM_OVERLAY_THRESHOLD) {
      panDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const drag = panDragRef.current;
    if (drag.active && drag.pointerId === e.pointerId) {
      const nextPan = clampPan(
        drag.startPanX + (e.clientX - drag.startX),
        drag.startPanY + (e.clientY - drag.startY),
        zoomRef.current
      );
      panRef.current = nextPan;
      setIsSmoothZoom(false);
      setPan(nextPan);
    }
  };

  const handleStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    activePointersRef.current.delete(e.pointerId);
    if (panDragRef.current.active && panDragRef.current.pointerId === e.pointerId) {
      panDragRef.current.active = false;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  // Label & navigation state
  const activeLabel = (() => {
    if (!numPages) return '—';
    if (currentSlot === 0) return `Cover / ${numPages}`;
    if (isSpread) {
      const { leftSlot, rightSlot } = getDesktopSpreadSlots(currentSlot, numPages);
      const p1 = leftSlot !== null ? leftSlot + 1 : currentSlot + 1;
      const p2 = rightSlot !== null ? rightSlot + 1 : null;
      return p2 ? `${p1}–${p2} / ${numPages}` : `${p1} / ${numPages}`;
    }
    return `${currentSlot + 1} / ${numPages}`;
  })();

  const canPrev = getPrevSlot(currentSlot) !== null;
  const canNext = getNextSlot(currentSlot) !== null;
  const zoomPercent = Math.round(zoom * 100);
  const coverSrc = ebook.front_cover_url || pageImages[1];
  const { leftSlot: zLeftSlot, rightSlot: zRightSlot } = getDesktopSpreadSlots(currentSlot, numPages);

  const readerContent = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${ebook.title}`}
      style={{
        opacity: isEntered ? 1 : 0,
        transition: `opacity ${isClosing ? 175 : 240}ms ${EASE_OUT}`,
      }}
      className="fixed inset-0 h-[100dvh] w-full z-[9999] flex flex-col bg-[#111214] text-white select-none overflow-hidden"
    >
      {/* Top Bar */}
      <div
        style={{
          transform: isEntered ? 'translate3d(0,0,0)' : 'translate3d(0,-10px,0)',
          transition: `transform 260ms ${EASE_OUT}`,
        }}
        className="relative z-40 shrink-0 min-h-[60px] pt-[env(safe-area-inset-top)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-white/[0.08] bg-[#111214]"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <BookOpen className="h-4 w-4 text-[#8AB4F8] shrink-0" />
          <h2 className="font-display font-semibold text-sm sm:text-base text-white truncate">
            {ebook.title}
          </h2>
        </div>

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

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isLoading && !loadError && (
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute page turn sound' : 'Unmute page turn sound'}
              title={soundEnabled ? 'Sound on' : 'Sound off'}
              className="h-9 w-9 rounded-full bg-white/[0.06] hover:bg-white/[0.14] active:scale-[0.95] flex items-center justify-center text-zinc-200 hover:text-white transition-all cursor-pointer shrink-0 touch-manipulation"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#8AB4F8]" />
              ) : (
                <VolumeX className="h-4 w-4 text-zinc-400" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close reader"
            className="h-9 w-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-[0.95] flex items-center justify-center text-zinc-200 hover:text-white transition-all cursor-pointer shrink-0 touch-manipulation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Center Book Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerEnd}
        onPointerCancel={handleStagePointerEnd}
        style={{ touchAction: 'none' }}
        className={`relative z-10 flex-1 flex items-center justify-center overflow-hidden ${
          isZoomedCrisp ? 'cursor-grab active:cursor-grabbing' : ''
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
              onClick={handleClose}
              className="px-5 py-2 rounded-full bg-[#2B7EF2] hover:bg-[#1E6FE0] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Live StPageFlip Interactive Book — NO CSS filter:drop-shadow on animated container (huge mobile FPS boost!) */}
            <div
              style={{
                transform: isZoomedCrisp
                  ? 'translate3d(0, 0, 0)'
                  : `translate3d(0, ${isEntered ? 0 : 12}px, 0) scale(${isEntered ? zoom : 0.96})`,
                transition: isSmoothZoom
                  ? `transform 220ms ${EASE_OUT}`
                  : !isEntered || isClosing
                    ? `transform 280ms ${EASE_OUT}`
                    : 'none',
              }}
              className="relative flex items-center justify-center shrink-0"
            >
              <div
                ref={flipMountRef}
                style={{
                  width: isSpread ? pageW * 2 : pageW,
                  height: pageH,
                  touchAction: 'none',
                  opacity: isZoomedCrisp ? 0 : 1,
                  pointerEvents: isZoomedCrisp || isPinching ? 'none' : 'auto',
                  transform: isSpread
                    ? currentSlot === 0
                      ? `translate3d(${-pageW / 2}px, 0, 0)`
                      : isStandaloneBack
                        ? `translate3d(${pageW / 2}px, 0, 0)`
                        : 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 0, 0)',
                  transition: isSpread
                    ? `opacity 140ms ease, transform 420ms ${EASE_OUT}`
                    : 'opacity 120ms ease',
                }}
                className="relative shrink-0"
              />
            </div>

            {/* Razor-Sharp Native-Layout Zoom Overlay — mounted directly in stageRef with shrink-0 so flexbox NEVER squishes width while keeping zoomed height! */}
            {isZoomedCrisp && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                <div
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                    transition: isSmoothZoom ? `transform 220ms ${EASE_OUT}` : 'none',
                    willChange: 'transform',
                  }}
                  className="shrink-0 flex-none flex items-center justify-center"
                >
                  {currentSlot === 0 ? (
                    <div
                      style={{
                        width: scaledPageW,
                        height: scaledPageH,
                        minWidth: scaledPageW,
                        minHeight: scaledPageH,
                      }}
                      className="shrink-0 flex-none rounded-[6px] overflow-hidden shadow-[0_32px_72px_rgba(0,0,0,0.88)]"
                    >
                      <ZoomedPageFace
                        src={coverSrc}
                        alt={`${ebook.title} front cover`}
                        side="cover"
                        isCustomCover={hasCustomCover}
                      />
                    </div>
                  ) : isSpread ? (
                    <div
                      style={{
                        width: zRightSlot !== null ? scaledPageW * 2 : scaledPageW,
                        height: scaledPageH,
                        minWidth: zRightSlot !== null ? scaledPageW * 2 : scaledPageW,
                        minHeight: scaledPageH,
                      }}
                      className="shrink-0 flex-none flex overflow-hidden rounded-[6px] shadow-[0_32px_72px_rgba(0,0,0,0.88)]"
                    >
                      {zLeftSlot !== null && (
                        <div
                          style={{
                            width: scaledPageW,
                            height: scaledPageH,
                            minWidth: scaledPageW,
                            minHeight: scaledPageH,
                          }}
                          className="shrink-0 flex-none"
                        >
                          <ZoomedPageFace
                            src={pageImages[zLeftSlot + 1]}
                            alt={`Page ${zLeftSlot + 1}`}
                            side={zRightSlot !== null ? 'left' : 'single'}
                          />
                        </div>
                      )}
                      {zRightSlot !== null && (
                        <div
                          style={{
                            width: scaledPageW,
                            height: scaledPageH,
                            minWidth: scaledPageW,
                            minHeight: scaledPageH,
                          }}
                          className="shrink-0 flex-none"
                        >
                          <ZoomedPageFace
                            src={pageImages[zRightSlot + 1]}
                            alt={`Page ${zRightSlot + 1}`}
                            side="right"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        width: scaledPageW,
                        height: scaledPageH,
                        minWidth: scaledPageW,
                        minHeight: scaledPageH,
                      }}
                      className="shrink-0 flex-none rounded-[8px] overflow-hidden shadow-[0_32px_72px_rgba(0,0,0,0.88)]"
                    >
                      <ZoomedPageFace
                        src={pageImages[currentSlot + 1]}
                        alt={`Page ${currentSlot + 1}`}
                        side="single"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Arrow Controls */}
      <div
        style={{
          transform: isEntered ? 'translate3d(0,0,0)' : 'translate3d(0,10px,0)',
          transition: `transform 260ms ${EASE_OUT}`,
        }}
        className="relative z-40 shrink-0 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-6 border-t border-white/[0.08] bg-[#111214]"
      >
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
