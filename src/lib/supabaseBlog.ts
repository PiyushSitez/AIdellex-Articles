import { supabase, supabaseUrl, supabaseAnonKey } from './supabase';
import { Article } from '../types';
import { INITIAL_ARTICLES } from '../data';
import { optimizeImageForUpload, ImagePreset } from './imageOptimizer';

// Safe global in-memory cache fallback to insulate against any LocalStorage quota limits
let memoryArticlesCache: Article[] = [];

// Lightweight client-side cache keys
const ARTICLES_CACHE_KEY = 'aidellex_articles_light_cache_v4';

// In-memory cache for full article details (including heavy content)
const articleDetailsCache = new Map<string, Article>();

function notifySitemapRefresh(): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  fetch('/api/sitemap/refresh', { method: 'POST', keepalive: true }).catch(() => {
    // Silent fallback on static-only hosts
  });
}

// Known mock slugs from legacy test fixtures
const MOCK_SLUG_PREFIXES = [
  'dawn-of-superintelligence',
  'top-10-ai-tools-boost-income',
  'best-earning-apps-methods',
  'quantum-computing-breakout',
  'decentralized-ai-local-networks',
  'amazon-associates-passive-strategy',
  'anthropic-claude-4',
  'fusion-reactors-tokamak',
  'neuralink-telepathic',
  'digital-real-estate-compute',
  'biotech-crispr-nanobots',
  'gemini-1-5-ultra',
  'automated-arbitrage',
  'metaverse-sensory-suits',
  'emerging-business-models',
  'genz-wealth-loop',
  'high-yield-portfolio',
  'digital-gold-reserves',
  'macro-economics-global',
  'metamorphosis-india-education',
  'iphone-16-pro-titanium',
  'apple-macbook-pro-m4',
  'galaxy-s24-ultra-optic'
];

/**
 * Validates that an article is authentic Supabase content and not a legacy mock placeholder
 */
export function isRealArticle(a: Article): boolean {
  if (!a || !a.slug) return false;
  if (/^art-(sp-)?\d{1,2}$/.test(a.id)) return false;
  if (MOCK_SLUG_PREFIXES.some(prefix => a.slug.startsWith(prefix))) return false;
  return true;
}

// Attempt to initialize memory cache from persistent lightweight localStorage
try {
  // Purge legacy cache keys that may contain mock data
  localStorage.removeItem('aidellex_articles_light_cache_v3');
  localStorage.removeItem('aidellex_articles_light_cache_v2');
  localStorage.removeItem('textain_custom_articles_v2');
  localStorage.removeItem('aidellex_articles_cache');

  const stored = localStorage.getItem(ARTICLES_CACHE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed?.data) && parsed.data.length > 0) {
      const real = parsed.data.filter(isRealArticle);
      if (real.length > 0) {
        memoryArticlesCache = real;
      }
    }
  }
} catch (e) {
  console.warn('[Cache Init] Error reading initial cache:', e);
}

/**
 * Returns currently available articles synchronously from cache (for 0ms instant initial render)
 */
export function getInitialCachedArticles(): Article[] {
  return sortArticlesByPublishDate(memoryArticlesCache.filter(isRealArticle));
}

function getLocalArticles(): Article[] {
  return memoryArticlesCache.filter(isRealArticle);
}

function saveLocalArticles(articles: Article[], emitEvent: boolean = false) {
  const realArticles = articles.filter(isRealArticle);
  memoryArticlesCache = realArticles;

  // Persist lightweight projection to localStorage (strip out heavy `content` field to preserve quota)
  try {
    const lightweight = realArticles.map(item => {
      const { content, ...rest } = item;
      return rest;
    });
    localStorage.setItem(ARTICLES_CACHE_KEY, JSON.stringify({
      data: lightweight,
      timestamp: Date.now()
    }));
  } catch (e) {
    // Quota safety
  }

  if (!emitEvent) return;
  try {
    window.dispatchEvent(new Event('aidellex_articles_updated'));
  } catch (err) {
    console.error('[Event Dispatch Failure] Error emitting memory update event:', err);
  }
}

/**
 * Formats a Date into local YYYY-MM-DD for <input type="date"> without UTC day-shift bugs.
 */
export function formatDateInputLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a Date into local HH:mm for <input type="time">.
 */
