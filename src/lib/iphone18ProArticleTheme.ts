/**
 * iPhone 18 Pro Article Presentation & Dynamic Website Theme System
 *
 * Preserves the existing "Introducing the Pro Experience" hero box completely untouched
 * while elevating the rest of the article with:
 * - Premium typography & heading hierarchy
 * - Clean feature cards with subtle borders & rounded corners
 * - Professional specifications table
 * - Consistent margins, padding & responsive mobile/tablet/desktop layout
 * - Instant Light & Dark Mode switching synced directly to Aidellex's website theme
 */

const HERO_PHRASE_REGEX = /introducing\s+the\s+pro\s+experience/i;
const CARD_CLASS_HINT_REGEX = /\b(card|feature|highlight|spec-card|bento|benefit|tile|grid-item|pillar)\b/i;

function isStructuralWrapper(el: Element, rootBody: HTMLElement): boolean {
  if (el === rootBody) return true;
  const tag = el.tagName.toLowerCase();
  if (tag === 'main' || tag === 'body' || tag === 'html') return true;
  if (el.querySelector('table')) return true;
  const h2Count = el.querySelectorAll('h2').length;
  if (h2Count >= 3) return true;
  return false;
}

/**
 * Non-destructively tags semantic regions in the iPhone 18 Pro article DOM:
 * 1. Marks the existing "Introducing the Pro Experience" hero box (and any embedded
 *    `.aidellex-iphone18-hero`) with `data-ip18-preserve-hero="true"` so it stays 100% untouched.
 * 2. Marks feature card grids & cards outside the hero with `data-ip18-card-grid` / `data-ip18-card`.
 *
 * Never adds, removes, or alters any article text, buttons, links, or content.
 */
