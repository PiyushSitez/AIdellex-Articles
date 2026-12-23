import React, { useState, useEffect } from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { AffiliateProduct } from '../types';

export const AFFILIATE_DISCLOSURE_TEXT =
  'Disclosure: This article contains affiliate links. We may earn a commission at no extra cost to you.';

/**
 * Normalizes an owner-entered discount (e.g. "5", "5%", "-3%", "10% OFF")
 * into a crisp minus-prefixed percentage string (e.g. "-5%", "-3%", "-10%").
 * Returns null when empty so no corner badge is displayed.
 */
export function formatAffiliateDiscount(raw?: string): string | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Strip trailing words like "off" / "OFF"
  cleaned = cleaned.replace(/\s*off\s*$/i, '').trim();
  // Strip any leading + or - signs and whitespace
  cleaned = cleaned.replace(/^[+\-\s]+/, '').trim();
  // Strip any trailing % signs so we add exactly one
  cleaned = cleaned.replace(/%+$/, '').trim();

  if (!cleaned) return null;

  // Guard against accidental non-positive "0" or "0.0"
  const numericVal = Number(cleaned);
  if (!Number.isNaN(numericVal) && numericVal <= 0) {
    return null;
  }

  return `-${cleaned}%`;
}

/**
 * Ensures affiliate URLs are safe http/https links before rendering as href.
 */
export function normalizeAffiliateUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')) return trimmed;
  return `https://${trimmed}`;
}

interface AffiliateDisclosureProps {
  className?: string;
}

/**
 * Very small, subtle affiliate commission disclosure line rendered strictly
 * when the owner has enabled the affiliate toggle on the article.
 */
export function AffiliateDisclosure({ className = '' }: AffiliateDisclosureProps) {
  return (
    <p
      className={`text-[10px] sm:text-[10.5px] leading-snug font-sans text-[#5F6368]/80 dark:text-zinc-400/75 text-center sm:text-left ${className}`.trim()}
    >
      {AFFILIATE_DISCLOSURE_TEXT}
    </p>
  );
}

interface AffiliateProductBoxProps {
  image?: string;
  products?: AffiliateProduct[];
  isPreview?: boolean;
  className?: string;
}

/**
 * Compact, borderless, rounded-corner product affiliate box rendered right after
 * the last line of the article body. Left side: 1:1 square product image.
 * Right side: wide store CTA button(s) with optional top-right circular discount badge.
 */
export function AffiliateProductBox({
  image = '',
  products = [],
  isPreview = false,
  className = '',
}: AffiliateProductBoxProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [image]);

  const cleanedProducts = (Array.isArray(products) ? products : [])
    .map((p) => ({
      ...p,
      displayName: (p.name || '').trim() || 'Visit Store',
      safeUrl: normalizeAffiliateUrl(p.url),
      formattedDiscount: formatAffiliateDiscount(p.discount),
    }))
    .filter((p) => (isPreview ? true : Boolean(p.safeUrl || p.name?.trim())));

  // In live view, hide if neither an image nor a valid store link exists
  if (!isPreview && (!image.trim() && cleanedProducts.length === 0)) {
    return null;
  }

  const count = cleanedProducts.length;
  const gridColsClass =
    count <= 1
      ? 'grid-cols-1'
      : count === 2
        ? 'grid-cols-1 min-[420px]:grid-cols-2'
        : count === 3
          ? 'grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3'
          : 'grid-cols-2 md:grid-cols-3';

  return (
    <section
      aria-label="Featured store links"
      className={`w-full rounded-[22px] sm:rounded-[24px] bg-[#F1F5FC] dark:bg-[#14161D] border-0 p-3 sm:p-3.5 transition-colors duration-300 ${className}`.trim()}
    >
      <div
        className={`flex gap-3 sm:gap-4 ${
          count <= 1 ? 'flex-row items-center' : 'flex-col sm:flex-row sm:items-center'
        }`}
      >
        {/* Left: 1:1 square product image */}
        <div
          className={`aspect-square shrink-0 rounded-[16px] overflow-hidden bg-white dark:bg-black/40 flex items-center justify-center ${
            count <= 1
              ? 'w-14 h-14 sm:w-[70px] sm:h-[70px] md:w-[76px] md:h-[76px]'
              : 'w-16 h-16 sm:w-[72px] sm:h-[72px] md:w-[76px] md:h-[76px] self-center sm:self-auto'
          }`}
        >
          {image && !imgFailed ? (
            <img
              src={image}
              alt="Featured product"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <ShoppingBag className="h-6 w-6 text-[#5F6368]/60 dark:text-zinc-500" aria-hidden="true" />
          )}
        </div>

        {/* Right: Wide compact-height store button(s) */}
        <div className="flex-1 min-w-0">
          {count === 0 ? (
            <div className="relative overflow-visible w-full">
              <div className="w-full h-11 sm:h-12 md:h-[52px] rounded-2xl bg-[#1967D2]/90 text-white font-display font-semibold text-sm sm:text-[15px] px-5 flex items-center justify-center gap-2 opacity-85">
                <span className="truncate">Visit Store</span>
                <ExternalLink className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
              </div>
            </div>
          ) : (
            <div className={`grid ${gridColsClass} gap-2.5 sm:gap-3 pt-1 pr-1`}>
              {cleanedProducts.map((product) => {
                const buttonClasses =
                  'w-full h-11 sm:h-12 md:h-[52px] rounded-2xl bg-[#1967D2] hover:bg-[#1557B0] active:scale-[0.985] text-white font-display font-semibold text-sm sm:text-[15px] px-4 sm:px-5 flex items-center justify-center gap-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1967D2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F1F5FC] dark:focus-visible:ring-offset-[#14161D]';

                return (
                  <div key={product.id} className="relative overflow-visible min-w-0">
                    {product.safeUrl ? (
                      <a
                        href={product.safeUrl}
                        target="_blank"
                        rel="nofollow sponsored noopener noreferrer"
                        className={buttonClasses}
                      >
                        <span className="truncate">{product.displayName}</span>
                        <ExternalLink className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={!isPreview}
                        className={`${buttonClasses} opacity-80 cursor-default`}
                      >
                        <span className="truncate">{product.displayName}</span>
                        <ExternalLink className="h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
                      </button>
                    )}

                    {/* Top-right circular discount badge (only when owner entered a discount) */}
                    {product.formattedDiscount && (
                      <span
                        aria-label={`${product.formattedDiscount} discount`}
                        className="absolute -top-2 -right-2 z-10 pointer-events-none inline-flex items-center justify-center min-w-[30px] h-[30px] px-1 rounded-full bg-[#D93025] text-white text-[10px] font-sans font-bold leading-none tabular-nums whitespace-nowrap shadow-sm ring-2 ring-[#F1F5FC] dark:ring-[#14161D]"
                      >
                        {product.formattedDiscount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
