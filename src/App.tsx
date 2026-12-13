import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { getAdminSession, createAdminSession, terminateAdminSession } from './data';
import { 
  getSupabaseArticles, 
  getInitialCachedArticles,
  getSupabaseArticleBySlug,
  getSupabaseArticleById,
  insertSupabaseArticle, 
  updateSupabaseArticle, 
  deleteSupabaseArticle, 
  subscribeToArticlesLive, 
  trackSupabaseActiveSession, 
  logSupabasePageView,
  mapRowToArticle,
  isRealArticle
} from './lib/supabaseBlog';
import { supabase } from './lib/supabase';
import { Article } from './types';
import { SplashScreen } from './components/SplashScreen';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Categories } from './components/Categories';
import { ArticleCard } from './components/ArticleCard';
import { ArticleDetail } from './components/ArticleDetail';
import { ArticleCardSkeleton, ArticleDetailSkeleton, ArticleGridSkeleton } from './components/Skeletons';
import { SearchOverlay } from './components/SearchOverlay';
import AdminPanel from './components/AdminPanel';
import { AboutPage, AIPage, EarningPage, TechPage, SmartPhonesPage, StudentArenaPage } from './components/Pages';
import { PrivacyPage, TermsPage } from './components/LegalPages';
import { ContactPage } from './components/ContactWizardPage';
import { Footer } from './components/Footer';
import { Link } from './components/Link';
import { Flame, ShieldCheck, Sparkles, AlertTriangle, ArrowRight, ArrowLeft, Coins, Newspaper, BookOpen, CheckCircle, Database, GraduationCap, Search, Bell, X, HelpCircle, ChevronDown, ChevronUp, ChevronRight } from 'lucide-react';
import { VisualEditor, DEFAULT_CUSTOMIZATIONS, WebsiteCustomizations } from './components/VisualEditor';
import { CATEGORIES_LIST, getCategorySlug, formatBrandUrl, parseBrandFromUrl, getArticleBrand } from './categories';
import { InstallPrompt } from './components/InstallPrompt';
import { checkAdultWords, playSafetyAlarmSound, filterArticlesFuzzy } from './lib/searchUtils';
import { AIAssistantPage } from './components/AIAssistantPage';
import { AdminAIPage } from './components/AdminAIPage';
import { AdminFAQPage } from './components/AdminFAQPage';
import { trackGAPageView } from './lib/analytics';
import { syncRouteSEO } from './lib/seoManager';

const getCategoryId = (catStr: string): string => {
  const clean = (catStr || '').toLowerCase().trim();
  if (clean === 'ai' || clean === 'ai intelligence' || clean === 'ai_industry' || clean === 'ai_careers') return 'ai';
  if (clean === 'earning' || clean === 'digital earning' || clean === 'online_income' || clean === 'genz_earning' || clean === 'crypto') return 'earning';
  if (clean === 'tech' || clean === 'future tech' || clean === 'digital_gold' || clean === 'investment') return 'tech';
  // Check CATEGORIES_LIST match
  const found = CATEGORIES_LIST.find(c => c.id.toLowerCase() === clean || c.name.toLowerCase() === clean);
  if (found) return found.id;
  return clean;
};

const DEFAULT_FAQS_STATIC = [
  { id: '8a3e75e9-4e4b-4c40-baa4-d19e917d057a', question: 'What is Aidellex?', answer: 'Aidellex is a tech platform publishing clear reviews, launches, and buying guides on smartphones, wearables, and modern gadgets.', display_order: 1, is_active: true },
  { id: '3c1bf3f2-1ff2-441d-b82b-6fb94bca02fe', question: 'Is Aidellex free?', answer: 'Yes. All articles, reviews, and guides on Aidellex are completely free to read.', display_order: 2, is_active: true },
  { id: '1cb8eae1-5ed2-40f4-90ef-87a2bdc1ef4a', question: 'How often is content updated?', answer: 'New product reviews, launches, and tech updates are published regularly.', display_order: 3, is_active: true },
  { id: '9b2f6ef1-0ad2-43bb-bb83-de04dcc0b3ea', question: 'Can students use Aidellex?', answer: 'Yes. We publish budget smartphone guides, laptop picks, and simple tech explanations made for students and everyday buyers.', display_order: 4, is_active: true },
  { id: 'bc9f2e30-6db2-48a0-ba02-df9ea67e6b72', question: 'Are Aidellex reviews unbiased?', answer: 'Yes. Every review and buying guide is written independently based on real specifications, value, and everyday use.', display_order: 5, is_active: true },
  { id: '6dfc3ef4-8cc2-4df2-a392-ae3ca6081be2', question: 'Which tech brands can I explore on Aidellex?', answer: 'You can explore Apple, Samsung, Google Pixel, Xiaomi, OnePlus, Vivo, OPPO, Realme, and other leading tech companies.', display_order: 6, is_active: true },
  { id: '0cfd3fe1-3cb2-4bc2-8f12-ef4caf89ab40', question: 'How can I contact Aidellex?', answer: 'You can reach our team directly anytime through the Contact page.', display_order: 7, is_active: true },
  { id: '3ef2a6d1-4db3-43ef-ba02-ae3c40fd3fa1', question: 'Are articles researched?', answer: 'Yes. Every article is verified and cleanly structured before publication.', display_order: 8, is_active: true },
  { id: '9efcbd32-8dc0-45db-b9cd-ae3bf0eaefbd', question: 'Can I access Aidellex on mobile?', answer: 'Yes. Aidellex works smoothly on phones, tablets, and desktops, and can even be installed as an app.', display_order: 9, is_active: true },
  { id: '5fe2bfd3-cd30-4be1-9ae0-cb9e8fca9bfa', question: 'Why should I trust Aidellex?', answer: 'Aidellex focuses on clear, honest, and easy-to-read tech coverage without unnecessary clutter.', display_order: 10, is_active: true }
];

// OWNER PATH LOGICAL ROUTE EXTRACTOR
export const getLogicalPath = (path: string): string => {
  const lowPath = path.toLowerCase();
  const prefix = '/admin-financerevealex/piyushsharma';
  if (lowPath.startsWith(prefix)) {
    let sub = path.substring(prefix.length);
    const lowSub = sub.toLowerCase();
    if (lowSub === '-dashboard' || lowSub === '-dashboard/') {
      return '/admin-financerevealex/piyushsharma-dashboard';
    }
    if (!sub.startsWith('/')) {
      sub = '/' + sub;
    }
    if (sub.startsWith('//')) {
      sub = sub.substring(1);
    }
    return sub;
  }
  return path;
};

