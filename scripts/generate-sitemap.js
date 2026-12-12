import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const SITE_URL = (process.env.SITE_URL || 'https://aidellex.in').replace(/\/+$/, '');
const rawUrl = process.env.VITE_SUPABASE_URL || 'https://xftdvhmuzylwzdcmrefk.supabase.co';
const supabaseUrl =
  rawUrl.endsWith('/rest/v1/') || rawUrl.endsWith('/rest/v1')
    ? rawUrl.replace(/\/rest\/v1\/?$/, '')
    : rawUrl;
const supabaseAnonKey =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmdGR2aG11enlsd3pkY21yZWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDA0ODUsImV4cCI6MjA5NTIxNjQ4NX0.Zcuyaz6d0BT7htYQZ9DoxwM3JgksNSRhCshW7bm70Ps';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

function normalizeBrandSlug(raw) {
  const clean = (raw || '').toLowerCase().trim().replace(/_company$/i, '');
  if (!clean) return '';
  if (clean === 'iphone' || clean === 'apple') return 'apple';
  if (clean === 'xiaomic' || clean === 'xiaomy' || clean === 'xiaomi' || clean === 'redmi' || clean === 'poco') return 'xiaomi';
  if (clean === 'google' || clean === 'pixel' || clean === 'google-pixel' || clean === 'google_pixel') return 'google-pixel';
  return clean.replace(/\s+/g, '-');
}

function getCategorySlug(catStr) {
  const clean = (catStr || '').toLowerCase().trim();
  if (clean === 'smart-phones' || clean === 'smart-phone' || clean === 'smart phones' || clean === 'smart-mobile' || clean === 'smart mobile' || clean === 'mobile_tech') return 'Mobile_Tech';
  if (clean === 'ai' || clean === 'ai intelligence' || clean === 'ai_industry' || clean === 'ai_careers' || clean === 'ai-intelligence') return 'ai-intelligence';
  if (clean === 'earning' || clean === 'digital earning' || clean === 'online_income' || clean === 'genz_earning' || clean === 'digital-earning') return 'digital-earning';
  if (clean === 'tech' || clean === 'future tech' || clean === 'digital_gold' || clean === 'investment' || clean === 'future-tech') return 'future-tech';
  if (clean === 'crypto' || clean === 'crypto-currency' || clean === 'crypto currency' || clean === 'cryptocurrency') return 'crypto-currency';
  return clean.replace(/_/g, '-').replace(/\s+/g, '-');
}

function getArticleBrand(art) {
  const cat = (art.category || '').toLowerCase().trim();
  if (cat !== 'smart-phones' && cat !== 'mobile_tech' && cat !== 'mobiles || tech') {
    return 'none';
  }

  const kw = (art.seo_keywords || art.seoKeywords || '').toLowerCase();
  const explicit = kw.match(/\bbrand_([a-z0-9-]+)\b/);
  if (explicit && explicit[1]) return normalizeBrandSlug(explicit[1]);

  const text = `${art.title || ''} ${art.slug || ''} ${kw}`.toLowerCase();
  if (/\b(samsung|galaxy|s24|s25|s26)\b/.test(text)) return 'samsung';
  if (/\b(xiaomi|xiaomic|xiaomy|redmi|poco)\b/.test(text)) return 'xiaomi';
  if (/\b(oneplus|one plus|one-plus)\b/.test(text)) return 'oneplus';
  if (/\b(realme|real me|real-me)\b/.test(text)) return 'realme';
  if (/\b(oppo)\b/.test(text)) return 'oppo';
  if (/\b(vivo)\b/.test(text)) return 'vivo';
  if (/\b(pixel|google pixel|google-pixel)\b/.test(text)) return 'google-pixel';
  if (/\b(apple|iphone|ipad|macbook|ios)\b/.test(text)) return 'apple';
  return 'apple';
}

function getArticleLink(art) {
  const catSlug = getCategorySlug(art.category);
  const cleanSlug = (art.slug || '').replace(/^\/+/, '');
  if (catSlug === 'Mobile_Tech' || (art.category && art.category.toLowerCase().trim() === 'smart-phones')) {
    const brand = normalizeBrandSlug(getArticleBrand(art)) || 'apple';
    return `/company/${brand}/${cleanSlug}`;
  }
  return `/category/${catSlug}/article/${cleanSlug}`;
}

function isRealRow(row) {
  const title = (row?.title || '').toLowerCase();
  const slug = (row?.slug || '').toLowerCase();
  if (!title.trim() || !slug.trim()) return false;
  if (title.includes('smoke test') || slug.includes('smoke-test')) return false;
  return true;
}

function escapeXml(unsafe) {
  return String(unsafe).replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case "'": return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

async function buildSitemap() {
  console.log('--- STARTING CLEAN SITEMAP GENERATION ---');

  const [articlesRes, brandsRes] = await Promise.all([
    supabase
      .from('articles')
      .select('id, slug, title, category, seo_keywords, created_at')
      .order('created_at', { ascending: false })
      .limit(5000),
    supabase.from('smartphones').select('id, name, brand').limit(100),
  ]);

  const rows = Array.isArray(articlesRes?.data) ? articlesRes.data.filter(isRealRow) : [];
  const newestDate = rows[0]?.created_at
    ? new Date(rows[0].created_at).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];

  const urls = [];
  const seen = new Set();
  const addUrl = (loc, changefreq, priority, lastmod) => {
    const clean = loc.replace(/\/+$/, '') || SITE_URL;
    if (seen.has(clean)) return;
    seen.add(clean);
    urls.push({ loc: clean, changefreq, priority, lastmod });
  };

  // 1. Clean canonical core pages
  [
    { path: '', freq: 'daily', priority: '1.0', lastmod: newestDate },
    { path: '/latest', freq: 'daily', priority: '0.9', lastmod: newestDate },
    { path: '/company', freq: 'daily', priority: '0.85', lastmod: newestDate },
    { path: '/about', freq: 'monthly', priority: '0.7' },
    { path: '/contact', freq: 'monthly', priority: '0.7' },
    { path: '/privacy', freq: 'monthly', priority: '0.5' },
    { path: '/terms', freq: 'monthly', priority: '0.5' },
  ].forEach((r) => addUrl(`${SITE_URL}${r.path}`, r.freq, r.priority, r.lastmod));

  // 2. Active tech company directories (/company/apple, /company/samsung, etc.)
  const activeBrands = new Set([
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
    addUrl(`${SITE_URL}/company/${b}`, 'weekly', '0.8', newestDate)
  );

  // 3. All live published articles from Supabase
  for (const art of rows) {
    const href = getArticleLink(art);
    const lastmod = art.created_at
      ? new Date(art.created_at).toISOString().split('T')[0]
      : newestDate;
    addUrl(`${SITE_URL}${href}`, 'weekly', '0.9', lastmod);
  }

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const u of urls) {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(u.loc)}</loc>\n`;
    if (u.lastmod) xml += `    <lastmod>${u.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${u.changefreq}</changefreq>\n`;
    xml += `    <priority>${u.priority}</priority>\n`;
    xml += '  </url>\n';
  }
  xml += '</urlset>\n';

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const publicDir = path.resolve(__dirname, '../public');
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.resolve(publicDir, 'sitemap.xml'), xml, 'utf-8');

  const distDir = path.resolve(__dirname, '../dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), xml, 'utf-8');
  }

  console.log(`Clean sitemap generated with ${urls.length} URLs (${rows.length} live articles).`);
}

buildSitemap().catch((e) => {
  console.error('Sitemap generation failed:', e);
  process.exit(1);
});
