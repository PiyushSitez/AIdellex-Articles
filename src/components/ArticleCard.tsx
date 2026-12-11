import React from 'react';
import { motion } from 'motion/react';
import { Link } from './Link';
import { ChevronRight } from 'lucide-react';
import { Article } from '../types';
import { getArticleLink } from '../categories';
import { getArticleHeadingFontCss } from '../lib/articleEngine';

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
  // Borderless Google Store reference card surfaces (soft pastel in Light mode, rich dark-tinted surfaces in Dark mode)
  const getCardSurfacePalette = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'ai':
      case 'ai_careers':
        return {
          cardBg: 'bg-[#F3E8FD] hover:bg-[#EAD8FA] dark:bg-[#181324] dark:hover:bg-[#201930]',
          badge: 'bg-[#E8D0FB] text-[#4A148C] dark:bg-[#2B2042] dark:text-[#E9D5FF]'
        };
      case 'earning':
      case 'genz_earning':
      case 'online_income':
      case 'crypto':
        return {
          cardBg: 'bg-[#FEF7E0] hover:bg-[#FCEFC7] dark:bg-[#1D1911] dark:hover:bg-[#262015]',
          badge: 'bg-[#FEEFC3] text-[#7A4F01] dark:bg-[#332A16] dark:text-[#FDE68A]'
        };
      case 'tech':
      case 'smart-phones':
      case 'digital_gold':
      case 'investment':
        return {
          cardBg: 'bg-[#E8F0FE] hover:bg-[#DCE7FC] dark:bg-[#111826] dark:hover:bg-[#162033]',
          badge: 'bg-[#D2E3FC] text-[#174EA6] dark:bg-[#1D2D47] dark:text-[#93C5FD]'
        };
      case 'business':
      case 'business_2026':
      case 'startup_world':
      case 'economics':
      case 'india_education':
        return {
          cardBg: 'bg-[#E8F5E9] hover:bg-[#DCF0DF] dark:bg-[#111C16] dark:hover:bg-[#16251D]',
          badge: 'bg-[#C8E6C9] text-[#1B5E20] dark:bg-[#1A3123] dark:text-[#A7F3D0]'
        };
      default:
        return {
          cardBg: 'bg-[#F4F6F9] hover:bg-[#E9EEF6] dark:bg-[#13151C] dark:hover:bg-[#1A1D27]',
          badge: 'bg-[#D2E3FC] text-[#174EA6] dark:bg-[#1D2D47] dark:text-[#93C5FD]'
        };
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
    return mapping[cat.toLowerCase()] || cat.replace(/_/g, ' ').replace(/-/g, ' ');
  };

  const formattedCategory = formatCategoryName(article.category);

  const getSubtypeLabel = (pt: string | undefined) => {
    if (!pt) return null;
    const clean = pt.toLowerCase().trim();
    if (clean === 'smart-phone' || clean === 'smart - phone' || clean === 'smartphone' || clean === 'mobile') return 'Mobile';
    if (clean === 'laptop') return 'Laptop';
    if (clean === 'tablet') return 'Tablet';
    if (clean === 'led') return 'LED';
    if (clean === 'tech') return 'Tech';
    if (clean === 'ar') return 'AR';
    return pt;
  };

  const displayCategory = article.category === 'smart-phones' && article.productType 
    ? getSubtypeLabel(article.productType) 
    : formattedCategory;

  const palette = getCardSurfacePalette(article.category);
  const titleFontFamily = getArticleHeadingFontCss(article);

  const handleElementClick = (field: 'title' | 'summary' | 'thumbnail', e: React.MouseEvent) => {
    if (isEditMode && onSelectElement) {
      e.preventDefault();
      e.stopPropagation();
      onSelectElement(`article-${field}-${article.id}`);
    }
  };

  const handleLinkClick = () => {};

  const isSel = (field: 'title' | 'summary' | 'thumbnail') => {
    return activeElementId === `article-${field}-${article.id}`;
  };

  const editableStyle = (field: 'title' | 'summary' | 'thumbnail') => {
    if (!isEditMode) return '';
    const activeClass = isSel(field) ? 'ring-2 ring-blue-600 bg-blue-500/10' : 'hover:ring-2 hover:ring-dashed hover:ring-blue-500';
    return `cursor-pointer transition-all ${activeClass}`;
  };

  const cardContent = (
    <div className={`flex flex-col h-full ${palette.cardBg} rounded-[26px] p-2 overflow-hidden group transition-colors duration-300 ${isEditMode ? '' : 'cursor-pointer'}`}>
      {/* 16:9 Thumbnail with minimal gap to outer card border */}
      <div 
        onClick={(e) => handleElementClick('thumbnail', e)}
        className={`relative aspect-video overflow-hidden w-full rounded-[20px] bg-black/5 dark:bg-black/30 ${editableStyle('thumbnail')}`}
      >
        <img
          src={article.thumbnail}
          alt={article.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      {/* Content wrapper: Title -> Subtitle -> Date & Read article */}
      <div className="flex flex-col flex-grow px-3 pt-4 pb-2.5 justify-between text-left">
        <div className="space-y-2">
          <h3 
            onClick={(e) => handleElementClick('title', e)} 
            className={`font-display font-bold text-lg md:text-xl text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors line-clamp-2 leading-snug rounded ${editableStyle('title')}`}
            style={titleFontFamily ? { fontFamily: titleFontFamily } : undefined}
          >
            {article.title}
          </h3>

          <p 
            onClick={(e) => handleElementClick('summary', e)}
            className={`font-sans text-sm text-[#3C4043] dark:text-zinc-300 line-clamp-2 leading-relaxed rounded transition-colors ${editableStyle('summary')}`}
          >
            {article.summary}
          </p>
        </div>

        {/* Date + Read article link */}
        <div className="pt-4 mt-auto flex items-center justify-between gap-2">
          <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
            {article.publishDate}
          </span>

          <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1967D2] dark:text-[#8AB4F8] group-hover:underline">
            <span>Read article</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </div>
  );

  if (isHorizontal) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.35 }}
        className="h-full"
      >
        <Link href={isEditMode ? '#' : getArticleLink(article)} onClick={handleLinkClick} className="block h-full">
          <div className={`flex flex-col lg:flex-row ${palette.cardBg} rounded-[28px] overflow-hidden group transition-colors duration-300 h-full p-4 lg:p-6 gap-6 items-center`}>
            {/* Left / Top Side: Image */}
            <div 
              onClick={(e) => handleElementClick('thumbnail', e)}
              className={`relative w-full lg:w-[44%] aspect-[16/10] rounded-2xl overflow-hidden bg-black/5 dark:bg-black/30 shrink-0 ${editableStyle('thumbnail')}`}
            >
              <img
                src={article.thumbnail}
                alt={article.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>

            {/* Right Side: Content */}
            <div className="flex flex-col justify-between py-2 lg:px-2 flex-grow text-left w-full">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium font-sans transition-colors duration-300 ${palette.badge}`}>
                    {displayCategory}
                  </span>
                </div>

                <h3 
                  onClick={(e) => handleElementClick('title', e)}
                  className={`font-display font-bold text-2xl lg:text-3xl text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors leading-tight rounded ${editableStyle('title')}`}
                  style={titleFontFamily ? { fontFamily: titleFontFamily } : undefined}
                >
                  {article.title}
                </h3>

                <p 
                  onClick={(e) => handleElementClick('summary', e)}
                  className={`font-sans text-sm sm:text-base text-[#3C4043] dark:text-zinc-300 leading-relaxed line-clamp-3 rounded transition-colors ${editableStyle('summary')}`}
                >
                  {article.summary}
                </p>
              </div>

              <div className="mt-6 pt-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1967D2] dark:text-[#8AB4F8] group-hover:underline">
                  <span>Read Full Story</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>

                <span className="text-xs font-sans text-[#5F6368] dark:text-zinc-400">
                  {article.publishDate}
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
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35 }}
      className="h-full"
    >
      <Link href={isEditMode ? '#' : getArticleLink(article)} onClick={handleLinkClick} className="block h-full">
        {cardContent}
      </Link>
    </motion.div>
  );
}
