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
    connection?: { saveData?: boolean };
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

// Mathematically exact unit Icosahedron (12 vertices, 20 triangular faces, 30 edges)
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_RAW_VERTS: Array<[number, number, number]> = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const ICO_FACES: Array<[number, number, number]> = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

const ICO_EDGES: Array<[number, number]> = (() => {
  const seen = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (const [a, b, c] of ICO_FACES) {
    const pairs: Array<[number, number]> = [[a, b], [b, c], [c, a]];
    for (const [u, v] of pairs) {
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([u, v]);
      }
    }
  }
  return edges;
})();

interface OrbitalRingDef {
  radiusScale: number;
  tiltX: number;
  tiltY: number;
  tiltZ: number;
  spinSpeed: number;
  pulseSpeed: number;
  pulsePhase: number;
  hueType: 'cobalt' | 'cyan' | 'indigo';
}

const ORBITAL_RINGS: OrbitalRingDef[] = [
  {
    radiusScale: 1.52,
    tiltX: 1.12,
    tiltY: 0.28,
    tiltZ: -0.34,
    spinSpeed: 0.26,
    pulseSpeed: 0.92,
    pulsePhase: 0.0,
    hueType: 'cobalt',
  },
  {
    radiusScale: 1.88,
    tiltX: 1.24,
    tiltY: -0.46,
    tiltZ: 0.52,
    spinSpeed: -0.19,
    pulseSpeed: 0.72,
    pulsePhase: 2.1,
    hueType: 'cyan',
  },
  {
    radiusScale: 2.26,
    tiltX: 0.96,
    tiltY: 0.58,
    tiltZ: -0.68,
    spinSpeed: 0.14,
    pulseSpeed: 0.58,
    pulsePhase: 4.2,
    hueType: 'indigo',
  },
];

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
  onSelectElement,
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

  // Auto-Adaptive 3D Liquid-Prism Aurora + Rotating Faceted Crystal + Gyroscopic Optical Light Rings
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    // Standard VSync-buffered 2D context (never desynchronized: true) for 100% glitch-free Android GPUs
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let isVisible = true;
    let isDocumentVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTimestamp = performance.now();
    let simTime = 2.2;
    let isDarkTheme = document.documentElement.classList.contains('dark');
    let resizeTimer: number | null = null;
    let orientationTimer: number | null = null;

    // Auto-Adaptive Performance Engine state
    let qualityTier: QualityTier = detectInitialQualityTier(window.innerWidth || 1024);
    let emaFrameMs = 16.67;
    let framesSinceTierCheck = 0;
    let lastScrollAt = 0;
    let scrollFrameSkip = false;

    // Pre-baked Volumetric Liquid-Aurora Sprites (Dark Mode)
    const darkCobaltOrb = createGlowSprite(192, [
      [0, 'rgba(37, 99, 235, 0.44)'],
      [0.36, 'rgba(29, 78, 216, 0.22)'],
      [0.72, 'rgba(15, 38, 128, 0.06)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    const darkCyanOrb = createGlowSprite(192, [
      [0, 'rgba(14, 165, 233, 0.36)'],
      [0.38, 'rgba(56, 189, 248, 0.16)'],
      [0.74, 'rgba(8, 70, 128, 0.04)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    const darkIndigoOrb = createGlowSprite(192, [
      [0, 'rgba(99, 102, 241, 0.36)'],
      [0.4, 'rgba(79, 70, 229, 0.16)'],
      [0.75, 'rgba(39, 32, 122, 0.04)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    const darkCoreGlow = createGlowSprite(160, [
      [0, 'rgba(147, 197, 253, 0.26)'],
      [0.32, 'rgba(59, 130, 246, 0.16)'],
      [0.68, 'rgba(30, 64, 175, 0.05)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);

    // Pre-baked Volumetric Liquid-Aurora Sprites (Light Mode — crisp studio glass aesthetic)
    const lightCobaltOrb = createGlowSprite(192, [
      [0, 'rgba(37, 99, 235, 0.22)'],
      [0.42, 'rgba(59, 130, 246, 0.10)'],
      [0.76, 'rgba(147, 197, 253, 0.03)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    const lightCyanOrb = createGlowSprite(192, [
      [0, 'rgba(14, 165, 233, 0.20)'],
      [0.42, 'rgba(56, 189, 248, 0.09)'],
      [0.76, 'rgba(186, 230, 253, 0.03)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    const lightIndigoOrb = createGlowSprite(192, [
      [0, 'rgba(99, 102, 241, 0.19)'],
      [0.44, 'rgba(129, 140, 248, 0.085)'],
      [0.76, 'rgba(199, 210, 254, 0.025)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    const lightCoreGlow = createGlowSprite(160, [
      [0, 'rgba(59, 130, 246, 0.18)'],
      [0.4, 'rgba(96, 165, 250, 0.08)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);

    const pointer = {
      targetX: 0,
      targetY: 0,
      smoothX: 0,
      smoothY: 0,
    };

    // Pre-allocated typed buffers for zero per-frame allocations
    const VERT_COUNT = ICO_RAW_VERTS.length;
    const vxArr = new Float32Array(VERT_COUNT);
    const vyArr = new Float32Array(VERT_COUNT);
    const vzArr = new Float32Array(VERT_COUNT);
    const sxArr = new Float32Array(VERT_COUNT);
    const syArr = new Float32Array(VERT_COUNT);

    const FACE_COUNT = ICO_FACES.length;
    const faceOrder = new Int32Array(FACE_COUNT);
    const faceDepths = new Float32Array(FACE_COUNT);
    const faceBrightness = new Float32Array(FACE_COUNT);

    const MAX_RING_SEGMENTS = 72;
    const ringX = new Float32Array(MAX_RING_SEGMENTS + 1);
    const ringY = new Float32Array(MAX_RING_SEGMENTS + 1);
    const ringZ = new Float32Array(MAX_RING_SEGMENTS + 1);

    const MAX_RIBBON_STEPS = 40;
    const ribTopX = new Float32Array(MAX_RIBBON_STEPS + 1);
    const ribTopY = new Float32Array(MAX_RIBBON_STEPS + 1);
    const ribBotX = new Float32Array(MAX_RIBBON_STEPS + 1);
    const ribBotY = new Float32Array(MAX_RIBBON_STEPS + 1);

    const getMaxDprForTier = (tier: QualityTier) => {
      if (tier === 'eco') return 1.0;
      if (tier === 'balanced') return 1.25;
      return 1.5;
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

      // Ignore mobile browser address-bar micro height changes during scroll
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
      if (timestamp - lastScrollAt < 240 || rawDt < 4 || rawDt > 120) return;

      emaFrameMs = emaFrameMs * 0.9 + rawDt * 0.1;
      framesSinceTierCheck += 1;

      if (framesSinceTierCheck < 28) return;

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

    // Draw a smooth sculpted translucent liquid-glass ribbon band with bright caustic edges
    const drawLiquidRibbon = (
      isDark: boolean,
      steps: number,
      phaseOffset: number,
      yCenterFrac: number,
      bandHalfHeight: number,
      fillColor: string,
      rimColorTop: string,
      rimColorBot: string,
      isPortrait: boolean
    ) => {
      const freq1 = isPortrait ? 2.6 : 3.4;
      const freq2 = isPortrait ? 4.4 : 5.8;
      const amp1 = height * (isPortrait ? 0.10 : 0.095);
      const amp2 = height * (isPortrait ? 0.045 : 0.042);

      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = (-0.12 + u * 1.24) * width;
        const diagSlope = (0.5 - u) * height * (isPortrait ? 0.42 : 0.24);
        const centerY =
          height * yCenterFrac +
          diagSlope +
          Math.sin(u * freq1 - simTime * 0.85 + phaseOffset) * amp1 +
          Math.cos(u * freq2 + simTime * 0.58 - phaseOffset * 1.4) * amp2 +
          pointer.smoothY * 22;

        // Dynamic ribbon pinch/twist creates real 3D folding glass illusion
        const twist = Math.sin(u * Math.PI * 2.2 - simTime * 0.72 + phaseOffset);
        const thickness = bandHalfHeight * (0.28 + 0.72 * Math.abs(twist));
        const shiftX = Math.cos(u * 3.1 + simTime * 0.65 + phaseOffset) * (width * 0.025) + pointer.smoothX * 18;

        ribTopX[s] = x + shiftX;
        ribTopY[s] = centerY - thickness;
        ribBotX[s] = x - shiftX * 0.6;
        ribBotY[s] = centerY + thickness;
      }

      // Translucent glass ribbon body fill
      ctx.beginPath();
      ctx.moveTo(ribTopX[0], ribTopY[0]);
      for (let s = 1; s <= steps; s++) {
        ctx.lineTo(ribTopX[s], ribTopY[s]);
      }
      for (let s = steps; s >= 0; s--) {
        ctx.lineTo(ribBotX[s], ribBotY[s]);
      }
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Luminous top caustic rim
      ctx.beginPath();
      ctx.moveTo(ribTopX[0], ribTopY[0]);
      for (let s = 1; s <= steps; s++) {
        ctx.lineTo(ribTopX[s], ribTopY[s]);
      }
      ctx.strokeStyle = rimColorTop;
      ctx.lineWidth = isDark ? 1.5 : 1.4;
      ctx.stroke();

      // Luminous bottom caustic rim
      ctx.beginPath();
      ctx.moveTo(ribBotX[0], ribBotY[0]);
      for (let s = 1; s <= steps; s++) {
        ctx.lineTo(ribBotX[s], ribBotY[s]);
      }
      ctx.strokeStyle = rimColorBot;
      ctx.lineWidth = isDark ? 1.15 : 1.1;
      ctx.stroke();
    };

    // Draw 3D tilted gyroscopic orbital ring with traveling luminous light beam arc
    const drawOrbitalRing = (
      ring: OrbitalRingDef,
      cx: number,
      cy: number,
      baseRadius: number,
      fov: number,
      segments: number,
      isDark: boolean
    ) => {
      const r = baseRadius * ring.radiusScale;
      const rx = ring.tiltX + Math.sin(simTime * 0.28 + ring.pulsePhase) * 0.14 + pointer.smoothY * 0.35;
      const ry = ring.tiltY + simTime * ring.spinSpeed + pointer.smoothX * 0.42;
      const rz = ring.tiltZ + Math.cos(simTime * 0.22 + ring.pulsePhase) * 0.08;

      const sinX = Math.sin(rx), cosX = Math.cos(rx);
      const sinY = Math.sin(ry), cosY = Math.cos(ry);
      const sinZ = Math.sin(rz), cosZ = Math.cos(rz);

      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const px = Math.cos(theta) * r;
        const py = Math.sin(theta) * r;

        // Rotate X -> Y -> Z
        const y1 = py * cosX;
        const z1 = py * sinX;

        const x2 = px * cosY + z1 * sinY;
        const z2 = -px * sinY + z1 * cosY;

        const x3 = x2 * cosZ - y1 * sinZ;
        const y3 = x2 * sinZ + y1 * cosZ;

        const scale = fov / (fov + z2 + baseRadius * 2.6);
        ringX[i] = cx + x3 * scale;
        ringY[i] = cy + y3 * scale;
        ringZ[i] = z2;
      }

      // Base translucent glass orbital ring (clean architectural stroke)
      const baseStroke =
        ring.hueType === 'cobalt'
          ? isDark ? 'rgba(59, 130, 246, 0.24)' : 'rgba(29, 78, 216, 0.19)'
          : ring.hueType === 'cyan'
            ? isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(2, 132, 199, 0.17)'
            : isDark ? 'rgba(129, 140, 248, 0.20)' : 'rgba(79, 70, 229, 0.15)';

      ctx.beginPath();
      ctx.moveTo(ringX[0], ringY[0]);
      for (let i = 1; i <= segments; i++) {
        ctx.lineTo(ringX[i], ringY[i]);
      }
      ctx.strokeStyle = baseStroke;
      ctx.lineWidth = isDark ? 1.25 : 1.15;
      ctx.stroke();

      // Traveling continuous optical energy beam arc along the 3D ring (2 symmetric pulses)
      const beamSpan = Math.max(6, Math.floor(segments * 0.18));
      const pulsePosA = ((simTime * ring.pulseSpeed + ring.pulsePhase) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const startIdxA = Math.floor((pulsePosA / (Math.PI * 2)) * segments);

      for (let p = 0; p < 2; p++) {
        const headIdx = (startIdxA + (p === 1 ? Math.floor(segments * 0.5) : 0)) % segments;

        // Soft outer glow pass for the racing light arc
        ctx.beginPath();
        for (let k = 0; k <= beamSpan; k++) {
          const idx = (headIdx - k + segments) % segments;
          if (k === 0) ctx.moveTo(ringX[idx], ringY[idx]);
          else ctx.lineTo(ringX[idx], ringY[idx]);
        }
        ctx.strokeStyle =
          ring.hueType === 'cobalt'
            ? isDark ? 'rgba(96, 165, 250, 0.34)' : 'rgba(37, 99, 235, 0.24)'
            : ring.hueType === 'cyan'
              ? isDark ? 'rgba(125, 211, 252, 0.34)' : 'rgba(14, 165, 233, 0.24)'
              : isDark ? 'rgba(165, 180, 252, 0.30)' : 'rgba(99, 102, 241, 0.22)';
        ctx.lineWidth = 4.6;
        ctx.stroke();

        // Crisp bright core filament of the racing light arc
        const coreSpan = Math.max(4, Math.floor(beamSpan * 0.58));
        ctx.beginPath();
        for (let k = 0; k <= coreSpan; k++) {
          const idx = (headIdx - k + segments) % segments;
          if (k === 0) ctx.moveTo(ringX[idx], ringY[idx]);
          else ctx.lineTo(ringX[idx], ringY[idx]);
        }
        ctx.strokeStyle =
          ring.hueType === 'cobalt'
            ? isDark ? 'rgba(219, 234, 254, 0.88)' : 'rgba(29, 78, 216, 0.68)'
            : ring.hueType === 'cyan'
              ? isDark ? 'rgba(224, 242, 254, 0.86)' : 'rgba(2, 132, 199, 0.66)'
              : isDark ? 'rgba(224, 231, 255, 0.82)' : 'rgba(79, 70, 229, 0.62)';
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }
    };

    // Draw true 3D rotating translucent glass crystal polyhedron (icosahedron core)
    const drawCrystalCore = (
      cx: number,
      cy: number,
      coreRadius: number,
      fov: number,
      isDark: boolean,
      drawInnerWireframe: boolean
    ) => {
      const rotX = simTime * 0.34 + pointer.smoothY * 0.7;
      const rotY = simTime * 0.48 + pointer.smoothX * 0.85;
      const rotZ = simTime * 0.19;

      const sinX = Math.sin(rotX), cosX = Math.cos(rotX);
      const sinY = Math.sin(rotY), cosY = Math.cos(rotY);
      const sinZ = Math.sin(rotZ), cosZ = Math.cos(rotZ);

      // Subtle organic harmonic breathing
      const breathe = 1 + 0.045 * Math.sin(simTime * 1.1);
      const r = coreRadius * breathe;

      for (let i = 0; i < VERT_COUNT; i++) {
        const [bx, by, bz] = ICO_RAW_VERTS[i];
        // Subtle facet wave modulation for living liquid-crystal feel
        const morph = 1 + 0.045 * Math.sin(simTime * 1.35 + i * 0.9);
        const px = bx * r * morph;
        const py = by * r * morph;
        const pz = bz * r * morph;

        // Rotate X -> Y -> Z
        const y1 = py * cosX - pz * sinX;
        const z1 = py * sinX + pz * cosX;

        const x2 = px * cosY + z1 * sinY;
        const z2 = -px * sinY + z1 * cosY;

        const x3 = x2 * cosZ - y1 * sinZ;
        const y3 = x2 * sinZ + y1 * cosZ;

        vxArr[i] = x3;
        vyArr[i] = y3;
        vzArr[i] = z2;

        const scale = fov / (fov + z2 + r * 3.1);
        sxArr[i] = cx + x3 * scale;
        syArr[i] = cy + y3 * scale;
      }

      // Compute face depths and directional specular illumination
      let visibleCount = 0;
      for (let f = 0; f < FACE_COUNT; f++) {
        const [a, b, c] = ICO_FACES[f];
        const ax = vxArr[a], ay = vyArr[a], az = vzArr[a];
        const bx = vxArr[b], by = vyArr[b], bz = vzArr[b];
        const cxv = vxArr[c], cyv = vyArr[c], czv = vzArr[c];

        // Edge vectors for face normal
        const ux = bx - ax, uy = by - ay, uz = bz - az;
        const wx = cxv - ax, wy = cyv - ay, wz = czv - az;

        const nx = uy * wz - uz * wy;
        const ny = uz * wx - ux * wz;
        const nz = ux * wy - uy * wx;

        // Only shade front-facing facets (nz < 0 faces viewer in our projection)
        if (nz < 0) {
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const nnx = nx / nLen;
          const nny = ny / nLen;
          const nnz = nz / nLen;

          // Studio key light from top-left-front (-0.45, -0.62, -0.64)
          const lightDot = Math.max(0, nnx * -0.45 + nny * -0.62 + nnz * -0.64);
          faceOrder[visibleCount] = f;
          faceDepths[f] = (az + bz + czv) / 3;
          faceBrightness[f] = lightDot;
          visibleCount += 1;
        }
      }

      // Insertion sort back-to-front (tiny array <= 12 visible faces -> ultra-fast)
      for (let i = 1; i < visibleCount; i++) {
        const key = faceOrder[i];
        const keyDepth = faceDepths[key];
        let j = i - 1;
        while (j >= 0 && faceDepths[faceOrder[j]] < keyDepth) {
          faceOrder[j + 1] = faceOrder[j];
          j -= 1;
        }
        faceOrder[j + 1] = key;
      }

      // 1. Subtle back wireframe for transparent glass crystal depth
      if (drawInnerWireframe) {
        ctx.beginPath();
        for (let e = 0; e < ICO_EDGES.length; e++) {
          const [u, v] = ICO_EDGES[e];
          ctx.moveTo(sxArr[u], syArr[u]);
          ctx.lineTo(sxArr[v], syArr[v]);
        }
        ctx.strokeStyle = isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(37, 99, 235, 0.11)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // 2. Depth-sorted translucent liquid-glass crystal facets with studio rim lighting
      for (let i = 0; i < visibleCount; i++) {
        const f = faceOrder[i];
        const [a, b, c] = ICO_FACES[f];
        const light = faceBrightness[f];

        ctx.beginPath();
        ctx.moveTo(sxArr[a], syArr[a]);
        ctx.lineTo(sxArr[b], syArr[b]);
        ctx.lineTo(sxArr[c], syArr[c]);
        ctx.closePath();

        if (isDark) {
          const rCol = (22 + light * 74) | 0;
          const gCol = (78 + light * 124) | 0;
          const bCol = (210 + light * 45) | 0;
          const fillAlpha = 0.045 + light * 0.135;
          ctx.fillStyle = `rgba(${rCol},${gCol},${bCol},${fillAlpha.toFixed(3)})`;
          ctx.fill();

          const strokeAlpha = 0.18 + light * 0.42;
          ctx.strokeStyle = `rgba(147, 197, 253, ${strokeAlpha.toFixed(3)})`;
          ctx.lineWidth = 1.05;
          ctx.stroke();
        } else {
          const rCol = (30 + light * 55) | 0;
          const gCol = (105 + light * 92) | 0;
          const bCol = (232 + light * 23) | 0;
          const fillAlpha = 0.035 + light * 0.095;
          ctx.fillStyle = `rgba(${rCol},${gCol},${bCol},${fillAlpha.toFixed(3)})`;
          ctx.fill();

          const strokeAlpha = 0.16 + light * 0.34;
          ctx.strokeStyle = `rgba(37, 99, 235, ${strokeAlpha.toFixed(3)})`;
          ctx.lineWidth = 1.05;
          ctx.stroke();
        }
      }
    };

    const renderFrame = (timestamp: number) => {
      if (width <= 0 || height <= 0) return;

      const rawDt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      maybeAdaptQuality(rawDt, timestamp);

      const dt = Math.min(34, Math.max(4, rawDt)) / 16.667;
      if (!prefersReducedMotion) {
        simTime += dt * 0.015;
      }

      const lerpFactor = 1 - Math.pow(0.91, dt);
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * lerpFactor;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * lerpFactor;

      const isDark = isDarkTheme;
      const isMobile = width < 768;
      const isPortrait = height > width * 1.05;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = isDark ? '#000000' : '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5 + pointer.smoothX * (isMobile ? 0 : 28);
      const cy = height * 0.49 + pointer.smoothY * (isMobile ? 0 : 22);
      const minDim = Math.min(width, height);
      const baseRadius = isPortrait
        ? Math.min(width * 0.34, height * 0.19)
        : Math.min(width * 0.16, height * 0.25);
      const fov = Math.max(420, minDim * 1.35);

      ctx.save();
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // ================================================================
      // LAYER 1: Breathing Volumetric Liquid-Prism Aurora Energy Field
      // ================================================================
      const cobaltOrb = isDark ? darkCobaltOrb : lightCobaltOrb;
      const cyanOrb = isDark ? darkCyanOrb : lightCyanOrb;
      const indigoOrb = isDark ? darkIndigoOrb : lightIndigoOrb;
      const coreGlow = isDark ? darkCoreGlow : lightCoreGlow;

      const orbScale = isPortrait ? Math.max(width * 1.12, height * 0.56) : Math.max(width * 0.54, height * 0.82);

      // Orb 1 — Cobalt sweeps diagonally
      const o1x = cx + Math.sin(simTime * 0.42) * width * 0.26;
      const o1y = cy + Math.cos(simTime * 0.34) * height * 0.22;
      const o1Size = orbScale * (0.94 + 0.08 * Math.sin(simTime * 0.6));
      ctx.drawImage(cobaltOrb, o1x - o1Size * 0.5, o1y - o1Size * 0.5, o1Size, o1Size);

      // Orb 2 — Electric Cyan counter-orbits
      const o2x = cx + Math.cos(simTime * 0.38 + 1.8) * width * 0.28;
      const o2y = cy + Math.sin(simTime * 0.46 + 0.9) * height * 0.24;
      const o2Size = orbScale * (0.88 + 0.08 * Math.cos(simTime * 0.55));
      ctx.drawImage(cyanOrb, o2x - o2Size * 0.5, o2y - o2Size * 0.5, o2Size, o2Size);

      // Orb 3 — Royal Indigo adds chromatic depth on balanced/high tiers
      if (qualityTier !== 'eco') {
        const o3x = cx + Math.sin(simTime * 0.31 + 3.7) * width * 0.22;
        const o3y = cy + Math.cos(simTime * 0.41 + 2.5) * height * 0.20;
        const o3Size = orbScale * 0.82;
        ctx.drawImage(indigoOrb, o3x - o3Size * 0.5, o3y - o3Size * 0.5, o3Size, o3Size);
      }

      // Central core halo behind the 3D crystal
      const coreHaloDia = baseRadius * 3.8;
      ctx.drawImage(coreGlow, cx - coreHaloDia * 0.5, cy - coreHaloDia * 0.5, coreHaloDia, coreHaloDia);

      // ================================================================
      // LAYER 2: Sculpted Translucent Liquid-Glass Ribbons (Filled + Rim)
      // ================================================================
      const ribbonSteps = qualityTier === 'eco' ? 22 : qualityTier === 'balanced' ? 30 : 38;
      const bandHeight = isPortrait ? height * 0.082 : height * 0.115;

      drawLiquidRibbon(
        isDark,
        ribbonSteps,
        0.0,
        0.52,
        bandHeight,
        isDark ? 'rgba(29, 78, 216, 0.13)' : 'rgba(37, 99, 235, 0.075)',
        isDark ? 'rgba(96, 165, 250, 0.42)' : 'rgba(37, 99, 235, 0.32)',
        isDark ? 'rgba(56, 189, 248, 0.26)' : 'rgba(14, 165, 233, 0.22)',
        isPortrait
      );

      drawLiquidRibbon(
        isDark,
        ribbonSteps,
        2.15,
        0.46,
        bandHeight * 0.78,
        isDark ? 'rgba(14, 165, 233, 0.10)' : 'rgba(14, 165, 233, 0.065)',
        isDark ? 'rgba(125, 211, 252, 0.36)' : 'rgba(2, 132, 199, 0.26)',
        isDark ? 'rgba(129, 140, 248, 0.24)' : 'rgba(79, 70, 229, 0.20)',
        isPortrait
      );

      // ================================================================
      // LAYER 3: 3D Tilted Gyroscopic Orbital Rings + Racing Light Beams
      // ================================================================
      const ringSegments = qualityTier === 'eco' ? 44 : qualityTier === 'balanced' ? 56 : 68;
      const ringCount = qualityTier === 'eco' ? 2 : 3;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        drawOrbitalRing(ORBITAL_RINGS[rIdx], cx, cy, baseRadius, fov, ringSegments, isDark);
      }

      // ================================================================
      // LAYER 4: True 3D Rotating Faceted Liquid-Glass Crystal Core
      // ================================================================
      drawCrystalCore(
        cx,
        cy,
        baseRadius,
        fov,
        isDark,
        qualityTier !== 'eco'
      );

      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const tick = (timestamp: number) => {
      animationFrameId = 0;

      // Keep scrolling 100% buttery smooth by alternating canvas paints while actively scrolling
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

      {/* Full-Viewport Auto-Smooth 3D Liquid-Prism Aurora, Crystal Core & Orbital Light Rings Backdrop */}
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
              'radial-gradient(ellipse 64% 48% at 50% 48%, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.08) 64%, rgba(0,0,0,0.62) 100%)',
          }}
        />
        {/* Light-mode Center Soft Readability Halo */}
        <div
          className="block dark:hidden absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 46% at 50% 48%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 68%, rgba(255,255,255,0.32) 100%)',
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
