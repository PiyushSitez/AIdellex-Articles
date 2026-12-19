import React from 'react';
import { motion } from 'motion/react';
import { Link } from './Link';
import { ChevronRight } from 'lucide-react';
import { Article } from '../types';
import { getArticleLink } from '../categories';
import { getArticleHeadingFontCss } from '../lib/articleEngine';
import { getResponsiveImageProps, handleResponsiveImageError } from '../lib/imageOptimizer';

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
  // Uniform clean light/dark card surfaces matching original theme
  const cardBg = 'bg-[#E8F0FE] hover:bg-[#DCE7FC] dark:bg-[#111826] dark:hover:bg-[#162033]';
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
    <div className={`flex flex-col h-full ${cardBg} rounded-[26px] p-2 overflow-hidden group transition-colors duration-300 ${isEditMode ? '' : 'cursor-pointer'}`}>
      {/* 16:9 Thumbnail with minimal gap to outer card border */}
      <div 
        onClick={(e) => handleElementClick('thumbnail', e)}
        className={`relative aspect-video overflow-hidden w-full rounded-[20px] bg-black/5 dark:bg-black/30 ${editableStyle('thumbnail')}`}
      >
        <img
          {...getResponsiveImageProps(article.thumbnail, 'card')}
          alt={article.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => handleResponsiveImageError(e, article.thumbnail)}
          className="w-full h-full object-cover"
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
          <div className={`flex flex-col lg:flex-row ${cardBg} rounded-[26px] overflow-hidden group transition-colors duration-300 h-full p-2 lg:items-stretch ${isEditMode ? '' : 'cursor-pointer'}`}>
            {/* Left / Top Side: 16:9 Thumbnail matching standard card geometry */}
            <div 
              onClick={(e) => handleElementClick('thumbnail', e)}
              className={`relative w-full lg:w-[44%] aspect-video rounded-[20px] overflow-hidden bg-black/5 dark:bg-black/30 shrink-0 ${editableStyle('thumbnail')}`}
            >
              <img
                {...getResponsiveImageProps(article.thumbnail, 'card-horizontal')}
                alt={article.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => handleResponsiveImageError(e, article.thumbnail)}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right / Bottom Side: Exact same Title, Summary, Spacing & Footer as standard iPhone 18 card */}
            <div className="flex flex-col flex-grow px-3 pt-4 pb-2.5 lg:px-5 lg:py-3.5 justify-between text-left w-full">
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
