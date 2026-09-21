import React from 'react';
import { Cpu, Coins, Newspaper, TrendingUp, ArrowRight, ArrowDown, GraduationCap, Search, Rocket, BookOpen, Globe, Brain } from 'lucide-react';
import { EditableNode } from './EditableNode';
import { SpaceBackground } from './SpaceBackground';

interface HeroProps {
  onExploreAI?: () => void;
  onExploreArticles?: () => void;
  onExploreTrending: () => void;
  onNavigate?: (href: string) => void;
  customizations?: any;
  isEditMode?: boolean;
  activeElementId?: string | null;
  onSelectElement?: (id: string | null) => void;
}

export function Hero({ 
  onExploreAI, 
  onExploreArticles,
  onExploreTrending,
  onNavigate,
  customizations,
  isEditMode,
  activeElementId,
  onSelectElement
}: HeroProps) {
  const tickerItems = [
    "Top 10 AI Tools To Earn",
    "Best Earning Apps",
    "Future Tech 2026",
    "AI News Updates",
    "Room-Temp Superconductors",
    "Quantum Computing",
    "Decentralized Yield Loops"
  ];

  const getCustomizedProp = (elementId: string, prop: 'text' | 'className', defaultVal: string): string => {
    if (!customizations) return defaultVal;
    const element = customizations.elements[elementId];
    if (!element) return defaultVal;

    if (prop === 'text') {
      return element.text !== undefined ? element.text : defaultVal;
    }

    if (prop === 'className') {
      const classes: string[] = [];
      if (element.fontSize) classes.push(element.fontSize);
      if (element.fontWeight) classes.push(element.fontWeight);
      if (element.fontFamily) classes.push(element.fontFamily);
      if (element.textColor) classes.push(element.textColor);
      if (element.lineHeight) classes.push(element.lineHeight);
      if (element.tracking) classes.push(element.tracking);
      if (element.borderRadius) classes.push(element.borderRadius);
      
      if (element.textAlign === 'center') classes.push('text-center justify-center');
      else if (element.textAlign === 'right') classes.push('text-right justify-end');
      else if (element.textAlign === 'left') classes.push('text-left justify-start');

      return classes.join(' ');
    }

    return defaultVal;
  };

  const renderEditableNode = (id: string, defaultText: string, defaultClass: string, asComponent = 'div') => {
    return (
      <EditableNode
        id={id}
        defaultText={defaultText}
        asComponent={asComponent as any}
        isEditMode={isEditMode}
        activeElementId={activeElementId}
        onSelectElement={onSelectElement}
        customizations={customizations}
        defaultClass={defaultClass}
      />
    );
  };

  const customHeroBg = customizations?.elements?.hero_bg?.imgUrl;

  return (
    <div className="relative overflow-hidden bg-transparent pt-3 pb-10 md:pt-4 md:pb-14 relative z-10 w-full">
      {/* Styles for smooth linear marquee scrolling and premium futuristic cards */}
      <style>{`
        @keyframes marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .scrolling-marquee {
          animation: marquee 20s linear infinite;
        }
        .scrolling-marquee:hover {
          animation-play-state: paused;
        }
        @keyframes rotate-gradient {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-4px) scale(1.02); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.4; filter: blur(50px); }
          50% { opacity: 0.7; filter: blur(70px); }
        }
        @keyframes light-sweep {
          0% { left: -120%; }
          30%, 100% { left: 120%; }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-light-sweep {
          animation: light-sweep 4.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .animate-float-slow {
          animation: float-slow 7s ease-in-out infinite;
        }
        .animate-pulse-glow {
          animation: pulse-glow 6s ease-in-out infinite;
        }
        .animate-rotate-gradient {
          animation: rotate-gradient 4s linear infinite;
        }
      `}</style>

      {/* Background glow effects */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {customHeroBg && (
          <div className="absolute inset-0 z-0 overflow-hidden opacity-15">
            <img 
              onClick={(e) => { if (isEditMode && onSelectElement) { e.stopPropagation(); onSelectElement('hero_bg'); } }}
              src={customHeroBg} 
              alt="Custom Hero Spotlight" 
              className={`w-full h-full object-cover select-none transition-all duration-500 ${isEditMode ? 'cursor-pointer border-2 border-cyan-500/20' : ''}`} 
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]" />
          </div>
        )}

        {/* Premium Deep Space Starlight animated background */}
        <SpaceBackground />

        <div className="absolute top-1/4 left-1/4 h-[250px] w-[250px] -translate-x-1/2 rounded-full bg-purple-600/5 blur-[80px]" />
        <div className="absolute bottom-1/4 right-1/4 h-[250px] w-[250px] translate-x-1/2 rounded-full bg-cyan-500/5 blur-[80px]" />
        
        {/* Subtle Cyber Grid */}
        <div 
          className="absolute inset-0 opacity-[0.02]" 
          style={{
            backgroundImage: `radial-gradient(ellipse at center, #6b21a8 1px, transparent 1px), radial-gradient(ellipse at center, #06b6d4 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
            backgroundPosition: '0 0, 20px 20px'
          }}
        />
      </div>

      {isEditMode && (
        <button
          onClick={(e) => { e.stopPropagation(); if (onSelectElement) onSelectElement('hero_bg'); }}
          className="absolute top-2 right-4 z-30 px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-[#08080c]/90 text-cyan-300 font-mono text-[9px] font-bold uppercase hover:bg-cyan-500/20 hover:text-white hover:border-cyan-400 cursor-pointer shadow-lg tracking-wider"
        >
          🖼️ Style Spotlight Graphics
        </button>
      )}

      {/* 1. TOP OF HERO: HORIZONTAL TRENDING BAR */}
      <div className="w-full border-y border-white/5 bg-black/40 py-2.5 relative mb-5 md:mb-8 overflow-hidden">
        <div className="absolute top-0 bottom-0 left-0 w-16 bg-gradient-to-r from-[#050505] to-transparent z-10 pointer-events-none" />
        <div className="absolute top-0 bottom-0 right-0 w-16 bg-gradient-to-l from-[#050505] to-transparent z-10 pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-0.5 md:gap-4 text-center">
          <div className="flex items-center justify-center md:justify-start gap-1.5 shrink-0 uppercase w-full md:w-auto">
            <EditableNode
              id="trending_label"
              defaultText="🔥 TRENDING NOW"
              asComponent="span"
              isEditMode={isEditMode}
              activeElementId={activeElementId}
              onSelectElement={onSelectElement}
              customizations={customizations}
              defaultClass="font-sans font-black text-[9px] tracking-wider text-amber-400"
            />
            <span className="h-1 w-1 rounded-full bg-amber-400 animate-pulse" />
          </div>
          
          <div className="overflow-hidden flex-grow relative w-full">
            <div className="scrolling-marquee whitespace-nowrap inline-flex items-center gap-8 font-mono text-[9px] text-zinc-400 p-[1px] font-bold uppercase">
              {/* Loop list twice for continuous scrolling */}
              {[...tickerItems, ...tickerItems].map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="text-zinc-650">•</span>
                  <span className="hover:text-cyan-400 transition-colors cursor-pointer">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. MAIN LAYOUT */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="w-full text-left space-y-5 md:space-y-6 max-w-3xl">
          <div className="space-y-3.5">
            {/* Compact Futuristic Heading */}
            {renderEditableNode('hero_heading', 'Discover The Future of AI, Tech & Money', 'font-display font-black tracking-tighter text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white leading-[1.1]', 'h1')}

            {/* Short clean maximum 2-line Description */}
            {renderEditableNode('hero_desc', 'Real-time premium digital pipelines tracking deep network reasoning frameworks, physical quantum computing layouts, and automated liquidity nodes.', 'mt-3 font-sans text-sm md:text-base text-zinc-400 leading-relaxed max-w-xl', 'p')}
          </div>

          {/* Buttons - strictly single row on mobile and desktop */}
          <div className="flex flex-row items-center gap-2.5 sm:gap-4 pt-2 w-full max-w-md sm:max-w-none">
            <div 
              onClick={(e) => {
                if (isEditMode && onSelectElement) {
                  e.stopPropagation();
                  onSelectElement('hero_btn_left');
                }
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <button
                onClick={(e) => {
                  if (!isEditMode) {
                    if (onExploreArticles) {
                      onExploreArticles();
                    } else {
                      const el = document.getElementById('top-categories') || document.getElementById('categories-section');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else if (onNavigate) {
                        onNavigate('/?scroll=categories');
                      } else if (onExploreAI) {
                        onExploreAI();
                      }
                    }
                  }
                }}
                className="group w-full sm:w-auto flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3.5 sm:px-6 py-3 sm:py-3.5 text-zinc-350 shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] cursor-pointer select-none"
              >
                <EditableNode
                  id="hero_btn_left"
                  defaultText="Explore Articles"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-white block whitespace-nowrap"
                />
                <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white shrink-0 transition-transform group-hover:translate-y-0.5" />
              </button>
            </div>

            <div 
              onClick={(e) => {
                if (isEditMode && onSelectElement) {
                  e.stopPropagation();
                  onSelectElement('hero_btn_right');
                }
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <button
                onClick={(e) => {
                  if (!isEditMode) {
                    onExploreTrending();
                  }
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-white/10 bg-black/90 hover:bg-zinc-900 px-3.5 sm:px-6 py-3 sm:py-3.5 cursor-pointer transition-all duration-300 hover:border-white/20 select-none"
              >
                <EditableNode
                  id="hero_btn_right"
                  defaultText="View Trending"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-zinc-300 hover:text-white block whitespace-nowrap"
                />
              </button>
            </div>
          </div>
        </div>

        {/* PREMIUM FUTURISTIC STUDENT ARENA PORTAL PREVIEW - GEMINI STYLE UPGRADE */}
        <div 
          onClick={() => onNavigate && onNavigate('/student-arena')}
          className="group/arena relative p-[1.8px] overflow-hidden rounded-2xl transition-all duration-700 hover:scale-[1.01] cursor-pointer animate-float-slow z-10 w-full"
        >
          {/* Animated Gradient Border (Rotating Conic) */}
          <div className="absolute inset-0 z-0">
            <div className="absolute top-1/2 left-1/2 -content-center aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 animate-rotate-gradient bg-[conic-gradient(from_0deg,transparent_25%,#a855f7_40%,#06b6d4_60%,#2dd4bf_75%,#6366f1_90%,transparent_100%)] opacity-60 group-hover/arena:opacity-100 transition-opacity duration-700" />
          </div>

          {/* Exterior Ambient Bloom Glow */}
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 via-cyan-500/10 to-indigo-600/10 rounded-[2.5rem] blur-2xl opacity-40 group-hover/arena:opacity-80 transition-all duration-700 pointer-events-none" />

          {/* Inner Card Container */}
          <div className="relative z-10 bg-gradient-to-br from-[#0d0c1b] via-[#070712] to-[#0b0a19] rounded-[calc(1rem-1.8px)] p-6 sm:p-8 overflow-hidden">
            {/* Futuristic Cyber Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(168,85,247,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(168,85,247,0.02)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-40" />
            
            {/* Moving light reflections / Animated Light Sweep */}
            <div className="absolute top-0 bottom-0 w-[60%] bg-gradient-to-r from-transparent via-cyan-400/5 to-transparent -skew-x-[20deg] pointer-events-none animate-shimmer" style={{ animationDuration: '6s' }} />

            {/* Glowing Ambient Particles inside */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
              <div className="absolute -top-12 -left-12 w-48 h-48 bg-purple-600/10 rounded-full blur-[50px] animate-pulse-glow" style={{ animationDelay: '0s' }} />
              <div className="absolute -bottom-16 right-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-[50px] animate-pulse-glow" style={{ animationDelay: '2s' }} />
            </div>

            {/* Content Section */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pointer-events-none">
              <div className="space-y-4">
                {/* Badge */}
                <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-purple-950/40 to-indigo-950/50 border border-purple-500/40 rounded-full px-3 py-1 font-mono text-[9px] tracking-widest text-[#d8b4fe] font-black uppercase shadow-[0_0_20px_rgba(168,85,247,0.2)] select-none">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-80"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-purple-500"></span>
                  </span>
                  <span>COMING ZONE</span>
                </div>
                
                <div className="space-y-1.5">
                  <h3 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tight uppercase group-hover/arena:text-cyan-200 transition-colors flex items-center gap-2">
                    🎓 STUDENT ARENA
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-zinc-400 max-w-xl group-hover/arena:text-zinc-300 transition-colors">
                    Future learning platform with real-world concept explanations.
                  </p>
                </div>
              </div>

              {/* Premium Glowing Highly Clickable Button */}
              <div className="flex items-center shrink-0">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate && onNavigate('/student-arena');
                  }}
                  className="relative group/btn overflow-hidden inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 px-6 py-3.5 font-display text-xs font-black uppercase tracking-widest text-white shadow-xl transition-all duration-300 group-hover/arena:scale-105 hover:scale-[1.03] group-hover/arena:shadow-[0_0_35px_rgba(168,85,247,0.4)] active:scale-95 border border-purple-400/30 cursor-pointer pointer-events-auto"
                >
                  {/* Active scan streak */}
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-white/10 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite] pointer-events-none" />
                  <span>🚀 ENTER FUTURE LEARNING</span>
                  <span className="text-sm font-semibold transition-transform group-hover/btn:translate-x-1">→</span>
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
