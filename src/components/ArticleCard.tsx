import React from 'react';
import { motion } from 'motion/react';
import { Link } from './Link';
import { ArrowRight, Calendar, Clock, Eye } from 'lucide-react';
import { Article } from '../types';
import { getCategorySlug, getArticleLink } from '../categories';

interface ArticleCardProps {
  article: Article;
  isHorizontal?: boolean;
  key?: React.Key;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
}

export function ArticleCard({ 
  article, 
  isHorizontal = false,
  isEditMode = false,
  activeElementId = null,
  onSelectElement
}: ArticleCardProps) {
  // Translate category into stylized tag colors
  const getCategoryStyles = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'ai':
      case 'ai_careers':
        return 'bg-purple-500/10 text-purple-300 border border-purple-500/15';
      case 'earning':
      case 'genz_earning':
      case 'online_income':
      case 'crypto':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/15';
      case 'tech':
      case 'digital_gold':
      case 'investment':
        return 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/15';
      case 'business':
      case 'business_2026':
      case 'startup_world':
      case 'economics':
        return 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/15';
      case 'india_education':
      case 'apps':
      case 'tips':
      default:
        return 'bg-rose-500/10 text-rose-300 border border-rose-500/15';
    }
  };

  const formatCategoryName = (cat: string) => {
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

  const formattedCategory = formatCategoryName(article.category);

  const getSubtypeLabel = (pt: string | undefined) => {
    if (!pt) return null;
    const clean = pt.toLowerCase().trim();
    if (clean === 'smart-phone' || clean === 'smart - phone' || clean === 'smartphone' || clean === 'mobile') return 'MOBILE';
    if (clean === 'laptop') return 'LAPTOP';
    if (clean === 'tablet') return 'TABLET';
    if (clean === 'led') return 'LED';
    if (clean === 'tech') return 'TECH';
    if (clean === 'ar') return 'AR';
    return pt.toUpperCase();
  };

  const displayCategory = article.category === 'smart-phones' && article.productType 
    ? getSubtypeLabel(article.productType) 
    : formattedCategory;

  const handleElementClick = (field: 'title' | 'summary' | 'thumbnail', e: React.MouseEvent) => {
    if (isEditMode && onSelectElement) {
      e.preventDefault();
      e.stopPropagation();
      onSelectElement(`article-${field}-${article.id}`);
    }
  };

  const handleLinkClick = () => {
    // Compat signature for Link component
  };

  const isSel = (field: 'title' | 'summary' | 'thumbnail') => {
    return activeElementId === `article-${field}-${article.id}`;
  };

  const editableStyle = (field: 'title' | 'summary' | 'thumbnail') => {
    if (!isEditMode) return '';
    const activeClass = isSel(field) ? 'ring-2 ring-cyan-500 bg-cyan-500/5' : 'hover:ring-2 hover:ring-dashed hover:ring-cyan-400';
    return `cursor-pointer transition-all ${activeClass}`;
  };

  const cardContent = (
    <div className={`flex flex-col h-full bg-[#0a0a0d] border border-white/5 rounded-2xl overflow-hidden group hover:border-cyan-500/35 transition-all duration-300 hover:shadow-[0_0_20px_rgba(6,182,212,0.06)] ${isEditMode ? '' : 'cursor-pointer'}`}>
      {/* Thumbnail Container */}
      <div 
        onClick={(e) => handleElementClick('thumbnail', e)}
        className={`relative aspect-square overflow-hidden w-full bg-[#111] border-b border-white/5 ${editableStyle('thumbnail')}`}
      >
        <img
          src={article.thumbnail}
          alt={article.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full aspect-square object-cover transition-transform duration-500 group-hover:scale-[1.025]"
        />
        {/* Glow tint top */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      </div>

      {/* Content wrapper */}
      <div className="flex flex-col flex-grow p-5 md:p-6 justify-between">
        <div className="space-y-4">
          {/* Badge row - exactly like user prompt's request (badge on left, NO share button) */}
          <div className="flex items-center justify-between">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono shadow-sm ${getCategoryStyles(article.category)}`}>
              {displayCategory}
            </span>
          </div>

          {/* Title - exactly like user's request */}
          <h3 
            onClick={(e) => handleElementClick('title', e)} 
            className={`font-display font-bold text-base md:text-lg text-white group-hover:text-cyan-400 transition-colors line-clamp-2 leading-relaxed p-0.5 rounded ${editableStyle('title')}`}
          >
            {article.title}
          </h3>

          {/* Description/Summary */}
          <p 
            onClick={(e) => handleElementClick('summary', e)}
            className={`font-sans text-xs md:text-sm text-zinc-400 line-clamp-2 leading-relaxed p-0.5 rounded ${editableStyle('summary')}`}
          >
            {article.summary}
          </p>
        </div>

        {/* Read Full Story -> & Date on right */}
        <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 group-hover:text-cyan-400 transition-colors group-hover:underline">
            <span>Read Full Story</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>

          <span className="text-[10px] font-mono text-zinc-500">
            {article.publishDate}, 08:30 AM
          </span>
        </div>
      </div>
    </div>
  );

  if (isHorizontal) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }}
        className="h-full"
      >
        <Link href={isEditMode ? '#' : getArticleLink(article)} onClick={handleLinkClick} className="block h-full">
          <div className="flex flex-col lg:flex-row bg-[#0a0a0d] border border-white/5 rounded-2xl overflow-hidden group hover:border-purple-500/35 transition-all duration-300 hover:shadow-[0_0_20px_rgba(168,85,247,0.06)] h-full">
            {/* Left / Top Side: Image */}
            <div 
              onClick={(e) => handleElementClick('thumbnail', e)}
              className={`relative w-full lg:w-[42%] aspect-square overflow-hidden bg-[#111] ${editableStyle('thumbnail')}`}
            >
              <img
                src={article.thumbnail}
                alt={article.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full aspect-square object-cover transition-transform duration-500 group-hover:scale-[1.025]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-transparent to-black/30" />
            </div>

            {/* Right Side: Content */}
            <div className="flex flex-col justify-between p-6 lg:p-8 flex-grow">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono shadow-sm ${getCategoryStyles(article.category)}`}>
                    {displayCategory}
                  </span>
                </div>

                <h3 
                  onClick={(e) => handleElementClick('title', e)}
                  className={`font-display font-bold text-xl lg:text-2xl text-white group-hover:text-purple-400 transition-colors leading-tight p-0.5 rounded ${editableStyle('title')}`}
                >
                  {article.title}
                </h3>

                <p 
                  onClick={(e) => handleElementClick('summary', e)}
                  className={`font-sans text-sm text-zinc-400 leading-relaxed line-clamp-3 p-0.5 rounded ${editableStyle('summary')}`}
                >
                  {article.summary}
                </p>
              </div>

              <div className="mt-8 pt-5 border-t border-white/5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 group-hover:text-purple-400 transition-colors group-hover:underline">
                  <span>Read Full Story</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>

                <span className="text-[10px] font-mono text-zinc-500">
                  {article.publishDate}, 10:14 AM
                </span>
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }}
      className="h-full"
    >
      <Link href={isEditMode ? '#' : getArticleLink(article)} onClick={handleLinkClick} className="block h-full">
        {cardContent}
      </Link>
    </motion.div>
  );
}
