import React, { useState, useEffect, useRef, useMemo, memo } from 'react';
import { ArrowDown, ArrowRight, Search, X } from 'lucide-react';
import { EditableNode } from './EditableNode';
import { Article } from '../types';
import { getArticleLink, getArticleBrand } from '../categories';
import { getResponsiveImageProps, handleResponsiveImageError } from '../lib/imageOptimizer';

interface HeroProps {
  articles?: Article[];
  onExploreAI?: () => void;
  onExploreArticles?: () => void;
  onExploreTrending: () => void;
  onOpenSearch?: (initialQuery?: string) => void;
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

function detectInitialQualityTier(viewportWidth: number): QualityTier {
  if (typeof navigator === 'undefined') return viewportWidth < 768 ? 'balanced' : 'high';
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const saveData = Boolean(nav.connection?.saveData);
  const isMobile = viewportWidth < 768;

  if (saveData || cores <= 2 || memory <= 2) return 'eco';
  if (isMobile) return cores <= 4 || memory <= 4 ? 'eco' : 'balanced';
  if (cores <= 4 || memory <= 4) return 'balanced';
  return 'high';
}

// ============================================================================
// Hardware-Accelerated WebGL GLSL Shaders for Smooth 3D Topographical Dot-Mesh
// Single GPU draw call (gl.POINTS) -> 7,000-12,000 crisp dots at locked 60/120fps
// ============================================================================
const VERTEX_SHADER_SRC = `
  precision highp float;

  attribute vec2 aGridUV;

  uniform float uTime;
  uniform float uAspect;
  uniform float uDpr;
  uniform float uIsMobile;

  varying float vElevation;
  varying float vDepth;
  varying float vScreenX;
  varying float vBokeh;
  varying float vAlpha;

  void main() {
    float u = aGridUV.x; // 0.0 (left) -> 1.0 (right)
    float v = aGridUV.y; // 0.0 (near foreground) -> 1.0 (far mountain horizon)

    // Wide world span ensures seamless full-width edge-to-edge coverage on all aspect ratios
    float worldWidth = mix(46.0, 34.0, uIsMobile);
    float worldDepth = mix(30.0, 29.0, uIsMobile);

    float x = (u - 0.5) * worldWidth;
    // Slight non-linear Z spacing keeps foreground dense & far horizon finely woven
    // Extend foreground close to camera on BOTH desktop and mobile so dots reach the bottom edge
    float zCurve = v * 0.74 + v * v * 0.26;
    float zStart = mix(1.3, 1.4, uIsMobile);
    float z = zStart - zCurve * worldDepth;

    // ------------------------------------------------------------------------
    // Silky Rolling 3D Mountain Terrain:
    // - Balanced full presence on BOTH left & right sides (equal coverage)
    // - Graceful dipping center valley that rolls dynamically up & down
    // - Lively front & back opposing wave motion (when front rises, back dips smoothly)
    //   while uphill depth slope + pitch ensures front NEVER crosses above back level
    // ------------------------------------------------------------------------
    float w1 = sin(x * 0.20 + z * 0.22 - uTime * 0.72) * 1.18;
    float w2 = cos(x * 0.15 - z * 0.25 + uTime * 0.58) * 0.92;
    float w3 = sin((x * 0.12 + z * 0.18) * 1.25 + uTime * 0.44) * 0.56;
    float w4 = cos(x * 0.26 + z * 0.14 - uTime * 0.78) * 0.28;

    // Lively front-to-back wave motion (front moves clearly, back stays slightly fuller)
    float waveDepthScale = 0.54 + 0.46 * smoothstep(0.0, 0.72, v);

    // Balanced Left & Right mountain ridges with organic opposing breathing + dipping Center valley
    float ridgeDepthMask = smoothstep(0.12, 0.82, v);
    float leftMountain = exp(-pow((x + 10.5) * 0.105, 2.0)) * (1.85 + 0.48 * sin(uTime * 0.62 + 0.4));
    float rightMountain = exp(-pow((x - 10.5) * 0.105, 2.0)) * (1.85 + 0.48 * cos(uTime * 0.58 - 0.4));
    // Distinct dipping center valley that also breathes gently up & down
    float centerValley = -exp(-pow(x * 0.135, 2.0)) * (1.35 + 0.32 * sin(uTime * 0.68));

    // Progressive uphill slope toward back horizon prevents front waves from ever crossing above back skyline
    float uphillSlope = v * 2.55;

    float elevation =
      uphillSlope +
      (w1 + w2 + w3 + w4) * 0.54 * waveDepthScale +
      (leftMountain + rightMountain + centerValley) * ridgeDepthMask;

    // ------------------------------------------------------------------------
    // Balanced 3D Perspective Camera (Centered Yaw for Equal Left & Right Mesh)
    // ------------------------------------------------------------------------
    float camY = mix(6.8, 6.2, uIsMobile);
    float camZ = mix(4.8, 5.4, uIsMobile);

    vec3 rel = vec3(x, elevation - camY, z - camZ);

    // Zero yaw keeps left and right mesh volume perfectly symmetrical across the viewport
    vec3 yawed = rel;

    // Elevated downward pitch guarantees clean single-surface look with zero front/back level crossing
    float pitch = 0.295;
    float cp = cos(pitch);
    float sp = sin(pitch);
    vec3 viewPos = vec3(
      yawed.x,
      yawed.y * cp - yawed.z * sp,
      yawed.y * sp + yawed.z * cp
    );

    float dist = max(1.0, -viewPos.z);

    // Perspective projection
    float fovScale = mix(1.92, 1.48, uIsMobile);
    float ndcX = (viewPos.x * fovScale) / (dist * uAspect);
    float yShift = mix(-0.04, -0.07, uIsMobile);
    float ndcY = (viewPos.y * fovScale) / dist + yShift;

    gl_Position = vec4(ndcX, ndcY, clamp(v * 2.0 - 1.0, -0.99, 0.99), 1.0);

    // Subtle cinematic foreground depth-of-field bokeh on closest rows
    float bokeh = 1.0 - smoothstep(0.0, mix(0.20, 0.14, uIsMobile), v);

    // Crisp micro-dot perspective sizing
    float baseSize = mix(42.0, 36.0, uIsMobile);
    float pointPx = (baseSize / dist) * (1.0 + bokeh * 0.36);
    gl_PointSize = clamp(pointPx * uDpr, 1.65 * uDpr, 6.0 * uDpr);

    // Atmospheric distance fade (far horizon softly dissolves into darkness)
    float farFade = 1.0 - smoothstep(0.68, 1.0, v);
    // Keep foreground dots clearly visible all the way down to the bottom edge on both desktop & mobile
    float nearFade = smoothstep(0.0, mix(0.045, 0.04, uIsMobile), v);
    float bottomScreenFade = smoothstep(-1.04, mix(-0.92, -0.92, uIsMobile), ndcY);

    // Normalized peak height for subtle crest rim-lighting
    float peakNorm = clamp((elevation - uphillSlope + 1.6) / 4.2, 0.0, 1.0);
    float crestLight = 0.34 + 0.66 * pow(peakNorm, 1.15);

    vElevation = peakNorm;
    vDepth = v;
    vScreenX = clamp(ndcX * 0.5 + 0.5, 0.0, 1.0);
    vBokeh = bokeh;
    vAlpha = farFade * nearFade * bottomScreenFade * crestLight;
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision highp float;

  uniform float uIsDark;

  varying float vElevation;
  varying float vDepth;
  varying float vScreenX;
  varying float vBokeh;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;

    // Circular sub-pixel anti-aliased micro-dot with soft camera bokeh in close foreground
    vec2 centered = gl_PointCoord - vec2(0.5);
    float r = length(centered);
    if (r > 0.5) discard;

    float innerEdge = mix(0.28, 0.08, vBokeh);
    float circleMask = 1.0 - smoothstep(innerEdge, 0.5, r);

    // Exact Reference Image Color Grading (84894894_3adcd203.webp):
    // Left hills & deep valleys: cool moonlit slate-periwinkle
    // Center rolling crests: luminous silver-ice
    // Right mountain slopes & high ridge: arctic glacial teal-aqua
    vec3 col;
    if (uIsDark > 0.5) {
      vec3 leftSlate = vec3(0.46, 0.55, 0.74);
      vec3 centerIce = vec3(0.75, 0.85, 0.93);
      vec3 rightTeal = vec3(0.34, 0.78, 0.80);
      vec3 peakRim = vec3(0.84, 0.96, 0.98);

      float xBlend = smoothstep(0.10, 0.92, vScreenX);
      vec3 baseHue = mix(leftSlate, centerIce, smoothstep(0.0, 0.52, xBlend));
      baseHue = mix(baseHue, rightTeal, smoothstep(0.44, 0.92, xBlend));

      // Subtle luminous lift on the highest mountain ridge crests
      col = mix(baseHue, peakRim, smoothstep(0.58, 1.0, vElevation) * 0.42);
      // Slight dim in deepest valleys for authentic 3D sculptural shadow contrast
      col *= (0.68 + 0.38 * vElevation);
    } else {
      // Crisp, rich editorial ink tones so 3D dot waves pop clearly on pure white Light Mode
      vec3 leftSlateL = vec3(0.08, 0.14, 0.32);
      vec3 centerCobaltL = vec3(0.10, 0.34, 0.66);
      vec3 rightTealL = vec3(0.02, 0.44, 0.50);
      vec3 peakDeepL = vec3(0.04, 0.18, 0.42);

      float xBlend = smoothstep(0.08, 0.92, vScreenX);
      vec3 baseHue = mix(leftSlateL, centerCobaltL, smoothstep(0.0, 0.52, xBlend));
      baseHue = mix(baseHue, rightTealL, smoothstep(0.44, 0.92, xBlend));
      col = mix(baseHue, peakDeepL, smoothstep(0.55, 1.0, vElevation) * 0.35);
    }

    float bokehAttenuation = mix(1.0, uIsDark > 0.5 ? 0.62 : 0.78, vBokeh);
    float lightBoost = uIsDark > 0.5 ? 0.96 : 1.55;
    float finalAlpha = clamp(circleMask * vAlpha * bokehAttenuation * lightBoost, 0.0, 0.95);
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function buildGridUVs(cols: number, rows: number): Float32Array {
  const data = new Float32Array(cols * rows * 2);
  let ptr = 0;
  for (let iz = 0; iz < rows; iz++) {
    const v = iz / (rows - 1);
    for (let ix = 0; ix < cols; ix++) {
      data[ptr++] = ix / (cols - 1);
      data[ptr++] = v;
    }
  }
  return data;
}

// Isolated memoized search bar with live instant results so typing never re-renders the Hero WebGL canvas
const DiscoverSearchBar = memo(function DiscoverSearchBar({
  prefersReducedMotion,
  articles = [],
  onOpenSearch,
  onNavigate,
  isEditMode,
  onDropdownOpenChange,
}: {
  prefersReducedMotion: boolean;
  articles?: Article[];
  onOpenSearch?: (initialQuery?: string) => void;
  onNavigate?: (href: string) => void;
  isEditMode?: boolean;
  onDropdownOpenChange?: (isOpen: boolean) => void;
}) {
  const [companyIndex, setCompanyIndex] = useState(0);
  const [displayedCompany, setDisplayedCompany] = useState('APPLE');
  const [isDeleting, setIsDeleting] = useState(false);
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownMaxHeight, setDropdownMaxHeight] = useState<number | null>(null);
  const wrapperRef = useRef<HTMLFormElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasScrolledForQueryRef = useRef(false);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Rotate brand typewriter only when input is empty
  useEffect(() => {
    if (query.length > 0) return;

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
  }, [displayedCompany, isDeleting, companyIndex, prefersReducedMotion, query.length]);

  // Close instant dropdown on outside click
  useEffect(() => {
    if (!isFocused) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsFocused(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isFocused]);

  // Ctrl+K / Cmd+K quick focus shortcut
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  // Fast instant matching across title, brand, category, keywords, summary
  const instantResults = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean || articles.length === 0) return [];
    const tokens = clean.split(/[\s,._/#-]+/).filter(Boolean);
    if (tokens.length === 0) return [];

    const scored: Array<{ article: Article; score: number }> = [];
    for (let i = 0; i < articles.length; i++) {
      const art = articles[i];
      const title = (art.title || '').toLowerCase();
      const brand = getArticleBrand(art).toLowerCase();
      const category = (art.category || '').toLowerCase();
      const keywords = (art.seoKeywords || '').toLowerCase();
      const summary = (art.summary || '').toLowerCase();

      let score = 0;
      let matched = 0;
      for (let t = 0; t < tokens.length; t++) {
        const tok = tokens[t];
        let hit = false;
        if (title.includes(tok)) { score += 180; hit = true; }
        if (brand.includes(tok)) { score += 140; hit = true; }
        if (category.includes(tok)) { score += 90; hit = true; }
        if (keywords.includes(tok)) { score += 70; hit = true; }
        if (summary.includes(tok)) { score += 40; hit = true; }
        if (hit) matched++;
      }
      if (matched > 0) {
        if (title.includes(clean)) score += 220;
        scored.push({ article: art, score: score + matched * 100 });
      }
    }

    return scored
      .sort((a, b) => b.score - a.score)
      .map((item) => item.article);
  }, [articles, query]);

  const showDropdown = isFocused && query.trim().length > 0;

  useEffect(() => {
    onDropdownOpenChange?.(showDropdown);
  }, [showDropdown, onDropdownOpenChange]);

  useEffect(() => {
    return () => {
      onDropdownOpenChange?.(false);
    };
  }, [onDropdownOpenChange]);

  // Compute dropdown max height dynamically so results fit cleanly beneath navbar on every screen
  useEffect(() => {
    if (!showDropdown) return;

    const updateMaxHeight = () => {
      const headerEl = document.querySelector('header');
      const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 64;
      const pillHeight = pillRef.current ? pillRef.current.getBoundingClientRect().height : 60;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const available = Math.floor(viewportHeight - (headerHeight + 12 + pillHeight + 24));
      setDropdownMaxHeight(Math.max(220, available));
    };

    updateMaxHeight();
    window.addEventListener('resize', updateMaxHeight, { passive: true });
    window.visualViewport?.addEventListener('resize', updateMaxHeight);
    return () => {
      window.removeEventListener('resize', updateMaxHeight);
      window.visualViewport?.removeEventListener('resize', updateMaxHeight);
    };
  }, [showDropdown]);

  // Smoothly scroll search bar right under the sticky navbar when user starts typing (never on focus/click)
  const scrollSearchUnderNavbar = () => {
    if (typeof window === 'undefined') return;
    const anchor = pillRef.current || wrapperRef.current;
    if (!anchor) return;
    const headerEl = document.querySelector('header');
    const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 64;
    const gap = 12;
    const targetTop = Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - (headerHeight + gap));
    window.scrollTo({
      top: targetTop,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      hasScrolledForQueryRef.current = false;
      return;
    }
    if (!hasScrolledForQueryRef.current) {
      hasScrolledForQueryRef.current = true;
      requestAnimationFrame(() => {
        scrollSearchUnderNavbar();
      });
    }
  }, [query, prefersReducedMotion]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query]);

  useEffect(() => {
    if (activeIndex >= 0 && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeIndex]);

  const openArticle = (article: Article) => {
    setIsFocused(false);
    setActiveIndex(-1);
    const link = getArticleLink(article);
    if (onNavigate) {
      onNavigate(link);
    } else if (typeof window !== 'undefined') {
      window.location.href = link;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditMode) return;
    if (activeIndex >= 0 && instantResults[activeIndex]) {
      openArticle(instantResults[activeIndex]);
      return;
    }
    setIsFocused(false);
    onOpenSearch?.(query.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsFocused(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }
    if (!showDropdown || instantResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % instantResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? instantResults.length - 1 : prev - 1));
    }
  };

  return (
    <form
      ref={wrapperRef}
      onSubmit={handleSubmit}
      role="search"
      aria-label="Search tech products and articles"
      className={`relative w-full max-w-[680px] mx-auto px-1 sm:px-0 pt-1.5 sm:pt-2.5 ${
        showDropdown ? 'z-40' : 'z-20'
      }`}
    >
      <div ref={pillRef} className="hero-gemini-glow w-full rounded-full">
        <div className="hero-gemini-border w-full rounded-full shadow-[0_1px_2px_rgba(15,23,42,0.05),0_12px_34px_-14px_rgba(25,103,210,0.22)] dark:shadow-[0_20px_50px_-18px_rgba(0,0,0,0.95)]">
          <div
            onClick={() => inputRef.current?.focus()}
            className="relative z-10 flex items-center w-full h-[54px] sm:h-[60px] md:h-[64px] rounded-full bg-white dark:bg-[#13151A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-200 cursor-text"
          >
            {/* Left Search icon */}
            <Search
              className={`shrink-0 ml-4 sm:ml-6 h-[18px] w-[18px] sm:h-5 sm:w-5 transition-colors duration-200 pointer-events-none ${
                isFocused
                  ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                  : 'text-[#5F6368] dark:text-zinc-400'
              }`}
              aria-hidden="true"
            />

            {/* Real text input with serene rotating Discover brand prompt inside */}
            <div className="relative flex-1 min-w-0 h-full flex items-center mx-3 sm:mx-4">
              {query.length === 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center gap-1.5 font-sans text-[15px] sm:text-[17px] overflow-hidden select-none whitespace-nowrap"
                >
                  <span className="text-[#5F6368] dark:text-zinc-400 font-normal">Discover</span>
                  <span className="inline-flex items-center font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
                    <span>{displayedCompany}</span>
                    {!isFocused && (
                      <span
                        className="aidellex-cursor ml-0.5 inline-block w-[1.5px] h-[0.95em] bg-[#1A73E8] dark:bg-[#8AB4F8] rounded-full shrink-0"
                        style={{ animation: 'aidellex-cursor-blink 1s infinite' }}
                      />
                    )}
                  </span>
                </div>
              )}

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                aria-label="Search Apple, Samsung, Xiaomi, OnePlus, Vivo, OPPO, Realme, Motorola, Google and more"
                aria-expanded={showDropdown}
                aria-controls={showDropdown ? 'hero-instant-search-results' : undefined}
                className="relative z-10 w-full h-full bg-transparent border-0 outline-none text-[15px] sm:text-[17px] font-sans text-[#111827] dark:text-white caret-[#1A73E8] dark:caret-[#8AB4F8]"
              />
            </div>

            {/* Clear button when typing, or subtle shortcut hint on desktop when empty */}
            {query.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuery('');
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="shrink-0 mr-1.5 p-1.5 rounded-full text-[#5F6368] hover:text-[#111827] hover:bg-black/5 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="hidden sm:inline-flex items-center shrink-0 mr-2.5 px-2 py-0.5 text-[11px] font-mono text-[#5F6368]/80 dark:text-zinc-500 select-none"
              >
                Ctrl K
              </span>
            )}

            {/* Crisp iconic submit button (Google Blue in Light, Pure White in Dark) */}
            <button
              type="submit"
              aria-label="Search articles"
              className="shrink-0 mr-1.5 sm:mr-2 h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-[#0B0D12] active:scale-[0.95] flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] dark:focus-visible:ring-[#8AB4F8] focus-visible:ring-offset-2"
            >
              <ArrowRight className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Instant Results Dropdown — Borderless Photo + Title + Read Button Grid */}
      {showDropdown && (
        <div
          id="hero-instant-search-results"
          role="listbox"
          aria-label="Matching devices and articles"
          className="absolute left-1 right-1 sm:left-0 sm:right-0 top-full mt-3 rounded-[24px] bg-white dark:bg-[#13151A] shadow-[0_20px_54px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_72px_-12px_rgba(0,0,0,0.94)] overflow-hidden text-left z-50"
        >
          {instantResults.length > 0 ? (
            <div
              style={{ maxHeight: dropdownMaxHeight ? `${dropdownMaxHeight}px` : '62dvh' }}
              className="p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-4 sm:gap-x-4 sm:gap-y-5 overflow-y-auto overscroll-contain"
            >
              {instantResults.map((article, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <div
                    key={article.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    className={`flex flex-col w-full h-full rounded-[14px] p-1 sm:p-1.5 text-left border-0 outline-none transition-colors duration-150 select-none ${
                      isActive
                        ? 'bg-[#F1F5FC] dark:bg-white/[0.06]'
                        : 'bg-transparent'
                    }`}
                  >
                    <div className="w-full aspect-[16/10] rounded-[12px] overflow-hidden bg-gray-100 dark:bg-zinc-900 cursor-default">
                      <img
                        {...getResponsiveImageProps(article.thumbnail, 'sorter-card')}
                        alt={article.title}
                        loading="lazy"
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={(e) => handleResponsiveImageError(e, article.thumbnail)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="mt-2.5 px-0.5 font-display font-semibold text-[12.5px] sm:text-[13.5px] leading-[1.35] text-[#1F1F1F] dark:text-zinc-100 line-clamp-2 cursor-default">
                      {article.title}
                    </p>
                    <div className="mt-auto pt-2.5 w-full">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openArticle(article);
                        }}
                        className="inline-flex w-full items-center justify-center rounded-full border-0 bg-[#1A73E8] hover:bg-[#1666CC] active:bg-[#1557B0] active:scale-[0.98] dark:bg-[#2B7EF2] dark:hover:bg-[#1E6FE0] px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-sans font-medium text-white transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] dark:focus-visible:ring-[#8AB4F8] focus-visible:ring-offset-1"
                      >
                        Read
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-6 text-center space-y-1.5">
              <p className="text-xs sm:text-sm font-sans font-medium text-[#1F1F1F] dark:text-zinc-200">
                No matches found for “{query.trim()}”
              </p>
              <button
                type="submit"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setIsFocused(false);
                  onOpenSearch?.(query.trim());
                }}
                className="text-xs font-sans font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
              >
                Search full archive
              </button>
            </div>
          )}
        </div>
      )}

      <span className="sr-only">
        Search tech products across Apple, Samsung, Xiaomi, OnePlus, Vivo, OPPO, Realme, Motorola, and Google.
      </span>
    </form>
  );
});

export function Hero({
  articles,
  onExploreAI,
  onExploreArticles,
  onExploreTrending,
  onOpenSearch,
  onNavigate,
  customizations,
  isEditMode,
  activeElementId,
  onSelectElement,
}: HeroProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);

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

  // GPU WebGL 3D Topographical Dot-Mesh Mountain Ocean (Exact Reference Quality, Single Draw Call)
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    // Standard VSync-buffered WebGL context (never desynchronized: true) for 100% glitch-free Android GPUs
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    });
    if (!gl) return;

    const program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
    if (!program) return;

    const aGridUVLoc = gl.getAttribLocation(program, 'aGridUV');
    const uTimeLoc = gl.getUniformLocation(program, 'uTime');
    const uAspectLoc = gl.getUniformLocation(program, 'uAspect');
    const uDprLoc = gl.getUniformLocation(program, 'uDpr');
    const uIsMobileLoc = gl.getUniformLocation(program, 'uIsMobile');
    const uIsDarkLoc = gl.getUniformLocation(program, 'uIsDark');

    const gridBuffer = gl.createBuffer();
    if (!gridBuffer) {
      gl.deleteProgram(program);
      return;
    }

    let animationFrameId = 0;
    let isVisible = true;
    let isDocumentVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let vertexCount = 0;
    let lastTimestamp = performance.now();
    let simTime = 2.8;
    let isDarkTheme = document.documentElement.classList.contains('dark');
    let resizeTimer: number | null = null;
    let orientationTimer: number | null = null;

    // Auto-Adaptive Performance Engine state
    let qualityTier: QualityTier = detectInitialQualityTier(window.innerWidth || 1024);
    let emaFrameMs = 16.67;
    let framesSinceTierCheck = 0;
    let lastScrollAt = 0;
    let scrollFrameSkip = false;
    let currentGridKey = '';

    const getMaxDprForTier = (tier: QualityTier) => {
      if (tier === 'eco') return 1.25;
      if (tier === 'balanced') return 1.5;
      return 2.0;
    };

    const uploadGridForCurrentConfig = (isMobile: boolean, tier: QualityTier) => {
      const cols =
        tier === 'eco'
          ? isMobile ? 76 : 96
          : tier === 'balanced'
            ? isMobile ? 96 : 124
            : isMobile ? 112 : 148;
      const rows =
        tier === 'eco'
          ? isMobile ? 48 : 56
          : tier === 'balanced'
            ? isMobile ? 60 : 72
            : isMobile ? 70 : 86;

      const key = `${cols}x${rows}`;
      if (key === currentGridKey) return;
      currentGridKey = key;

      const uvData = buildGridUVs(cols, rows);
      vertexCount = cols * rows;
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, uvData, gl.STATIC_DRAW);
    };

    const applyCanvasResolution = (nextWidth: number, nextHeight: number, targetDpr: number) => {
      const pixelW = Math.max(1, Math.floor(nextWidth * targetDpr));
      const pixelH = Math.max(1, Math.floor(nextHeight * targetDpr));
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      dpr = targetDpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      uploadGridForCurrentConfig(nextWidth < 768, qualityTier);
    };

    const initScene = (force = false) => {
      const rect = section.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width));
      const nextHeight = Math.max(1, Math.round(rect.height));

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

    const handleScroll = () => {
      lastScrollAt = performance.now();
    };

    const maybeAdaptQuality = (rawDt: number, timestamp: number) => {
      if (timestamp - lastScrollAt < 240 || rawDt < 4 || rawDt > 120) return;

      emaFrameMs = emaFrameMs * 0.9 + rawDt * 0.1;
      framesSinceTierCheck += 1;

      if (framesSinceTierCheck < 28) return;

      if (emaFrameMs > 22.5 && qualityTier !== 'eco') {
        qualityTier = qualityTier === 'high' ? 'balanced' : 'eco';
        framesSinceTierCheck = 0;
        emaFrameMs = 16.67;

        const nextDpr = Math.min(window.devicePixelRatio || 1, getMaxDprForTier(qualityTier));
        if (width > 0 && height > 0) {
          applyCanvasResolution(width, height, nextDpr);
        }
      } else if (framesSinceTierCheck > 120) {
        framesSinceTierCheck = 28;
      }
    };

    const renderFrame = (timestamp: number) => {
      if (width <= 0 || height <= 0 || vertexCount <= 0) return;

      const rawDt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      maybeAdaptQuality(rawDt, timestamp);

      const dt = Math.min(34, Math.max(4, rawDt)) / 16.667;
      if (!prefersReducedMotion) {
        // Lively, fluid rolling up-and-down mountain rhythm
        simTime += dt * 0.022;
      }

      const isDark = isDarkTheme;
      const isMobile = width < 768;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      if (isDark) {
        // Smooth additive glow where ridge silhouettes naturally stack cleanly
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else {
        // Premultiplied-alpha-safe blending so dots render vividly over white without alpha washout
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer);
      gl.enableVertexAttribArray(aGridUVLoc);
      gl.vertexAttribPointer(aGridUVLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTimeLoc, simTime);
      gl.uniform1f(uAspectLoc, width / Math.max(1, height));
      gl.uniform1f(uDprLoc, dpr);
      gl.uniform1f(uIsMobileLoc, isMobile ? 1.0 : 0.0);
      gl.uniform1f(uIsDarkLoc, isDark ? 1.0 : 0.0);

      // Single GPU hardware draw call for the entire 3D dot-mesh mountain landscape!
      gl.drawArrays(gl.POINTS, 0, vertexCount);
    };

    const tick = (timestamp: number) => {
      animationFrameId = 0;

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
        initScene(false);
        lastTimestamp = performance.now();
        renderFrame(lastTimestamp);
        scheduleLoop();
      } else if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (animationFrameId) {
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

    const themeObserver = new MutationObserver(() => {
      isDarkTheme = document.documentElement.classList.contains('dark');
      lastTimestamp = performance.now();
      renderFrame(lastTimestamp);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    canvas.addEventListener('webglcontextlost', handleContextLost);
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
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
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
      gl.deleteBuffer(gridBuffer);
      gl.deleteProgram(program);
    };
  }, [prefersReducedMotion]);

  const customHeroBg = customizations?.elements?.hero_bg?.imgUrl;

  return (
    <section
      ref={sectionRef}
      aria-label="Aidellex Technology Products and News Hero"
      className={`relative overflow-x-clip bg-[#FFFFFF] dark:bg-[#000000] border-b border-gray-200 dark:border-white/[0.08] min-h-[calc(100svh-56px)] sm:min-h-[calc(100svh-64px)] flex flex-col justify-center items-center py-14 sm:py-20 md:py-24 w-full transition-colors duration-300 ${
        isSearchDropdownOpen ? 'z-30' : 'z-10'
      }`}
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

      {/* GPU WebGL 3D Topographical Dot-Mesh Mountain Canvas Backdrop */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#FFFFFF] dark:bg-[#000000] transition-colors duration-300" aria-hidden="true">
        {/* Subtle Midnight-Teal Ambient Depth behind the 3D Mountains (Dark Mode) */}
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, #000000 0%, #010308 42%, #030914 76%, #000000 100%)',
          }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />

        {/* Soft Bottom Depth Vignette (compact on both mobile & desktop so dots reach cleanly to the bottom edge) */}
        <div
          className="hidden dark:block absolute inset-x-0 bottom-0 h-8 sm:h-10"
          style={{
            background:
              'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0) 100%)',
          }}
        />
        <div
          className="block dark:hidden absolute inset-x-0 bottom-0 h-8 sm:h-10"
          style={{
            background:
              'linear-gradient(to top, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.38) 55%, rgba(255,255,255,0) 100%)',
          }}
        />
      </div>

      {customHeroBg && (
        <div className="absolute inset-0 z-0 overflow-hidden opacity-15 pointer-events-none">
          <img
            onClick={(e) => { if (isEditMode && onSelectElement) { e.stopPropagation(); onSelectElement('hero_bg'); } }}
            src={customHeroBg}
            alt="Custom Hero Spotlight"
            decoding="async"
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
      <div className="relative z-10 mx-auto max-w-6xl px-3 sm:px-6 lg:px-8 w-full -mt-10 sm:-mt-16">
        <div className="w-full text-center mx-auto flex flex-col items-center space-y-4 sm:space-y-6">
          
          {/* Main Heading: Big on Mobile (strict 2 equal single lines) and Extra Large on Big Displays */}
          <div className="space-y-2.5 sm:space-y-4 flex flex-col items-center text-center w-full">
            <h1 className="font-display font-bold tracking-[-0.025em] sm:tracking-tight text-[clamp(1.75rem,8.8vw,3rem)] sm:text-5xl md:text-6xl lg:text-[74px] xl:text-[82px] text-[#111827] dark:text-[#FFFFFF] leading-[1.08] text-center mx-auto drop-shadow-[0_2px_18px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] transition-colors duration-300">
              <span className="block whitespace-nowrap">
                Explore the Latest in
              </span>
              <span className="block whitespace-nowrap">
                Tech Products &amp; News
              </span>
            </h1>

            {/* Wide Interactive Search Bar with rotating Discover brand prompt & live instant results */}
            <DiscoverSearchBar
              prefersReducedMotion={prefersReducedMotion}
              articles={articles}
              onOpenSearch={onOpenSearch}
              onNavigate={onNavigate}
              isEditMode={isEditMode}
              onDropdownOpenChange={setIsSearchDropdownOpen}
            />
          </div>

          {/* Subtitle: Small & Short on Mobile, Full on Tablet & Desktop */}
          <p className="sm:hidden font-sans text-xs text-[#4B5563] dark:text-[#A1A1AA] leading-relaxed max-w-[260px] text-center mx-auto drop-shadow-[0_1px_10px_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-colors duration-300">
            Latest tech products, launches &amp; innovation news.
          </p>
          <p className="hidden sm:block font-sans text-base md:text-lg text-[#4B5563] dark:text-[#B5B9CA] leading-[1.65] max-w-2xl text-center mx-auto drop-shadow-[0_1px_12px_rgba(255,255,255,0.9)] dark:drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-colors duration-300">
            Get the latest updates on technology products, new launches, leading tech companies and innovations shaping the digital world.
          </p>

          {/* Buttons: Stacked cleanly on Mobile (View Trending below Explore Articles), Side-by-Side on Tablet/Desktop */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2 w-full max-w-[260px] sm:max-w-none">
            <div
              onClick={(e) => {
                if (isEditMode && onSelectElement) {
                  e.stopPropagation();
                  onSelectElement('hero_btn_left');
                }
              }}
              className="relative w-full sm:w-auto"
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
              className="relative w-full sm:w-auto"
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
