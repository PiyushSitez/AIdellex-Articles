/**
 * Aidellex.in — Advanced HTML5, CSS3 & Google Fonts Article Rendering Engine
 *
 * Provides:
 * - Full HTML5 & CSS3 preservation for AI-generated and custom-designed articles
 * - Safe DOM-based HTML sanitization & CSS sanitization (blocks scripts & dangerous URLs)
 * - Dynamic Google Fonts catalog & automatic font detection (@import, <link>, font-family)
 * - Real-time HTML5 & CSS3 validator with clear error & warning reporting
 * - Sandboxed iframe document builder with strict CSP and nonce-only auto-resize messaging
 * - Zero-schema-change persistence helpers for Custom CSS & Typography settings
 */

import {
  IPHONE_18_PRO_ARTICLE_THEME_CSS,
  tagIPhone18ProSemanticRegions,
} from './iphone18ProArticleTheme';

export interface GoogleFontOption {
  name: string;
  category: 'sans-serif' | 'serif' | 'display' | 'monospace';
  cssValue: string;
  googleSpec: string;
}

export interface ArticleTypographySettings {
  headingFont: string; // '' means Article Default (Auto)
  bodyFont: string;    // '' means Article Default (Auto)
  fontWeight: string;  // '' means Article Default (Auto)
  fontSize: string;    // '' means Article Default (Auto)
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  source: 'html' | 'css' | 'security';
  message: string;
  line?: number;
}

export interface ArticleValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  detectedFonts: string[];
  hasCustomCss: boolean;
}

export interface ExtractedEditorParts {
  html: string;
  css: string;
  typography: ArticleTypographySettings;
}

export const DEFAULT_TYPOGRAPHY_SETTINGS: ArticleTypographySettings = {
  headingFont: '',
  bodyFont: '',
  fontWeight: '',
  fontSize: '',
};

export const GOOGLE_FONTS_CATALOG: GoogleFontOption[] = [
  { name: 'Inter', category: 'sans-serif', cssValue: "'Inter', system-ui, -apple-system, sans-serif", googleSpec: 'Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900' },
  { name: 'Roboto', category: 'sans-serif', cssValue: "'Roboto', system-ui, -apple-system, sans-serif", googleSpec: 'Roboto:ital,wght@0,100..900;1,100..900' },
  { name: 'Open Sans', category: 'sans-serif', cssValue: "'Open Sans', system-ui, -apple-system, sans-serif", googleSpec: 'Open+Sans:ital,wght@0,300..800;1,300..800' },
  { name: 'Lato', category: 'sans-serif', cssValue: "'Lato', system-ui, -apple-system, sans-serif", googleSpec: 'Lato:ital,wght@0,100;0,300;0,400;0,700;0,900;1,400;1,700' },
  { name: 'Poppins', category: 'sans-serif', cssValue: "'Poppins', system-ui, -apple-system, sans-serif", googleSpec: 'Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400' },
  { name: 'Montserrat', category: 'sans-serif', cssValue: "'Montserrat', system-ui, -apple-system, sans-serif", googleSpec: 'Montserrat:ital,wght@0,100..900;1,100..900' },
  { name: 'Manrope', category: 'sans-serif', cssValue: "'Manrope', system-ui, -apple-system, sans-serif", googleSpec: 'Manrope:wght@200..800' },
  { name: 'DM Sans', category: 'sans-serif', cssValue: "'DM Sans', system-ui, -apple-system, sans-serif", googleSpec: 'DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000' },
  { name: 'Nunito', category: 'sans-serif', cssValue: "'Nunito', system-ui, -apple-system, sans-serif", googleSpec: 'Nunito:ital,wght@0,200..1000;1,200..1000' },
  { name: 'Outfit', category: 'sans-serif', cssValue: "'Outfit', system-ui, -apple-system, sans-serif", googleSpec: 'Outfit:wght@100..900' },
  { name: 'Plus Jakarta Sans', category: 'sans-serif', cssValue: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif", googleSpec: 'Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800' },
  { name: 'Space Grotesk', category: 'sans-serif', cssValue: "'Space Grotesk', system-ui, -apple-system, sans-serif", googleSpec: 'Space+Grotesk:wght@300..700' },
  { name: 'Playfair Display', category: 'serif', cssValue: "'Playfair Display', Georgia, serif", googleSpec: 'Playfair+Display:ital,wght@0,400..900;1,400..900' },
  { name: 'Merriweather', category: 'serif', cssValue: "'Merriweather', Georgia, serif", googleSpec: 'Merriweather:ital,wght@0,300..900;1,300..900' },
  { name: 'Libre Baskerville', category: 'serif', cssValue: "'Libre Baskerville', Georgia, serif", googleSpec: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400' },
  { name: 'Source Sans 3', category: 'sans-serif', cssValue: "'Source Sans 3', system-ui, -apple-system, sans-serif", googleSpec: 'Source+Sans+3:ital,wght@0,200..900;1,200..900' },
  { name: 'Work Sans', category: 'sans-serif', cssValue: "'Work Sans', system-ui, -apple-system, sans-serif", googleSpec: 'Work+Sans:ital,wght@0,100..900;1,100..900' },
  { name: 'Raleway', category: 'sans-serif', cssValue: "'Raleway', system-ui, -apple-system, sans-serif", googleSpec: 'Raleway:ital,wght@0,100..900;1,100..900' },
  { name: 'Oswald', category: 'display', cssValue: "'Oswald', system-ui, sans-serif", googleSpec: 'Oswald:wght@200..700' },
  { name: 'Fira Sans', category: 'sans-serif', cssValue: "'Fira Sans', system-ui, -apple-system, sans-serif", googleSpec: 'Fira+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400' },
  { name: 'Lora', category: 'serif', cssValue: "'Lora', Georgia, serif", googleSpec: 'Lora:ital,wght@0,400..700;1,400..700' },
  { name: 'JetBrains Mono', category: 'monospace', cssValue: "'JetBrains Mono', ui-monospace, monospace", googleSpec: 'JetBrains+Mono:ital,wght@0,100..800;1,100..800' },
  { name: 'Bebas Neue', category: 'display', cssValue: "'Bebas Neue', system-ui, sans-serif", googleSpec: 'Bebas+Neue' },
  { name: 'Tiro Devanagari Hindi', category: 'serif', cssValue: "'Tiro Devanagari Hindi', serif", googleSpec: 'Tiro+Devanagari+Hindi:ital@0;1' },
];

const GOOGLE_FONTS_BY_LOWER = new Map<string, GoogleFontOption>(
  GOOGLE_FONTS_CATALOG.map((font) => [font.name.toLowerCase(), font])
);

const ALLOWED_HTML_TAGS = new Set([
  // Semantic layout & structure
  'article', 'main', 'section', 'header', 'footer', 'nav', 'aside', 'address', 'hgroup', 'search',
  // Grouping & text
  'div', 'span', 'p', 'br', 'hr', 'wbr', 'pre', 'blockquote',
  // Headings
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  // Lists
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  // Tables
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
  // Media & figures
  'img', 'picture', 'source', 'figure', 'figcaption',
  // Inline formatting & links
  'a', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup',
  'code', 'kbd', 'samp', 'var', 'abbr', 'cite', 'dfn', 'q', 'time', 'data', 'bdi', 'bdo',
  // Interactive HTML5 (script-free)
  'details', 'summary', 'meter', 'progress',
  // Safe static SVG primitives (for icons/diagrams inside AI articles)
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'defs',
  'lineargradient', 'radialgradient', 'stop', 'title', 'desc', 'text', 'tspan', 'clippath', 'mask',
]);

const STRIP_ENTIRE_TAGS = new Set([
  'script', 'iframe', 'object', 'embed', 'applet', 'base', 'meta', 'link', 'title',
  'noscript', 'template', 'foreignobject', 'animate', 'animatemotion', 'animatetransform', 'set',
]);

const URL_ATTRIBUTES = new Set(['href', 'src', 'srcset', 'poster', 'xlink:href', 'action', 'formaction']);

const SAFE_IMAGE_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i;

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

/**
 * Generates a cryptographically strong random token for CSP nonces and iframe message channels.
 */
export function generateSecureToken(bytes: number = 16): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Checks whether a URL is safe for href/src attributes inside article HTML.
 */
export function isSafeArticleUrl(rawUrl: string, attrName: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return true;

  // Reject control characters that can bypass scheme checks
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();

  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('file:')
  ) {
    return false;
  }

  if (normalized.startsWith('data:')) {
    if (attrName === 'src' || attrName === 'srcset' || attrName === 'poster') {
      return SAFE_IMAGE_DATA_URL_REGEX.test(trimmed);
    }
    return false;
  }

  if (
    normalized.startsWith('https://') ||
    normalized.startsWith('http://') ||
    normalized.startsWith('/') ||
    normalized.startsWith('#') ||
    normalized.startsWith('mailto:') ||
    normalized.startsWith('tel:') ||
    !normalized.includes(':')
  ) {
    return true;
  }

  return false;
}

/**
 * Checks whether an external stylesheet or @import URL is an approved Google Fonts endpoint.
 */
export function isApprovedGoogleFontsUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim().replace(/^['"]|['"]$/g, '');
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'fonts.googleapis.com' &&
      (parsed.pathname.startsWith('/css') || parsed.pathname.startsWith('/css2'))
    );
  } catch {
    return false;
  }
}

