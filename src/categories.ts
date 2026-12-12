import React from 'react';
import { 
  Cpu, 
  Laptop, 
  Coins, 
  Layers, 
  Briefcase, 
  Lightbulb, 
  TrendingUp, 
  Globe, 
  Zap, 
  Wallet, 
  CircleDollarSign, 
  Scale, 
  GraduationCap, 
  Brain, 
  Rocket,
  Heart,
  Smartphone
} from 'lucide-react';

export interface CategoryInfo {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  color: string;
  border: string;
  glow: string;
  bgGlow: string;
  accentBorder: string;
  iconBg: string;
  glowColor: string;
  subtext: string;
  countBase: number;
  countUnit: string;
  // Metadata for filtering / display in App.tsx
  title: string;
  tagline: string;
  articleId: string;
  glowTheme: 'purple' | 'blue' | 'emerald' | 'pink' | 'yellow' | 'violet' | 'orange' | 'cyan' | 'amber' | 'teal' | 'rose' | 'indigo' | 'fuchsia' | 'sky';
}

export const CATEGORIES_LIST: CategoryInfo[] = [
  {
    id: 'ai',
    name: 'AI Intelligence',
    icon: Cpu,
    color: 'text-purple-400 group-hover:text-purple-300',
    border: 'border-purple-500/10 hover:border-purple-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(168,85,247,0.12)]',
    bgGlow: 'bg-purple-500/5',
    accentBorder: 'group-hover:border-purple-500/40',
    iconBg: 'bg-purple-950/30 border-purple-500/20 text-purple-400',
    glowColor: 'rgba(168,85,247,0.15)',
    subtext: 'AI Signals Synced',
    countBase: 12,
    countUnit: 'Articles',
    title: 'AI Intelligence Core',
    tagline: 'Latest predictive neural networks and GPT architectures',
    articleId: 'art-1',
    glowTheme: 'purple'
  },
  {
    id: 'tech',
    name: 'Future Tech',
    icon: Laptop,
    color: 'text-blue-400 group-hover:text-blue-300',
    border: 'border-blue-500/10 hover:border-blue-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(59,130,246,0.12)]',
    bgGlow: 'bg-blue-500/5',
    accentBorder: 'group-hover:border-blue-500/40',
    iconBg: 'bg-blue-950/30 border-blue-500/20 text-blue-400',
    glowColor: 'rgba(59,130,246,0.15)',
    subtext: 'Future Insights Flowing',
    countBase: 18,
    countUnit: 'Reports',
    title: 'Future Technology News',
    tagline: 'Tracking room-temperature superconductivity and quantum topological networks',
    articleId: 'art-4',
    glowTheme: 'blue'
  },
  {
    id: 'smart-phones',
    name: 'Company',
    icon: Smartphone,
    color: 'text-cyan-400 group-hover:text-cyan-300',
    border: 'border-cyan-500/10 hover:border-cyan-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(6,182,212,0.12)]',
    bgGlow: 'bg-cyan-500/5',
    accentBorder: 'group-hover:border-cyan-500/40',
    iconBg: 'bg-cyan-950/30 border-cyan-500/20 text-cyan-400',
    glowColor: 'rgba(6,182,212,0.15)',
    subtext: 'Tech Companies',
    countBase: 0,
    countUnit: 'Companies',
    title: 'Company',
    tagline: 'AI-infused pocket chips, active cooling bodies, and flexible structures',
    articleId: 'art-smartphones',
    glowTheme: 'cyan'
  },
  {
    id: 'crypto',
    name: 'Crypto Currency',
    icon: TrendingUp,
    color: 'text-orange-400 group-hover:text-orange-300',
    border: 'border-orange-500/10 hover:border-orange-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(249,115,22,0.12)]',
    bgGlow: 'bg-orange-500/5',
    accentBorder: 'group-hover:border-orange-500/40',
    iconBg: 'bg-orange-950/30 border-orange-500/20 text-orange-400',
    glowColor: 'rgba(249,115,22,0.15)',
    subtext: 'Market Stream Live',
    countBase: 41,
    countUnit: 'Updates',
    title: 'Crypto Currency Platform',
    tagline: 'High-frequency blockchain ledger streams and arbitrage validation',
    articleId: 'art-13',
    glowTheme: 'orange'
  },
  {
    id: 'business_2026',
    name: '2026 Business',
    icon: Globe,
    color: 'text-cyan-400 group-hover:text-cyan-300',
    border: 'border-cyan-500/10 hover:border-cyan-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(6,182,212,0.12)]',
    bgGlow: 'bg-cyan-500/5',
    accentBorder: 'group-hover:border-cyan-500/40',
    iconBg: 'bg-cyan-950/30 border-cyan-500/20 text-cyan-400',
    glowColor: 'rgba(6,182,212,0.15)',
    subtext: 'Future Insights Flowing',
    countBase: 18,
    countUnit: 'Reports',
    title: '2026 Business & Emerging Markets',
    tagline: 'Navigating high-growth strategies, modern structures, and predictive business models in 2026',
    articleId: 'art-15',
    glowTheme: 'cyan'
  },
  {
    id: 'genz_earning',
    name: 'GenZ Earning',
    icon: Zap,
    color: 'text-amber-400 group-hover:text-amber-300',
    border: 'border-amber-500/10 hover:border-amber-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(245,158,11,0.12)]',
    bgGlow: 'bg-amber-500/5',
    accentBorder: 'group-hover:border-amber-500/40',
    iconBg: 'bg-amber-950/30 border-amber-500/20 text-amber-400',
    glowColor: 'rgba(245,158,11,0.15)',
    subtext: 'Revenue Intel Active',
    countBase: 22,
    countUnit: 'Methods',
    title: 'GenZ Earning Blueprints',
    tagline: 'Revolutionary digital side hustles, micro-SaaS networks, and modern passive income models',
    articleId: 'art-16',
    glowTheme: 'amber'
  },
  {
    id: 'investment',
    name: 'Investment',
    icon: Wallet,
    color: 'text-[#14b8a6] group-hover:text-teal-300',
    border: 'border-teal-500/10 hover:border-teal-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(20,184,166,0.12)]',
    bgGlow: 'bg-teal-500/5',
    accentBorder: 'group-hover:border-teal-500/40',
    iconBg: 'bg-teal-950/30 border-teal-500/20 text-teal-400',
    glowColor: 'rgba(20,184,166,0.15)',
    subtext: 'Market Stream Live',
    countBase: 15,
    countUnit: 'Insights',
    title: 'High-Yield Investment Strategies',
    tagline: 'Exposing liquid yield reserves, decentralized micro-leasing networks, and portfolio scaling architectures',
    articleId: 'art-17',
    glowTheme: 'teal'
  },
  {
    id: 'india_education',
    name: 'India Education System',
    icon: GraduationCap,
    color: 'text-indigo-400 group-hover:text-indigo-300',
    border: 'border-indigo-500/10 hover:border-indigo-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(99,102,241,0.12)]',
    bgGlow: 'bg-indigo-500/5',
    accentBorder: 'group-hover:border-indigo-500/40',
    iconBg: 'bg-indigo-950/30 border-indigo-500/20 text-indigo-400',
    glowColor: 'rgba(99,102,241,0.15)',
    subtext: 'Neural Reports Active',
    countBase: 41,
    countUnit: 'Updates',
    title: 'India Education System Reforms',
    tagline: 'Leveraging AI-driven specialized instruction and cognitive localized tutoring systems in India',
    articleId: 'art-20',
    glowTheme: 'indigo'
  },
  {
    id: 'ai_careers',
    name: 'AI Careers',
    icon: Brain,
    color: 'text-fuchsia-400 group-hover:text-fuchsia-300',
    border: 'border-fuchsia-500/10 hover:border-fuchsia-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(217,70,239,0.12)]',
    bgGlow: 'bg-fuchsia-500/5',
    accentBorder: 'group-hover:border-fuchsia-500/40',
    iconBg: 'bg-fuchsia-950/30 border-fuchsia-500/20 text-fuchsia-400',
    glowColor: 'rgba(217,70,239,0.15)',
    subtext: 'AI Signals Synced',
    countBase: 18,
    countUnit: 'Articles',
    title: 'Next-Gen AI Careers',
    tagline: 'Transitioning into high-paying roles: Cognitive Chain Engineering, prompt orchestration, and autonomous agent design',
    articleId: 'art-9',
    glowTheme: 'fuchsia'
  },
  {
    id: 'online_income',
    name: 'Online Income',
    icon: Laptop,
    color: 'text-sky-400 group-hover:text-sky-300',
    border: 'border-sky-500/10 hover:border-sky-500/35',
    glow: 'group-hover:shadow-[0_0_20px_rgba(14,165,233,0.12)]',
    bgGlow: 'bg-sky-500/5',
    accentBorder: 'group-hover:border-sky-500/40',
    iconBg: 'bg-sky-950/30 border-sky-500/20 text-sky-400',
    glowColor: 'rgba(14,165,233,0.15)',
    subtext: 'Market Stream Live',
    countBase: 27,
    countUnit: 'Reports',
    title: 'Sustained Online Income Protocols',
    tagline: 'Passive earning frameworks, compute resource leasing, and subscription affiliate cascades',
    articleId: 'art-12',
    glowTheme: 'sky'
  },

];

