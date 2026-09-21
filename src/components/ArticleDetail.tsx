import React, { useState, useEffect } from 'react';
import { ArrowLeft, ChevronRight, Share2, Twitter, Linkedin, Copy, Check, Eye, Clock, Calendar, Bookmark, Flame, X, MessageCircle, Send, Facebook } from 'lucide-react';
import { Article } from '../types';
import { Link } from './Link';
import { getCategorySlug, getArticleLink, formatBrandUrl, getArticleBrand } from '../categories';
import { motion, AnimatePresence } from 'motion/react';
import { WebsiteCustomizations } from './VisualEditor';
import { prepareHighFidelityHtml } from '../lib/htmlParser';

interface ArticleDetailProps {
  article: Article;
  allArticles: Article[];
  onBack: () => void;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
  customizations?: WebsiteCustomizations;
}

export function ArticleDetail({ 
  article, 
  allArticles, 
  onBack,
  isEditMode = false,
  activeElementId = null,
  onSelectElement,
  customizations
}: ArticleDetailProps) {
  const [scrollPercent, setScrollPercent] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: article.title,
      text: article.summary || article.title,
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        console.warn('Native share failed or was aborted:', err);
      }
    }
    
    setIsShareModalOpen(true);
  };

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
    defaultClass = ''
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
            aspectRatio: field === 'thumbnail' ? '1/1' : (elementCustomization?.imgAspectRatio && elementCustomization.imgAspectRatio !== 'none' 
              ? elementCustomization.imgAspectRatio 
              : undefined)
          }}
        >
          <img
            src={text}
            alt={field}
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
      <Component onClick={handleClick} className={`${finalClass} relative`}>
        {text}
        {isEditMode && (
          <span className="absolute -top-4 right-1 bg-cyan-500 text-black font-mono text-[8.5px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded opacity-0 group-hover/editable:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-[0_0_10px_rgba(6,182,212,0.4)] whitespace-nowrap">
            Click to Edit
          </span>
        )}
      </Component>
    );
  };

  // Monitor reading scroll depth
  useEffect(() => {
    const updateScrollProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const percent = (window.scrollY / docHeight) * 100;
        setScrollPercent(Math.min(100, Math.max(0, percent)));
      }
    };
    window.addEventListener('scroll', updateScrollProgress);
    updateScrollProgress(); // initial check
    return () => window.removeEventListener('scroll', updateScrollProgress);
  }, [article]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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

  const relatedArticles = allArticles
    .filter(art => art.category === article.category && art.id !== article.id)
    .slice(0, 3);

  const trendingArticles = allArticles
    .filter(art => art.trending && art.id !== article.id)
    .slice(0, 4);

  return (
    <div className="relative min-h-screen bg-black text-zinc-100">
      
      {/* READING PROGRESS BAR */}
      <div className="sticky top-[112px] z-30 h-1 w-full bg-zinc-950">
        <div 
          className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 transition-all duration-75"
          style={{ width: `${scrollPercent}%` }}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* TOP CONTROLS & BREADCRUMBS */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-zinc-950 pb-6 mb-8">
          
          {/* Back button & Breadcrumb */}
          <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-zinc-500">
            <button 
              onClick={onBack}
              className="flex items-center gap-1 text-zinc-400 hover:text-cyan-400 transition-colors cursor-pointer mr-2 py-1 px-2.5 rounded bg-white/5 border border-white/5"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Forecasts</span>
            </button>
            <ChevronRight className="h-3 w-3" />
            {getCategorySlug(article.category) === 'Mobile_Tech' ? (
              <>
                <Link 
                  href="/category/Mobile_Tech"
                  className="capitalize text-zinc-400 hover:text-cyan-400 transition-colors"
                >
                  MOBILES || TECH
                </Link>
                <ChevronRight className="h-3 w-3" />
                <Link 
                  href={`/category/Mobile_Tech/${formatBrandUrl(getArticleBrand(article))}`}
                  className="capitalize text-zinc-400 hover:text-cyan-455 transition-colors text-cyan-400 font-bold"
                >
                  {getArticleBrand(article).toUpperCase()}
                </Link>
              </>
            ) : (
              <Link 
                href={`/category/${getCategorySlug(article.category)}`}
                className="capitalize text-zinc-400 hover:text-cyan-400 transition-colors"
              >
                {getBreadcrumbCategory(article.category)}
              </Link>
            )}
            <ChevronRight className="h-3 w-3 hidden sm:inline" />
            <span className="text-zinc-300 font-medium truncate max-w-[200px] hidden sm:inline">{article.title}</span>
          </div>

          {/* Share & actions */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button 
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 p-2 px-3 rounded-lg bg-white/5 border border-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer text-xs"
              title="Copy link address"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
            <button 
              onClick={handleShare}
              className="p-2 rounded-lg bg-white/5 border border-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
              title="Share Page"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

        </div>

        {/* SIDE-BY-SIDE ARTICLES HEADER - PREMIUM MAGAZINE LAYOUT */}
        <div className="mb-12 bg-zinc-950/20 border border-white/5 rounded-3xl p-6 sm:p-8 lg:p-10 relative overflow-hidden shadow-[0_0_50px_rgba(168,85,247,0.03)] fallback-header-glow">
          {/* Ambient light effects in background */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
            
            {/* LEFT SIDE - COMPACT FEATURED IMAGE WITH HOVER GLOW & ZOOM-ON-HOVER */}
            <div className="lg:col-span-5 flex justify-center w-full order-2 lg:order-1">
              <div className="relative group w-full max-w-[450px] aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.8)] transition-all duration-500 hover:border-cyan-500/40 hover:shadow-[0_0_35px_rgba(6,182,212,0.15)] bg-[#040404]">
                {/* Gradient subtle cover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent z-10 pointer-events-none transition-all duration-500 group-hover:from-black/95" />
                
                {/* Image item wrapping */}
                <div className="w-full h-full aspect-square transition-transform duration-700 ease-out group-hover:scale-105">
                  {renderEditableNode('thumbnail', article.thumbnail, 'img', 'w-full h-full aspect-square object-cover object-center rounded-2xl transition-all duration-500')}
                </div>
                
                {/* Hover overlay stats/quick indicator */}
                <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-black/80 border border-white/10 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider text-cyan-400 select-none transition-all duration-300 group-hover:bg-black group-hover:border-cyan-505/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-405 animate-pulse" />
                  ANALYSIS CORE
                </div>
              </div>
            </div>

            {/* RIGHT SIDE - RICH EDITORIAL DETAILS */}
            <div className="lg:col-span-7 space-y-5 text-left flex flex-col justify-between h-full order-1 lg:order-2">
              
              {/* Category & Trending Badges */}
              <div className="flex flex-wrap gap-2 items-center">
                <span className={`border px-3 py-1 rounded-full text-[10px] font-semibold tracking-widest uppercase font-mono ${
                  article.category === 'ai' || article.category === 'ai_careers' ? 'border-purple-500/30 bg-purple-500/10 text-purple-300' :
                  article.category === 'earning' || article.category === 'genz_earning' || article.category === 'online_income' || article.category === 'crypto' ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' :
                  article.category === 'tech' || article.category === 'digital_gold' || article.category === 'investment' ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300' :
                  article.category === 'business' || article.category === 'business_2026' || article.category === 'startup_world' || article.category === 'economics' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' :
                  'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}>
                  {getBreadcrumbCategory(article.category)} Highlight
                </span>
                
                {article.trending && (
                  <span className="flex items-center gap-1 border border-red-500/30 bg-red-500/10 text-red-400 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest">
                    <Flame className="h-3 w-3 fill-current animate-pulse" />
                    TRENDING DISPATCH
                  </span>
                )}
              </div>

              {/* Title & Short Summary */}
              <div className="space-y-3">
                {renderEditableNode('title', article.title, 'h1', 'font-display font-medium text-2xl sm:text-3xl lg:text-4xl text-white leading-tight tracking-tight hover:text-cyan-400/90 transition-colors')}
                
                {/* Short high-impact description/summary */}
                <div className="prose prose-invert max-w-none text-zinc-400 text-xs sm:text-sm leading-relaxed font-sans border-l-2 border-cyan-400/30 pl-3">
                  {renderEditableNode('summary', article.summary || 'Premium intelligence dispatch. Critical network core telemetry and digital economic signals analyzed live.', 'p', 'text-zinc-455 italic font-medium')}
                </div>
              </div>

              {/* Smart Default Extra Editorial Content */}
              <div className="text-[11px] text-zinc-500 font-mono tracking-wide leading-relaxed border-t border-white/5 pt-4 space-y-1">
                <p className="flex items-center gap-2">
                  <span className="h-1 w-1 bg-cyan-400 rounded-full" />
                  <span>Verified Signal Stream • Decentralized Publication Node</span>
                </p>
                <p className="text-zinc-650">
                  This dispatch conforms to public cryptographic telemetry and peer-reviewed market metrics. Authorized by the Aidellex News Network executive publisher frame.
                </p>
              </div>

              {/* Author Info & Meta Specs - Compact Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-white/5 bg-black/60 rounded-xl mt-4">
                <div className="flex items-center gap-3">
                  {renderEditableNode('author-avatar', article.author.avatar, 'img', 'w-8 h-8 rounded-full object-cover ring-2 ring-white/10')}
                  <div className="text-left">
                    {renderEditableNode('author-name', article.author.name, 'div', 'text-xs font-semibold text-zinc-200')}
                    {renderEditableNode('author-role', article.author.role, 'div', 'text-[10px] text-zinc-500 uppercase font-mono tracking-widest')}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-400 border-t sm:border-t-0 border-white/5 pt-2 sm:pt-0">
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <Calendar className="h-3 w-3 text-cyan-500" />
                    {renderEditableNode('publishDate', article.publishDate, 'span', '')}
                  </span>
                  <span className="hidden sm:inline text-zinc-800">|</span>
                  <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                    <Clock className="h-3 w-3" />
                    {renderEditableNode('readTime', article.readTime, 'span', '')}
                  </span>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* SPLIT LAYOUT: ARTICLE BODY VS RELATED SIDEBAR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* ARTICLE BODY */}
          <article className="lg:col-span-8 flex flex-col">
            
            {/* Highlights summary board */}
            {article.highlights && article.highlights.length > 0 && (
              <div className="mb-10 p-6 border border-white/10 bg-[#111] rounded-2xl relative">
                <div className="absolute top-0 left-6 -translate-y-1/2 bg-[#050505] px-3 py-0.5 border border-white/10 rounded font-mono text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                  Quick Intel Insights
                </div>
                <ul className="space-y-3">
                  {article.highlights.map((hlt, idx) => (
                    <li key={idx} className="flex gap-3 text-sm text-zinc-300">
                      <span className="text-cyan-400 font-mono font-bold">0{idx + 1}.</span>
                      <span className="leading-relaxed">{hlt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Core rich content */}
            {(!article.content || article.content.trim().length < 10) ? (
              <div className="space-y-4 py-6 animate-pulse max-w-3xl w-full">
                <div className="h-4 w-full bg-white/10 rounded" />
                <div className="h-4 w-full bg-white/10 rounded" />
                <div className="h-4 w-5/6 bg-white/10 rounded" />
                <div className="h-4 w-4/5 bg-white/5 rounded" />
                <div className="h-8 w-1/3 bg-white/10 rounded-lg mt-8 mb-4" />
                <div className="h-4 w-full bg-white/10 rounded" />
                <div className="h-4 w-full bg-white/10 rounded" />
                <div className="h-4 w-3/4 bg-white/5 rounded" />
              </div>
            ) : (
              <div 
                onClick={(e) => handleElementClick('content', e)}
                className={`prose prose-invert max-w-3xl w-full font-sans text-[#d4d4d8] leading-relaxed select-text ${editableStyle('content')}`}
                dangerouslySetInnerHTML={{ __html: prepareHighFidelityHtml(article.content) }}
              />
            )}

            {/* Author Section Bio box */}
            <div className="mt-14">
              {/* LAYOUT CONTAINER COMPONENT */}
              <div 
                onClick={(e) => {
                  if (isEditMode && onSelectElement) {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectElement(`article-profileLayout-${article.id}`);
                  }
                }}
                className={`relative transition-all duration-300 rounded-3xl ${isEditMode ? 'group/editable outline-dashed outline-1 outline-cyan-500/60 hover:outline-cyan-400 hover:outline-2 outline-offset-4 cursor-pointer hover:bg-cyan-500/5' : ''} ${
                  activeElementId === `article-profileLayout-${article.id}` ? 'outline-2 outline-cyan-500 bg-cyan-500/10' : ''
                }`}
              >
                {/* Visual indicator / tooltip */}
                {isEditMode && (
                  <span className="absolute -top-6 right-2 bg-purple-500 text-white font-mono text-[8.5px] font-bold uppercase tracking-widest px-2 py-0.5 rounded shadow-lg pointer-events-none transition-all duration-200 z-50">
                    Layout: Click to Switch Presets
                  </span>
                )}

                {/* Render selected layout */}
                {(() => {
                  const layout = article.author?.profileLayout || 'standard';
                  const trustScore = article.author?.trustScore || '99.8%';
                  const credentials = article.author?.credentials || 'PhD Neural Systems';
                  const bio = article.author?.bio || 'Focuses on tracking high-frequency tech breakthroughs, deep learning algorithms, and next-generation monetary arbitrage paradigms. Leading advisor board member at Aidellex media network.';
                  const verifiedLabel = article.author?.verifiedLabel || 'VERIFIED CONTENT ARCHITECT';

                  if (layout === 'bento') {
                    return (
                      <div className="p-6 border border-cyan-500/10 bg-[#0a0a0c] rounded-3xl relative overflow-hidden shadow-[0_0_30px_rgba(6,182,212,0.05)] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                        <div className="md:col-span-4 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-white/5 pb-4 md:pb-0 md:pr-6 space-y-3">
                          {renderEditableNode('author-avatar', article.author.avatar, 'img', 'w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-2xl object-cover shrink-0 ring-4 ring-cyan-500/20')}
                          <div>
                            {renderEditableNode('author-name', article.author.name, 'h4', 'font-display font-semibold text-lg text-white')}
                            {renderEditableNode('author-role', article.author.role, 'div', 'text-xs text-zinc-500 uppercase font-mono tracking-wider mt-0.5')}
                          </div>
                          <div className="p-2 bg-cyan-950/20 border border-cyan-500/10 rounded-xl space-y-0.5 w-full">
                            <div className="text-[10px] font-mono text-cyan-400">Trust Index</div>
                            <div className="text-sm font-bold font-mono text-zinc-100">{renderEditableNode('author-trustScore', trustScore, 'span', '')}</div>
                          </div>
                        </div>
                        <div className="md:col-span-8 space-y-3 text-left">
                          <div className="text-zinc-500 font-mono text-[9px] uppercase tracking-widest flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            {renderEditableNode('author-verifiedLabel', verifiedLabel, 'span', '')}
                          </div>
                          <div className="text-sm md:text-base text-zinc-300 leading-relaxed font-sans">{renderEditableNode('author-bio', bio, 'p', '')}</div>
                          <div className="pt-2 border-t border-white/5 text-[10px] sm:text-[11px] font-mono text-zinc-550 flex flex-wrap gap-x-3 gap-y-1 items-center">
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-cyan-400" /> {article.publishDate}</span>
                            <span className="text-zinc-700">•</span>
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-purple-400" /> {article.readTime}</span>
                            <span className="text-zinc-700">•</span>
                            <span>Creds: <span className="text-purple-400">{renderEditableNode('author-credentials', credentials, 'span', '')}</span></span>
                          </div>
                        </div>
                      </div>
                    );
                  }
 
                  if (layout === 'minimal') {
                    return (
                      <div className="p-6 border-l-4 border-l-cyan-500 border-y border-r border-white/5 bg-[#050505] rounded-r-2xl flex flex-col md:flex-row items-center md:items-start gap-6">
                        {renderEditableNode('author-avatar', article.author.avatar, 'img', 'w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-xl object-cover shrink-0 ring-2 ring-white/10')}
                        <div className="text-center md:text-left space-y-2 flex-grow">
                          <div className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                            {renderEditableNode('author-verifiedLabel', verifiedLabel, 'span', '')}
                          </div>
                          {renderEditableNode('author-name', article.author.name, 'h4', 'font-display font-semibold text-lg text-cyan-400')}
                          {renderEditableNode('author-role', article.author.role, 'div', 'text-xs text-zinc-400 font-sans')}
                          <div className="font-sans text-xs md:text-sm text-zinc-400 leading-relaxed">{renderEditableNode('author-bio', bio, 'p', '')}</div>
                          <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-1 text-[10px] sm:text-[11px] text-zinc-550 font-mono border-t border-white/5 mt-2 items-center">
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-cyan-400" /> {article.publishDate}</span>
                            <span className="text-zinc-700">•</span>
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-purple-400" /> {article.readTime}</span>
                            <span className="text-zinc-700">•</span>
                            <span>Trust: <span className="text-cyan-400">{renderEditableNode('author-trustScore', trustScore, 'span', '')}</span></span>
                            <span className="text-zinc-700">•</span>
                            <span>Credentials: <span className="text-purple-400">{renderEditableNode('author-credentials', credentials, 'span', '')}</span></span>
                          </div>
                        </div>
                      </div>
                    );
                  }
 
                  if (layout === 'centered') {
                    return (
                      <div className="p-8 border border-zinc-900 bg-zinc-950 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
                        {renderEditableNode('author-avatar', article.author.avatar, 'img', 'w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full object-cover shrink-0 ring-4 ring-purple-500/20')}
                        <div className="space-y-1">
                          <div className="font-mono text-[9px] bg-purple-950/40 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full inline-block uppercase tracking-wider mb-1">
                            {renderEditableNode('author-verifiedLabel', verifiedLabel, 'span', '')}
                          </div>
                          {renderEditableNode('author-name', article.author.name, 'h4', 'font-display font-bold text-xl text-white')}
                          {renderEditableNode('author-role', article.author.role, 'div', 'text-xs text-zinc-500 font-mono')}
                        </div>
                        <div className="max-w-xl font-sans text-xs md:text-sm text-zinc-400 leading-relaxed">{renderEditableNode('author-bio', bio, 'p', '')}</div>
                        <div className="pt-3 border-t border-white/5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] sm:text-xs font-mono text-zinc-500 w-full justify-center items-center">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-cyan-400" /> {article.publishDate}</span>
                          <span className="text-zinc-700">|</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-purple-400" /> {article.readTime}</span>
                          <span className="text-zinc-700">|</span>
                          <span>Trust Indicator: <span className="text-cyan-400">{renderEditableNode('author-trustScore', trustScore, 'span', '')}</span></span>
                          <span className="text-zinc-700">|</span>
                          <span>Credentials: <span className="text-purple-300">{renderEditableNode('author-credentials', credentials, 'span', '')}</span></span>
                        </div>
                      </div>
                    );
                  }
 
                  // Standard Layout (Default)
                  return (
                    <div className="p-6 border border-white/10 bg-[#111] rounded-2xl flex flex-col md:flex-row items-center md:items-start gap-6">
                      {renderEditableNode('author-avatar', article.author.avatar, 'img', 'w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full object-cover shrink-0 ring-4 ring-white/10')}
                      <div className="text-center md:text-left space-y-2 flex-grow">
                        <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest font-bold block">
                          {renderEditableNode('author-verifiedLabel', verifiedLabel, 'span', '')}
                        </span>
                        {renderEditableNode('author-name', article.author.name, 'h4', 'font-display font-semibold text-lg text-white')}
                        <div className="text-xs text-zinc-550">{renderEditableNode('author-role', article.author.role, 'div', '')}</div>
                        <div className="font-sans text-xs md:text-sm text-zinc-400 leading-relaxed">{renderEditableNode('author-bio', bio, 'p', '')}</div>
                        <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-1 text-zinc-500 text-[10px] sm:text-[11px] font-mono border-t border-white/5 mt-2 items-center">
                          <span className="flex items-center gap-1 text-zinc-400"><Calendar className="h-3 w-3 text-cyan-400" /> {article.publishDate}</span>
                          <span className="text-zinc-700">•</span>
                          <span className="flex items-center gap-1 text-zinc-400"><Clock className="h-3 w-3 text-purple-405" /> {article.readTime}</span>
                          <span className="text-zinc-700">•</span>
                          <span>Trust Score: <span className="text-cyan-400">{renderEditableNode('author-trustScore', trustScore, 'span', '')}</span></span>
                          <span className="text-zinc-700">•</span>
                          <span>Credentials: <span className="text-purple-400">{renderEditableNode('author-credentials', credentials, 'span', '')}</span></span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

              </div>
            </div>

            {/* Newsletter element */}
            <div className="mt-12 bg-gradient-to-tr from-purple-950/20 via-[#0c0c0c] to-cyan-950/20 border border-white/5 p-8 rounded-2xl text-center space-y-4">
              <span className="font-mono text-[10px] text-cyan-400 tracking-wider font-bold">MONITOR INTEL REGULARLY</span>
              <h3 className="font-display font-semibold text-xl text-white">Ready for more future forecasts?</h3>
              <p className="font-sans text-xs text-zinc-400 max-w-sm mx-auto leading-normal">
                Join 45,000+ engineers, web3 developers, and analysts subscribing to our premium weekly briefing. Zero slop. Only core signals.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2">
                <input
                  type="email"
                  placeholder="name@telemetry-mail.com"
                  className="w-full text-xs font-mono bg-[#111] rounded-lg border border-white/10 py-3 px-4 text-zinc-300 outline-none focus:border-cyan-400 placeholder-zinc-700 transition-colors"
                />
                <button className="whitespace-nowrap rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs px-5 py-3 transition-colors cursor-pointer">
                  Subscribe Signals
                </button>
              </div>
            </div>

          </article>

          {/* SIDEBAR ZONE */}
          <aside className="lg:col-span-4 space-y-10">
            
            {/* Related items */}
            {relatedArticles.length > 0 && (
              <div className="p-6 border border-white/5 bg-[#0c0c0c] rounded-2xl space-y-4">
                <h3 className="font-display font-semibold text-sm tracking-wider uppercase text-cyan-400 pb-2 border-b border-white/10 flex items-center justify-between">
                  <span>Related Intel</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                </h3>
                
                <div className="space-y-4">
                  {relatedArticles.map((art) => (
                    <Link
                      key={art.id}
                      href={getArticleLink(art)}
                      className="block group"
                    >
                      <div className="flex gap-3">
                        <img
                          src={art.thumbnail}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 rounded object-cover shrink-0 bg-[#1a1a1a]"
                        />
                        <div className="space-y-1">
                          <h4 className="font-display font-medium text-xs text-zinc-300 group-hover:text-cyan-400 transition-colors line-clamp-2 leading-tight">
                            {art.title}
                          </h4>
                          <div className="text-[10px] font-mono text-zinc-500">
                            {art.publishDate}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Trending Items sidebar */}
            {trendingArticles.length > 0 && (
              <div className="p-6 border border-white/5 bg-[#0c0c0c] rounded-2xl space-y-4">
                <h3 className="font-display font-semibold text-sm tracking-wider uppercase text-purple-400 pb-2 border-b border-white/10 flex items-center justify-between">
                  <span>Trending Signals</span>
                  <Flame className="h-3.5 w-3.5" />
                </h3>

                <div className="space-y-5">
                  {trendingArticles.map((art, index) => (
                    <Link
                      key={art.id}
                      href={getArticleLink(art)}
                      className="block group"
                    >
                      <div className="flex gap-4">
                        <span className="font-mono text-2xl font-bold text-zinc-700 group-hover:text-purple-400 transition-colors">
                          0{index + 1}
                        </span>
                        <div className="space-y-1">
                          <h4 className="font-display font-medium text-xs md:text-sm text-zinc-300 group-hover:text-white transition-colors leading-tight">
                            {art.title}
                          </h4>
                          <div className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
                            <span>{art.publishDate}</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

          </aside>

        </div>

      </div>

      {/* CUSTOM SHARE MODAL Fallback */}
      <AnimatePresence>
        {isShareModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" id="share-modal-overlay">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsShareModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              id="share-modal-backdrop"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl z-10 text-left"
              id="share-modal-dialog"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4" id="share-modal-header">
                <h3 className="font-display font-semibold text-base text-white" id="share-modal-title">Share Forecast</h3>
                <button
                  onClick={() => setIsShareModalOpen(false)}
                  className="rounded-full p-1 text-zinc-400 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
                  id="share-modal-close-button"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Share Options Grid */}
              <div className="space-y-2 text-zinc-100" id="share-modal-options-list">
                {/* Whatsapp */}
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${article.title} - ${window.location.href}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsShareModalOpen(false)}
                  className="flex items-center gap-3 w-full p-3 rounded-lg border border-white/5 bg-zinc-900/40 text-zinc-300 hover:bg-white/5 hover:text-white hover:border-emerald-500/20 transition-all text-sm group font-sans"
                  id="share-option-whatsapp"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <span className="font-medium flex-grow">WhatsApp</span>
                </a>

                {/* Telegram */}
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(article.title)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsShareModalOpen(false)}
                  className="flex items-center gap-3 w-full p-3 rounded-lg border border-white/5 bg-zinc-900/40 text-zinc-300 hover:bg-white/5 hover:text-white hover:border-sky-500/20 transition-all text-sm group font-sans"
                  id="share-option-telegram"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded bg-sky-500/10 text-sky-400 group-hover:scale-110 transition-transform">
                    <Send className="h-4 w-4" />
                  </div>
                  <span className="font-medium flex-grow">Telegram</span>
                </a>

                {/* Facebook */}
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsShareModalOpen(false)}
                  className="flex items-center gap-3 w-full p-3 rounded-lg border border-white/5 bg-zinc-900/40 text-zinc-300 hover:bg-white/5 hover:text-white hover:border-blue-500/20 transition-all text-sm group font-sans"
                  id="share-option-facebook"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                    <Facebook className="h-4 w-4" />
                  </div>
                  <span className="font-medium flex-grow">Facebook</span>
                </a>

                {/* X (Twitter) */}
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setIsShareModalOpen(false)}
                  className="flex items-center gap-3 w-full p-3 rounded-lg border border-white/5 bg-zinc-900/40 text-zinc-300 hover:bg-white/5 hover:text-white hover:border-white/10 transition-all text-sm group font-sans"
                  id="share-option-twitter"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded bg-white/10 text-zinc-100 group-hover:scale-110 transition-transform">
                    <Twitter className="h-4 w-4" />
                  </div>
                  <span className="font-medium flex-grow">X (Twitter)</span>
                </a>

                {/* Copy Link inside popup */}
                <button
                  onClick={() => {
                    handleCopyLink();
                    setIsShareModalOpen(false);
                  }}
                  className="flex items-center gap-3 w-full p-3 rounded-lg border border-white/5 bg-zinc-900/40 text-zinc-300 hover:bg-white/5 hover:text-white hover:border-cyan-500/20 transition-all text-sm group text-left cursor-pointer font-sans"
                  id="share-option-copylink"
                >
                  <div className="flex items-center justify-center h-8 w-8 rounded bg-cyan-500/10 text-cyan-400 group-hover:scale-110 transition-transform">
                    <Copy className="h-4 w-4" />
                  </div>
                  <span className="font-medium flex-grow text-zinc-300 group-hover:text-white transition-colors">Copy link address</span>
                </button>
              </div>

              {/* Footer */}
              <div className="mt-5 pt-4 border-t border-white/5 flex flex-col gap-1.5" id="share-modal-footer">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block" id="share-link-meta-label">Current Signal URL</span>
                <div className="flex items-center gap-1.5 bg-black/60 border border-white/5 p-2 rounded-lg text-[11px] text-zinc-400 font-mono overflow-hidden select-all whitespace-nowrap" id="share-link-display-container">
                  <span className="truncate flex-grow" id="share-link-text">{window.location.href}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
