/**
 * AIDELLEX Image Optimization & Responsive Rendering Utility
 *
 * Goals:
 * - Preserve maximum visual sharpness, fine details, text, and clean edges.
 * - Use high-quality AVIF encoding (quality 0.88) when supported by the browser,
 *   falling back to high-quality WebP (0.90) or JPEG (0.90) without blurry drops.
 * - Eliminate jagged edges and ringing via progressive multi-step 0.5x downscaling
 *   with high-quality browser smoothing (`imageSmoothingQuality = 'high'`).
 * - Never upscale images beyond their natural dimensions.
 * - Never double-compress already-optimized AVIF/WebP or animated GIF images.
 * - Generate Retina-aware `srcSet` and `sizes` safely for Unsplash CDN URLs
 *   (leaving Supabase Storage / local URLs untouched unless a real transform exists).
 */

export type ImagePreset = 'thumbnail' | 'card' | 'article' | 'hero' | 'avatar';

export type ResponsiveImageSlot =
  | 'micro-thumb'
  | 'brand-tile'
  | 'sorter-thumb'
  | 'sorter-card'
  | 'search-card'
  | 'card'
  | 'card-horizontal'
  | 'article-hero'
  | 'avatar';

export interface PresetConfig {
  maxWidth: number;
  maxHeight: number;
  quality: number;
}

export const DEFAULT_AVIF_QUALITY = 0.88;
export const DEFAULT_WEBP_QUALITY = 0.90;
export const DEFAULT_JPEG_QUALITY = 0.90;

export const IMAGE_PRESETS: Record<ImagePreset, PresetConfig> = {
  thumbnail: { maxWidth: 480, maxHeight: 480, quality: DEFAULT_AVIF_QUALITY },
  card: { maxWidth: 960, maxHeight: 960, quality: DEFAULT_AVIF_QUALITY },
  article: { maxWidth: 1600, maxHeight: 1600, quality: DEFAULT_AVIF_QUALITY },
  hero: { maxWidth: 1920, maxHeight: 1920, quality: DEFAULT_AVIF_QUALITY },
  avatar: { maxWidth: 512, maxHeight: 512, quality: DEFAULT_AVIF_QUALITY },
};

const SKIP_SIZE_BYTES_ANY = 80 * 1024; // 80 KB — already tiny; avoid pointless lossy re-encode
const SKIP_SIZE_BYTES_MODERN = 1.2 * 1024 * 1024; // 1.2 MB — already AVIF/WebP within bounds

const SLOT_CONFIG: Record<
  ResponsiveImageSlot,
  { sizes: string; widths: number[]; quality: number; width?: number; height?: number }
> = {
  'micro-thumb': {
    sizes: '64px',
    // Keep widths >= 128px so 16:9 originals remain >= 64px tall inside 64x64 square cover slots
    widths: [128, 256, 384],
    quality: 92,
    width: 64,
    height: 64,
  },
  'brand-tile': {
    sizes: '(max-width: 768px) 98px, 118px',
    // Keep widths >= 240px so 16:9 originals remain >= 118px tall inside square cover slots
    widths: [240, 360, 480],
    quality: 92,
    width: 118,
    height: 118,
  },
  'sorter-thumb': {
    sizes: '40px',
    widths: [80, 160, 240],
    quality: 92,
    width: 40,
    height: 40,
  },
  'sorter-card': {
    sizes: '(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 220px',
    widths: [240, 480, 640],
    quality: 92,
    width: 320,
    height: 180,
  },
  'search-card': {
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px',
    widths: [480, 640, 800, 960],
    quality: 92,
    width: 640,
    height: 360,
  },
  card: {
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
    widths: [480, 640, 800, 960, 1280],
    quality: 92,
    width: 640,
    height: 360,
  },
  'card-horizontal': {
    sizes: '(max-width: 1024px) 100vw, 44vw',
    widths: [480, 640, 800, 960, 1280],
    quality: 92,
    width: 640,
    height: 360,
  },
  'article-hero': {
    sizes: '(max-width: 900px) 100vw, 848px',
    widths: [640, 960, 1280, 1600],
    quality: 92,
    width: 1280,
    height: 720,
  },
  avatar: {
    sizes: '48px',
    widths: [96, 144, 192],
    quality: 92,
    width: 48,
    height: 48,
  },
};