export function getCategorySlug(catStr: string): string {
  const clean = (catStr || '').toLowerCase().trim();
  if (clean === 'ai' || clean === 'ai intelligence' || clean === 'ai_industry' || clean === 'ai_careers' || clean === 'ai-intelligence') return 'ai-intelligence';
  if (clean === 'earning' || clean === 'digital earning' || clean === 'online_income' || clean === 'genz_earning' || clean === 'digital-earning') return 'digital-earning';
  if (clean === 'tech' || clean === 'future tech' || clean === 'digital_gold' || clean === 'investment' || clean === 'future-tech') return 'future-tech';
  if (clean === 'smart-phones' || clean === 'smart-phone' || clean === 'smart phones' || clean === 'smart-mobile' || clean === 'smart mobile' || clean === 'mobile_tech') return 'Mobile_Tech';
  if (clean === 'crypto' || clean === 'crypto-currency' || clean === 'crypto currency' || clean === 'cryptocurrency') return 'crypto-currency';
  
  return clean.replace(/_/g, '-').replace(/\s+/g, '-');
}

export function formatBrandUrl(brandId: string): string {
  const clean = (brandId || '').toLowerCase().trim().replace(/_company$/i, '');
  if (!clean || clean === 'none') return 'apple';
  if (clean === 'iphone' || clean === 'apple') return 'apple';
  if (clean === 'xiaomic' || clean === 'xiaomy' || clean === 'xiaomi') return 'xiaomi';
  if (clean === 'google' || clean === 'pixel' || clean === 'google_pixel' || clean === 'google-pixel') return 'google-pixel';
  return clean.replace(/\s+/g, '-');
}

