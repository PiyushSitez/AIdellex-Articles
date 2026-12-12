import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Load variables from .env
dotenv.config();

// Standard site host - Canonical Production Domain
const SITE_URL = (process.env.SITE_URL || 'https://aidellex.in').replace(/\/+$/, '');

// Supabase configuration - mirror the values in src/lib/supabase.ts
const rawUrl = process.env.VITE_SUPABASE_URL || 'https://xftdvhmuzylwzdcmrefk.supabase.co';
const supabaseUrl = rawUrl.endsWith('/rest/v1/') || rawUrl.endsWith('/rest/v1')
  ? rawUrl.replace(/\/rest\/v1\/?$/, '') 
  : rawUrl;

const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdGR2aG11enlsd3pkY21yZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDA0ODUsImV4cCI6MjA5NTIxNjQ4NX0.Zcuyaz6d0BT7htYQZ9DoxwM3JgksNSRhCshW7bm70Ps';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- SEED OR UTILS COPIES ---
function getCategorySlug(catStr) {
  const clean = (catStr || '').toLowerCase().trim();
  if (clean === 'ai' || clean === 'ai intelligence' || clean === 'ai_industry' || clean === 'ai_careers' || clean === 'ai-intelligence') return 'ai-intelligence';
  if (clean === 'earning' || clean === 'digital earning' || clean === 'online_income' || clean === 'genz_earning' || clean === 'digital-earning') return 'digital-earning';
  if (clean === 'tech' || clean === 'future tech' || clean === 'digital_gold' || clean === 'investment' || clean === 'future-tech') return 'future-tech';
  if (clean === 'smart-phones' || clean === 'smart-phone' || clean === 'smart phones' || clean === 'smart-mobile' || clean === 'smart mobile' || clean === 'mobile_tech') return 'Mobile_Tech';
  if (clean === 'crypto' || clean === 'crypto-currency' || clean === 'crypto currency' || clean === 'cryptocurrency') return 'crypto-currency';
  
  return clean.replace(/_/g, '-').replace(/\s+/g, '-');
}