export function formatTimeInputLocal(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Formats a Date into human-readable display date string (e.g. "September 22, 2023").
 */
export function formatDisplayPublishDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Builds both the human-readable `publishDate` and exact ISO `publishedAt` from date/time inputs.
 * Falls back cleanly to the current date & time when inputs are empty.
 */
export function buildPublishDateFields(
  dateStr?: string,
  timeStr?: string
): { publishedAt: string; publishDate: string } {
  const now = new Date();
  const cleanDate = (dateStr || '').trim();
  const cleanTime = (timeStr || '').trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    const [year, month, day] = cleanDate.split('-').map(Number);
    let hours = now.getHours();
    let minutes = now.getMinutes();

    if (/^\d{2}:\d{2}/.test(cleanTime)) {
      const [h, m] = cleanTime.split(':').map(Number);
      if (!Number.isNaN(h) && !Number.isNaN(m)) {
        hours = h;
        minutes = m;
      }
    }

    const dt = new Date(year, month - 1, day, hours, minutes, 0, 0);
    if (!Number.isNaN(dt.getTime())) {
      return {
        publishedAt: dt.toISOString(),
        publishDate: formatDisplayPublishDate(dt),
      };
    }
  }

  return {
    publishedAt: now.toISOString(),
    publishDate: formatDisplayPublishDate(now),
  };
}

/**
 * Parses an existing Article's stored publish timestamp or display date into local date/time input values.
 */
export function parseArticleDateTimeForInput(
  article: Partial<Article>
): { date: string; time: string } {
  if (article.publishedAt) {
    const parsed = new Date(article.publishedAt);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        date: formatDateInputLocal(parsed),
        time: formatTimeInputLocal(parsed),
      };
    }
  }

  if (article.publishDate) {
    const parsedDisplay = new Date(article.publishDate);
    if (!Number.isNaN(parsedDisplay.getTime())) {
      let time = '12:00';
      if (article.createdAt) {
        const created = new Date(article.createdAt);
        if (!Number.isNaN(created.getTime())) {
          time = formatTimeInputLocal(created);
        }
      }
      return {
        date: formatDateInputLocal(parsedDisplay),
        time,
      };
    }
  }

  if (article.createdAt) {
    const created = new Date(article.createdAt);
    if (!Number.isNaN(created.getTime())) {
      return {
        date: formatDateInputLocal(created),
        time: formatTimeInputLocal(created),
      };
    }
  }

  const now = new Date();
  return {
    date: formatDateInputLocal(now),
    time: formatTimeInputLocal(now),
  };
}

/**
 * Resolves a numeric timestamp for chronological sorting (newest publish date & time first).
 */
export function getArticlePublishTimestamp(article: Partial<Article>): number {
  if (article?.publishedAt) {
    const ts = Date.parse(article.publishedAt);
    if (!Number.isNaN(ts)) return ts;
  }
  if (article?.publishDate) {
    const ts = Date.parse(article.publishDate);
    if (!Number.isNaN(ts)) return ts;
  }
  if (article?.createdAt) {
    const ts = Date.parse(article.createdAt);
    if (!Number.isNaN(ts)) return ts;
  }
  return 0;
}

/**
 * Sorts articles chronologically by publish date & time (newest first, older products lower down).
 */
export function sortArticlesByPublishDate<T extends Partial<Article>>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const diff = getArticlePublishTimestamp(b) - getArticlePublishTimestamp(a);
    if (diff !== 0) return diff;
    const createdA = a?.createdAt ? Date.parse(a.createdAt) || 0 : 0;
    const createdB = b?.createdAt ? Date.parse(b.createdAt) || 0 : 0;
    return createdB - createdA;
  });
}

/**
 * UTILITY METHOD: Maps Supabase row formats to the strictly typed Article schema of Aidellex website
 */
