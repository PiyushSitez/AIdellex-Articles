import React, { useState, useEffect, useRef } from 'react';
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
  'Apple',
  'Samsung',
  'Xiaomi',
  'OnePlus',
  'Vivo',
  'OPPO',
  'Realme',
  'Motorola',
  'Google',
];

interface SparkParticle {
  u: number;          // normalized progress along the diagonal wave (0..1)
  vOffset: number;    // offset across the wave ribbon thickness
  speed: number;
  size: number;
  isGold: boolean;
  twinkleSpeed: number;
  twinklePhase: number;
  baseAlpha: number;
}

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
  const [companyIndex, setCompanyIndex] = useState(0);
  const [displayedCompany, setDisplayedCompany] = useState('Apple');
  const [isDeleting, setIsDeleting] = useState(false);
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

  // Typing & backspace animation for Discover line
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

  // Flowing 3D Blue Silk Mesh Wave + Warm Golden & White Stardust Particles (95% matching reference image)
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let sparks: SparkParticle[] = [];

    const pointer = {
      targetX: 0.5,
      targetY: 0.5,
      smoothX: 0.5,
      smoothY: 0.5,
    };

    const initScene = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 768;
      const sparkCount = isMobile ? 65 : 130;

      sparks = Array.from({ length: sparkCount }, () => ({
        u: Math.random(),
        vOffset: (Math.random() - 0.5) * 1.65,
        speed: 0.00025 + Math.random() * 0.00055,
        size: 0.8 + Math.random() * 1.9,
        isGold: Math.random() > 0.25, // 75% warm gold/amber sparkles, 25% ice-white/blue sparks
        twinkleSpeed: 0.0018 + Math.random() * 0.0032,
        twinklePhase: Math.random() * Math.PI * 2,
        baseAlpha: 0.35 + Math.random() * 0.6,
      }));
    };

    // Compute 3D wave fold position along the diagonal bottom-left to top-right flow
    const getWavePoint = (u: number, layerRatio: number, time: number, tiltX: number, tiltY: number) => {
      // Diagonal sweep from bottom-left (-0.06, 0.92) to upper-right (1.06, 0.14)
      const baseX = (-0.06 + u * 1.12) * width;
      const baseY = (0.88 - u * 0.68) * height;

      const ribbonSpread = (width < 640 ? 95 : 165) * layerRatio;

      // Multi-harmonic 3D silk folds
      const wave1 = Math.sin(u * 5.2 - time * 1.15 + layerRatio * 2.1) * (height * 0.11);
      const wave2 = Math.cos(u * 8.6 + time * 0.78 - layerRatio * 3.0) * (height * 0.055);
      const wave3 = Math.sin(u * 13.5 - time * 1.55 + layerRatio * 4.2) * (height * 0.025);

      // Lateral 3D fold displacement that creates overlapping mesh ridges
      const foldX =
        Math.cos(u * 4.8 - time * 1.05 + layerRatio * 2.6) * (width * 0.038) +
        ribbonSpread * 0.32 +
        tiltX * 18 * layerRatio;

      const foldY =
        wave1 +
        wave2 +
        wave3 +
        ribbonSpread * 0.72 +
        tiltY * 18 * layerRatio;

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
      ctx.clearRect(0, 0, width, height);

      const time = prefersReducedMotion ? 1.4 : timestamp * 0.00075;
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * 0.06;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * 0.06;

      const isMobile = width < 768;
      const filamentCount = isMobile ? 48 : 80;
      const steps = isMobile ? 56 : 90;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Deep Cobalt-Sapphire Volumetric Under-Glow along the diagonal wave path
      for (let g = 0; g < 5; g++) {
        const gu = 0.12 + g * 0.2;
        const gp = getWavePoint(gu, (g % 2 === 0 ? 0.12 : -0.12), time, pointer.smoothX, pointer.smoothY);
        const radius = isMobile ? 165 : 275;
        const grad = ctx.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, radius);
        grad.addColorStop(0, 'rgba(22, 92, 245, 0.24)');
        grad.addColorStop(0.5, 'rgba(12, 52, 168, 0.11)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. 3D Silk Mesh Filaments (producing bright sapphire crests where 3D folds overlap)
      for (let f = 0; f < filamentCount; f++) {
        const normF = f / (filamentCount - 1); // 0..1
        const layerRatio = (normF - 0.5) * 2;  // -1..1

        const edgeHighlight = Math.pow(Math.abs(layerRatio), 1.35);
        const ridgePulse = 0.5 + 0.5 * Math.sin(normF * Math.PI * 4.5 - time * 1.45);
        const alpha = 0.075 + ridgePulse * 0.175 + edgeHighlight * 0.08;

        const r = Math.round(16 + ridgePulse * 52);
        const g = Math.round(95 + ridgePulse * 105);
        const b = Math.round(220 + ridgePulse * 35);

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = ridgePulse > 0.76 ? 1.55 : 1.0;

        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const pt = getWavePoint(u, layerRatio, time, pointer.smoothX, pointer.smoothY);
          if (s === 0) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.stroke();
      }

      // 3. Fine Cross-Mesh Weave Lines (authentic 3D silk mesh weave)
      const crossCount = isMobile ? 36 : 64;
      for (let c = 0; c < crossCount; c++) {
        const u = c / crossCount;
        const waveShimmer = 0.5 + 0.5 * Math.sin(u * 12 - time * 1.8);
        ctx.strokeStyle = `rgba(38, 125, 250, ${(0.045 + waveShimmer * 0.085).toFixed(3)})`;
        ctx.lineWidth = 0.8;

        ctx.beginPath();
        const crossSteps = 12;
        for (let k = 0; k <= crossSteps; k++) {
          const layerRatio = (k / crossSteps - 0.5) * 2;
          const pt = getWavePoint(u, layerRatio, time, pointer.smoothX, pointer.smoothY);
          if (k === 0) {
            ctx.moveTo(pt.x, pt.y);
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        ctx.stroke();
      }

      // 4. Warm Golden-Amber & Ice-White Stardust Sparkles Drifting Along the Blue Silk Wave
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        if (!prefersReducedMotion) {
          sp.u += sp.speed;
          if (sp.u > 1.04) {
            sp.u = -0.04;
          }
        }

        const pt = getWavePoint(sp.u, sp.vOffset * 0.75, time, pointer.smoothX, pointer.smoothY);
        const twinkle = 0.45 + 0.55 * Math.sin(timestamp * sp.twinkleSpeed + sp.twinklePhase);
        const edgeFade = Math.sin(Math.max(0, Math.min(1, sp.u)) * Math.PI);
        const alpha = sp.baseAlpha * twinkle * edgeFade;

        if (alpha <= 0.02) continue;

        const coreRGB = sp.isGold ? '253, 224, 115' : '195, 228, 255';
        const haloRGB = sp.isGold ? '245, 158, 11' : '59, 130, 246';

        if (sp.size > 1.25) {
          const haloGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, sp.size * 4.0);
          haloGrad.addColorStop(0, `rgba(${haloRGB}, ${(alpha * 0.62).toFixed(3)})`);
          haloGrad.addColorStop(1, `rgba(${haloRGB}, 0)`);
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, sp.size * 4.0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${coreRGB}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    initScene();
    renderFrame(performance.now());

    const handleResize = () => {
      initScene();
      if (prefersReducedMotion) {
        renderFrame(performance.now());
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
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
      className="relative overflow-hidden bg-[#000000] border-b border-white/[0.08] pt-14 pb-16 sm:pt-20 sm:pb-22 md:pt-24 md:pb-28 z-10 w-full"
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

      {/* Pure Procedural 3D Blue Silk Mesh Wave + Flowing Golden Stardust Canvas Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#000000]" aria-hidden="true">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />

        {/* Smooth Center & Edge Contrast Vignette for Crisp Typography */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 52% 46% at 50% 46%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.08) 65%, rgba(0,0,0,0.68) 100%)',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#000000] to-transparent" />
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
          <div className="absolute inset-0 bg-gradient-to-t from-[#000000] via-transparent to-[#000000]" />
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
      <div className="relative z-10 mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        <div className="w-full text-center mx-auto flex flex-col items-center space-y-5 sm:space-y-7">
          
          {/* Main Heading (Strict 2-Line Layout: "Explore the Latest in" on top, "Tech Products & News" below) */}
          <div className="space-y-3 sm:space-y-4 flex flex-col items-center text-center w-full">
            <h1 className="font-display font-bold tracking-tight text-[clamp(1.75rem,7.2vw,4.35rem)] sm:text-5xl md:text-6xl lg:text-[68px] text-[#FFFFFF] leading-[1.12] text-center mx-auto drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
              <span className="block whitespace-nowrap">
                Explore the Latest in
              </span>
              <span className="block whitespace-nowrap">
                Tech Products &amp; News
              </span>
            </h1>

            {/* Clean Boxless Discover Typing Line (Scaled Larger on Mobile & Desktop) */}
            <div
              className="font-display font-bold tracking-tight text-[clamp(1.45rem,5.8vw,3.35rem)] sm:text-4xl md:text-5xl lg:text-[52px] leading-[1.18] min-h-[1.22em] flex items-center justify-center flex-wrap gap-x-2.5 text-center mx-auto drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="text-[#FFFFFF]">Discover</span>
              <span className="inline-flex items-center text-[#60A5FA]">
                <span>{displayedCompany}</span>
                <span
                  aria-hidden="true"
                  className="aidellex-cursor ml-1.5 inline-block w-[3px] sm:w-[4px] h-[0.86em] bg-[#60A5FA] rounded-full shrink-0 shadow-[0_0_12px_rgba(96,165,250,0.85)]"
                  style={{ animation: 'aidellex-cursor-blink 1s infinite' }}
                />
              </span>
              <span className="sr-only">
                Apple, Samsung, Xiaomi, OnePlus, Vivo, OPPO, Realme, Motorola, and Google.
              </span>
            </div>
          </div>

          {/* Subtitle: Short on Mobile, Full on Tablet & Desktop */}
          <p className="sm:hidden font-sans text-sm text-[#D4D4D8] leading-relaxed max-w-xs text-center mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            Latest tech products, new launches &amp; innovation news.
          </p>
          <p className="hidden sm:block font-sans text-base md:text-lg lg:text-xl text-[#D4D4D8] leading-[1.65] max-w-2xl text-center mx-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
            Get the latest updates on technology products, new launches, leading tech companies and innovations shaping the digital world.
          </p>

          {/* Existing Buttons (Preserved Unchanged) */}
          <div className="flex flex-row items-center justify-center gap-3.5 sm:gap-4 pt-2 w-full max-w-md sm:max-w-none">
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
                className="group w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] px-7 py-3.5 text-white transition-all duration-200 cursor-pointer select-none"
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
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] dark:bg-[#111826] dark:hover:bg-[#162033] px-7 py-3.5 cursor-pointer transition-colors duration-300 select-none"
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
