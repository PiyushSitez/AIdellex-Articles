import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES_LIST } from '../categories';

interface CategoriesProps {
  onSelectCategory: (cat: string | null) => void;
  onSearch: (query: string) => void;
  articlesCount: {
    ai: number;
    earning: number;
    tech: number;
    [key: string]: number;
  };
}

export function Categories({ onSelectCategory, onSearch, articlesCount }: CategoriesProps) {
  const categoriesList = CATEGORIES_LIST.map(cat => ({
    ...cat,
    count: `${articlesCount[cat.id.toLowerCase()] || 0} ${cat.countUnit}`,
    action: () => onSelectCategory(cat.id)
  }));

  return (
    <section id="top-categories" className="relative w-full pt-8 md:pt-12 pb-6 border-t border-white/5 bg-transparent overflow-hidden" style={{ scrollMarginTop: '85px' }}>
      {/* Decorative glowing backdrops */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 text-center space-y-8 md:space-y-10">
        
        {/* SECTION HEADER BLOCK */}
        <div className="space-y-4 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full px-3.5 py-1 font-mono text-[10px] tracking-widest text-cyan-400 font-bold uppercase">
            <span>DISCOVER CONTENT</span>
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
            Explore Top Categories
          </h2>
          <p className="font-sans text-sm text-zinc-400 leading-relaxed max-w-2xl mx-auto">
            Choose your interest and dive into premium AI, tech, and money content. Each pipeline streams live validated briefs.
          </p>
        </div>

        {/* GLOWING PREMIUM GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6 pt-6 md:pt-8">
          {categoriesList.map((category) => {
            const Icon = category.icon;
            return (
              <motion.div
                key={category.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                onClick={category.action}
                className={`group relative overflow-hidden bg-[#0c0c0c] border rounded-2xl p-3.5 sm:p-5 ${category.border} ${category.accentBorder} transition-all duration-300 cursor-pointer ${category.glow} flex flex-col justify-between items-start text-left min-h-[125px] sm:min-h-[140px] h-full`}
                style={{
                  boxShadow: `inset 0 0 12px rgba(255, 255, 255, 0.01)`
                }}
              >
                {/* Micro corner accent */}
                <div className="absolute top-[-1px] right-[-1px] w-2 h-2 bg-gradient-to-bl from-white/10 to-transparent pointer-events-none" />

                {/* Internal accent blur */}
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-full filter blur-[20px] transition-opacity duration-300 opacity-20 pointer-events-none ${category.bgGlow}`} />

                {/* Icon box + Info */}
                <div className="w-full">
                  <div className="flex justify-between items-start">
                    <div className={`p-2 sm:p-2.5 rounded-xl border transition-all duration-300 ${category.iconBg} group-hover:scale-105 group-hover:shadow-[0_0_15px_${category.glowColor}]`}>
                      <Icon className="h-4 sm:h-5 w-4 sm:w-5 animate-pulse" />
                    </div>
                    <span className="font-mono text-[8px] sm:text-[10px] text-zinc-500 group-hover:text-zinc-400 transition-colors bg-white/5 border border-white/5 py-0.5 sm:py-1 px-1.5 sm:px-2.5 rounded-md">
                      {category.count}
                    </span>
                  </div>

                  <h3 className="mt-3 sm:mt-4 font-display font-black text-[11px] sm:text-xs md:text-sm text-white group-hover:text-cyan-300 tracking-wider transition-colors uppercase leading-tight sm:leading-snug">
                    {category.name}
                  </h3>
                </div>

                {/* Bottom link trace */}
                <div className="mt-3 sm:mt-4 w-full flex items-center justify-between">
                  <span className="font-mono text-[8px] sm:text-[9px] text-zinc-600 group-hover:text-zinc-400 tracking-wider transition-colors line-clamp-1 truncate pr-1">
                    {category.subtext}
                  </span>
                  <div className="flex items-center gap-1 text-[8px] sm:text-[10px] text-zinc-500 group-hover:text-white transition-colors flex-shrink-0">
                    <span className="hidden sm:inline-block opacity-0 group-hover:opacity-100 transition-opacity duration-300 font-mono text-[9px]">ENTER</span>
                    <ArrowRight className="h-3 sm:h-3.5 w-3 sm:w-3.5 transform group-hover:translate-x-1 transition-all duration-200" />
                  </div>
                </div>

              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