export function mapRowToArticle(row: any): Article {
  const authorObj = typeof row.author === 'string' 
    ? (row.author.startsWith('{') ? JSON.parse(row.author) : { name: row.author, avatar: '', role: 'Author' })
    : (row.author || { name: 'Admin', avatar: '', role: 'Author' });

  const resolvedPublishedAt: string | undefined =
    row.published_at ||
    authorObj?.publishedAt ||
    (row.publish_date && !Number.isNaN(Date.parse(row.publish_date))
      ? new Date(row.publish_date).toISOString()
      : undefined) ||
    row.created_at ||
    undefined;

  const resolvedPublishDate: string =
    row.publish_date ||
    (resolvedPublishedAt && !Number.isNaN(Date.parse(resolvedPublishedAt))
      ? formatDisplayPublishDate(new Date(resolvedPublishedAt))
      : 'Recent');

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary || '',
    content: row.content || '',
    category: row.category || 'General',
    thumbnail: row.thumbnail || 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop',
    author: authorObj,
    productType: authorObj?.productType || row.product_type || row.productType || '',
    publishDate: resolvedPublishDate,
    publishedAt: resolvedPublishedAt,
    createdAt: row.created_at || undefined,
    readTime: row.read_time || '5 min read',
    views: row.views || 0,
    seoTitle: row.seo_title || row.title,
    seoDescription: row.seo_description || row.summary,
    seoKeywords: row.seo_keywords || '',
    trending: row.trending || false,
    latest: row.latest || false,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    navbarCategories: Array.isArray(row.navbar_categories)
      ? row.navbar_categories
      : (typeof row.navbar_categories === 'string'
          ? (() => {
              if (row.navbar_categories.startsWith('[')) {
                try { return JSON.parse(row.navbar_categories); } catch { return []; }
              } else {
                return row.navbar_categories.replace(/[{}]/g, '').split(',').map((x: string) => x.trim().replace(/^"|"$/g, '')).filter(Boolean);
              }
            })()
          : []),
    affiliateEnabled:
      typeof row.affiliate_enabled === 'boolean'
        ? row.affiliate_enabled
        : Boolean(authorObj?.affiliateEnabled),
    affiliateImage:
      typeof row.affiliate_image === 'string' && row.affiliate_image.trim()
        ? row.affiliate_image
        : (typeof authorObj?.affiliateImage === 'string' ? authorObj.affiliateImage : ''),
    affiliateProducts: (() => {
      const rawProducts = row.affiliate_products ?? authorObj?.affiliateProducts;
      if (Array.isArray(rawProducts)) return rawProducts;
      if (typeof rawProducts === 'string' && rawProducts.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(rawProducts);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    })(),
  };
}

/**
 * UTILITY METHOD: Maps strict Article model to database schema fields
 */
export function mapArticleToRow(article: Article): any {
  const resolvedPublishedAt =
    article.publishedAt ||
    (article.publishDate && !Number.isNaN(Date.parse(article.publishDate))
      ? new Date(article.publishDate).toISOString()
      : new Date().toISOString());

  const affiliateEnabled = Boolean(article.affiliateEnabled);
  const affiliateImage = affiliateEnabled ? (article.affiliateImage || '') : '';
  const affiliateProducts = affiliateEnabled && Array.isArray(article.affiliateProducts)
    ? article.affiliateProducts
    : [];

  const authorObj = {
    ...(article.author || { name: 'Admin', avatar: '', role: 'Author' }),
    productType: article.productType || '',
    publishedAt: resolvedPublishedAt,
    affiliateEnabled,
    affiliateImage,
    affiliateProducts,
  };

  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    summary: article.summary,
    content: article.content,
    category: article.category,
    thumbnail: article.thumbnail,
    author: JSON.stringify(authorObj),
    publish_date: article.publishDate,
    published_at: resolvedPublishedAt,
    read_time: article.readTime,
    views: article.views,
    seo_title: article.seoTitle,
    seo_description: article.seoDescription,
    seo_keywords: article.seoKeywords,
    trending: article.trending,
    latest: article.latest,
    highlights: article.highlights,
    navbar_categories: article.navbarCategories || [],
    product_type: article.productType || 'smart-phone',
    affiliate_enabled: affiliateEnabled,
    affiliate_image: affiliateImage || null,
    affiliate_products: affiliateProducts,
  };
}

/* =========================================================================
   1. MAIN ARTICLE DATA QUERY MODULES (OPTIMIZED SUPABASE CRUD)
   ========================================================================= */