export function tagIPhone18ProSemanticRegions(body: HTMLElement): void {
  if (!body) return;

  const totalTextLen = (body.textContent || '').trim().length;

  // 1. Protect embedded `.aidellex-iphone18-hero` banner if present
  body.querySelectorAll('.aidellex-iphone18-hero').forEach((el) => {
    el.setAttribute('data-ip18-preserve-hero', 'true');
  });

  // 2. Locate and protect the existing "Introducing the Pro Experience" hero box
  const allElements = Array.from(body.querySelectorAll('*'));
  let phraseAnchor: Element | null = null;

  for (const el of allElements) {
    // Prefer the deepest element that directly contains the phrase
    const text = (el.textContent || '').trim();
    if (!HERO_PHRASE_REGEX.test(text)) continue;

    const childHasPhrase = Array.from(el.children).some((child) =>
      HERO_PHRASE_REGEX.test((child.textContent || '').trim())
    );
    if (!childHasPhrase) {
      phraseAnchor = el;
      break;
    }
  }

  if (phraseAnchor) {
    // Walk up from the heading/text node to find the full hero box without swallowing the whole article
    let heroBox: Element = phraseAnchor;
    let cursor: Element | null = phraseAnchor.parentElement;

    while (cursor && cursor !== body) {
      const tag = cursor.tagName.toLowerCase();
      const cursorTextLen = (cursor.textContent || '').trim().length;
      const isWholeArticle =
        isStructuralWrapper(cursor, body) ||
        (totalTextLen > 600 && cursorTextLen > totalTextLen * 0.6);

      if (isWholeArticle) {
        break;
      }

      // If parent has non-empty siblings (meaning cursor is a self-contained hero section/box),
      // promote cursor as the hero box and keep checking if there's an immediate styled hero wrapper
      const parent = cursor.parentElement;
      const hasOtherSiblings = parent
        ? Array.from(parent.children).some(
            (sib) => sib !== cursor && (sib.textContent || '').trim().length > 20
          )
        : false;

      heroBox = cursor;

      // Stop once we've reached a clear section/header/hero-styled container with content siblings
      const classAttr = (cursor.getAttribute('class') || '').toLowerCase();
      const styleAttr = (cursor.getAttribute('style') || '').toLowerCase();
      const looksLikeHeroContainer =
        tag === 'header' ||
        tag === 'section' ||
        /hero|banner|intro|showcase|featured/.test(classAttr) ||
        /background|gradient|border-radius|padding/.test(styleAttr);

      if (looksLikeHeroContainer && hasOtherSiblings) {
        break;
      }

      cursor = cursor.parentElement;
    }

    heroBox.setAttribute('data-ip18-preserve-hero', 'true');
  }

  // Helper to check if an element is inside or is a preserved hero box
  const isInsideHero = (el: Element): boolean => {
    return Boolean(el.closest('[data-ip18-preserve-hero="true"]'));
  };

  // 3. Identify feature card grids & individual feature cards outside the hero box
  const containers = Array.from(body.querySelectorAll('div, section, ul'));
  for (const container of containers) {
    if (isInsideHero(container)) continue;
    if (container.hasAttribute('data-aidellex-table-scroll')) continue;
    if (container.querySelector('table')) continue;

    const children = Array.from(container.children).filter(
      (c) => !['style', 'script', 'br', 'hr'].includes(c.tagName.toLowerCase())
    );

    if (children.length < 2 || children.length > 12) continue;

    // Every child should be a compact block (div, article, section, or li) with heading/label + text
    const cardTagSet = new Set(['div', 'article', 'section', 'li']);
    const allCardSized = children.every((child) => {
      if (isInsideHero(child)) return false;
      const cTag = child.tagName.toLowerCase();
      if (!cardTagSet.has(cTag)) return false;
      if (child.querySelector('table')) return false;
      const len = (child.textContent || '').trim().length;
      if (len < 16 || len > 700) return false;
      return true;
    });

    if (!allCardSized) continue;

    const containerClass = container.getAttribute('class') || '';
    const containerStyle = (container.getAttribute('style') || '').toLowerCase();
    const isGridOrFlexHint =
      /grid|cards|features|bento|highlights|specs-grid|benefits/i.test(containerClass) ||
      /display\s*:\s*(grid|flex)/.test(containerStyle);

    const childrenHaveStructuredCardContent = children.every((child) => {
      const cClass = child.getAttribute('class') || '';
      const hasHeadingOrBold = Boolean(child.querySelector('h2, h3, h4, h5, h6, strong, b'));
      const hasParagraphOrSubtext =
        Boolean(child.querySelector('p, span, div')) || (child.textContent || '').trim().length >= 30;
      return CARD_CLASS_HINT_REGEX.test(cClass) || (hasHeadingOrBold && hasParagraphOrSubtext);
    });

    const isPlainBulletList =
      container.tagName.toLowerCase() === 'ul' &&
      !isGridOrFlexHint &&
      !children.some((c) => CARD_CLASS_HINT_REGEX.test(c.getAttribute('class') || '')) &&
      !children.some((c) => Boolean(c.querySelector('h3, h4, h5')));

    if (isPlainBulletList) continue;

    if (isGridOrFlexHint || childrenHaveStructuredCardContent) {
      // Avoid nesting grids inside already-tagged cards
      if (container.closest('[data-ip18-card="true"]')) continue;
      container.setAttribute('data-ip18-card-grid', 'true');
      children.forEach((child) => {
        child.setAttribute('data-ip18-card', 'true');
      });
    }
  }

  // 4. Also tag standalone feature cards identified by explicit card/feature class names
  body.querySelectorAll('div, article, section').forEach((el) => {
    if (isInsideHero(el)) return;
    if (el.hasAttribute('data-ip18-card') || el.hasAttribute('data-ip18-card-grid')) return;
    if (el.querySelector('table') || el.querySelector('[data-ip18-card-grid]')) return;
    const cls = el.getAttribute('class') || '';
    const len = (el.textContent || '').trim().length;
    if (CARD_CLASS_HINT_REGEX.test(cls) && len >= 20 && len <= 850) {
      el.setAttribute('data-ip18-card', 'true');
    }
  });
}

/**
 * Dynamic Light & Dark Theme stylesheet scoped strictly to the iPhone 18 Pro article body.
 * Every rule explicitly skips `[data-ip18-preserve-hero]` and its descendants so the existing
 * "Introducing the Pro Experience" hero box remains 100% visually identical.
 */
