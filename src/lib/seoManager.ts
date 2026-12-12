/**
 * Client-side SEO, OpenGraph, Twitter Card, Canonical URL & Schema.org JSON-LD Manager
 *
 * Keeps `<head>` metadata and structured data synchronized on every SPA route transition
 * so Googlebot (WRS), AdSense crawlers, and social share scrapers always see accurate,
 * clean, rich metadata and full plain-text `articleBody` structured data.
 */

import { Article } from '../types';
import { getArticleBrand, getArticleLink, getCategorySlug, formatBrandUrl } from '../categories';
import {
  SITE_NAME,
  SITE_URL,
  DEFAULT_OG_IMAGE,
  buildCleanDescription,
  countWords,
  extractCleanPlainText,
  sanitizePublicKeywords,
  toIsoDate,
} from './seoContentExtractor';

interface PageSeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  keywords?: string[];
  noindex?: boolean;
  publishedTime?: string;
  section?: string;
  jsonLd: Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content);
  }
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href);
  }
}

function replaceJsonLdScripts(schemas: Record<string, unknown>[]): void {
  if (typeof document === 'undefined') return;
  document.head
    .querySelectorAll('script[type="application/ld+json"][data-aidellex-seo="true"]')
    .forEach((node) => node.remove());

  for (const schema of schemas) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-aidellex-seo', 'true');
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }
}

function resolveCanonicalUrl(canonicalPath: string): string {
  const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  return `${SITE_URL}${cleanPath === '/' ? '' : cleanPath}`;
}

function resolveAbsoluteImageUrl(img?: string): string {
  if (!img) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(img)) return img;
  if (img.startsWith('/')) return `${SITE_URL}${img}`;
  return DEFAULT_OG_IMAGE;
}

export function applySeoConfig(config: PageSeoConfig): void {
  if (typeof document === 'undefined') return;

  const canonicalUrl = resolveCanonicalUrl(config.canonicalPath);
  const ogImage = resolveAbsoluteImageUrl(config.ogImage);
  const robotsValue = config.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  document.title = config.title;

  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', robotsValue);
  upsertMeta('name', 'googlebot', robotsValue);
  upsertMeta(
    'name',
    'keywords',
    config.keywords && config.keywords.length > 0 ? config.keywords.join(', ') : ''
  );

  upsertCanonical(canonicalUrl);

  // OpenGraph
  upsertMeta('property', 'og:type', config.ogType || 'website');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta(
    'property',
    'article:published_time',
    config.ogType === 'article' && config.publishedTime ? config.publishedTime : ''
  );
  upsertMeta(
    'property',
    'article:section',
    config.ogType === 'article' && config.section ? config.section : ''
  );

  // Twitter / X
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', ogImage);

  replaceJsonLdScripts(config.jsonLd);
}

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: DEFAULT_OG_IMAGE,
  },
};

const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  description:
    'Explore latest tech product reviews, smartphones, AI tools, digital launches, and innovation news on Aidellex.',
  publisher: {
    '@type': 'Organization',
    name: SITE_NAME,
    logo: {
      '@type': 'ImageObject',
      url: DEFAULT_OG_IMAGE,
    },
  },
};