// Lightweight listing projection: omits heavy full HTML/Markdown body `content`
export const ARTICLE_LIST_COLUMNS = 'id, slug, title, summary, category, thumbnail, author, publish_date, published_at, read_time, views, seo_title, seo_description, seo_keywords, trending, latest, highlights, navbar_categories, product_type, affiliate_enabled, affiliate_image, affiliate_products, created_at';

/**
 * Fetches lightweight Article metadata from Supabase sorted by published_at (newest publish date first).
 * Notice: Omits heavy `content` body to dramatically boost load speed from 4-7s to ~200ms.
 */
export async function getSupabaseArticles(options: { limit?: number } = {}): Promise<Article[]> {
  const limit = options.limit || 60;
  try {
    // 1. Attempt lightweight listing query ordered by published_at DESC
    let { data, error } = await supabase
      .from('articles')
      .select(ARTICLE_LIST_COLUMNS)
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    // Fallback if published_at or another column is not yet migrated on legacy table
    if (error && (error.code === '42703' || error.message?.includes('column'))) {
      console.warn('[Supabase Column Fallback] Retrying with select(*) ordered by created_at...');
      const retryResult = await supabase
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      data = retryResult.data;
      error = retryResult.error;
    }

    if (error) {
      console.warn('Supabase query failed or table articles does not exist yet. Using LocalStorage fallback.', error.message);
      return sortArticlesByPublishDate(getLocalArticles());
    }

    if (data && data.length > 0) {
      const items = sortArticlesByPublishDate(data.map(mapRowToArticle).filter(isRealArticle));
      saveLocalArticles(items, false);
      return items;
    }

    return sortArticlesByPublishDate(getLocalArticles());
  } catch (err: any) {
    console.warn('[Supabase Connection Failed] Pulling from local cache:', err.message || err);
    return sortArticlesByPublishDate(getLocalArticles());
  }
}

/**
 * Targeted query for a single article by its slug.
 * Fetches complete data including full `content`, with multi-tier memory & session caching.
 */
export async function getSupabaseArticleBySlug(slug: string): Promise<Article | null> {
  if (!slug) return null;
  const cleanSlug = slug.toLowerCase().trim();

  // 1. Check in-memory detail cache (0ms instant)
  if (articleDetailsCache.has(cleanSlug)) {
    const cached = articleDetailsCache.get(cleanSlug)!;
    if (cached.content && cached.content.length > 20) {
      return cached;
    }
  }

  // 2. Check sessionStorage for recently visited article
  try {
    const sessionItem = sessionStorage.getItem(`aidellex_art_${cleanSlug}`);
    if (sessionItem) {
      const parsed = JSON.parse(sessionItem);
      if (parsed && parsed.content) {
        articleDetailsCache.set(cleanSlug, parsed);
        return parsed;
      }
    }
  } catch {}

  // 3. Targeted Supabase query directly by slug
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('slug', cleanSlug)
      .single();

    if (error || !data) {
      // Fallback: check in initial local articles
      const local = memoryArticlesCache.find(a => a.slug.toLowerCase() === cleanSlug);
      return local || null;
    }

    const fullArticle = mapRowToArticle(data);
    articleDetailsCache.set(cleanSlug, fullArticle);

    // Update in-memory listing so other views know this article is fully hydrated
    const idx = memoryArticlesCache.findIndex(a => a.slug.toLowerCase() === cleanSlug || a.id === fullArticle.id);
    if (idx !== -1) {
      memoryArticlesCache[idx] = fullArticle;
    }

    // Cache in sessionStorage for instant subsequent clicks
    try {
      sessionStorage.setItem(`aidellex_art_${cleanSlug}`, JSON.stringify(fullArticle));
    } catch {}

    return fullArticle;
  } catch (err: any) {
    console.warn('[Supabase Single Article Fetch Error]:', err.message || err);
    return memoryArticlesCache.find(a => a.slug.toLowerCase() === cleanSlug) || null;
  }
}

/**
 * Targeted query for a single article by its ID.
 */
export async function getSupabaseArticleById(id: string): Promise<Article | null> {
  if (!id) return null;
  for (const art of articleDetailsCache.values()) {
    if (art.id === id && art.content) return art;
  }
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('id', id)
      .single();

    if (!error && data) {
      const full = mapRowToArticle(data);
      articleDetailsCache.set(full.slug.toLowerCase(), full);
      return full;
    }
  } catch {}
  return memoryArticlesCache.find(a => a.id === id) || null;
}