export interface OptimizeImageOptions {
  preset?: ImagePreset;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export interface OptimizeImageResult {
  file: File;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  format: string;
  wasOptimized: boolean;
  skippedReason?: string;
}

/**
 * Computes exact integer dimensions fitting inside (maxWidth, maxHeight)
 * while strictly preserving aspect ratio and never upscaling.
 */
export function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number = maxWidth
): { width: number; height: number; resized: boolean } {
  const safeW = Math.max(1, Math.round(srcWidth));
  const safeH = Math.max(1, Math.round(srcHeight));
  const safeMaxW = Math.max(1, Math.round(maxWidth));
  const safeMaxH = Math.max(1, Math.round(maxHeight));

  if (safeW <= safeMaxW && safeH <= safeMaxH) {
    return { width: safeW, height: safeH, resized: false };
  }

  const ratio = Math.min(safeMaxW / safeW, safeMaxH / safeH);
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio)),
    resized: true,
  };
}

/**
 * Guards against double compression and touching animated/vector formats.
 */
export function shouldSkipRecompression(
  mimeType: string,
  fileSizeBytes: number,
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  maxHeight: number
): string | null {
  const mime = (mimeType || '').toLowerCase();

  if (mime === 'image/gif') return 'animated-gif-preserved';
  if (mime === 'image/svg+xml') return 'vector-svg-preserved';

  const fitsInBounds = srcWidth <= maxWidth && srcHeight <= maxHeight;
  const isModernFormat = mime === 'image/avif' || mime === 'image/webp';

  if (isModernFormat && fitsInBounds && fileSizeBytes <= SKIP_SIZE_BYTES_MODERN) {
    return 'already-optimized-modern-format';
  }

  if (fitsInBounds && fileSizeBytes <= SKIP_SIZE_BYTES_ANY) {
    return 'already-compact-within-bounds';
  }

  return null;
}

/**
 * Checks whether the current URL is an Unsplash CDN image URL that safely supports
 * real-time width/quality/format transforms.
 */
export function isUnsplashImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  return /^https:\/\/images\.unsplash\.com\/photo-/i.test(url.trim());
}

/**
 * Rewrites an Unsplash URL to request a crisp width and quality while preserving
 * existing aspect/crop query parameters. Returns other URLs unchanged.
 */
export function buildUnsplashUrl(url: string, width: number, quality: number = 88): string {
  if (!isUnsplashImageUrl(url)) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('w', String(Math.max(1, Math.round(width))));
    parsed.searchParams.set('q', String(Math.max(50, Math.min(100, Math.round(quality)))));
    parsed.searchParams.set('auto', 'format');
    if (!parsed.searchParams.has('fit')) {
      parsed.searchParams.set('fit', 'crop');
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Checks whether a URL points to a raster image hosted on Supabase Storage
 * public object/render endpoints (skips animated GIFs and SVGs).
 */
export function isSupabaseStorageImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/(?:object|render\/image)\/public\//i.test(trimmed)) {
    return false;
  }
  const pathPart = trimmed.split('?')[0].toLowerCase();
  if (pathPart.endsWith('.gif') || pathPart.endsWith('.svg')) {
    return false;
  }
  return true;
}

/**
 * Returns the original untouched Supabase Storage `/object/public/` URL
 * for safe error fallbacks and SEO meta tags.
 */
export function getOriginalSupabaseImageUrl(url: string): string {
  if (!url || typeof url !== 'string') return url;
  const trimmed = url.trim();
  if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/render\/image\/public\//i.test(trimmed)) {
    return trimmed
      .replace('/storage/v1/render/image/public/', '/storage/v1/object/public/')
      .split('?')[0];
  }
  return trimmed;
}