function getArticleBrand(art) {
  const cat = (art.category || '').toLowerCase().trim();
  if (cat !== 'smart-phones' && cat !== 'mobile_tech' && cat !== 'mobiles || tech') {
    return 'none';
  }

  const seoKeywordsLower = (art.seo_keywords || art.seoKeywords || '').toLowerCase();
  
  if (seoKeywordsLower.includes('brand_xiaomi') || seoKeywordsLower.includes('brand_xiaomic') || seoKeywordsLower.includes('brand_xiaomy')) return 'xiaomi';
  if (seoKeywordsLower.includes('brand_samsung')) return 'samsung';
  if (seoKeywordsLower.includes('brand_apple')) return 'apple';
  if (seoKeywordsLower.includes('brand_oppo')) return 'oppo';
  if (seoKeywordsLower.includes('brand_realme')) return 'realme';
  if (seoKeywordsLower.includes('brand_oneplus')) return 'oneplus';
  if (seoKeywordsLower.includes('brand_vivo')) return 'vivo';
  if (seoKeywordsLower.includes('brand_google-pixel') || seoKeywordsLower.includes('brand_google_pixel') || seoKeywordsLower.includes('brand_pixel')) return 'google-pixel';

  const titleLower = (art.title || '').toLowerCase();
  if (/\b(samsung|galaxy|s25|s24|s26)\b/i.test(titleLower)) return 'samsung';
  if (/\b(xiaomi|xiaomic|xiamoc|xiamic|redmi|poco|xiaomy)\b/i.test(titleLower)) return 'xiaomi';
  if (/\b(oneplus|one plus)\b/i.test(titleLower)) return 'oneplus';
  if (/\b(realme|real me|real-me)\b/i.test(titleLower)) return 'realme';
  if (/\b(oppo|opo|oopo)\b/i.test(titleLower)) return 'oppo';
  if (/\b(vivo)\b/i.test(titleLower)) return 'vivo';
  if (/\b(pixel|google pixel|google-pixel)\b/i.test(titleLower)) return 'google-pixel';
  if (/\b(apple|iphone|ipad|macbook|ios)\b/i.test(titleLower)) return 'apple';

  const slugLower = (art.slug || '').toLowerCase();
  if (/\b(samsung|galaxy|s25|s24)\b/i.test(slugLower) || slugLower.includes('s25') || slugLower.includes('s24')) return 'samsung';
  if (/\b(xiaomi|redmi|poco|xiaomic)\b/i.test(slugLower)) return 'xiaomi';
  if (/\b(oneplus|one-plus)\b/i.test(slugLower)) return 'oneplus';
  if (/\b(realme|real-me)\b/i.test(slugLower)) return 'realme';
  if (/\b(oppo)\b/i.test(slugLower) || slugLower.split('-').includes('oppo')) return 'oppo';
  if (/\b(vivo)\b/i.test(slugLower)) return 'vivo';
  if (/\b(google-pixel|pixel)\b/i.test(slugLower)) return 'google-pixel';
  if (/\b(apple|iphone)\b/i.test(slugLower)) return 'apple';

  const seoWords = seoKeywordsLower.split(/[,\s]+/).map(s => s.trim().replace(/^"|"$/g, '')).filter(Boolean);
  if (seoWords.includes('xiaomi') || seoWords.includes('xiaomic') || seoWords.includes('xiamoc') || seoWords.includes('xiamic') || seoWords.includes('xiaomy')) {
    return 'xiaomi';
  }
  if (seoWords.includes('oppo') || seoWords.includes('opo')) {
    return 'oppo';
  }
  if (seoWords.includes('realme') || seoWords.includes('real-me') || seoWords.includes('real me')) {
    return 'realme';
  }
  if (seoWords.includes('oneplus') || seoWords.includes('one-plus')) {
    return 'oneplus';
  }
  if (seoWords.includes('apple') || seoWords.includes('iphone') || seoWords.includes('macbook') || seoWords.includes('ipad') || seoWords.includes('ios')) {
    return 'apple';
  }
  if (seoWords.includes('samsung') || seoWords.includes('galaxy')) {
    return 'samsung';
  }
  if (seoWords.includes('vivo')) {
    return 'vivo';
  }
  if (seoWords.includes('google-pixel') || seoWords.includes('pixel') || seoWords.includes('google_pixel')) {
    return 'google-pixel';
  }

  const tagsLower = (art.tags || []).map((t) => t.toLowerCase());
  if (tagsLower.some(t => t.includes('xiaomi') || t.includes('xiaomic') || t.includes('redmi') || t.includes('poco'))) return 'xiaomi';
  if (tagsLower.some(t => t.includes('oppo') || t.includes('opo'))) return 'oppo';
  if (tagsLower.some(t => t.includes('realme') || t.includes('real-me'))) return 'realme';
  if (tagsLower.some(t => t.includes('oneplus'))) return 'oneplus';
  if (tagsLower.some(t => t.includes('apple') || t.includes('iphone'))) return 'apple';
  if (tagsLower.some(t => t.includes('samsung') || t.includes('galaxy'))) return 'samsung';
  if (tagsLower.some(t => t.includes('vivo'))) return 'vivo';
  if (tagsLower.some(t => t.includes('pixel') || t.includes('google-pixel'))) return 'google-pixel';

  const contentLower = (art.content || '').toLowerCase();
  const textToTest = `${titleLower} ${slugLower} ${contentLower}`;

  if (/\b(xiaomi|xiaomic|xiamoc|xiamic|redmi|poco|xiaomy|mi)\b/i.test(textToTest)) return 'xiaomi';
  if (/\b(samsung|galaxy)\b/i.test(textToTest)) return 'samsung';
  if (/\b(apple|iphone|ipad|macbook|ios)\b/i.test(textToTest)) return 'apple';
  if (/\b(vivo|vivi)\b/i.test(textToTest)) return 'vivo';
  if (/\b(oneplus|one\s+plus)\b/i.test(textToTest)) return 'oneplus';
  if (/\b(realme|real-me|real\s+me)\b/i.test(textToTest)) return 'realme';
  if (/\b(oppo|oopo|opo)\b/i.test(textToTest)) return 'oppo';
  if (/\b(pixel|google\s+pixel)\b/i.test(textToTest)) return 'google-pixel';

  if (cat === 'smart-phones' || cat === 'mobile_tech' || cat === 'mobiles || tech') {
    return 'apple';
  }

  return 'none';
}

function getArticleLink(art) {
  const catSlug = getCategorySlug(art.category);
  const cleanSlug = (art.slug || '').replace(/^\/+/, '');
  if (catSlug === 'Mobile_Tech' || (art.category && art.category.toLowerCase().trim() === 'smart-phones')) {
    const brand = getArticleBrand(art).toUpperCase();
    return `/category/Mobile_Tech/${brand}_Company/article/${cleanSlug}`;
  }
  return `/category/${catSlug}/article/${cleanSlug}`;
}

