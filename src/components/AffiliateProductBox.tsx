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
      : 'grid-cols-1 sm:grid-cols-2';

  const buttonHeightClass =
    count <= 1
      ? 'h-11 sm:h-[58px] md:h-[66px]'
      : count === 2
        ? 'h-11 sm:h-[54px] md:h-[58px]'
        : 'h-10 sm:h-[48px] md:h-[52px]';

  return (
    <section
      aria-label="Affiliate Link"
      className={`w-full space-y-2 ${className}`.trim()}
    >
      {/* Simple quiet label above the box */}
      <p className="px-1.5 text-[11px] font-sans font-medium text-[#5F6368] dark:text-zinc-400 text-left">
        Affiliate Link
      </p>

      <div className="affiliate-ambient-glow w-full rounded-[24px] sm:rounded-[28px]">
        {/* Animated rotating gradient border frame */}
        <div className="affiliate-border-frame w-full rounded-[24px] sm:rounded-[28px] shadow-[0_12px_36px_-18px_rgba(25,103,210,0.28)] dark:shadow-[0_18px_42px_-16px_rgba(0,0,0,0.8)]">
          {/* Inner surface card */}
          <div className="relative z-10 w-full rounded-[22px] sm:rounded-[26px] bg-gradient-to-br from-[#F7FAFF] via-[#F1F5FC] to-[#EEF2FF] dark:from-[#0E121B] dark:via-[#111520] dark:to-[#151324] p-3.5 sm:p-5 md:p-6 transition-colors duration-300">
            <div className="grid grid-cols-[30%_minmax(0,1fr)] gap-3.5 sm:gap-5 md:gap-6 items-center">
              {/* Left (30%): Large 1:1 square product image */}
              <div className="w-full min-w-0">
                <div className="w-full aspect-square rounded-[16px] sm:rounded-[20px] overflow-hidden bg-white dark:bg-white shadow-[0_6px_20px_-10px_rgba(15,23,42,0.18)] dark:shadow-[0_8px_28px_-10px_rgba(0,0,0,0.6)] flex items-center justify-center">
                  {image && !imgFailed ? (
                    <img
                      src={image}
                      alt="Featured product"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover object-center transition-transform duration-300 hover:scale-[1.03]"
                    />
                  ) : (
                    <ShoppingBag
                      className="h-7 w-7 sm:h-10 sm:w-10 text-[#5F6368]/60 dark:text-zinc-500"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>

              {/* Right (70%): Curvy scalloped Great Deal badge + Visit Store button(s) */}
              <div className="w-full min-w-0 flex flex-col justify-center gap-2.5 sm:gap-3.5">
                <div className="flex items-center justify-center sm:justify-center">
                  <div className="relative w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] md:w-[106px] md:h-[106px] flex items-center justify-center shrink-0 select-none">
                    <svg
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                      className="affiliate-cookie-spin absolute inset-0 w-full h-full text-[#181B22] dark:text-[#E8F0FE] drop-shadow-[0_6px_16px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_6px_18px_rgba(138,180,248,0.22)]"
                    >
                      <path
                        fill="currentColor"
                        d="M 98.30 50.00 C 98.30 55.06, 90.03 58.52, 88.71 62.58 C 87.39 66.63, 92.05 74.30, 89.08 78.39 C 86.10 82.48, 77.37 80.42, 73.92 82.93 C 70.47 85.43, 69.74 94.37, 64.93 95.94 C 60.12 97.50, 54.26 90.70, 50.00 90.70 C 45.74 90.70, 39.88 97.50, 35.07 95.94 C 30.26 94.37, 29.53 85.43, 26.08 82.93 C 22.63 80.42, 13.90 82.48, 10.92 78.39 C 7.95 74.30, 12.61 66.63, 11.29 62.58 C 9.97 58.52, 1.70 55.06, 1.70 50.00 C 1.70 44.94, 9.97 41.48, 11.29 37.42 C 12.61 33.37, 7.95 25.70, 10.92 21.61 C 13.90 17.52, 22.63 19.58, 26.08 17.07 C 29.53 14.57, 30.26 5.63, 35.07 4.06 C 39.88 2.50, 45.74 9.30, 50.00 9.30 C 54.26 9.30, 60.12 2.50, 64.93 4.06 C 69.74 5.63, 70.47 14.57, 73.92 17.07 C 77.37 19.58, 86.10 17.52, 89.08 21.61 C 92.05 25.70, 87.39 33.37, 88.71 37.42 C 90.03 41.48, 98.30 44.94, 98.30 50.00 Z"
                      />
                    </svg>
                    <span className="relative z-10 font-display font-extrabold text-[11px] sm:text-[13px] md:text-[15px] leading-[1.06] tracking-[0.04em] uppercase text-white dark:text-[#111827] text-center">
                      Great
                      <br />
                      Deal
                    </span>
                  </div>
                </div>

                {/* Action button(s) */}
                {count === 0 ? (
                  <div className="relative overflow-visible w-full pr-1 pt-0.5">
                    <div
                      className={`affiliate-cta-sheen w-full ${buttonHeightClass} rounded-[14px] sm:rounded-[18px] bg-gradient-to-r from-[#1967D2] via-[#2563EB] to-[#4F46E5] text-white font-display font-semibold text-sm sm:text-base md:text-[17px] px-4 sm:px-6 flex items-center justify-center gap-2 opacity-90 shadow-[0_8px_22px_-8px_rgba(37,99,235,0.55)]`}
                    >
                      <span className="truncate relative z-10">Visit Store</span>
                      <ExternalLink
                        className="h-4 w-4 sm:h-[18px] sm:w-[18px] shrink-0 opacity-95 relative z-10"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                ) : (
                  <div className={`grid ${gridColsClass} gap-2 sm:gap-3 pt-1 pr-1.5`}>
                    {cleanedProducts.map((product) => {
                      const buttonClasses = `affiliate-cta-sheen w-full ${buttonHeightClass} rounded-[14px] sm:rounded-[18px] bg-gradient-to-r from-[#1967D2] via-[#2563EB] to-[#4F46E5] hover:from-[#1557B0] hover:via-[#1D4ED8] hover:to-[#4338CA] active:scale-[0.985] text-white font-display font-semibold text-xs sm:text-[15px] ${
                        count <= 1 ? 'md:text-[17px]' : 'md:text-[15px]'
                      } px-3.5 sm:px-5 flex items-center justify-center gap-2 transition-all duration-150 shadow-[0_8px_22px_-8px_rgba(37,99,235,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F1F5FC] dark:focus-visible:ring-offset-[#111520]`;

                      return (
                        <div key={product.id} className="relative overflow-visible min-w-0">
                          {product.safeUrl ? (
                            <a
                              href={product.safeUrl}
                              target="_blank"
                              rel="nofollow sponsored noopener noreferrer"
                              className={buttonClasses}
                            >
                              <span className="truncate relative z-10">{product.displayName}</span>
                              <ExternalLink
                                className={`shrink-0 opacity-95 relative z-10 ${
                                  count <= 1 ? 'h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]' : 'h-3.5 w-3.5 sm:h-4 sm:w-4'
                                }`}
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={!isPreview}
                              className={`${buttonClasses} opacity-85 cursor-default`}
                            >
                              <span className="truncate relative z-10">{product.displayName}</span>
                              <ExternalLink
                                className={`shrink-0 opacity-95 relative z-10 ${
                                  count <= 1 ? 'h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]' : 'h-3.5 w-3.5 sm:h-4 sm:w-4'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          )}

                          {/* Top-right circular discount badge (only when owner entered a discount) */}
                          {product.formattedDiscount && (
                            <span
                              aria-label={`${product.formattedDiscount} discount`}
                              className="absolute -top-2 -right-2 sm:-top-2.5 sm:-right-2.5 z-20 pointer-events-none inline-flex items-center justify-center min-w-[28px] h-[28px] sm:min-w-[36px] sm:h-[36px] px-1.5 rounded-full bg-gradient-to-br from-[#EF4444] to-[#DC2626] text-white text-[9.5px] sm:text-[11px] font-sans font-bold leading-none tabular-nums whitespace-nowrap shadow-md ring-2 ring-[#F1F5FC] dark:ring-[#111520]"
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
          </div>
        </div>
      </div>
    </section>
  );
}
