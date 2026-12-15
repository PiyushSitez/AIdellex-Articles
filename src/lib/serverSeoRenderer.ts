/**
 * Server-Side SEO, AdSense Content Pre-Rendering & Live Sitemap Engine
 *
 * Used by `server.ts` on initial HTTP requests so Googlebot, Mediapartners-Google (AdSense),
 * AdsBot-Google, AI crawlers, and social scrapers receive:
 *   1. Dynamic route-specific <title>, <meta name="description">, <link rel="canonical">,
 *      OpenGraph, Twitter Cards, and rich Schema.org JSON-LD (including full clean `articleBody`).
 *   2. Clean, 100% code-free semantic HTML (<main><article>...) inside `<div id="root">`
 *      so crawlers read the entire article text immediately without executing JavaScript
 *      and without encountering raw HTML/CSS/JS code clutter.
 *   3. Live auto-updating `/sitemap.xml` pulled directly from Supabase.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getArticleBrand, getArticleLink, getCategorySlug, formatBrandUrl } from '../categories';
import {
  SITE_NAME,
  SITE_URL,
  DEFAULT_OG_IMAGE,
  buildCleanDescription,
  buildSemanticArticleHtml,
  countWords,
  escapeHtml,
  extractCleanPlainText,
  extractCleanSemanticBlocks,
  safeJsonLdStringify,
  sanitizePublicKeywords,
  toIsoDate,
} from './seoContentExtractor';

interface RawSupabaseArticleRow {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  content?: string;
  category?: string;
  thumbnail?: string;
  author?: { name?: string; role?: string } | string | null;
  publish_date?: string;
  published_at?: string;
  read_time?: string;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string;
  trending?: boolean;
  latest?: boolean;
  product_type?: string;
  created_at?: string;
  updated_at?: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const ARTICLE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const LIST_TTL_MS = 3 * 60 * 1000;    // 3 minutes
const SITEMAP_TTL_MS = 60 * 1000;     // 1 minute (instant refresh also supported via /api/sitemap/refresh)
const QUERY_TIMEOUT_MS = 3500;

const articleBySlugCache = new Map<string, CacheEntry<RawSupabaseArticleRow | null>>();
let recentArticlesCache: CacheEntry<RawSupabaseArticleRow[]> | null = null;
let sitemapCache: CacheEntry<string> | null = null;

export function invalidateSeoAndSitemapCache(): void {
  sitemapCache = null;
  recentArticlesCache = null;
  articleBySlugCache.clear();
}

let supabaseServerClient: SupabaseClient | null = null;

function getServerSupabase(): SupabaseClient {
  if (supabaseServerClient) return supabaseServerClient;
  const rawUrl = process.env.VITE_SUPABASE_URL || 'https://xftdvhmuzylwzdcmrefk.supabase.co';
  const cleanUrl =
    rawUrl.endsWith('/rest/v1/') || rawUrl.endsWith('/rest/v1')
      ? rawUrl.replace(/\/rest\/v1\/?$/, '')
      : rawUrl;
  const anonKey =
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdGR2aG11enlsd3pkY21yZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDA0ODUsImV4cCI6MjA5NTIxNjQ4NX0.Zcuyaz6d0BT7htYQZ9DoxwM3JgksNSRhCshW7bm70Ps';
  supabaseServerClient = createClient(cleanUrl, anonKey);
  return supabaseServerClient;
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    Promise.resolve(promise)
      .then((val) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

function isRealRow(row: RawSupabaseArticleRow): boolean {
  const title = (row.title || '').toLowerCase();
  const slug = (row.slug || '').toLowerCase();
  if (!title.trim() || !slug.trim()) return false;
  if (title.includes('smoke test') || slug.includes('smoke-test')) return false;
  return true;
}

function extractAuthorName(author: RawSupabaseArticleRow['author']): string {
  if (!author) return 'Aidellex Editorial Team';
  if (typeof author === 'string') return author.trim() || 'Aidellex Editorial Team';
  return author.name?.trim() || 'Aidellex Editorial Team';
}

function resolveAbsoluteImage(img?: string): string {
  if (!img) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(img)) return img;
  if (img.startsWith('/')) return `${SITE_URL}${img}`;
  return DEFAULT_OG_IMAGE;
}

function toArticleLike(row: RawSupabaseArticleRow) {
  return {
    slug: row.slug,
    title: row.title,
    category: row.category || 'tech',
    seoKeywords: row.seo_keywords || '',
    content: row.content || '',
    tags: [] as string[],
  };
}

function extractSlugFromRequestPath(reqPath: string): string | null {
  const cleanPath = (reqPath || '/').split('?')[0].replace(/\/+$/, '') || '/';

  const companyArticleMatch = cleanPath.match(/^\/company\/([^/]+)\/([^/]+)$/i);
  if (companyArticleMatch) return decodeURIComponent(companyArticleMatch[2]);

  const catMatch = cleanPath.match(/^\/category\/([^/]+)\/article\/([^/]+)$/i);
  if (catMatch) return decodeURIComponent(catMatch[2]);

  return null;
}

async function fetchArticleBySlug(slug: string): Promise<RawSupabaseArticleRow | null> {
  const key = slug.toLowerCase().trim();
  const cached = articleBySlugCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const sb = getServerSupabase();
  const res = await withTimeout(
    sb.from('articles').select('*').eq('slug', slug).maybeSingle(),
    QUERY_TIMEOUT_MS,
    { data: null, error: null } as any
  );

  let row: RawSupabaseArticleRow | null = res?.data || null;

  // Case-insensitive fallback if exact slug case differed
  if (!row) {
    const ilikeRes = await withTimeout(
      sb.from('articles').select('*').ilike('slug', slug).maybeSingle(),
      QUERY_TIMEOUT_MS,
      { data: null, error: null } as any
    );
    row = ilikeRes?.data || null;
  }

  if (row && !isRealRow(row)) row = null;

  articleBySlugCache.set(key, {
    value: row,
    expiresAt: Date.now() + ARTICLE_TTL_MS,
  });

  return row;
}

async function fetchRecentArticles(limit = 30): Promise<RawSupabaseArticleRow[]> {
  if (recentArticlesCache && recentArticlesCache.expiresAt > Date.now()) {
    return recentArticlesCache.value.slice(0, limit);
  }

  const sb = getServerSupabase();
  let res = await withTimeout(
    sb
      .from('articles')
      .select(
        'id, slug, title, summary, category, thumbnail, author, publish_date, published_at, read_time, seo_title, seo_description, seo_keywords, trending, latest, product_type, created_at'
      )
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(100),
    QUERY_TIMEOUT_MS,
    { data: [], error: null } as any
  );

  // Fallback if published_at column has not been migrated yet
  if (res?.error && (res.error.code === '42703' || String(res.error.message || '').includes('column'))) {
    res = await withTimeout(
      sb
        .from('articles')
        .select(
          'id, slug, title, summary, category, thumbnail, author, publish_date, read_time, seo_title, seo_description, seo_keywords, trending, latest, product_type, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(100),
      QUERY_TIMEOUT_MS,
      { data: [], error: null } as any
    );
  }

  const getRowPublishTs = (row: RawSupabaseArticleRow): number => {
    const authorPublishedAt =
      typeof row.author === 'string' && row.author.startsWith('{')
        ? (() => { try { return JSON.parse(row.author)?.publishedAt; } catch { return undefined; } })()
        : (row.author && typeof row.author === 'object' ? (row.author as any).publishedAt : undefined);
    for (const candidate of [row.published_at, authorPublishedAt, row.publish_date, row.created_at]) {
      if (candidate) {
        const ts = Date.parse(candidate);
        if (!Number.isNaN(ts)) return ts;
      }
    }
    return 0;
  };

  const rows: RawSupabaseArticleRow[] = Array.isArray(res?.data)
    ? [...res.data.filter(isRealRow)].sort((a, b) => getRowPublishTs(b) - getRowPublishTs(a))
    : [];

  recentArticlesCache = {
    value: rows,
    expiresAt: Date.now() + LIST_TTL_MS,
  };

  return rows.slice(0, limit);
}

function buildSeoHeadTags(params: {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  keywords?: string[];
  noindex?: boolean;
  publishedTime?: string;
  section?: string;
  jsonLd: Record<string, unknown>[];
}): string {
  const {
    title,
    description,
    canonicalUrl,
    ogType = 'website',
    ogImage = DEFAULT_OG_IMAGE,
    keywords = [],
    noindex = false,
    publishedTime,
    section,
    jsonLd,
  } = params;

  const robots = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const lines: string[] = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<meta name="googlebot" content="${robots}" />`,
  ];

  if (keywords.length > 0) {
    lines.push(`<meta name="keywords" content="${escapeHtml(keywords.join(', '))}" />`);
  }

  lines.push(`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);

  // OpenGraph
  lines.push(`<meta property="og:type" content="${ogType}" />`);
  lines.push(`<meta property="og:site_name" content="${SITE_NAME}" />`);
  lines.push(`<meta property="og:title" content="${escapeHtml(title)}" />`);
  lines.push(`<meta property="og:description" content="${escapeHtml(description)}" />`);
  lines.push(`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  lines.push(`<meta property="og:image" content="${escapeHtml(ogImage)}" />`);

  if (ogType === 'article' && publishedTime) {
    lines.push(`<meta property="article:published_time" content="${escapeHtml(publishedTime)}" />`);
  }
  if (ogType === 'article' && section) {
    lines.push(`<meta property="article:section" content="${escapeHtml(section)}" />`);
  }

  // Twitter / X
  lines.push(`<meta name="twitter:card" content="summary_large_image" />`);
  lines.push(`<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  lines.push(`<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  lines.push(`<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`);

  // Schema.org JSON-LD blocks
  for (const schema of jsonLd) {
    lines.push(
      `<script type="application/ld+json" data-aidellex-seo="true">${safeJsonLdStringify(schema)}</script>`
    );
  }

  return lines.join('\n    ');
}

function buildListingSemanticHtml(params: {
  heading: string;
  description: string;
  articles: RawSupabaseArticleRow[];
}): string {
  const { heading, description, articles } = params;
  const items = articles
    .slice(0, 24)
    .map((art) => {
      const href = getArticleLink(toArticleLike(art));
      const desc = buildCleanDescription(art.seo_description, art.summary, undefined, '');
      return `<li><article><h2><a href="${escapeHtml(href)}">${escapeHtml(art.title)}</a></h2>${
        desc ? `<p>${escapeHtml(desc)}</p>` : ''
      }</article></li>`;
    })
    .join('\n');

  return `<main id="aidellex-ssr-main">
  <header>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(description)}</p>
    <nav aria-label="Primary Navigation">
      <a href="/">Home</a> |
      <a href="/company">Company</a> |
      <a href="/trending">Trending</a> |
      <a href="/latest">Latest</a> |
      <a href="/about">About</a> |
      <a href="/contact">Contact</a> |
      <a href="/privacy">Privacy Policy</a> |
      <a href="/terms">Terms &amp; Conditions</a>
    </nav>
  </header>
  ${items ? `<section><ul>${items}</ul></section>` : ''}
</main>`;
}

function injectIntoHtmlTemplate(
  templateHtml: string,
  headTags: string,
  ssrBodyHtml: string
): string {
  let out = templateHtml;

  const headMarkerRegex = /<!--\s*AIDELLEX_SEO_HEAD_START\s*-->[\s\S]*?<!--\s*AIDELLEX_SEO_HEAD_END\s*-->/;
  if (headMarkerRegex.test(out)) {
    out = out.replace(
      headMarkerRegex,
      `<!-- AIDELLEX_SEO_HEAD_START -->\n    ${headTags}\n    <!-- AIDELLEX_SEO_HEAD_END -->`
    );
  } else {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, headTags);
  }

  const rootMarkerRegex = /<!--\s*AIDELLEX_SSR_CONTENT\s*-->/;
  if (rootMarkerRegex.test(out)) {
    out = out.replace(rootMarkerRegex, ssrBodyHtml);
  } else {
    out = out.replace('<div id="root"></div>', `<div id="root">${ssrBodyHtml}</div>`);
  }

  return out;
}

const DEFAULT_ACTIVE_BRANDS = new Set<string>([
  'apple',
  'samsung',
  'vivo',
  'xiaomi',
  'oneplus',
  'realme',
  'oppo',
  'google-pixel',
]);

let activeBrandsCache: CacheEntry<Set<string>> | null = null;

async function getActiveBrandSet(): Promise<Set<string>> {
  if (activeBrandsCache && activeBrandsCache.expiresAt > Date.now()) {
    return activeBrandsCache.value;
  }
  const brands = new Set<string>(DEFAULT_ACTIVE_BRANDS);
  const sb = getServerSupabase();
  const res = await withTimeout(
    sb.from('smartphones').select('name, brand').limit(100),
    QUERY_TIMEOUT_MS,
    { data: [], error: null } as any
  );
  if (Array.isArray(res?.data)) {
    for (const item of res.data) {
      const normalized = normalizeBrandSlug(item?.brand || item?.name || '');
      if (normalized) brands.add(normalized);
    }
  }
  activeBrandsCache = { value: brands, expiresAt: Date.now() + LIST_TTL_MS };
  return brands;
}

function buildNotFoundSeoResponse(templateHtml: string): { html: string; status: number } {
  const head = buildSeoHeadTags({
    title: 'Page Not Found | Aidellex',
    description: 'The requested page could not be found on Aidellex.',
    canonicalUrl: SITE_URL,
    noindex: true,
    jsonLd: [],
  });
  const bodyHtml = `<main id="aidellex-ssr-main"><h1>Page Not Found</h1><p>The page you are looking for does not exist or is no longer available on Aidellex.</p><p><a href="/">Back to Home</a></p></main>`;
  return {
    html: injectIntoHtmlTemplate(templateHtml, head, bodyHtml),
    status: 404,
  };
}

/**
 * Generates crawler-ready initial HTML + HTTP status (200 for live pages, 404 for removed/unknown routes).
 */
