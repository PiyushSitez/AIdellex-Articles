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

interface SparkParticle {
  u: number;
  vOffset: number;
  speed: number;
  size: number;
  isGold: boolean;
  twinkleSpeed: number;
  twinklePhase: number;
  baseAlpha: number;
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

  // Locked 60/120fps Trigonometric-LUT Hardware-Accelerated 3D Blue Silk Mesh Wave + Golden Stardust Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) return;

    let animationFrameId = 0;
    let isVisible = true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let sparks: SparkParticle[] = [];
    let lastTimestamp = performance.now();
    let simTime = 1.4;
    let isDarkTheme = document.documentElement.classList.contains('dark');

    // Dark-mode pre-baked GPU sprites
    const blueVolumeSpriteDark = createGlowSprite(128, [
      [0, 'rgba(22, 92, 245, 0.30)'],
      [0.5, 'rgba(12, 52, 168, 0.13)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    const goldSparkSpriteDark = createGlowSprite(36, [
      [0, 'rgba(255, 248, 210, 1)'],
      [0.24, 'rgba(253, 224, 115, 0.92)'],
      [0.54, 'rgba(245, 158, 11, 0.35)'],
      [1, 'rgba(245, 158, 11, 0)'],
    ]);

    const iceSparkSpriteDark = createGlowSprite(36, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.24, 'rgba(195, 228, 255, 0.9)'],
      [0.54, 'rgba(59, 130, 246, 0.35)'],
      [1, 'rgba(59, 130, 246, 0)'],
    ]);

    // Light-mode pre-baked GPU sprites
    const blueVolumeSpriteLight = createGlowSprite(128, [
      [0, 'rgba(37, 99, 235, 0.18)'],
      [0.5, 'rgba(59, 130, 246, 0.08)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);

    const goldSparkSpriteLight = createGlowSprite(36, [
      [0, 'rgba(217, 119, 6, 0.96)'],
      [0.26, 'rgba(245, 158, 11, 0.85)'],
      [0.55, 'rgba(251, 191, 36, 0.32)'],
      [1, 'rgba(251, 191, 36, 0)'],
    ]);

    const iceSparkSpriteLight = createGlowSprite(36, [
      [0, 'rgba(29, 78, 216, 0.96)'],
      [0.26, 'rgba(37, 99, 235, 0.82)'],
      [0.55, 'rgba(96, 165, 250, 0.32)'],
      [1, 'rgba(96, 165, 250, 0)'],
    ]);

    const pointer = {
      targetX: 0,
      targetY: 0,
      smoothX: 0,
      smoothY: 0,
    };

    // Pre-allocated typed lookup tables to avoid per-frame allocations and redundant trig calls
    const MAX_STEPS = 56;
    const baseXArr = new Float32Array(MAX_STEPS + 1);
    const baseYArr = new Float32Array(MAX_STEPS + 1);
    const sinU52 = new Float32Array(MAX_STEPS + 1);
    const cosU52 = new Float32Array(MAX_STEPS + 1);
    const sinU86 = new Float32Array(MAX_STEPS + 1);
    const cosU86 = new Float32Array(MAX_STEPS + 1);
    const sinU135 = new Float32Array(MAX_STEPS + 1);
    const cosU135 = new Float32Array(MAX_STEPS + 1);
    const cosU48 = new Float32Array(MAX_STEPS + 1);
    const sinU48 = new Float32Array(MAX_STEPS + 1);

    // Pre-baked color strings for dark & light modes (32 levels of ridgePulse)
    const COLOR_STEPS = 32;
    const darkFilamentColors: string[] = new Array(COLOR_STEPS);
    const lightFilamentColors: string[] = new Array(COLOR_STEPS);
    for (let i = 0; i < COLOR_STEPS; i++) {
      const p = i / (COLOR_STEPS - 1);
      const alphaD = 0.13 + p * 0.25;
      const rD = (16 + p * 54) | 0;
      const gD = (96 + p * 108) | 0;
      const bD = (222 + p * 33) | 0;
      darkFilamentColors[i] = `rgba(${rD},${gD},${bD},${alphaD.toFixed(3)})`;

      const alphaL = 0.16 + p * 0.29;
      const rL = (18 + p * 24) | 0;
      const gL = (84 + p * 70) | 0;
      const bL = (212 + p * 43) | 0;
      lightFilamentColors[i] = `rgba(${rL},${gL},${bL},${alphaL.toFixed(3)})`;
    }

    const initScene = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      // Cap DPR at 1.25 for silky-smooth fillrate on high-DPI mobile and 4K displays
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const sparkCount = isMobile ? 52 : 88;

      sparks = Array.from({ length: sparkCount }, () => ({
        u: Math.random(),
        vOffset: (Math.random() - 0.5) * 1.75,
        speed: 0.00032 + Math.random() * 0.00048,
        size: 1.1 + Math.random() * 1.85,
        isGold: Math.random() > 0.25,
        twinkleSpeed: 1.6 + Math.random() * 2.3,
        twinklePhase: Math.random() * Math.PI * 2,
        baseAlpha: 0.48 + Math.random() * 0.52,
      }));
    };

    const getWavePointDirect = (
      u: number,
      layerRatio: number,
      time: number,
      tiltX: number,
      tiltY: number,
      ribbonSpreadBase: number,
      isMobile: boolean
    ) => {
      const baseX = (-0.08 + u * 1.16) * width;
      const baseY = (isMobile ? 0.86 - u * 0.72 : 0.88 - u * 0.68) * height;
      const ribbonSpread = ribbonSpreadBase * layerRatio;

      const waveAmp1 = isMobile ? height * 0.13 : height * 0.11;
      const waveAmp2 = isMobile ? height * 0.065 : height * 0.055;
      const waveAmp3 = isMobile ? height * 0.028 : height * 0.024;

      const wave1 = Math.sin(u * 5.2 - time * 1.15 + layerRatio * 2.1) * waveAmp1;
      const wave2 = Math.cos(u * 8.6 + time * 0.78 - layerRatio * 3.0) * waveAmp2;
      const wave3 = Math.sin(u * 13.5 - time * 1.55 + layerRatio * 4.2) * waveAmp3;

      const foldX =
        Math.cos(u * 4.8 - time * 1.05 + layerRatio * 2.6) * (width * (isMobile ? 0.055 : 0.038)) +
        ribbonSpread * 0.34 +
        tiltX * 16 * layerRatio;

      const foldY =
        wave1 +
        wave2 +
        wave3 +
        ribbonSpread * 0.76 +
        tiltY * 16 * layerRatio;

      return {
        x: baseX + foldX,
        y: baseY + foldY,
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      pointer.targetX = Math.max(-0.5, Math.min(0.5, nx));
      pointer.targetY = Math.max(-0.5, Math.min(0.5, ny));
    };

    const renderFrame = (timestamp: number) => {
      const rawDt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;
      // Smooth delta clamping prevents frame-time spikes from causing visual jumps
      const dt = Math.min(28, Math.max(5, rawDt)) / 16.667;

      if (!prefersReducedMotion) {
        simTime += dt * 0.0135;
      }

      const lerpFactor = 1 - Math.pow(0.92, dt);
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * lerpFactor;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * lerpFactor;

      const isDark = isDarkTheme;
      ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      const isMobile = width < 768;
      const filamentCount = isMobile ? 30 : 44;
      const steps = isMobile ? 32 : 46;
      const ribbonSpreadBase = isMobile
        ? Math.max(width * 0.38, height * 0.22)
        : Math.max(175, height * 0.26);

      const waveAmp1 = isMobile ? height * 0.13 : height * 0.11;
      const waveAmp2 = isMobile ? height * 0.065 : height * 0.055;
      const waveAmp3 = isMobile ? height * 0.028 : height * 0.024;
      const foldXAmp = width * (isMobile ? 0.055 : 0.038);

      // Precompute 1D U-step trig tables once per frame (only ~46 iterations total!)
      const t115 = simTime * 1.15;
      const t078 = simTime * 0.78;
      const t155 = simTime * 1.55;
      const t105 = simTime * 1.05;

      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        baseXArr[s] = (-0.08 + u * 1.16) * width;
        baseYArr[s] = (isMobile ? 0.86 - u * 0.72 : 0.88 - u * 0.68) * height;

        const a52 = u * 5.2 - t115;
        sinU52[s] = Math.sin(a52);
        cosU52[s] = Math.cos(a52);

        const a86 = u * 8.6 + t078;
        sinU86[s] = Math.sin(a86);
        cosU86[s] = Math.cos(a86);

        const a135 = u * 13.5 - t155;
        sinU135[s] = Math.sin(a135);
        cosU135[s] = Math.cos(a135);

        const a48 = u * 4.8 - t105;
        cosU48[s] = Math.cos(a48);
        sinU48[s] = Math.sin(a48);
      }

      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Volumetric Cobalt-Sapphire Under-Glow
      const volumeSprite = isDark ? blueVolumeSpriteDark : blueVolumeSpriteLight;
      const glowDia = isMobile ? Math.max(340, height * 0.45) : 560;
      const glowHalf = glowDia * 0.5;
      for (let g = 0; g < 5; g++) {
        const gu = 0.12 + g * 0.2;
        const gp = getWavePointDirect(
          gu,
          g % 2 === 0 ? 0.14 : -0.14,
          simTime,
          pointer.smoothX,
          pointer.smoothY,
          ribbonSpreadBase,
          isMobile
        );
        ctx.drawImage(volumeSprite, gp.x - glowHalf, gp.y - glowHalf, glowDia, glowDia);
      }

      // 2. 3D Silk Mesh Filaments using fast angle-addition identities from precomputed tables
      const colorPalette = isDark ? darkFilamentColors : lightFilamentColors;

      for (let f = 0; f < filamentCount; f++) {
        const normF = f / (filamentCount - 1);
        const layerRatio = (normF - 0.5) * 2;
        const ribbonSpread = ribbonSpreadBase * layerRatio;

        const ridgePulse = 0.5 + 0.5 * Math.sin(normF * Math.PI * 4.5 - simTime * 1.45);
        const colorIdx = Math.min(COLOR_STEPS - 1, Math.max(0, (ridgePulse * (COLOR_STEPS - 1)) | 0));

        ctx.strokeStyle = colorPalette[colorIdx];
        ctx.lineWidth = ridgePulse > 0.72 ? 1.65 : 1.15;

        // Precompute layer angle sines/cosines once per filament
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

        const offsetXConst = ribbonSpread * 0.34 + pointer.smoothX * 16 * layerRatio;
        const offsetYConst = ribbonSpread * 0.76 + pointer.smoothY * 16 * layerRatio;

        ctx.beginPath();

        // s = 0
        let prevX =
          baseXArr[0] +
          (cosU48[0] * cosL26 - sinU48[0] * sinL26) * foldXAmp +
          offsetXConst;
        let prevY =
          baseYArr[0] +
          (sinU52[0] * cosL21 + cosU52[0] * sinL21) * waveAmp1 +
          (cosU86[0] * cosL30 + sinU86[0] * sinL30) * waveAmp2 +
          (sinU135[0] * cosL42 + cosU135[0] * sinL42) * waveAmp3 +
          offsetYConst;

        ctx.moveTo(prevX, prevY);

        for (let s = 1; s <= steps; s++) {
          const ptX =
            baseXArr[s] +
            (cosU48[s] * cosL26 - sinU48[s] * sinL26) * foldXAmp +
            offsetXConst;
          const ptY =
            baseYArr[s] +
            (sinU52[s] * cosL21 + cosU52[s] * sinL21) * waveAmp1 +
            (cosU86[s] * cosL30 + sinU86[s] * sinL30) * waveAmp2 +
            (sinU135[s] * cosL42 + cosU135[s] * sinL42) * waveAmp3 +
            offsetYConst;

          ctx.quadraticCurveTo(prevX, prevY, (prevX + ptX) * 0.5, (prevY + ptY) * 0.5);
          prevX = ptX;
          prevY = ptY;
        }
        ctx.lineTo(prevX, prevY);
        ctx.stroke();
      }

      // 3. Batched Fine Cross-Mesh Weave Lines (single batched stroke call for ultra-low GPU overhead)
      const crossStride = 2;
      const crossSteps = 7;
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = isDark ? 'rgba(38, 125, 250, 0.085)' : 'rgba(29, 98, 232, 0.12)';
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
            ribbonSpreadBase,
            isMobile
          );
          if (k === 0) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
      }
      ctx.stroke();

      // 4. Warm Golden-Amber & Ice-Blue Stardust Sparkles
      const goldSprite = isDark ? goldSparkSpriteDark : goldSparkSpriteLight;
      const iceSprite = isDark ? iceSparkSpriteDark : iceSparkSpriteLight;

      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        if (!prefersReducedMotion) {
          sp.u += sp.speed * dt;
          if (sp.u > 1.04) {
            sp.u = -0.04;
          }
        }

        const pt = getWavePointDirect(
          sp.u,
          sp.vOffset * 0.78,
          simTime,
          pointer.smoothX,
          pointer.smoothY,
          ribbonSpreadBase,
          isMobile
        );
        const twinkle = 0.45 + 0.55 * Math.sin(simTime * sp.twinkleSpeed + sp.twinklePhase);
        const clampedU = Math.max(0, Math.min(1, sp.u));
        const edgeFade = Math.sin(clampedU * Math.PI);
        const alpha = sp.baseAlpha * twinkle * edgeFade;

        if (alpha <= 0.03) continue;

        const sprite = sp.isGold ? goldSprite : iceSprite;
        const drawDia = sp.size * 6.8;
        const drawHalf = drawDia * 0.5;

        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(sprite, pt.x - drawHalf, pt.y - drawHalf, drawDia, drawDia);
      }

      ctx.globalAlpha = 1;
      ctx.restore();

      if (!prefersReducedMotion && isVisible) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    initScene();
    lastTimestamp = performance.now();
    renderFrame(lastTimestamp);

    const handleResize = () => {
      initScene();
      if (prefersReducedMotion) {
        renderFrame(performance.now());
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible && !prefersReducedMotion) {
          isVisible = true;
          lastTimestamp = performance.now();
          animationFrameId = window.requestAnimationFrame(renderFrame);
        } else {
          isVisible = nowVisible;
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(section);

    // Cache theme changes outside the render loop for zero DOM reads inside requestAnimationFrame
    const themeObserver = new MutationObserver(() => {
      isDarkTheme = document.documentElement.classList.contains('dark');
      if (prefersReducedMotion) {
        renderFrame(performance.now());
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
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
      className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#000000] border-b border-gray-200 dark:border-white/[0.08] min-h-[calc(100svh-4rem)] sm:min-h-[82vh] flex flex-col justify-center items-center py-12 sm:py-20 md:py-24 z-10 w-full transition-colors duration-300"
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

      {/* Full-Viewport Procedural 3D Blue Silk Mesh Wave + Flowing Golden Stardust Canvas Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#FFFFFF] dark:bg-[#000000] transition-colors duration-300" aria-hidden="true">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block will-change-transform"
        />

        {/* Dark-mode Center & Edge Contrast Vignette */}
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 56% 44% at 50% 48%, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.05) 65%, rgba(0,0,0,0.6) 100%)',
          }}
        />
        {/* Light-mode Center Soft Readability Halo */}
        <div
          className="block dark:hidden absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 54% 42% at 50% 48%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 68%, rgba(255,255,255,0.35) 100%)',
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