export function parseBrandFromUrl(segment: string): string {
  return formatBrandUrl(decodeURIComponent(segment || ''));
}

export function getArticleBrand(art: { title?: string; content?: string; slug?: string; seoKeywords?: string; tags?: string[]; category?: string }): string {
  const cat = (art.category || '').toLowerCase().trim();
  if (cat !== 'smart-phones' && cat !== 'mobile_tech' && cat !== 'mobiles || tech') {
    return 'none';
  }

  const seoKeywordsLower = (art.seoKeywords || '').toLowerCase();
  
  // 0. Explicit brand_ metadata tag check (highest priority of all!)
  if (seoKeywordsLower.includes('brand_xiaomi') || seoKeywordsLower.includes('brand_xiaomic') || seoKeywordsLower.includes('brand_xiaomy')) return 'xiaomi';
  if (seoKeywordsLower.includes('brand_samsung')) return 'samsung';
  if (seoKeywordsLower.includes('brand_apple')) return 'apple';
  if (seoKeywordsLower.includes('brand_oppo')) return 'oppo';
  if (seoKeywordsLower.includes('brand_realme')) return 'realme';
  if (seoKeywordsLower.includes('brand_oneplus')) return 'oneplus';
  if (seoKeywordsLower.includes('brand_vivo')) return 'vivo';
  if (seoKeywordsLower.includes('brand_google-pixel') || seoKeywordsLower.includes('brand_google_pixel') || seoKeywordsLower.includes('brand_pixel')) return 'google-pixel';
  const explicitBrandMatch = seoKeywordsLower.match(/\bbrand_([a-z0-9-]+)\b/);
  if (explicitBrandMatch && explicitBrandMatch[1]) {
    return explicitBrandMatch[1];
  }

  // 1. Precise check on Title (very high confidence)
  const titleLower = (art.title || '').toLowerCase();
  if (/\b(samsung|galaxy|s25|s24|s26)\b/i.test(titleLower)) return 'samsung';
  if (/\b(xiaomi|xiaomic|xiamoc|xiamic|redmi|poco|xiaomy)\b/i.test(titleLower)) return 'xiaomi';
  if (/\b(oneplus|one plus)\b/i.test(titleLower)) return 'oneplus';
  if (/\b(realme|real me|real-me)\b/i.test(titleLower)) return 'realme';
  if (/\b(oppo|opo|oopo)\b/i.test(titleLower)) return 'oppo';
  if (/\b(vivo)\b/i.test(titleLower)) return 'vivo';
  if (/\b(pixel|google pixel|google-pixel)\b/i.test(titleLower)) return 'google-pixel';
  if (/\b(apple|iphone|ipad|macbook|ios)\b/i.test(titleLower)) return 'apple';

  // 2. Precise check on Slug
  const slugLower = (art.slug || '').toLowerCase();
  if (/\b(samsung|galaxy|s25|s24)\b/i.test(slugLower) || slugLower.includes('s25') || slugLower.includes('s24')) return 'samsung';
  if (/\b(xiaomi|redmi|poco|xiaomic)\b/i.test(slugLower)) return 'xiaomi';
  if (/\b(oneplus|one-plus)\b/i.test(slugLower)) return 'oneplus';
  if (/\b(realme|real-me)\b/i.test(slugLower)) return 'realme';
  if (/\b(oppo)\b/i.test(slugLower) || slugLower.split('-').includes('oppo')) return 'oppo';
  if (/\b(vivo)\b/i.test(slugLower)) return 'vivo';
  if (/\b(google-pixel|pixel)\b/i.test(slugLower)) return 'google-pixel';
  if (/\b(apple|iphone)\b/i.test(slugLower)) return 'apple';

  // 3. Fallback to SEO Keywords match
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

  // 4. Fallback to tags check
  const tagsLower = (art.tags || []).map((t: string) => t.toLowerCase());
  if (tagsLower.some(t => t.includes('xiaomi') || t.includes('xiaomic') || t.includes('redmi') || t.includes('poco'))) return 'xiaomi';
  if (tagsLower.some(t => t.includes('oppo') || t.includes('opo'))) return 'oppo';
  if (tagsLower.some(t => t.includes('realme') || t.includes('real-me'))) return 'realme';
  if (tagsLower.some(t => t.includes('oneplus'))) return 'oneplus';
  if (tagsLower.some(t => t.includes('apple') || t.includes('iphone'))) return 'apple';
  if (tagsLower.some(t => t.includes('samsung') || t.includes('galaxy'))) return 'samsung';
  if (tagsLower.some(t => t.includes('vivo'))) return 'vivo';
  if (tagsLower.some(t => t.includes('pixel') || t.includes('google-pixel'))) return 'google-pixel';

  // 5. Content fuzzy pattern scanning with strict boundary constraints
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

  // 6. Fallback determination: Only default to 'apple' if the category is indeed smart-phones/mobile
  if (cat === 'smart-phones' || cat === 'mobile_tech' || cat === 'mobiles || tech') {
    return 'apple';
  }

  return 'none'; // fallback for other categories so they don't leak into manufacturer portals
}

export function getArticleLink(art: { category: string; slug: string; title?: string; content?: string; seoKeywords?: string; tags?: string[] }): string {
  const catSlug = getCategorySlug(art.category);
  const cleanSlug = (art.slug || '').replace(/^\/+/, '');
  if (catSlug === 'Mobile_Tech' || (art.category || '').toLowerCase().trim() === 'smart-phones') {
    const brand = formatBrandUrl(getArticleBrand(art));
    return `/company/${brand}/${cleanSlug}`;
  }
  return `/category/${catSlug}/article/${cleanSlug}`;
}