/**
 * Sanitizes CSS3 while preserving all modern layout, animation, variable, gradient,
 * media query, pseudo-element, and typography rules.
 */
export function sanitizeArticleCss(rawCss: string): {
  css: string;
  approvedFontImports: string[];
  blockedImportCount: number;
  sanitizedDangerCount: number;
} {
  if (!rawCss || !rawCss.trim()) {
    return { css: '', approvedFontImports: [], blockedImportCount: 0, sanitizedDangerCount: 0 };
  }

  const approvedFontImports: string[] = [];
  let blockedImportCount = 0;
  let sanitizedDangerCount = 0;

  let css = rawCss;

  // Prevent breaking out of <style> element
  if (/<\/style/i.test(css)) {
    sanitizedDangerCount++;
    css = css.replace(/<\/style/gi, '<\\/style');
  }

  // Extract & validate @import rules (keep approved Google Fonts via <link>, block non-Google @imports)
  css = css.replace(/@import\s+(?:url\(\s*([^)]+)\s*\)|(['"])([^'"]+)\2)[^;]*;?/gi, (_match, urlArg, _q, strArg) => {
    const candidate = (urlArg || strArg || '').trim().replace(/^['"]|['"]$/g, '');
    if (isApprovedGoogleFontsUrl(candidate)) {
      approvedFontImports.push(candidate);
      return '';
    }
    blockedImportCount++;
    return '/* blocked external import */';
  });

  // Neutralize legacy IE / script-bearing CSS properties
  const dangerPatterns: RegExp[] = [
    /expression\s*\(/gi,
    /behavior\s*:/gi,
    /-moz-binding\s*:/gi,
    /@charset\s+[^;]+;/gi,
  ];
  for (const pattern of dangerPatterns) {
    if (pattern.test(css)) {
      sanitizedDangerCount++;
      css = css.replace(pattern, '/* removed */');
    }
  }

  // Validate url(...) values inside CSS (allow https/http/safe raster data URIs, block javascript:/vbscript:/svg-data)
  css = css.replace(/url\(\s*([^)]+)\s*\)/gi, (fullMatch, inner) => {
    const cleaned = (inner || '').trim().replace(/^['"]|['"]$/g, '');
    const compact = cleaned.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
    if (
      compact.startsWith('javascript:') ||
      compact.startsWith('vbscript:') ||
      compact.startsWith('data:text/') ||
      compact.startsWith('data:image/svg')
    ) {
      sanitizedDangerCount++;
      return 'url("")';
    }
    return fullMatch;
  });

  // Prevent </style> tag breakout when embedded inside an HTML <style> element
  css = css.replace(/<\/style/gi, '<\\/style');

  return {
    css: css.trim(),
    approvedFontImports,
    blockedImportCount,
    sanitizedDangerCount,
  };
}

/**
 * Extracts Google Fonts referenced in CSS, inline styles, and explicit typography settings.
 */
export function detectCatalogFontsFromText(text: string): GoogleFontOption[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found: GoogleFontOption[] = [];
  const seen = new Set<string>();

  for (const font of GOOGLE_FONTS_CATALOG) {
    const key = font.name.toLowerCase();
    if (seen.has(key)) continue;
    // Match exact font name in CSS declarations ('Playfair Display') or Google Fonts URLs (family=Playfair+Display:wght@700)
    const pattern = key
      .split(' ')
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('(?:\\s+|\\+|%20)');
    const regex = new RegExp(`(?:['"\\s,:;=&]|^)${pattern}(?:['"\\s,;:&#]|$)`, 'i');
    if (regex.test(lower)) {
      seen.add(key);
      found.push(font);
    }
  }

  return found;
}

/**
 * Builds a single deduplicated Google Fonts v2 stylesheet URL for a set of catalog fonts.
 */
export function buildGoogleFontsUrl(fonts: GoogleFontOption[]): string | null {
  if (!fonts || fonts.length === 0) return null;
  const seen = new Set<string>();
  const familyParams: string[] = [];

  for (const f of fonts) {
    if (seen.has(f.name)) continue;
    seen.add(f.name);
    familyParams.push(`family=${f.googleSpec}`);
  }

  if (familyParams.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${familyParams.join('&')}&display=swap`;
}

/**
 * Resolves a font name (e.g. "Playfair Display") to its full CSS font-family stack.
 */
export function resolveGoogleFontCssValue(fontName?: string): string | undefined {
  const clean = (fontName || '').trim();
  if (!clean) return undefined;
  const opt = GOOGLE_FONTS_BY_LOWER.get(clean.toLowerCase());
  if (opt) return opt.cssValue;
  const safeName = clean.replace(/['"\\;{}<>]/g, '').trim();
  return safeName ? `'${safeName}', system-ui, sans-serif` : undefined;
}

function slugifyFontName(fontName: string): string {
  return fontName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Extracts a heading font name stored as an `hfont_<slug>` metadata token in seoKeywords.
 * This allows lightweight article list queries (which omit heavy `content`) to render
 * each article card's Heading Font accurately on Home, Category, and Trending views.
 */
export function extractHeadingFontFromKeywords(seoKeywords?: string): string {
  if (!seoKeywords) return '';
  const match = seoKeywords.match(/\bhfont_([a-z0-9-]+)\b/i);
  if (!match || !match[1]) return '';
  const targetSlug = match[1].toLowerCase();
  const found = GOOGLE_FONTS_CATALOG.find((f) => slugifyFontName(f.name) === targetSlug);
  return found ? found.name : '';
}

/**
 * Syncs the lightweight `hfont_<slug>` metadata token inside an article's seoKeywords.
 */
export function syncHeadingFontKeyword(seoKeywords: string, headingFont: string): string {
  const tokens = (seoKeywords || '')
    .split(/[,\s]+/)
    .map((w) => w.trim())
    .filter((w) => Boolean(w) && !w.toLowerCase().startsWith('hfont_'));

  const cleanFont = (headingFont || '').trim();
  if (cleanFont) {
    const slug = slugifyFontName(cleanFont);
    if (slug) {
      tokens.push(`hfont_${slug}`);
    }
  }
  return tokens.join(', ');
}

/**
 * Resolves the chosen Heading Font name from either full article content or lightweight seoKeywords.
 */
export function getArticleHeadingFontName(article?: { content?: string; seoKeywords?: string }): string {
  if (!article) return '';
  if (article.content) {
    const attrMatch = article.content.match(/data-heading-font="([^"]+)"/i);
    if (attrMatch && attrMatch[1]) {
      return attrMatch[1].trim();
    }
  }
  return extractHeadingFontFromKeywords(article.seoKeywords);
}

/**
 * Returns the CSS `font-family` value for an article's chosen Heading Font, or `undefined` if Auto.
 */
export function getArticleHeadingFontCss(article?: { content?: string; seoKeywords?: string }): string | undefined {
  return resolveGoogleFontCssValue(getArticleHeadingFontName(article));
}

/**
 * Permanently strips any legacy/accidental `.aidellex-iphone18-hero` burgundy cutout banner
 * markup and its scoped style block so broken iPhone 18 Pro banner blocks never appear in articles.
 */
export function stripLegacyIPhone18ProHeroMarkup(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<style\b[^>]*>[\s\S]*?\.aidellex-iphone18-hero[\s\S]*?<\/style>\s*/gi, '')
    .replace(/<section\b[^>]*class\s*=\s*["'][^"']*aidellex-iphone18-hero[^"']*["'][^>]*>[\s\S]*?<\/section>\s*/gi, '')
    .replace(/<img\b[^>]*(?:iphone-18-pro-cutout|deep\s+burgundy\s+titanium)[^>]*\/?>/gi, '')
    .trim();
}

/**
 * Combines HTML, Custom CSS, and optional Typography overrides into a single
 * Supabase-compatible content string without altering database schema.
 */
export function composeArticleContent(
  html: string,
  customCss: string,
  typography: ArticleTypographySettings
): string {
  const cleanHtml = stripLegacyIPhone18ProHeroMarkup(html || '');
  const cleanCss = (customCss || '').trim();

  const parts: string[] = [];

  const hasTypography =
    Boolean(typography.headingFont) ||
    Boolean(typography.bodyFont) ||
    Boolean(typography.fontWeight) ||
    Boolean(typography.fontSize);

  if (hasTypography) {
    const attrs: string[] = ['data-aidellex-typography="true"'];
    if (typography.headingFont) attrs.push(`data-heading-font="${typography.headingFont.replace(/"/g, '&quot;')}"`);
    if (typography.bodyFont) attrs.push(`data-body-font="${typography.bodyFont.replace(/"/g, '&quot;')}"`);
    if (typography.fontWeight) attrs.push(`data-font-weight="${typography.fontWeight.replace(/"/g, '&quot;')}"`);
    if (typography.fontSize) attrs.push(`data-font-size="${typography.fontSize.replace(/"/g, '&quot;')}"`);

    const cssRules: string[] = [];
    const bodyCssValue = resolveGoogleFontCssValue(typography.bodyFont);
    const headingCssValue = resolveGoogleFontCssValue(typography.headingFont);

    const bodyDecls: string[] = [];
    if (bodyCssValue) bodyDecls.push(`font-family: ${bodyCssValue} !important;`);
    if (typography.fontWeight) bodyDecls.push(`font-weight: ${typography.fontWeight};`);
    if (typography.fontSize) bodyDecls.push(`font-size: ${typography.fontSize};`);

    if (bodyDecls.length > 0) {
      cssRules.push(`body, #aidellex-article-root { ${bodyDecls.join(' ')} }`);
    }
    if (bodyCssValue) {
      cssRules.push(
        `#aidellex-article-root :where(p, li, td, th, blockquote, figcaption, summary, div, span, a, label, small, strong, em):not(pre):not(code):not(kbd):not(samp) { font-family: ${bodyCssValue} !important; }`
      );
    }
    if (headingCssValue) {
      cssRules.push(
        `#aidellex-article-root h1, #aidellex-article-root h2, #aidellex-article-root h3, #aidellex-article-root h4, #aidellex-article-root h5, #aidellex-article-root h6, #aidellex-article-root h1 *, #aidellex-article-root h2 *, #aidellex-article-root h3 *, #aidellex-article-root h4 *, #aidellex-article-root h5 *, #aidellex-article-root h6 * { font-family: ${headingCssValue} !important; }`
      );
    }

    parts.push(`<style ${attrs.join(' ')}>\n${cssRules.join('\n')}\n</style>`);
  }

  if (cleanCss) {
    parts.push(`<style data-aidellex-custom-css="true">\n${cleanCss}\n</style>`);
  }

  if (cleanHtml) {
    parts.push(cleanHtml);
  }

  return parts.join('\n\n');
}

/**
 * Extracts separate HTML, Custom CSS, and Typography settings from stored article.content
 * when opening an article in the Admin Editor.
 */
export function extractEditorParts(storedContent: string): ExtractedEditorParts {
  const result: ExtractedEditorParts = {
    html: storedContent || '',
    css: '',
    typography: { ...DEFAULT_TYPOGRAPHY_SETTINGS },
  };

  if (!storedContent || !storedContent.trim()) return result;

  let working = storedContent;

  // 1. Extract Aidellex typography style block
  working = working.replace(
    /<style\b([^>]*data-aidellex-typography="true"[^>]*)>([\s\S]*?)<\/style>\s*/gi,
    (_full, attrs: string) => {
      const readAttr = (name: string) => {
        const m = attrs.match(new RegExp(`${name}="([^"]*)"`, 'i'));
        return m ? m[1] : '';
      };
      result.typography = {
        headingFont: readAttr('data-heading-font'),
        bodyFont: readAttr('data-body-font'),
        fontWeight: readAttr('data-font-weight'),
        fontSize: readAttr('data-font-size'),
      };
      return '';
    }
  );

  // 2. Extract Aidellex custom CSS block
  const extractedCssBlocks: string[] = [];
  working = working.replace(
    /<style\b[^>]*data-aidellex-custom-css="true"[^>]*>([\s\S]*?)<\/style>\s*/gi,
    (_full, innerCss: string) => {
      if (innerCss && innerCss.trim()) {
        extractedCssBlocks.push(innerCss.trim());
      }
      return '';
    }
  );

  result.css = extractedCssBlocks.join('\n\n');
  result.html = stripLegacyIPhone18ProHeroMarkup(working);
  return result;
}

export interface DetectedArticleSection {
  index: number;
  name: string;
}

/**
 * Detects major article sections marked with `data-aidellex-section` (e.g. `<section class="aidellex-section" data-aidellex-section="Introduction">`).
 */
export function detectArticleSections(rawHtml: string): DetectedArticleSection[] {
  if (!rawHtml || !rawHtml.trim()) return [];

  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml, 'text/html');
      const matched = doc.body.querySelectorAll('.aidellex-section[data-aidellex-section], [data-aidellex-section]');
      const sections: DetectedArticleSection[] = [];
      matched.forEach((el, idx) => {
        const attrName = (el.getAttribute('data-aidellex-section') || '').trim();
        const headingText = (el.querySelector('h1, h2, h3, h4, h5, h6')?.textContent || '').trim();
        sections.push({
          index: idx,
          name: attrName || headingText || `Section ${idx + 1}`,
        });
      });
      return sections;
    } catch {
      // Fallback to regex scan below
    }
  }

  const sections: DetectedArticleSection[] = [];
  const openTagRegex = /<([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*\bdata-aidellex-section\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = openTagRegex.exec(rawHtml)) !== null) {
    const rawName = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    sections.push({
      index: idx,
      name: rawName || `Section ${idx + 1}`,
    });
    idx++;
  }
  return sections;
}