export function syncRouteSEO(params: {
  logicalPath: string;
  selectedArticle: Article | null;
  articles: Article[];
  faqs?: Array<{ question: string; answer: string }>;
}): void {
  const { logicalPath, selectedArticle, articles, faqs } = params;
  const lowPath = logicalPath.toLowerCase();

  // 1. Admin routes — strictly noindex
  if (lowPath.startsWith('/admin')) {
    applySeoConfig({
      title: 'Admin Console | Aidellex',
      description: 'Aidellex administration console.',
      canonicalPath: '/',
      noindex: true,
      jsonLd: [],
    });
    return;
  }

  // 2. Article detail page — full Article + BreadcrumbList JSON-LD with clean plain-text articleBody
  if (selectedArticle) {
    const canonicalPath = getArticleLink(selectedArticle);
    const canonicalUrl = `${SITE_URL}${canonicalPath}`;
    const plainBody = extractCleanPlainText(selectedArticle.content || '');
    const description = buildCleanDescription(
      selectedArticle.seoDescription,
      selectedArticle.summary,
      selectedArticle.content
    );
    const publicKeywords = sanitizePublicKeywords(selectedArticle.seoKeywords);
    const isoDate = toIsoDate(selectedArticle.publishDate);
    const imageUrl = resolveAbsoluteImageUrl(selectedArticle.thumbnail);
    const categorySlug = getCategorySlug(selectedArticle.category);
    const brand = categorySlug === 'Mobile_Tech' ? getArticleBrand(selectedArticle) : '';
    const sectionLabel =
      categorySlug === 'Mobile_Tech' && brand
        ? `${brand.replace(/-/g, ' ').toUpperCase()} Tech`
        : categorySlug.replace(/-/g, ' ');

    const seoTitleRaw = (selectedArticle.seoTitle || selectedArticle.title || '').trim();
    const fullTitle = seoTitleRaw.toLowerCase().includes('aidellex')
      ? seoTitleRaw
      : `${seoTitleRaw} | Aidellex`;

    const wordCount = countWords(plainBody || selectedArticle.summary || '');

    const articleSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      headline: selectedArticle.title,
      description,
      image: [imageUrl],
      datePublished: isoDate,
      dateModified: isoDate,
      author: {
        '@type': 'Person',
        name: selectedArticle.author?.name || 'Aidellex Editorial Team',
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
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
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
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: breadcrumbItems.length + 1,
        name: selectedArticle.title,
        item: canonicalUrl,
      });
    } else {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: sectionLabel,
        item: `${SITE_URL}/category/${categorySlug}`,
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: selectedArticle.title,
        item: canonicalUrl,
      });
    }

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    };

    applySeoConfig({
      title: fullTitle,
      description,
      canonicalPath,
      ogType: 'article',
      ogImage: imageUrl,
      keywords: publicKeywords,
      publishedTime: isoDate,
      section: sectionLabel,
      jsonLd: [articleSchema, breadcrumbSchema],
    });
    return;
  }

  // 3. Static & Listing pages
  const staticPages: Record<string, { title: string; description: string; canonicalPath: string }> = {
    '/about': {
      title: 'About Aidellex – Tech Reviews, AI & Innovation Media',
      description:
        'Learn about Aidellex, our editorial standards, and our mission to deliver clear tech product reviews, smartphone comparisons, and AI updates.',
      canonicalPath: '/about',
    },
    '/contact': {
      title: 'Contact Aidellex – Get in Touch With Our Editorial Team',
      description:
        'Contact the Aidellex editorial team for tech news tips, corrections, partnerships, or reader support.',
      canonicalPath: '/contact',
    },
    '/privacy': {
      title: 'Privacy Policy | Aidellex',
      description:
        'Read the Aidellex Privacy Policy explaining how we handle data, cookies, Google Analytics, and advertising preferences safely.',
      canonicalPath: '/privacy',
    },
    '/privacy-policy': {
      title: 'Privacy Policy | Aidellex',
      description:
        'Read the Aidellex Privacy Policy explaining how we handle data, cookies, Google Analytics, and advertising preferences safely.',
      canonicalPath: '/privacy',
    },
    '/terms': {
      title: 'Terms & Conditions | Aidellex',
      description:
        'Review the Aidellex Terms and Conditions governing content usage, editorial disclaimers, and website policies.',
      canonicalPath: '/terms',
    },
    '/terms-and-conditions': {
      title: 'Terms & Conditions | Aidellex',
      description:
        'Review the Aidellex Terms and Conditions governing content usage, editorial disclaimers, and website policies.',
      canonicalPath: '/terms',
    },
    '/trending': {
      title: 'Trending Tech Articles & Smartphone Reviews | Aidellex',
      description:
        'Read the most popular trending tech articles, flagship smartphone reviews, wearables, and AI innovations on Aidellex.',
      canonicalPath: '/trending',
    },
    '/latest': {
      title: 'Latest Tech News, Product Launches & Guides | Aidellex',
      description:
        'Stay updated with the latest published tech product reviews, launches, smartphones, and digital guides on Aidellex.',
      canonicalPath: '/latest',
    },
    '/company': {
      title: 'Tech Companies & Brands – Apple, Samsung, Xiaomi & More | Aidellex',
      description:
        'Browse articles by top technology companies including Apple, Samsung, Google Pixel, Xiaomi, OnePlus, Vivo, OPPO, and Realme on Aidellex.',
      canonicalPath: '/company',
    },
    '/category/mobile_tech': {
      title: 'Tech Companies & Brands – Apple, Samsung, Xiaomi & More | Aidellex',
      description:
        'Browse articles by top technology companies including Apple, Samsung, Google Pixel, Xiaomi, OnePlus, Vivo, OPPO, and Realme on Aidellex.',
      canonicalPath: '/company',
    },
  };

  const matchedStatic = staticPages[lowPath];
  if (matchedStatic) {
    const schemas: Record<string, unknown>[] = [
      ORGANIZATION_SCHEMA,
      {
        '@context': 'https://schema.org',
        '@type': lowPath === '/trending' || lowPath === '/latest' || lowPath === '/company' ? 'CollectionPage' : 'WebPage',
        name: matchedStatic.title,
        description: matchedStatic.description,
        url: `${SITE_URL}${matchedStatic.canonicalPath}`,
      },
    ];
    applySeoConfig({
      title: matchedStatic.title,
      description: matchedStatic.description,
      canonicalPath: matchedStatic.canonicalPath,
      jsonLd: schemas,
    });
    return;
  }

  // 4. Company / Category pages
  if (lowPath.startsWith('/company/') || lowPath.startsWith('/category/')) {
    const parts = logicalPath.split('/').filter(Boolean);
    const rawSegment = parts[parts.length - 1] || 'Tech';
    const isCompanyRoute = lowPath.startsWith('/company/') || lowPath.startsWith('/category/mobile_tech/');
    const canonicalPath = isCompanyRoute
      ? `/company/${formatBrandUrl(rawSegment)}`
      : logicalPath;
    const label = rawSegment
      .replace(/_Company$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const title = `${label} Articles, Reviews & Latest News | Aidellex`;
    const description = `Explore in-depth ${label} reviews, product launches, buying guides, and technology updates on Aidellex.`;

    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description,
      url: `${SITE_URL}${canonicalPath}`,
    };

    applySeoConfig({
      title,
      description,
      canonicalPath,
      jsonLd: [ORGANIZATION_SCHEMA, itemList],
    });
    return;
  }

  // 5. Homepage default — Organization + WebSite + FAQPage + Top Articles ItemList
  const homeSchemas: Record<string, unknown>[] = [ORGANIZATION_SCHEMA, WEBSITE_SCHEMA];

  if (faqs && faqs.length > 0) {
    homeSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.slice(0, 10).map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  if (articles.length > 0) {
    homeSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Latest Articles on Aidellex',
      itemListElement: articles.slice(0, 12).map((art, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}${getArticleLink(art)}`,
        name: art.title,
      })),
    });
  }

  applySeoConfig({
    title: 'Aidellex – Latest Tech Products, Reviews, Smartphones & AI News',
    description:
      'Explore the latest tech products, flagship smartphone reviews, Apple, Samsung, Google Pixel launches, and AI innovation news on Aidellex.',
    canonicalPath: '/',
    ogType: 'website',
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
      'tech products',
    ],
    jsonLd: homeSchemas,
  });
}
