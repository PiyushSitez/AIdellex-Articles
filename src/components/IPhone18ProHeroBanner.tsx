import React, { useEffect, useState } from 'react';

export const IPHONE_18_PRO_IMAGE_PATH = '/assets/iphone-18-pro-cutout.png';

/**
 * Detects whether an article represents an iPhone 18 Pro feature/review
 * so the dynamic-theme hero banner automatically enhances its article page.
 */
export function isIPhone18ProArticle(input?: {
  title?: string;
  slug?: string;
  seoKeywords?: string;
}): boolean {
  if (!input) return false;
  const combined = `${input.title || ''} ${input.slug || ''} ${input.seoKeywords || ''}`.toLowerCase();
  return /iphone[\s-]*18[\s-]*pro/.test(combined);
}

/**
 * Scoped stylesheet for the iPhone 18 Pro Dynamic Theme Hero Banner.
 * Uses CSS custom properties tied directly to Aidellex's existing `<html class="dark">`
 * theme system (and `[data-theme="dark"]`), with zero impact on global styles.
 */
export const IPHONE_18_PRO_HERO_SCOPED_CSS = `
.aidellex-iphone18-hero {
  --iphone18-bg: radial-gradient(circle at 50% 42%, #ffffff 0%, #f8fafc 68%, #f1f5f9 100%);
  --iphone18-heading-color: #1d1d1f;
  --iphone18-heading-gradient: none;
  --iphone18-subtitle-color: #52525b;
  --iphone18-glow-core: rgba(146, 36, 64, 0.17);
  --iphone18-glow-mid: rgba(164, 52, 82, 0.08);
  --iphone18-glow-outer: rgba(248, 250, 252, 0);
  --iphone18-ring-color: rgba(146, 36, 64, 0.08);
  --iphone18-ground-shadow: rgba(38, 14, 22, 0.18);
  --iphone18-phone-filter: drop-shadow(0 22px 32px rgba(32, 12, 20, 0.18)) drop-shadow(0 6px 14px rgba(132, 32, 60, 0.1));

  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: none;
  border-radius: 20px;
  background: var(--iphone18-bg);
  padding: clamp(16px, 3.6%, 38px) clamp(16px, 4%, 44px) clamp(10px, 2.2%, 24px);
  box-sizing: border-box;
  isolation: isolate;
  user-select: none;
  transition: background 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

html.dark .aidellex-iphone18-hero,
[data-theme="dark"] .aidellex-iphone18-hero,
.aidellex-iphone18-hero[data-theme="dark"] {
  --iphone18-bg: radial-gradient(circle at 50% 46%, #0b0608 0%, #050505 64%, #030304 100%);
  --iphone18-heading-color: #f5f5f7;
  --iphone18-heading-gradient: linear-gradient(180deg, #ffffff 10%, #cfd2da 100%);
  --iphone18-subtitle-color: #a1a1aa;
  --iphone18-glow-core: rgba(154, 38, 68, 0.44);
  --iphone18-glow-mid: rgba(108, 22, 46, 0.22);
  --iphone18-glow-outer: rgba(5, 5, 5, 0);
  --iphone18-ring-color: rgba(188, 68, 98, 0.16);
  --iphone18-ground-shadow: rgba(0, 0, 0, 0.78);
  --iphone18-phone-filter: drop-shadow(0 28px 42px rgba(0, 0, 0, 0.72)) drop-shadow(0 8px 20px rgba(136, 28, 58, 0.26));
}

.aidellex-iphone18-hero__glow {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 46% 58% at 50% 60%, var(--iphone18-glow-core) 0%, var(--iphone18-glow-mid) 44%, var(--iphone18-glow-outer) 74%),
    radial-gradient(circle at 50% 58%, var(--iphone18-ring-color) 0%, transparent 56%);
  transition: background 450ms cubic-bezier(0.16, 1, 0.3, 1), opacity 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

.aidellex-iphone18-hero__header {
  position: relative;
  z-index: 2;
  width: 100%;
  text-align: center;
  flex-shrink: 0;
  margin: 0 0 clamp(6px, 1.4%, 14px) 0;
}

.aidellex-iphone18-hero__heading {
  margin: 0;
  font-family: "Plus Jakarta Sans", "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-weight: 600;
  font-size: clamp(1.2rem, 3.1vw, 2.75rem);
  line-height: 1.08;
  letter-spacing: -0.032em;
  text-wrap: balance;
  color: var(--iphone18-heading-color);
  transition: color 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

html.dark .aidellex-iphone18-hero .aidellex-iphone18-hero__heading,
[data-theme="dark"] .aidellex-iphone18-hero .aidellex-iphone18-hero__heading,
.aidellex-iphone18-hero[data-theme="dark"] .aidellex-iphone18-hero__heading {
  background: var(--iphone18-heading-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.aidellex-iphone18-hero__subtitle {
  margin: clamp(4px, 0.6vw, 8px) 0 0 0;
  font-family: "Plus Jakarta Sans", "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 400;
  font-size: clamp(0.7rem, 1.15vw, 0.95rem);
  line-height: 1.35;
  color: var(--iphone18-subtitle-color);
  transition: color 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

.aidellex-iphone18-hero__stage {
  position: relative;
  z-index: 2;
  flex: 1 1 0%;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.aidellex-iphone18-hero__ground {
  position: absolute;
  bottom: 2%;
  left: 50%;
  transform: translateX(-50%);
  width: min(44%, 280px);
  height: clamp(12px, 3.5%, 24px);
  border-radius: 9999px;
  background: radial-gradient(ellipse at center, var(--iphone18-ground-shadow) 0%, transparent 72%);
  filter: blur(8px);
  pointer-events: none;
  z-index: 1;
  transition: background 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

.aidellex-iphone18-hero__image {
  position: relative;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  object-position: center center;
  filter: var(--iphone18-phone-filter);
  transition: transform 550ms cubic-bezier(0.16, 1, 0.3, 1), filter 450ms cubic-bezier(0.16, 1, 0.3, 1);
}

.aidellex-iphone18-hero:hover .aidellex-iphone18-hero__image {
  transform: translateY(-2px) scale(1.012);
}

@media (max-width: 1024px) {
  .aidellex-iphone18-hero {
    border-radius: 16px;
  }
  .aidellex-iphone18-hero__heading {
    font-size: clamp(1.15rem, 3.4vw, 2.2rem);
  }
}

@media (max-width: 640px) {
  .aidellex-iphone18-hero {
    border-radius: 14px;
    padding: 14px 14px 10px;
  }
  .aidellex-iphone18-hero__heading {
    font-size: clamp(1.05rem, 5.2vw, 1.55rem);
  }
  .aidellex-iphone18-hero__header {
    margin-bottom: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .aidellex-iphone18-hero,
  .aidellex-iphone18-hero__glow,
  .aidellex-iphone18-hero__heading,
  .aidellex-iphone18-hero__subtitle,
  .aidellex-iphone18-hero__ground,
  .aidellex-iphone18-hero__image {
    transition: none !important;
  }
  .aidellex-iphone18-hero:hover .aidellex-iphone18-hero__image {
    transform: none !important;
  }
}
`;