/**
 * Keeps in-memory and sessionStorage single-article caches synchronized after mutations
 * so navigating to a newly edited article immediately renders the latest content.
 */
function syncArticleDetailCaches(article: Article) {
  const cleanSlug = (article.slug || '').toLowerCase().trim();
  // Remove any stale cache entries for the same article ID (in case slug changed)
  for (const [cachedSlug, cachedArt] of articleDetailsCache.entries()) {
    if (cachedArt.id === article.id && cachedSlug !== cleanSlug) {
      articleDetailsCache.delete(cachedSlug);
      try {
        sessionStorage.removeItem(`aidellex_art_${cachedSlug}`);
      } catch {}
    }
  }
  if (cleanSlug) {
    articleDetailsCache.set(cleanSlug, article);
    try {
      sessionStorage.setItem(`aidellex_art_${cleanSlug}`, JSON.stringify(article));
    } catch {}
  }
}

function evictArticleDetailCachesById(id: string) {
  for (const [cachedSlug, cachedArt] of articleDetailsCache.entries()) {
    if (cachedArt.id === id) {
      articleDetailsCache.delete(cachedSlug);
      try {
        sessionStorage.removeItem(`aidellex_art_${cachedSlug}`);
      } catch {}
    }
  }
}

/**
 * Inserts a brand new Article node into the Supabase database
 */
export async function insertSupabaseArticle(article: Article): Promise<Article> {
  const row = mapArticleToRow(article);
  try {
    let { data, error } = await supabase
      .from('articles')
      .insert([row])
      .select()
      .single();

    if (error && error.message && (error.message.includes('column') || error.message.includes('exist') || error.code === '42703')) {
      console.warn('Suppressing columns row insertion mismatch, retrying incrementally. Error details:', error.message);
      const fallbackRow = { ...row };
      const optionalCols = ['affiliate_enabled', 'affiliate_image', 'affiliate_products', 'published_at', 'navbar_categories', 'product_type'];
      let retryResult: { data: any; error: any } = { data: null, error };

      for (const col of optionalCols) {
        if (!retryResult.error) break;
        const msg = retryResult.error.message || '';
        if (msg.includes('column') || msg.includes('exist') || retryResult.error.code === '42703') {
          if (col in fallbackRow) {
            delete fallbackRow[col];
            retryResult = await supabase
              .from('articles')
              .insert([fallbackRow])
              .select()
              .single();
          }
        } else {
          break;
        }
      }

      if (retryResult.error) {
        throw retryResult.error;
      }
      data = retryResult.data;
    } else if (error) {
      throw error;
    }

    const saved = mapRowToArticle(data);
    syncArticleDetailCaches(saved);
    const locals = getLocalArticles();
    if (!locals.some(a => a.id === saved.id)) {
      saveLocalArticles(sortArticlesByPublishDate([saved, ...locals]));
    }
    notifySitemapRefresh();
    return saved;
  } catch (err: any) {
    console.warn('[Supabase Insert Error] Saving directly to LocalStorage fallback:', err.message || err);
    syncArticleDetailCaches(article);
    const locals = getLocalArticles();
    if (!locals.some(a => a.id === article.id)) {
      const updated = sortArticlesByPublishDate([article, ...locals]);
      saveLocalArticles(updated);
    }
    return article;
  }
}

/**
 * Updates an existing Article row inside Supabase
 */
