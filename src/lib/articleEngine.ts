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
import {
  compileArticleScriptBlock,
  CompiledScriptResult,
  decodeScriptTagContent,
  encodeScriptTagContent,
  isReactOrJsxCode,
  looksLikeStandaloneReactModule,
} from './articleCodeCompiler';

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
  source: 'html' | 'css' | 'js' | 'jsx' | 'security';
  message: string;
  line?: number;
}

export interface ArticleValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  detectedFonts: string[];
  hasCustomCss: boolean;
  hasCustomJs?: boolean;
  isReactArticle?: boolean;
}

export interface ExtractedEditorParts {
  html: string;
  css: string;
  js: string;
  sectionImages: Record<string, string[]>;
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
  // Interactive HTML5 UI elements & media
  'details', 'summary', 'meter', 'progress',
  'button', 'input', 'select', 'option', 'optgroup', 'textarea', 'label', 'form', 'fieldset', 'legend', 'output', 'datalist',
  'canvas', 'video', 'audio', 'track', 'dialog',
  // Safe static SVG primitives (for icons/diagrams inside AI articles)
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'defs',
  'lineargradient', 'radialgradient', 'stop', 'title', 'desc', 'text', 'tspan', 'clippath', 'mask',
]);

const STRIP_ENTIRE_TAGS = new Set([
  'iframe', 'object', 'embed', 'applet', 'base', 'meta', 'link', 'title',
  'noscript', 'foreignobject',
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

  // Remove standard @charset declarations cleanly (valid CSS, never a security warning)
  css = css.replace(/@charset\s+[^;]+;/gi, '');

  // Neutralize genuinely unsafe CSS constructs outside comments and non-url quoted strings
  // (avoids false positives on scroll-behavior, overscroll-behavior, custom properties, comments, and content strings)
  css = css.replace(
    /\/\*[\s\S]*?\*\/|url\(\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\s*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(^|[;{]\s*)(?:behavior|-moz-binding)\s*:|(^|[\s:;,(])expression\s*\(/gi,
    (token, urlInner, propPrefix, exprPrefix) => {
      // Preserve CSS comments untouched
      if (token.startsWith('/*')) return token;

      // Validate url(...) values (allow https/http/relative/#anchors/safe image data URIs including static SVG icons/patterns)
      if (/^url\(/i.test(token)) {
        const cleaned = (urlInner || '').trim().replace(/^['"]|['"]$/g, '');
        const compact = cleaned.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();

        if (
          compact.startsWith('javascript:') ||
          compact.startsWith('vbscript:') ||
          compact.startsWith('file:') ||
          compact.startsWith('data:text/') ||
          compact.startsWith('data:application/')
        ) {
          sanitizedDangerCount++;
          return 'url("")';
        }

        if (compact.startsWith('data:image/svg')) {
          let decoded = cleaned;
          try {
            decoded = decodeURIComponent(cleaned);
          } catch {
            decoded = cleaned;
          }
          if (
            /<script\b|<foreignobject\b|\bjavascript:|(?:\s|\/)on[a-z]+\s*=/i.test(decoded)
          ) {
            sanitizedDangerCount++;
            return 'url("")';
          }
        }

        return token;
      }

      // Preserve quoted CSS strings (e.g. content: "...", font-family: "...") untouched
      if (token.startsWith('"') || token.startsWith("'")) return token;

      // Genuine standalone legacy IE `behavior:` or `-moz-binding:` declaration
      if (propPrefix !== undefined) {
        sanitizedDangerCount++;
        return `${propPrefix}/* removed */`;
      }

      // Genuine legacy IE `expression(` call
      if (exprPrefix !== undefined) {
        sanitizedDangerCount++;
        return `${exprPrefix}/* removed */(`;
      }

      return token;
    }
  );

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
 * Combines HTML, Custom CSS, Custom JS/JSX, Section Images, and optional Typography overrides
 * into a single Supabase-compatible content string without altering database schema.
 */
export function composeArticleContent(
  html: string,
  customCss: string,
  typography: ArticleTypographySettings,
  customJs: string = '',
  sectionImages: Record<string, string[]> = {}
): string {
  const cleanHtml = stripLegacyIPhone18ProHeroMarkup(html || '');
  const cleanCss = (customCss || '').trim();
  const cleanJs = (customJs || '').trim();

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

  const normalizedSectionImages: Record<string, string[]> = {};
  if (sectionImages && typeof sectionImages === 'object') {
    for (const [k, urls] of Object.entries(sectionImages)) {
      if (Array.isArray(urls) && urls.length > 0) {
        normalizedSectionImages[k] = urls.filter((u) => typeof u === 'string' && u.trim().length > 0);
      }
    }
  }
  if (Object.keys(normalizedSectionImages).length > 0) {
    parts.push(
      `<script type="application/json" data-aidellex-section-images="true">\n${JSON.stringify(normalizedSectionImages).replace(/</g, '\\u003c')}\n</script>`
    );
  }

  if (cleanJs) {
    const lang = isReactOrJsxCode(cleanJs) ? 'jsx' : 'js';
    parts.push(
      `<script type="text/aidellex-code" data-aidellex-custom-js="true" data-aidellex-lang="${lang}">\n${encodeScriptTagContent(cleanJs)}\n</script>`
    );
  }

  return parts.join('\n\n');
}

/**
 * Extracts separate HTML, Custom CSS, Custom JS/React, Section Images, and Typography settings
 * from stored article.content when opening an article in the Admin Editor.
 */
export function extractEditorParts(storedContent: string): ExtractedEditorParts {
  const result: ExtractedEditorParts = {
    html: storedContent || '',
    css: '',
    js: '',
    sectionImages: {},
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

  // 3. Extract Aidellex dynamic section images map
  working = working.replace(
    /<script\b[^>]*data-aidellex-section-images="true"[^>]*>([\s\S]*?)<\/script>\s*/gi,
    (_full, innerJson: string) => {
      try {
        const parsed = JSON.parse((innerJson || '').trim());
        if (parsed && typeof parsed === 'object') {
          result.sectionImages = parsed;
        }
      } catch {
        // Ignore malformed section image metadata safely
      }
      return '';
    }
  );

  // 4. Extract Aidellex custom JS / React JSX code block
  const extractedJsBlocks: string[] = [];
  working = working.replace(
    /<script\b[^>]*data-aidellex-custom-js="true"[^>]*>([\s\S]*?)<\/script>\s*/gi,
    (_full, innerJs: string) => {
      const decoded = decodeScriptTagContent(innerJs || '').trim();
      if (decoded) {
        extractedJsBlocks.push(decoded);
      }
      return '';
    }
  );

  result.css = extractedCssBlocks.join('\n\n');
  result.js = extractedJsBlocks.join('\n\n');
  result.html = stripLegacyIPhone18ProHeroMarkup(working);
  return result;
}

export interface DetectedCodeLanguages {
  hasHtml: boolean;
  hasCss: boolean;
  hasJs: boolean;
  hasReactJsx: boolean;
  labels: string[];
}

/**
 * Separates `<style>` and Google Font `<link>` tags from standalone React/JSX code pasted in one unified box.
 */
export function splitMixedStyleAndReact(rawSource: string): {
  isMixedOrStandaloneReact: boolean;
  reactCode: string;
  extractedStyleBlocks: string[];
  extractedFontUrls: string[];
} {
  const source = rawSource || '';
  if (!source.trim()) {
    return { isMixedOrStandaloneReact: false, reactCode: '', extractedStyleBlocks: [], extractedFontUrls: [] };
  }
  if (/<!doctype|<html\b|<head\b|<body\b|<script\b/i.test(source)) {
    return { isMixedOrStandaloneReact: false, reactCode: '', extractedStyleBlocks: [], extractedFontUrls: [] };
  }

  const extractedStyleBlocks: string[] = [];
  const extractedFontUrls: string[] = [];
  let stripped = source.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, cssBody: string) => {
    if (cssBody && cssBody.trim()) extractedStyleBlocks.push(cssBody.trim());
    return '\n';
  });
  stripped = stripped.replace(/<link\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi, (full, href: string) => {
    if (isApprovedGoogleFontsUrl(href)) {
      extractedFontUrls.push(href);
      return '\n';
    }
    return full;
  });

  const cleanRest = stripped.trim();
  if (cleanRest && looksLikeStandaloneReactModule(cleanRest)) {
    return {
      isMixedOrStandaloneReact: true,
      reactCode: cleanRest,
      extractedStyleBlocks,
      extractedFontUrls,
    };
  }

  return { isMixedOrStandaloneReact: false, reactCode: '', extractedStyleBlocks: [], extractedFontUrls: [] };
}

/**
 * Automatically detects which coding languages (HTML5, CSS3, JavaScript, React/JSX) exist in unified article code.
 */
export function detectCodeLanguages(
  rawCode: string,
  extraCss: string = '',
  extraJs: string = ''
): DetectedCodeLanguages {
  const code = rawCode || '';
  const combined = `${code}\n${extraCss}\n${extraJs}`;
  const mixed = splitMixedStyleAndReact(code);
  const pre = extractEditorParts(code);
  const effectiveHtml = pre.html || '';
  const effectiveCss = [pre.css, extraCss].filter(Boolean).join('\n');
  const effectiveJs = [pre.js, extraJs].filter(Boolean).join('\n');

  const inlineScriptMatches = Array.from(effectiveHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
  const hasInlineScript = inlineScriptMatches.some((m) => {
    const t = (m[1] || '').toLowerCase();
    return !t.includes('ld+json') && !t.includes('application/json') && (m[2] || '').trim().length > 0;
  });
  const hasInlineHandlers = /\bon[a-z]+\s*=/i.test(effectiveHtml);

  const hasReactJsx =
    mixed.isMixedOrStandaloneReact ||
    looksLikeStandaloneReactModule(effectiveHtml) ||
    isReactOrJsxCode(effectiveJs) ||
    inlineScriptMatches.some((m) => {
      const t = (m[1] || '').toLowerCase();
      return t.includes('babel') || t.includes('jsx') || t.includes('tsx') || isReactOrJsxCode(m[2] || '');
    });

  const hasJs =
    hasReactJsx ||
    hasInlineScript ||
    hasInlineHandlers ||
    effectiveJs.trim().length > 0;

  const hasCss =
    effectiveCss.trim().length > 0 ||
    /<style\b[^>]*>[\s\S]*?<\/style>/i.test(combined) ||
    /\bstyle\s*=\s*["'][^"']+["']/i.test(effectiveHtml);

  const nonCodeHtml = effectiveHtml
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .trim();
  const hasHtml =
    (!mixed.isMixedOrStandaloneReact && /<[a-z][a-z0-9-]*\b/i.test(nonCodeHtml)) ||
    /<!doctype|<html\b|<body\b/i.test(effectiveHtml);

  const labels: string[] = [];
  if (hasHtml) labels.push('HTML');
  if (hasCss) labels.push('CSS');
  if (hasReactJsx) labels.push('React / JSX');
  else if (hasJs) labels.push('JavaScript');

  return { hasHtml, hasCss, hasJs, hasReactJsx, labels };
}

/**
 * Checks whether an article requires the bundled local React 19 + Lucide runtime.
 */
export function doesArticleUseReactRuntime(rawHtml: string, customJs: string = ''): boolean {
  const pre = extractEditorParts(rawHtml || '');
  const html = pre.html || '';
  const js = [pre.js, customJs].filter(Boolean).join('\n');
  if (splitMixedStyleAndReact(html).isMixedOrStandaloneReact) return true;
  if (looksLikeStandaloneReactModule(html)) return true;
  if (js && isReactOrJsxCode(js)) return true;

  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi);
  for (const m of scripts) {
    const attrs = (m[1] || '').toLowerCase();
    if (attrs.includes('babel') || attrs.includes('jsx') || attrs.includes('tsx')) return true;
    if (isReactOrJsxCode(m[2] || '')) return true;
  }
  return false;
}

export interface DetectedArticleSection {
  index: number;
  name: string;
}

/**
 * Detects major article sections marked with `data-aidellex-section` or `.aidellex-section`
 * (supporting both HTML `class="..."` and JSX `className="..."`), falling back cleanly to `<section>`, `<h2>`, or `<h3>`.
 */
export function detectArticleSections(rawSource: string): DetectedArticleSection[] {
  if (!rawSource || !rawSource.trim()) return [];

  if (typeof DOMParser !== 'undefined' && !looksLikeStandaloneReactModule(rawSource)) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawSource, 'text/html');
      const primary = doc.body.querySelectorAll('.aidellex-section[data-aidellex-section], [data-aidellex-section], .aidellex-section');
      const candidates =
        primary.length > 0
          ? Array.from(primary)
          : (() => {
              const sections = Array.from(doc.body.querySelectorAll('section')).filter(
                (el) => !el.parentElement?.closest('section')
              );
              if (sections.length > 0) return sections;
              const h2s = Array.from(doc.body.querySelectorAll('h2')).slice(0, 12);
              if (h2s.length > 0) return h2s;
              return Array.from(doc.body.querySelectorAll('h3')).slice(0, 12);
            })();

      return candidates.map((el, idx) => {
        const attrName = (el.getAttribute('data-aidellex-section') || '').trim();
        const headingText = (
          el.matches('h1, h2, h3, h4, h5, h6')
            ? el.textContent
            : el.querySelector('h1, h2, h3, h4, h5, h6')?.textContent || ''
        ).trim();
        return {
          index: idx,
          name: attrName || headingText || `Section ${idx + 1}`,
        };
      });
    } catch {
      // Fallback to regex scan below
    }
  }

  const sections: DetectedArticleSection[] = [];
  const primaryRegex =
    /<([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*(?:\bdata-aidellex-section\s*=\s*(?:"([^"]*)"|'([^']*)'|\{["']([^"']*)["']\}|([^\s>]+))|\b(?:class|className)\s*=\s*(?:"[^"]*\baidellex-section\b[^"]*"|'[^']*\baidellex-section\b[^']*'))[^>]*>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = primaryRegex.exec(rawSource)) !== null) {
    if (match[0].trimEnd().endsWith('/>')) continue;
    const rawName = (match[2] ?? match[3] ?? match[4] ?? match[5] ?? '').trim();
    sections.push({
      index: idx,
      name: rawName || `Section ${idx + 1}`,
    });
    idx++;
  }
  if (sections.length > 0) return sections;

  const fallbackTiers: Array<{ regex: RegExp; isHeading: boolean }> = [
    { regex: /<(section)\b[^>]*>/gi, isHeading: false },
    { regex: /<(h2)\b[^>]*>([\s\S]*?)<\/h2\s*>/gi, isHeading: true },
    { regex: /<(h3)\b[^>]*>([\s\S]*?)<\/h3\s*>/gi, isHeading: true },
  ];

  for (const tier of fallbackTiers) {
    let m: RegExpExecArray | null;
    let tierIdx = 0;
    while ((m = tier.regex.exec(rawSource)) !== null) {
      if (tierIdx >= 12) break;
      let label = '';
      if (tier.isHeading) {
        label = (m[2] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      } else {
        const after = rawSource.slice(m.index + m[0].length, m.index + m[0].length + 400);
        const hMatch = after.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]\s*>/i);
        if (hMatch) {
          label = hMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        }
      }
      sections.push({
        index: tierIdx,
        name: label || `Section ${tierIdx + 1}`,
      });
      tierIdx++;
    }
    if (sections.length > 0) return sections;
  }

  return sections;
}

function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchingClosingTagIndex(
  source: string,
  tagName: string,
  openEndIdx: number
): number {
  let sectionEndIdx = source.length;
  const tagScanner = new RegExp(`<(\\/)?${escapeRegExpLiteral(tagName)}\\b[^>]*>`, 'gi');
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
  return sectionEndIdx;
}

/**
 * Inserts a `<figure>` HTML or JSX block immediately below the exact selected section's heading
 * (supporting `data-aidellex-section`, `.aidellex-section`, `className="aidellex-section"`, fallback `<section>`,
 * and fallback `<h2>`), preserving cursor position and all other sections untouched.
 */
export function insertFigureIntoSectionHtml(
  rawSource: string,
  sectionIndex: number,
  figureMarkup: string,
  expectedSectionName?: string
): { html: string; inserted: boolean; sectionName: string } {
  const source = rawSource || '';
  if (!source || sectionIndex < 0) {
    return { html: source, inserted: false, sectionName: '' };
  }

  type MatchedOpenTag = {
    index: number;
    length: number;
    tagName: string;
    name: string;
    isHeadingOnly: boolean;
  };

  const collectMatches = (regex: RegExp, isHeadingOnly: boolean): MatchedOpenTag[] => {
    const list: MatchedOpenTag[] = [];
    let m: RegExpExecArray | null;
    while ((m = regex.exec(source)) !== null) {
      // Skip self-closing JSX tags like <Section data-aidellex-section="Intro" />
      if (!isHeadingOnly && m[0].trimEnd().endsWith('/>')) continue;
      const attrName = (m[2] ?? m[3] ?? m[4] ?? m[5] ?? '').trim();
      list.push({
        index: m.index,
        length: m[0].length,
        tagName: (m[1] || 'section').toLowerCase(),
        name: attrName,
        isHeadingOnly,
      });
    }
    return list;
  };

  // Tier 1: Explicit [data-aidellex-section] or .aidellex-section (class or className)
  const primaryRegex =
    /<([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*(?:\bdata-aidellex-section\s*=\s*(?:"([^"]*)"|'([^']*)'|\{["']([^"']*)["']\}|([^\s>]+))|\b(?:class|className)\s*=\s*(?:"[^"]*\baidellex-section\b[^"]*"|'[^']*\baidellex-section\b[^']*'))[^>]*>/gi;
  let matches = collectMatches(primaryRegex, false);

  // Tier 2: Top-level <section> wrappers only (skip nested <section> tags to match getOrderedSections)
  if (matches.length === 0) {
    const sectionTagRegex = /<(\/)?(section)\b[^>]*>/gi;
    let secDepth = 0;
    let sm: RegExpExecArray | null;
    while ((sm = sectionTagRegex.exec(source)) !== null) {
      const isClose = Boolean(sm[1]);
      const isSelfClose = sm[0].trimEnd().endsWith('/>');
      if (isSelfClose) continue;
      if (isClose) {
        if (secDepth > 0) secDepth--;
      } else {
        if (secDepth === 0) {
          matches.push({
            index: sm.index,
            length: sm[0].length,
            tagName: 'section',
            name: '',
            isHeadingOnly: false,
          });
        }
        secDepth++;
      }
    }
  }

  // Tier 3: Top-level <h2> headings (skip nav/footer/button and cap at 12 to match getOrderedSections)
  if (matches.length === 0) {
    const h2TagRegex = /<(h2)\b[^>]*>/gi;
    matches = collectMatches(h2TagRegex, true)
      .filter((item) => {
        const before = source.slice(0, item.index);
        const openBlocked = (before.match(/<(nav|footer|button)\b[^>]*>/gi) || []).length;
        const closeBlocked = (before.match(/<\/(nav|footer|button)\s*>/gi) || []).length;
        return openBlocked <= closeBlocked;
      })
      .slice(0, 12);
  }

  // Tier 4: Top-level <h3> headings (skip nav/footer/button and cap at 12 to match getOrderedSections)
  if (matches.length === 0) {
    const h3TagRegex = /<(h3)\b[^>]*>/gi;
    matches = collectMatches(h3TagRegex, true)
      .filter((item) => {
        const before = source.slice(0, item.index);
        const openBlocked = (before.match(/<(nav|footer|button)\b[^>]*>/gi) || []).length;
        const closeBlocked = (before.match(/<\/(nav|footer|button)\s*>/gi) || []).length;
        return openBlocked <= closeBlocked;
      })
      .slice(0, 12);
  }

  if (matches.length === 0) {
    return { html: source, inserted: false, sectionName: '' };
  }

  // Prefer exact section name match when available (handles conditionally rendered sections cleanly)
  let targetMatch: MatchedOpenTag | undefined;
  const cleanExpected = (expectedSectionName || '').trim().toLowerCase();
  if (cleanExpected) {
    targetMatch = matches.find((m) => m.name.toLowerCase() === cleanExpected);
    if (!targetMatch) {
      // Also check inner heading text inside each candidate section
      targetMatch = matches.find((m) => {
        const start = m.index + m.length;
        const end = m.isHeadingOnly
          ? source.indexOf(`</${m.tagName}`, start)
          : findMatchingClosingTagIndex(source, m.tagName, start);
        const snippet = source.slice(start, end > start ? Math.min(end, start + 600) : start + 600);
        const plain = snippet.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
        return plain === cleanExpected || plain.startsWith(cleanExpected);
      });
    }
  }

  if (!targetMatch && sectionIndex < matches.length) {
    targetMatch = matches[sectionIndex];
  }

  if (!targetMatch) {
    return { html: source, inserted: false, sectionName: '' };
  }

  const resolvedName = targetMatch.name || expectedSectionName || `Section ${sectionIndex + 1}`;
  const openEndIdx = targetMatch.index + targetMatch.length;

  const advancePastTrailingDecorations = (slice: string): number => {
    let offset = 0;
    while (offset < slice.length) {
      const rest = slice.slice(offset);
      const wsOrComment = rest.match(/^(?:\s+|<!--[\s\S]*?-->)+/);
      if (wsOrComment) {
        offset += wsOrComment[0].length;
        continue;
      }
      const hrMatch = rest.match(/^<hr\b[^>]*\/?>/i);
      if (hrMatch) {
        offset += hrMatch[0].length;
        continue;
      }
      break;
    }
    return offset;
  };

  if (targetMatch.isHeadingOnly) {
    const closeMatch = new RegExp(`<\\/${escapeRegExpLiteral(targetMatch.tagName)}\\s*>`, 'i').exec(
      source.slice(openEndIdx)
    );
    if (!closeMatch) {
      return { html: source, inserted: false, sectionName: '' };
    }
    let insertAbsPos = openEndIdx + closeMatch.index + closeMatch[0].length;
    insertAbsPos += advancePastTrailingDecorations(source.slice(insertAbsPos));
    const afterHeading = source.slice(insertAbsPos);
    const existingFigMatch = afterHeading.match(
      /^(\s*<figure\b[^>]*(?:class|className)\s*=\s*["'][^"']*aidellex-article-figure[^"']*["'][^>]*>[\s\S]*?<\/figure>)+/i
    );
    if (existingFigMatch) {
      insertAbsPos += existingFigMatch[0].length;
    }

    const beforeTarget = source.slice(0, insertAbsPos);
    const afterTarget = source.slice(insertAbsPos);
    const prefix = beforeTarget.endsWith('\n') ? '' : '\n';
    const suffix = afterTarget.startsWith('\n') ? '' : '\n';
    return {
      html: `${beforeTarget}${prefix}${figureMarkup}${suffix}${afterTarget}`,
      inserted: true,
      sectionName: resolvedName,
    };
  }

  const sectionEndIdx = findMatchingClosingTagIndex(source, targetMatch.tagName, openEndIdx);
  const sectionInner = source.slice(openEndIdx, sectionEndIdx);

  // Match the indentation of content inside this section
  const indentMatch = sectionInner.match(/\n([ \t]+)<\S/);
  const baseIndent = indentMatch ? indentMatch[1] : '  ';
  const indentedFigure = figureMarkup
    .split('\n')
    .map((line) => `${baseIndent}${line}`)
    .join('\n');

  // ONLY match a leading outer section heading (`<h1>` or `<h2>`), never nested `<h3>`–`<h6>`
  // or headings appearing after body content (<p>, <table>, <ul>, <ol>, etc.).
  // When `data-aidellex-section` is on an inner content `<div>`, no leading h1/h2 exists,
  // so relativeInsertPos stays 0 (immediately below the outer heading & decorative line).
  let relativeInsertPos = 0;
  let scanOffset = 0;
  let insideLeadingHeader = false;

  while (scanOffset < sectionInner.length) {
    const rest = sectionInner.slice(scanOffset);
    const wsOrComment = rest.match(/^(?:\s+|<!--[\s\S]*?-->)+/);
    if (wsOrComment) {
      scanOffset += wsOrComment[0].length;
      continue;
    }
    const upperHr = rest.match(/^<hr\b[^>]*\/?>/i);
    if (upperHr) {
      scanOffset += upperHr[0].length;
      continue;
    }
    const headerOpen = rest.match(/^<header\b[^>]*>/i);
    if (headerOpen && !insideLeadingHeader) {
      insideLeadingHeader = true;
      scanOffset += headerOpen[0].length;
      continue;
    }
    const titleOpen = rest.match(/^<(h[12])\b[^>]*>/i);
    if (titleOpen) {
      const titleTag = titleOpen[1].toLowerCase();
      const afterTitleOpen = scanOffset + titleOpen[0].length;
      const titleClose = new RegExp(`<\\/${titleTag}\\s*>`, 'i').exec(sectionInner.slice(afterTitleOpen));
      if (titleClose) {
        relativeInsertPos = afterTitleOpen + titleClose.index + titleClose[0].length;
        if (insideLeadingHeader) {
          const headerCloseMatch = /^(\s*<\/header\s*>)/i.exec(sectionInner.slice(relativeInsertPos));
          if (headerCloseMatch) {
            relativeInsertPos += headerCloseMatch[1].length;
          }
        }
        relativeInsertPos += advancePastTrailingDecorations(sectionInner.slice(relativeInsertPos));
      }
      break;
    }
    // Any other leading element (e.g., <p>, <h3>, <table>, <div>) means this container holds body content
    break;
  }

  // If images were already added right below this heading (or start of content div), append after them
  const afterAnchorSlice = sectionInner.slice(relativeInsertPos);
  const consecutiveFigures = afterAnchorSlice.match(
    /^(\s*<figure\b[^>]*(?:class|className)\s*=\s*["'][^"']*aidellex-article-figure[^"']*["'][^>]*>[\s\S]*?<\/figure>)+/i
  );
  if (consecutiveFigures) {
    relativeInsertPos += consecutiveFigures[0].length;
  }

  const beforeTarget = source.slice(0, openEndIdx + relativeInsertPos);
  const afterTarget = source.slice(openEndIdx + relativeInsertPos);
  const prefix = beforeTarget.endsWith('\n') ? '' : '\n';
  const suffix = afterTarget.startsWith('\n') ? '' : '\n';

  return {
    html: `${beforeTarget}${prefix}${indentedFigure}${suffix}${afterTarget}`,
    inserted: true,
    sectionName: resolvedName,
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
 * Validates HTML5 structure, CSS3 syntax, JavaScript/JSX syntax, and security hygiene
 * for clear editor error reporting.
 */
export function validateArticleContent(
  rawHtml: string,
  rawCss: string = '',
  rawJs: string = ''
): ArticleValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const html = rawHtml || '';
  const css = rawCss || '';
  const js = rawJs || '';

  if (!html.trim() && !js.trim()) {
    warnings.push({
      severity: 'warning',
      source: 'html',
      message: 'Article content is empty.',
    });
  }

  const mixedStyleReact = splitMixedStyleAndReact(html);
  const standaloneReactInHtml = mixedStyleReact.isMixedOrStandaloneReact || looksLikeStandaloneReactModule(html);

  // 1. Check URL hygiene in HTML
  if (!standaloneReactInHtml && /(?:href|src|action|formaction)\s*=\s*['"]\s*javascript:/i.test(html)) {
    errors.push({
      severity: 'error',
      source: 'security',
      message: 'Blocked unsafe javascript: URL detected in href, src, or action attribute.',
    });
  }

  // 2. Check HTML tag balance OR compile if standalone/mixed JSX/React was pasted
  if (standaloneReactInHtml) {
    const reactToValidate = mixedStyleReact.isMixedOrStandaloneReact ? mixedStyleReact.reactCode : html;
    const htmlJsxCheck = compileArticleScriptBlock(reactToValidate, 'jsx');
    if (!htmlJsxCheck.ok && htmlJsxCheck.error) {
      errors.push({
        severity: 'error',
        source: 'jsx',
        line: htmlJsxCheck.error.line,
        message: htmlJsxCheck.error.message,
      });
    }
  } else if (html.trim()) {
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
    const commentOpens = (combinedCss.match(/\/\*/g) || []).length;
    const commentCloses = (combinedCss.match(/\*\//g) || []).length;
    if (commentOpens > commentCloses) {
      errors.push({
        severity: 'error',
        source: 'css',
        message: 'Unclosed CSS comment (/* without matching */).',
      });
    }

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

  // 4. Compile & validate JavaScript / JSX / React blocks (inline <script> in HTML + JS/React tab)
  let hasCustomJs = js.trim().length > 0 || standaloneReactInHtml;
  let isReactArticle = standaloneReactInHtml || isReactOrJsxCode(js);

  if (!standaloneReactInHtml && html.trim()) {
    const scriptBlockRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let sMatch: RegExpExecArray | null;
    while ((sMatch = scriptBlockRegex.exec(html)) !== null) {
      const attrs = (sMatch[1] || '').toLowerCase();
      if (attrs.includes('application/ld+json') || attrs.includes('application/json')) continue;
      if (/\bsrc\s*=/.test(attrs)) continue;
      const body = (sMatch[2] || '').trim();
      if (!body) continue;
      hasCustomJs = true;
      const explicitLang = attrs.includes('babel') || attrs.includes('jsx') || attrs.includes('tsx') ? 'jsx' : 'auto';
      const compiled = compileArticleScriptBlock(body, explicitLang);
      if (compiled.isReactOrJsx) isReactArticle = true;
      if (!compiled.ok && compiled.error) {
        errors.push({
          severity: 'error',
          source: compiled.isReactOrJsx ? 'jsx' : 'js',
          line: compiled.error.line,
          message: compiled.error.message,
        });
      }
    }
  }

  if (js.trim()) {
    const jsCompiled = compileArticleScriptBlock(js, 'auto');
    if (jsCompiled.isReactOrJsx) isReactArticle = true;
    if (!jsCompiled.ok && jsCompiled.error) {
      errors.push({
        severity: 'error',
        source: jsCompiled.isReactOrJsx ? 'jsx' : 'js',
        line: jsCompiled.error.line,
        message: jsCompiled.error.message,
      });
    }
  }

  // 5. Detect Google Fonts referenced across HTML, CSS & JS/JSX
  const detectedCatalog = detectCatalogFontsFromText(`${html}\n${css}\n${js}`).map((f) => f.name);

  return {
    valid: errors.length === 0,
    errors: errors.slice(0, 8),
    warnings: warnings.slice(0, 6),
    detectedFonts: detectedCatalog,
    hasCustomCss,
    hasCustomJs,
    isReactArticle,
  };
}

/**
 * Sanitizes DOM nodes recursively while preserving full HTML5 semantic structure,
 * classes, IDs, data-* attributes, and safe inline CSS3 styles.
 */
function sanitizeDomTree(
  root: Element,
  doc: Document,
  stateTrack: { hasInlineHandlers: boolean } = { hasInlineHandlers: false }
): void {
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

    if (tag === 'style' || tag === 'script') {
      // Handled separately during extraction/compilation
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

    // Sanitize attributes (preserve interactive UI handlers inside the sandboxed opaque iframe)
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const nameLower = attr.name.toLowerCase();
      const val = attr.value || '';

      if (nameLower === 'srcdoc') {
        el.removeAttribute(attr.name);
        continue;
      }

      if (nameLower.startsWith('on')) {
        stateTrack.hasInlineHandlers = true;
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
    sanitizeDomTree(el, doc, stateTrack);
  }
}

/**
 * Compiles raw article content (fragment or full ChatGPT HTML/CSS document) into a
 * complete, isolated, CSP-hardened HTML5 document ready for sandboxed iframe rendering.
 */
export function buildIsolatedArticleSrcDoc(options: {
  rawHtml: string;
  customCss?: string;
  customJs?: string;
  sectionImages?: Record<string, string[]>;
  typography?: ArticleTypographySettings;
  theme: 'dark' | 'light';
  frameId: string;
  articleVariant?: 'iphone-18-pro';
  enableSectionImageButtons?: boolean;
  runtimeOrigin?: string;
  reactRuntimeCode?: string;
}): string {
  const {
    rawHtml,
    customCss = '',
    customJs = '',
    sectionImages = {},
    typography,
    theme,
    frameId,
    articleVariant,
    enableSectionImageButtons = false,
    runtimeOrigin,
    reactRuntimeCode = '',
  } = options;
  const isIPhone18ProVariant = articleVariant === 'iphone-18-pro';
  const nonce = generateSecureToken(16);

  const resolvedOrigin =
    runtimeOrigin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');

  const approvedFontLinks = new Set<string>();
  const styleBlocks: string[] = [];
  const typographyStyleBlocks: string[] = [];
  const rawScriptBlocks: Array<{ code: string; lang: 'auto' | 'jsx' | 'js' }> = [];
  let mergedSectionImages: Record<string, string[]> = { ...sectionImages };
  let sanitizedBodyHtml = '';
  let bodyClassAttr = '';
  let bodyStyleAttr = '';
  let hasInlineHandlers = false;

  // Support unified Code box, separated fields (legacy Editor), and pre-composed DB content
  const preExtracted = extractEditorParts(rawHtml || '');
  const effectiveHtmlRaw = preExtracted.html || '';
  const mixedStyleReact = splitMixedStyleAndReact(effectiveHtmlRaw);
  const effectiveCss = [
    preExtracted.css,
    customCss || '',
    ...mixedStyleReact.extractedStyleBlocks,
  ]
    .filter((s) => s && s.trim())
    .join('\n\n');
  for (const fontUrl of mixedStyleReact.extractedFontUrls) {
    approvedFontLinks.add(fontUrl);
  }
  const effectiveJs = [preExtracted.js, customJs || ''].filter((s) => s && s.trim()).join('\n\n');
  const effectiveTypography =
    typography && (typography.headingFont || typography.bodyFont || typography.fontWeight || typography.fontSize)
      ? typography
      : preExtracted.typography;

  if (preExtracted.sectionImages && typeof preExtracted.sectionImages === 'object') {
    for (const [k, urls] of Object.entries(preExtracted.sectionImages)) {
      if (Array.isArray(urls) && urls.length > 0 && !mergedSectionImages[k]) {
        mergedSectionImages[k] = urls;
      }
    }
  }

  // If author pasted standalone JSX/React (with or without <style> blocks) directly into Code box, compile it cleanly
  const standaloneReactInHtml = mixedStyleReact.isMixedOrStandaloneReact || looksLikeStandaloneReactModule(effectiveHtmlRaw);
  const htmlToParse = standaloneReactInHtml ? '' : effectiveHtmlRaw;
  if (standaloneReactInHtml) {
    const reactSource = mixedStyleReact.isMixedOrStandaloneReact ? mixedStyleReact.reactCode : effectiveHtmlRaw.trim();
    if (reactSource) {
      rawScriptBlocks.push({ code: reactSource, lang: 'jsx' });
    }
  }

  const combinedInput = composeArticleContent(
    htmlToParse,
    effectiveCss,
    effectiveTypography || DEFAULT_TYPOGRAPHY_SETTINGS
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

    // 2.5 Collect inline <script> blocks inside HTML (skipping JSON-LD & external CDN React/Babel tags)
    const allScripts = doc.querySelectorAll('script');
    allScripts.forEach((scriptEl) => {
      const typeAttr = (scriptEl.getAttribute('type') || '').toLowerCase();
      const srcAttr = (scriptEl.getAttribute('src') || '').trim();
      if (typeAttr.includes('ld+json') || typeAttr === 'application/json') {
        scriptEl.parentNode?.removeChild(scriptEl);
        return;
      }
      if (!srcAttr) {
        const code = (scriptEl.textContent || '').trim();
        if (code) {
          const explicitLang: 'auto' | 'jsx' | 'js' =
            typeAttr.includes('babel') || typeAttr.includes('jsx') || typeAttr.includes('tsx')
              ? 'jsx'
              : 'auto';
          rawScriptBlocks.push({ code, lang: explicitLang });
        }
      }
      scriptEl.parentNode?.removeChild(scriptEl);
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

      // 4. Sanitize body DOM tree safely while preserving HTML5 structure, CSS3 inline styles, and interactive elements
      const sanitizeTrack = { hasInlineHandlers: false };
      sanitizeDomTree(doc.body, doc, sanitizeTrack);
      hasInlineHandlers = sanitizeTrack.hasInlineHandlers;

      // 4.5. Eagerly fetch article images (with high priority on the first two) so long reviews like Xiaomi 18 Pro render immediately without scroll-delay
      const bodyImages = doc.body.querySelectorAll('img[data-aidellex-img-reveal="pending"]');
      bodyImages.forEach((imgEl, idx) => {
        imgEl.setAttribute('loading', 'eager');
        if (idx < 2 && !imgEl.getAttribute('fetchpriority')) {
          imgEl.setAttribute('fetchpriority', 'high');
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
    hasInlineHandlers = /\bon[a-z]+\s*=/i.test(htmlToParse);
    if (effectiveCss.trim()) {
      const sanitized = sanitizeArticleCss(effectiveCss);
      sanitized.approvedFontImports.forEach((url) => approvedFontLinks.add(url));
      if (sanitized.css) styleBlocks.push(sanitized.css);
    }
    sanitizedBodyHtml = htmlToParse
      .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_full, innerCss: string) => {
        if (innerCss && innerCss.trim()) {
          const sanitized = sanitizeArticleCss(innerCss);
          sanitized.approvedFontImports.forEach((url) => approvedFontLinks.add(url));
          if (sanitized.css) styleBlocks.push(sanitized.css);
        }
        return '';
      })
      .replace(
        /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
        (_full, attrs: string, innerCode: string) => {
          const typeAttr = (attrs || '').toLowerCase();
          const srcAttrMatch = (attrs || '').match(/\bsrc\s*=\s*["']([^"']+)["']/i);
          if (typeAttr.includes('ld+json') || typeAttr.includes('application/json')) {
            return '';
          }
          if (!srcAttrMatch && innerCode && innerCode.trim()) {
            const explicitLang: 'auto' | 'jsx' | 'js' =
              typeAttr.includes('babel') || typeAttr.includes('jsx') || typeAttr.includes('tsx')
                ? 'jsx'
                : 'auto';
            rawScriptBlocks.push({ code: innerCode.trim(), lang: explicitLang });
          }
          return '';
        }
      );
  }

  if (effectiveJs.trim()) {
    rawScriptBlocks.push({ code: effectiveJs.trim(), lang: 'auto' });
  }

  // Compile all JavaScript / JSX / React blocks via Sucrase
  const compiledScripts: CompiledScriptResult[] = rawScriptBlocks.map((entry) =>
    compileArticleScriptBlock(entry.code, entry.lang)
  );
  const compileErrors = compiledScripts
    .filter((c) => !c.ok && c.error)
    .map((c) => (c.error?.line ? `Line ${c.error.line}: ${c.error.message}` : c.error?.message || 'Compilation error'));
  const validCompiledScripts = compiledScripts.filter((c) => c.ok && c.compiledJs.trim().length > 0);
  const usesReactRuntime = compiledScripts.some((c) => c.isReactOrJsx);
  const hasExecutableCode = compiledScripts.length > 0 || hasInlineHandlers;

  const authorCss = styleBlocks.join('\n\n');
  const typographyCss = typographyStyleBlocks.join('\n\n');

  // 6. Auto-detect any catalog Google Fonts referenced in author CSS, HTML, or JS/JSX
  const detectedFonts = detectCatalogFontsFromText(
    `${authorCss}\n${typographyCss}\n${sanitizedBodyHtml}\n${bodyStyleAttr}\n${effectiveJs}`
  );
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
    :where(img) { image-rendering: auto; }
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
      width: min(100%, 560px);
      max-width: 560px;
      aspect-ratio: 16 / 9;
      height: auto;
      margin: 1.25rem auto;
      padding: 0;
      border-radius: 14px;
      overflow: hidden;
      background: transparent;
      border: 1px solid rgba(128, 128, 128, 0.42);
      display: block;
      box-sizing: border-box;
      isolation: isolate;
    }
    .aidellex-article-figure > img {
      width: 100%;
      height: 100%;
      max-width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: center;
      image-rendering: auto;
      display: block;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 0;
    }
    :where(details) {
      border: 1px solid var(--aidellex-border);
      border-radius: 12px;
      padding: 0.75rem 1rem;
      margin: 1rem 0;
    }
    :where(summary) { cursor: pointer; font-weight: 600; }
    :where(button, [type="button"], [type="submit"], [type="reset"]) {
      font-family: inherit;
      font-size: 0.925rem;
      font-weight: 500;
      padding: 0.5rem 0.95rem;
      border-radius: 10px;
      border: 1px solid var(--aidellex-border);
      background: var(--aidellex-code-bg);
      color: var(--aidellex-heading);
      cursor: pointer;
      transition: opacity 150ms ease, transform 120ms ease;
    }
    :where(button:hover, [type="button"]:hover, [type="submit"]:hover) { opacity: 0.88; }
    :where(button:active, [type="button"]:active, [type="submit"]:active) { transform: scale(0.98); }
    :where(input, select, textarea) {
      font-family: inherit;
      font-size: 0.925rem;
      padding: 0.45rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--aidellex-border);
      background: var(--aidellex-code-bg);
      color: var(--aidellex-text);
    }

    /* Fast, subtle GPU-composited reveal for article content images */
    img[data-aidellex-img-reveal="pending"] {
      opacity: 0 !important;
      transform: translate3d(0, 8px, 0) scale(0.994) !important;
      will-change: opacity, transform;
    }
    img[data-aidellex-img-reveal="showing"] {
      transition:
        opacity 200ms ease-out,
        transform 240ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      will-change: opacity, transform;
    }
    img[data-aidellex-img-reveal="showing-subtle"] {
      transition: opacity 150ms ease-out !important;
      will-change: opacity;
    }
    @media (prefers-reduced-motion: reduce) {
      img[data-aidellex-img-reveal="pending"] {
        transform: none !important;
      }
      img[data-aidellex-img-reveal="showing"] {
        transition: opacity 120ms ease-out !important;
      }
    }
    ${
      enableSectionImageButtons
        ? `#aidellex-article-root [data-aidellex-btn-anchor="true"] {
      margin-top: 60px !important;
    }`
        : ''
    }
  `;

  // CSP inside opaque-origin sandboxed iframe:
  // Static articles enforce nonce-only scripts; interactive JS/React articles allow compiled script & inline handlers natively without eval
  const scriptSrcDirective = hasExecutableCode
    ? `script-src 'unsafe-inline'${!reactRuntimeCode && resolvedOrigin ? ` ${resolvedOrigin}` : ''}`
    : `script-src 'nonce-${nonce}'`;

  const cspContent = [
    "default-src 'none'",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com data:",
    "img-src https: http: data: blob:",
    "media-src https: http: data: blob:",
    scriptSrcDirective,
    "connect-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  const safeClassAttr = bodyClassAttr ? ` class="${bodyClassAttr.replace(/"/g, '&quot;')}"` : '';
  const safeStyleAttr = bodyStyleAttr ? ` style="${bodyStyleAttr.replace(/"/g, '&quot;')}"` : '';
  const reactRuntimeScriptTag = usesReactRuntime
    ? reactRuntimeCode
      ? `<script>${reactRuntimeCode.replace(/<\/script/gi, '<\\/script')}</script>`
      : resolvedOrigin
        ? `<script src="${resolvedOrigin.replace(/"/g, '&quot;')}/aidellex-react-runtime.js"></script>`
        : ''
    : '';

  // Emit compiled user modules directly as native <script> registrars (zero new Function / CSP unsafe-eval needed)
  const userModuleTagsHtml = validCompiledScripts
    .map((entry) => {
      const candidateExportBlock =
        entry.isReactOrJsx && !entry.manualMount && entry.candidateComponents.length > 0
          ? `\n;if (!exports.default && !(typeof module.exports === "function")) {\n${entry.candidateComponents
              .map((cName) => `  if (typeof ${cName} === "function") { exports.default = ${cName}; }`)
              .join(' else \n')}\n}\n`
          : '';

      return `<script>
window.__AIDELLEX_USER_MODULES__ = window.__AIDELLEX_USER_MODULES__ || [];
window.__AIDELLEX_USER_MODULES__.push({
  isReactOrJsx: ${entry.isReactOrJsx ? 'true' : 'false'},
  manualMount: ${entry.manualMount ? 'true' : 'false'},
  run: function(module, exports, require) {
    var React = window.React;
    var useState = React && React.useState, useEffect = React && React.useEffect, useLayoutEffect = React && React.useLayoutEffect,
        useRef = React && React.useRef, useMemo = React && React.useMemo, useCallback = React && React.useCallback,
        useReducer = React && React.useReducer, useContext = React && React.useContext, createContext = React && React.createContext,
        Fragment = React && React.Fragment, memo = React && React.memo, forwardRef = React && React.forwardRef,
        createElement = React && React.createElement;
    var ReactDOM = window.ReactDOM || window.ReactDOMClient;
    var createRoot = (window.ReactDOMClient && window.ReactDOMClient.createRoot) || (window.ReactDOM && window.ReactDOM.createRoot);
    return (function() {
${entry.compiledJs}${candidateExportBlock}
    }).call(this);
  }
});
</script>`;
    })
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="en" class="${isDark ? 'dark' : 'light'}" data-theme="${isDark ? 'dark' : 'light'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${cspContent}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  ${Array.from(
    new Set(
      (sanitizedBodyHtml.match(/https:\/\/[^"'\s)>]+/gi) || [])
        .map((u) => {
          try {
            return new URL(u).origin;
          } catch {
            return '';
          }
        })
        .filter((o) => o && o !== 'https://fonts.googleapis.com' && o !== 'https://fonts.gstatic.com')
    )
  )
    .slice(0, 4)
    .map((origin) => `<link rel="preconnect" href="${origin.replace(/"/g, '&quot;')}" crossorigin />`)
    .join('\n  ')}
  ${fontLinkTags}
  <style data-aidellex-base="true">${baseZeroSpecificityCss}</style>
  ${authorCss ? `<style data-aidellex-author="true">${authorCss}</style>` : ''}
  ${isIPhone18ProVariant ? `<style data-aidellex-variant="iphone-18-pro">${IPHONE_18_PRO_ARTICLE_THEME_CSS}</style>` : ''}
  ${typographyCss ? `<style data-aidellex-typography="true">${typographyCss}</style>` : ''}
  <style data-aidellex-figure-frame="true">
    #aidellex-article-root figure.aidellex-article-figure,
    #aidellex-article-root figure[classname~="aidellex-article-figure"] {
      display: block !important;
      width: min(100%, 560px) !important;
      max-width: 560px !important;
      aspect-ratio: 16 / 9 !important;
      height: auto !important;
      margin: 1.25rem auto !important;
      padding: 0 !important;
      overflow: hidden !important;
      border-radius: 14px !important;
      border: 1px solid rgba(128, 128, 128, 0.42) !important;
      background: transparent !important;
      box-sizing: border-box !important;
      isolation: isolate !important;
    }
    #aidellex-article-root figure.aidellex-article-figure > img,
    #aidellex-article-root figure[classname~="aidellex-article-figure"] > img {
      display: block !important;
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      aspect-ratio: 16 / 9 !important;
      object-fit: cover !important;
      object-position: center !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      border-radius: 0 !important;
      image-rendering: auto !important;
    }
    @media (max-width: 600px) {
      #aidellex-article-root figure.aidellex-article-figure,
      #aidellex-article-root figure[classname~="aidellex-article-figure"] {
        width: 100% !important;
        max-width: 100% !important;
        aspect-ratio: 16 / 9 !important;
        margin: 1rem auto !important;
        border-radius: 12px !important;
      }
      #aidellex-article-root figure.aidellex-article-figure > img,
      #aidellex-article-root figure[classname~="aidellex-article-figure"] > img {
        width: 100% !important;
        height: 100% !important;
        aspect-ratio: 16 / 9 !important;
      }
    }
  </style>
  <style data-aidellex-selection="true">
    ::selection,
    *::selection {
      background: transparent !important;
      background-color: transparent !important;
      color: inherit !important;
    }
    ::-moz-selection,
    *::-moz-selection {
      background: transparent !important;
      background-color: transparent !important;
      color: inherit !important;
    }
    input::selection,
    textarea::selection,
    [contenteditable="true"]::selection,
    [contenteditable="true"] *::selection {
      background: rgba(99, 102, 241, 0.32) !important;
      color: inherit !important;
    }
    @keyframes aidellex-selection-flow {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    .aidellex-selection-layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2147483000;
      overflow: hidden;
    }
    .aidellex-selection-rect {
      position: absolute;
      pointer-events: none;
      border-radius: 3px;
      background: linear-gradient(90deg, #3b82f6, #8b5cf6, #6366f1, #3b82f6);
      background-size: 300% 100%;
      animation: aidellex-selection-flow 4s ease-in-out infinite;
      will-change: background-position;
      opacity: 0.32;
      mix-blend-mode: multiply;
    }
    html.dark .aidellex-selection-rect {
      opacity: 0.48;
      mix-blend-mode: screen;
    }
    @media (prefers-reduced-motion: reduce) {
      .aidellex-selection-rect {
        animation: none;
      }
    }
  </style>
  ${reactRuntimeScriptTag}
</head>
<body${safeClassAttr}${safeStyleAttr}>
  <div id="aidellex-article-root"${isIPhone18ProVariant ? ' data-article-theme="iphone-18-pro"' : ''} style="display:flow-root;width:100%;max-width:100%;overflow-x:clip;">
    <div id="aidellex-article-html">${sanitizedBodyHtml}</div>
    <div id="aidellex-react-mount"></div>
  </div>
  ${userModuleTagsHtml}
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
          }, (isTiny ? 200 : 300) + delayMs);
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
          var safetyTimer = window.setTimeout(doneOnce, 60);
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
        var revealMargin = Math.min(24, Math.round(vpHeight * 0.03));
        var prefetchAhead = Math.max(2400, Math.round(vpHeight * 2.5));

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

          // Pre-fetch upcoming images well before they enter the reader's viewport
          if (rect.top <= vpBottom + prefetchAhead && img.getAttribute('loading') === 'lazy') {
            img.setAttribute('loading', 'eager');
            try { img.loading = 'eager'; } catch (e) {}
          }

          // If image already finished downloading before we checked, trigger fast decode
          if (!m.ready && !m.decoding && img.complete && img.naturalWidth > 0) {
            markImageDecoded(img);
            continue;
          }

          if (!m.ready) continue;

          // Already scrolled past above the current viewport -> reveal immediately
          if (rect.bottom < vpTop) {
            revealImage(img, 0);
            continue;
          }

          // Entering or inside the visible parent viewport -> reveal immediately with no stagger delay
          if (rect.top <= vpBottom - revealMargin && rect.bottom >= vpTop - 120) {
            revealImage(img, 0);
          }
        }
      }

      function optimizeInlineSupabaseImage(img) {
        if (!img || img.getAttribute('data-aidellex-sb-opt') === '1') return;
        var rawSrc = (img.getAttribute('src') || '').trim();
        if (!rawSrc || img.getAttribute('srcset')) return;
        var cleanPath = rawSrc.split('?')[0].toLowerCase();
        if (cleanPath.indexOf('https://') !== 0 || cleanPath.indexOf('.supabase.co/storage/v1/object/public/') === -1) return;
        if (
          cleanPath.slice(-4) === '.gif' ||
          cleanPath.slice(-4) === '.svg' ||
          cleanPath.slice(-5) === '.avif' ||
          cleanPath.slice(-5) === '.webp'
        ) return;

        var renderBase = rawSrc.split('?')[0].replace(
          '/storage/v1/object/public/',
          '/storage/v1/render/image/public/'
        );
        var widths = [480, 640, 960, 1280];
        var parts = [];
        for (var w = 0; w < widths.length; w++) {
          parts.push(renderBase + '?width=' + widths[w] + '&quality=92&resize=contain ' + widths[w] + 'w');
        }
        img.setAttribute('data-aidellex-sb-opt', '1');
        img.setAttribute('data-aidellex-raw-src', rawSrc);
        img.setAttribute('sizes', '(max-width: 768px) 100vw, 600px');
        img.setAttribute('srcset', parts.join(', '));
        img.setAttribute('src', renderBase + '?width=960&quality=92&resize=contain');
      }

      function initImages() {
        var imgs = document.querySelectorAll('img');
        for (var i = 0; i < imgs.length; i++) {
          (function (img) {
            if (!img.getAttribute('decoding')) {
              img.setAttribute('decoding', 'async');
            }
            optimizeInlineSupabaseImage(img);
            img.addEventListener('load', function () {
              measureHeight();
              markImageDecoded(img);
            });
            img.addEventListener('error', function () {
              var fallback = img.getAttribute('data-aidellex-raw-src');
              if (fallback && img.getAttribute('data-aidellex-fb-done') !== '1') {
                img.setAttribute('data-aidellex-fb-done', '1');
                img.removeAttribute('srcset');
                img.removeAttribute('sizes');
                img.setAttribute('src', fallback);
                return;
              }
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
      var sectionImagesMap = ${JSON.stringify(mergedSectionImages).replace(/</g, '\\u003c')};
      var compileErrors = ${JSON.stringify(compileErrors).replace(/</g, '\\u003c')};
      var sectionTargets = [];
      var lastSectionsKey = '';

      function reportRuntimeError(msg) {
        if (!msg) return;
        try {
          window.parent.postMessage({
            type: 'aidellex-runtime-error',
            frameId: frameId,
            message: String(msg)
          }, '*');
        } catch (e) {}
      }

      if (compileErrors.length > 0) {
        reportRuntimeError(compileErrors[0]);
      }

      window.addEventListener('error', function (ev) {
        if (ev && ev.message) {
          reportRuntimeError(ev.message);
        }
      });
      window.addEventListener('unhandledrejection', function (ev) {
        var r = ev && ev.reason;
        if (r) reportRuntimeError(r.message || String(r));
      });

      function getOrderedSections() {
        if (!root) return [];
        var primary = root.querySelectorAll('[data-aidellex-section], .aidellex-section');
        var list = [];
        if (primary.length > 0) {
          for (var i = 0; i < primary.length; i++) {
            list.push(primary[i]);
          }
          return list;
        }
        var rawSections = root.querySelectorAll('section');
        for (var j = 0; j < rawSections.length; j++) {
          var s = rawSections[j];
          if (s.parentElement && s.parentElement.closest && s.parentElement.closest('section')) continue;
          list.push(s);
        }
        if (list.length > 0) return list;

        var headings2 = root.querySelectorAll('h2');
        for (var h = 0; h < headings2.length && h < 12; h++) {
          if (headings2[h].closest && headings2[h].closest('nav, footer, button')) continue;
          list.push(headings2[h]);
        }
        if (list.length > 0) return list;

        var headings3 = root.querySelectorAll('h3');
        for (var h3 = 0; h3 < headings3.length && h3 < 12; h3++) {
          if (headings3[h3].closest && headings3[h3].closest('nav, footer, button')) continue;
          list.push(headings3[h3]);
        }
        return list;
      }

      function findDirectSectionTitle(sec) {
        if (!sec) return null;
        if (sec.matches && sec.matches('h1, h2, h3, h4, h5, h6')) return sec;
        var children = sec.children || [];
        for (var i = 0; i < children.length; i++) {
          var ch = children[i];
          var tag = (ch.tagName || '').toUpperCase();
          if (tag === 'HR') continue;
          if (tag === 'H1' || tag === 'H2') return ch;
          if (tag === 'HEADER') {
            var headerKids = ch.children || [];
            for (var hk = 0; hk < headerKids.length; hk++) {
              var hTag = (headerKids[hk].tagName || '').toUpperCase();
              if (hTag === 'H1' || hTag === 'H2') return headerKids[hk];
            }
            return ch;
          }
          break;
        }
        return null;
      }

      function resolveSectionAnchor(sec) {
        if (!sec) return sec;
        if (sec.matches && sec.matches('h1, h2, h3, h4, h5, h6')) return sec;
        if (findDirectSectionTitle(sec)) return sec;
        var parent = sec.parentElement;
        if (parent && parent !== root && parent !== document.body && findDirectSectionTitle(parent)) {
          return parent;
        }
        return sec;
      }

      function getInsertionRefAfterTitle(titleEl) {
        var ref = titleEl;
        if (ref && ref.parentElement && ref.parentElement.tagName === 'HEADER') {
          ref = ref.parentElement;
        }
        while (ref && ref.nextElementSibling && ref.nextElementSibling.tagName === 'HR') {
          ref = ref.nextElementSibling;
        }
        while (
          ref &&
          ref.nextElementSibling &&
          ref.nextElementSibling.tagName === 'FIGURE' &&
          ref.nextElementSibling.classList &&
          ref.nextElementSibling.classList.contains('aidellex-article-figure')
        ) {
          ref = ref.nextElementSibling;
        }
        return ref;
      }

      function applyDynamicSectionImages() {
        if (!root || !sectionImagesMap || typeof sectionImagesMap !== 'object') return;
        var keys = Object.keys(sectionImagesMap);
        if (keys.length === 0) return;

        var secs = getOrderedSections();
        for (var i = 0; i < secs.length; i++) {
          var sec = secs[i];
          var attrName = (sec.getAttribute('data-aidellex-section') || '').trim();
          var headingEl = findDirectSectionTitle(sec);
          var anchorEl = headingEl ? null : resolveSectionAnchor(sec);
          var labelEl = headingEl || (anchorEl && anchorEl !== sec ? findDirectSectionTitle(anchorEl) : null);
          var headingText = labelEl ? (labelEl.textContent || '').trim() : '';
          var secName = attrName || headingText || ('Section ' + (i + 1));

          var urls = sectionImagesMap[secName] || sectionImagesMap['__idx_' + i];
          if (!urls || !urls.length) continue;

          for (var u = 0; u < urls.length; u++) {
            var imgUrl = urls[u];
            if (!imgUrl) continue;
            var marker = secName + '::' + u;
            if (root.querySelector('figure[data-aidellex-dyn-img="' + marker.replace(/"/g, '\\"') + '"]')) {
              continue;
            }
            var fig = document.createElement('figure');
            fig.className = 'aidellex-article-figure';
            fig.setAttribute('data-aidellex-dyn-img', marker);
            var im = document.createElement('img');
            im.src = imgUrl;
            im.alt = secName;
            im.loading = 'lazy';
            im.decoding = 'async';
            fig.appendChild(im);

            if (headingEl && headingEl.parentNode) {
              var refAfter = getInsertionRefAfterTitle(headingEl);
              if (refAfter && refAfter.parentNode) {
                refAfter.parentNode.insertBefore(fig, refAfter.nextSibling);
              }
            } else if (!sec.matches('h1, h2, h3, h4, h5, h6')) {
              var firstInsert = sec.firstElementChild;
              if (
                firstInsert &&
                firstInsert.tagName === 'FIGURE' &&
                firstInsert.classList &&
                firstInsert.classList.contains('aidellex-article-figure')
              ) {
                while (
                  firstInsert.nextElementSibling &&
                  firstInsert.nextElementSibling.tagName === 'FIGURE' &&
                  firstInsert.nextElementSibling.classList &&
                  firstInsert.nextElementSibling.classList.contains('aidellex-article-figure')
                ) {
                  firstInsert = firstInsert.nextElementSibling;
                }
                sec.insertBefore(fig, firstInsert.nextSibling);
              } else {
                sec.insertBefore(fig, sec.firstChild);
              }
            }
          }
        }
      }

      function initSectionSlots() {
        if (!enableSectionButtons || !root) return;
        sectionTargets = [];
        var matched = getOrderedSections();
        for (var s = 0; s < matched.length; s++) {
          var sec = matched[s];
          var anchorEl = resolveSectionAnchor(sec);
          var attrName = (sec.getAttribute('data-aidellex-section') || '').trim();
          var headingEl = findDirectSectionTitle(anchorEl) || findDirectSectionTitle(sec);
          var headingText = headingEl ? (headingEl.textContent || '').trim() : '';
          var secName = attrName || headingText || ('Section ' + (s + 1));

          if (anchorEl && anchorEl.getAttribute('data-aidellex-btn-anchor') !== 'true') {
            anchorEl.setAttribute('data-aidellex-btn-anchor', 'true');
          }
          sectionTargets.push({ el: sec, anchorEl: anchorEl, index: s, name: secName });
        }
      }

      function measureSections() {
        if (!enableSectionButtons) return;
        var out = [];
        var parts = [];
        for (var s = 0; s < sectionTargets.length; s++) {
          var item = sectionTargets[s];
          var targetEl = item.anchorEl && document.body.contains(item.anchorEl) ? item.anchorEl : item.el;
          if (!targetEl || !document.body.contains(targetEl)) continue;
          var r = targetEl.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          var topPx = Math.max(2, Math.round(r.top - 50));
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

      function executeUserScripts() {
        var userModules = window.__AIDELLEX_USER_MODULES__ || [];
        if (!userModules || userModules.length === 0) return;
        var mountEl = document.getElementById('root') || document.getElementById('app') || document.getElementById('aidellex-react-mount');

        var R = window.React;
        var RD = window.ReactDOMClient || window.ReactDOM;
        var Lucide = window.__AIDELLEX_LUCIDE__ || {};

        var ErrorBoundary = null;
        if (R && R.Component) {
          ErrorBoundary = function AidellexArticleErrorBoundary(props) {
            R.Component.call(this, props);
            this.state = { error: null };
          };
          ErrorBoundary.prototype = Object.create(R.Component.prototype);
          ErrorBoundary.prototype.constructor = ErrorBoundary;
          ErrorBoundary.getDerivedStateFromError = function (error) {
            return { error: error };
          };
          ErrorBoundary.prototype.componentDidCatch = function (error) {
            reportRuntimeError((error && error.message) || String(error));
          };
          ErrorBoundary.prototype.render = function () {
            if (this.state.error) {
              return R.createElement(
                'div',
                {
                  style: {
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid rgba(239,68,68,0.4)',
                    background: 'rgba(239,68,68,0.08)',
                    color: '#ef4444',
                    fontFamily: 'ui-monospace, monospace',
                    fontSize: '12px'
                  }
                },
                'React Runtime Error: ' + ((this.state.error && this.state.error.message) || String(this.state.error))
              );
            }
            return this.props.children;
          };
        }

        function createSandboxRequire() {
          return function (id) {
            if (id === 'react' || id === 'react/jsx-runtime' || id === 'react/jsx-dev-runtime') {
              if (id === 'react' && R) return Object.assign({}, R, { default: R });
              if (window.__AIDELLEX_JSX_RUNTIME__) return window.__AIDELLEX_JSX_RUNTIME__;
              return R || {};
            }
            if (id === 'react-dom' || id === 'react-dom/client') {
              return Object.assign({}, RD || {}, { default: RD || {} });
            }
            if (id === 'lucide-react') {
              return Lucide;
            }
            throw new Error('Unsupported import "' + id + '" in article sandbox.');
          };
        }

        for (var idx = 0; idx < userModules.length; idx++) {
          var item = userModules[idx];
          try {
            var exportsObj = {};
            var moduleObj = { exports: exportsObj };
            var req = createSandboxRequire();

            item.run(moduleObj, exportsObj, req);

            if (item.isReactOrJsx && !item.manualMount) {
              if (!R || !RD || !mountEl) {
                reportRuntimeError('React runtime is loading...');
                continue;
              }
              var Exported =
                (moduleObj.exports && moduleObj.exports.default) ||
                exportsObj.default ||
                (typeof moduleObj.exports === 'function' ? moduleObj.exports : null);

              if (Exported) {
                var targetEl = mountEl;
                if (idx > 0 && mountEl.childNodes.length > 0) {
                  targetEl = document.createElement('div');
                  root.appendChild(targetEl);
                }
                var element = typeof Exported === 'function' ? R.createElement(Exported) : Exported;
                var wrapped = ErrorBoundary ? R.createElement(ErrorBoundary, null, element) : element;
                if (typeof RD.createRoot === 'function') {
                  var reactRoot = RD.createRoot(targetEl);
                  reactRoot.render(wrapped);
                } else if (typeof RD.render === 'function') {
                  RD.render(wrapped, targetEl);
                }
              }
            }
          } catch (execErr) {
            var errMsg = (execErr && execErr.message) || String(execErr);
            reportRuntimeError(errMsg);
            if (root) {
              var errBox = document.createElement('div');
              errBox.style.cssText =
                'margin:12px 0;padding:12px 14px;border-radius:12px;border:1px solid rgba(239,68,68,0.45);background:rgba(239,68,68,0.08);color:#ef4444;font-family:ui-monospace,monospace;font-size:12px;';
              errBox.textContent = 'Article Script Error: ' + errMsg;
              root.appendChild(errBox);
            }
          }
        }
      }

      function measureAll() {
        measureHeight();
        measureSections();
      }

      executeUserScripts();
      applyDynamicSectionImages();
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
        applyDynamicSectionImages();
        initSectionSlots();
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
        var refreshRaf = null;
        var mo = new MutationObserver(function (mutations) {
          var onlyInternalAttr = true;
          for (var k = 0; k < mutations.length; k++) {
            var mut = mutations[k];
            var isImgRevealMut =
              mut.type === 'attributes' &&
              (mut.attributeName === 'data-aidellex-img-reveal' || mut.attributeName === 'style') &&
              mut.target &&
              mut.target.tagName === 'IMG';
            var isAutoSecAttr =
              mut.type === 'attributes' &&
              mut.attributeName === 'data-aidellex-auto-section';
            if (!isImgRevealMut && !isAutoSecAttr) {
              onlyInternalAttr = false;
              break;
            }
          }
          if (!onlyInternalAttr && refreshRaf === null) {
            refreshRaf = window.requestAnimationFrame(function () {
              refreshRaf = null;
              applyDynamicSectionImages();
              initSectionSlots();
              measureAll();
              scheduleEvaluate();
            });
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
        applyDynamicSectionImages();
        initSectionSlots();
        measureAll();
        scheduleEvaluate();
      }, 80);
      setTimeout(function () {
        applyDynamicSectionImages();
        initSectionSlots();
        measureAll();
        scheduleEvaluate();
      }, 320);
      setTimeout(function () {
        measureAll();
        scheduleEvaluate();
      }, 750);

      // Animated gradient text selection overlay inside the article iframe
      (function initArticleGradientSelection() {
        var selLayer = document.createElement('div');
        selLayer.id = 'aidellex-gradient-selection-layer';
        selLayer.className = 'aidellex-selection-layer';
        selLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(selLayer);

        var selRaf = null;
        var MAX_SEL_RECTS = 240;

        function clearSelBoxes() {
          if (selLayer.firstChild) selLayer.textContent = '';
        }

        function isEditableSel(sel) {
          var anchor = sel.anchorNode;
          var el = anchor && anchor.nodeType === 1 ? anchor : (anchor ? anchor.parentElement : null);
          if (!el || !el.closest) return false;
          return !!el.closest('input, textarea, [contenteditable="true"], [contenteditable=""]');
        }

        function getSelRects(range) {
          var out = [];
          var container = range.commonAncestorContainer;
          if (container && container.nodeType === 3) {
            return range.getClientRects();
          }
          if (!container || !document.createTreeWalker) {
            return range.getClientRects();
          }
          var walker = document.createTreeWalker(container, 4);
          var sub = document.createRange();
          var node = walker.nextNode();
          while (node && out.length < MAX_SEL_RECTS) {
            var val = node.nodeValue || '';
            if (val.trim().length > 0 && range.intersectsNode(node)) {
              var start = node === range.startContainer ? range.startOffset : 0;
              var end = node === range.endContainer ? range.endOffset : val.length;
              if (end > start) {
                sub.setStart(node, start);
                sub.setEnd(node, end);
                var nr = sub.getClientRects();
                for (var ni = 0; ni < nr.length && out.length < MAX_SEL_RECTS; ni++) {
                  out.push(nr[ni]);
                }
              }
            }
            node = walker.nextNode();
          }
          return out.length > 0 ? out : range.getClientRects();
        }

        function renderSel() {
          selRaf = null;
          var sel = window.getSelection ? window.getSelection() : null;
          if (!sel || sel.isCollapsed || sel.rangeCount === 0 || isEditableSel(sel)) {
            clearSelBoxes();
            return;
          }
          var seen = {};
          var frag = document.createDocumentFragment();
          var count = 0;
          var sx = window.scrollX || 0;
          var sy = window.scrollY || 0;

          for (var ri = 0; ri < sel.rangeCount; ri++) {
            var rg = sel.getRangeAt(ri);
            if (rg.collapsed) continue;
            var rects = getSelRects(rg);
            for (var j = 0; j < rects.length && count < MAX_SEL_RECTS; j++) {
              var r = rects[j];
              if (r.width < 1 || r.height < 1) continue;
              var top = Math.round(r.top + sy);
              var left = Math.round(r.left + sx);
              var width = Math.round(r.width);
              var height = Math.round(r.height);
              var key = top + ':' + left + ':' + width + ':' + height;
              if (seen[key]) continue;
              seen[key] = true;
              var box = document.createElement('div');
              box.className = 'aidellex-selection-rect';
              box.style.left = left + 'px';
              box.style.top = top + 'px';
              box.style.width = width + 'px';
              box.style.height = height + 'px';
              frag.appendChild(box);
              count++;
            }
          }
          selLayer.textContent = '';
          if (count > 0) selLayer.appendChild(frag);
        }

        function scheduleSel() {
          if (selRaf !== null) return;
          selRaf = window.requestAnimationFrame(renderSel);
        }

        document.addEventListener('selectionchange', scheduleSel);
        document.addEventListener('touchend', scheduleSel, { passive: true });
        document.addEventListener('touchcancel', scheduleSel, { passive: true });
        window.addEventListener('scroll', scheduleSel, { passive: true, capture: true });
        window.addEventListener('resize', scheduleSel, { passive: true });
        window.addEventListener('blur', function () {
          if (selRaf !== null) {
            window.cancelAnimationFrame(selRaf);
            selRaf = null;
          }
          clearSelBoxes();
        });
      })();
    })();
  </script>
</body>
</html>`;
}
