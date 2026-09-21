import React from 'react';

/**
 * ArticleCardSkeleton: Matches the exact geometry and layout of ArticleCard
 */
export function ArticleCardSkeleton({ isHorizontal = false }: { isHorizontal?: boolean; key?: React.Key }) {
  if (isHorizontal) {
    return (
      <div className="flex flex-col md:flex-row bg-[#0a0a0d] border border-white/5 rounded-2xl overflow-hidden animate-pulse">
        <div className="w-full md:w-2/5 aspect-video md:aspect-square bg-white/5 shrink-0" />
        <div className="flex flex-col justify-between p-5 md:p-8 flex-grow space-y-4">
          <div className="space-y-3">
            <div className="h-5 w-24 bg-white/10 rounded-full" />
            <div className="h-7 w-4/5 bg-white/10 rounded-lg" />
            <div className="h-4 w-full bg-white/5 rounded" />
            <div className="h-4 w-2/3 bg-white/5 rounded" />
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-white/5">
            <div className="w-8 h-8 rounded-full bg-white/10" />
            <div className="space-y-1.5">
              <div className="h-3 w-20 bg-white/10 rounded" />
              <div className="h-2.5 w-16 bg-white/5 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0a0a0d] border border-white/5 rounded-2xl overflow-hidden animate-pulse">
      {/* Thumbnail */}
      <div className="aspect-square w-full bg-white/5" />

      {/* Content wrapper */}
      <div className="flex flex-col flex-grow p-5 md:p-6 justify-between space-y-4">
        <div className="space-y-3">
          {/* Badge */}
          <div className="h-4 w-20 bg-white/10 rounded-full" />
          {/* Title */}
          <div className="h-5 w-full bg-white/10 rounded-md" />
          <div className="h-5 w-3/4 bg-white/10 rounded-md" />
          {/* Summary */}
          <div className="h-3.5 w-full bg-white/5 rounded mt-2" />
          <div className="h-3.5 w-4/5 bg-white/5 rounded" />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-white/10" />
            <div className="space-y-1">
              <div className="h-3 w-16 bg-white/10 rounded" />
              <div className="h-2.5 w-12 bg-white/5 rounded" />
            </div>
          </div>
          <div className="h-3 w-14 bg-white/5 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * ArticleDetailSkeleton: Shimmering layout for direct article loads
 */
export function ArticleDetailSkeleton() {
  return (
    <div className="relative min-h-screen bg-black text-zinc-100 animate-pulse">
      {/* Progress bar placeholder */}
      <div className="h-1 w-full bg-white/5" />

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb controls */}
        <div className="flex items-center gap-2 pb-6 border-b border-white/5">
          <div className="h-6 w-32 bg-white/5 rounded" />
          <div className="h-4 w-4 bg-white/5 rounded" />
          <div className="h-4 w-24 bg-white/5 rounded" />
        </div>

        {/* Article Header */}
        <div className="space-y-4">
          <div className="h-6 w-28 bg-purple-500/20 rounded-full" />
          <div className="h-10 sm:h-12 w-full bg-white/10 rounded-lg" />
          <div className="h-10 sm:h-12 w-3/4 bg-white/10 rounded-lg" />
          <div className="h-5 w-full bg-white/5 rounded" />
          <div className="h-5 w-4/5 bg-white/5 rounded" />

          {/* Author info */}
          <div className="flex items-center gap-3 pt-4">
            <div className="w-10 h-10 rounded-full bg-white/10" />
            <div className="space-y-2">
              <div className="h-3.5 w-28 bg-white/10 rounded" />
              <div className="h-3 w-36 bg-white/5 rounded" />
            </div>
          </div>
        </div>

        {/* Hero image skeleton */}
        <div className="aspect-video w-full rounded-2xl bg-white/5 border border-white/5" />

        {/* Article Body Paragraph Skeletons */}
        <div className="space-y-4 pt-4">
          <div className="h-4 w-full bg-white/10 rounded" />
          <div className="h-4 w-full bg-white/10 rounded" />
          <div className="h-4 w-5/6 bg-white/10 rounded" />
          <div className="h-4 w-full bg-white/5 rounded" />
          <div className="h-4 w-4/5 bg-white/5 rounded" />
          <div className="h-8 w-1/3 bg-white/10 rounded-lg mt-8 mb-4" />
          <div className="h-4 w-full bg-white/10 rounded" />
          <div className="h-4 w-full bg-white/10 rounded" />
          <div className="h-4 w-2/3 bg-white/5 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Grid of ArticleCard skeletons for loading sections
 */
export function ArticleGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: count }).map((_, idx) => (
        <ArticleCardSkeleton key={idx} />
      ))}
    </div>
  );
}