/**
 * Builds a Supabase Storage CDN transformation URL that serves a crisp,
 * server-side resized image (automatically negotiating WebP for modern browsers)
 * while strictly preserving aspect ratio (`resize=contain`) and never upscaling.
 */
export function buildSupabaseTransformUrl(
  url: string,
  width: number,
  quality: number = 92
): string {
  if (!isSupabaseStorageImageUrl(url)) return url;
  try {
    const original = getOriginalSupabaseImageUrl(url);
    const parsed = new URL(original);
    parsed.pathname = parsed.pathname.replace(
      '/storage/v1/object/public/',
      '/storage/v1/render/image/public/'
    );
    parsed.search = '';
    parsed.searchParams.set('width', String(Math.max(1, Math.round(width))));
    parsed.searchParams.set('quality', String(Math.max(50, Math.min(100, Math.round(quality)))));
    parsed.searchParams.set('resize', 'contain');
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Generates responsive `srcSet` string for Supabase Storage image URLs.
 */
export function buildSupabaseSrcSet(
  url: string,
  widths: number[],
  quality: number = 92
): string | undefined {
  if (!isSupabaseStorageImageUrl(url) || !widths.length) return undefined;
  const uniqueWidths = Array.from(new Set(widths.map((w) => Math.max(1, Math.round(w))))).sort(
    (a, b) => a - b
  );
  return uniqueWidths.map((w) => `${buildSupabaseTransformUrl(url, w, quality)} ${w}w`).join(', ');
}

/**
 * Generates responsive `srcSet` string for Unsplash URLs only.
 */
export function buildUnsplashSrcSet(
  url: string,
  widths: number[],
  quality: number = 92
): string | undefined {
  if (!isUnsplashImageUrl(url) || !widths.length) return undefined;
  const uniqueWidths = Array.from(new Set(widths.map((w) => Math.max(1, Math.round(w))))).sort(
    (a, b) => a - b
  );
  return uniqueWidths.map((w) => `${buildUnsplashUrl(url, w, quality)} ${w}w`).join(', ');
}

export interface ResponsiveImageProps {
  src: string;
  srcSet?: string;
  sizes?: string;
  decoding: 'async';
  width?: number;
  height?: number;
  'data-original-src'?: string;
}

/**
 * One-time safe fallback handler: if a transformed Supabase CDN image ever fails
 * to load, automatically falls back to the original `/object/public/` URL.
 */
export function handleResponsiveImageError(
  event: { currentTarget: HTMLImageElement },
  originalUrl: string
): void {
  const img = event.currentTarget;
  if (!img || !originalUrl || img.dataset.fallbackApplied === 'true') return;
  const rawFallback = getOriginalSupabaseImageUrl(originalUrl);
  if (img.currentSrc === rawFallback && !img.srcset) return;
  img.dataset.fallbackApplied = 'true';
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
  img.src = rawFallback;
}

/**
 * Returns crisp, Retina-aware responsive image attributes tailored to a UI slot
 * without altering any layout, CSS class, or card design.
 * Supports both Supabase Storage (all existing & future uploaded images) and Unsplash CDN URLs.
 */
export function getResponsiveImageProps(
  src: string,
  slot: ResponsiveImageSlot
): ResponsiveImageProps {
  const cfg = SLOT_CONFIG[slot];
  if (!src) {
    return {
      src: '',
      decoding: 'async',
      width: cfg.width,
      height: cfg.height,
    };
  }

  if (isSupabaseStorageImageUrl(src)) {
    const rawOriginal = getOriginalSupabaseImageUrl(src);
    const defaultWidth = cfg.widths[Math.min(1, cfg.widths.length - 1)];
    return {
      src: buildSupabaseTransformUrl(rawOriginal, defaultWidth, cfg.quality),
      srcSet: buildSupabaseSrcSet(rawOriginal, cfg.widths, cfg.quality),
      sizes: cfg.sizes,
      decoding: 'async',
      width: cfg.width,
      height: cfg.height,
      'data-original-src': rawOriginal,
    };
  }

  if (isUnsplashImageUrl(src)) {
    const defaultWidth = cfg.widths[Math.min(1, cfg.widths.length - 1)];
    return {
      src: buildUnsplashUrl(src, defaultWidth, cfg.quality),
      srcSet: buildUnsplashSrcSet(src, cfg.widths, cfg.quality),
      sizes: cfg.sizes,
      decoding: 'async',
      width: cfg.width,
      height: cfg.height,
    };
  }

  return {
    src,
    decoding: 'async',
    width: cfg.width,
    height: cfg.height,
  };
}

let cachedAvifSupportPromise: Promise<boolean> | null = null;

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(
        (blob) => resolve(blob),
        mimeType,
        quality
      );
    } catch {
      resolve(null);
    }
  });
}

