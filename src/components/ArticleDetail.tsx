import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronRight, Clock, Calendar, Share2, Check, Copy, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Article } from '../types';
import { Link } from './Link';
import { Logo } from './Logo';
import { getCategorySlug, getArticleLink, formatBrandUrl, getArticleBrand } from '../categories';
import { WebsiteCustomizations } from './VisualEditor';
import { IsolatedArticleRenderer } from './IsolatedArticleRenderer';
import { isIPhone18ProArticle } from './IPhone18ProHeroBanner';
import { getArticleHeadingFontCss } from '../lib/articleEngine';
import { extractCleanSemanticBlocks } from '../lib/seoContentExtractor';
import { getResponsiveImageProps, handleResponsiveImageError } from '../lib/imageOptimizer';
import { AffiliateDisclosure, AffiliateProductBox } from './AffiliateProductBox';

interface ArticleDetailProps {
  article: Article;
  allArticles: Article[];
  onBack: () => void;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
  theme?: 'dark' | 'light';
}

export function ArticleDetail({ 
  article, 
  allArticles, 
  onBack,
  isEditMode = false,
  activeElementId = null,
  onSelectElement,
  customizations,
  theme
}: ArticleDetailProps) {
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const inlineBarRef = useRef<HTMLDivElement | null>(null);
  const inlineLeftRef = useRef<HTMLDivElement | null>(null);
  const inlineRightRef = useRef<HTMLButtonElement | null>(null);
  const pattiLeftRef = useRef<HTMLDivElement | null>(null);
  const pattiRightRef = useRef<HTMLButtonElement | null>(null);
  const pattiPhaseRef = useRef<'hidden' | 'visible' | 'docking'>('hidden');
  const dockTimerRef = useRef<number | null>(null);
  const activeDockAnimsRef = useRef<Animation[]>([]);
  const [pattiPhase, setPattiPhase] = useState<'hidden' | 'visible' | 'docking'>('hidden');
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const isIPhone18Pro = isIPhone18ProArticle(article);
  const articleHeadingFontCss = getArticleHeadingFontCss(article);
  const semanticTextBlocks = React.useMemo(
    () => extractCleanSemanticBlocks(article.content || ''),
    [article.content]
  );

  const getCanonicalShareUrl = () => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}${getArticleLink(article)}`;
    }
    return `https://aidellex.in${getArticleLink(article)}`;
  };

  const handleCopyShareLink = async () => {
    const url = getCanonicalShareUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedShareLink(true);
      window.setTimeout(() => setCopiedShareLink(false), 1800);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  };

  const handleShareArticle = async () => {
    const url = getCanonicalShareUrl();
    const shareData = {
      title: article.title,
      text: article.summary || article.title,
      url,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          return;
        }
        // Fall back to in-app device-adapted share sheet if Web Share API is blocked (e.g. desktop/iframe)
      }
    }

    setShareSheetOpen(true);
  };

  useEffect(() => {
    if (!shareSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shareSheetOpen]);

  const handleElementClick = (field: 'title' | 'summary' | 'thumbnail' | 'content', e: React.MouseEvent) => {
    if (isEditMode && onSelectElement) {
      e.preventDefault();
      e.stopPropagation();
      onSelectElement(`article-${field}-${article.id}`);
    }
  };

  const isSel = (field: string) => {
    return activeElementId === `article-${field}-${article.id}`;
  };

  const editableStyle = (field: 'title' | 'summary' | 'thumbnail' | 'content') => {
    if (!isEditMode) return '';
    const activeClass = isSel(field) ? 'ring-2 ring-cyan-500 bg-cyan-500/5' : 'hover:ring-2 hover:ring-dashed hover:ring-cyan-500/60';
    return `cursor-pointer transition-all p-1 rounded-xl ${activeClass}`;
  };

  // Helper custom article node with outline support
  const renderEditableNode = (
    field: string,
    defaultVal: string,
    asComp: 'div' | 'p' | 'span' | 'h1' | 'h2' | 'h3' | 'h4' | 'img' = 'div',
    defaultClass = '',
    extraStyle?: React.CSSProperties
  ) => {
    const isSelected = isSel(field);
    const text = defaultVal || '';

    const editOutlineClass = isEditMode
      ? `relative group/editable outline-dashed outline-1 outline-cyan-500/60 hover:outline-cyan-400 hover:outline-2 outline-offset-1 cursor-pointer transition-all hover:bg-cyan-500/5 select-none z-10`
      : '';
    const selectedClass = isSelected ? 'outline-2 outline-cyan-500 bg-cyan-500/10' : '';

    const elementCustomization = customizations?.elements?.[`article-${field}-${article.id}`];

    // Style override calculations
    const getCustomClasses = () => {
      if (!elementCustomization) return '';
      const classes: string[] = [];

      if (elementCustomization.fontSize) classes.push(elementCustomization.fontSize);
      if (elementCustomization.fontWeight) classes.push(elementCustomization.fontWeight);
      if (elementCustomization.fontFamily) classes.push(elementCustomization.fontFamily);
      
      // Gradient text support
      if (elementCustomization.textGradient && elementCustomization.textGradient !== 'none') {
        classes.push('bg-clip-text text-transparent bg-gradient-to-r');
        if (elementCustomization.textGradient === 'cyan-to-purple') {
          classes.push('from-cyan-400 via-purple-500 to-pink-500');
        } else if (elementCustomization.textGradient === 'amber-to-orange') {
          classes.push('from-amber-400 via-orange-500 to-red-500');
        } else if (elementCustomization.textGradient === 'emerald-to-cyan') {
          classes.push('from-emerald-400 via-teal-500 to-cyan-500');
        } else if (elementCustomization.textGradient === 'pink-to-rose') {
          classes.push('from-pink-500 to-rose-600');
        }
      } else if (elementCustomization.textColor) {
        classes.push(elementCustomization.textColor);
      }

      if (elementCustomization.lineHeight) classes.push(elementCustomization.lineHeight);
      if (elementCustomization.tracking) classes.push(elementCustomization.tracking);
      if (elementCustomization.borderRadius) classes.push(elementCustomization.borderRadius);

      if (elementCustomization.textAlign === 'center') classes.push('text-center justify-center');
      else if (elementCustomization.textAlign === 'right') classes.push('text-right justify-end');
      else if (elementCustomization.textAlign === 'left') classes.push('text-left justify-start');

      // Glow effect
      if (elementCustomization.textGlow) {
        classes.push('drop-shadow-[0_0_8px_rgba(6,182,212,0.6)] font-bold text-shadow-glow');
      }

      // Highlight context
      if (elementCustomization.textHighlight && elementCustomization.textHighlight !== 'none') {
        if (elementCustomization.textHighlight === 'yellow') classes.push('bg-yellow-500/15 px-1 py-0.5 rounded border border-yellow-500/20');
        if (elementCustomization.textHighlight === 'cyan') classes.push('bg-cyan-500/15 px-1 py-0.5 rounded border border-cyan-500/20');
        if (elementCustomization.textHighlight === 'purple') classes.push('bg-purple-500/15 px-1 py-0.5 rounded border border-purple-500/20');
      }

      return classes.join(' ');
    };

    const customStyles = getCustomClasses();
    const finalClass = `${defaultClass} ${customStyles} ${editOutlineClass} ${selectedClass}`.trim();

    const handleClick = (e: React.MouseEvent) => {
      if (isEditMode && onSelectElement) {
        e.preventDefault();
        e.stopPropagation();
        onSelectElement(`article-${field}-${article.id}`);
      }
    };

    const Component = asComp as any;

    if (asComp === 'img') {
      const radius = elementCustomization?.borderRadius || '';
      const scale = elementCustomization?.imgScale ?? 1;
      const posX = elementCustomization?.imgPositionX ?? 50;
      const posY = elementCustomization?.imgPositionY ?? 50;
      const fit = elementCustomization?.imgFit || 'cover';
      const imgGlowStyle = elementCustomization?.imgGlow ? 'shadow-[0_0_20px_rgba(168,85,247,0.6)] border border-purple-500/50 z-10' : '';

      const imgStyle: React.CSSProperties = {
        transform: `scale(${scale})`,
        objectPosition: `${posX}% ${posY}%`,
        objectFit: fit as any,
        transition: 'all 0.3s ease',
      };

      // Ensure the wrapper div applies the sizing, ring/borders, and layout controls from defaultClass
      // If a custom radius is provided, we can layer it safely.
      const wrapperClass = `${defaultClass} ${radius} relative overflow-hidden inline-block ${editOutlineClass} ${selectedClass} shrink-0 ${imgGlowStyle}`.trim();

      return (
        <div 
          onClick={handleClick}
          className={wrapperClass}
          style={{
            aspectRatio: field === 'thumbnail' ? '16/9' : (elementCustomization?.imgAspectRatio && elementCustomization.imgAspectRatio !== 'none' 
              ? elementCustomization.imgAspectRatio 
              : undefined)
          }}
        >
          <img
            {...(field === 'thumbnail'
              ? getResponsiveImageProps(text, 'article-hero')
              : { src: text, decoding: 'async' as const })}
            alt={field}
            loading={field === 'thumbnail' ? 'eager' : 'lazy'}
            fetchPriority={field === 'thumbnail' ? 'high' : undefined}
            onError={field === 'thumbnail' ? (e) => handleResponsiveImageError(e, text) : undefined}
            style={imgStyle}
            className="w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
          />
          {isEditMode && (
            <div className="absolute top-1 left-1 bg-black/80 border border-white/10 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase text-cyan-300 pointer-events-none tracking-wider z-20">
              IMAGE
            </div>
          )}
          {isEditMode && (
            <span className="absolute -top-4 right-1 bg-cyan-500 text-black font-mono text-[8.5px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded opacity-0 group-hover/editable:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-[0_0_10px_rgba(6,182,212,0.4)] whitespace-nowrap">
              Click to Edit
            </span>
          )}
        </div>
      );
    }

    return (
      <Component onClick={handleClick} className={`${finalClass} relative`} style={extraStyle}>
        {text}
        {isEditMode && (
          <span className="absolute -top-4 right-1 bg-cyan-500 text-black font-mono text-[8.5px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded opacity-0 group-hover/editable:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-[0_0_10px_rgba(6,182,212,0.4)] whitespace-nowrap">
            Click to Edit
          </span>
        )}
      </Component>
    );
  };

  // GPU-accelerated reading progress bar (passive listener + rAF + scaleX = zero React re-renders on scroll)
  useEffect(() => {
    let rafId = 0;
    const syncBar = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncBar);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    syncBar();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [article.id]);

  // Smart scroll-up floating patti: hidden while scrolling down, glides out smoothly from navbar on scroll up,
  // and hands off controls back into their exact natural home position with FLIP motion while the box dissolves away
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const clearDockEffects = () => {
      if (dockTimerRef.current !== null) {
        window.clearTimeout(dockTimerRef.current);
        dockTimerRef.current = null;
      }
      activeDockAnimsRef.current.forEach((anim) => {
        try {
          anim.cancel();
        } catch {}
      });
      activeDockAnimsRef.current = [];
    };

    const setPhase = (next: 'hidden' | 'visible' | 'docking') => {
      if (pattiPhaseRef.current === next) return;
      pattiPhaseRef.current = next;
      setPattiPhase(next);
    };

    // Reset state cleanly when switching articles
    clearDockEffects();
    setPhase('hidden');

    let rafId = 0;
    let lastScrollY = Math.max(0, window.scrollY);
    let accumulatedDelta = 0;
    const SHOW_UP_THRESHOLD = 14;
    const HIDE_DOWN_THRESHOLD = 10;

    const triggerDockMorph = () => {
      clearDockEffects();

      const prefersReducedMotion =
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        const animateElementFromPatti = (
          pattiEl: HTMLElement | null,
          inlineEl: HTMLElement | null,
          scaleStart: number
        ) => {
          if (!pattiEl || !inlineEl || typeof inlineEl.animate !== 'function') return;
          const pRect = pattiEl.getBoundingClientRect();
          const iRect = inlineEl.getBoundingClientRect();
          if (pRect.width === 0 || iRect.width === 0) return;

          const dx = Math.max(-160, Math.min(160, pRect.left - iRect.left));
          const dy = Math.max(-120, Math.min(120, pRect.top - iRect.top));

          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

          const anim = inlineEl.animate(
            [
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scaleStart})`,
                opacity: 0.9,
              },
              {
                transform: 'translate3d(0px, 0px, 0) scale(1)',
                opacity: 1,
              },
            ],
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }
          );
          activeDockAnimsRef.current.push(anim);
        };

        animateElementFromPatti(pattiLeftRef.current, inlineLeftRef.current, 0.97);
        animateElementFromPatti(pattiRightRef.current, inlineRightRef.current, 0.94);
      }

      setPhase('docking');
      dockTimerRef.current = window.setTimeout(() => {
        dockTimerRef.current = null;
        if (pattiPhaseRef.current === 'docking') {
          setPhase('hidden');
        }
      }, prefersReducedMotion ? 40 : 250);
    };

    const evaluateScroll = () => {
      rafId = 0;
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;

      const headerEl = document.querySelector('header');
      const navBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
      const inlineRect = inlineBarRef.current?.getBoundingClientRect() ?? null;

      const isAtHomePosition = inlineRect
        ? inlineRect.top >= navBottom - 6
        : currentY <= 40;
      const isPastInlineBar = inlineRect
        ? inlineRect.bottom < navBottom - 10
        : currentY > 120;

      // Reached original top bar position: dissolve patti box & glide controls cleanly into home spot
      if (isAtHomePosition) {
        accumulatedDelta = 0;
        if (pattiPhaseRef.current === 'visible') {
          triggerDockMorph();
        }
        return;
      }

      if (delta === 0) return;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const isBottomBounceZone = maxScroll > 200 && currentY >= maxScroll - 24;

      if (delta > 0) {
        // Scrolling DOWN: keep patti hidden / retract immediately
        accumulatedDelta = accumulatedDelta > 0 ? accumulatedDelta + delta : delta;
        if (
          accumulatedDelta >= HIDE_DOWN_THRESHOLD &&
          pattiPhaseRef.current !== 'hidden'
        ) {
          clearDockEffects();
          setPhase('hidden');
        }
      } else {
        // Scrolling UP: emerge patti smoothly once below original bar
        accumulatedDelta = accumulatedDelta < 0 ? accumulatedDelta + delta : delta;
        if (
          !isBottomBounceZone &&
          isPastInlineBar &&
          accumulatedDelta <= -SHOW_UP_THRESHOLD &&
          pattiPhaseRef.current !== 'visible'
        ) {
          clearDockEffects();
          setPhase('visible');
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluateScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      clearDockEffects();
    };
  }, [article.id]);

  const getBreadcrumbCategory = (cat: string) => {
    const mapping: Record<string, string> = {
      ai: 'AI Intelligence',
      tech: 'Future Tech',
      earning: 'Digital Earning',
      apps: 'Apps & Tools',
      business: 'Business Strategy',
      tips: 'Tips & Tricks',
      crypto: 'Crypto Currency',
      business_2026: '2026 Business',
      genz_earning: 'GenZ Earning',
      investment: 'Investment',
      digital_gold: 'Digital Gold',
      economics: 'Economics',
      india_education: 'India Education System',
      ai_careers: 'AI Careers',
      online_income: 'Online Income',
      startup_world: 'Startup World'
    };
    return mapping[cat.toLowerCase()] || cat.replace(/_/g, ' ').replace(/-/g, ' ').toUpperCase();
  };

  const isMobileTechArticle = getCategorySlug(article.category) === 'Mobile_Tech';

  const getHeaderTags = (): string[] => {
    const t = (article.title || '').toLowerCase();
    const rawBrand = isMobileTechArticle ? getArticleBrand(article) : '';
    const brandLower = rawBrand.toLowerCase();

    let company = '';
    if (brandLower.includes('google') || t.includes('google') || t.includes('pixel')) company = 'GOOGLE';
    else if (brandLower.includes('apple') || brandLower.includes('iphone') || t.includes('iphone') || t.includes('apple') || t.includes('airpods') || t.includes('macbook') || t.includes('ipad')) company = 'APPLE';
    else if (brandLower.includes('samsung') || t.includes('samsung') || t.includes('galaxy')) company = 'SAMSUNG';
    else if (brandLower.includes('oneplus') || t.includes('oneplus')) company = 'ONEPLUS';
    else if (brandLower.includes('xiaomi') || t.includes('xiaomi') || t.includes('redmi') || t.includes('poco')) company = 'XIAOMI';
    else if (brandLower.includes('vivo') || t.includes('vivo') || t.includes('iqoo')) company = 'VIVO';
    else if (brandLower.includes('oppo') || t.includes('oppo')) company = 'OPPO';
    else if (brandLower.includes('realme') || t.includes('realme')) company = 'REALME';
    else if (brandLower.includes('motorola') || t.includes('motorola') || t.includes('moto ')) company = 'MOTOROLA';
    else if (brandLower.includes('nothing') || t.includes('nothing ')) company = 'NOTHING';
    else if (rawBrand) {
      company = rawBrand.replace(/-/g, ' ').toUpperCase();
    }

    let productType = '';
    if (t.includes('buds') || t.includes('earbud') || t.includes('airpods')) productType = 'EARBUDS';
    else if (t.includes('headphone') || t.includes('headset')) productType = 'HEADPHONES';
    else if (t.includes('watch')) productType = 'WATCH';
    else if (t.includes('ipad') || t.includes('tablet') || t.includes('tab ')) productType = 'TABLET';
    else if (t.includes('macbook') || t.includes('laptop') || t.includes('notebook')) productType = 'LAPTOP';
    else if (t.includes('speaker')) productType = 'SPEAKER';
    else if (isMobileTechArticle || t.includes('iphone') || t.includes('phone') || t.includes('galaxy') || t.includes('pixel') || t.includes('redmi') || t.includes('poco')) productType = 'PHONE';
    else if (article.productType && article.productType.trim()) {
      const pt = article.productType.trim().toLowerCase();
      productType = pt.includes('phone') ? 'PHONE' : article.productType.trim().toUpperCase();
    } else if (t.includes('review')) productType = 'REVIEW';
    else if (t.includes('guide')) productType = 'GUIDE';
    else productType = 'ARTICLE';

    const tags: string[] = [];
    if (company) tags.push(company);
    if (productType && !tags.includes(productType)) tags.push(productType);
    tags.push('TECH');

    return tags;
  };

  const headerTags = getHeaderTags();

  const relatedArticles = allArticles
    .filter(art => art.category === article.category && art.id !== article.id)
    .slice(0, 3);

  const trendingArticles = allArticles
    .filter(art => art.trending && art.id !== article.id)
    .slice(0, 4);

  return (
    <div className="relative min-h-screen bg-white dark:bg-[#000000] text-[#1F1F1F] dark:text-zinc-100 transition-colors duration-500">
      
      {/* Spacer preserving exact vertical flow for the fixed reading progress bar */}
      <div className="h-1 w-full" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* TOP CONTROLS & BREADCRUMBS */}
        <div
          ref={inlineBarRef}
          className={`flex items-center justify-between gap-3 pb-4 mb-4 ${
            pattiPhase === 'visible' ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          
          {/* Back button & Breadcrumb */}
          <div
            ref={inlineLeftRef}
            className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-[#5F6368] dark:text-zinc-400 min-w-0 will-change-transform"
          >
            <button 
              onClick={onBack}
              className="flex items-center gap-1.5 text-[#174EA6] bg-[#E8F0FE] hover:bg-[#D2E3FC] transition-colors cursor-pointer mr-2 py-1.5 px-3.5 rounded-full font-medium active:scale-[0.98]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <ChevronRight className="h-3.5 w-3.5" />
            {getCategorySlug(article.category) === 'Mobile_Tech' ? (
              <>
                <Link 
                  href="/company"
                  className="capitalize text-[#5F6368] dark:text-zinc-400 hover:text-[#1967D2] transition-colors"
                >
                  Company
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <Link 
                  href={`/company/${formatBrandUrl(getArticleBrand(article))}`}
                  className="capitalize text-[#1967D2] font-medium"
                >
                  {getArticleBrand(article)}
                </Link>
              </>
            ) : (
              <Link 
                href="/latest"
                className="capitalize text-[#5F6368] dark:text-zinc-400 hover:text-[#1967D2] transition-colors"
              >
                Latest
              </Link>
            )}
            <ChevronRight className="h-3.5 w-3.5 hidden sm:inline" />
            <span className="text-[#1F1F1F] dark:text-zinc-200 font-medium truncate max-w-[220px] hidden sm:inline">{article.title}</span>
          </div>

          {/* Transparent small Share icon button (no circle, no background) */}
          <button
            ref={inlineRightRef}
            type="button"
            onClick={handleShareArticle}
            aria-label="Share article"
            title="Share article"
            className="shrink-0 p-1 bg-transparent border-0 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer will-change-transform active:scale-95"
          >
            {copiedShareLink ? (
              <Check className="h-[18px] w-[18px] text-emerald-500" />
            ) : (
              <Share2 className="h-[18px] w-[18px]" />
            )}
          </button>

        </div>

        {/* BORDERLESS ARTICLE HEADER (Left-Aligned Title & Key Details -> Centered 16:9 Image -> Equal-Width Author Box) */}
        <div
          className={`mb-10 rounded-[28px] p-5 sm:p-8 lg:p-10 relative overflow-hidden transition-colors duration-300 ${
            isIPhone18Pro
              ? 'bg-[#F8FAFC] dark:bg-[#0D0D11] border border-gray-200/80 dark:border-white/[0.08]'
              : 'bg-[#E8F0FE] dark:bg-[#111826]'
          }`}
        >
          <div className="w-full flex flex-col gap-6 relative z-10">
            
            {/* 1. TITLE STARTING FROM LEFT MARGIN + CLEAN SUBTLE METADATA LINE */}
            <div className="w-full text-left space-y-2">
              {renderEditableNode(
                'title',
                article.title,
                'h1',
                'font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-[#1F1F1F] dark:text-white leading-tight tracking-tight transition-colors duration-300',
                articleHeadingFontCss ? { fontFamily: articleHeadingFontCss } : undefined
              )}

              <p className="text-[11px] sm:text-xs md:text-sm lg:text-[15px] font-sans font-semibold uppercase tracking-[0.12em] text-[#5F6368]/75 dark:text-zinc-400/70">
                {headerTags.join(' · ')}
              </p>
            </div>

            {/* 2. CENTERED 16:9 HERO MEDIA + EQUAL-WIDTH AUTHOR BAR */}
            <div className="w-full max-w-[680px] mx-auto flex flex-col gap-5">
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black/5 dark:bg-black/30">
                <div className="w-full h-full aspect-video">
                  {renderEditableNode('thumbnail', article.thumbnail, 'img', 'w-full h-full aspect-video object-cover object-center rounded-2xl')}
                </div>
              </div>

              {/* 3. HORIZONTAL AUTHOR INFO & META BAR MATCHING EXACT IMAGE WIDTH */}
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-white/75 dark:bg-black/30 rounded-2xl transition-colors duration-300">
                <div className="flex items-center gap-3">
                  <Logo size="sm" className="h-10 w-10" />
                  <div className="text-left">
                    {renderEditableNode('author-name', article.author.name, 'div', 'text-sm font-display font-bold text-[#1F1F1F] dark:text-white')}
                    {renderEditableNode('author-role', article.author.role, 'div', 'text-xs text-[#5F6368] dark:text-zinc-400 font-sans')}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-sans text-[#5F6368] dark:text-zinc-400 pt-2 sm:pt-0">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#1967D2] dark:text-[#8AB4F8]" />
                    {renderEditableNode('publishDate', article.publishDate, 'span', '')}
                  </span>
                  <span className="hidden sm:inline text-black/20 dark:text-white/20">•</span>
                  <span className="flex items-center gap-1.5 text-[#174EA6] dark:text-[#8AB4F8] font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    {renderEditableNode('readTime', article.readTime, 'span', '')}
                  </span>
                </div>
              </div>

              {article.affiliateEnabled && (
                <AffiliateDisclosure className="-mt-3 px-2" />
              )}
            </div>

          </div>
        </div>

        {/* CENTERED ARTICLE LAYOUT WITH EQUAL LEFT/RIGHT RAILS FOR FUTURE VERTICAL ADS */}
        <div className="grid grid-cols-1 xl:grid-cols-[160px_minmax(0,1fr)_160px] xl:gap-6 items-start">
          {/* Left rail reserved for future vertical ad */}
          <div className="hidden xl:block" aria-hidden="true" />

          {/* ARTICLE BODY */}
          <article
            className="w-full max-w-[848px] mx-auto flex flex-col min-w-0"
            itemScope
            itemType="https://schema.org/Article"
          >
            <meta itemProp="headline" content={article.title} />
            {article.summary && <meta itemProp="description" content={article.summary} />}
            {article.publishDate && <meta itemProp="datePublished" content={article.publishDate} />}
            {article.thumbnail && <meta itemProp="image" content={article.thumbnail} />}
            <span itemProp="author" itemScope itemType="https://schema.org/Person" className="sr-only">
              <span itemProp="name">{article.author?.name || 'Aidellex Editorial Team'}</span>
            </span>

            {/* Core rich content */}
            {(!article.content || article.content.trim().length < 10) ? (
              <div className="space-y-4 py-6 animate-pulse max-w-3xl w-full">
                <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded" />
                <div className="h-4 w-full bg-black/10 dark:bg-white/10 rounded" />
                <div className="h-4 w-5/6 bg-black/10 dark:bg-white/10 rounded" />
              </div>
            ) : (
              <>
                <div
                  onClick={(e) => handleElementClick('content', e)}
                  className={`w-full max-w-full ${editableStyle('content')}`}
                >
                  <IsolatedArticleRenderer
                    html={article.content}
                    title={article.title}
                    theme={theme}
                    articleVariant={isIPhone18Pro ? 'iphone-18-pro' : undefined}
                  />
                </div>

                {/* Clean code-free semantic text mirror in main DOM for screen readers, Googlebot WRS & AdSense */}
                {semanticTextBlocks.length > 0 && (
                  <section
                    className="sr-only"
                    aria-label="Article readable text content"
                    itemProp="articleBody"
                  >
                    {article.summary && <p>{article.summary}</p>}
                    {semanticTextBlocks.map((block, idx) => {
                      if (block.type === 'h2') return <h2 key={idx}>{block.text}</h2>;
                      if (block.type === 'h3') return <h3 key={idx}>{block.text}</h3>;
                      if (block.type === 'li') return <p key={idx}>• {block.text}</p>;
                      return <p key={idx}>{block.text}</p>;
                    })}
                  </section>
                )}
              </>
            )}

            {/* Borderless Affiliate Product Box (strictly shown only when owner toggled Affiliate ON) */}
            {article.affiliateEnabled && (
              <div className="mt-8 w-full">
                <AffiliateProductBox
                  image={article.affiliateImage}
                  products={article.affiliateProducts}
                />
              </div>
            )}

          </article>

          {/* Right rail reserved for future vertical ad */}
          <div className="hidden xl:block" aria-hidden="true" />
        </div>

        {/* BOTTOM RECOMMENDATIONS: RELATED & TRENDING ARTICLES */}
        {(relatedArticles.length > 0 || trendingArticles.length > 0) && (
          <section
            aria-label="More articles"
            className="mt-14 pt-10 border-t border-gray-200/80 dark:border-white/10"
          >
            <div
              className={`grid grid-cols-1 gap-6 ${
                relatedArticles.length > 0 && trendingArticles.length > 0
                  ? 'md:grid-cols-2'
                  : 'max-w-[848px] mx-auto'
              }`}
            >
              {/* Related Articles */}
              {relatedArticles.length > 0 && (
                <div className="p-6 rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 space-y-5 transition-colors duration-300">
                  <h3 className="font-display font-bold text-base text-[#1967D2] dark:text-[#8AB4F8] pb-3 border-b border-gray-200 dark:border-white/10 text-left">
                    Related Articles
                  </h3>
                  
                  <div className="space-y-4">
                    {relatedArticles.map((art) => (
                      <Link
                        key={art.id}
                        href={getArticleLink(art)}
                        className="block group"
                      >
                        <div className="flex gap-3.5 items-start">
                          <img
                            {...getResponsiveImageProps(art.thumbnail, 'micro-thumb')}
                            alt={art.title}
                            loading="lazy"
                            onError={(e) => handleResponsiveImageError(e, art.thumbnail)}
                            referrerPolicy="no-referrer"
                            className="h-16 w-16 rounded-xl object-cover shrink-0 bg-gray-200 dark:bg-zinc-900"
                          />
                          <div className="space-y-1 text-left">
                            <h4
                              className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-zinc-100 group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors line-clamp-2 leading-snug"
                              style={getArticleHeadingFontCss(art) ? { fontFamily: getArticleHeadingFontCss(art) } : undefined}
                            >
                              {art.title}
                            </h4>
                            <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                              {art.publishDate}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Trending Articles */}
              {trendingArticles.length > 0 && (
                <div className="p-6 rounded-[24px] bg-[#F4F6F9] dark:bg-[#111217] border border-gray-200 dark:border-white/10 space-y-5 transition-colors duration-300">
                  <h3 className="font-display font-bold text-base text-[#1F1F1F] dark:text-white pb-3 border-b border-gray-200 dark:border-white/10 text-left">
                    Trending Articles
                  </h3>

                  <div className="space-y-5">
                    {trendingArticles.map((art, index) => (
                      <Link
                        key={art.id}
                        href={getArticleLink(art)}
                        className="block group"
                      >
                        <div className="flex gap-4 items-start">
                          <span className="font-display text-xl font-bold text-[#1967D2]/75 dark:text-[#8AB4F8]/75 group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors leading-none pt-0.5 shrink-0">
                            0{index + 1}
                          </span>
                          <div className="space-y-1 text-left">
                            <h4
                              className="font-display font-semibold text-sm text-[#1F1F1F] dark:text-zinc-100 group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors leading-snug line-clamp-2"
                              style={getArticleHeadingFontCss(art) ? { fontFamily: getArticleHeadingFontCss(art) } : undefined}
                            >
                              {art.title}
                            </h4>
                            <div className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                              {art.publishDate}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

      </div>

      {/* FALLBACK DEVICE-ADAPTIVE SHARE SHEET (when native OS Web Share API isn't supported) */}
      <AnimatePresence>
        {shareSheetOpen && (() => {
          const shareUrl = getCanonicalShareUrl();
          const encodedUrl = encodeURIComponent(shareUrl);
          const encodedText = encodeURIComponent(`${article.title} — ${shareUrl}`);
          const encodedTitle = encodeURIComponent(article.title);

          const shareChannels = [
            {
              name: 'WhatsApp',
              href: `https://wa.me/?text=${encodedText}`,
              accent: 'bg-[#25D366]/15 text-[#128C7E] dark:text-[#4ADE80]',
              letter: 'W',
            },
            {
              name: 'Telegram',
              href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
              accent: 'bg-[#229ED9]/15 text-[#0284C7] dark:text-[#38BDF8]',
              letter: 'T',
            },
            {
              name: 'X',
              href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
              accent: 'bg-black/10 text-[#1F1F1F] dark:bg-white/10 dark:text-white',
              letter: 'X',
            },
            {
              name: 'LinkedIn',
              href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
              accent: 'bg-[#0A66C2]/15 text-[#0A66C2] dark:text-[#60A5FA]',
              letter: 'in',
            },
          ];

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setShareSheetOpen(false)}
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
            >
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.98 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:max-w-sm rounded-t-[24px] sm:rounded-[24px] bg-white dark:bg-[#111216] border border-black/10 dark:border-white/10 p-5 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display font-bold text-base text-[#1F1F1F] dark:text-white">
                    Share
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShareSheetOpen(false)}
                    aria-label="Close share menu"
                    className="p-1 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {shareChannels.map((ch) => (
                    <a
                      key={ch.name}
                      href={ch.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShareSheetOpen(false)}
                      className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      <span className={`h-11 w-11 rounded-full flex items-center justify-center font-display font-bold text-sm ${ch.accent}`}>
                        {ch.letter}
                      </span>
                      <span className="text-[11px] font-sans text-[#3C4043] dark:text-zinc-300">
                        {ch.name}
                      </span>
                    </a>
                  ))}
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-[#F4F6F9] dark:bg-white/[0.06] border border-black/5 dark:border-white/10 px-3 py-2">
                  <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400 truncate flex-1 select-all">
                    {shareUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#1967D2] dark:text-[#8AB4F8] hover:underline cursor-pointer"
                  >
                    {copiedShareLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* READING PROGRESS BAR (on top of patti, below navbar) + SCROLL-UP FLOATING ARTICLE BAR ("PATTI") */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {/* BLUE READING PROGRESS BAR — always stays visibly above the patti */}
            <div className="fixed top-16 left-0 right-0 z-[38] h-1 w-full bg-black/5 dark:bg-zinc-900 overflow-hidden pointer-events-none">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#1967D2] origin-left will-change-transform"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>

            <div
              aria-hidden={pattiPhase !== 'visible'}
              className="fixed top-[68px] left-0 right-0 z-[35] pointer-events-none overflow-hidden pb-10"
            >
              <div className="mx-auto max-w-6xl px-3 sm:px-6 md:px-10 lg:px-12">
                <AnimatePresence>
                {pattiPhase !== 'hidden' && (
                  <motion.div
                    key="article-scroll-up-patti"
                    initial={{ y: '-105%', opacity: 0.35, scaleY: 1 }}
                    animate={
                      pattiPhase === 'docking'
                        ? {
                            y: -8,
                            opacity: 0,
                            scaleY: 0.86,
                            transition: {
                              duration: 0.23,
                              ease: [0.22, 1, 0.36, 1],
                            },
                          }
                        : {
                            y: '0%',
                            opacity: 1,
                            scaleY: 1,
                            transition: {
                              duration: 0.34,
                              ease: [0.22, 1, 0.36, 1],
                            },
                          }
                    }
                    exit={{
                      y: '-105%',
                      opacity: 0,
                      transition: {
                        duration: 0.22,
                        ease: [0.4, 0, 1, 1],
                      },
                    }}
                    className={`origin-top will-change-transform rounded-t-none rounded-b-[20px] sm:rounded-b-[22px] border-0 bg-[#EFF2F7]/95 dark:bg-[#14161D]/95 backdrop-blur-md shadow-[0_12px_30px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.85)] px-3.5 sm:px-5 py-2.5 ${
                      pattiPhase === 'visible' ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2.5 sm:gap-3 ${
                        pattiPhase === 'docking' ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      {/* Back button & Breadcrumb */}
                      <div
                        ref={pattiLeftRef}
                        className="flex items-center gap-1.5 sm:gap-2 text-xs md:text-sm text-[#5F6368] dark:text-zinc-400 min-w-0 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={onBack}
                          className="flex items-center gap-1.5 text-[#174EA6] bg-[#DCE8FD] hover:bg-[#CBE0FC] dark:bg-[#E8F0FE] dark:hover:bg-[#D2E3FC] transition-colors cursor-pointer mr-1 sm:mr-2 py-1.5 px-3 sm:px-3.5 rounded-full font-medium shrink-0 whitespace-nowrap active:scale-[0.97]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span>Back</span>
                        </button>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-65" />
                        {getCategorySlug(article.category) === 'Mobile_Tech' ? (
                          <>
                            <Link
                              href="/company"
                              className="capitalize text-[#5F6368] dark:text-zinc-400 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] transition-colors shrink-0 whitespace-nowrap"
                            >
                              Company
                            </Link>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-65" />
                            <Link
                              href={`/company/${formatBrandUrl(getArticleBrand(article))}`}
                              className="capitalize text-[#1967D2] dark:text-[#8AB4F8] font-medium truncate sm:shrink-0 sm:whitespace-nowrap"
                            >
                              {getArticleBrand(article)}
                            </Link>
                          </>
                        ) : (
                          <Link
                            href="/latest"
                            className="capitalize text-[#5F6368] dark:text-zinc-400 hover:text-[#1967D2] dark:hover:text-[#8AB4F8] transition-colors shrink-0 whitespace-nowrap"
                          >
                            Latest
                          </Link>
                        )}
                        <ChevronRight className="h-3.5 w-3.5 hidden sm:inline shrink-0 opacity-65" />
                        <span className="text-[#1F1F1F] dark:text-zinc-100 font-medium truncate hidden sm:inline">
                          {article.title}
                        </span>
                      </div>

                      {/* Share icon button */}
                      <button
                        ref={pattiRightRef}
                        type="button"
                        onClick={handleShareArticle}
                        aria-label="Share article"
                        title="Share article"
                        className="shrink-0 p-1.5 -mr-1 rounded-full bg-transparent border-0 text-[#5F6368] hover:text-[#1F1F1F] hover:bg-black/5 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer active:scale-95"
                      >
                        {copiedShareLink ? (
                          <Check className="h-[18px] w-[18px] text-emerald-500" />
                        ) : (
                          <Share2 className="h-[18px] w-[18px]" />
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
                </AnimatePresence>
              </div>
            </div>
          </>,
          document.body
        )}

    </div>
  );
}