export async function renderSeoResponseForPath(
  reqPath: string,
  templateHtml: string
): Promise<{ html: string; status: number }> {
  const cleanPath = (reqPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const lowPath = cleanPath.toLowerCase();

  // 1. Owner Admin routes — strictly noindex, no SSR content leak
  if (lowPath.startsWith('/admin-financerevealex')) {
    const head = buildSeoHeadTags({
      title: 'Admin Console | Aidellex',
      description: 'Aidellex administration console.',
      canonicalUrl: SITE_URL,
      noindex: true,
      jsonLd: [],
    });
    return { html: injectIntoHtmlTemplate(templateHtml, head, ''), status: 200 };
  }

  // Block public /admin-ai or /admin/faqs or other unknown /admin* paths from search indexing
  if (lowPath.startsWith('/admin')) {
    return buildNotFoundSeoResponse(templateHtml);
  }

  // 2. Article Detail Route — Inject full clean article text, meta tags & Article JSON-LD
  const slug = extractSlugFromRequestPath(cleanPath);
  if (slug) {
    const row = await fetchArticleBySlug(slug);
    if (row) {
      const artLike = toArticleLike(row);
      const canonicalPath = getArticleLink(artLike);
      const canonicalUrl = `${SITE_URL}${canonicalPath}`;
      const blocks = extractCleanSemanticBlocks(row.content || '');
      const plainBody = extractCleanPlainText(row.content || '');
      const description = buildCleanDescription(row.seo_description, row.summary, row.content);
      const publicKeywords = sanitizePublicKeywords(row.seo_keywords);
      const authorName = extractAuthorName(row.author);
      const isoDate = toIsoDate(row.published_at || row.publish_date, row.created_at);
      const isoModified = toIsoDate(row.updated_at || row.published_at || row.publish_date, row.updated_at || row.created_at);
      const imageUrl = resolveAbsoluteImage(row.thumbnail);
      const categorySlug = getCategorySlug(row.category || 'tech');
      const brand = categorySlug === 'Mobile_Tech' ? getArticleBrand(artLike) : '';
      const sectionLabel =
        categorySlug === 'Mobile_Tech' && brand
          ? `${brand.replace(/-/g, ' ').toUpperCase()} Tech`
          : categorySlug.replace(/-/g, ' ');

      const rawTitle = (row.seo_title || row.title || '').trim();
      const fullTitle = rawTitle.toLowerCase().includes('aidellex')
        ? rawTitle
        : `${rawTitle} | Aidellex`;

      const wordCount = countWords(plainBody || row.summary || '');

      const articleSchema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
        headline: row.title,
        description,
        image: [imageUrl],
        datePublished: isoDate,
        dateModified: isoModified,
        author: {
          '@type': 'Person',
          name: authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          logo: {
            '@type': 'ImageObject',
            url: DEFAULT_OG_IMAGE,
          },
        },
        articleSection: sectionLabel,
        inLanguage: 'en',
      };

      if (publicKeywords.length > 0) {
        articleSchema.keywords = publicKeywords.join(', ');
      }
      if (wordCount > 0) {
        articleSchema.wordCount = wordCount;
      }
      if (plainBody.length > 20) {
        articleSchema.articleBody = plainBody;
      }

      const breadcrumbItems: Record<string, unknown>[] = [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      ];
      if (categorySlug === 'Mobile_Tech') {
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: 2,
          name: 'Company',
          item: `${SITE_URL}/company`,
        });
        if (brand) {
          breadcrumbItems.push({
            '@type': 'ListItem',
            position: 3,
            name: brand.toUpperCase(),
            item: `${SITE_URL}/company/${formatBrandUrl(brand)}`,
          });
        }
      } else {
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: 2,
          name: 'Latest Articles',
          item: `${SITE_URL}/latest`,
        });
      }
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: breadcrumbItems.length + 1,
        name: row.title,
        item: canonicalUrl,
      });

      const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      };

      const head = buildSeoHeadTags({
        title: fullTitle,
        description,
        canonicalUrl,
        ogType: 'article',
        ogImage: imageUrl,
        keywords: publicKeywords,
        publishedTime: isoDate,
        section: sectionLabel,
        jsonLd: [articleSchema, breadcrumbSchema],
      });

      const ssrArticleHtml = buildSemanticArticleHtml({
        title: row.title,
        summary: row.summary,
        authorName,
        publishDate: row.publish_date || isoDate.slice(0, 10),
        categoryLabel: sectionLabel,
        thumbnail: imageUrl,
        blocks,
      });

      return { html: injectIntoHtmlTemplate(templateHtml, head, ssrArticleHtml), status: 200 };
    }
    return buildNotFoundSeoResponse(templateHtml);
  }

  // 3. Static Trust / Policy Pages (strictly live routes only)
  const staticTrustPages: Record<
    string,
    { title: string; heading: string; description: string; body: string; canonicalPath: string }
  > = {
    '/about': {
      title: 'About Aidellex – Tech Reviews, AI & Innovation Media',
      heading: 'About Aidellex',
      description:
        'Learn about Aidellex, our editorial standards, and our mission to deliver clear tech product reviews, smartphone comparisons, and AI updates.',
      body: 'Aidellex is an independent technology and digital media publication covering smartphones, flagship device reviews, Apple, Samsung, Google Pixel, Xiaomi, OnePlus, wearables, artificial intelligence tools, and modern digital innovation in clear, reader-friendly language.',
      canonicalPath: '/about',
    },
    '/contact': {
      title: 'Contact Aidellex – Editorial & Reader Support',
      heading: 'Contact Aidellex',
      description:
        'Contact the Aidellex editorial team for tech news tips, corrections, partnerships, or reader support.',
      body: 'Have a question, product review request, correction, or partnership inquiry? Reach out to the Aidellex editorial team through our contact page and we will respond promptly.',
      canonicalPath: '/contact',
    },
    '/privacy': {
      title: 'Privacy Policy | Aidellex',
      heading: 'Privacy Policy',
      description:
        'Read the Aidellex Privacy Policy explaining how we handle data, cookies, Google Analytics, and Google AdSense advertising preferences.',
      body: 'Aidellex respects reader privacy. This Privacy Policy explains what information is collected when you visit aidellex.in, how cookies, Google Analytics, and Google AdSense third-party vendors operate, and how users can manage ad personalization and privacy choices.',
      canonicalPath: '/privacy',
    },
    '/terms': {
      title: 'Terms & Conditions | Aidellex',
      heading: 'Terms & Conditions',
      description:
        'Review the Aidellex Terms and Conditions governing content usage, editorial disclaimers, and website policies.',
      body: 'By accessing aidellex.in, you agree to these Terms and Conditions. All articles, reviews, and guides published on Aidellex are provided for informational and educational purposes.',
      canonicalPath: '/terms',
    },
  };

  if (staticTrustPages[lowPath]) {
    const p = staticTrustPages[lowPath];
    const canonicalUrl = `${SITE_URL}${p.canonicalPath}`;
    const head = buildSeoHeadTags({
      title: p.title,
      description: p.description,
      canonicalUrl,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: p.title,
          description: p.description,
          url: canonicalUrl,
        },
      ],
    });
    const bodyHtml = `<main id="aidellex-ssr-main"><article><h1>${escapeHtml(p.heading)}</h1><p>${escapeHtml(p.body)}</p></article></main>`;
    return { html: injectIntoHtmlTemplate(templateHtml, head, bodyHtml), status: 200 };
  }

  // 4. Strict Live Listing Pages: `/`, `/trending`, `/latest`, `/company`, and `/company/:validBrand`
  const isCompanyBrandRoute = /^\/company\/[^/]+$/i.test(cleanPath);
  const isValidListingRoute =
    cleanPath === '/' ||
    lowPath === '/trending' ||
    lowPath === '/latest' ||
    lowPath === '/company' ||
    isCompanyBrandRoute;

  if (!isValidListingRoute) {
    return buildNotFoundSeoResponse(templateHtml);
  }

  if (isCompanyBrandRoute) {
    const rawSegment = cleanPath.split('/').filter(Boolean)[1] || '';
    const normalizedBrand = normalizeBrandSlug(rawSegment);
    const activeBrands = await getActiveBrandSet();
    if (!normalizedBrand || !activeBrands.has(normalizedBrand)) {
      return buildNotFoundSeoResponse(templateHtml);
    }
  }

  const recentArticles = await fetchRecentArticles(30);

  let pageTitle = 'Aidellex – Latest Tech Products, Reviews, Smartphones & AI News';
  let pageHeading = 'Explore the Latest in Tech Products & News';
  let pageDescription =
    'Explore the latest tech products, flagship smartphone reviews, Apple, Samsung, Google Pixel launches, and AI innovation news on Aidellex.';
  let canonicalPath = '/';
  let listArticles = recentArticles;

  if (lowPath === '/trending') {
    pageTitle = 'Trending Tech Articles & Smartphone Reviews | Aidellex';
    pageHeading = 'Trending';
    pageDescription =
      'Read the most popular trending tech articles, flagship smartphone reviews, wearables, and AI innovations on Aidellex.';
    canonicalPath = '/trending';
    const tr = recentArticles.filter((a) => a.trending);
    if (tr.length > 0) listArticles = tr;
  } else if (lowPath === '/latest') {
    pageTitle = 'Latest Tech News, Product Launches & Guides | Aidellex';
    pageHeading = 'Latest Tech Articles';
    pageDescription =
      'Stay updated with the latest published tech product reviews, launches, smartphones, and digital guides on Aidellex.';
    canonicalPath = '/latest';
  } else if (lowPath === '/company') {
    pageTitle = 'Tech Companies & Brands – Apple, Samsung, Xiaomi & More | Aidellex';
    pageHeading = 'Top Tech Companies';
    pageDescription =
      'Browse articles by top technology companies including Apple, Samsung, Google Pixel, Xiaomi, OnePlus, Vivo, OPPO, and Realme on Aidellex.';
    canonicalPath = '/company';
  } else if (isCompanyBrandRoute) {
    const parts = cleanPath.split('/').filter(Boolean);
    const rawSegment = parts[parts.length - 1] || 'Tech';
    const label = rawSegment
      .replace(/_Company$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    pageTitle = `${label} Articles, Reviews & Latest News | Aidellex`;
    pageHeading = label;
    pageDescription = `Explore in-depth ${label} reviews, product launches, buying guides, and technology updates on Aidellex.`;
    canonicalPath = `/company/${formatBrandUrl(rawSegment)}`;
  }

  const canonicalUrl = `${SITE_URL}${canonicalPath === '/' ? '' : canonicalPath}`;

  const schemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: DEFAULT_OG_IMAGE },
    },
    {
      '@context': 'https://schema.org',
      '@type': canonicalPath === '/' ? 'WebSite' : 'CollectionPage',
      name: pageTitle,
      url: canonicalUrl,
      description: pageDescription,
    },
  ];

  if (listArticles.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: pageHeading,
      itemListElement: listArticles.slice(0, 15).map((art, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}${getArticleLink(toArticleLike(art))}`,
        name: art.title,
      })),
    });
  }

  const head = buildSeoHeadTags({
    title: pageTitle,
    description: pageDescription,
    canonicalUrl,
    keywords: [
      'Aidellex',
      'tech news',
      'smartphone reviews',
      'Apple',
      'Samsung',
      'Google Pixel',
      'Xiaomi',
      'OnePlus',
      'AI tools',
    ],
    jsonLd: schemas,
  });

  const ssrListHtml = buildListingSemanticHtml({
    heading: pageHeading,
    description: pageDescription,
    articles: listArticles,
  });

  return { html: injectIntoHtmlTemplate(templateHtml, head, ssrListHtml), status: 200 };
}

export async function renderSeoHtmlForPath(
  reqPath: string,
  templateHtml: string
): Promise<string> {
  const { html } = await renderSeoResponseForPath(reqPath, templateHtml);
  return html;
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}

function normalizeBrandSlug(raw: string): string {
  const clean = (raw || '').toLowerCase().trim().replace(/_company$/i, '');
  if (!clean) return '';
  if (clean === 'iphone' || clean === 'apple') return 'apple';
  if (clean === 'xiaomic' || clean === 'xiaomy' || clean === 'xiaomi' || clean === 'redmi' || clean === 'poco') return 'xiaomi';
  if (clean === 'google' || clean === 'pixel' || clean === 'google-pixel' || clean === 'google_pixel') return 'google-pixel';
  return clean.replace(/\s+/g, '-');
}

/**
 * Generates an always-fresh dynamic XML sitemap directly from Supabase articles & active brands.
 */
export async function generateLiveSitemapXml(forceRefresh = false): Promise<string> {
  if (!forceRefresh && sitemapCache && sitemapCache.expiresAt > Date.now()) {
    return sitemapCache.value;
  }

  const urls: Array<{ loc: string; lastmod?: string; changefreq: string; priority: string }> = [];
  const seen = new Set<string>();
  const addUrl = (loc: string, changefreq: string, priority: string, lastmod?: string) => {
    const normalizedLoc = loc.replace(/\/+$/, '') || SITE_URL;
    if (seen.has(normalizedLoc)) return;
    seen.add(normalizedLoc);
    urls.push({ loc: normalizedLoc, changefreq, priority, lastmod });
  };

  const sb = getServerSupabase();

  // Fetch live published articles & active smartphone brands in parallel
  const [articlesRes, brandsRes] = await Promise.all([
    withTimeout(
      sb
        .from('articles')
        .select('id, slug, title, category, seo_keywords, created_at')
        .order('created_at', { ascending: false })
        .limit(5000),
      QUERY_TIMEOUT_MS,
      { data: [], error: null } as any
    ),
    withTimeout(
      sb
        .from('smartphones')
        .select('id, name, brand')
        .limit(100),
      QUERY_TIMEOUT_MS,
      { data: [], error: null } as any
    ),
  ]);

  const rows: RawSupabaseArticleRow[] = Array.isArray(articlesRes?.data)
    ? articlesRes.data.filter(isRealRow)
    : [];

  const newestArticleDate = rows[0]?.created_at
    ? new Date(rows[0].created_at).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];

  // 1. Clean canonical static routes
  const staticRoutes = [
    { path: '', priority: '1.0', freq: 'daily', lastmod: newestArticleDate },
    { path: '/latest', priority: '0.9', freq: 'daily', lastmod: newestArticleDate },
    { path: '/company', priority: '0.85', freq: 'daily', lastmod: newestArticleDate },
    { path: '/about', priority: '0.7', freq: 'monthly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/privacy', priority: '0.5', freq: 'monthly' },
    { path: '/terms', priority: '0.5', freq: 'monthly' },
  ];
  staticRoutes.forEach((r) => addUrl(`${SITE_URL}${r.path}`, r.freq, r.priority, r.lastmod));

  // 2. Active tech brand company directories (/company/apple, /company/samsung, etc.)
  const activeBrands = new Set<string>([
    'apple',
    'samsung',
    'vivo',
    'xiaomi',
    'oneplus',
    'realme',
    'oppo',
    'google-pixel',
  ]);
  if (Array.isArray(brandsRes?.data)) {
    for (const item of brandsRes.data) {
      const normalized = normalizeBrandSlug(item?.brand || item?.name || '');
      if (normalized) activeBrands.add(normalized);
    }
  }
  activeBrands.forEach((b) =>
    addUrl(`${SITE_URL}/company/${formatBrandUrl(b)}`, 'weekly', '0.8', newestArticleDate)
  );

  // 3. Every live published article from Supabase (automatically updates on every post/edit/delete)
  for (const art of rows) {
    const href = getArticleLink(toArticleLike(art));
    const dateVal = art.created_at;
    const lastmod = dateVal ? new Date(dateVal).toISOString().split('T')[0] : newestArticleDate;
    addUrl(`${SITE_URL}${href}`, 'weekly', '0.9', lastmod);
  }

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const u of urls) {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(u.loc)}</loc>\n`;
    if (u.lastmod) {
      xml += `    <lastmod>${u.lastmod}</lastmod>\n`;
    }
    xml += `    <changefreq>${u.changefreq}</changefreq>\n`;
    xml += `    <priority>${u.priority}</priority>\n`;
    xml += '  </url>\n';
  }
  xml += '</urlset>\n';

  sitemapCache = {
    value: xml,
    expiresAt: Date.now() + SITEMAP_TTL_MS,
  };

  return xml;
}