/**
 * Inserts a `<figure>` HTML block immediately below the target section's heading
 * (or at the top of the section if it has no heading), leaving cursor position and
 * all other sections untouched.
 */
export function insertFigureIntoSectionHtml(
  rawHtml: string,
  sectionIndex: number,
  figureHtml: string
): { html: string; inserted: boolean; sectionName: string } {
  const source = rawHtml || '';
  if (!source || sectionIndex < 0) {
    return { html: source, inserted: false, sectionName: '' };
  }

  const openTagRegex = /<([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*\bdata-aidellex-section\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi;
  let match: RegExpExecArray | null;
  let currentIdx = 0;
  let targetMatch: RegExpExecArray | null = null;

  while ((match = openTagRegex.exec(source)) !== null) {
    if (currentIdx === sectionIndex) {
      targetMatch = match;
      break;
    }
    currentIdx++;
  }

  if (!targetMatch) {
    return { html: source, inserted: false, sectionName: '' };
  }

  const tagName = targetMatch[1].toLowerCase();
  const sectionName = (targetMatch[2] ?? targetMatch[3] ?? targetMatch[4] ?? '').trim() || `Section ${sectionIndex + 1}`;
  const openEndIdx = targetMatch.index + targetMatch[0].length;

  // Locate matching closing tag for this exact section element (respecting nested tags of same name)
  let sectionEndIdx = source.length;
  const tagScanner = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, 'gi');
  tagScanner.lastIndex = openEndIdx;
  let depth = 1;
  let tagScanMatch: RegExpExecArray | null;
  while ((tagScanMatch = tagScanner.exec(source)) !== null) {
    const isClose = Boolean(tagScanMatch[1]);
    const isSelfClose = tagScanMatch[0].endsWith('/>');
    if (isSelfClose) continue;
    if (isClose) {
      depth--;
      if (depth === 0) {
        sectionEndIdx = tagScanMatch.index;
        break;
      }
    } else {
      depth++;
    }
  }

  const sectionInner = source.slice(openEndIdx, sectionEndIdx);

  // Match the indentation of content inside this section
  const indentMatch = sectionInner.match(/\n([ \t]+)<\S/);
  const baseIndent = indentMatch ? indentMatch[1] : '  ';
  const indentedFigure = figureHtml
    .split('\n')
    .map((line) => `${baseIndent}${line}`)
    .join('\n');

  // Find the first heading closing tag (`</h1>`..`</h6>`) inside this section
  const headingCloseMatch = /<\/h[1-6]\s*>/i.exec(sectionInner);
  let relativeInsertPos = 0;

  if (headingCloseMatch) {
    relativeInsertPos = headingCloseMatch.index + headingCloseMatch[0].length;
    // If heading is immediately closed by `</header>`, insert after `</header>` so header layout stays intact
    const trailingSlice = sectionInner.slice(relativeInsertPos);
    const headerCloseMatch = /^(\s*<\/header\s*>)/i.exec(trailingSlice);
    if (headerCloseMatch) {
      relativeInsertPos += headerCloseMatch[1].length;
    }
  }

  const beforeTarget = source.slice(0, openEndIdx + relativeInsertPos);
  const afterTarget = source.slice(openEndIdx + relativeInsertPos);
  const prefix = beforeTarget.endsWith('\n') ? '' : '\n';
  const suffix = afterTarget.startsWith('\n') ? '' : '\n';

  return {
    html: `${beforeTarget}${prefix}${indentedFigure}${suffix}${afterTarget}`,
    inserted: true,
    sectionName,
  };
}

/**
 * Extracts clean plain text from an HTML/CSS article (ignoring <style>, <head>, and tags)
 * for safe article card summaries and search snippets.
 */
export function extractPlainTextExcerpt(rawContent: string, maxLength: number = 160): string {
  if (!rawContent) return '';
  const withoutBlocks = stripLegacyIPhone18ProHeroMarkup(rawContent)
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ');
  const plain = withoutBlocks
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return plain.slice(0, maxLength).trimEnd() + '...';
}

/**
 * Validates HTML5 structure, CSS3 syntax, and security hygiene for clear editor error reporting.
 */
export function validateArticleContent(rawHtml: string, rawCss: string = ''): ArticleValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const html = rawHtml || '';
  const css = rawCss || '';

  if (!html.trim()) {
    warnings.push({
      severity: 'warning',
      source: 'html',
      message: 'Article content is empty.',
    });
  }

  // 1. Check security patterns in HTML
  if (/<script\b/i.test(html)) {
    warnings.push({
      severity: 'warning',
      source: 'security',
      message: '<script> tags are automatically removed for security. Pure HTML & CSS interactions are supported.',
    });
  }
  if (/\son[a-z]+\s*=\s*['"]/i.test(html)) {
    warnings.push({
      severity: 'warning',
      source: 'security',
      message: 'Inline JavaScript event handlers (e.g. onclick, onerror) are automatically stripped for security.',
    });
  }
  if (/(?:href|src)\s*=\s*['"]\s*javascript:/i.test(html)) {
    errors.push({
      severity: 'error',
      source: 'security',
      message: 'Blocked unsafe javascript: URL detected in href or src attribute.',
    });
  }

  // 2. Check HTML tag balance (ignoring <style>, <script>, HTML comments, DOCTYPE, and void tags)
  const strippedForTagCheck = html
    .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat((m.match(/\n/g) || []).length))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => '\n'.repeat((m.match(/\n/g) || []).length))
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (m) => '\n'.repeat((m.match(/\n/g) || []).length))
    .replace(/<!DOCTYPE[^>]*>/gi, '');

  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9-]*)(?:\s+[^<>]*?)?\/?>/g;
  const stack: Array<{ tag: string; line: number }> = [];
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(strippedForTagCheck)) !== null) {
    const full = match[0];
    const tag = match[1].toLowerCase();
    const isClosing = full.startsWith('</');
    const isSelfClosing = full.endsWith('/>') || VOID_HTML_TAGS.has(tag);
    const line = strippedForTagCheck.slice(0, match.index).split('\n').length;

    if (isSelfClosing) continue;

    if (!isClosing) {
      stack.push({ tag, line });
    } else {
      if (stack.length === 0) {
        errors.push({
          severity: 'error',
          source: 'html',
          line,
          message: `Unexpected closing tag </${tag}> on line ${line}.`,
        });
      } else {
        const top = stack[stack.length - 1];
        if (top.tag === tag) {
          stack.pop();
        } else {
          // Search slightly up the stack to recover cleanly
          const foundIdx = stack.map((s) => s.tag).lastIndexOf(tag);
          if (foundIdx !== -1) {
            const unclosed = stack.slice(foundIdx + 1);
            for (const u of unclosed) {
              errors.push({
                severity: 'error',
                source: 'html',
                line: u.line,
                message: `Unclosed <${u.tag}> tag opened on line ${u.line} (closed by </${tag}> on line ${line}).`,
              });
            }
            stack.splice(foundIdx);
          } else {
            errors.push({
              severity: 'error',
              source: 'html',
              line,
              message: `Mismatched closing tag </${tag}> on line ${line} (expected </${top.tag}>).`,
            });
          }
        }
      }
    }
  }

  for (const unclosed of stack) {
    if (unclosed.tag === 'html' || unclosed.tag === 'head' || unclosed.tag === 'body') continue;
    errors.push({
      severity: 'error',
      source: 'html',
      line: unclosed.line,
      message: `Unclosed <${unclosed.tag}> tag opened on line ${unclosed.line}.`,
    });
  }

  // 3. Collect all CSS (inline <style> blocks inside HTML + Custom CSS tab) and validate braces/comments/imports
  const inlineStyles: string[] = [];
  const styleBlockRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let styleMatch: RegExpExecArray | null;
  while ((styleMatch = styleBlockRegex.exec(html)) !== null) {
    if (styleMatch[1]) inlineStyles.push(styleMatch[1]);
  }
  if (css.trim()) inlineStyles.push(css);

  const combinedCss = inlineStyles.join('\n');
  const hasCustomCss = combinedCss.trim().length > 0;

  if (hasCustomCss) {
    // Check unclosed CSS block comments
    const commentOpens = (combinedCss.match(/\/\*/g) || []).length;
    const commentCloses = (combinedCss.match(/\*\//g) || []).length;
    if (commentOpens > commentCloses) {
      errors.push({
        severity: 'error',
        source: 'css',
        message: 'Unclosed CSS comment (/* without matching */).',
      });
    }

    // Check brace balance (ignoring comments and quoted strings)
    const cssClean = combinedCss
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'(?:\\.|[^'\\])*'/g, '""')
      .replace(/"(?:\\.|[^"\\])*"/g, '""');

    let depth = 0;
    for (let i = 0; i < cssClean.length; i++) {
      if (cssClean[i] === '{') depth++;
      else if (cssClean[i] === '}') {
        depth--;
        if (depth < 0) {
          errors.push({
            severity: 'error',
            source: 'css',
            message: 'Extra closing curly brace "}" found in CSS.',
          });
          break;
        }
      }
    }
    if (depth > 0) {
      errors.push({
        severity: 'error',
        source: 'css',
        message: `Missing ${depth} closing curly brace${depth > 1 ? 's' : ''} "}" in CSS.`,
      });
    }

    const sanitizedCheck = sanitizeArticleCss(combinedCss);
    if (sanitizedCheck.blockedImportCount > 0) {
      warnings.push({
        severity: 'warning',
        source: 'security',
        message: `Blocked ${sanitizedCheck.blockedImportCount} non-Google-Fonts @import rule(s). Only Google Fonts imports are allowed.`,
      });
    }
    if (sanitizedCheck.sanitizedDangerCount > 0) {
      warnings.push({
        severity: 'warning',
        source: 'security',
        message: 'Removed unsafe CSS expressions or disallowed URL schemes.',
      });
    }
  }

  // 4. Detect Google Fonts referenced across HTML & CSS
  const detectedCatalog = detectCatalogFontsFromText(`${html}\n${css}`).map((f) => f.name);

  return {
    valid: errors.length === 0,
    errors: errors.slice(0, 8),
    warnings: warnings.slice(0, 6),
    detectedFonts: detectedCatalog,
    hasCustomCss,
  };
}