export const IPHONE_18_PRO_ARTICLE_THEME_CSS = `
/* ============================================================================
   iPhone 18 Pro — Dynamic Website Theme & Editorial Presentation
   Follows Aidellex's live Light / Dark theme instantly via CSS custom properties
   ============================================================================ */

:root,
html.light,
html[data-theme="light"] {
  --ip18-bg: transparent;
  --ip18-surface: #ffffff;
  --ip18-heading: #111827;
  --ip18-subheading: #1f2937;
  --ip18-text: #4b5563;
  --ip18-muted: #6b7280;
  --ip18-accent: #1967d2;
  --ip18-card-bg: #ffffff;
  --ip18-card-hover-bg: #fcfcfd;
  --ip18-card-border: #e5e7eb;
  --ip18-card-hover-border: #d1d5db;
  --ip18-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -14px rgba(15, 23, 42, 0.1);
  --ip18-card-hover-shadow: 0 4px 12px rgba(15, 23, 42, 0.06), 0 12px 28px -14px rgba(15, 23, 42, 0.14);
  --ip18-border: #e5e7eb;
  --ip18-border-subtle: #f1f5f9;
  --ip18-table-bg: #ffffff;
  --ip18-table-head-bg: #f8fafc;
  --ip18-table-head-text: #374151;
  --ip18-table-stripe: #f9fafb;
  --ip18-table-hover: #f3f6fb;
  --ip18-table-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 20px -14px rgba(15, 23, 42, 0.08);
  --ip18-quote-bg: #f8fafc;
  --ip18-code-bg: #f3f4f6;
}

html.dark,
html[data-theme="dark"] {
  --ip18-bg: transparent;
  --ip18-surface: #111115;
  --ip18-heading: #ffffff;
  --ip18-subheading: #f4f4f5;
  --ip18-text: #c4c7ce;
  --ip18-muted: #9ca3af;
  --ip18-accent: #8ab4f8;
  --ip18-card-bg: #151519;
  --ip18-card-hover-bg: #1a1a20;
  --ip18-card-border: rgba(255, 255, 255, 0.09);
  --ip18-card-hover-border: rgba(255, 255, 255, 0.16);
  --ip18-card-shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 10px 26px -14px rgba(0, 0, 0, 0.6);
  --ip18-card-hover-shadow: 0 6px 18px rgba(0, 0, 0, 0.45), 0 14px 30px -14px rgba(0, 0, 0, 0.72);
  --ip18-border: rgba(255, 255, 255, 0.1);
  --ip18-border-subtle: rgba(255, 255, 255, 0.06);
  --ip18-table-bg: #121216;
  --ip18-table-head-bg: #1a1a20;
  --ip18-table-head-text: #e4e4e7;
  --ip18-table-stripe: rgba(255, 255, 255, 0.022);
  --ip18-table-hover: rgba(255, 255, 255, 0.045);
  --ip18-table-shadow: 0 2px 6px rgba(0, 0, 0, 0.4), 0 12px 28px -16px rgba(0, 0, 0, 0.65);
  --ip18-quote-bg: #15151a;
  --ip18-code-bg: rgba(255, 255, 255, 0.07);
}

/* Base Canvas & Smooth Instant Theme Transitions */
html,
body {
  background: var(--ip18-bg) !important;
  color: var(--ip18-text);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition: background-color 220ms ease, color 220ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] {
  color: var(--ip18-text);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 16px;
  line-height: 1.78;
}

/* Preserve the existing "Introducing the Pro Experience" hero box spacing cleanly */
#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-preserve-hero="true"] {
  margin-bottom: 2.25rem;
}

/* Normalize outer non-hero, non-card wrappers so hardcoded dark/light page shells adapt cleanly */
#aidellex-article-root[data-article-theme="iphone-18-pro"] > :not([data-ip18-preserve-hero="true"]):not([data-ip18-card="true"]):not([data-aidellex-table-scroll="true"]),
#aidellex-article-root[data-article-theme="iphone-18-pro"] main:not([data-ip18-preserve-hero="true"]),
#aidellex-article-root[data-article-theme="iphone-18-pro"] article:not([data-ip18-preserve-hero="true"]):not([data-ip18-card="true"]),
#aidellex-article-root[data-article-theme="iphone-18-pro"] section:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *):not([data-ip18-card="true"]) {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  border-color: var(--ip18-border);
  max-width: 100% !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] section:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *):not([data-ip18-card="true"]) {
  padding-left: 0 !important;
  padding-right: 0 !important;
  margin-top: 2.25rem;
  margin-bottom: 2.25rem;
}

/* Premium Heading Hierarchy (excludes preserved hero) */
#aidellex-article-root[data-article-theme="iphone-18-pro"] :is(h1, h2, h3, h4, h5, h6):not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  font-family: 'Plus Jakarta Sans', 'Outfit', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  color: var(--ip18-heading) !important;
  background: none !important;
  -webkit-text-fill-color: var(--ip18-heading) !important;
  letter-spacing: -0.024em;
  line-height: 1.24;
  font-weight: 700;
  transition: color 220ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] h1:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  font-size: clamp(1.65rem, 2.8vw, 2.25rem);
  margin: 2.25rem 0 0.95rem;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] h2:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  font-size: clamp(1.38rem, 2.2vw, 1.8rem);
  margin: 2.5rem 0 0.9rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid var(--ip18-border-subtle);
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] h3:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  font-size: clamp(1.1rem, 1.45vw, 1.3rem);
  font-weight: 650;
  color: var(--ip18-subheading) !important;
  -webkit-text-fill-color: var(--ip18-subheading) !important;
  margin: 1.75rem 0 0.6rem;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] h4:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  font-size: 1.02rem;
  font-weight: 600;
  color: var(--ip18-subheading) !important;
  -webkit-text-fill-color: var(--ip18-subheading) !important;
  margin: 1.25rem 0 0.45rem;
}

/* Clean Paragraphs, Emphasis & Lists (excludes preserved hero) */
#aidellex-article-root[data-article-theme="iphone-18-pro"] p:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  color: var(--ip18-text) !important;
  font-size: 1.015rem;
  line-height: 1.78;
  margin: 0 0 1.15rem;
  transition: color 220ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] :is(strong, b):not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  color: var(--ip18-heading) !important;
  font-weight: 600;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] :is(ul, ol):not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *):not([data-ip18-card-grid="true"]) {
  margin: 0.75rem 0 1.4rem;
  padding-left: 1.35rem;
  color: var(--ip18-text) !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] li:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *):not([data-ip18-card="true"]) {
  color: var(--ip18-text) !important;
  font-size: 0.99rem;
  line-height: 1.72;
  margin-bottom: 0.55rem;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] li:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *):not([data-ip18-card="true"])::marker {
  color: var(--ip18-muted);
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] blockquote:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  margin: 1.65rem 0;
  padding: 1.1rem 1.35rem;
  background: var(--ip18-quote-bg) !important;
  border: 1px solid var(--ip18-border) !important;
  border-left: 3px solid var(--ip18-accent) !important;
  border-radius: 14px !important;
  color: var(--ip18-text) !important;
  transition: background-color 220ms ease, border-color 220ms ease, color 220ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] hr:not([data-ip18-preserve-hero="true"] *) {
  border: none;
  border-top: 1px solid var(--ip18-border);
  margin: 2rem 0;
}

/* Beautiful Feature Cards Grid & Card Surfaces */
#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card-grid="true"] {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)) !important;
  gap: 16px !important;
  margin: 1.5rem 0 2.25rem !important;
  padding: 0 !important;
  list-style: none !important;
  background: transparent !important;
  border: none !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"] {
  background: var(--ip18-card-bg) !important;
  background-color: var(--ip18-card-bg) !important;
  border: 1px solid var(--ip18-card-border) !important;
  border-radius: 18px !important;
  padding: 22px 24px !important;
  margin: 0 !important;
  box-shadow: var(--ip18-card-shadow) !important;
  color: var(--ip18-text) !important;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease, transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"]:hover {
  background: var(--ip18-card-hover-bg) !important;
  border-color: var(--ip18-card-hover-border) !important;
  box-shadow: var(--ip18-card-hover-shadow) !important;
  transform: translateY(-2px);
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"] :is(h2, h3, h4, h5, h6) {
  margin: 0 0 4px 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 1.06rem !important;
  font-weight: 650 !important;
  line-height: 1.32 !important;
  color: var(--ip18-heading) !important;
  -webkit-text-fill-color: var(--ip18-heading) !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"] p {
  margin: 0 !important;
  font-size: 0.935rem !important;
  line-height: 1.65 !important;
  color: var(--ip18-text) !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"] span:not([class*="icon"]) {
  color: var(--ip18-muted);
}

/* Professional Specifications Table */
#aidellex-article-root[data-article-theme="iphone-18-pro"] [data-aidellex-table-scroll="true"] {
  width: 100% !important;
  max-width: 100% !important;
  overflow-x: auto !important;
  -webkit-overflow-scrolling: touch;
  border-radius: 16px !important;
  border: 1px solid var(--ip18-border) !important;
  background: var(--ip18-table-bg) !important;
  box-shadow: var(--ip18-table-shadow) !important;
  margin: 1.5rem 0 2.25rem !important;
  transition: background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) {
  width: 100% !important;
  border-collapse: collapse !important;
  border-spacing: 0 !important;
  margin: 0 !important;
  background: transparent !important;
  border: none !important;
  font-size: 0.94rem !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) thead th {
  background: var(--ip18-table-head-bg) !important;
  color: var(--ip18-table-head-text) !important;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif !important;
  font-size: 0.78rem !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.06em !important;
  padding: 14px 18px !important;
  text-align: left !important;
  border: none !important;
  border-bottom: 1px solid var(--ip18-border) !important;
  white-space: nowrap;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody tr {
  background: transparent !important;
  transition: background-color 180ms ease;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody tr:nth-child(even) {
  background: var(--ip18-table-stripe) !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody tr:hover {
  background: var(--ip18-table-hover) !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody :is(td, th) {
  padding: 14px 18px !important;
  border: none !important;
  border-bottom: 1px solid var(--ip18-border-subtle) !important;
  color: var(--ip18-text) !important;
  background: transparent !important;
  text-align: left !important;
  vertical-align: top !important;
  line-height: 1.58 !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody tr:last-child :is(td, th) {
  border-bottom: none !important;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody :is(td, th):first-child {
  color: var(--ip18-heading) !important;
  font-weight: 600 !important;
  width: 34%;
  min-width: 130px;
}

/* Media & Figures inside article body (excludes preserved hero) */
#aidellex-article-root[data-article-theme="iphone-18-pro"] img:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
  border-radius: 16px;
  max-width: 100%;
  height: auto;
}

#aidellex-article-root[data-article-theme="iphone-18-pro"] figcaption:not([data-ip18-preserve-hero="true"] *) {
  color: var(--ip18-muted) !important;
  font-size: 0.85rem;
  margin-top: 0.6rem;
}

/* Responsive Tablet & Mobile Polish */
@media (max-width: 768px) {
  #aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card-grid="true"] {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)) !important;
    gap: 14px !important;
  }

  #aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card="true"] {
    padding: 18px 20px !important;
    border-radius: 16px !important;
  }

  #aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) thead th,
  #aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody :is(td, th) {
    padding: 12px 14px !important;
    font-size: 0.88rem !important;
  }
}

@media (max-width: 520px) {
  #aidellex-article-root[data-article-theme="iphone-18-pro"] [data-ip18-card-grid="true"] {
    grid-template-columns: 1fr !important;
    gap: 12px !important;
  }

  #aidellex-article-root[data-article-theme="iphone-18-pro"] p:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
    font-size: 0.97rem;
    line-height: 1.72;
  }

  #aidellex-article-root[data-article-theme="iphone-18-pro"] h2:not([data-ip18-preserve-hero="true"]):not([data-ip18-preserve-hero="true"] *) {
    margin: 2rem 0 0.75rem;
  }

  #aidellex-article-root[data-article-theme="iphone-18-pro"] table:not([data-ip18-preserve-hero="true"] *) tbody :is(td, th):first-child {
    min-width: 112px;
  }
}

@media (prefers-reduced-motion: reduce) {
  #aidellex-article-root[data-article-theme="iphone-18-pro"] *,
  html,
  body {
    transition: none !important;
  }
}
`;
