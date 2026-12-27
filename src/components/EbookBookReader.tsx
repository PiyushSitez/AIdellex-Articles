import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChevronLeft, ChevronRight, X, Loader2, BookOpen } from 'lucide-react';
import { Ebook } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface EbookBookReaderProps {
  ebook: Ebook;
  onClose: () => void;
}

type FlipDirection = 'next' | 'prev';

interface FlipState {
  dir: FlipDirection;
  progress: number; // 0 -> 1
  isAnimating: boolean;
  commitOnEnd: boolean;
}

const FLIP_DURATION_MS = 560;
const FLIP_EASING = 'cubic-bezier(0.22, 0.9, 0.32, 1)';

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function EndpaperPage({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-full h-full bg-[#FAF8F3] dark:bg-[#F3EFE6] overflow-hidden select-none"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            side === 'left'
              ? 'linear-gradient(to left, rgba(20,16,10,0.16) 0%, rgba(20,16,10,0.04) 8%, rgba(255,255,255,0) 24%)'
              : 'linear-gradient(to right, rgba(20,16,10,0.16) 0%, rgba(20,16,10,0.04) 8%, rgba(255,255,255,0) 24%)',
        }}
      />
    </div>
  );
}

function RenderedPageFace({
  src,
  pageNumber,
  side,
  loading,
}: {
  src?: string;
  pageNumber: number | null;
  side: 'left' | 'right' | 'single';
  loading?: boolean;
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
        <div className="w-full h-full flex items-center justify-center bg-[#FAF8F3] text-zinc-400">
          {loading !== false && <Loader2 className="h-5 w-5 animate-spin opacity-60" />}
        </div>
      )}

      {/* Realistic inner spine gutter crease */}
      {side !== 'single' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              side === 'left'
                ? 'linear-gradient(to left, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4.5%, rgba(255,255,255,0.08) 8.5%, rgba(255,255,255,0) 18%)'
                : 'linear-gradient(to right, rgba(24,18,12,0.22) 0%, rgba(24,18,12,0.07) 4.5%, rgba(255,255,255,0.08) 8.5%, rgba(255,255,255,0) 18%)',
          }}
        />
      )}

      {/* Subtle page edge sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.04)',
        }}
      />
    </div>
  );
}

export function EbookBookReader({ ebook, onClose }: EbookBookReaderProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageAspect, setPageAspect] = useState(0.72); // width / height
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSpread, setIsSpread] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 860 : true
  );
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  // Single-page index (0-based) OR spread index (0-based, 2 pages per spread)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageImages, setPageImages] = useState<Record<number, string>>({});
  const [flip, setFlip] = useState<FlipState | null>(null);

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderedCacheRef = useRef<Map<number, string>>(new Map());
  const inFlightRef = useRef<Set<number>>(new Set());
  const bookRef = useRef<HTMLDivElement | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  // Drag tracking
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    lastX: number;
    lastTime: number;
    dir: FlipDirection | null;
    progress: number;
    width: number;
    velocity: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    dir: null,
    progress: 0,
    width: 400,
    velocity: 0,
  });

  const totalViews = isSpread ? Math.max(1, Math.ceil(numPages / 2)) : Math.max(1, numPages);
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
            // Preserve the reader's approximate page when resizing across breakpoint
            const currentPage = prevSpread ? prevIdx * 2 : prevIdx;
            return nextSpread ? Math.floor(currentPage / 2) : currentPage;
          });
          setFlip(null);
        }
        return nextSpread;
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Clamp index if page count or layout changes
  useEffect(() => {
    if (currentIndex > maxIndex && numPages > 0) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex, numPages]);

  // Lock background page scroll while reader is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Load PDF document
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    setNumPages(0);
    setCurrentIndex(0);
    setFlip(null);
    renderedCacheRef.current.clear();
    inFlightRef.current.clear();
    setPageImages({});

    const loadingTask = pdfjsLib.getDocument({
      url: ebook.pdf_url,
      cMapPacked: true,
    });

    loadingTask.promise
      .then(async (pdf) => {
        if (cancelled) {
          await loadingTask.destroy().catch(() => {});
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);

        // Read natural aspect ratio from page 1
        try {
          const firstPage = await pdf.getPage(1);
          const vp = firstPage.getViewport({ scale: 1 });
          if (!cancelled && vp.width > 0 && vp.height > 0) {
            setPageAspect(clamp(vp.width / vp.height, 0.56, 1.45));
          }
        } catch {
          // Keep default aspect ratio
        }

        if (!cancelled) {
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load ebook PDF:', err);
        if (!cancelled) {
          setLoadError('Could not load this PDF right now. Please try again.');
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (flipTimerRef.current) {
        window.clearTimeout(flipTimerRef.current);
      }
      pdfDocRef.current = null;
      loadingTask.destroy().catch(() => {});
    };
  }, [ebook.pdf_url]);

  // Render a single PDF page to a cached Retina-sharp image URL
  const renderPage = useCallback(async (pageNum: number) => {
    const pdf = pdfDocRef.current;
    if (!pdf || pageNum < 1 || pageNum > pdf.numPages) return;
    if (renderedCacheRef.current.has(pageNum) || inFlightRef.current.has(pageNum)) return;

    inFlightRef.current.add(pageNum);
    try {
      const page = await pdf.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = window.innerWidth >= 860 ? 960 : 880;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const desiredWidth = Math.min(1300, Math.round(targetWidth * Math.min(dpr, 1.5)));
      const scale = desiredWidth / Math.max(1, baseViewport.width);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;

      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      renderedCacheRef.current.set(pageNum, dataUrl);
      setPageImages((prev) => (prev[pageNum] ? prev : { ...prev, [pageNum]: dataUrl }));
    } catch (err) {
      console.error(`Error rendering PDF page ${pageNum}:`, err);
    } finally {
      inFlightRef.current.delete(pageNum);
    }
  }, []);

  // Eagerly render current view and prefetch adjacent spreads so flips stay instantaneous
  useEffect(() => {
    if (!numPages || isLoading) return;
    const pagesToLoad: number[] = [];
    if (isSpread) {
      const startSpread = Math.max(0, currentIndex - 1);
      const endSpread = Math.min(maxIndex, currentIndex + 2);
      for (let s = startSpread; s <= endSpread; s++) {
        pagesToLoad.push(s * 2 + 1, s * 2 + 2);
      }
    } else {
      const startP = Math.max(1, currentIndex);
      const endP = Math.min(numPages, currentIndex + 4);
      for (let p = startP; p <= endP; p++) {
        pagesToLoad.push(p);
      }
    }
    pagesToLoad.forEach((p) => {
      if (p >= 1 && p <= numPages) {
        void renderPage(p);
      }
    });
  }, [numPages, isLoading, currentIndex, isSpread, maxIndex, renderPage]);

  const finishFlip = useCallback(
    (dir: FlipDirection, commit: boolean) => {
      if (flipTimerRef.current) {
        window.clearTimeout(flipTimerRef.current);
      }
      setFlip({ dir, progress: commit ? 1 : 0, isAnimating: true, commitOnEnd: commit });
      flipTimerRef.current = window.setTimeout(() => {
        if (commit) {
          setCurrentIndex((prev) =>
            dir === 'next' ? Math.min(maxIndex, prev + 1) : Math.max(0, prev - 1)
          );
        }
        setFlip(null);
        flipTimerRef.current = null;
      }, FLIP_DURATION_MS + 20);
    },
    [maxIndex]
  );

  const triggerFlip = useCallback(
    (dir: FlipDirection) => {
      if (flip || isLoading || loadError || numPages === 0) return;
      if (dir === 'next' && currentIndex >= maxIndex) return;
      if (dir === 'prev' && currentIndex <= 0) return;

      // Start at 0 on frame 1, animate cleanly to 1 on next animation frame
      setFlip({ dir, progress: 0, isAnimating: false, commitOnEnd: true });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          finishFlip(dir, true);
        });
      });
    },
    [flip, isLoading, loadError, numPages, currentIndex, maxIndex, finishFlip]
  );

  // Keyboard navigation (ArrowLeft / ArrowRight / Escape)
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
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, triggerFlip]);

  // Interactive Pointer Drag (works for BOTH desktop mouse hold-and-drag & mobile touch swipe)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flip || isLoading || loadError || numPages === 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = bookRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    const relX = (e.clientX - rect.left) / rect.width;
    let dir: FlipDirection | null = null;
    if (isSpread) {
      if (relX >= 0.5 && currentIndex < maxIndex) dir = 'next';
      else if (relX < 0.5 && currentIndex > 0) dir = 'prev';
    } else {
      // On single mobile page, allow drag direction to determine next/prev dynamically
      dir = null;
    }

    if (isSpread && !dir) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: performance.now(),
      dir,
      progress: 0,
      width: isSpread ? rect.width / 2 : rect.width,
      velocity: 0,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.velocity = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const dx = e.clientX - drag.startX;

    // On mobile single-page mode, lock direction after small drag threshold
    if (!isSpread && !drag.dir) {
      if (Math.abs(dx) < 8) return;
      if (dx < 0 && currentIndex < maxIndex) drag.dir = 'next';
      else if (dx > 0 && currentIndex > 0) drag.dir = 'prev';
      else return;
    }

    if (!drag.dir) return;

    const rawProgress = drag.dir === 'next' ? -dx / drag.width : dx / drag.width;
    const progress = clamp(rawProgress, 0, 1);
    drag.progress = progress;
    setFlip({ dir: drag.dir, progress, isAnimating: false, commitOnEnd: false });
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (!drag.dir) {
      setFlip(null);
      return;
    }

    const flickedForward =
      drag.dir === 'next' ? drag.velocity < -0.35 : drag.velocity > 0.35;
    const shouldCommit = drag.progress > 0.18 || (drag.progress > 0.06 && flickedForward);
    finishFlip(drag.dir, shouldCommit);
  };

  // Compute exact crisp book dimensions fitted inside viewport
  const topBarH = 60;
  const bottomBarH = 76;
  const sidePad = isSpread ? 56 : 16;
  const vertPad = 24;
  const availW = Math.max(240, viewport.w - sidePad * 2);
  const availH = Math.max(240, viewport.h - topBarH - bottomBarH - vertPad * 2);

  let pageW: number;
  let pageH: number;

  if (isSpread) {
    // 2 pages side-by-side: total book width = 2 * pageW
    const maxPageW = Math.min(availW / 2, 560);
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

  // Resolve page numbers for current & adjacent views
  const curLeftNum = isSpread ? currentIndex * 2 + 1 : null;
  const curRightNum = isSpread
    ? currentIndex * 2 + 2 <= numPages
      ? currentIndex * 2 + 2
      : null
    : currentIndex + 1;

  const nextLeftNum = isSpread
    ? (currentIndex + 1) * 2 + 1 <= numPages
      ? (currentIndex + 1) * 2 + 1
      : null
    : null;
  const nextRightNum = isSpread
    ? (currentIndex + 1) * 2 + 2 <= numPages
      ? (currentIndex + 1) * 2 + 2
      : null
    : currentIndex + 2 <= numPages
      ? currentIndex + 2
      : null;

  const prevLeftNum = isSpread
    ? (currentIndex - 1) * 2 + 1 >= 1
      ? (currentIndex - 1) * 2 + 1
      : null
    : null;
  const prevRightNum = isSpread
    ? (currentIndex - 1) * 2 + 2 >= 1
      ? (currentIndex - 1) * 2 + 2
      : null
    : currentIndex >= 1
      ? currentIndex
      : null;

  const activeLabel = (() => {
    if (!numPages) return '';
    if (isSpread) {
      const p1 = currentIndex * 2 + 1;
      const p2 = Math.min(numPages, p1 + 1);
      return p1 === p2 ? `${p1} / ${numPages}` : `${p1}–${p2} / ${numPages}`;
    }
    return `${currentIndex + 1} / ${numPages}`;
  })();

  const canPrev = currentIndex > 0 && !flip;
  const canNext = currentIndex < maxIndex && !flip;
  const flipProgress = flip?.progress ?? 0;
  const castShadowOpacity = Math.sin(flipProgress * Math.PI) * 0.42;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reading ${ebook.title}`}
      className="fixed inset-0 z-[120] flex flex-col bg-[#111214] text-white select-none overflow-hidden"
    >
      {/* Minimal Top Bar */}
      <div className="shrink-0 h-[60px] px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#111214]/95">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="h-4 w-4 text-[#8AB4F8] shrink-0" />
          <h2 className="font-display font-semibold text-sm sm:text-base text-white truncate">
            {ebook.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reader"
          className="h-9 w-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-[0.95] flex items-center justify-center text-zinc-200 hover:text-white transition-all cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Center Book Stage */}
      <div className="flex-1 flex items-center justify-center overflow-hidden px-3 sm:px-8">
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
        ) : isSpread ? (
          /* ================= DESKTOP 2-PAGE OPEN BOOK SPREAD ================= */
          <div
            ref={bookRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              width: pageW * 2,
              height: pageH,
              perspective: '2400px',
              touchAction: 'pan-y',
            }}
            className="relative cursor-grab active:cursor-grabbing"
          >
            {/* Subtle Hardcover Outer Desk Shadow + Stacked Paper Thickness */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-2.5 -inset-y-2 rounded-[10px] bg-[#1C1E22] shadow-[0_32px_70px_-14px_rgba(0,0,0,0.85)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-1 top-1 bottom-1 w-1.5 rounded-l-[3px] bg-gradient-to-r from-[#D5CEC2] to-[#F3EFE6]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 top-1 bottom-1 w-1.5 rounded-r-[3px] bg-gradient-to-l from-[#D5CEC2] to-[#F3EFE6]"
            />

            {/* Static Base Left Page */}
            <div
              style={{ width: pageW, height: pageH }}
              className="absolute top-0 left-0 overflow-hidden rounded-l-[4px]"
            >
              <RenderedPageFace
                src={
                  flip?.dir === 'prev'
                    ? prevLeftNum
                      ? pageImages[prevLeftNum]
                      : undefined
                    : curLeftNum
                      ? pageImages[curLeftNum]
                      : undefined
                }
                pageNumber={flip?.dir === 'prev' ? prevLeftNum : curLeftNum}
                side="left"
              />
              {/* Soft cast shadow onto left page when flipping forward */}
              {flip?.dir === 'next' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(to left, rgba(15,12,8,${castShadowOpacity}) 0%, rgba(15,12,8,${castShadowOpacity * 0.25}) 28%, transparent 62%)`,
                    transition: flip.isAnimating
                      ? `background ${FLIP_DURATION_MS}ms ${FLIP_EASING}`
                      : 'none',
                  }}
                />
              )}
            </div>

            {/* Static Base Right Page */}
            <div
              style={{ width: pageW, height: pageH }}
              className="absolute top-0 right-0 overflow-hidden rounded-r-[4px]"
            >
              <RenderedPageFace
                src={
                  flip?.dir === 'next'
                    ? nextRightNum
                      ? pageImages[nextRightNum]
                      : undefined
                    : curRightNum
                      ? pageImages[curRightNum]
                      : undefined
                }
                pageNumber={flip?.dir === 'next' ? nextRightNum : curRightNum}
                side="right"
              />
              {/* Soft cast shadow onto right page when flipping backward */}
              {flip?.dir === 'prev' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(to right, rgba(15,12,8,${castShadowOpacity}) 0%, rgba(15,12,8,${castShadowOpacity * 0.25}) 28%, transparent 62%)`,
                    transition: flip.isAnimating
                      ? `background ${FLIP_DURATION_MS}ms ${FLIP_EASING}`
                      : 'none',
                  }}
                />
              )}
            </div>

            {/* 3D Turning Leaf (Forward: Right -> Left) */}
            {flip?.dir === 'next' && (
              <div
                style={{
                  width: pageW,
                  height: pageH,
                  left: pageW,
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  transform: `rotateY(${-flip.progress * 180}deg)`,
                  transition: flip.isAnimating
                    ? `transform ${FLIP_DURATION_MS}ms ${FLIP_EASING}`
                    : 'none',
                  zIndex: 20,
                }}
                className="pointer-events-none absolute top-0 will-change-transform"
              >
                {/* Front Face (current right page) */}
                <div
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                  className="absolute inset-0 overflow-hidden rounded-r-[4px] shadow-[6px_0_24px_rgba(0,0,0,0.28)]"
                >
                  <RenderedPageFace
                    src={curRightNum ? pageImages[curRightNum] : undefined}
                    pageNumber={curRightNum}
                    side="right"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(to right, rgba(0,0,0,${flip.progress * 0.34}) 0%, rgba(0,0,0,${flip.progress * 0.14}) 45%, rgba(255,255,255,${Math.sin(flip.progress * Math.PI) * 0.14}) 100%)`,
                    }}
                  />
                </div>
                {/* Back Face (next left page) */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 overflow-hidden rounded-l-[4px] shadow-[-6px_0_24px_rgba(0,0,0,0.28)]"
                >
                  <RenderedPageFace
                    src={nextLeftNum ? pageImages[nextLeftNum] : undefined}
                    pageNumber={nextLeftNum}
                    side="left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(to left, rgba(0,0,0,${(1 - flip.progress) * 0.34}) 0%, rgba(0,0,0,${(1 - flip.progress) * 0.12}) 45%, transparent 100%)`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* 3D Turning Leaf (Backward: Left -> Right) */}
            {flip?.dir === 'prev' && (
              <div
                style={{
                  width: pageW,
                  height: pageH,
                  left: 0,
                  transformOrigin: 'right center',
                  transformStyle: 'preserve-3d',
                  transform: `rotateY(${flip.progress * 180}deg)`,
                  transition: flip.isAnimating
                    ? `transform ${FLIP_DURATION_MS}ms ${FLIP_EASING}`
                    : 'none',
                  zIndex: 20,
                }}
                className="pointer-events-none absolute top-0 will-change-transform"
              >
                {/* Front Face (current left page) */}
                <div
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                  className="absolute inset-0 overflow-hidden rounded-l-[4px] shadow-[-6px_0_24px_rgba(0,0,0,0.28)]"
                >
                  <RenderedPageFace
                    src={curLeftNum ? pageImages[curLeftNum] : undefined}
                    pageNumber={curLeftNum}
                    side="left"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(to left, rgba(0,0,0,${flip.progress * 0.34}) 0%, rgba(0,0,0,${flip.progress * 0.14}) 45%, rgba(255,255,255,${Math.sin(flip.progress * Math.PI) * 0.14}) 100%)`,
                    }}
                  />
                </div>
                {/* Back Face (previous right page) */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 overflow-hidden rounded-r-[4px] shadow-[6px_0_24px_rgba(0,0,0,0.28)]"
                >
                  <RenderedPageFace
                    src={prevRightNum ? pageImages[prevRightNum] : undefined}
                    pageNumber={prevRightNum}
                    side="right"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(to right, rgba(0,0,0,${(1 - flip.progress) * 0.34}) 0%, rgba(0,0,0,${(1 - flip.progress) * 0.12}) 45%, transparent 100%)`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Center Spine Crease */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-black/25 z-30"
            />
          </div>
        ) : (
          /* ================= MOBILE 1-PAGE BOOK VIEW ================= */
          <div
            ref={bookRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              width: pageW,
              height: pageH,
              perspective: '1800px',
              touchAction: 'pan-y',
            }}
            className="relative"
          >
            {/* Underneath Revealed Page */}
            <div className="absolute inset-0 rounded-[8px] overflow-hidden shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)]">
              <RenderedPageFace
                src={
                  flip?.dir === 'next'
                    ? nextRightNum
                      ? pageImages[nextRightNum]
                      : undefined
                    : curRightNum
                      ? pageImages[curRightNum]
                      : undefined
                }
                pageNumber={flip?.dir === 'next' ? nextRightNum : curRightNum}
                side="single"
              />
              {flip?.dir === 'next' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: `rgba(0,0,0,${(1 - flip.progress) * 0.32})`,
                    transition: flip.isAnimating
                      ? `background-color ${FLIP_DURATION_MS}ms ${FLIP_EASING}`
                      : 'none',
                  }}
                />
              )}
            </div>

            {/* Active Turning Page (forward: peels left out of view) */}
            {flip?.dir === 'next' && (
              <div
                style={{
                  transformOrigin: 'left center',
                  transform: `rotateY(${-flip.progress * 115}deg)`,
                  opacity: flip.progress > 0.85 ? 1 - (flip.progress - 0.85) / 0.15 : 1,
                  transition: flip.isAnimating
                    ? `transform ${FLIP_DURATION_MS}ms ${FLIP_EASING}, opacity ${FLIP_DURATION_MS}ms ease`
                    : 'none',
                  zIndex: 20,
                }}
                className="pointer-events-none absolute inset-0 rounded-[8px] overflow-hidden shadow-[14px_0_32px_rgba(0,0,0,0.45)] will-change-transform"
              >
                <RenderedPageFace
                  src={curRightNum ? pageImages[curRightNum] : undefined}
                  pageNumber={curRightNum}
                  side="single"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(to left, rgba(0,0,0,${flip.progress * 0.38}) 0%, rgba(255,255,255,${Math.sin(flip.progress * Math.PI) * 0.12}) 45%, rgba(0,0,0,${flip.progress * 0.12}) 100%)`,
                  }}
                />
              </div>
            )}

            {/* Incoming Previous Page (backward: sweeps in from left binding) */}
            {flip?.dir === 'prev' && (
              <div
                style={{
                  transformOrigin: 'left center',
                  transform: `rotateY(${-(1 - flip.progress) * 115}deg)`,
                  opacity: flip.progress < 0.15 ? flip.progress / 0.15 : 1,
                  transition: flip.isAnimating
                    ? `transform ${FLIP_DURATION_MS}ms ${FLIP_EASING}, opacity ${FLIP_DURATION_MS}ms ease`
                    : 'none',
                  zIndex: 20,
                }}
                className="pointer-events-none absolute inset-0 rounded-[8px] overflow-hidden shadow-[14px_0_32px_rgba(0,0,0,0.45)] will-change-transform"
              >
                <RenderedPageFace
                  src={prevRightNum ? pageImages[prevRightNum] : undefined}
                  pageNumber={prevRightNum}
                  side="single"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(to left, rgba(0,0,0,${(1 - flip.progress) * 0.35}) 0%, transparent 60%)`,
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Arrow Controls */}
      <div className="shrink-0 h-[76px] px-4 flex items-center justify-center gap-6 border-t border-white/[0.08] bg-[#111214]/95">
        <button
          type="button"
          onClick={() => triggerFlip('prev')}
          disabled={!canPrev}
          aria-label="Previous page"
          className="h-11 w-11 rounded-full bg-white/[0.1] hover:bg-white/[0.18] disabled:opacity-30 disabled:pointer-events-none active:scale-[0.94] flex items-center justify-center text-white transition-all cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <span className="min-w-[84px] text-center font-sans text-xs sm:text-sm font-medium text-zinc-300 tabular-nums">
          {activeLabel || '—'}
        </span>

        <button
          type="button"
          onClick={() => triggerFlip('next')}
          disabled={!canNext}
          aria-label="Next page"
          className="h-11 w-11 rounded-full bg-white/[0.1] hover:bg-white/[0.18] disabled:opacity-30 disabled:pointer-events-none active:scale-[0.94] flex items-center justify-center text-white transition-all cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
