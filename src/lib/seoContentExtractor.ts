/**
 * Universal SEO & AdSense Clean-Content Extractor (Node.js + Browser compatible)
 *
 * Strips all raw HTML5/CSS3/JS coding artifacts (<style>, <script>, <svg>, inline styles,
 * classes, comments) from AI-generated or custom-coded articles and extracts 100% pure,
 * human-readable semantic headings, paragraphs, list items, and plain text for:
 *   1. Server-side HTML pre-rendering (Googlebot, Mediapartners-Google / AdSense, AI crawlers)
 *   2. Schema.org Article JSON-LD (`articleBody`, `wordCount`, `description`, `keywords`)
 *   3. Main-DOM accessible semantic reader transcript alongside isolated article iframes
 */

export interface SemanticTextBlock {
  type: 'h2' | 'h3' | 'p' | 'li';
  text: string;
}

export const SITE_URL = 'https://aidellex.in';
export const SITE_NAME = 'Aidellex';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/logo-512.png`;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  middot: '·',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  inr: '₹',
  euro: '€',
  pound: '£',
};

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()];
      return mapped !== undefined ? mapped : full;
    });
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Safely serialize JSON-LD so `</script>` or HTML comment tokens inside article text
 * can never break out of a `<script type="application/ld+json">` tag.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Removes all non-readable coding blocks (style, script, head, svg, comments) from raw HTML.
 */
function stripNonContentMarkup(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<section\b[^>]*class\s*=\s*["'][^"']*aidellex-iphone18-hero[^"']*["'][^>]*>[\s\S]*?<\/section>/gi, '')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '');
}

/**
 * Detects leftover CSS/JS code fragments so crawlers never see raw code noise.
 */
function looksLikeCodeNoise(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^@media\b|^@keyframes\b|^@import\b|^:root\b/i.test(trimmed)) return true;
  if (/^[\.#][a-zA-Z0-9_-]+\s*\{/.test(trimmed)) return true;
  if (/\{[^}]*:[^}]*;[^}]*\}/.test(trimmed) && trimmed.length < 300) return true;
  return false;
}

/**
 * Extracts structured, 100% code-free semantic blocks (`h2`, `h3`, `p`, `li`) from
 * any HTML5/CSS3 article (including ChatGPT/AI layouts with nested divs, cards, and tables).
 */
export function extractCleanSemanticBlocks(rawHtml: string): SemanticTextBlock[] {
  const cleaned = stripNonContentMarkup(rawHtml);
  if (!cleaned.trim()) return [];

  let marked = cleaned
    .replace(/<\/t[hd]>\s*<t[hd]\b[^>]*>/gi, ' — ')
    .replace(/<tr\b[^>]*>/gi, '\n@@P@@')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi, (_, inner) => `\n@@H2@@${inner}\n`)
    .replace(/<h[3-6]\b[^>]*>([\s\S]*?)<\/h[3-6]>/gi, (_, inner) => `\n@@H3@@${inner}\n`)
    .replace(/<summary\b[^>]*>([\s\S]*?)<\/summary>/gi, (_, inner) => `\n@@H3@@${inner}\n`)
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `\n@@LI@@${inner}\n`)
    .replace(/<(?:br|hr)\s*\/?>/gi, '\n')
    .replace(
      /<\/?(?:p|div|section|article|header|footer|main|aside|blockquote|figure|figcaption|table|thead|tbody|tfoot|ul|ol|dl|dt|dd|details)\b[^>]*>/gi,
      '\n'
    );

  marked = marked.replace(/<[^>]+>/g, ' ');
  marked = decodeHtmlEntities(marked);

  const rawLines = marked.split(/\r?\n+/);
  const blocks: SemanticTextBlock[] = [];
  let prevText = '';

  for (const rawLine of rawLines) {
    let type: SemanticTextBlock['type'] = 'p';
    let line = rawLine;

    if (line.includes('@@H2@@')) {
      type = 'h2';
      line = line.replace(/@@H2@@/g, '');
    } else if (line.includes('@@H3@@')) {
      type = 'h3';
      line = line.replace(/@@H3@@/g, '');
    } else if (line.includes('@@LI@@')) {
      type = 'li';
      line = line.replace(/@@LI@@/g, '');
    } else if (line.includes('@@P@@')) {
      type = 'p';
      line = line.replace(/@@P@@/g, '');
    }

    const normalized = line.replace(/\s+/g, ' ').trim();
    if (!normalized || normalized.length < 2) continue;
    if (looksLikeCodeNoise(normalized)) continue;
    if (normalized === prevText) continue;

    blocks.push({ type, text: normalized });
    prevText = normalized;
  }

  return blocks;
}

/**
 * Extracts clean human-readable plain text from an article's HTML (zero HTML/CSS/JS code).
 */
export function extractCleanPlainText(rawHtml: string, maxLength?: number): string {
  const blocks = extractCleanSemanticBlocks(rawHtml);
  const joined = blocks.map((b) => b.text).join('\n\n').trim();
  if (maxLength && joined.length > maxLength) {
    return joined.slice(0, maxLength).replace(/\s+\S*$/, '').trim() + '...';
  }
  return joined;
}

export function countWords(text: string): number {
  if (!text) return 0;
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

/**
 * Filters out internal Aidellex system tokens (brand_*, hfont_*, bfont_*, etc.)
 * so public <meta name="keywords"> and Schema.org JSON-LD only contain real human topics.
 */
export function sanitizePublicKeywords(rawKeywords?: string): string[] {
  if (!rawKeywords) return [];
  return rawKeywords
    .split(',')
    .map((k) => k.trim())
    .filter((k) => {
      if (!k) return false;
      const lower = k.toLowerCase();
      if (
        lower.startsWith('brand_') ||
        lower.startsWith('hfont_') ||
        lower.startsWith('bfont_') ||
        lower.startsWith('font_') ||
        lower.startsWith('aidellex_')
      ) {
        return false;
      }
      return true;
    });
}

/**
 * Builds an SEO-optimal meta description (~120–160 chars) guaranteed free of raw HTML/CSS.
 */
export function buildCleanDescription(
  seoDescription?: string,
  summary?: string,
  rawHtml?: string,
  fallback = 'Explore latest tech product reviews, smartphones, AI tools, and digital news on Aidellex.'
): string {
  const candidates = [
    seoDescription
      ? decodeHtmlEntities(stripNonContentMarkup(seoDescription).replace(/<[^>]+>/g, ' '))
      : '',
    summary
      ? decodeHtmlEntities(stripNonContentMarkup(summary).replace(/<[^>]+>/g, ' '))
      : '',
    rawHtml ? extractCleanPlainText(rawHtml, 260) : '',
    fallback,
  ];

  const chosen =
    candidates.find((c) => c && c.replace(/\s+/g, ' ').trim().length >= 25) || fallback;
  const clean = chosen.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  return clean.slice(0, 157).replace(/\s+\S*$/, '').trim() + '...';
}

/**
 * Converts display dates like "May 30, 2026" or ISO strings into valid ISO-8601 dates for Schema.org.
 */
export function toIsoDate(publishDate?: string, createdAt?: string): string {
  const tryParse = (val?: string): string | null => {
    if (!val) return null;
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString();
    }
    return null;
  };

  return tryParse(createdAt) || tryParse(publishDate) || new Date().toISOString();
}

/**
 * Renders clean, pure semantic HTML (<article> with h1, h2, h3, p, ul/li) for initial
 * server-side responses so Googlebot, Mediapartners-Google (AdSense), and AI crawlers
 * immediately read 100% clean text content with zero CSS/JS coding noise.
 */
export function buildSemanticArticleHtml(params: {
  title: string;
  summary?: string;
  authorName?: string;
  publishDate?: string;
  categoryLabel?: string;
  thumbnail?: string;
  blocks: SemanticTextBlock[];
}): string {
  const { title, summary, authorName, publishDate, categoryLabel, thumbnail, blocks } = params;

  const parts: string[] = [];
  parts.push('<main id="aidellex-ssr-main">');
  parts.push('<article itemscope itemtype="https://schema.org/Article">');
  parts.push('<header>');
  if (categoryLabel) {
    parts.push(`<p>${escapeHtml(categoryLabel)}</p>`);
  }
  parts.push(`<h1 itemprop="headline">${escapeHtml(title)}</h1>`);
  if (summary && summary.trim()) {
    parts.push(`<p itemprop="description">${escapeHtml(summary.trim())}</p>`);
  }
  if (authorName || publishDate) {
    parts.push(
      `<p>${authorName ? `By <span itemprop="author">${escapeHtml(authorName)}</span>` : ''}${
        authorName && publishDate ? ' · ' : ''
      }${publishDate ? `<time itemprop="datePublished">${escapeHtml(publishDate)}</time>` : ''}</p>`
    );
  }
  if (thumbnail && /^https?:\/\//i.test(thumbnail)) {
    parts.push(`<img src="${escapeHtml(thumbnail)}" alt="${escapeHtml(title)}" itemprop="image" />`);
  }
  parts.push('</header>');

  parts.push('<div itemprop="articleBody">');
  let inList = false;
  for (const block of blocks) {
    if (block.type === 'li') {
      if (!inList) {
        parts.push('<ul>');
        inList = true;
      }
      parts.push(`<li>${escapeHtml(block.text)}</li>`);
    } else {
      if (inList) {
        parts.push('</ul>');
        inList = false;
      }
      if (block.type === 'h2') {
        parts.push(`<h2>${escapeHtml(block.text)}</h2>`);
      } else if (block.type === 'h3') {
        parts.push(`<h3>${escapeHtml(block.text)}</h3>`);
      } else {
        parts.push(`<p>${escapeHtml(block.text)}</p>`);
      }
    }
  }
  if (inList) {
    parts.push('</ul>');
  }
  parts.push('</div>');
  parts.push('</article>');
  parts.push('</main>');

  return parts.join('\n');
}
