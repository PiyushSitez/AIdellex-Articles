import React, { useState, useEffect, useRef, memo } from 'react';
import { ArrowDown } from 'lucide-react';
import { EditableNode } from './EditableNode';

interface HeroProps {
  onExploreAI?: () => void;
  onExploreArticles?: () => void;
  onExploreTrending: () => void;
  onNavigate?: (href: string) => void;
  customizations?: any;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
}

const TECH_COMPANIES = [
  'APPLE',
  'SAMSUNG',
  'XIAOMI',
  'ONEPLUS',
  'VIVO',
  'OPPO',
  'REALME',
  'MOTOROLA',
  'GOOGLE',
];

type QualityTier = 'high' | 'balanced' | 'eco';

// Detect an optimal starting quality tier based on device hardware signals (auto-adaptive)
function detectInitialQualityTier(viewportWidth: number): QualityTier {
  if (typeof navigator === 'undefined') return viewportWidth < 768 ? 'balanced' : 'high';
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const saveData = Boolean(nav.connection?.saveData);
  const isMobile = viewportWidth < 768;

  if (saveData || cores <= 2 || memory <= 2) {
    return 'eco';
  }
  if (isMobile) {
    return cores <= 4 || memory <= 4 ? 'eco' : 'balanced';
  }
  if (cores <= 4 || memory <= 4) {
    return 'balanced';
  }
  return 'high';
}

// Pre-bake radial glow sprites once in memory for zero per-frame gradient allocations
function createGlowSprite(size: number, stops: Array<[number, string]>): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (octx) {
    const half = size * 0.5;
    const grad = octx.createRadialGradient(half, half, 0, half, half, half);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(half, half, half, 0, Math.PI * 2);
    octx.fill();
  }
  return off;
}

// Isolated memoized component so character typing never triggers re-renders on the Hero canvas parent
const DiscoverTypingLine = memo(function DiscoverTypingLine({
  prefersReducedMotion,
}: {
  prefersReducedMotion: boolean;
}) {
  const [companyIndex, setCompanyIndex] = useState(0);
  const [displayedCompany, setDisplayedCompany] = useState('APPLE');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentCompany = TECH_COMPANIES[companyIndex % TECH_COMPANIES.length];

    if (prefersReducedMotion) {
      setDisplayedCompany(currentCompany);
      const reducedTimer = setTimeout(() => {
        setCompanyIndex((prev) => (prev + 1) % TECH_COMPANIES.length);
      }, 2800);
      return () => clearTimeout(reducedTimer);
    }

    let timeoutDelay = isDeleting ? 42 : 80;

    if (!isDeleting && displayedCompany === currentCompany) {
      timeoutDelay = 1650;
    } else if (isDeleting && displayedCompany === '') {
      timeoutDelay = 230;
    }

    const timer = setTimeout(() => {
      if (!isDeleting && displayedCompany === currentCompany) {
        setIsDeleting(true);
      } else if (isDeleting && displayedCompany === '') {
        setIsDeleting(false);
        setCompanyIndex((prev) => (prev + 1) % TECH_COMPANIES.length);
      } else {
        const nextLength = isDeleting ? displayedCompany.length - 1 : displayedCompany.length + 1;
        setDisplayedCompany(currentCompany.slice(0, nextLength));
      }
    }, timeoutDelay);

    return () => clearTimeout(timer);
  }, [displayedCompany, isDeleting, companyIndex, prefersReducedMotion]);

  return (
    <div
      className="font-display font-bold tracking-tight text-xl sm:text-4xl lg:text-[44px] leading-[1.2] min-h-[1.25em] flex items-center justify-center flex-wrap gap-x-2 sm:gap-x-2.5 text-center mx-auto drop-shadow-[0_2px_14px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="text-[#111827] dark:text-[#FFFFFF] transition-colors duration-300">Discover</span>
      <span className="inline-flex items-center text-[#1967D2] dark:text-[#60A5FA] transition-colors duration-300">
        <span>{displayedCompany}</span>
        <span
          aria-hidden="true"
          className="aidellex-cursor ml-1 sm:ml-1.5 inline-block w-[2.5px] sm:w-[4px] h-[0.86em] bg-[#1967D2] dark:bg-[#60A5FA] rounded-full shrink-0 shadow-[0_0_12px_rgba(25,103,210,0.5)] dark:shadow-[0_0_12px_rgba(96,165,250,0.85)]"
          style={{ animation: 'aidellex-cursor-blink 1s infinite' }}
        />
      </span>
      <span className="sr-only">
        Apple, Samsung, Xiaomi, OnePlus, Vivo, OPPO, Realme, Motorola, and Google.
      </span>
    </div>
  );
});

