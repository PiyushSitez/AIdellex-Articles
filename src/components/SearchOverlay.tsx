import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { Search, X, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { Article } from '../types';
import { Link } from './Link';
import { getArticleLink, getArticleBrand } from '../categories';
import { getArticleHeadingFontCss } from '../lib/articleEngine';
import { getResponsiveImageProps, handleResponsiveImageError } from '../lib/imageOptimizer';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  articles: Article[];
  initialQuery?: string;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were',
  'to', 'for', 'of', 'in', 'on', 'at', 'with', 'by', 'from',
  'this', 'that', 'these', 'those', 'it', 'its', 'they', 'them',
  'their', 'our', 'your', 'my'
]);

const ADULT_REGEX =
  /\b(sex|sexx|sxx|nude|naked|porn|porno|pornography|adult|sexy|xxx|pussy|dick|cock|boob|boobs|ass|vulgar|erotic|sensual|clit|clitoris|penis|vagina|orgasm|masturbate|masturbation|blowjob|handjob|cuckold|threesome|gangbang|hentai|striptease|playboy|playgirl|escort|bitch|fuck|fucking|fucker|bastard|slut|whore|milf|condom|muth|chut|lund|gaand|gand|bhosda|bhosadi|bhosdike|saala|harami|madarchod|behenchod|bhenchod|chutiya)\b|p\*rn|s\*x|n\*de|f\*ck/i;

const CARD_TRANSITION = {
  layout: {
    type: 'spring' as const,
    stiffness: 340,
    damping: 32,
    mass: 0.85,
  },
  opacity: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
  scale: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
  y: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
};

const CARD_EXIT = {
  opacity: 0,
  scale: 0.91,
  y: -6,
  zIndex: 0,
  transition: {
    duration: 0.22,
    ease: [0.4, 0, 0.2, 1] as const,
  },
};