/**
 * Probes genuine browser AVIF canvas encoding support (verifies MIME type because
 * browsers silently fall back to image/png for unsupported encode types).
 */
export function detectAvifEncodeSupport(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  if (cachedAvifSupportPromise) return cachedAvifSupportPromise;

  cachedAvifSupportPromise = (async () => {
    try {
      const probe = document.createElement('canvas');
      probe.width = 4;
      probe.height = 4;
      const ctx = probe.getContext('2d');
      if (!ctx) return false;
      ctx.fillStyle = '#4f86f7';
      ctx.fillRect(0, 0, 4, 4);
      const blob = await canvasToBlobAsync(probe, 'image/avif', DEFAULT_AVIF_QUALITY);
      return Boolean(blob && blob.type === 'image/avif' && blob.size > 0);
    } catch {
      return false;
    }
  })();

  return cachedAvifSupportPromise;
}

type DrawableSource = ImageBitmap | HTMLImageElement;

function getSourceSize(source: DrawableSource): { width: number; height: number } {
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
    return { width: source.width, height: source.height };
  }
  const img = source as HTMLImageElement;
  return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
}

async function decodeImageFile(file: File): Promise<{ source: DrawableSource; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      } as ImageBitmapOptions);
      return {
        source: bitmap,
        cleanup: () => {
          try {
            bitmap.close();
          } catch {}
        },
      };
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      resolve({
        source: img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Progressive multi-step downscaling (halving each step) eliminates aliasing,
 * jagged edges, and ringing when scaling down large high-resolution originals.
 */
function progressiveDownscaleToCanvas(
  source: DrawableSource,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const { width: srcW, height: srcH } = getSourceSize(source);

  let curW = srcW;
  let curH = srcH;
  let currentSource: CanvasImageSource = source;

  // Step down by half until within 2x of target size for razor-sharp resampling
  while (curW * 0.5 > targetWidth && curH * 0.5 > targetHeight) {
    const nextW = Math.max(targetWidth, Math.round(curW * 0.5));
    const nextH = Math.max(targetHeight, Math.round(curH * 0.5));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) break;
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(currentSource, 0, 0, curW, curH, 0, 0, nextW, nextH);
    currentSource = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetWidth;
  outCanvas.height = targetHeight;
  const outCtx = outCanvas.getContext('2d');
  if (outCtx) {
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(currentSource, 0, 0, curW, curH, 0, 0, targetWidth, targetHeight);
  }

  return outCanvas;
}

function replaceFileExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, '') || 'image';
  return `${base}.${ext}`;
}

/**
 * Optimizes an uploaded image file safely in the browser:
 * - Never upscales beyond natural resolution.
 * - Never double-compresses already-optimized AVIF/WebP or GIF/SVG files.
 * - Uses progressive high-quality downscaling to prevent jagged edges.
 * - Targets AVIF (0.88) when supported, else WebP (0.90), else JPEG (0.90).
 * - Keeps original file if re-encoding produces a larger file with no resize.
 */
