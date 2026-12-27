export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string; // supports HTML or custom block structures
  category: string;
  thumbnail: string;
  author: {
    name: string;
    avatar: string;
    role: string;
    bio?: string;
    trustScore?: string;
    credentials?: string;
    verifiedLabel?: string;
    profileLayout?: string;
  };
  publishDate: string;
  publishedAt?: string; // Exact ISO-8601 publish date & time used for chronological sorting
  createdAt?: string;
  readTime: string; // e.g. "5 min read"
  views: number;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  trending: boolean;
  latest: boolean;
  highlights: string[];
  navbarCategories?: string[];
  productType?: string;
  affiliateEnabled?: boolean;
  affiliateImage?: string;
  affiliateProducts?: AffiliateProduct[];
}

export interface AffiliateProduct {
  id: string;
  name: string;
  url: string;
  discount?: string;
}

export interface SecurityState {
  attemptsCount: number;
  lockedUntil: string | null; // ISO string or null
  logs: SecurityAccessLog[];
}

export interface SecurityAccessLog {
  id: string;
  timestamp: string;
  device: string;
  ip: string;
  success: boolean;
  type: 'LOGIN_ATTEMPT' | 'LOCKOUT' | 'UNLOCKED' | 'SUSPICIOUS_ACTIVITY';
  details: string;
}

export interface AdminAnalytics {
  totalViews: number;
  articleCount: number;
  categoryDistribution: {
    ai: number;
    earning: number;
    tech: number;
  };
  recentSearches: string[];
}

export interface Smartphone {
  id: string;
  name: string;
  brand: string; // e.g. 'iphone', 'samsung', etc.
  image: string;
  highlight: string;
  specs: string;
  created_at?: string;
  sort_order?: number;
}

export interface Ebook {
  id: string;
  title: string;
  cover_url: string;
  front_cover_url?: string | null;
  pdf_url: string;
  file_size?: number | null;
  page_count?: number | null;
  created_at?: string;
}
