import { Article } from '../types';
import { getArticleBrand } from '../categories';

export const ADULT_REGEX = /\b(sex|sexx|sxx|nude|naked|porn|porno|pornography|adult|sexy|xxx|pussy|dick|cock|boob|boobs|ass|vulgar|erotic|sensual|clit|clitoris|penis|vagina|orgasm|masturbate|masturbation|blowjob|handjob|cuckold|threesome|gangbang|hentai|striptease|playboy|playgirl|escort|bitch|fuck|fucking|fucker|bastard|slut|whore|milf|condom|muth|chut|lund|gaand|gand|bhosda|bhosadi|bhosdike|saala|harami|madarchod|behenchod|bhenchod|chutiya)\b|p\*rn|s\*x|n\*de|f\*ck/i;

export function checkAdultWords(query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return false;
  return ADULT_REGEX.test(trimmed);
}

export function playSafetyAlarmSound() {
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
    osc1.frequency.setValueAtTime(523.25, now); // C5 fundamental
    osc1.frequency.exponentialRampToValueAtTime(329.63, now + duration);
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    const delayOffset = 0.08;
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(783.99, now + delayOffset); // G5 harmony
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
  } catch (e) {
    console.warn("Safety audio playback blocked by client policies", e);
  }
}

// Calculate similarity ratio between two words
export function getWordSimilarity(word1: string, word2: string): number {
  const w1 = word1.toLowerCase().trim();
  const w2 = word2.toLowerCase().trim();
  
  if (w1 === w2) return 1.0;
  if (!w1 || !w2) return 0.0;

  // Short-circuit substring optimization
  if (w2.includes(w1)) {
    return w1.length / w2.length;
  }
  if (w1.includes(w2)) {
    return w2.length / w1.length;
  }

  // Levenshtein distance
  const m = w1.length;
  const n = w2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (w1[i - 1] === w2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1, // deletion
          dp[i][j - 1] + 1, // insertion
          dp[i - 1][j - 1] + 1 // substitution
        );
      }
    }
  }

  const distance = dp[m][n];
  const maxLength = Math.max(m, n);
  return (maxLength - distance) / maxLength;
}

// Highly robust 70%-80% fuzzy algorithm that checks anywhere substring + proximity similarity
export function filterArticlesFuzzy(articles: Article[], query: string): Article[] {
  const trimmed = query.trim().toLowerCase();
  if (trimmed === '') return articles;

  // Split query into clean lookup tokens (filter small noise filters)
  const queryTokens = trimmed.split(/[\s,._/#-]+/).map(t => t.trim()).filter(t => t.length > 0);
  if (queryTokens.length === 0) return articles;

  const STOP_WORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 
    'to', 'for', 'of', 'in', 'on', 'at', 'with', 'by', 'from', 
    'this', 'that', 'these', 'those', 'it', 'its', 'they', 'them', 
    'their', 'our', 'your', 'my'
  ]);

  const importantTokens = queryTokens.filter(t => !STOP_WORDS.has(t));
  const searchTokens = importantTokens.length > 0 ? importantTokens : queryTokens;

  // Score each article and filter
  const scored = articles.map(art => {
    const titleLower = (art.title || '').toLowerCase();
    const summaryLower = (art.summary || '').toLowerCase();
    const cleanContent = (art.content || '').replace(/<[^>]*>/g, ' ').toLowerCase();
    const keywordsLower = (art.seoKeywords || '').toLowerCase();
    const categoryLower = (art.category || '').toLowerCase();
    const productTypeLower = (art.productType || '').toLowerCase();
    const brandLower = getArticleBrand(art).toLowerCase();
    const highlightsText = (art.highlights || []).join(' ').toLowerCase();

    const fullTextCompiled = `${titleLower} ${summaryLower} ${cleanContent} ${keywordsLower} ${categoryLower} ${productTypeLower} ${brandLower} ${highlightsText}`;

    // Split text fields into clean words for 70-80% similarity threshold checks
    const allWords = fullTextCompiled.split(/[\s,._/#()-]+/).map(w => w.trim()).filter(w => w.length >= 2);

    let score = 0;
    let matchedTokenCount = 0;

    searchTokens.forEach(token => {
      let isTokenMatched = false;

      // 1. Direct substring checks
      if (titleLower.includes(token)) {
        score += 250;
        isTokenMatched = true;
      }
      if (keywordsLower.includes(token)) {
        score += 150;
        isTokenMatched = true;
      }
      if (brandLower.includes(token)) {
        score += 120;
        isTokenMatched = true;
      }
      if (summaryLower.includes(token)) {
        score += 80;
        isTokenMatched = true;
      }
      if (cleanContent.includes(token)) {
        score += 40;
        isTokenMatched = true;
      }

      // 2. Fuzzy 70%-80% word match
      // Look for any word in the article that has >= 70% similarity to the current query token
      let bestSimilarity = 0;
      for (const w of allWords) {
        const sim = getWordSimilarity(token, w);
        if (sim > bestSimilarity) {
          bestSimilarity = sim;
        }
        if (sim >= 0.95) break; // close enough to perfect
      }

      if (bestSimilarity >= 0.70) {
        isTokenMatched = true;
        // Boost score based on similarity quality
        score += Math.floor(bestSimilarity * 150);
      }

      if (isTokenMatched) {
        matchedTokenCount++;
      }
    });

    // Substring contains whole phrase bonus
    if (trimmed.length > 3 && fullTextCompiled.includes(trimmed)) {
      score += 400;
    }

    const isMatch = matchedTokenCount >= 1;
    if (isMatch) {
      score += matchedTokenCount * 100;
    }

    return { article: art, score, isMatch };
  });

  return scored
    .filter(item => item.isMatch && item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(item => item.article);
}