/**
 * Sanitizes DOM nodes recursively while preserving full HTML5 semantic structure,
 * classes, IDs, data-* attributes, and safe inline CSS3 styles.
 */
function sanitizeDomTree(root: Element, doc: Document): void {
  const children = Array.from(root.childNodes);

  for (const node of children) {
    if (node.nodeType === Node.COMMENT_NODE) {
      node.parentNode?.removeChild(node);
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (STRIP_ENTIRE_TAGS.has(tag)) {
      el.parentNode?.removeChild(el);
      continue;
    }

    if (tag === 'style') {
      // Handled separately during extraction
      el.parentNode?.removeChild(el);
      continue;
    }

    if (!ALLOWED_HTML_TAGS.has(tag)) {
      // Unwrap unknown/disallowed wrapper tags safely while preserving their safe children
      sanitizeDomTree(el, doc);
      while (el.firstChild) {
        el.parentNode?.insertBefore(el.firstChild, el);
      }
      el.parentNode?.removeChild(el);
      continue;
    }

    // Sanitize attributes
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const nameLower = attr.name.toLowerCase();
      const val = attr.value || '';

      // Strip all inline JS event handlers and srcdoc
      if (nameLower.startsWith('on') || nameLower === 'srcdoc') {
        el.removeAttribute(attr.name);
        continue;
      }

      // Validate URL attributes
      if (URL_ATTRIBUTES.has(nameLower)) {
        if (nameLower === 'srcset') {
          const safeParts = val
            .split(',')
            .map((part) => part.trim())
            .filter((part) => {
              const urlOnly = part.split(/\s+/)[0] || '';
              return isSafeArticleUrl(urlOnly, 'srcset');
            });
          if (safeParts.length > 0) {
            el.setAttribute('srcset', safeParts.join(', '));
          } else {
            el.removeAttribute('srcset');
          }
        } else if (!isSafeArticleUrl(val, nameLower)) {
          el.removeAttribute(attr.name);
        } else if (
          (nameLower === 'src' || nameLower === 'poster') &&
          val.trim().startsWith('/') &&
          !val.trim().startsWith('//') &&
          typeof window !== 'undefined' &&
          window.location?.origin
        ) {
          el.setAttribute(attr.name, `${window.location.origin}${val.trim()}`);
        }
        continue;
      }

      // Sanitize inline CSS style attribute without stripping legitimate CSS3 properties
      if (nameLower === 'style') {
        const sanitizedInline = sanitizeArticleCss(`x{${val}}`).css;
        const innerMatch = sanitizedInline.match(/^x\{([\s\S]*)\}$/);
        el.setAttribute('style', innerMatch ? innerMatch[1].trim() : val);
      }
    }

    // Performance & UX enhancements on media and links
    if (tag === 'img') {
      const hasSource = Boolean(
        (el.getAttribute('src') || '').trim() || (el.getAttribute('srcset') || '').trim()
      );
      if (!el.getAttribute('loading')) el.setAttribute('loading', 'lazy');
      if (!el.getAttribute('decoding')) el.setAttribute('decoding', 'async');
      if (!el.getAttribute('referrerpolicy')) el.setAttribute('referrerpolicy', 'no-referrer');
      if (hasSource) {
        el.setAttribute('data-aidellex-img-reveal', 'pending');
      }
    }

    if (tag === 'a') {
      const href = (el.getAttribute('href') || '').trim();
      if (href && !href.startsWith('#')) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }

    // Recurse into children
    sanitizeDomTree(el, doc);
  }
}

