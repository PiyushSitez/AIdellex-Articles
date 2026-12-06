import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';

export const HILLTOP_DIRECT_LINK_URL =
  'https://pleased-report.com/bN3hV/0.PA3Bp/vzbemYVPJeZ/Do0/3hNgjRkR4LN-T/g/xXLbTUcr2nO/T_gY1POqDxUr';

interface HilltopDirectAdProps {
  variant?: 'banner' | 'compact';
  className?: string;
}

export function HilltopDirectAd({ variant = 'banner', className = '' }: HilltopDirectAdProps) {
  if (variant === 'compact') {
    return (
      <a
        href={HILLTOP_DIRECT_LINK_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={`group block rounded-[24px] bg-[#E8F0FE] hover:bg-[#DCE7FC] dark:bg-[#111826] dark:hover:bg-[#162033] p-5 transition-all duration-300 cursor-pointer text-left ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#D2E3FC] text-[#174EA6] dark:bg-[#1D2D47] dark:text-[#93C5FD] px-2.5 py-0.5 text-[10px] font-sans font-semibold uppercase tracking-wider">
            <Sparkles className="h-3 w-3" />
            <span>Sponsored</span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-[#1967D2] dark:text-[#60A5FA] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
        <h4 className="font-display font-bold text-base text-[#1F1F1F] dark:text-white leading-snug mb-1 group-hover:text-[#1967D2] dark:group-hover:text-[#60A5FA] transition-colors">
          Discover Featured Tech Deals &amp; Exclusive Offers
        </h4>
        <p className="font-sans text-xs text-[#3C4043] dark:text-zinc-300 leading-relaxed mb-3">
          Explore trending gadgets, special partner promotions, and recommended tech resources.
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1967D2] group-hover:bg-[#1557B0] text-white font-sans text-xs font-medium px-4 py-2 transition-colors">
          <span>Open Exclusive Link</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </a>
    );
  }

  return (
    <a
      href={HILLTOP_DIRECT_LINK_URL}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className={`group relative block overflow-hidden rounded-[28px] bg-[#E8F0FE] hover:bg-[#DCE7FC] dark:bg-[#111826] dark:hover:bg-[#162033] p-6 sm:p-7 transition-all duration-300 cursor-pointer ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D2E3FC] text-[#174EA6] dark:bg-[#1D2D47] dark:text-[#93C5FD] px-3 py-1 text-[11px] font-sans font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Sponsored Partner</span>
          </div>
          <h3 className="font-display font-bold text-lg sm:text-2xl text-[#1F1F1F] dark:text-white tracking-tight group-hover:text-[#1967D2] dark:group-hover:text-[#60A5FA] transition-colors">
            Explore Featured Tech Deals, Launches &amp; Special Partner Offers
          </h3>
          <p className="font-sans text-xs sm:text-sm text-[#3C4043] dark:text-zinc-300 max-w-2xl leading-relaxed">
            Check out today&apos;s recommended partner link for trending gadgets, exclusive updates, and top digital offers.
          </p>
        </div>

        <div className="shrink-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#1967D2] group-hover:bg-[#1557B0] px-6 py-3 font-sans text-xs sm:text-sm font-medium text-white transition-colors">
            <span>Visit Partner Link</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </a>
  );
}
