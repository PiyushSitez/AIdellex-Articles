import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Ebook } from '../types';
import { getSupabaseEbooks } from '../lib/supabaseEbooks';
import { EbookBookReader } from './EbookBookReader';

export function EbooksPage() {
  const [ebooks, setEbooks] = useState<Ebook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeEbook, setActiveEbook] = useState<Ebook | null>(null);

  useEffect(() => {
    let active = true;
    getSupabaseEbooks().then(({ ebooks: loaded }) => {
      if (!active) return;
      setEbooks(loaded);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10 min-h-[65vh]">
      <div className="pb-2 text-left">
        <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#1F1F1F] dark:text-white">
          Ebooks
        </h1>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-10">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-4 animate-pulse">
              <div className="w-full aspect-square rounded-[20px] bg-gray-100 dark:bg-zinc-900" />
              <div className="h-5 w-2/3 rounded bg-gray-100 dark:bg-zinc-900" />
              <div className="h-10 w-full rounded-full bg-gray-100 dark:bg-zinc-900" />
            </div>
          ))}
        </div>
      ) : ebooks.length === 0 ? (
        <div className="py-24 flex flex-col items-center justify-center text-center space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-[#F4F6F9] dark:bg-white/[0.06] flex items-center justify-center text-[#5F6368] dark:text-zinc-400">
            <BookOpen className="h-7 w-7" />
          </div>
          <p className="font-display font-semibold text-2xl text-[#1F1F1F] dark:text-white tracking-tight">
            NoBooks
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-12">
          {ebooks.map((ebook) => (
            <article key={ebook.id} className="flex flex-col h-full">
              <div className="w-full aspect-square rounded-[22px] overflow-hidden bg-gray-100 dark:bg-zinc-900 shadow-[0_18px_42px_-16px_rgba(15,23,42,0.2)] dark:shadow-[0_22px_52px_-14px_rgba(0,0,0,0.85)]">
                <img
                  src={ebook.cover_url}
                  alt={ebook.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              </div>

              <h2 className="mt-4 font-display font-semibold text-lg sm:text-xl leading-snug text-[#1F1F1F] dark:text-white line-clamp-2">
                {ebook.title}
              </h2>

              <div className="mt-auto pt-4">
                <button
                  type="button"
                  onClick={() => setActiveEbook(ebook)}
                  className="inline-flex w-full items-center justify-center rounded-full border-0 bg-[#1A73E8] hover:bg-[#1666CC] active:bg-[#1557B0] active:scale-[0.99] dark:bg-[#2B7EF2] dark:hover:bg-[#1E6FE0] px-6 py-3 text-sm font-sans font-semibold text-white shadow-[0_10px_24px_-10px_rgba(26,115,232,0.65)] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] dark:focus-visible:ring-[#8AB4F8] focus-visible:ring-offset-2"
                >
                  Freemium
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {activeEbook && (
        <EbookBookReader
          ebook={activeEbook}
          onClose={() => setActiveEbook(null)}
        />
      )}
    </div>
  );
}