/**
 * Compiles raw article content (fragment or full ChatGPT HTML/CSS document) into a
 * complete, isolated, CSP-hardened HTML5 document ready for sandboxed iframe rendering.
 */
export function buildIsolatedArticleSrcDoc(options: {
  rawHtml: string;
  customCss?: string;
  typography?: ArticleTypographySettings;
  theme: 'dark' | 'light';
  frameId: string;
  articleVariant?: 'iphone-18-pro';
  enableSectionImageButtons?: boolean;
}): string {
  const {
    rawHtml,
    customCss = '',
    typography,
    theme,
    frameId,
    articleVariant,
    enableSectionImageButtons = false,
  } = options;
  const isIPhone18ProVariant = articleVariant === 'iphone-18-pro';
  const nonce = generateSecureToken(16);

  const approvedFontLinks = new Set<string>();
  const styleBlocks: string[] = [];
  const typographyStyleBlocks: string[] = [];
  let sanitizedBodyHtml = '';
  let bodyClassAttr = '';
  let bodyStyleAttr = '';

  const combinedInput = composeArticleContent(
    rawHtml || '',
    customCss || '',
    typography || DEFAULT_TYPOGRAPHY_SETTINGS
  );

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(combinedInput || '<p></p>', 'text/html');

    // 1. Collect approved Google Fonts <link> elements from both head and body
    const linkElements = doc.querySelectorAll('link[rel="stylesheet"], link[href*="fonts.googleapis.com"]');
    linkElements.forEach((linkEl) => {
      const href = linkEl.getAttribute('href') || '';
      if (isApprovedGoogleFontsUrl(href)) {
        approvedFontLinks.add(href);
      }
      linkEl.parentNode?.removeChild(linkEl);
    });

    // 2. Collect all <style> blocks from both <head> and <body>, keeping explicit
    // Aidellex typography overrides last so Heading/Body font selections always win
    const allStyles = doc.querySelectorAll('style');
    allStyles.forEach((styleEl) => {
      const isTypographyOverride = styleEl.getAttribute('data-aidellex-typography') === 'true';
      const rawStyleText = styleEl.textContent || '';
      if (rawStyleText.includes('.aidellex-iphone18-hero')) {
        styleEl.parentNode?.removeChild(styleEl);
        return;
      }
      if (rawStyleText.trim()) {
        const sanitized = sanitizeArticleCss(rawStyleText);
        sanitized.approvedFontImports.forEach((url) => approvedFontLinks.add(url));
        if (sanitized.css) {
          if (isTypographyOverride) {
            typographyStyleBlocks.push(sanitized.css);
          } else {
            styleBlocks.push(sanitized.css);
          }
        }
      }
      styleEl.parentNode?.removeChild(styleEl);
    });

    // 3. Preserve body classes & inline styles if author pasted a full HTML document
    if (doc.body) {
      // Remove any legacy/broken iPhone 18 Pro burgundy banner nodes from article DOM
      doc.body
        .querySelectorAll(
          '.aidellex-iphone18-hero, img[src*="iphone-18-pro-cutout"], img[alt*="deep burgundy titanium" i]'
        )
        .forEach((el) => el.parentNode?.removeChild(el));

      bodyClassAttr = doc.body.getAttribute('class') || '';
      const rawBodyStyle = doc.body.getAttribute('style') || '';
      if (rawBodyStyle) {
        const sanitizedInline = sanitizeArticleCss(`x{${rawBodyStyle}}`).css;
        const m = sanitizedInline.match(/^x\{([\s\S]*)\}$/);
        bodyStyleAttr = m ? m[1].trim() : '';
      }

      // 4. Sanitize body DOM tree safely while preserving HTML5 structure & CSS3 inline styles
      sanitizeDomTree(doc.body, doc);

      // 4.5. Prioritize the first two article images so opening visuals fetch & decode immediately
      const bodyImages = doc.body.querySelectorAll('img[data-aidellex-img-reveal="pending"]');
      bodyImages.forEach((imgEl, idx) => {
        if (idx < 2) {
          imgEl.setAttribute('loading', 'eager');
          if (!imgEl.getAttribute('fetchpriority')) {
            imgEl.setAttribute('fetchpriority', 'high');
          }
        }
      });

      // 5. Wrap bare <table> elements for horizontal scroll on mobile without altering their design
      const tables = doc.body.querySelectorAll('table');
      tables.forEach((table) => {
        const parent = table.parentElement;
        if (
          parent &&
          (parent.hasAttribute('data-aidellex-table-scroll') ||
            parent.classList.contains('table-responsive') ||
            parent.classList.contains('table-container') ||
            (parent.getAttribute('style') || '').includes('overflow-x'))
        ) {
          return;
        }
        const wrapper = doc.createElement('div');
        wrapper.setAttribute('data-aidellex-table-scroll', 'true');
        wrapper.setAttribute(
          'style',
          'width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch;'
        );
        table.parentNode?.insertBefore(wrapper, table);
        wrapper.appendChild(table);
      });

      // 5.5. For iPhone 18 Pro articles, non-destructively tag semantic regions while
      // preserving the existing "Introducing the Pro Experience" hero box completely untouched
      if (isIPhone18ProVariant) {
        tagIPhone18ProSemanticRegions(doc.body);
      }

      sanitizedBodyHtml = doc.body.innerHTML;
    }
  } else {
    sanitizedBodyHtml = rawHtml || '';
  }

  const authorCss = styleBlocks.join('\n\n');
  const typographyCss = typographyStyleBlocks.join('\n\n');

  // 6. Auto-detect any catalog Google Fonts referenced in author CSS, typography overrides, or inline styles
  const detectedFonts = detectCatalogFontsFromText(`${authorCss}\n${typographyCss}\n${sanitizedBodyHtml}\n${bodyStyleAttr}`);
  const ensureCatalogFont = (fontKey: string) => {
    const opt = GOOGLE_FONTS_BY_LOWER.get(fontKey);
    if (opt && !detectedFonts.some((f) => f.name === opt.name)) {
      detectedFonts.push(opt);
    }
  };
  if (isIPhone18ProVariant) {
    ensureCatalogFont('plus jakarta sans');
    ensureCatalogFont('inter');
  } else if (detectedFonts.length === 0) {
    ensureCatalogFont('inter');
  }
  const autoFontsUrl = buildGoogleFontsUrl(detectedFonts);
  if (autoFontsUrl) {
    approvedFontLinks.add(autoFontsUrl);
  }

  const fontLinkTags = Array.from(approvedFontLinks)
    .map((url) => `<link rel="stylesheet" href="${url.replace(/"/g, '&quot;')}" />`)
    .join('\n  ');

  const isDark = theme === 'dark';

  // Zero-specificity (:where) base styles backed by live Light/Dark CSS custom properties
  // so theme switching is instantaneous (0ms) while NEVER overriding author-defined CSS!
  const baseZeroSpecificityCss = `
    :root,
    html.light,
    html[data-theme="light"] {
      --aidellex-text: #1F1F1F;
      --aidellex-heading: #111827;
      --aidellex-muted: #5F6368;
      --aidellex-link: #1967D2;
      --aidellex-border: rgba(0, 0, 0, 0.12);
      --aidellex-code-bg: rgba(0, 0, 0, 0.05);
    }
    html.dark,
    html[data-theme="dark"] {
      --aidellex-text: #e4e4e7;
      --aidellex-heading: #ffffff;
      --aidellex-muted: #a1a1aa;
      --aidellex-link: #8AB4F8;
      --aidellex-border: rgba(255, 255, 255, 0.12);
      --aidellex-code-bg: rgba(255, 255, 255, 0.06);
    }
    :where(*, *::before, *::after) {
      box-sizing: border-box;
    }
    :where(html) {
      margin: 0;
      padding: 0;
      overflow-x: clip;
      -webkit-text-size-adjust: 100%;
    }
    :where(body) {
      margin: 0;
      padding: 0;
      background: transparent;
      color: var(--aidellex-text);
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 16px;
      line-height: 1.75;
      overflow-x: clip;
      overflow-wrap: break-word;
      word-wrap: break-word;
      transition: color 220ms ease, background-color 220ms ease;
    }
    :where(h1, h2, h3, h4, h5, h6) {
      color: var(--aidellex-heading);
      line-height: 1.25;
      margin-top: 1.5em;
      margin-bottom: 0.6em;
      font-weight: 700;
    }
    :where(h1:first-child, h2:first-child, h3:first-child, p:first-child, section:first-child, article:first-child, div:first-child) {
      margin-top: 0;
    }
    :where(h1) { font-size: 2rem; }
    :where(h2) { font-size: 1.5rem; }
    :where(h3) { font-size: 1.25rem; }
    :where(p) { margin-top: 0; margin-bottom: 1em; }
    :where(a) { color: var(--aidellex-link); text-decoration: underline; text-underline-offset: 3px; }
    :where(img, picture, svg, video) { max-width: 100%; height: auto; }
    :where(ul, ol) { padding-left: 1.5rem; margin-top: 0.5rem; margin-bottom: 1rem; }
    :where(li) { margin-bottom: 0.35rem; }
    :where(blockquote) {
      margin: 1.25rem 0;
      padding: 0.75rem 1.25rem;
      border-left: 3px solid var(--aidellex-link);
      color: var(--aidellex-muted);
      background: var(--aidellex-code-bg);
      border-radius: 0 12px 12px 0;
    }
    :where(pre) {
      max-width: 100%;
      overflow-x: auto;
      padding: 1rem;
      border-radius: 12px;
      background: var(--aidellex-code-bg);
      border: 1px solid var(--aidellex-border);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.875rem;
    }
    :where(code) {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.9em;
      padding: 0.15em 0.35em;
      border-radius: 6px;
      background: var(--aidellex-code-bg);
    }
    :where(pre code) { padding: 0; background: transparent; }
    :where(table) {
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0;
    }
    :where(th, td) {
      padding: 0.65rem 0.85rem;
      border: 1px solid var(--aidellex-border);
      text-align: left;
    }
    :where(th) {
      background: var(--aidellex-code-bg);
      font-weight: 600;
    }
    :where(hr) {
      border: none;
      border-top: 1px solid var(--aidellex-border);
      margin: 1.75rem 0;
    }
    :where(figure) { margin: 1.25rem 0; }
    :where(figcaption) {
      font-size: 0.85rem;
      color: var(--aidellex-muted);
      margin-top: 0.5rem;
    }
    .aidellex-article-figure {
      width: 100%;
      max-width: min(100%, 600px);
      aspect-ratio: 16 / 9;
      max-height: 338px;
      margin: 1.35rem auto;
      border-radius: 16px;
      overflow: hidden;
      background: var(--aidellex-code-bg);
      border: 1px solid var(--aidellex-border);
      display: block;
    }
    .aidellex-article-figure > img {
      width: 100%;
      height: 100%;
      max-width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: center;
      display: block;
      margin: 0;
      border: 0;
    }
    :where(details) {
      border: 1px solid var(--aidellex-border);
      border-radius: 12px;
      padding: 0.75rem 1rem;
      margin: 1rem 0;
    }
    :where(summary) { cursor: pointer; font-weight: 600; }

    /* Smooth GPU-composited reveal for article content images (zero pop-in / decode stutter) */
    img[data-aidellex-img-reveal="pending"] {
      opacity: 0 !important;
      transform: translate3d(0, 22px, 0) scale(0.985) !important;
      will-change: opacity, transform;
    }
    img[data-aidellex-img-reveal="showing"] {
      transition:
        opacity 660ms cubic-bezier(0.22, 1, 0.36, 1),
        transform 760ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      will-change: opacity, transform;
    }
    img[data-aidellex-img-reveal="showing-subtle"] {
      transition: opacity 280ms ease-out !important;
      will-change: opacity;
    }
    @media (prefers-reduced-motion: reduce) {
      img[data-aidellex-img-reveal="pending"] {
        transform: none !important;
      }
      img[data-aidellex-img-reveal="showing"] {
        transition: opacity 260ms ease-out !important;
      }
    }
    ${
      enableSectionImageButtons
        ? `.aidellex-preview-section-slot {
      display: block;
      width: 100%;
      height: 46px;
      margin: 14px 0 8px 0;
      pointer-events: none;
    }`
        : ''
    }
  `;

  // Strict CSP: blocks ALL inline/external untrusted scripts, only allows our single nonce resize observer
  const cspContent = [
    "default-src 'none'",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com data:",
    "img-src https: http: data:",
    `script-src 'nonce-${nonce}'`,
    "connect-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
  ].join('; ');

  const safeClassAttr = bodyClassAttr ? ` class="${bodyClassAttr.replace(/"/g, '&quot;')}"` : '';
  const safeStyleAttr = bodyStyleAttr ? ` style="${bodyStyleAttr.replace(/"/g, '&quot;')}"` : '';

  return `<!DOCTYPE html>
<html lang="en" class="${isDark ? 'dark' : 'light'}" data-theme="${isDark ? 'dark' : 'light'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${cspContent}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  ${fontLinkTags}
  <style data-aidellex-base="true">${baseZeroSpecificityCss}</style>
  ${authorCss ? `<style data-aidellex-author="true">${authorCss}</style>` : ''}
  ${isIPhone18ProVariant ? `<style data-aidellex-variant="iphone-18-pro">${IPHONE_18_PRO_ARTICLE_THEME_CSS}</style>` : ''}
  ${typographyCss ? `<style data-aidellex-typography="true">${typographyCss}</style>` : ''}
</head>
<body${safeClassAttr}${safeStyleAttr}>
  <div id="aidellex-article-root"${isIPhone18ProVariant ? ' data-article-theme="iphone-18-pro"' : ''} style="display:flow-root;width:100%;max-width:100%;overflow-x:clip;">${sanitizedBodyHtml}</div>
  <script nonce="${nonce}">
    (function () {
      var frameId = ${JSON.stringify(frameId)};
      var lastHeight = 0;
      var root = document.getElementById('aidellex-article-root');

      // Parent viewport coordinates mapped into this full-height iframe
      var vpSynced = false;
      var vpTop = 0;
      var vpBottom = 760;
      var vpHeight = 760;
      var evalRaf = null;

      function measureHeight() {
        var rootH = root ? Math.ceil(root.getBoundingClientRect().height) : 0;
        var rootScrollH = root ? root.scrollHeight : 0;
        var cs = document.body ? window.getComputedStyle(document.body) : null;
        var padY = cs ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) : 0;
        var next = Math.max(Math.ceil(Math.max(rootH, rootScrollH) + padY + 4), 64);
        if (Math.abs(next - lastHeight) >= 2) {
          lastHeight = next;
          try {
            window.parent.postMessage({ type: 'aidellex-article-height', frameId: frameId, height: next }, '*');
          } catch (e) {}
        }
      }

      // Smooth decode-gated & scroll-triggered image reveal controller
      var trackedImgs = [];
      var imgMeta = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

      function getMeta(img) {
        if (imgMeta) {
          var m = imgMeta.get(img);
          if (!m) {
            m = { ready: false, decoding: false, revealed: false, done: false };
            imgMeta.set(img, m);
          }
          return m;
        }
        if (!img.__aidellexRevealMeta) {
          img.__aidellexRevealMeta = { ready: false, decoding: false, revealed: false, done: false };
        }
        return img.__aidellexRevealMeta;
      }

      function finishImage(img) {
        var m = getMeta(img);
        if (m.done) return;
        m.done = true;
        m.revealed = true;
        img.style.transitionDelay = '';
        img.setAttribute('data-aidellex-img-reveal', 'done');
      }

      function revealImage(img, delayMs) {
        var m = getMeta(img);
        if (m.revealed || m.done) return;
        m.revealed = true;

        var rect = img.getBoundingClientRect();
        var isTiny =
          (rect.width > 0 && rect.width <= 44 && rect.height > 0 && rect.height <= 44) ||
          (img.naturalWidth > 0 && img.naturalWidth <= 44 && img.naturalHeight <= 44);

        // Ensure browser has committed the pending transform/opacity frame before transitioning
        window.requestAnimationFrame(function () {
          if (m.done) return;
          if (!isTiny && delayMs > 0) {
            img.style.transitionDelay = delayMs + 'ms';
          }
          img.setAttribute('data-aidellex-img-reveal', isTiny ? 'showing-subtle' : 'showing');

          var onEnd = function (ev) {
            if (ev && ev.propertyName && ev.propertyName !== 'opacity') return;
            img.removeEventListener('transitionend', onEnd);
            finishImage(img);
          };
          img.addEventListener('transitionend', onEnd);
          window.setTimeout(function () {
            img.removeEventListener('transitionend', onEnd);
            finishImage(img);
          }, (isTiny ? 340 : 860) + delayMs);
        });
      }

      function scheduleEvaluate() {
        if (evalRaf !== null) return;
        evalRaf = window.requestAnimationFrame(function () {
          evalRaf = null;
          evaluateImages();
        });
      }

      function markImageDecoded(img) {
        var m = getMeta(img);
        if (m.ready || m.decoding || m.done) return;
        m.decoding = true;

        var onDecoded = function () {
          if (m.ready) return;
          m.ready = true;
          m.decoding = false;
          measureHeight();
          // Wait one animation frame after GPU texture decode before revealing
          window.requestAnimationFrame(scheduleEvaluate);
        };

        if (typeof img.decode === 'function') {
          var settled = false;
          var doneOnce = function () {
            if (settled) return;
            settled = true;
            onDecoded();
          };
          var safetyTimer = window.setTimeout(doneOnce, 350);
          try {
            img.decode().then(
              function () {
                window.clearTimeout(safetyTimer);
                doneOnce();
              },
              function () {
                window.clearTimeout(safetyTimer);
                doneOnce();
              }
            );
          } catch (e) {
            window.clearTimeout(safetyTimer);
            doneOnce();
          }
        } else {
          onDecoded();
        }
      }

      function evaluateImages() {
        if (!vpSynced) return;
        var revealMargin = Math.min(44, Math.round(vpHeight * 0.055));
        var prefetchAhead = Math.max(700, Math.round(vpHeight * 0.9));
        var batchIndex = 0;

        for (var i = 0; i < trackedImgs.length; i++) {
          var img = trackedImgs[i];
          var m = getMeta(img);
          if (m.revealed || m.done) continue;

          // Skip elements currently hidden inside display:none containers (e.g. closed <details>)
          if (img.offsetParent === null) {
            var pos = window.getComputedStyle(img).position;
            if (pos !== 'fixed') continue;
          }

          var rect = img.getBoundingClientRect();

          // Pre-fetch upcoming images smoothly before they enter the reader's viewport
          if (rect.top <= vpBottom + prefetchAhead && img.getAttribute('loading') === 'lazy') {
            img.setAttribute('loading', 'eager');
            try { img.loading = 'eager'; } catch (e) {}
          }

          // If image already finished downloading before we checked, trigger off-thread decode
          if (!m.ready && !m.decoding && img.complete && img.naturalWidth > 0) {
            markImageDecoded(img);
            continue;
          }

          if (!m.ready) continue;

          // Already scrolled past above the current viewport -> reveal immediately with no delay
          if (rect.bottom < vpTop) {
            revealImage(img, 0);
            continue;
          }

          // Entering or inside the visible parent viewport -> smooth staggered reveal
          if (rect.top <= vpBottom - revealMargin && rect.bottom >= vpTop - 120) {
            var stagger = Math.min(batchIndex * 75, 225);
            batchIndex++;
            revealImage(img, stagger);
          }
        }
      }

      function initImages() {
        var imgs = document.querySelectorAll('img');
        for (var i = 0; i < imgs.length; i++) {
          (function (img) {
            img.addEventListener('load', function () {
              measureHeight();
              markImageDecoded(img);
            });
            img.addEventListener('error', function () {
              measureHeight();
              finishImage(img);
            });

            if (img.getAttribute('data-aidellex-img-reveal') !== 'pending') return;
            trackedImgs.push(img);

            if (img.complete && img.naturalWidth > 0) {
              markImageDecoded(img);
            }
          })(imgs[i]);
        }
        scheduleEvaluate();
      }

      window.addEventListener('message', function (ev) {
        var d = ev && ev.data;
        if (!d || typeof d !== 'object' || d.frameId !== frameId) return;

        if (d.type === 'aidellex-theme-change') {
          var nextTheme = d.theme === 'dark' ? 'dark' : 'light';
          document.documentElement.className = nextTheme;
          document.documentElement.setAttribute('data-theme', nextTheme);
          measureHeight();
          return;
        }

        if (d.type === 'aidellex-viewport-sync') {
          vpSynced = true;
          if (typeof d.visibleTop === 'number' && isFinite(d.visibleTop)) vpTop = d.visibleTop;
          if (typeof d.visibleBottom === 'number' && isFinite(d.visibleBottom)) vpBottom = d.visibleBottom;
          if (typeof d.viewportHeight === 'number' && isFinite(d.viewportHeight) && d.viewportHeight > 0) {
            vpHeight = d.viewportHeight;
          }
          scheduleEvaluate();
        }
      });

      var enableSectionButtons = ${JSON.stringify(Boolean(enableSectionImageButtons))};
      var sectionSlotEls = [];
      var lastSectionsKey = '';

      function initSectionSlots() {
        if (!enableSectionButtons || !root) return;
        sectionSlotEls = [];
        var matched = root.querySelectorAll('.aidellex-section[data-aidellex-section], [data-aidellex-section]');
        for (var s = 0; s < matched.length; s++) {
          var sec = matched[s];
          var attrName = (sec.getAttribute('data-aidellex-section') || '').trim();
          var headingEl = sec.querySelector('h1, h2, h3, h4, h5, h6');
          var headingText = headingEl ? (headingEl.textContent || '').trim() : '';
          var secName = attrName || headingText || ('Section ' + (s + 1));

          var prev = sec.previousElementSibling;
          var slotEl = prev && prev.classList && prev.classList.contains('aidellex-preview-section-slot')
            ? prev
            : null;
          if (!slotEl && sec.parentNode) {
            slotEl = document.createElement('div');
            slotEl.className = 'aidellex-preview-section-slot';
            slotEl.setAttribute('aria-hidden', 'true');
            sec.parentNode.insertBefore(slotEl, sec);
          }
          if (slotEl) {
            slotEl.setAttribute('data-aidellex-slot-index', String(s));
            slotEl.setAttribute('data-aidellex-slot-name', secName);
            sectionSlotEls.push({ el: slotEl, index: s, name: secName });
          }
        }
      }

      function measureSections() {
        if (!enableSectionButtons) return;
        var out = [];
        var parts = [];
        for (var s = 0; s < sectionSlotEls.length; s++) {
          var item = sectionSlotEls[s];
          if (!item.el || !document.body.contains(item.el)) continue;
          var r = item.el.getBoundingClientRect();
          var topPx = Math.round(r.top);
          var leftPx = Math.round(r.left);
          var widthPx = Math.round(r.width);
          out.push({
            index: item.index,
            name: item.name,
            top: topPx,
            left: leftPx,
            width: widthPx
          });
          parts.push(item.index + ':' + topPx + ':' + leftPx + ':' + widthPx);
        }
        var key = parts.join('|');
        if (key !== lastSectionsKey) {
          lastSectionsKey = key;
          try {
            window.parent.postMessage({
              type: 'aidellex-preview-sections',
              frameId: frameId,
              sections: out
            }, '*');
          } catch (e) {}
        }
      }

      function measureAll() {
        measureHeight();
        measureSections();
      }

      initSectionSlots();
      measureAll();
      initImages();
      try {
        window.parent.postMessage({ type: 'aidellex-viewport-request', frameId: frameId }, '*');
      } catch (e) {}
      // Standalone safety fallback in case parent viewport sync is unavailable
      window.setTimeout(function () {
        if (!vpSynced) {
          vpSynced = true;
          scheduleEvaluate();
        }
      }, 220);
      window.addEventListener('load', function () {
        measureAll();
        scheduleEvaluate();
      });
      window.addEventListener('resize', function () {
        measureAll();
        scheduleEvaluate();
      });

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          measureAll();
          scheduleEvaluate();
        }).catch(function () {});
      }

      if (typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(function () {
          measureAll();
          scheduleEvaluate();
        });
        if (root) ro.observe(root);
        if (document.body) ro.observe(document.body);
      }

      if (typeof MutationObserver !== 'undefined' && root) {
        var mo = new MutationObserver(function (mutations) {
          var onlyInternalAttr = true;
          for (var k = 0; k < mutations.length; k++) {
            var mut = mutations[k];
            var isImgRevealMut =
              mut.type === 'attributes' &&
              (mut.attributeName === 'data-aidellex-img-reveal' || mut.attributeName === 'style') &&
              mut.target &&
              mut.target.tagName === 'IMG';
            var isSlotNodeMut =
              mut.type === 'childList' &&
              ((mut.addedNodes && mut.addedNodes.length === 1 && mut.addedNodes[0].nodeType === 1 && mut.addedNodes[0].classList && mut.addedNodes[0].classList.contains('aidellex-preview-section-slot')) ||
               (mut.removedNodes && mut.removedNodes.length === 1 && mut.removedNodes[0].nodeType === 1 && mut.removedNodes[0].classList && mut.removedNodes[0].classList.contains('aidellex-preview-section-slot')));
            if (!isImgRevealMut && !isSlotNodeMut) {
              onlyInternalAttr = false;
              break;
            }
          }
          if (!onlyInternalAttr) {
            measureAll();
            scheduleEvaluate();
          }
        });
        mo.observe(root, { childList: true, subtree: true, attributes: true });
      }

      var details = document.querySelectorAll('details');
      for (var j = 0; j < details.length; j++) {
        details[j].addEventListener('toggle', function () {
          measureAll();
          window.requestAnimationFrame(scheduleEvaluate);
        });
      }

      setTimeout(function () {
        measureAll();
        scheduleEvaluate();
      }, 150);
      setTimeout(function () {
        measureAll();
        scheduleEvaluate();
      }, 600);
    })();
  </script>
</body>
</html>`;
}