export function Hero({ 
  onExploreAI, 
  onExploreArticles,
  onExploreTrending,
  onNavigate,
  customizations,
  isEditMode,
  activeElementId,
  onSelectElement
}: HeroProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Auto-Adaptive, GPU-Safe, VSync-Buffered 3D Blue Silk Mesh Wave Motion Graphic
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    // IMPORTANT: Never pass `desynchronized: true` or non-standard scanout hints here — on Android
    // GPUs (Adreno/Mali/PowerVR), front-buffered canvases cause colorful "TV-off / static lights"
    // artifacts during scroll, URL-bar resize, and tab resume. Standard VSync-buffered 2D context is 100% glitch-free.
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let isVisible = true;
    let isDocumentVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTimestamp = performance.now();
    let simTime = 1.4;
    let isDarkTheme = document.documentElement.classList.contains('dark');
    let resizeTimer: number | null = null;
    let orientationTimer: number | null = null;

    // Auto-Adaptive Performance Engine state
    let qualityTier: QualityTier = detectInitialQualityTier(window.innerWidth || 1024);
    let emaFrameMs = 16.67;
    let framesSinceTierCheck = 0;
    let lastScrollAt = 0;
    let scrollFrameSkip = false;

    // Pre-baked radial under-glow sprites (no sparkles/stars — clean silk wave only)
    const blueVolumeSpriteDark = createGlowSprite(128, [
      [0, 'rgba(22, 92, 245, 0.30)'],
      [0.48, 'rgba(12, 52, 168, 0.13)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    const blueVolumeSpriteLight = createGlowSprite(128, [
      [0, 'rgba(37, 99, 235, 0.18)'],
      [0.5, 'rgba(59, 130, 246, 0.08)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);

    const pointer = {
      targetX: 0,
      targetY: 0,
      smoothX: 0,
      smoothY: 0,
    };

    // Pre-allocated typed lookup tables to avoid per-frame allocations and redundant trig calls
    const MAX_STEPS = 44;
    const MAX_FILAMENTS = 40;
    const baseXArr = new Float32Array(MAX_STEPS + 1);
    const baseYArr = new Float32Array(MAX_STEPS + 1);
    const sinU1 = new Float32Array(MAX_STEPS + 1);
    const cosU1 = new Float32Array(MAX_STEPS + 1);
    const sinU2 = new Float32Array(MAX_STEPS + 1);
    const cosU2 = new Float32Array(MAX_STEPS + 1);
    const sinU3 = new Float32Array(MAX_STEPS + 1);
    const cosU3 = new Float32Array(MAX_STEPS + 1);
    const cosU4 = new Float32Array(MAX_STEPS + 1);
    const sinU4 = new Float32Array(MAX_STEPS + 1);

    // 5-bucket stroke batching reduces 28-44 GPU stroke flushes/frame down to just 5 draw calls!
    const BUCKET_COUNT = 5;
    const filamentBuckets = new Uint8Array(MAX_FILAMENTS);
    const darkBucketColors: string[] = new Array(BUCKET_COUNT);
    const lightBucketColors: string[] = new Array(BUCKET_COUNT);
    for (let b = 0; b < BUCKET_COUNT; b++) {
      const p = b / (BUCKET_COUNT - 1);
      const alphaD = 0.15 + p * 0.27;
      const rD = (16 + p * 56) | 0;
      const gD = (98 + p * 110) | 0;
      const bD = (224 + p * 31) | 0;
      darkBucketColors[b] = `rgba(${rD},${gD},${bD},${alphaD.toFixed(3)})`;

      const alphaL = 0.18 + p * 0.29;
      const rL = (18 + p * 26) | 0;
      const gL = (86 + p * 72) | 0;
      const bL = (214 + p * 41) | 0;
      lightBucketColors[b] = `rgba(${rL},${gL},${bL},${alphaL.toFixed(3)})`;
    }

    const getMaxDprForTier = (tier: QualityTier) => {
      if (tier === 'eco') return 1.0;
      if (tier === 'balanced') return 1.25;
      return 1.5;
    };

    // Shared aspect-ratio & quality-tier aware wave layout parameters
    const getWaveMetrics = (w: number, h: number, tier: QualityTier) => {
      const isMobile = w < 768;
      const isPortrait = h > w * 1.05;

      const filamentCount =
        tier === 'eco'
          ? isMobile ? 16 : 20
          : tier === 'balanced'
            ? isMobile ? 22 : 28
            : isMobile ? 26 : 34;

      const steps =
        tier === 'eco'
          ? isMobile ? 22 : 26
          : tier === 'balanced'
            ? isMobile ? 28 : 34
            : isMobile ? 32 : 40;

      const glowCount = tier === 'eco' ? 2 : tier === 'balanced' ? 3 : 4;
      const drawCrossMesh = tier === 'high' && !isMobile;

      if (isPortrait || isMobile) {
        return {
          isMobile: true,
          isPortrait,
          filamentCount,
          steps,
          glowCount,
          drawCrossMesh,
          // Overscan horizontally and sweep gracefully across the full portrait frame
          baseXStart: -0.26,
          baseXSpan: 1.52,
          baseYStart: 0.92,
          baseYSpan: 0.84,
          ribbonSpreadBase: Math.max(w * 0.72, h * 0.32),
          offsetXRatio: 0.48,
          offsetYRatio: 0.68,
          // Calmer harmonic frequencies prevent lines from knotting/pinching on narrow screens
          f1: 3.6,
          f2: 6.1,
          f3: 9.2,
          f4: 3.4,
          waveAmp1: h * 0.125,
          waveAmp2: h * 0.058,
          waveAmp3: h * 0.022,
          foldXAmp: w * 0.14,
          glowDia: Math.max(w * 1.05, h * 0.48),
        };
      }

      return {
        isMobile: false,
        isPortrait: false,
        filamentCount,
        steps,
        glowCount,
        drawCrossMesh,
        baseXStart: -0.08,
        baseXSpan: 1.16,
        baseYStart: 0.88,
        baseYSpan: 0.68,
        ribbonSpreadBase: Math.max(185, h * 0.27),
        offsetXRatio: 0.34,
        offsetYRatio: 0.76,
        f1: 5.2,
        f2: 8.6,
        f3: 13.5,
        f4: 4.8,
        waveAmp1: h * 0.11,
        waveAmp2: h * 0.055,
        waveAmp3: h * 0.024,
        foldXAmp: w * 0.038,
        glowDia: 560,
      };
    };

    const applyCanvasResolution = (nextWidth: number, nextHeight: number, targetDpr: number) => {
      const pixelW = Math.max(1, Math.floor(nextWidth * targetDpr));
      const pixelH = Math.max(1, Math.floor(nextHeight * targetDpr));
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      dpr = targetDpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initScene = (force = false) => {
      const rect = section.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width));
      const nextHeight = Math.max(1, Math.round(rect.height));

      // On mobile browsers, scrolling collapses/expands the top address bar causing small vertical-only
      // height deltas (~56-100px). Ignoring those micro-resizes prevents GPU texture reallocation flicker.
      if (!force && width > 0 && height > 0) {
        const widthDelta = Math.abs(nextWidth - width);
        const heightDelta = Math.abs(nextHeight - height);
        const isSmallMobileHeightShift = nextWidth < 768 && widthDelta <= 2 && heightDelta < 120;
        if ((widthDelta <= 1 && heightDelta <= 1) || isSmallMobileHeightShift) {
          return false;
        }
      }

      width = nextWidth;
      height = nextHeight;

      const targetDpr = Math.min(window.devicePixelRatio || 1, getMaxDprForTier(qualityTier));
      applyCanvasResolution(width, height, targetDpr);
      return true;
    };

    const getWavePointDirect = (
      u: number,
      layerRatio: number,
      time: number,
      tiltX: number,
      tiltY: number,
      m: ReturnType<typeof getWaveMetrics>
    ) => {
      const baseX = (m.baseXStart + u * m.baseXSpan) * width;
      const baseY = (m.baseYStart - u * m.baseYSpan) * height;
      const ribbonSpread = m.ribbonSpreadBase * layerRatio;

      const wave1 = Math.sin(u * m.f1 - time * 1.15 + layerRatio * 2.1) * m.waveAmp1;
      const wave2 = Math.cos(u * m.f2 + time * 0.78 - layerRatio * 3.0) * m.waveAmp2;
      const wave3 = Math.sin(u * m.f3 - time * 1.55 + layerRatio * 4.2) * m.waveAmp3;

      const foldX =
        Math.cos(u * m.f4 - time * 1.05 + layerRatio * 2.6) * m.foldXAmp +
        ribbonSpread * m.offsetXRatio +
        tiltX * 16 * layerRatio;

      const foldY =
        wave1 +
        wave2 +
        wave3 +
        ribbonSpread * m.offsetYRatio +
        tiltY * 16 * layerRatio;

      return {
        x: baseX + foldX,
        y: baseY + foldY,
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (width < 768) return;
      const rect = section.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      pointer.targetX = Math.max(-0.5, Math.min(0.5, nx));
      pointer.targetY = Math.max(-0.5, Math.min(0.5, ny));
    };

    const handleScroll = () => {
      lastScrollAt = performance.now();
    };

    const maybeAdaptQuality = (rawDt: number, timestamp: number) => {
      // Never adapt while actively scrolling or after a background tab pause
      if (timestamp - lastScrollAt < 240 || rawDt < 4 || rawDt > 120) return;

      emaFrameMs = emaFrameMs * 0.9 + rawDt * 0.1;
      framesSinceTierCheck += 1;

      if (framesSinceTierCheck < 28) return;

      // Auto-step down when frame times exceed smooth 60fps budget so motion stays fluid on every device
      if (emaFrameMs > 22.5 && qualityTier !== 'eco') {
        qualityTier = qualityTier === 'high' ? 'balanced' : 'eco';
        framesSinceTierCheck = 0;
        emaFrameMs = 16.67;

        const nextDpr = Math.min(window.devicePixelRatio || 1, getMaxDprForTier(qualityTier));
        if (Math.abs(nextDpr - dpr) > 0.08 && width > 0 && height > 0) {
          applyCanvasResolution(width, height, nextDpr);
        }
      } else if (framesSinceTierCheck > 120) {
        framesSinceTierCheck = 28;
      }
    };

    const renderFrame = (timestamp: number) => {
      if (width <= 0 || height <= 0) return;

      const rawDt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      maybeAdaptQuality(rawDt, timestamp);

      // Smooth delta clamping prevents frame-time spikes from causing visual jumps
      const dt = Math.min(34, Math.max(4, rawDt)) / 16.667;

      if (!prefersReducedMotion) {
        simTime += dt * 0.013;
      }

      const lerpFactor = 1 - Math.pow(0.92, dt);
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * lerpFactor;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * lerpFactor;

      const isDark = isDarkTheme;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      const m = getWaveMetrics(width, height, qualityTier);
      const { filamentCount, steps, glowCount, ribbonSpreadBase, waveAmp1, waveAmp2, waveAmp3, foldXAmp } = m;

      // Precompute 1D U-step trig tables once per frame
      const t115 = simTime * 1.15;
      const t078 = simTime * 0.78;
      const t155 = simTime * 1.55;
      const t105 = simTime * 1.05;

      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        baseXArr[s] = (m.baseXStart + u * m.baseXSpan) * width;
        baseYArr[s] = (m.baseYStart - u * m.baseYSpan) * height;

        const a1 = u * m.f1 - t115;
        sinU1[s] = Math.sin(a1);
        cosU1[s] = Math.cos(a1);

        const a2 = u * m.f2 + t078;
        sinU2[s] = Math.sin(a2);
        cosU2[s] = Math.cos(a2);

        const a3 = u * m.f3 - t155;
        sinU3[s] = Math.sin(a3);
        cosU3[s] = Math.cos(a3);

        const a4 = u * m.f4 - t105;
        cosU4[s] = Math.cos(a4);
        sinU4[s] = Math.sin(a4);
      }

      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Volumetric Cobalt-Sapphire Under-Glow
      const volumeSprite = isDark ? blueVolumeSpriteDark : blueVolumeSpriteLight;
      const glowDia = m.glowDia;
      const glowHalf = glowDia * 0.5;
      const glowStep = glowCount > 1 ? 0.78 / (glowCount - 1) : 0;
      for (let g = 0; g < glowCount; g++) {
        const gu = 0.11 + g * glowStep;
        const gp = getWavePointDirect(
          gu,
          g % 2 === 0 ? 0.15 : -0.15,
          simTime,
          pointer.smoothX,
          pointer.smoothY,
          m
        );
        ctx.drawImage(volumeSprite, gp.x - glowHalf, gp.y - glowHalf, glowDia, glowDia);
      }

      // 2. 5-Bucket Batched 3D Silk Mesh Filaments (only 5 GPU stroke calls total per frame!)
      const bucketPalette = isDark ? darkBucketColors : lightBucketColors;
      const denom = Math.max(1, filamentCount - 1);

      for (let f = 0; f < filamentCount; f++) {
        const normF = f / denom;
        const ridgePulse = 0.5 + 0.5 * Math.sin(normF * Math.PI * 4.5 - simTime * 1.45);
        filamentBuckets[f] = Math.min(BUCKET_COUNT - 1, Math.max(0, (ridgePulse * BUCKET_COUNT) | 0));
      }

      for (let bucket = 0; bucket < BUCKET_COUNT; bucket++) {
        ctx.strokeStyle = bucketPalette[bucket];
        ctx.lineWidth = bucket >= BUCKET_COUNT - 2 ? (m.isMobile ? 1.5 : 1.6) : (m.isMobile ? 1.05 : 1.15);
        ctx.beginPath();

        let hasAny = false;
        for (let f = 0; f < filamentCount; f++) {
          if (filamentBuckets[f] !== bucket) continue;
          hasAny = true;

          const normF = f / denom;
          const layerRatio = (normF - 0.5) * 2;
          const ribbonSpread = ribbonSpreadBase * layerRatio;

          const l21 = layerRatio * 2.1;
          const sinL21 = Math.sin(l21);
          const cosL21 = Math.cos(l21);

          const l30 = layerRatio * 3.0;
          const sinL30 = Math.sin(l30);
          const cosL30 = Math.cos(l30);

          const l42 = layerRatio * 4.2;
          const sinL42 = Math.sin(l42);
          const cosL42 = Math.cos(l42);

          const l26 = layerRatio * 2.6;
          const sinL26 = Math.sin(l26);
          const cosL26 = Math.cos(l26);

          const offsetXConst = ribbonSpread * m.offsetXRatio + pointer.smoothX * 16 * layerRatio;
          const offsetYConst = ribbonSpread * m.offsetYRatio + pointer.smoothY * 16 * layerRatio;

          let prevX =
            baseXArr[0] +
            (cosU4[0] * cosL26 - sinU4[0] * sinL26) * foldXAmp +
            offsetXConst;
          let prevY =
            baseYArr[0] +
            (sinU1[0] * cosL21 + cosU1[0] * sinL21) * waveAmp1 +
            (cosU2[0] * cosL30 + sinU2[0] * sinL30) * waveAmp2 +
            (sinU3[0] * cosL42 + cosU3[0] * sinL42) * waveAmp3 +
            offsetYConst;

          ctx.moveTo(prevX, prevY);

          for (let s = 1; s <= steps; s++) {
            const ptX =
              baseXArr[s] +
              (cosU4[s] * cosL26 - sinU4[s] * sinL26) * foldXAmp +
              offsetXConst;
            const ptY =
              baseYArr[s] +
              (sinU1[s] * cosL21 + cosU1[s] * sinL21) * waveAmp1 +
              (cosU2[s] * cosL30 + sinU2[s] * sinL30) * waveAmp2 +
              (sinU3[s] * cosL42 + cosU3[s] * sinL42) * waveAmp3 +
              offsetYConst;

            ctx.quadraticCurveTo(prevX, prevY, (prevX + ptX) * 0.5, (prevY + ptY) * 0.5);
            prevX = ptX;
            prevY = ptY;
          }
          ctx.lineTo(prevX, prevY);
        }

        if (hasAny) {
          ctx.stroke();
        }
      }

      // 3. Optional Subtle Cross-Mesh Weave (only on high-tier desktop GPUs)
      if (m.drawCrossMesh) {
        const crossStride = 3;
        const crossSteps = 6;
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = isDark ? 'rgba(38, 125, 250, 0.075)' : 'rgba(29, 98, 232, 0.095)';
        ctx.beginPath();
        for (let s = 0; s <= steps; s += crossStride) {
          const u = s / steps;
          for (let k = 0; k <= crossSteps; k++) {
            const layerRatio = (k / crossSteps - 0.5) * 2;
            const pt = getWavePointDirect(
              u,
              layerRatio,
              simTime,
              pointer.smoothX,
              pointer.smoothY,
              m
            );
            if (k === 0) {
              ctx.moveTo(pt.x, pt.y);
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const tick = (timestamp: number) => {
      animationFrameId = 0;

      // Prioritize silky-smooth scrolling: while user is actively scrolling, paint every other frame
      // so the browser compositor has full GPU headroom, then seamlessly resume full frame rate
      const isActivelyScrolling = timestamp - lastScrollAt < 140;
      if (isActivelyScrolling) {
        scrollFrameSkip = !scrollFrameSkip;
        if (!scrollFrameSkip) {
          renderFrame(timestamp);
        }
      } else {
        scrollFrameSkip = false;
        renderFrame(timestamp);
      }

      if (!prefersReducedMotion && isVisible && isDocumentVisible) {
        animationFrameId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleLoop = () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
      if (!prefersReducedMotion && isVisible && isDocumentVisible) {
        lastTimestamp = performance.now();
        animationFrameId = window.requestAnimationFrame(tick);
      }
    };

    initScene(true);
    lastTimestamp = performance.now();
    renderFrame(lastTimestamp);
    scheduleLoop();

    const handleResize = () => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        const changed = initScene(false);
        if (changed) {
          // Draw synchronously immediately after buffer resize so no blank/corrupt frame ever shows
          lastTimestamp = performance.now();
          renderFrame(lastTimestamp);
          scheduleLoop();
        }
      }, 90);
    };

    const handleOrientationChange = () => {
      if (orientationTimer !== null) {
        window.clearTimeout(orientationTimer);
      }
      orientationTimer = window.setTimeout(() => {
        orientationTimer = null;
        initScene(true);
        lastTimestamp = performance.now();
        renderFrame(lastTimestamp);
        scheduleLoop();
      }, 140);
    };

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      if (isDocumentVisible) {
        // Force an immediate synchronous repaint on Android/iOS resume to clear any stale GPU surface
        initScene(false);
        lastTimestamp = performance.now();
        renderFrame(lastTimestamp);
        scheduleLoop();
      } else if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible) {
          isVisible = true;
          lastTimestamp = performance.now();
          renderFrame(lastTimestamp);
          scheduleLoop();
        } else if (!nowVisible && isVisible) {
          isVisible = false;
          if (animationFrameId) {
            window.cancelAnimationFrame(animationFrameId);
            animationFrameId = 0;
          }
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(section);

    // Cache theme changes outside the render loop for zero DOM reads inside requestAnimationFrame
    const themeObserver = new MutationObserver(() => {
      isDarkTheme = document.documentElement.classList.contains('dark');
      lastTimestamp = performance.now();
      renderFrame(lastTimestamp);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      if (orientationTimer !== null) {
        window.clearTimeout(orientationTimer);
      }
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [prefersReducedMotion]);

  const customHeroBg = customizations?.elements?.hero_bg?.imgUrl;

  return (
    <section
      ref={sectionRef}
      aria-label="Aidellex Technology Products and News Hero"
      className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#000000] border-b border-gray-200 dark:border-white/[0.08] min-h-[max(560px,78svh)] sm:min-h-[82vh] flex flex-col justify-center items-center py-14 sm:py-20 md:py-24 z-10 w-full transition-colors duration-300"
    >
      <style>{`
        @keyframes aidellex-cursor-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .aidellex-cursor {
            animation: none !important;
          }
        }
      `}</style>

      {/* Full-Viewport Auto-Smooth 3D Blue Silk Mesh Wave Canvas Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#FFFFFF] dark:bg-[#000000] transition-colors duration-300" aria-hidden="true">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />

        {/* Dark-mode Center & Edge Contrast Vignette */}
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 46% at 50% 48%, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.06) 65%, rgba(0,0,0,0.58) 100%)',
          }}
        />
        {/* Light-mode Center Soft Readability Halo */}
        <div
          className="block dark:hidden absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 44% at 50% 48%, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.06) 68%, rgba(255,255,255,0.28) 100%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#FFFFFF] dark:from-[#000000] to-transparent" />
      </div>

      {customHeroBg && (
        <div className="absolute inset-0 z-0 overflow-hidden opacity-15 pointer-events-none">
          <img 
            onClick={(e) => { if (isEditMode && onSelectElement) { e.stopPropagation(); onSelectElement('hero_bg'); } }}
            src={customHeroBg} 
            alt="Custom Hero Spotlight" 
            className={`w-full h-full object-cover select-none transition-all duration-500 ${isEditMode ? 'cursor-pointer pointer-events-auto border-2 border-white/30' : ''}`} 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFFFFF] dark:from-[#000000] via-transparent to-[#FFFFFF] dark:to-[#000000]" />
        </div>
      )}

      {isEditMode && (
        <button
          onClick={(e) => { e.stopPropagation(); if (onSelectElement) onSelectElement('hero_bg'); }}
          className="absolute top-2 right-4 z-30 px-3.5 py-1.5 rounded-full bg-zinc-900 text-zinc-200 font-sans text-xs font-medium hover:bg-zinc-800 cursor-pointer shadow-lg"
        >
          Style Spotlight Graphics
        </button>
      )}

      {/* Centered Hero Content */}
      <div className="relative z-10 mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 w-full">
        <div className="w-full text-center mx-auto flex flex-col items-center space-y-4 sm:space-y-6">
          
          {/* Main Heading: Big on Mobile (strict 2 lines) and Extra Large on Big Displays */}
          <div className="space-y-2.5 sm:space-y-4 flex flex-col items-center text-center w-full">
            <h1 className="font-display font-bold tracking-tight text-[clamp(1.82rem,7.6vw,2.75rem)] sm:text-5xl md:text-6xl lg:text-[74px] xl:text-[82px] text-[#111827] dark:text-[#FFFFFF] leading-[1.1] text-center mx-auto drop-shadow-[0_2px_18px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] transition-colors duration-300">
              <span className="block whitespace-nowrap">
                Explore the Latest in
              </span>
              <span className="block whitespace-nowrap">
                Tech Products &amp; News
              </span>
            </h1>

            {/* Memoized Discover Typing Line (isolated from Hero canvas re-renders) */}
            <DiscoverTypingLine prefersReducedMotion={prefersReducedMotion} />
          </div>

          {/* Subtitle: Small & Short on Mobile, Full on Tablet & Desktop */}
          <p className="sm:hidden font-sans text-xs text-[#4B5563] dark:text-[#A1A1AA] leading-relaxed max-w-[260px] text-center mx-auto drop-shadow-[0_1px_10px_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-colors duration-300">
            Latest tech products, launches &amp; innovation news.
          </p>
          <p className="hidden sm:block font-sans text-base md:text-lg text-[#4B5563] dark:text-[#B5B9CA] leading-[1.65] max-w-2xl text-center mx-auto drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-colors duration-300">
            Get the latest updates on technology products, new launches, leading tech companies and innovations shaping the digital world.
          </p>

          {/* Existing Buttons (Preserved Unchanged) */}
          <div className="flex flex-row items-center justify-center gap-3 sm:gap-4 pt-2 w-full max-w-sm sm:max-w-none">
            <div 
              onClick={(e) => {
                if (isEditMode && onSelectElement) {
                  e.stopPropagation();
                  onSelectElement('hero_btn_left');
                }
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <button
                onClick={() => {
                  if (!isEditMode) {
                    if (onExploreArticles) {
                      onExploreArticles();
                    } else {
                      const el = document.getElementById('top-categories') || document.getElementById('categories-section');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else if (onNavigate) {
                        onNavigate('/?scroll=categories');
                      } else if (onExploreAI) {
                        onExploreAI();
                      }
                    }
                  }
                }}
                className="group w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] px-6 sm:px-7 py-3.5 text-white transition-all duration-200 cursor-pointer select-none"
              >
                <EditableNode
                  id="hero_btn_left"
                  defaultText="Explore Articles"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-sm font-medium text-white block whitespace-nowrap"
                />
                <ArrowDown className="h-4 w-4 text-white shrink-0 transition-transform group-hover:translate-y-0.5" />
              </button>
            </div>

            <div 
              onClick={(e) => {
                if (isEditMode && onSelectElement) {
                  e.stopPropagation();
                  onSelectElement('hero_btn_right');
                }
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <button
                onClick={() => {
                  if (!isEditMode) {
                    onExploreTrending();
                  }
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] dark:bg-[#111826] dark:hover:bg-[#162033] px-6 sm:px-7 py-3.5 cursor-pointer transition-colors duration-300 select-none"
              >
                <EditableNode
                  id="hero_btn_right"
                  defaultText="View Trending"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-sm font-medium text-[#174EA6] dark:text-[#93C5FD] block whitespace-nowrap"
                />
              </button>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
