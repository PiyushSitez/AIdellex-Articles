import { supabase } from './supabase';

/**
 * Fetch ordered list of article IDs for Trending Section
 */
export async function getTrendingArticlesOrder(): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('trending_articles')
      .select('article_id')
      .order('display_order', { ascending: true });

    if (error) {
      console.warn('Could not fetch trending articles order from Supabase:', error.message);
      return [];
    }
    return (data || []).map(row => row.article_id);
  } catch (err: any) {
    console.error('Error in getTrendingArticlesOrder:', err.message);
    return [];
  }
}

/**
 * Save ordered list of article IDs for Trending Section
 */
export async function saveTrendingArticlesOrder(articleIds: string[]): Promise<void> {
  try {
    // Standard secure transactional wipe & replay
    const { error: deleteError } = await supabase
      .from('trending_articles')
      .delete()
      .gte('display_order', -1); // Deletes all

    if (deleteError) {
      console.warn('Wiping trending articles returned an error; continuing insert fallback:', deleteError.message);
    }

    if (articleIds.length === 0) return;

    const rows = articleIds.map((articleId, index) => ({
      article_id: articleId,
      display_order: index
    }));

    const { error: insertError } = await supabase
      .from('trending_articles')
      .insert(rows);

    if (insertError) {
      throw insertError;
    }
  } catch (err: any) {
    console.error('Error saving trending articles order:', err.message);
    throw err;
  }
}

/**
 * Fetch ordered list of article IDs for a specific Category
 */
export async function getCategoryArticlesOrder(categorySlug: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('category_article_order')
      .select('article_id')
      .eq('category_slug', categorySlug)
      .order('display_order', { ascending: true });

    if (error) {
      console.warn(`Could not fetch category order for [${categorySlug}] from Supabase:`, error.message);
      return [];
    }
    return (data || []).map(row => row.article_id);
  } catch (err: any) {
    console.error(`Error in getCategoryArticlesOrder for ${categorySlug}:`, err.message);
    return [];
  }
}

/**
 * Save ordered list of article IDs for a specific Category
 */
export async function saveCategoryArticlesOrder(categorySlug: string, articleIds: string[]): Promise<void> {
  try {
    const { error: deleteError } = await supabase
      .from('category_article_order')
      .delete()
      .eq('category_slug', categorySlug);

    if (deleteError) {
      console.warn(`Wiping category order for [${categorySlug}] returned an error:`, deleteError.message);
    }

    if (articleIds.length === 0) return;

    const rows = articleIds.map((articleId, index) => ({
      category_slug: categorySlug,
      article_id: articleId,
      display_order: index
    }));

    const { error: insertError } = await supabase
      .from('category_article_order')
      .insert(rows);

    if (insertError) {
      throw insertError;
    }
  } catch (err: any) {
    console.error(`Error saving category order for [${categorySlug}]:`, err.message);
    throw err;
  }
}

/**
 * Fetch ordered list of article IDs for a specific Mobile Smartphone Company/Brand
 */
export async function getCompanyArticlesOrder(companySlug: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('company_article_order')
      .select('article_id')
      .eq('company_slug', companySlug)
      .order('display_order', { ascending: true });

    if (error) {
      console.warn(`Could not fetch company order for [${companySlug}] from Supabase:`, error.message);
      return [];
    }
    return (data || []).map(row => row.article_id);
  } catch (err: any) {
    console.error(`Error in getCompanyArticlesOrder for ${companySlug}:`, err.message);
    return [];
  }
}

/**
 * Save ordered list of article IDs for a specific Mobile Smartphone Company/Brand
 */
export async function saveCompanyArticlesOrder(companySlug: string, articleIds: string[]): Promise<void> {
  try {
    const { error: deleteError } = await supabase
      .from('company_article_order')
      .delete()
      .eq('company_slug', companySlug);

    if (deleteError) {
      console.warn(`Wiping company order for [${companySlug}] returned an error:`, deleteError.message);
    }

    if (articleIds.length === 0) return;

    const rows = articleIds.map((articleId, index) => ({
      company_slug: companySlug,
      article_id: articleId,
      display_order: index
    }));

    const { error: insertError } = await supabase
      .from('company_article_order')
      .insert(rows);

    if (insertError) {
      throw insertError;
    }
  } catch (err: any) {
    console.error(`Error saving company order for [${companySlug}]:`, err.message);
    throw err;
  }
}