// DETECT ACTIVE ARTICLE SLUG FROM LOGICAL PATH
export const getArticleSlugFromLogicalPath = (path: string): string | null => {
  const cleanPath = path.replace(/\/+$/, '') || '/';
  const lowLogical = cleanPath.toLowerCase();

  // 1. New clean format: /company/:brand/:articleSlug
  const companyArticleRegex = /^\/company\/([^/]+)\/([^/]+)/i;
  const companyMatch = cleanPath.match(companyArticleRegex);
  if (companyMatch) {
    return decodeURIComponent(companyMatch[2]);
  }

  // 2. Legacy format: /category/Mobile_Tech/:brandCompany/article/:articleSlug
  const mobileTechArticleRegex = /^\/category\/Mobile_Tech\/([^/]+)\/article\/([^/]+)/i;
  const mtMatch = cleanPath.match(mobileTechArticleRegex);
  if (mtMatch) {
    return decodeURIComponent(mtMatch[2]);
  }

  // 3. Legacy format: /category/:categorySlug/article/:articleSlug
  const categoryArticleRegex = /^\/category\/([^/]+)\/article\/([^/]+)/i;
  const match = cleanPath.match(categoryArticleRegex);
  if (match) {
    return decodeURIComponent(match[2]);
  }

  // 4. Known static & company directory non-article routes
  if (
    cleanPath === '/' || 
    lowLogical === '/company' ||
    /^\/company\/[^/]+$/i.test(cleanPath) ||
    lowLogical === '/privacy' || 
    lowLogical === '/privacy-policy' ||
    lowLogical === '/terms' || 
    lowLogical === '/terms-and-conditions' ||
    lowLogical === '/terms-of-service' ||
    lowLogical === '/about' || 
    lowLogical === '/contact' || 
    lowLogical === '/ai' || 
    lowLogical === '/earning' || 
    lowLogical === '/tech' ||
    lowLogical === '/student-arena' ||
    lowLogical === '/ai-assistant' ||
    lowLogical === '/admin-ai' ||
    lowLogical === '/admin/faqs' ||
    lowLogical === '/smart-phones' ||
    lowLogical === '/category/smart-phones' ||
    lowLogical === '/category/mobile_tech' ||
    lowLogical.startsWith('/smart-phones/') ||
    (lowLogical.startsWith('/category/smart-phones/') && !lowLogical.includes('/article/')) ||
    (lowLogical.startsWith('/category/mobile_tech/') && !lowLogical.includes('/article/')) ||
    lowLogical === '/navbar-ai' ||
    lowLogical === '/navbar-earning' ||
    lowLogical === '/navbar-tech' ||
    lowLogical === '/latest' ||
    lowLogical === '/trending' ||
    lowLogical.startsWith('/admin') ||
    (lowLogical.startsWith('/category/') && !lowLogical.includes('/article/'))
  ) {
    return null;
  }
  
  // Clean leading slash e.g. "/top-10-ai-tools" -> "top-10-ai-tools"
  const cleaned = cleanPath.replace(/^\//, '');
  const slug = cleaned.startsWith('article/') ? cleaned.substring(8) : cleaned;
  return slug || null;
};

export default function App() {
  const [articles, setArticles] = useState<Article[]>(getInitialCachedArticles);
  const [isLoadingArticles, setIsLoadingArticles] = useState<boolean>(() => getInitialCachedArticles().length === 0);
  const [currentFullArticle, setCurrentFullArticle] = useState<Article | null>(null);
  const [isLoadingArticleDetail, setIsLoadingArticleDetail] = useState<boolean>(false);
  const [trendingOrder, setTrendingOrder] = useState<string[]>([]);
  const [categoryOrders, setCategoryOrders] = useState<Record<string, string[]>>({});
  const [companyOrders, setCompanyOrders] = useState<Record<string, string[]>>({});
  const [publicFaqs, setPublicFaqs] = useState<any[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname;
    }
    return '/';
  });

  // Branded initial loading splash state (homepage & general listings only)
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const lPath = getLogicalPath(window.location.pathname);
      const isArticleDetailRoute = getArticleSlugFromLogicalPath(lPath);
      // Direct article routes use ArticleDetailSkeleton; homepage & listings use splash
      return !isArticleDetailRoute;
    }
    return true;
  });
  const splashDismissedRef = useRef<boolean>(false);

  const dismissSplash = useCallback(() => {
    if (splashDismissedRef.current) return;
    splashDismissedRef.current = true;
    setShowSplash(false);
  }, []);
  
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [catSearchQuery, setCatSearchQuery] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('aidellex_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });
  const [fallbackRippleTheme, setFallbackRippleTheme] = useState<'dark' | 'light' | null>(null);
  const isThemeRippleRunningRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('aidellex_theme', theme);
    }
  }, [theme]);

  // 1-second Center-Originating Water-Droplet Circular Ripple Theme Transition (Light <-> Dark)
  const handleToggleTheme = useCallback(() => {
    if (isThemeRippleRunningRef.current) return;
    const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';

    const applyThemeDom = () => {
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('aidellex_theme', nextTheme);
      flushSync(() => {
        setTheme(nextTheme);
      });
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof document === 'undefined') {
      applyThemeDom();
      return;
    }

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void | Promise<void>) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (typeof docWithVT.startViewTransition === 'function') {
      isThemeRippleRunningRef.current = true;
      document.documentElement.classList.add('theme-ripple-active');

      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const maxRadius = Math.hypot(cx, cy) + 28;

      const transition = docWithVT.startViewTransition(async () => {
        applyThemeDom();
        // Yield a microtask so WebGL Hero canvas MutationObserver redraws in the new theme before snapshot
        await Promise.resolve();
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${cx}px ${cy}px)`,
                `circle(${maxRadius}px at ${cx}px ${cy}px)`,
              ],
            },
            {
              duration: 1000,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Safe ignore if transition aborted
        });

      transition.finished.finally(() => {
        document.documentElement.classList.remove('theme-ripple-active');
        isThemeRippleRunningRef.current = false;
      });
      return;
    }

    // Fallback smooth 1-second center water-droplet ripple for browsers without View Transitions API
    isThemeRippleRunningRef.current = true;
    setFallbackRippleTheme(nextTheme);
    window.setTimeout(() => {
      document.documentElement.classList.add('theme-ripple-active');
      applyThemeDom();
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('theme-ripple-active');
      });
    }, 460);
    window.setTimeout(() => {
      setFallbackRippleTheme(null);
      isThemeRippleRunningRef.current = false;
    }, 1000);
  }, [theme]);

  const logicalPath = getLogicalPath(currentPath);

  // OWNER VISUAL BUILDER ADMINISTRATION STATES
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return getAdminSession().authenticated;
    }
    return false;
  });

  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [customizations, setCustomizations] = useState<WebsiteCustomizations>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('aidellex_website_customizations_v1') || localStorage.getItem('textain_website_customizations_v1');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed?.elements?.hero_btn_left?.text === 'Explore AI') {
            parsed.elements.hero_btn_left.text = 'Explore Articles';
          }
          if (parsed?.elements?.hero_heading) {
            const oldText = (parsed.elements.hero_heading.text || '').toLowerCase();
            if (oldText.includes('money') || oldText.includes('finance')) {
              parsed.elements.hero_heading.text = DEFAULT_CUSTOMIZATIONS.elements.hero_heading.text;
            }
            parsed.elements.hero_heading.textAlign = 'center';
            parsed.elements.hero_heading.textColor = '';
          }
          if (parsed?.elements?.hero_desc) {
            const oldDesc = (parsed.elements.hero_desc.text || '').toLowerCase();
            if (oldDesc.includes('liquidity') || oldDesc.includes('quantum') || oldDesc.includes('income')) {
              parsed.elements.hero_desc.text = DEFAULT_CUSTOMIZATIONS.elements.hero_desc.text;
            }
            parsed.elements.hero_desc.textAlign = 'center';
            parsed.elements.hero_desc.textColor = '';
          }
          return parsed;
        } catch {}
      }
    }
    return DEFAULT_CUSTOMIZATIONS;
  });

  // Seamless pushState Interception layer to keep owner routes synchronized and active
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const originalPushState = window.history.pushState;
    
    const interceptedPushState = function(this: any, state: any, title: string, url?: string | null) {
      if (typeof url === 'string') {
        const adminSession = getAdminSession();
        if (adminSession.authenticated) {
          if (!url.toLowerCase().startsWith('http') && !url.toLowerCase().startsWith('//')) {
            const prefix = '/admin-financerevealex/piyushsharma';
            if (!url.toLowerCase().startsWith('/admin-financerevealex')) {
              const cleanUrl = url.startsWith('/') ? url : '/' + url;
              url = prefix + (cleanUrl === '/' ? '' : cleanUrl);
            }
          }
        }
      }
      return originalPushState.apply(this, [state, title, url]);
    };

    window.history.pushState = interceptedPushState;
    return () => {
      window.history.pushState = originalPushState;
    };
  }, []);

  // Periodically check sessions so navbar responds to auth states instantly
  useEffect(() => {
    const handleCheckAuth = () => {
      setIsAdminAuthorized(getAdminSession().authenticated);
    };
    handleCheckAuth();
    const interval = setInterval(handleCheckAuth, 1000);
    return () => clearInterval(interval);
  }, []);

  const [activeSessionCount, setActiveSessionCount] = useState<number>(1);

  // Category safety alarm sound tracking
  const lastCategoryWasAdult = useRef(false);
  const isCategoryAdult = checkAdultWords(catSearchQuery);
  useEffect(() => {
    if (isCategoryAdult && !lastCategoryWasAdult.current) {
      playSafetyAlarmSound();
    }
    lastCategoryWasAdult.current = isCategoryAdult;
  }, [isCategoryAdult]);

  // SUPABASE INTEGRATION PIPELINE: Synchronize articles from live Postgres database
  const pullArticles = useCallback(async () => {
    try {
      console.log("[Supabase] Initializing core synchronization pipeline (parallelized)...");

      // Parallel execution of all remote database reads
      const [articlesRes, trendRes, catRes, compRes, faqRes] = await Promise.allSettled([
        getSupabaseArticles({ limit: 60 }),
        supabase.from('trending_articles').select('article_id').order('display_order', { ascending: true }),
        supabase.from('category_article_order').select('category_slug, article_id').order('display_order', { ascending: true }),
        supabase.from('company_article_order').select('company_slug, article_id').order('display_order', { ascending: true }),
        supabase.from('faqs').select('*').eq('is_active', true).order('display_order', { ascending: true })
      ]);

      // 1. Process articles (filter out any mock test fixtures)
      if (articlesRes.status === 'fulfilled') {
        const rows = articlesRes.value;
        const realRows = rows.filter(isRealArticle);

        setArticles(realRows);
        setIsLoadingArticles(false);
        console.log(`[Supabase Sync] Successfully synchronized ${realRows.length} dynamic blog rows.`);
      } else {
        console.warn("[Supabase Articles Sync Failed]:", articlesRes.reason);
        setIsLoadingArticles(false);
      }

      // 2. Process custom sorts
      if (trendRes.status === 'fulfilled' && trendRes.value.data) {
        setTrendingOrder(trendRes.value.data.map(r => r.article_id));
      }

      if (catRes.status === 'fulfilled' && catRes.value.data) {
        const catMap: Record<string, string[]> = {};
        catRes.value.data.forEach(r => {
          if (!catMap[r.category_slug]) catMap[r.category_slug] = [];
          catMap[r.category_slug].push(r.article_id);
        });
        setCategoryOrders(catMap);
      }

      if (compRes.status === 'fulfilled' && compRes.value.data) {
        const compMap: Record<string, string[]> = {};
        compRes.value.data.forEach(r => {
          if (!compMap[r.company_slug]) compMap[r.company_slug] = [];
          compMap[r.company_slug].push(r.article_id);
        });
        setCompanyOrders(compMap);
      }

      // 3. Process FAQs
      if (faqRes.status === 'fulfilled') {
        const { data: faqData, error: faqError } = faqRes.value;
        if (!faqError && faqData && faqData.length > 0) {
          setPublicFaqs(faqData);
        } else {
          const cached = localStorage.getItem('aidellex_faqs_fallback_v2');
          if (cached) {
            setPublicFaqs(JSON.parse(cached).filter((f: any) => f.is_active));
          } else {
            localStorage.removeItem('aidellex_faqs_fallback');
            setPublicFaqs(DEFAULT_FAQS_STATIC.filter(f => f.is_active));
          }
        }
      }

    } catch (err: any) {
      console.error("[Supabase Error] Connection to database could not be established:", err.message);
      setIsLoadingArticles(false);
    }
  }, []);

  useEffect(() => {
    const splashStartTime = Date.now();
    const MIN_SPLASH_MS = 1000; // Allow the smooth logo entry and typewriter effect to naturally complete
    let isCancelled = false;

    // Safe fallback timeout: dismiss splash after 5 seconds max if Supabase connection is delayed
    const safetyTimer = setTimeout(() => {
      if (!isCancelled) {
        dismissSplash();
      }
    }, 5000);

    // Initial Supabase data synchronization
    pullArticles().finally(() => {
      if (isCancelled || splashDismissedRef.current) return;
      const elapsed = Date.now() - splashStartTime;
      const delay = Math.max(0, MIN_SPLASH_MS - elapsed);
      setTimeout(() => {
        if (!isCancelled) {
          dismissSplash();
        }
      }, delay);
    });

    // Enable high-fidelity real-time streams
    const liveChannel = subscribeToArticlesLive((payload) => {
      console.log("[Supabase Realtime Channel] Received Postgres change packet:", payload);
      if (payload.eventType === 'INSERT') {
        const item = mapRowToArticle(payload.new);
        if (isRealArticle(item)) {
          setArticles(prev => {
            if (prev.some(a => a.id === item.id)) return prev;
            return [item, ...prev];
          });
        }
      } else if (payload.eventType === 'UPDATE') {
        const item = mapRowToArticle(payload.new);
        if (isRealArticle(item)) {
          setArticles(prev => prev.map(a => a.id === item.id ? item : a));
        }
      } else if (payload.eventType === 'DELETE') {
        const deletedId = payload.old?.id;
        if (deletedId) {
          setArticles(prev => prev.filter(a => a.id !== deletedId));
        } else {
          pullArticles();
        }
      }
    });

    const handleSorterSync = () => {
      console.log("[Sorter Control Sync Event] Triggering live priority rebuild...");
      pullArticles();
    };

    window.addEventListener('aidellex_articles_updated', handleSorterSync);

    return () => {
      isCancelled = true;
      clearTimeout(safetyTimer);
      liveChannel.unsubscribe();
      window.removeEventListener('aidellex_articles_updated', handleSorterSync);
    };
  }, [pullArticles, dismissSplash]);

  // TELEMETRY AGENT: Track live visitor sessions and log analytical page views
  useEffect(() => {
    const sessionId = 'session-' + Math.random().toString(36).substring(2, 11);

    const logAnalytics = () => {
      trackSupabaseActiveSession(sessionId, window.location.pathname)
        .then(count => setActiveSessionCount(count))
        .catch(() => {});

      const matchedSlug = window.location.pathname.replace(/^\/article\//, '').replace(/^\//, '') || 'homepage';
      const deviceType = window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop';
      logSupabasePageView(matchedSlug, deviceType, document.referrer || '').catch(() => {});
    };

    logAnalytics();

    // Loop active ping signals every 25 seconds (optimized from 5s to eliminate database strain)
    const timer = setInterval(() => {
      if (!document.hidden) {
        trackSupabaseActiveSession(sessionId, window.location.pathname)
          .then(count => setActiveSessionCount(count))
          .catch(() => {});
      }
    }, 25000);

    const handleVisibility = () => {
      if (!document.hidden) {
        trackSupabaseActiveSession(sessionId, window.location.pathname)
          .then(count => setActiveSessionCount(count))
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentPath]);

  // Instantly redirect unauthorized user attempts and wrap authorized admin paths
  useEffect(() => {
    const lowPath = currentPath.toLowerCase();
    const isInsideAdminSpace = lowPath.startsWith('/admin-financerevealex');
    const session = getAdminSession();
    
    if (session.authenticated) {
      // If owner is logged in, they should always stay inside the admin path prefix
      if (!isInsideAdminSpace) {
        const prefix = '/admin-financerevealex/piyushsharma';
        const target = currentPath === '/' ? prefix : `${prefix}${currentPath}`;
        handleNavigate(target);
      }
    } else {
      // Unauthorized attempts to access admin space are redirected
      if (isInsideAdminSpace) {
        const isProtected = lowPath === '/admin-financerevealex/piyushsharma' || 
                            lowPath === '/admin-financerevealex/piyushsharma/' ||
                            lowPath.startsWith('/admin-financerevealex/piyushsharma-dashboard') ||
                            (lowPath.startsWith('/admin-financerevealex') && lowPath !== '/admin-financerevealex' && lowPath !== '/admin-financerevealex/');
        if (isProtected) {
          handleNavigate('/admin-financerevealex');
        }
      }
    }
  }, [currentPath, isAdminAuthorized]);

  // Auto toggle edit mode on visual editor path check
  useEffect(() => {
    const lowPath = currentPath.toLowerCase();
    const isInsideAdminSpace = lowPath.startsWith('/admin-financerevealex/piyushsharma') && !lowPath.startsWith('/admin-financerevealex/piyushsharma-dashboard');
    if (isInsideAdminSpace && isAdminAuthorized) {
      // Allow editor to remain active or default to true on homepage
      setIsEditMode(prev => prev || currentPath.toLowerCase() === '/admin-financerevealex/piyushsharma');
    } else {
      setIsEditMode(false);
    }
  }, [currentPath, isAdminAuthorized]);

  const [historyStack, setHistoryStack] = useState<WebsiteCustomizations[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Initialize history stack when customizations loaded
  useEffect(() => {
    if (customizations && historyStack.length === 0) {
      setHistoryStack([customizations]);
      setHistoryIndex(0);
    }
  }, [customizations]);

  const updateCustomizations = (nextCust: WebsiteCustomizations) => {
    setCustomizations(nextCust);
    const updatedStack = historyStack.slice(0, historyIndex + 1);
    setHistoryStack([...updatedStack, nextCust]);
    setHistoryIndex(updatedStack.length);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      setHistoryIndex(idx);
      setCustomizations(historyStack[idx]);
    }
  };

  const handleRestoreBackup = () => {
    if (historyStack.length > 0) {
      setCustomizations(historyStack[0]);
      setHistoryIndex(0);
    }
  };

  const handleSaveCustomizations = () => {
    localStorage.setItem('aidellex_website_customizations_v1', JSON.stringify(customizations));
  };

  const handleResetCustomizations = () => {
    setCustomizations(DEFAULT_CUSTOMIZATIONS);
    setHistoryStack([DEFAULT_CUSTOMIZATIONS]);
    setHistoryIndex(0);
    localStorage.setItem('aidellex_website_customizations_v1', JSON.stringify(DEFAULT_CUSTOMIZATIONS));
  };

  const handleCategorySearch = (q: string) => {
    setSearchQuery(q);
    setSearchOpen(true);
  };

  // Synchronize path and trigger states
  useEffect(() => {
    const handleUrlChange = () => {
      const path = window.location.pathname;
      setCurrentPath(path);
      setCatSearchQuery('');
      
      // Select category tab automatically based on logicalPath
      const lPath = getLogicalPath(path).toLowerCase();
      let catPath = lPath;
      if (lPath.includes('/article/')) {
        catPath = lPath.substring(0, lPath.indexOf('/article/'));
      }
      if (
        catPath === '/company' ||
        catPath.startsWith('/company/') ||
        catPath === '/smart-phones' || 
        catPath === '/category/smart-phones' || 
        catPath === '/category/mobile_tech' || 
        catPath.startsWith('/category/mobile_tech/')
      ) {
        setActiveCategory(null);
      } else if (catPath === '/category/ai-intelligence' || catPath === '/category/ai') {
        setActiveCategory('ai');
      } else if (catPath === '/category/digital-earning' || catPath === '/category/earning') {
        setActiveCategory('earning');
      } else if (catPath === '/category/future-tech' || catPath === '/category/tech') {
        setActiveCategory('tech');
      } else if (catPath.startsWith('/category/')) {
        const catId = catPath.substring('/category/'.length);
        setActiveCategory(catId);
      } else {
        setActiveCategory(null);
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    handleUrlChange();

    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  // Set category tab filter
  const handleSelectCategory = (cat: string | null) => {
    setActiveCategory(cat);
    setCatSearchQuery('');
    if (cat === 'ai') {
      window.history.pushState(null, '', `/category/ai-intelligence`);
      window.dispatchEvent(new Event('popstate'));
    } else if (cat === 'earning') {
      window.history.pushState(null, '', `/category/digital-earning`);
      window.dispatchEvent(new Event('popstate'));
    } else if (cat === 'tech') {
      window.history.pushState(null, '', `/category/future-tech`);
      window.dispatchEvent(new Event('popstate'));
    } else if (cat === 'smart-phones') {
      window.history.pushState(null, '', `/company`);
      window.dispatchEvent(new Event('popstate'));
    } else if (cat) {
      window.history.pushState(null, '', `/category/${cat}`);
      window.dispatchEvent(new Event('popstate'));
    } else if (cat === null) {
      window.history.pushState(null, '', `/`);
      window.dispatchEvent(new Event('popstate'));
    }
  };

  // Database additions with real-time Supabase integrations
  const handleAddArticle = async (newArt: Article) => {
    try {
      console.log("[Supabase] Creating new article in database:", newArt.slug);
      await insertSupabaseArticle(newArt);
      // Immediately refetch from database to ensure fresh state
      await pullArticles();
    } catch (err: any) {
      console.error("[Supabase Error] Creating article failed:", err.message);
      throw err;
    }
  };

  const handleUpdateArticle = async (updatedArt: Article) => {
    try {
      console.log("[Supabase] Modifying existing article:", updatedArt.slug);
      const saved = await updateSupabaseArticle(updatedArt);
      // Immediately sync active full article cache in React state if currently viewing it
      setCurrentFullArticle((prev) =>
        prev && (prev.id === saved.id || prev.slug === saved.slug) ? saved : prev
      );
      // Optimistically update in-memory list and refetch from database to ensure fresh state
      setArticles((prev) => prev.map((a) => (a.id === saved.id ? { ...a, ...saved } : a)));
      await pullArticles();
    } catch (err: any) {
      console.error("[Supabase Error] Editing article failed:", err.message);
      throw err;
    }
  };

  const handleDeleteArticle = async (id: string) => {
    try {
      console.log("[Supabase] Deleting article:", id);
      await deleteSupabaseArticle(id);
      // Immediately refetch to guarantee the deleted article NEVER reappears
      await pullArticles();
    } catch (err: any) {
      console.error("[Supabase Error] Deleting article failed:", err.message);
    }
  };

  const activeArticleSlug = getArticleSlugFromLogicalPath(logicalPath);

  // Targeted Single Article Synchronization:
  // When an article URL is active, immediately fetch its full content via targeted Supabase query
  // without waiting for or depending on the complete global articles array.
  useEffect(() => {
    if (!activeArticleSlug) {
      setCurrentFullArticle(null);
      setIsLoadingArticleDetail(false);
      return;
    }

    const cleanSlug = activeArticleSlug.toLowerCase().trim();

    // 1. Check if currentFullArticle is already hydrated with full content
    if (currentFullArticle && currentFullArticle.slug.toLowerCase() === cleanSlug && currentFullArticle.content && currentFullArticle.content.trim().length > 30) {
      setIsLoadingArticleDetail(false);
      return;
    }

    // 2. Check if articles state already has this article with full content
    const inList = articles.find(a => a.slug.toLowerCase() === cleanSlug);
    if (inList && inList.content && inList.content.trim().length > 30) {
      setCurrentFullArticle(inList);
      setIsLoadingArticleDetail(false);
      return;
    }

    // If we have lightweight article in list, set it immediately so header/title/tags render with 0ms delay!
    if (inList) {
      setCurrentFullArticle(inList);
    } else {
      setIsLoadingArticleDetail(true);
    }

    // 3. Fetch full article row via targeted Supabase query (.eq('slug', cleanSlug).single())
    let isCancelled = false;
    getSupabaseArticleBySlug(cleanSlug).then(fullArticle => {
      if (isCancelled) return;
      if (fullArticle) {
        setCurrentFullArticle(fullArticle);
        // Hydrate articles list so backwards navigation has full data
        setArticles(prev => {
          const idx = prev.findIndex(a => a.slug.toLowerCase() === cleanSlug || a.id === fullArticle.id);
          if (idx !== -1) {
            const next = [...prev];
            next[idx] = { ...next[idx], ...fullArticle };
            return next;
          }
          return [fullArticle, ...prev];
        });
      }
      setIsLoadingArticleDetail(false);
    }).catch(err => {
      console.warn('[Single Article Fetch Error]', err);
      if (!isCancelled) setIsLoadingArticleDetail(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [activeArticleSlug, articles]);

  const selectedArticle = currentFullArticle || (activeArticleSlug ? (articles.find(art => art.slug.toLowerCase() === activeArticleSlug.toLowerCase()) || null) : null);

  // Google Analytics 4 (GA4): Track global page views and traffic sources on every SPA route transition
  useEffect(() => {
    const pageTitle = selectedArticle?.title ? `${selectedArticle.title} - Aidellex` : undefined;
    trackGAPageView(window.location.pathname + window.location.search, pageTitle);
  }, [currentPath, selectedArticle?.id]);

  // Live SEO, OpenGraph, Canonical & Schema.org JSON-LD synchronization for Google Search & AdSense
  useEffect(() => {
    syncRouteSEO({
      logicalPath,
      selectedArticle,
      articles,
      faqs: publicFaqs.length > 0 ? publicFaqs : DEFAULT_FAQS_STATIC,
    });
  }, [logicalPath, selectedArticle, articles, publicFaqs]);

  // Scroll helper invoked invisibly on pure black right after the previous page's objects finish fading out
  const handleTransitionExitComplete = React.useCallback(() => {
    if (typeof window === 'undefined') return;
    const searchStr = window?.location?.search || '';
    const hashStr = window?.location?.hash || '';

    if (searchStr.includes('scroll=categories') || hashStr === '#categories-section' || hashStr === '#top-categories') {
      const executeScroll = () => {
        const categoriesEl = document.getElementById('top-categories') || document.getElementById('categories-section');
        if (categoriesEl) {
          categoriesEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };
      requestAnimationFrame(() => {
        if (!executeScroll()) {
          setTimeout(executeScroll, 60);
        }
      });
      return;
    }

    // Snap invisibly to the top while the canvas is pure black so the incoming page enters right at top: 0
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
  }, []);

  // Handle in-page category hash scrolls when already on the target route
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchStr = window?.location?.search || '';
    const hashStr = window?.location?.hash || '';
    if (searchStr.includes('scroll=categories') || hashStr === '#categories-section' || hashStr === '#top-categories') {
      const executeScroll = () => {
        const categoriesEl = document.getElementById('top-categories') || document.getElementById('categories-section');
        if (categoriesEl) {
          categoriesEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };
      if (!executeScroll()) {
        requestAnimationFrame(executeScroll);
      }
    }
  }, [currentPath, activeCategory]);

  // Helper page navigation triggers
  const handleNavigate = (href: string) => {
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    if (currentUrl === href) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState(null, '', href);
    window.dispatchEvent(new Event('popstate'));
  };

  // Sections filters for homepage elements
  const trendingArticles = React.useMemo(() => {
    if (trendingOrder && trendingOrder.length > 0) {
      const orderMap = new Map<string, number>(trendingOrder.map((id, index) => [id, index]));
      return articles
        .filter(a => orderMap.has(a.id))
        .sort((a, b) => {
          const idxA = orderMap.get(a.id) ?? 0;
          const idxB = orderMap.get(b.id) ?? 0;
          return idxA - idxB;
        });
    }
    return articles.filter(a => a.trending);
  }, [articles, trendingOrder]);

  const latestArticles = articles.filter(a => a.latest);
  
  const aiArticles = articles.filter(a => 
    getCategoryId(a.category) === 'ai' || 
    (a.navbarCategories || []).some((nc: string) => getCategoryId(nc) === 'ai')
  );
  const earningArticles = articles.filter(a => 
    getCategoryId(a.category) === 'earning' || 
    (a.navbarCategories || []).some((nc: string) => getCategoryId(nc) === 'earning')
  );
  const techArticles = articles.filter(a => 
    getCategoryId(a.category) === 'tech' || 
    (a.navbarCategories || []).some((nc: string) => getCategoryId(nc) === 'tech')
  );

  // Custom pages router function
  const renderMainContent = () => {
    if (activeArticleSlug) {
      if (isLoadingArticleDetail && !selectedArticle) {
        return <ArticleDetailSkeleton />;
      }
      if (selectedArticle) {
        return (
          <ArticleDetail 
            article={selectedArticle} 
            allArticles={articles} 
            onBack={() => {
              const catSlug = getCategorySlug(selectedArticle.category);
              if (catSlug === 'Mobile_Tech' || selectedArticle.category === 'smart-phones') {
                const brand = getArticleBrand(selectedArticle);
                handleNavigate(`/company/${formatBrandUrl(brand)}`);
              } else {
                handleNavigate(`/category/${catSlug}`);
              }
            }} 
            isEditMode={isEditMode}
            activeElementId={activeElementId}
            onSelectElement={setActiveElementId}
            customizations={customizations}
            theme={theme}
          />
        );
      }
    }

    if (logicalPath === '/privacy' || logicalPath === '/privacy-policy') return <PrivacyPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/terms' || logicalPath === '/terms-and-conditions' || logicalPath === '/terms-of-service') return <TermsPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/about') return <AboutPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/contact') return <ContactPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/ai' || logicalPath === '/navbar-ai') return <AIPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/earning' || logicalPath === '/navbar-earning') return <EarningPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/tech' || logicalPath === '/navbar-tech') return <TechPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (logicalPath === '/student-arena') return <StudentArenaPage onNavigate={handleNavigate} />;
    if (logicalPath === '/ai-assistant') return <AIAssistantPage onNavigate={handleNavigate} allArticles={articles} />;
    if (logicalPath === '/admin-ai') return <AdminAIPage onNavigate={handleNavigate} />;
    if (logicalPath === '/admin/faqs') return <AdminFAQPage onNavigate={handleNavigate} />;
    const cleanLogical = logicalPath.replace(/\/+$/, '') || '/';
    const lowLogical = cleanLogical.toLowerCase();
    const isMobileTechRoute = 
      lowLogical === '/company' ||
      /^\/company\/[^/]+$/i.test(cleanLogical) ||
      lowLogical === '/smart-phones' || 
      lowLogical === '/category/smart-phones' ||
      lowLogical.startsWith('/smart-phones/') ||
      lowLogical.startsWith('/category/smart-phones/') ||
      lowLogical === '/category/mobile_tech' ||
      lowLogical.startsWith('/category/mobile_tech/');

    if (isMobileTechRoute) {
      let selectedBrand: string | null = null;
      if (lowLogical.startsWith('/company/')) {
        selectedBrand = parseBrandFromUrl(cleanLogical.substring('/company/'.length));
      } else if (lowLogical.startsWith('/smart-phones/')) {
        selectedBrand = parseBrandFromUrl(cleanLogical.substring('/smart-phones/'.length));
      } else if (lowLogical.startsWith('/category/smart-phones/')) {
        selectedBrand = parseBrandFromUrl(cleanLogical.substring('/category/smart-phones/'.length));
      } else if (lowLogical.startsWith('/category/mobile_tech/')) {
        const remaining = cleanLogical.substring('/category/mobile_tech/'.length);
        selectedBrand = parseBrandFromUrl(remaining);
      }
      return (
        <SmartPhonesPage 
          isEditMode={isEditMode} 
          activeElementId={activeElementId} 
          onSelectElement={setActiveElementId} 
          customizations={customizations} 
          selectedBrand={selectedBrand}
          onSelectBrand={(brandSlug) => {
            if (brandSlug) {
              handleNavigate(`/company/${formatBrandUrl(brandSlug)}`);
            } else {
              handleNavigate(`/company`);
            }
          }}
          articles={articles}
        />
      );
    }
    
    const lowPath = currentPath.toLowerCase();
    if (lowPath.startsWith('/admin-financerevealex/piyushsharma') && !lowPath.startsWith('/admin-financerevealex/piyushsharma-dashboard')) {
      if (!isAdminAuthorized) {
        return (
          <div className="min-h-screen bg-[#050505] flex items-center justify-center font-mono p-6">
            <div className="text-zinc-500 text-xs tracking-wider animate-pulse">
              SECURE ACCESS REQUIREMENT: REDIRECTING CONTROLLER GATEWAY...
            </div>
          </div>
        );
      }
      // Authorized! fallthrough directly to live website editing experience of whatever page logicalPath is
    } else if (lowPath.startsWith('/admin-financerevealex')) {
      if (lowPath === '/admin-financerevealex' || lowPath === '/admin-financerevealex/') {
        return (
          <AdminPanel 
            articles={articles}
            onAddArticle={handleAddArticle}
            onUpdateArticle={handleUpdateArticle}
            onDeleteArticle={handleDeleteArticle}
            currentPath="/admin-financerevealex"
            onNavigate={handleNavigate}
            activeVisitorsCount={activeSessionCount}
          />
        );
      } else {
        // Any sub-path under '/admin-financerevealex' other than '/admin-financerevealex' itself is protected (like the Database Dashboard)
        if (!isAdminAuthorized) {
          return (
            <div className="min-h-screen bg-[#050505] flex items-center justify-center font-mono p-6">
              <div className="text-red-500 text-xs tracking-wider animate-pulse uppercase">
                [SECURE SHIELD] UNAUTHORIZED REQUESTED CORE. ROUTING TO GATE...
              </div>
            </div>
          );
        }
        
        return (
          <AdminPanel 
            articles={articles}
            onAddArticle={handleAddArticle}
            onUpdateArticle={handleUpdateArticle}
            onDeleteArticle={handleDeleteArticle}
            currentPath={currentPath}
            onNavigate={handleNavigate}
            activeVisitorsCount={activeSessionCount}
          />
        );
      }
    }

    // Category Grid Render (if dynamic path directly selected)
    if (activeCategory) {
      let title = '';
      let tagline = '';
      let categoryArticles: Article[] = [];

      const currentCategoryInfo = CATEGORIES_LIST.find(c => c.id === activeCategory);
      if (currentCategoryInfo) {
        title = currentCategoryInfo.title;
        tagline = currentCategoryInfo.tagline;
        categoryArticles = articles.filter(a => {
          const catId = currentCategoryInfo.id.toLowerCase();
          const pc = (a.category || '').toLowerCase().trim();
          if (pc === catId) return true;
          
          const isMaster = ['ai', 'earning', 'tech'].includes(catId);
          if (isMaster && getCategoryId(pc) === catId) return true;
          
          if (Array.isArray(a.navbarCategories)) {
            return a.navbarCategories.some((nc: string) => {
              const ncClean = (nc || '').toLowerCase().trim();
              if (ncClean === catId) return true;
              if (isMaster && getCategoryId(ncClean) === catId) return true;
              return false;
            });
          }
          return false;
        });

        // Apply custom dynamic category priorities from Supabase
        const activeCategorySlug = getCategorySlug(activeCategory);
        const catOrderList = categoryOrders[activeCategorySlug];
        if (catOrderList && catOrderList.length > 0) {
          const orderMap = new Map<string, number>(catOrderList.map((id, index) => [id, index]));
          categoryArticles = [...categoryArticles].sort((a, b) => {
            const indexA = orderMap.has(a.id) ? (orderMap.get(a.id) ?? 0) : 9999 + articles.findIndex(x => x.id === a.id);
            const indexB = orderMap.has(b.id) ? (orderMap.get(b.id) ?? 0) : 9999 + articles.findIndex(x => x.id === b.id);
            return indexA - indexB;
          });
        }
      } else {
        title = 'Digital Intelligence Briefings';
        tagline = 'Exclusive reports on deep technology domains';
        categoryArticles = articles;
      }

      let displayedArticles = categoryArticles.map(a => ({
        ...a,
        category: activeCategory
      }));

      const isAdultDetected = checkAdultWords(catSearchQuery);
      const filteredDisplayedArticles = isAdultDetected 
        ? [] 
        : filterArticlesFuzzy(displayedArticles, catSearchQuery);

      return (
        <div className="mx-auto max-w-7xl px-4 py-10 md:py-14 sm:px-6 lg:px-8 space-y-7">
          <div className="space-y-5 text-left">
            <div className="flex items-center gap-3.5">
              <button 
                type="button"
                aria-label="Back to Home"
                onClick={() => {
                  handleSelectCategory(null);
                  handleNavigate('/');
                }}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-[#E8F0FE] text-[#174EA6] hover:bg-[#D2E3FC] dark:bg-[#111826] dark:text-[#93C5FD] dark:hover:bg-[#162033] transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h2 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-[#1F1F1F] dark:text-white tracking-tight uppercase leading-none">
                {title.toUpperCase()}
              </h2>
            </div>

            {/* CLEAN WIDE BORDERLESS SEARCH INPUT */}
            <div className="w-full">
              <div className="relative group w-full">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                  <Search className={`h-4.5 w-4.5 transition-colors duration-200 ${
                    isAdultDetected ? "text-red-500" : "text-[#5F6368] dark:text-zinc-400"
                  }`} />
                </span>
                <input
                  type="text"
                  value={catSearchQuery}
                  onChange={(e) => setCatSearchQuery(e.target.value)}
                  placeholder={`Search ${title.toUpperCase()} articles...`}
                  className={`w-full rounded-full bg-[#F1F3F4] dark:bg-[#111217] py-3.5 pl-11 pr-10 text-sm font-sans text-[#1F1F1F] dark:text-white outline-none placeholder-[#5F6368] dark:placeholder-zinc-500 transition-all duration-200 ${
                    isAdultDetected 
                      ? "ring-2 ring-red-500/50" 
                      : "focus:ring-2 focus:ring-[#1967D2]"
                  }`}
                />
                {catSearchQuery && (
                  <button
                    onClick={() => setCatSearchQuery('')}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {isAdultDetected ? (
            <div className="py-10 px-6 text-center space-y-4 bg-[#FCE8E6] rounded-[28px] max-w-2xl mx-auto">
              <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 text-red-600 mb-1">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#1F1F1F]">
                Content Safety Standard Check
              </h3>
              <p className="font-sans text-sm text-[#3C4043] leading-relaxed">
                Your search query contains terms restricted by Aidellex content guidelines. Please clear your search and query general educational or technical topics.
              </p>
              <button 
                onClick={() => setCatSearchQuery('')}
                className="mt-2 px-5 py-2.5 text-xs font-sans font-medium text-white bg-red-600 hover:bg-red-700 rounded-full transition-all cursor-pointer"
              >
                Clear Search
              </button>
            </div>
          ) : isLoadingArticles && filteredDisplayedArticles.length === 0 ? (
            <ArticleGridSkeleton count={6} />
          ) : filteredDisplayedArticles.length === 0 ? (
            <div className="py-16 text-center max-w-md mx-auto">
              <div className="font-display font-bold text-lg sm:text-xl text-[#1F1F1F] dark:text-white">
                No {title.toUpperCase()} Articles Yet
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDisplayedArticles.map((art, idx) => (
                <ArticleCard 
                  key={`${art.id}-${idx}`} 
                  article={art} 
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={setActiveElementId}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    // LIST VIEW FOR SPECIFIC LATEST OTHERS
    if (logicalPath === '/latest') {
      return (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
          <div className="pb-2 text-left">
            <h1 className="font-display font-bold text-3xl text-[#1F1F1F] dark:text-white">Latest Articles</h1>
          </div>
          {isLoadingArticles && latestArticles.length === 0 ? (
            <ArticleGridSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {latestArticles.map(art => (
                <ArticleCard 
                  key={art.id} 
                  article={art} 
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={setActiveElementId}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (logicalPath === '/trending') {
      return (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
          <div className="pb-2 text-left">
            <h1 className="font-display font-bold text-3xl text-[#1F1F1F] dark:text-white">Trending</h1>
          </div>
          {isLoadingArticles && trendingArticles.length === 0 ? (
            <ArticleGridSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trendingArticles.map(art => (
                <ArticleCard 
                  key={art.id} 
                  article={art} 
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={setActiveElementId}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    /* GENERAL EXPANSIVE HOMEPAGE VIEW */
    const visible = customizations.visibleSections || { hero: true, categories: true, trending_ai: true, why_us: true, newsletter: true };
    const sortedSections = customizations.sectionOrder || ['hero', 'categories', 'trending_ai', 'why_us', 'newsletter'];

    return (
      <div className="space-y-8 md:space-y-12 pb-16">
        
        {/* HERO HEADER SECTION */}
        {visible.hero && (
          <Hero 
            onExploreArticles={() => {
              const el = document.getElementById('top-categories') || document.getElementById('categories-section');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                handleNavigate('/?scroll=categories');
              }
            }}
            onExploreAI={() => {
              const el = document.getElementById('top-categories') || document.getElementById('categories-section');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                handleNavigate('/?scroll=categories');
              }
            }}
            onExploreTrending={() => handleNavigate('/trending')} 
            onNavigate={handleNavigate}
            customizations={customizations}
            isEditMode={isEditMode}
            activeElementId={activeElementId}
            onSelectElement={setActiveElementId}
          />
        )}

        {/* COMPREHENSIVE SUBSECTION BLOCKS */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10 md:space-y-14 lg:space-y-16 animate-fade-in">
          
          {/* AIDELLEX TECH BRAND BOXES */}
          <Categories 
            onSelectCategory={handleSelectCategory}
            onSelectBrand={(brandId) => {
              handleNavigate(`/company/${formatBrandUrl(brandId)}`);
            }}
            onSearch={handleCategorySearch}
          />
          
          {/* TRENDING TECH ARTICLES */}
          {(() => {
            const rawBriefs = articles.filter(a => 
              (trendingOrder.length > 0 ? trendingOrder.includes(a.id) : a.trending) ||
              getCategoryId(a.category) === 'tech' ||
              a.category === 'smart-phones'
            );
            
            const trendingTechBriefs = (() => {
              const source = rawBriefs.length > 0 ? rawBriefs : articles;
              if (trendingOrder && trendingOrder.length > 0) {
                const orderMap = new Map(trendingOrder.map((id, index) => [id, index]));
                return [...source].sort((a, b) => {
                  const idxA = orderMap.has(a.id) ? orderMap.get(a.id)! : 9999 + articles.findIndex(x => x.id === a.id);
                  const idxB = orderMap.has(b.id) ? orderMap.get(b.id)! : 9999 + articles.findIndex(x => x.id === b.id);
                  return idxA - idxB;
                });
              }
              return source;
            })().slice(0, 3);

            if (trendingTechBriefs.length === 0) {
              if (isLoadingArticles) {
                return (
                  <section className="space-y-6">
                    <div className="flex items-center justify-between pb-2">
                      <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1F1F1F] dark:text-white">
                        Trending Tech Articles
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <ArticleCardSkeleton />
                      <ArticleCardSkeleton />
                      <ArticleCardSkeleton />
                    </div>
                  </section>
                );
              }
              return null;
            }
            return (
              <section className="space-y-6">
                <div className="flex items-center justify-between pb-2">
                  <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1F1F1F] dark:text-white tracking-tight transition-colors duration-500">
                    Trending Tech Articles
                  </h2>
                  <button
                    onClick={() => handleNavigate('/trending')}
                    className="inline-flex items-center gap-1 font-sans text-sm font-medium text-[#1967D2] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                  >
                    <span>View All</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {trendingTechBriefs.map((art) => (
                    <ArticleCard 
                      key={art.id} 
                      article={art} 
                      isEditMode={isEditMode}
                      activeElementId={activeElementId}
                      onSelectElement={setActiveElementId}
                    />
                  ))}
                </div>
              </section>
            );
          })()}

          {/* FAQS (Centered borderless soft cards) */}
          <section className="pt-6 space-y-6 mx-auto max-w-4xl w-full">
            <div className="text-center">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1F1F1F] dark:text-white tracking-tight transition-colors duration-500">
                FAQs
              </h2>
            </div>

            {publicFaqs.length === 0 ? (
              <div className="py-10 text-center text-[#5F6368] dark:text-zinc-400 text-sm font-sans bg-[#F4F6F9] dark:bg-[#111217] rounded-[24px]">
                Loading FAQs...
              </div>
            ) : (
              <div className="w-full space-y-3 text-left" role="presentation">
                {publicFaqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div 
                      key={faq.id}
                      className={`rounded-[22px] transition-colors duration-200 overflow-hidden ${
                        isOpen 
                          ? 'bg-[#E8F0FE] dark:bg-[#161822]' 
                          : 'bg-[#F4F6F9] hover:bg-[#E9EEF6] dark:bg-[#111217] dark:hover:bg-[#161822]'
                      }`}
                    >
                      <button
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full px-6 py-4.5 flex items-center justify-between text-left gap-4 transition-colors focus:outline-none cursor-pointer"
                        aria-expanded={isOpen}
                      >
                        <span className={`font-display font-bold text-base leading-snug ${
                          isOpen ? 'text-[#174EA6] dark:text-white' : 'text-[#1F1F1F] dark:text-zinc-100'
                        }`}>
                          {faq.question}
                        </span>
                        <span className={`p-1.5 rounded-full transition-transform duration-200 ${
                          isOpen
                            ? 'rotate-180 bg-[#D2E3FC] text-[#174EA6]'
                            : 'bg-black/5 dark:bg-white/5 text-[#3C4043] dark:text-zinc-400'
                        }`}>
                          <ChevronDown className="h-4 w-4" />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-5 text-sm sm:text-base font-sans text-[#3C4043] dark:text-zinc-300 leading-relaxed">
                              {faq.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

        </div>

      </div>
    );
  };

  const getDeviceFrameClass = () => {
    return "w-full min-h-screen relative transition-colors duration-500";
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#000000] text-[#1F1F1F] dark:text-zinc-100 font-sans selection:bg-[#D2E3FC] selection:text-[#174EA6] relative transition-colors duration-500 overflow-x-clip">
      
      {/* BRANDED INITIAL SPLASH LOADING SCREEN */}
      <AnimatePresence>
        {showSplash && <SplashScreen />}
      </AnimatePresence>

      {/* MAIN CONTAINER */}
      <motion.div 
        id="aidellex-main-app-container"
        className={getDeviceFrameClass()}
        initial={showSplash ? { opacity: 0 } : { opacity: 1 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* GLOBAL HEADER BAR */}
        <Navbar 
          currentPath={currentPath}
          onOpenSearch={() => {
            setSearchQuery('');
            setSearchOpen(true);
          }}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          isAdminAuthorized={isAdminAuthorized}
          onTerminateSession={() => {
            terminateAdminSession();
            setIsAdminAuthorized(false);
            setIsEditMode(false);
            setActiveElementId(null);
            handleNavigate('/');
          }}
          onNavigate={handleNavigate}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {/* RENDER PAGES OR DYNAMIC ARTICLE DETAILS (Constant Pure-Black Canvas: Objects Dissolve Out -> New Page Objects Emerge Smoothly) */}
        <main className="min-h-[calc(100vh-4rem)] relative overflow-x-clip bg-white dark:bg-[#000000] transition-colors duration-500">
          <AnimatePresence mode="wait" initial={false} onExitComplete={handleTransitionExitComplete}>
            <motion.div
              key={activeArticleSlug ? `article-${activeArticleSlug}` : currentPath + (activeCategory || '')}
              initial={{ opacity: 0, y: 8, scale: 0.995 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
              }}
              exit={{
                opacity: 0,
                scale: 0.992,
                pointerEvents: 'none',
                transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
              }}
              className="w-full origin-top will-change-[opacity,transform]"
            >
              {renderMainContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* GLOBAL FOOTER */}
        {logicalPath !== '/ai-assistant' && logicalPath !== '/admin-ai' && (
          <Footer onSelectCategory={handleSelectCategory} />
        )}
      </motion.div>

      {/* ADVANCED FILTER SEARCH DIALOG OVERLAY */}
      <SearchOverlay 
        isOpen={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery('');
        }}
        articles={articles}
        initialQuery={searchQuery}
      />

      {/* PREMIUM PWA INSTALL BANNER/POPUP */}
      <InstallPrompt />

      {/* FALLBACK WATER-DROPLET RIPPLE OVERLAY (only used when browser lacks View Transitions API) */}
      <AnimatePresence>
        {fallbackRippleTheme && (
          <motion.div
            key={`ripple-${fallbackRippleTheme}`}
            initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 0.96 }}
            animate={{ clipPath: 'circle(150% at 50% 50%)', opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{
              clipPath: { duration: 1, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.45, delay: 0.55, ease: 'easeOut' },
            }}
            className={`fixed inset-0 z-[9999] pointer-events-none ${
              fallbackRippleTheme === 'dark' ? 'bg-[#000000]' : 'bg-[#FFFFFF]'
            }`}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