const SearchArticleCard = React.memo(function SearchArticleCard({
  article,
  eager,
  onSelect,
}: {
  article: Article;
  eager: boolean;
  onSelect: () => void;
}) {
  const headingFont = getArticleHeadingFontCss(article);

  return (
    <Link
      href={getArticleLink(article)}
      onClick={onSelect}
      className="block group h-full"
    >
      <div className="flex flex-col h-full rounded-2xl border-0 bg-white hover:bg-[#EAEFF7] dark:bg-[#0E0F13] dark:hover:bg-[#1E2027] p-2.5 transition-colors duration-200">
        {/* Top 16:9 Thumbnail Image */}
        <div className="aspect-video w-full overflow-hidden rounded-xl bg-black/10 dark:bg-black/40">
          <img
            {...getResponsiveImageProps(article.thumbnail, 'search-card')}
            alt={article.title}
            loading={eager ? 'eager' : 'lazy'}
            onError={(e) => handleResponsiveImageError(e, article.thumbnail)}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </div>

        {/* Bottom Title, Read Time & Date */}
        <div className="flex flex-col flex-grow px-1.5 pt-3 pb-1 justify-between text-left gap-3">
          <h4
            className="font-display font-bold text-[15px] sm:text-base text-[#1F1F1F] dark:text-white group-hover:text-[#1967D2] dark:group-hover:text-[#8AB4F8] transition-colors line-clamp-2 leading-snug"
            style={headingFont ? { fontFamily: headingFont } : undefined}
          >
            {article.title}
          </h4>

          <div className="flex items-center justify-between gap-2 text-xs font-sans text-[#5F6368] dark:text-zinc-400 mt-auto">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{article.readTime}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{article.publishDate}</span>
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
});

export function SearchOverlay({ isOpen, onClose, articles, initialQuery = '' }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsScrollRef = useRef<HTMLDivElement>(null);

  // Focus input automatically when overlay opens
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 160);
      document.body.style.overflow = 'hidden';
      setQuery(initialQuery);
      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = '';
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, initialQuery]);

  // Smoothly reset results scroll to top only when scrolled down and query changes
  useEffect(() => {
    const el = resultsScrollRef.current;
    if (el && el.scrollTop > 0) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [query]);

  // Handle ESC key silently in background
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Content safety filter
  const hasAdultWords = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase();
    if (trimmedQuery === '') return false;
    return ADULT_REGEX.test(trimmedQuery);
  }, [query]);

  const playSafetyAlertSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;
      const duration = 0.4;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      osc1.frequency.exponentialRampToValueAtTime(329.63, now + duration);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      const delayOffset = 0.08;
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(783.99, now + delayOffset);
      osc2.frequency.exponentialRampToValueAtTime(523.25, now + duration);
      gain2.gain.setValueAtTime(0.0, now);
      gain2.gain.setValueAtTime(0.18, now + delayOffset);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.start(now + delayOffset);
      osc2.stop(now + duration + 0.05);
    } catch {
      // Ignore audio permission blocks
    }
  };

  const lastWasAdult = useRef(false);
  useEffect(() => {
    if (hasAdultWords && !lastWasAdult.current) {
      playSafetyAlertSound();
    }
    lastWasAdult.current = hasAdultWords;
  }, [hasAdultWords]);

  // Pre-index article searchable text once when articles change so keystroke ranking stays <1ms
  const indexedArticles = useMemo(() => {
    return articles.map((art) => {
      const articleBrand = getArticleBrand(art).toLowerCase();
      const highlightsText = (art.highlights || []).join(' ').toLowerCase();
      const cleanContent = (art.content || '').replace(/<[^>]*>/g, ' ').toLowerCase();
      const titleLower = (art.title || '').toLowerCase();
      const summaryLower = (art.summary || '').toLowerCase();
      const keywordsLower = (art.seoKeywords || '').toLowerCase();
      const categoryLower = (art.category || '').toLowerCase();
      const productTypeLower = (art.productType || '').toLowerCase();
      const fullText = `${titleLower} ${summaryLower} ${cleanContent} ${keywordsLower} ${categoryLower} ${highlightsText} ${productTypeLower} ${articleBrand}`;

      return {
        article: art,
        articleBrand,
        highlightsText,
        cleanContent,
        titleLower,
        summaryLower,
        keywordsLower,
        categoryLower,
        fullText,
      };
    });
  }, [articles]);

  const filteredArticles = useMemo(() => {
    if (hasAdultWords) return [];
    const trimmedQuery = query.trim();
    if (trimmedQuery === '') return articles;

    const queryLower = trimmedQuery.toLowerCase();
    const queryWords = queryLower
      .split(/[\s,._/#-]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);
    const finalTokens =
      queryWords.length > 0
        ? queryWords
        : queryLower
            .split(/\s+/)
            .map((w) => w.trim())
            .filter((w) => w.length > 0);

    const importantTokens = finalTokens.filter((token) => !STOP_WORDS.has(token));
    const searchTokens = importantTokens.length > 0 ? importantTokens : finalTokens;

    const scored = indexedArticles.map((entry) => {
      let score = 0;
      let matchedCount = 0;

      for (let i = 0; i < searchTokens.length; i++) {
        const token = searchTokens[i];
        let tokenMatched = false;
        if (entry.titleLower.includes(token)) {
          score += 200;
          tokenMatched = true;
        }
        if (entry.articleBrand.includes(token)) {
          score += 150;
          tokenMatched = true;
        }
        if (entry.categoryLower.includes(token)) {
          score += 100;
          tokenMatched = true;
        }
        if (entry.keywordsLower.includes(token)) {
          score += 80;
          tokenMatched = true;
        }
        if (entry.summaryLower.includes(token)) {
          score += 50;
          tokenMatched = true;
        }
        if (entry.cleanContent.includes(token)) {
          score += 20;
          tokenMatched = true;
        }
        if (entry.highlightsText.includes(token)) {
          score += 30;
          tokenMatched = true;
        }
        if (tokenMatched) matchedCount++;
      }

      if (queryLower.length > 3 && entry.fullText.includes(queryLower)) {
        score += 300;
        if (entry.titleLower.includes(queryLower)) {
          score += 200;
        }
      }

      const isMatch = matchedCount >= 1;
      if (isMatch) {
        score += matchedCount * 120;
      }

      return { article: entry.article, isMatch, score };
    });

    return scored
      .filter((item) => item.isMatch && item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.article);
  }, [articles, indexedArticles, query, hasAdultWords]);

  const isSearching = query.trim().length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className={`fixed inset-0 z-55 flex flex-col items-center justify-start px-3 sm:px-6 pt-14 sm:pt-20 pb-6 backdrop-blur-md overflow-hidden transition-colors duration-300 ${
            hasAdultWords ? 'bg-[#120202]/92' : 'bg-black/75'
          }`}
        >
          {/* Transparent Close X Icon (no border, no background, no ESC text) */}
          <button
            id="close-search-btn"
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 p-1.5 bg-transparent border-0 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Clean Borderless Grey Search Panel (No Glow, Wider on Desktop for 2-Column Grid) */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[#F3F4F6] dark:bg-[#17181C] border-0 rounded-[28px] p-4 sm:p-6 md:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] relative z-10 flex flex-col max-h-[82vh] will-change-[transform,opacity]"
          >
            {/* Large Search Input Box */}
            <div className="relative shrink-0">
              <Search
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 left-5 h-5 w-5 sm:h-6 sm:w-6 transition-colors duration-200 ${
                  hasAdultWords
                    ? 'text-red-500'
                    : 'text-[#5F6368] dark:text-zinc-400'
                }`}
              />
              <input
                id="search-input-field"
                ref={inputRef}
                type="text"
                placeholder="Search Aidellex Tech"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-2xl border-0 bg-white dark:bg-[#0D0E12] py-4 sm:py-5 pl-13 sm:pl-15 pr-12 text-base sm:text-lg font-sans text-[#1F1F1F] dark:text-white placeholder:text-[#70757A] dark:placeholder:text-zinc-500 outline-none transition-colors duration-200"
              />
              {isSearching && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 -translate-y-1/2 right-4 p-1 bg-transparent border-0 text-[#5F6368] hover:text-[#1F1F1F] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Articles / Search Results Area */}
            <motion.div
              ref={resultsScrollRef}
              layoutScroll
              className="mt-5 sm:mt-6 overflow-y-auto overflow-x-hidden pr-1 flex-1 min-h-0"
            >
              {hasAdultWords ? (
                <motion.div
                  key="safety-warning"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="py-12 px-6 text-center space-y-3 bg-red-500/10 rounded-2xl"
                >
                  <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/15 text-red-400">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div className="font-display font-bold text-base text-[#1F1F1F] dark:text-red-200">
                    Content Safety Standard
                  </div>
                  <p className="font-sans text-xs sm:text-sm text-[#5F6368] dark:text-zinc-400 leading-relaxed max-w-md mx-auto">
                    Aidellex is a technology publication workspace. Please search using clean tech keywords.
                  </p>
                </motion.div>
              ) : (
                <LayoutGroup id="search-results-grid">
                  <div className="relative grid grid-cols-1 md:grid-cols-2 gap-4">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredArticles.map((article, index) => (
                        <motion.div
                          key={article.id}
                          layout="position"
                          initial={{ opacity: 0, y: 20, scale: 0.96, zIndex: 2 }}
                          animate={{ opacity: 1, y: 0, scale: 1, zIndex: 2 }}
                          exit={CARD_EXIT}
                          transition={CARD_TRANSITION}
                          className="relative h-full will-change-[transform,opacity]"
                        >
                          <SearchArticleCard
                            article={article}
                            eager={index < 6}
                            onSelect={onClose}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  <AnimatePresence>
                    {filteredArticles.length === 0 && (
                      <motion.div
                        key="no-results"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="py-12 text-center space-y-2"
                      >
                        <AlertTriangle className="h-7 w-7 text-amber-500/80 mx-auto" />
                        <div className="font-display font-bold text-sm text-[#1F1F1F] dark:text-zinc-200">
                          No articles found
                        </div>
                        <p className="font-sans text-xs text-[#5F6368] dark:text-zinc-400 max-w-xs mx-auto">
                          Try searching with another product name, brand, or keyword.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </LayoutGroup>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