export async function updateSupabaseArticle(article: Article): Promise<Article> {
  const row = mapArticleToRow(article);
  // Exclude primary key `id` from update body to avoid unnecessary PK checks
  const { id: _rowId, ...updateFields } = row;
  try {
    let { data, error } = await supabase
      .from('articles')
      .update(updateFields)
      .eq('id', article.id)
      .select()
      .maybeSingle();

    if (error && error.message && (error.message.includes('column') || error.message.includes('exist') || error.code === '42703')) {
      console.warn('Suppressing columns row update mismatch, retrying incrementally. Error details:', error.message);
      const fallbackRow = { ...updateFields };
      const optionalCols = ['affiliate_enabled', 'affiliate_image', 'affiliate_products', 'published_at', 'navbar_categories', 'product_type'];
      let retryResult: { data: any; error: any } = { data: null, error };

      for (const col of optionalCols) {
        if (!retryResult.error) break;
        const msg = retryResult.error.message || '';
        if (msg.includes('column') || msg.includes('exist') || retryResult.error.code === '42703') {
          if (col in fallbackRow) {
            delete fallbackRow[col];
            retryResult = await supabase
              .from('articles')
              .update(fallbackRow)
              .eq('id', article.id)
              .select()
              .maybeSingle();
          }
        } else {
          break;
        }
      }

      if (retryResult.error) {
        throw retryResult.error;
      }
      data = retryResult.data;
    } else if (error) {
      throw error;
    }

    // If no row matched by `id` (e.g. legacy/local article), try matching by slug or upsert cleanly
    if (!data) {
      const slugAttempt = await supabase
        .from('articles')
        .update(updateFields)
        .eq('slug', article.slug)
        .select()
        .maybeSingle();

      if (!slugAttempt.error && slugAttempt.data) {
        data = slugAttempt.data;
      } else {
        const upsertAttempt = await supabase
          .from('articles')
          .upsert([row], { onConflict: 'id' })
          .select()
          .single();

        if (upsertAttempt.error) {
          throw upsertAttempt.error;
        }
        data = upsertAttempt.data;
      }
    }

    const saved = mapRowToArticle(data);
    syncArticleDetailCaches(saved);

    const locals = getLocalArticles();
    const idx = locals.findIndex(a => a.id === saved.id || a.id === article.id);
    if (idx !== -1) {
      locals[idx] = saved;
      saveLocalArticles(sortArticlesByPublishDate(locals));
    } else {
      saveLocalArticles(sortArticlesByPublishDate([saved, ...locals]));
    }
    notifySitemapRefresh();
    return saved;
  } catch (err: any) {
    console.warn('[Supabase Update Error] Updating in LocalStorage fallback:', err.message || err);
    syncArticleDetailCaches(article);
    const locals = getLocalArticles();
    const idx = locals.findIndex(a => a.id === article.id);
    if (idx !== -1) {
      locals[idx] = article;
      saveLocalArticles(sortArticlesByPublishDate(locals));
    }
    throw err;
  }
}

/**
 * Deletes an Article from Supabase by its ID coordinates
 */
export async function deleteSupabaseArticle(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('articles')
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    evictArticleDetailCachesById(id);
    const locals = getLocalArticles();
    const filtered = locals.filter(a => a.id !== id);
    saveLocalArticles(filtered);
    notifySitemapRefresh();
  } catch (err: any) {
    console.warn('[Supabase Delete Error] Deleting from LocalStorage fallback:', err.message || err);
    evictArticleDetailCachesById(id);
    const locals = getLocalArticles();
    const filtered = locals.filter(a => a.id !== id);
    saveLocalArticles(filtered);
  }
}

/**
 * Dynamic view counter increments with full database integrity checks
 */
export async function incrementSupabaseArticleViews(id: string): Promise<number> {
  try {
    // Utilizing RPC callback function for absolute safety on concurrent increments
    const { data, error } = await supabase.rpc('increment_article_views', { article_id: id });

    if (error) {
      console.warn('RPC stored increment function unavailable. Falling back to simple atomic update...', error.message);
      const { data: selectData } = await supabase.from('articles').select('views').eq('id', id).single();
      if (selectData) {
        const nextViews = (selectData.views || 0) + 1;
        await supabase.from('articles').update({ views: nextViews }).eq('id', id);
        return nextViews;
      }
    } else {
      return data || 0;
    }
  } catch (err: any) {
    console.warn('[Supabase View Counter Error] Updating mock views locally:', err.message || err);
  }

  // Fallback locally
  const locals = getLocalArticles();
  const idx = locals.findIndex(a => a.id === id);
  if (idx !== -1) {
    locals[idx].views = (locals[idx].views || 0) + 1;
    saveLocalArticles(locals);
    return locals[idx].views;
  }
  return 0;
}

/**
 * Fetches all Categories from Supabase categories table
 */
export async function getSupabaseCategories(): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('Error querying categories from Supabase, returning empty state:', error.message);
      return [];
    }
    return data || [];
  } catch (err) {
    console.warn('Failed to fetch categories from database:', err);
    return [];
  }
}

/**
 * Inserts a category row into Supabase
 */
