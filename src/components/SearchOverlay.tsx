import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, Calendar, Clock, Eye, AlertTriangle } from 'lucide-react';
import { Article } from '../types';
import { Link } from './Link';
import { getCategorySlug, getArticleLink, getArticleBrand } from '../categories';
import { getArticleHeadingFontCss } from '../lib/articleEngine';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  articles: Article[];
  initialQuery?: string;
}

export function SearchOverlay({ isOpen, onClose, articles, initialQuery = '' }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input automatically when overlay opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      document.body.style.overflow = 'hidden';
      setQuery(initialQuery);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, initialQuery]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Clean and filter search results
  const hasAdultWords = (() => {
    const trimmedQuery = query.trim().toLowerCase();
    if (trimmedQuery === '') return false;

    // Comprehensive list of standard English adult keywords, common Hinglish slang, and special-character obfuscations (e.g. p*rn, s*x)
    const adultRegex = /\b(sex|sexx|sxx|nude|naked|porn|porno|pornography|adult|sexy|xxx|pussy|dick|cock|boob|boobs|ass|vulgar|erotic|sensual|clit|clitoris|penis|vagina|orgasm|masturbate|masturbation|blowjob|handjob|cuckold|threesome|gangbang|hentai|striptease|playboy|playgirl|escort|bitch|fuck|fucking|fucker|bastard|slut|whore|milf|condom|muth|chut|lund|gaand|gand|bhosda|bhosadi|bhosdike|saala|harami|madarchod|behenchod|bhenchod|chutiya)\b|p\*rn|s\*x|n\*de|f\*ck/i;
    return adultRegex.test(trimmedQuery);
  })();

  // Synthesis engine for clean futuristic alarm/alert chime sound
  const playSafetyAlertSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      // Ensure the audio context is active (browsers often suspend new contexts)
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const duration = 0.4; // Sweet short duration

      // Primary Wave: Clear warm ambient chime base
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now); // C5: Clean, sweet fundamental frequency
      osc1.frequency.exponentialRampToValueAtTime(329.63, now + duration); // E5 slide down
      gain1.gain.setValueAtTime(0.25, now); // Comfortable balanced volume
      gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      // Secondary Wave: Delicate delayed digital harmonic pop
      const delayOffset = 0.08;
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(783.99, now + delayOffset); // G5 note: creates a Major chord harmony
      osc2.frequency.exponentialRampToValueAtTime(523.25, now + duration);
      gain2.gain.setValueAtTime(0.0, now);
      gain2.gain.setValueAtTime(0.18, now + delayOffset); // Muted companion-tone volume
      gain2.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      // Start frequencies in-sync
      osc1.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.start(now + delayOffset);
      osc2.stop(now + duration + 0.05);
    } catch (e) {
      console.warn("Audio Context playback prevented by client permissions:", e);
    }
  };

  // Trigger sound alert on active content safety breach transition
  const lastWasAdult = useRef(false);
  useEffect(() => {
    if (hasAdultWords && !lastWasAdult.current) {
      playSafetyAlertSound();
    }
    lastWasAdult.current = hasAdultWords;
  }, [hasAdultWords]);

  const filteredArticles = (() => {
    if (hasAdultWords) return [];
    const trimmedQuery = query.trim();
    if (trimmedQuery === '') return [];

    const queryLower = trimmedQuery.toLowerCase();
    
    // Split the query into individual words/tokens, filtering out empty elements
    const queryWords = queryLower.split(/[\s,._/#-]+/).map(w => w.trim()).filter(w => w.length >= 2);
    
    // If query words array is empty because the user typed only short terms, use the raw query tokens
    const finalTokens = queryWords.length > 0 
      ? queryWords 
      : queryLower.split(/\s+/).map(w => w.trim()).filter(w => w.length > 0);

    // Common stop words to reduce false positive noise for multi-word queries
    const STOP_WORDS = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 
      'to', 'for', 'of', 'in', 'on', 'at', 'with', 'by', 'from', 
      'this', 'that', 'these', 'those', 'it', 'its', 'they', 'them', 
      'their', 'our', 'your', 'my'
    ]);

    // Exclude stop words if there are other, more specific search tokens in the query
    const importantTokens = finalTokens.filter(token => !STOP_WORDS.has(token));
    const searchTokens = importantTokens.length > 0 ? importantTokens : finalTokens;

    // Map each article with a score, filter matches, and sort by relevance
    const scored = articles.map(art => {
      const articleBrand = getArticleBrand(art).toLowerCase();
      const highlightsText = (art.highlights || []).join(' ').toLowerCase();
      const cleanContent = (art.content || '').replace(/<[^>]*>/g, ' ').toLowerCase();

      // Substrings to score separately
      const titleLower = (art.title || '').toLowerCase();
      const summaryLower = (art.summary || '').toLowerCase();
      const keywordsLower = (art.seoKeywords || '').toLowerCase();
      const categoryLower = (art.category || '').toLowerCase();
      const productTypeLower = (art.productType || '').toLowerCase();

      // Combine all searchable strings into one large block of lowercase text for easy matching
      const fullText = `${titleLower} ${summaryLower} ${cleanContent} ${keywordsLower} ${categoryLower} ${highlightsText} ${productTypeLower} ${articleBrand}`;

      let score = 0;
      let matchedCount = 0;

      // Check each token
      searchTokens.forEach(token => {
        let tokenMatched = false;

        // Give weight based on where it's found
        if (titleLower.includes(token)) {
          score += 200;
          tokenMatched = true;
        }
        if (articleBrand.includes(token)) {
          score += 150;
          tokenMatched = true;
        }
        if (categoryLower.includes(token)) {
          score += 100;
          tokenMatched = true;
        }
        if (keywordsLower.includes(token)) {
          score += 80;
          tokenMatched = true;
        }
        if (summaryLower.includes(token)) {
          score += 50;
          tokenMatched = true;
        }
        if (cleanContent.includes(token)) {
          score += 20;
          tokenMatched = true;
        }
        if (highlightsText.includes(token)) {
          score += 30;
          tokenMatched = true;
        }

        if (tokenMatched) {
          matchedCount++;
        }
      });

      // Bonus for exact multi-word phrase matching
      if (queryLower.length > 3 && fullText.includes(queryLower)) {
        score += 300;
        if (titleLower.includes(queryLower)) {
          score += 200;
        }
      }

      // Check match criteria:
      // We want to return true if at least one search token matches anywhere in the article
      // (very permissive, exactly what the user ordered: "word aane chaiye word samjhe us artilce ke")
      const isMatch = matchedCount >= 1;

      // High matchedCount boosts score significantly so articles matching more search terms rank top
      if (isMatch) {
        score += matchedCount * 120;
      }

      return { article: art, isMatch, score };
    });

    return scored
      .filter(item => item.isMatch && item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.article);
  })();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          animate={{
            backgroundColor: hasAdultWords ? "rgba(18, 2, 2, 0.96)" : "rgba(0, 0, 0, 0.9)"
          }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-55 flex flex-col items-center justify-start px-4 pt-16 md:pt-24 backdrop-blur-xl overflow-hidden"
        >
          {/* Pulsing ambient red lighting effect in background when adult word is detected */}
          <AnimatePresence>
            {hasAdultWords && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ 
                  opacity: [0.35, 0.6, 0.35],
                  scale: [1, 1.15, 1],
                }}
                exit={{ opacity: 0 }}
                transition={{ 
                  duration: 4, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.12)_0%,transparent_75%)] z-0"
              />
            )}
          </AnimatePresence>

          {/* Close button zone */}
          <div className="absolute top-6 right-6 flex items-center gap-3 z-10">
            <span className="hidden md:inline font-mono text-[10px] text-zinc-500 border border-white/5 bg-[#0c0c0c] px-3 py-1 rounded">
              ESC TO CLOSE
            </span>
            <button
              id="close-search-btn"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white rounded-lg bg-[#0c0c0c] border border-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -10 }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0,
              borderColor: hasAdultWords ? "rgba(239, 68, 68, 0.3)" : "rgba(6, 182, 212, 0.2)",
              boxShadow: hasAdultWords 
                ? "0 0 50px rgba(239, 68, 68, 0.25)" 
                : "0 0 50px rgba(6, 182, 212, 0.15)",
            }}
            exit={{ opacity: 0, scale: 0.98, y: -10 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="w-full max-w-2xl bg-[#111] border rounded-3xl p-8 backdrop-blur-2xl relative z-10"
          >
            {/* Search Input Box */}
            <div className="relative">
              <Search className={`absolute top-4.5 left-5.5 h-5 w-5 animate-pulse transition-colors duration-300 ${
                hasAdultWords ? "text-red-500" : "text-cyan-400"
              }`} />
              <input
                id="search-input-field"
                ref={inputRef}
                type="text"
                placeholder="Type keywords (e.g., 'gpt-6', 'passive income', 'top AI tools')..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`w-full rounded-2xl border border-white/10 bg-[#050505] py-4.5 pl-14 pr-6 text-sm font-sans tracking-wide text-white outline-none placeholder-zinc-600 transition-all duration-300 ${
                  hasAdultWords 
                    ? "focus:border-red-500/80 focus:ring-1 focus:ring-red-500/40" 
                    : "focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/40"
                }`}
              />
            </div>

            {/* Results Output */}
            <div className="mt-8 max-h-[60vh] overflow-y-auto pr-2 space-y-4">
              {hasAdultWords ? (
                <motion.div 
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="py-12 px-6 text-center space-y-4 bg-red-950/20 border border-red-500/20 rounded-2xl relative overflow-hidden"
                >
                  {/* Soft top red highlight sheet */}
                  <div className="absolute inset-0 bg-gradient-to-b from-red-500/5 to-transparent pointer-events-none" />

                  <motion.div 
                    animate={{ scale: [1, 1.06, 1] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                    className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 text-red-400 mb-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-shield-alert"><path d="M20 13c0 5-3.5 7.5-7.66 9.7a1 1 0 0 1-.68 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 .76-.97l8-2a1 1 0 0 1 .48 0l8 2a1 1 0 0 1 .76.97z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>
                  </motion.div>
                  <div className="font-display font-bold text-base text-red-200">
                    Content Safety Standard
                  </div>
                  <div className="font-sans text-xs text-zinc-400 leading-relaxed max-w-lg mx-auto space-y-3">
                    <p>
                      Aidellex is a secure, professional learning and technology workspace. Please search using clean and simple keywords to explore our tech publications.
                    </p>
                    <p className="text-red-400 font-semibold tracking-wide text-[11px] uppercase bg-red-950/40 py-1.5 px-3 rounded-md inline-block border border-red-500/10">
                      AIdellex SAFETY PROTOCOL CHECKED
                    </p>
                  </div>
                </motion.div>
              ) : query.trim() === '' ? (
                <div className="py-12 text-center">
                  <span className="font-display font-medium text-sm text-zinc-400">Discover Aidellex Articles</span>
                  <p className="font-sans text-xs text-zinc-600 mt-2">Enter keyword above to search through articles on AI, Earning, and Tech.</p>
                </div>
              ) : filteredArticles.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 px-1 border-b border-zinc-900 pb-2">
                    <span>SEARCH RESULTS</span>
                    <span>{filteredArticles.length} FOUND</span>
                  </div>

                  {filteredArticles.map((article) => (
                    <Link
                      key={article.id}
                      href={getArticleLink(article)}
                      onClick={onClose}
                      className="block group"
                    >
                      <div className="flex gap-4 rounded-xl border border-white/5 bg-[#0c0c0c] p-3 hover:border-cyan-500/30 hover:shadow-[0_0_15px_rgba(6,182,212,0.05)] transition-all duration-300">
                        {/* 1:1 image thumbnail */}
                        <div className="h-20 w-20 md:h-24 md:w-24 shrink-0 overflow-hidden rounded-lg bg-[#1a1a1a]">
                          <img
                            src={article.thumbnail}
                            alt={article.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        {/* Right side contents */}
                        <div className="flex flex-col justify-between flex-grow">
                          <div className="space-y-1">
                            <h4
                              className="font-display font-semibold text-sm md:text-base text-white group-hover:text-cyan-400 transition-colors line-clamp-1"
                              style={getArticleHeadingFontCss(article) ? { fontFamily: getArticleHeadingFontCss(article) } : undefined}
                            >
                              {article.title}
                            </h4>
                            <p className="font-sans text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                              {article.summary}
                            </p>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className={`rounded-full border px-2.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase ${
                              article.category === 'ai' ? 'border-purple-500/20 bg-purple-500/10 text-purple-300' :
                              article.category === 'earning' ? 'border-amber-500/20 bg-amber-500/10 text-amber-300' :
                              'border-cyan-500/20 bg-cyan-500/10 text-cyan-300'
                            }`}>
                              {article.category}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-500 flex items-center gap-1.5">
                              <Clock className="w-3 h-3" />
                              {article.readTime}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center space-y-2">
                  <AlertTriangle className="h-8 w-8 text-amber-500/80 mx-auto opacity-75" />
                  <div className="font-display font-bold text-sm text-zinc-300">No articles found</div>
                  <p className="font-sans text-xs text-zinc-500 max-w-xs mx-auto">We couldn't find any articles matching your search. Try using different keywords or terms.</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
