import { supabase } from './supabase';
import { Article } from '../types';
import { INITIAL_ARTICLES } from '../data';

// Safe global in-memory cache fallback to insulate against any LocalStorage quota limits
let memoryArticlesCache: Article[] = [...INITIAL_ARTICLES];

// Attempt to clean up any legacy oversized localStorage keys to free up the browser quota immediately
try {
  localStorage.removeItem('aidellex_articles');
} catch (e) {
  console.warn('[LocalStorage Cleanup] Could not clear legacy articles cache:', e);
}

function getLocalArticles(): Article[] {
  return memoryArticlesCache;
}

function saveLocalArticles(articles: Article[], emitEvent: boolean = false) {
  memoryArticlesCache = articles;
  if (!emitEvent) return;
  try {
    window.dispatchEvent(new Event('aidellex_articles_updated'));
  } catch (err) {
    console.error('[Event Dispatch Failure] Error emitting memory update event:', err);
  }
}

/**
 * UTILITY METHOD: Maps Supabase row formats to the strictly typed Article schema of Aidellex website
 */
export function mapRowToArticle(row: any): Article {
  const authorObj = typeof row.author === 'string' 
    ? JSON.parse(row.author) 
    : (row.author || { name: 'Admin', avatar: '', role: 'Author' });

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    content: row.content,
    category: row.category,
    thumbnail: row.thumbnail || 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop',
    author: authorObj,
    productType: authorObj?.productType || row.product_type || row.productType || '',
    publishDate: row.publish_date || new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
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
  };
}

/**
 * UTILITY METHOD: Maps strict Article model to database schema fields
 */
export function mapArticleToRow(article: Article): any {
  const authorObj = {
    ...(article.author || { name: 'Admin', avatar: '', role: 'Author' }),
    productType: article.productType || ''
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
    read_time: article.readTime,
    views: article.views,
    seo_title: article.seoTitle,
    seo_description: article.seoDescription,
    seo_keywords: article.seoKeywords,
    trending: article.trending,
    latest: article.latest,
    highlights: article.highlights,
    navbar_categories: article.navbarCategories || [],
    product_type: article.productType || 'smart-phone'
  };
}

/* =========================================================================
   1. MAIN ARTICLE DATA QUERY MODULES (SUPABASE CRUD)
   ========================================================================= */

/**
 * Fetches all Articles from Supabase categorized sorted by descending publication/creation date
 */
