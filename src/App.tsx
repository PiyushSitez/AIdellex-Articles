import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { getAdminSession, terminateAdminSession } from './data';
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
  isRealArticle,
  sortArticlesByPublishDate
} from './lib/supabaseBlog';
import { supabase, subscribeToAdminAuth, waitForAdminAuthReady } from './lib/supabase';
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
import { AboutPage, SmartPhonesPage } from './components/Pages';
import { PrivacyPage, TermsPage } from './components/LegalPages';
import { ContactPage } from './components/ContactWizardPage';
import { Footer } from './components/Footer';
import { Link } from './components/Link';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import { VisualEditor, DEFAULT_CUSTOMIZATIONS, WebsiteCustomizations } from './components/VisualEditor';
import { CATEGORIES_LIST, getCategorySlug, formatBrandUrl, parseBrandFromUrl, getArticleBrand } from './categories';
import { InstallPrompt } from './components/InstallPrompt';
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

// DETECT ACTIVE ARTICLE SLUG FROM LOGICAL PATH (strictly live canonical article formats only)
export const getArticleSlugFromLogicalPath = (path: string): string | null => {
  const cleanPath = path.replace(/\/+$/, '') || '/';

  // 1. Canonical format: /company/:brand/:articleSlug
  const companyArticleRegex = /^\/company\/([^/]+)\/([^/]+)$/i;
  const companyMatch = cleanPath.match(companyArticleRegex);
  if (companyMatch) {
    return decodeURIComponent(companyMatch[2]);
  }

  // 2. Published non-brand article format present in live sitemap: /category/:categorySlug/article/:articleSlug
  const categoryArticleRegex = /^\/category\/([^/]+)\/article\/([^/]+)$/i;
  const match = cleanPath.match(categoryArticleRegex);
  if (match) {
    return decodeURIComponent(match[2]);
  }

  return null;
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
  const [isAuthInitialized, setIsAuthInitialized] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return getAdminSession().initialized;
    }
    return true;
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

  // Synchronize with persisted, auto-refreshed Supabase Auth admin session
  useEffect(() => {
    const handleCheckAuth = () => {
      const session = getAdminSession();
      setIsAdminAuthorized(session.authenticated);
      setIsAuthInitialized(session.initialized);
    };
    handleCheckAuth();
    const unsub = subscribeToAdminAuth(handleCheckAuth);
    void waitForAdminAuthReady().then(handleCheckAuth);
    return unsub;
  }, []);

  const [activeSessionCount, setActiveSessionCount] = useState<number>(1);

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
        const realRows = sortArticlesByPublishDate(rows.filter(isRealArticle));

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
            return sortArticlesByPublishDate([item, ...prev]);
          });
        }
      } else if (payload.eventType === 'UPDATE') {
        const item = mapRowToArticle(payload.new);
        if (isRealArticle(item)) {
          setArticles(prev => sortArticlesByPublishDate(prev.map(a => a.id === item.id ? item : a)));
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
    if (!session.initialized) return;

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
  }, [currentPath, isAdminAuthorized, isAuthInitialized]);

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
      setActiveCategory(null);
    };

    window.addEventListener('popstate', handleUrlChange);
    handleUrlChange();

    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  // Redirect category selections only to active live routes
  const handleSelectCategory = (cat: string | null) => {
    setActiveCategory(null);
    if (cat === 'smart-phones') {
      window.history.pushState(null, '', `/company`);
      window.dispatchEvent(new Event('popstate'));
    } else {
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
      // If owner explicitly unchecked Trending, remove any stale entry in trending_articles sorter table
      if (!saved.trending) {
        try {
          await supabase.from('trending_articles').delete().eq('article_id', saved.id);
        } catch {}
      }
      // Immediately sync active full article cache in React state if currently viewing it
      setCurrentFullArticle((prev) =>
        prev && (prev.id === saved.id || prev.slug === saved.slug) ? saved : prev
      );
      // Optimistically update in-memory list sorted by publish date & refetch from database
      setArticles((prev) => sortArticlesByPublishDate(prev.map((a) => (a.id === saved.id ? { ...a, ...saved } : a))));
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
      try {
        await supabase.from('trending_articles').delete().eq('article_id', id);
      } catch {}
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
    const cleanLogicalForSeo = logicalPath.replace(/\/+$/, '') || '/';
    const lowLogicalForSeo = cleanLogicalForSeo.toLowerCase();
    const lowCurrentForSeo = currentPath.toLowerCase();
    const isAllowedStatic =
      lowLogicalForSeo === '/' ||
      lowLogicalForSeo === '/latest' ||
      lowLogicalForSeo === '/trending' ||
      lowLogicalForSeo === '/about' ||
      lowLogicalForSeo === '/contact' ||
      lowLogicalForSeo === '/privacy' ||
      lowLogicalForSeo === '/terms' ||
      lowLogicalForSeo === '/company' ||
      /^\/company\/[^/]+$/i.test(cleanLogicalForSeo);
    const isAdminRoute = lowCurrentForSeo.startsWith('/admin-financerevealex') || (isAdminAuthorized && (lowLogicalForSeo === '/admin-ai' || lowLogicalForSeo === '/admin/faqs'));
    const isMissingArticle = Boolean(activeArticleSlug && !isLoadingArticleDetail && !selectedArticle);
    const isNotFound = !isAdminRoute && !isAllowedStatic && (!activeArticleSlug || isMissingArticle);

    syncRouteSEO({
      logicalPath: cleanLogicalForSeo,
      selectedArticle,
      articles,
      faqs: publicFaqs.length > 0 ? publicFaqs : DEFAULT_FAQS_STATIC,
      isNotFound,
    });
  }, [logicalPath, currentPath, selectedArticle, activeArticleSlug, isLoadingArticleDetail, isAdminAuthorized, articles, publicFaqs]);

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

  // Sections filters for homepage & /trending: include every article checked as Trending (+ any custom-ordered trending entries)
  const trendingArticles = React.useMemo(() => {
    const orderMap = new Map<string, number>((trendingOrder || []).map((id, index) => [id, index]));
    const indexByRecency = new Map<string, number>(articles.map((a, index) => [a.id, index]));

    const matched = articles.filter(a => Boolean(a.trending) || orderMap.has(a.id));

    if (orderMap.size === 0) {
      return matched;
    }

    return [...matched].sort((a, b) => {
      const hasOrderA = orderMap.has(a.id);
      const hasOrderB = orderMap.has(b.id);
      // Newly checked Trending articles not yet in Sorter table appear first (newest first)
      if (!hasOrderA && hasOrderB) return -1;
      if (hasOrderA && !hasOrderB) return 1;
      if (hasOrderA && hasOrderB) {
        return (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0);
      }
      return (indexByRecency.get(a.id) ?? 0) - (indexByRecency.get(b.id) ?? 0);
    });
  }, [articles, trendingOrder]);

  const latestArticles = React.useMemo(
    () => sortArticlesByPublishDate(articles.filter(a => a.latest)),
    [articles]
  );

  const renderNotFound = () => (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:py-32 text-center flex flex-col items-center justify-center min-h-[65vh]">
      <h1 className="font-display font-bold text-4xl sm:text-5xl text-[#1F1F1F] dark:text-white tracking-tight">
        Page Not Found
      </h1>
      <p className="mt-4 text-sm sm:text-base font-sans text-[#5F6368] dark:text-zinc-400 max-w-md leading-relaxed">
        The page you are looking for doesn&apos;t exist or is no longer available on Aidellex.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => handleNavigate('/')}
          className="inline-flex items-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#174EA6] text-white px-6 py-2.5 text-sm font-sans font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('/latest')}
          className="inline-flex items-center gap-2 rounded-full bg-[#F1F3F4] hover:bg-[#E8EAED] text-[#1F1F1F] dark:bg-white/[0.08] dark:hover:bg-white/15 dark:text-zinc-200 px-6 py-2.5 text-sm font-sans font-medium transition-colors cursor-pointer"
        >
          <span>Latest Articles</span>
        </button>
      </div>
    </div>
  );

  // Custom pages router function — strictly only live website & sitemap routes (+ authorized owner admin)
  const renderMainContent = () => {
    const cleanLogical = logicalPath.replace(/\/+$/, '') || '/';
    const lowLogical = cleanLogical.toLowerCase();
    const lowPath = currentPath.toLowerCase();

    // 1. Owner Admin Routes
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
      // Authorized owner browsing live website routes inside admin prefix -> continue below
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

    // Internal Admin sub-tools (strictly only accessible when owner is authenticated)
    if (isAdminAuthorized && lowLogical === '/admin-ai') {
      return <AdminAIPage onNavigate={handleNavigate} />;
    }
    if (isAdminAuthorized && lowLogical === '/admin/faqs') {
      return <AdminFAQPage onNavigate={handleNavigate} />;
    }

    // 2. Published Article Detail Route (/company/:brand/:articleSlug)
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
                handleNavigate('/latest');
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
      return renderNotFound();
    }

    // 3. Live Static Trust & Info Pages
    if (lowLogical === '/privacy') return <PrivacyPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (lowLogical === '/terms') return <TermsPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (lowLogical === '/about') return <AboutPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;
    if (lowLogical === '/contact') return <ContactPage isEditMode={isEditMode} activeElementId={activeElementId} onSelectElement={setActiveElementId} customizations={customizations} />;

    // 4. Live Tech Company Directory & Brand Pages (/company and /company/:brand)
    const isCompanyRoute =
      lowLogical === '/company' ||
      /^\/company\/[^/]+$/i.test(cleanLogical);

    if (isCompanyRoute) {
      const selectedBrand = lowLogical.startsWith('/company/')
        ? parseBrandFromUrl(cleanLogical.substring('/company/'.length))
        : null;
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

    // 5. Live Listing Pages (/latest and /trending)
    if (lowLogical === '/latest') {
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

    if (lowLogical === '/trending') {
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

    // 6. Strict Homepage Route — ONLY `/` renders the Homepage; every other removed/unknown URL renders 404
    if (cleanLogical !== '/') {
      return renderNotFound();
    }

    /* GENERAL EXPANSIVE HOMEPAGE VIEW */
    const visible = customizations.visibleSections || { hero: true, categories: true, trending_ai: true, why_us: true, newsletter: true };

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
            const trendingTechBriefs = (() => {
              if (trendingArticles.length >= 3) {
                return trendingArticles.slice(0, 3);
              }
              const seenIds = new Set(trendingArticles.map(a => a.id));
              const fallback = articles.filter(a => !seenIds.has(a.id));
              return [...trendingArticles, ...fallback].slice(0, 3);
            })();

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
            void terminateAdminSession();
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
        {!(isAdminAuthorized && logicalPath === '/admin-ai') && (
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