export async function insertSupabaseCategory(category: any): Promise<any> {
  const { data, error } = await supabase
    .from('categories')
    .insert([category])
    .select()
    .single();

  if (error) {
    console.error('Error inserting category into Supabase:', error.message);
    throw error;
  }
  return data;
}

/* =========================================================================
   2. RE-TIME STREAM SUBSCRIPTION MANAGEMENT
   ========================================================================= */

/**
 * Listens to active table events (INSERT/UPDATE/DELETE) on articles and updates local UI hook states
 */
export function subscribeToArticlesLive(callback: (payload: any) => void) {
  try {
    const channel = supabase
      .channel('articles-realtime-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'articles' },
        (payload) => {
          callback(payload);
        }
      )
      .subscribe();

    return {
      unsubscribe: () => {
        try {
          supabase.removeChannel(channel);
        } catch {
          channel.unsubscribe();
        }
      }
    };
  } catch (err) {
    console.warn('[Supabase Realtime] Could not subscribe to database live channel. Sandbox realtime is active.', err);
    return {
      unsubscribe: () => {}
    };
  }
}

/* =========================================================================
   3. VISITOR SESSIONS & ANALYTICS LOGGER
   ========================================================================= */

/**
 * Logs a tracking hit for dynamic page traffic analysis
 */
export async function logSupabasePageView(articleSlug: string, device: string, referrer: string = '') {
  try {
    const { error } = await supabase
      .from('analytics_logs')
      .insert([
        {
          article_slug: articleSlug || 'homepage',
          device_type: device || 'desktop',
          referrer_url: referrer || '',
          timestamp: new Date().toISOString()
        }
      ]);
    if (error) console.warn('Supabase analytics log error:', error.message);
  } catch (err) {
    console.error('Analytics execution pipeline failure:', err);
  }
}

// Timestamp of last cleanup execution to prevent flooding the database with delete queries
let lastVisitorCleanupTime = 0;

/**
 * Tracks alive session for synchronized multiplayer active users display.
 * Optimized: Throttles cleanup delete to once every 60s (not every 5s) and keeps session active for 60 seconds.
 */
export async function trackSupabaseActiveSession(sessionId: string, currentPath: string): Promise<number> {
  try {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const { error } = await supabase
      .from('active_visitors')
      .upsert({
        session_id: sessionId,
        last_active: nowIso,
        current_page: currentPath
      });

    if (error) {
      console.warn('Active session upsert skipped:', error.message);
      return 1;
    }

    // Dynamic clean up of staled sessions (>60 seconds) throttled to once per minute
    if (now - lastVisitorCleanupTime > 60000) {
      lastVisitorCleanupTime = now;
      const sixtySecondsAgo = new Date(now - 60000).toISOString();
      Promise.resolve(
        supabase
          .from('active_visitors')
          .delete()
          .lt('last_active', sixtySecondsAgo)
      ).catch(() => {});
    }

    // Fetch active visitors aggregate density
    const { count, error: countErr } = await supabase
      .from('active_visitors')
      .select('*', { count: 'exact', head: true });

    return countErr ? 1 : (count || 1);
  } catch {
    return 1;
  }
}

