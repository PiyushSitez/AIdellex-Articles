import React from 'react';
import { ArrowDown } from 'lucide-react';
import { EditableNode } from './EditableNode';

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
    <div className="relative overflow-hidden bg-transparent pt-10 pb-8 md:pt-16 md:pb-12 z-10 w-full">
      {customHeroBg && (
        <div className="absolute inset-0 z-0 overflow-hidden opacity-15 pointer-events-none">
          <img 
            onClick={(e) => { if (isEditMode && onSelectElement) { e.stopPropagation(); onSelectElement('hero_bg'); } }}
            src={customHeroBg} 
            alt="Custom Hero Spotlight" 
            className={`w-full h-full object-cover select-none transition-all duration-500 ${isEditMode ? 'cursor-pointer pointer-events-auto border-2 border-blue-500/30' : ''}`} 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]" />
        </div>
      )}

      {isEditMode && (
        <button
          onClick={(e) => { e.stopPropagation(); if (onSelectElement) onSelectElement('hero_bg'); }}
          className="absolute top-2 right-4 z-30 px-3.5 py-1.5 rounded-full bg-zinc-900 text-zinc-200 font-sans text-xs font-medium hover:bg-zinc-800 cursor-pointer shadow-lg"
        >
          Style Spotlight Graphics
        </button>
      )}

      {/* CENTERED PURE TECH HERO LAYOUT */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="w-full text-center mx-auto space-y-6 max-w-3xl flex flex-col items-center">
          <div className="space-y-4 flex flex-col items-center text-center">
            {renderEditableNode(
              'hero_heading',
              'Explore the Latest in Smartphones, Gadgets & Modern Tech',
              'font-display font-bold tracking-tight text-3xl sm:text-5xl lg:text-[54px] text-[#1F1F1F] dark:text-white leading-[1.14] text-center mx-auto transition-colors duration-500',
              'h1'
            )}

            {renderEditableNode(
              'hero_desc',
              'In-depth smartphone reviews, flagship comparisons, new device launches, and practical technology guides.',
              'font-sans text-base md:text-lg text-[#3C4043] dark:text-zinc-300 leading-relaxed max-w-2xl text-center mx-auto transition-colors duration-500',
              'p'
            )}
          </div>

          {/* Centered Primary Action Buttons */}
          <div className="flex flex-row items-center justify-center gap-3 sm:gap-4 pt-2 w-full max-w-md sm:max-w-none">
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
                onClick={() => {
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
                className="group w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#1967D2] hover:bg-[#1557B0] px-7 py-3.5 text-white transition-all duration-200 cursor-pointer select-none"
              >
                <EditableNode
                  id="hero_btn_left"
                  defaultText="Explore Articles"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-sm font-medium text-white block whitespace-nowrap"
                />
                <ArrowDown className="h-4 w-4 text-white shrink-0 transition-transform group-hover:translate-y-0.5" />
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
                onClick={() => {
                  if (!isEditMode) {
                    onExploreTrending();
                  }
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] dark:bg-[#111826] dark:hover:bg-[#162033] px-7 py-3.5 cursor-pointer transition-colors duration-300 select-none"
              >
                <EditableNode
                  id="hero_btn_right"
                  defaultText="View Trending"
                  asComponent="span"
                  isEditMode={isEditMode}
                  activeElementId={activeElementId}
                  onSelectElement={onSelectElement}
                  customizations={customizations}
                  defaultClass="text-sm font-medium text-[#174EA6] dark:text-[#93C5FD] block whitespace-nowrap"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