/**
 * Pure HTML5 + CSS3 snippet for embedding the exact same Dynamic Theme iPhone 18 Pro
 * Hero Banner directly inside an article's HTML source in the Admin Editor.
 */
export const IPHONE_18_PRO_HERO_HTML_SNIPPET = `<style>
${IPHONE_18_PRO_HERO_SCOPED_CSS.trim()}
</style>
<section class="aidellex-iphone18-hero" aria-label="iPhone 18 Pro">
  <div class="aidellex-iphone18-hero__glow" aria-hidden="true"></div>
  <header class="aidellex-iphone18-hero__header">
    <h2 class="aidellex-iphone18-hero__heading">iPhone 18 Pro</h2>
  </header>
  <div class="aidellex-iphone18-hero__stage">
    <div class="aidellex-iphone18-hero__ground" aria-hidden="true"></div>
    <img
      class="aidellex-iphone18-hero__image"
      src="${IPHONE_18_PRO_IMAGE_PATH}"
      alt="iPhone 18 Pro in deep burgundy titanium showing front and back overlapping views"
      loading="eager"
      decoding="async"
      referrerpolicy="no-referrer"
    />
  </div>
</section>`;

interface IPhone18ProHeroBannerProps {
  heading?: string;
  subtitle?: string;
  theme?: 'dark' | 'light';
  className?: string;
}

export const IPhone18ProHeroBanner: React.FC<IPhone18ProHeroBannerProps> = ({
  heading = 'iPhone 18 Pro',
  subtitle,
  theme: themeProp,
  className = '',
}) => {
  const [observedTheme, setObservedTheme] = useState<'dark' | 'light'>(() => {
    if (themeProp) return themeProp;
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'dark';
  });
  const [imageError, setImageError] = useState(false);

  // Automatically stay synced with Aidellex's global <html class="dark"> theme toggle
  useEffect(() => {
    if (themeProp) {
      setObservedTheme(themeProp);
      return;
    }
    if (typeof document === 'undefined') return;

    const syncFromDom = () => {
      setObservedTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    };
    syncFromDom();

    const observer = new MutationObserver(syncFromDom);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [themeProp]);

  const activeTheme = themeProp || observedTheme;

  return (
    <section
      className={`aidellex-iphone18-hero ${className}`.trim()}
      data-theme={activeTheme}
      aria-label={heading}
    >
      <style>{IPHONE_18_PRO_HERO_SCOPED_CSS}</style>

      {/* Ambient radial burgundy glow layer */}
      <div className="aidellex-iphone18-hero__glow" aria-hidden="true" />

      {/* Real HTML Heading Layer */}
      <header className="aidellex-iphone18-hero__header">
        <h2 className="aidellex-iphone18-hero__heading">{heading}</h2>
        {subtitle && <p className="aidellex-iphone18-hero__subtitle">{subtitle}</p>}
      </header>

      {/* Centered Transparent Product Cutout Layer */}
      <div className="aidellex-iphone18-hero__stage">
        <div className="aidellex-iphone18-hero__ground" aria-hidden="true" />
        {!imageError ? (
          <img
            src={IPHONE_18_PRO_IMAGE_PATH}
            alt="iPhone 18 Pro in deep burgundy titanium showing front and back overlapping views"
            className="aidellex-iphone18-hero__image"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            onError={() => setImageError(true)}
          />
        ) : (
          <div
            className="flex items-center justify-center w-full h-full text-sm font-sans opacity-60"
            style={{ color: 'var(--iphone18-heading-color)' }}
          >
            {heading}
          </div>
        )}
      </div>
    </section>
  );
};

export default IPhone18ProHeroBanner;