export async function optimizeImageForUpload(
  file: File,
  options?: OptimizeImageOptions
): Promise<OptimizeImageResult> {
  if (typeof document === 'undefined' || !file) {
    return {
      file,
      width: 0,
      height: 0,
      originalWidth: 0,
      originalHeight: 0,
      format: file?.type || '',
      wasOptimized: false,
      skippedReason: 'browser-unavailable',
    };
  }

  const presetCfg = options?.preset ? IMAGE_PRESETS[options.preset] : IMAGE_PRESETS.article;
  const maxWidth = options?.maxWidth ?? presetCfg.maxWidth;
  const maxHeight = options?.maxHeight ?? presetCfg.maxHeight;
  const quality = Math.max(0.75, Math.min(0.95, options?.quality ?? presetCfg.quality));

  const mimeLower = (file.type || '').toLowerCase();
  if (mimeLower === 'image/gif' || mimeLower === 'image/svg+xml') {
    return {
      file,
      width: 0,
      height: 0,
      originalWidth: 0,
      originalHeight: 0,
      format: mimeLower,
      wasOptimized: false,
      skippedReason: mimeLower === 'image/gif' ? 'animated-gif-preserved' : 'vector-svg-preserved',
    };
  }

  let decoded: { source: DrawableSource; cleanup: () => void } | null = null;
  try {
    decoded = await decodeImageFile(file);
    const { width: origW, height: origH } = getSourceSize(decoded.source);

    const skipReason = shouldSkipRecompression(
      mimeLower,
      file.size,
      origW,
      origH,
      maxWidth,
      maxHeight
    );
    if (skipReason) {
      return {
        file,
        width: origW,
        height: origH,
        originalWidth: origW,
        originalHeight: origH,
        format: mimeLower,
        wasOptimized: false,
        skippedReason: skipReason,
      };
    }

    const target = computeTargetDimensions(origW, origH, maxWidth, maxHeight);
    const canvas = progressiveDownscaleToCanvas(decoded.source, target.width, target.height);

    const supportsAvif = await detectAvifEncodeSupport();
    const candidates: Array<{ mime: string; ext: string; q: number }> = [];

    if (supportsAvif) {
      candidates.push({ mime: 'image/avif', ext: 'avif', q: quality });
    }
    candidates.push({
      mime: 'image/webp',
      ext: 'webp',
      q: Math.max(DEFAULT_WEBP_QUALITY, quality),
    });
    if (mimeLower === 'image/jpeg' || mimeLower === 'image/jpg') {
      candidates.push({ mime: 'image/jpeg', ext: 'jpg', q: DEFAULT_JPEG_QUALITY });
    }

    let bestBlob: Blob | null = null;
    let bestExt = '';

    for (const candidate of candidates) {
      const blob = await canvasToBlobAsync(canvas, candidate.mime, candidate.q);
      if (blob && blob.type === candidate.mime && blob.size > 0) {
        bestBlob = blob;
        bestExt = candidate.ext;
        break;
      }
    }

    if (!bestBlob) {
      return {
        file,
        width: origW,
        height: origH,
        originalWidth: origW,
        originalHeight: origH,
        format: mimeLower,
        wasOptimized: false,
        skippedReason: 'encoder-unavailable',
      };
    }

    // If no resizing occurred and re-encoding made the file larger, preserve the sharper original
    if (!target.resized && bestBlob.size >= file.size) {
      return {
        file,
        width: origW,
        height: origH,
        originalWidth: origW,
        originalHeight: origH,
        format: mimeLower,
        wasOptimized: false,
        skippedReason: 'original-already-smaller',
      };
    }

    const optimizedFile = new File([bestBlob], replaceFileExtension(file.name, bestExt), {
      type: bestBlob.type,
      lastModified: Date.now(),
    });

    return {
      file: optimizedFile,
      width: target.width,
      height: target.height,
      originalWidth: origW,
      originalHeight: origH,
      format: bestBlob.type,
      wasOptimized: true,
    };
  } catch {
    return {
      file,
      width: 0,
      height: 0,
      originalWidth: 0,
      originalHeight: 0,
      format: mimeLower,
      wasOptimized: false,
      skippedReason: 'decode-failed-preserved-original',
    };
  } finally {
    decoded?.cleanup();
  }
}