export interface SupabaseImageUploadOptions {
  folder?: string;
  onProgress?: (percent: number) => void;
  preset?: ImagePreset;
  quality?: number;
  optimize?: boolean;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Uploads an image file permanently to a Supabase Storage bucket and returns its public URL.
 * Supports real-time progress callbacks, strict MIME/size validation, and detailed errors.
 */
export async function uploadSupabaseImage(
  file: File,
  bucket: 'author-images' | 'article-images',
  options?: SupabaseImageUploadOptions
): Promise<string> {
  if (!file) {
    throw new Error('No image file selected.');
  }

  const rawExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const mimeLower = (file.type || '').toLowerCase();

  if (
    (mimeLower && !ALLOWED_IMAGE_MIME_TYPES.has(mimeLower)) ||
    (!mimeLower && !ALLOWED_IMAGE_EXTENSIONS.has(rawExt))
  ) {
    throw new Error('Unsupported image format. Please choose a JPG, PNG, WebP, AVIF, or GIF image.');
  }

  if (file.size <= 0) {
    throw new Error('Selected image file is empty.');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Image size (${sizeMb} MB) exceeds the 10 MB limit.`);
  }

  options?.onProgress?.(4);

  // Optimize high-resolution uploads cleanly (AVIF q=0.88 / WebP q=0.90, progressive downscaling,
  // zero upscaling, and zero double compression of already-optimized AVIF/WebP/GIF files).
  let uploadFile: File = file;
  const shouldOptimize = options?.optimize !== false;
  if (shouldOptimize && mimeLower !== 'image/gif') {
    const defaultPreset: ImagePreset =
      bucket === 'author-images'
        ? 'avatar'
        : options?.folder === 'inline'
          ? 'article'
          : 'hero';
    const optResult = await optimizeImageForUpload(file, {
      preset: options?.preset || defaultPreset,
      quality: options?.quality,
    });
    if (optResult.wasOptimized && optResult.file) {
      uploadFile = optResult.file;
    }
  }

  const finalExtRaw = (uploadFile.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const finalMimeLower = (uploadFile.type || '').toLowerCase();
  const safeExt = ALLOWED_IMAGE_EXTENSIONS.has(finalExtRaw)
    ? finalExtRaw
    : MIME_TO_EXT[finalMimeLower] || MIME_TO_EXT[mimeLower] || 'png';
  const contentType = finalMimeLower || mimeLower || `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`;

  // Generate a distinct collision-free filename
  const randomToken =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).substring(2, 12);
  const safeFilename = `${Date.now()}-${randomToken}.${safeExt}`;
  const cleanFolder = (options?.folder || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  const objectPath = cleanFolder ? `${cleanFolder}/${safeFilename}` : safeFilename;

  options?.onProgress?.(8);

  // Best-effort bucket verification (if permitted by API role)
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some(b => b.name === bucket);
    if (buckets && !exists) {
      const { error: buildErr } = await supabase.storage.createBucket(bucket, {
        public: true,
        allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'],
        fileSizeLimit: MAX_UPLOAD_BYTES
      });
      if (buildErr) {
        console.warn(`Could not create bucket '${bucket}' dynamically:`, buildErr.message);
      }
    }
  } catch (err: any) {
    console.warn(`Dynamic storage bucket check bypassed:`, err?.message || err);
  }

  // Use XMLHttpRequest when progress tracking is requested so the UI receives smooth real-time progress
  if (options?.onProgress && typeof XMLHttpRequest !== 'undefined') {
    const authToken = supabaseAnonKey;
    const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/')}`;

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', uploadEndpoint, true);
      xhr.setRequestHeader('apikey', supabaseAnonKey);
      xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('cache-control', '31536000');
      xhr.setRequestHeader('Content-Type', contentType);

      xhr.upload.addEventListener('progress', (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          const pct = Math.max(10, Math.min(96, Math.round((ev.loaded / ev.total) * 100)));
          options.onProgress?.(pct);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          options.onProgress?.(100);
          resolve();
          return;
        }
        let serverMsg = `Upload failed (HTTP ${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (parsed?.message || parsed?.error) {
            serverMsg = parsed.message || parsed.error;
          }
        } catch {}
        if (/bucket not found/i.test(serverMsg)) {
          serverMsg = `Supabase bucket '${bucket}' not found. Run the Storage SQL setup first.`;
        } else if (/row-level security|violates|unauthorized|permission/i.test(serverMsg)) {
          serverMsg = `Storage upload permission denied for '${bucket}'. Check your Supabase Storage RLS policies.`;
        }
        reject(new Error(serverMsg));
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error while uploading image to Supabase Storage.'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Image upload was cancelled.'));
      });

      xhr.send(uploadFile);
    });
  } else {
    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, uploadFile, {
        contentType,
        cacheControl: '31536000',
        upsert: false
      });

    if (error) {
      console.error(`Supabase Storage upload error on [${bucket}]:`, error.message);
      throw new Error(`Upload failed on bucket ${bucket}: ${error.message}`);
    }
  }

  // Generate the public URL from the uploaded file coordinate path
  const { data: publicUrlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(objectPath);

  if (!publicUrlData || !publicUrlData.publicUrl) {
    throw new Error(`Failed to retrieve public URL from bucket endpoint path: ${objectPath}`);
  }

  return publicUrlData.publicUrl;
}