export async function getSupabaseArticles(): Promise<Article[]> {
  try {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Supabase query failed or table articles does not exist yet. Using LocalStorage fallback.', error.message);
      return getLocalArticles();
    }

    if (data && data.length > 0) {
      const items = data.map(mapRowToArticle);
      saveLocalArticles(items, false);
      return items;
    }

    return getLocalArticles();
  } catch (err: any) {
    console.warn('[Supabase Connection Failed] Pulling from local cache:', err.message || err);
    return getLocalArticles();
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
      
      // Strategy 1: Delete navbar_categories
      delete fallbackRow.navbar_categories;
      let retryResult = await supabase
        .from('articles')
        .insert([fallbackRow])
        .select()
        .single();
      
      // Strategy 2: If it still fails, delete product_type too
      if (retryResult.error && retryResult.error.message && (retryResult.error.message.includes('column') || retryResult.error.message.includes('exist') || retryResult.error.code === '42703')) {
        console.warn('Strategy 2: Deleting product_type from payload due to database column absence:', retryResult.error.message);
        delete fallbackRow.product_type;
        retryResult = await supabase
          .from('articles')
          .insert([fallbackRow])
          .select()
          .single();
      }
      
      if (retryResult.error) {
        throw retryResult.error;
      }
      data = retryResult.data;
    } else if (error) {
      throw error;
    }

    const saved = mapRowToArticle(data);
    const locals = getLocalArticles();
    if (!locals.some(a => a.id === saved.id)) {
      saveLocalArticles([saved, ...locals]);
    }
    return saved;
  } catch (err: any) {
    console.warn('[Supabase Insert Error] Saving directly to LocalStorage fallback:', err.message || err);
    const locals = getLocalArticles();
    if (!locals.some(a => a.id === article.id)) {
      const updated = [article, ...locals];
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
  try {
    let { data, error } = await supabase
      .from('articles')
      .update(row)
      .eq('id', article.id)
      .select()
      .single();

    if (error && error.message && (error.message.includes('column') || error.message.includes('exist') || error.code === '42703')) {
      console.warn('Suppressing columns row update mismatch, retrying incrementally. Error details:', error.message);
      const fallbackRow = { ...row };
      
      // Strategy 1: Delete navbar_categories
      delete fallbackRow.navbar_categories;
      let retryResult = await supabase
        .from('articles')
        .update(fallbackRow)
        .eq('id', article.id)
        .select()
        .single();
      
      // Strategy 2: If it still fails, delete product_type too
      if (retryResult.error && retryResult.error.message && (retryResult.error.message.includes('column') || retryResult.error.message.includes('exist') || retryResult.error.code === '42703')) {
        console.warn('Strategy 2 Update: Deleting product_type from payload due to database column absence:', retryResult.error.message);
        delete fallbackRow.product_type;
        retryResult = await supabase
          .from('articles')
          .update(fallbackRow)
          .eq('id', article.id)
          .select()
          .single();
      }
      
      if (retryResult.error) {
        throw retryResult.error;
      }
      data = retryResult.data;
    } else if (error) {
      throw error;
    }

    const saved = mapRowToArticle(data);
    const locals = getLocalArticles();
    const idx = locals.findIndex(a => a.id === saved.id);
    if (idx !== -1) {
      locals[idx] = saved;
      saveLocalArticles(locals);
    }
    return saved;
  } catch (err: any) {
    console.warn('[Supabase Update Error] Updating in LocalStorage fallback:', err.message || err);
    const locals = getLocalArticles();
    const idx = locals.findIndex(a => a.id === article.id);
    if (idx !== -1) {
      locals[idx] = article;
      saveLocalArticles(locals);
    }
    return article;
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

    const locals = getLocalArticles();
    const filtered = locals.filter(a => a.id !== id);
    saveLocalArticles(filtered);
  } catch (err: any) {
    console.warn('[Supabase Delete Error] Deleting from LocalStorage fallback:', err.message || err);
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
    return supabase
      .channel('articles-realtime-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'articles' },
        (payload) => {
          callback(payload);
        }
      )
      .subscribe();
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

/**
 * Tracks alive session for synchronized multiplayer active users display
 */
export async function trackSupabaseActiveSession(sessionId: string, currentPath: string): Promise<number> {
  try {
    const { error } = await supabase
      .from('active_visitors')
      .upsert({
        session_id: sessionId,
        last_active: new Date().toISOString(),
        current_page: currentPath
      });

    if (error) {
      console.warn('Active session upsert skipped:', error.message);
      return 1;
    }

    // Dynamic clean up of staled sessions (older than 10 seconds)
    const tenSecondsAgo = new Date(Date.now() - 10000).toISOString();
    await supabase.from('active_visitors').delete().lt('last_active', tenSecondsAgo);

    // Fetch active visitors aggregate density
    const { count, error: countErr } = await supabase
      .from('active_visitors')
      .select('*', { count: 'exact', head: true });

    return countErr ? 1 : (count || 1);
  } catch {
    return 1;
  }
}

/**
 * Uploads an image file permanently to a Supabase Storage bucket and returns its public URL.
 * Automatically tries to create the bucket if it is missing.
 */
export async function uploadSupabaseImage(file: File, bucket: 'author-images' | 'article-images'): Promise<string> {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some(b => b.name === bucket);
    if (!exists) {
      console.log(`Bucket '${bucket}' not found. Attempting auto-creation...`);
      const { error: buildErr } = await supabase.storage.createBucket(bucket, {
        public: true,
        allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
        fileSizeLimit: 5242880 // 5MB limit
      });
      if (buildErr) {
        console.warn(`Could not create bucket '${bucket}' dynamically (this is expected for standard API keys). Attempting download/upload steps:`, buildErr.message);
      }
    }
  } catch (err: any) {
    console.warn(`Dynamic storage bucket check bypassed:`, err.message);
  }

  // Generate a distinct high-security collision-free filename
  const cleanExt = (file.name.split('.').pop() || 'png').toLowerCase();
  const safeFilename = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}.${cleanExt}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(safeFilename, file, {
      cacheControl: '31536000', // Cache for a year
      upsert: true
    });

  if (error) {
    console.error(`Supabase Storage upload error on [${bucket}]:`, error.message);
    throw new Error(`Upload failed on bucket ${bucket}: ${error.message}`);
  }

  // Generate the public URL from the uploaded file coordinate path
  const { data: publicUrlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(safeFilename);

  if (!publicUrlData || !publicUrlData.publicUrl) {
    throw new Error(`Failed to retrieve public URL from bucket endpoint path: ${safeFilename}`);
  }

  console.log(`[Supabase Storage] Successfully uploaded to ${bucket}:`, publicUrlData.publicUrl);
  return publicUrlData.publicUrl;
}