async function buildSitemap() {
  console.log('--- STARTING SITEMAP GENERATION ---');
  console.log(`Connecting to Supabase at: ${supabaseUrl}`);

  const urls = [];

  // 1. ADD CANONICAL STATIC PAGES (avoid duplicate alias URLs)
  const staticRoutes = [
    '',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/trending',
    '/latest'
  ];

  staticRoutes.forEach(route => {
    urls.push({
      loc: `${SITE_URL}${route}`,
      changefreq: route === '' || route === '/trending' || route === '/latest' ? 'daily' : 'monthly',
      priority: route === '' ? '1.0' : (route === '/trending' || route === '/latest' ? '0.9' : '0.7')
    });
  });

  // 2. FETCH AND ADD DYNAMIC CATEGORIES
  try {
    const { data: categories, error: catError } = await supabase
      .from('categories')
      .select('slug, name');

    if (catError) {
      console.warn('Could not load categories from Supabase, using defaults:', catError.message);
    }

    // Combine loaded categories with local fallback ones
    const localCategories = ['ai', 'tech', 'smart-phones', 'crypto', 'business_2026', 'genz_earning', 'investment', 'india_education', 'ai_careers', 'online_income'];
    const allCategorySlugs = new Set();
    
    localCategories.forEach(c => allCategorySlugs.add(getCategorySlug(c)));
    if (categories && categories.length > 0) {
      categories.forEach(cat => {
        allCategorySlugs.add(getCategorySlug(cat.slug));
        if (cat.name) allCategorySlugs.add(getCategorySlug(cat.name));
      });
    }

    allCategorySlugs.delete('none');
    allCategorySlugs.delete('');

    allCategorySlugs.forEach(catSlug => {
      urls.push({
        loc: `${SITE_URL}/category/${catSlug}`,
        changefreq: 'weekly',
        priority: '0.7'
      });
    });

    console.log(`Generated ${allCategorySlugs.size} category routes.`);
  } catch (err) {
    console.error('Category process failure:', err);
  }

  // 3. FETCH AND ADD MOBILE CATEGORY COMPANIES
  try {
    const { data: brands, error: brandError } = await supabase
      .from('smartphone_brands')
      .select('id, name');

    if (brandError) {
      console.warn('Could not load smartphone brands from Supabase, using defaults:', brandError.message);
    }

    const defaultBrands = ['iphone', 'apple', 'samsung', 'vivo', 'xiaomi', 'oneplus', 'realme', 'oppo', 'google-pixel'];
    const allBrandIds = new Set();

    defaultBrands.forEach(b => allBrandIds.add(b.toLowerCase()));
    if (brands && brands.length > 0) {
      brands.forEach(br => {
        allBrandIds.add(br.id.toLowerCase());
      });
    }

    allBrandIds.forEach(brandId => {
      const brandToken = `${brandId.toUpperCase()}_Company`;
      urls.push({
        loc: `${SITE_URL}/category/Mobile_Tech/${brandToken}`,
        changefreq: 'weekly',
        priority: '0.7'
      });
    });

    console.log(`Generated ${allBrandIds.size} company directory routes.`);
  } catch (err) {
    console.error('Brand process failure:', err);
  }

  // 4. FETCH AND ADD DYNAMIC ARTICLES
  try {
    const { data: articles, error: artError } = await supabase
      .from('articles')
      .select('*');

    if (artError) {
      throw new Error(`Failed to fetch articles: ${artError.message}`);
    }

    if (articles && articles.length > 0) {
      articles.forEach(art => {
        const pathSuffix = getArticleLink(art);
        urls.push({
          loc: `${SITE_URL}${pathSuffix}`,
          changefreq: 'weekly',
          priority: '0.9',
          lastmod: art.created_at ? new Date(art.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
        });
      });
      console.log(`Generated ${articles.length} dynamic article detail routes.`);
    } else {
      console.warn('No articles resolved from Supabase.');
    }
  } catch (err) {
    console.error('Dynamic article builder failed:', err.message);
  }

  // 5. BUILD RESOLVED XML CONTENT
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  urls.forEach(u => {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(u.loc)}</loc>\n`;
    if (u.lastmod) {
      xml += `    <lastmod>${u.lastmod}</lastmod>\n`;
    }
    xml += `    <changefreq>${u.changefreq}</changefreq>\n`;
    xml += `    <priority>${u.priority}</priority>\n`;
    xml += '  </url>\n';
  });

  xml += '</urlset>\n';

  // Ensure directories in target path exist
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const publicDir = path.resolve(__dirname, '../public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  const targetPath = path.resolve(publicDir, 'sitemap.xml');
  
  fs.writeFileSync(targetPath, xml, 'utf-8');
  console.log(`Sitemap written successfully into: ${targetPath}`);

  // Also sync to dist/ if dist directory is present
  const distDir = path.resolve(__dirname, '../dist');
  if (fs.existsSync(distDir)) {
    const distTargetPath = path.resolve(distDir, 'sitemap.xml');
    fs.writeFileSync(distTargetPath, xml, 'utf-8');
    console.log(`Sitemap also written into: ${distTargetPath}`);
  }

  console.log(`Total URLs registered inside sitemap indices: ${urls.length}`);
  console.log('--- SITEMAP COMPLETED ---');
}

function escapeXml(unsafe) {
  return unsafe.replace(/[<>&'"]/g, function (c) {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

// Execute builder
buildSitemap().catch(e => {
  console.error('Sitemap critical execution crash:', e);
  process.exit(1);
});
